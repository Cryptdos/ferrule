/**
 * Supply load (v0.4.x M12), built on M11's supplies. What a thing draws, and
 * what a supply is rated for, is its device's (v0.5 A38): a coil's, timer
 * coil's or lamp's; a plant item's, drawn through its first supply in or
 * powered in; a controller's modules', drawn through the module with a
 * supply-in point (the controller's power supply). A transformer's and a
 * plant supply out's rating and efficiency are their device's; an Incoming
 * supply is the site's, with no rating (v0.5 A72).
 *
 * Each supply gets two figures: *live*, what's energised in the simulated
 * state, and *max*, everything it can reach with every switch closed, all on
 * at once: no diversity, no inrush (v0.8 E103). A supply's total passes up to
 * whatever feeds it: a transformer's secondary to its primary (v0.8 E100), a
 * plant's supply out to its own supply in, divided by its efficiency (a
 * transformer's device's, 100% unless set; a power supply's, 85% unless
 * set). Sums are in VA; shown in amps or VA as Simulate's switch says, amps
 * at the voltage its device gives or else its supply's (v0.8 E103). A
 * three-phase supply also gives what each phase carries (v0.8 E101). Parts
 * with no draw count as nothing, and those that could be given one are
 * counted (v0.9 E959).
 */
import { socketVa } from "./sockets";
import type { Element, IoPoint, OutputType, PlantItem, Project } from "./model";
import { outputLimit } from "./modules";
import { toNeutral } from "./model";
import { DEFAULT_EFFICIENCY, ampsRating, givesPower, givingEfficiency, type Gives } from "./devices";
import { type Circuit, type SimState } from "./sim";
import { elementGives, plantGives } from "./supplies";
import { supplyOf } from "./conductors";
import { hasOf } from "./devicefrom";
import { isPowerForm } from "./points";
import { ratingDevice, typedAmps } from "./symbols";
import { UnionFind } from "./unionfind";
import { waysThrough } from "./waysthrough";

/** A power supply's efficiency when none is set. */
// What a power supply gives out of what it takes in, unless its device says: `devices.ts`'s, with a giving device's draw (v0.9 E516).
export { DEFAULT_EFFICIENCY } from "./devices";

/**
 * The load through a protective or switching device (v0.8 E107): live and max, as a supply's, and each
 * pole's current. Read against its device's rated current, but a fused terminal's never.
 */
export interface DeviceLoad {
  /** The part's element id. */
  id: string;
  name: string;
  /** The voltage its amps are worked at: the supply it's on. Between lines on three phase. */
  volts?: number;
  /** On a three-phase supply carrying more than one of its lines: total and each line, as a supply (E101). */
  three: boolean;
  liveVa?: number;
  worstVa: number;
  /** Each pole's current, amps (NaN where no voltage is known): live and max. */
  poles: { live?: number[]; worst: number[] };
  /** Its device's rated current, amps; never on a fused terminal. */
  ratedA?: number;
  /** A fused terminal: its load read against its rating as any device's is (v0.8 E167, turning round E107). */
  fusedTerminal: boolean;
  /**
   * A controller's digital output (v0.8 E338): its rating is its most (`outputLimit`), and its kind; what it feeds,
   * by name, at its max; and whether that's on an AC supply (a transistor switches DC only).
   */
  output?: { type?: OutputType; feeds: string[]; ac?: boolean };
  /** Why its amps can't be given, where no voltage is known (v0.8 E118): said on hovering *-- A*. */
  why?: string;
}

export interface SupplyLoad {
  /** The circuit's supply id: an element or a plant point's ref. */
  id: string;
  name: string;
  /** What it gives: its voltage, for the amps, whether or not AC or DC is picked yet (v0.6 E30). */
  gives?: Gives;
  /** The voltage its amps are worked at (v0.8 E103): its device's, or else its supply's. Between lines on three phase. */
  volts?: number;
  ratingVa?: number;
  /** What's energised now; undefined without a simulated state. */
  liveVa?: number;
  /** Everything it can reach, all on at once (*max*, v0.8 E103). */
  worstVa: number;
  /** A three-phase supply's current on each line, L1 to L3, in amps (v0.8 E101): live, and max. */
  phases?: { live?: number[]; worst: number[] };
  /** A supply fed by something nothing reaches (a transformer's primary, a power supply's input): it can't be live (v0.8 E113). */
  dead?: true;
  /** Why its amps can't be given, where no voltage is known (v0.8 E118): said on hovering *-- A*. */
  why?: string;
  /**
   * A controller module's power output or digital output putting out a voltage, with its most set (v0.8 E338, E339):
   * its rating is that most at its voltage, and this the most in amps, a digital output's kind, and what it feeds.
   */
  output?: { maxA: number; digital: boolean; type?: OutputType; feeds: string[]; ac?: boolean };
}

/**
 * A load's own figures (v0.8 E113): what it draws, with what it feeds where it's a supply's input, live and max,
 * and its highest line's current. *Figures* prints them under it, and Power lists them at its foot.
 */
export interface LoadFigure {
  id: string;
  name: string;
  volts?: number;
  /** On three of a supply's lines (a three-phase motor). */
  three: boolean;
  liveVa?: number;
  worstVa: number;
  amps: { live?: number; worst: number };
  /** Has a draw of its own, or passes on what a supply of power it feeds does: otherwise it counts as nothing. */
  drawn: boolean;
  /**
   * Counts as nothing, and could be given a draw: *no draw set* (v0.8 E118). Not what can't be (v0.9 E959): a plant's second
   * input, an analogue input, a controller's channel; nor what's passive, or by others.
   */
  unset?: true;
  /** Feeds a supply (a power supply's input): it carries other loads, so it keeps live and max (v0.8 E118). */
  feeds: boolean;
  /** Why its amps can't be given, where no voltage is known (v0.8 E118): said on hovering *-- A*. */
  why?: string;
}

/**
 * Where each supply, device and load sits in what feeds what (v0.8 E113): its parent, a supply or a device
 * upstream of it, or for a supply fed by a load (a power supply's output), that load. A transformer is one node,
 * its secondary and its primary under one id. Roots are the supplies nothing in the panel feeds.
 */
export interface FeedNode {
  id: string;
  kind: "supply" | "device" | "load";
  parent?: string;
}


const positive = (v: unknown): number | undefined => (typeof v === "number" && Number.isFinite(v) && v > 0 ? v : undefined);
const POINT = /^plant:([^:]+):(.+)$/;

const deviceOf = (project: Project, id: string | undefined) => (id ? project.devices?.find((d) => d.id === id) : undefined);

/**
 * A part's draw: its device's. A device that gives power (a transformer's) has none of its own (v0.9 E516): what it gives
 * passes to what feeds it ÷ its efficiency, and that's its draw.
 */
function elementVa(project: Project, el: Element): number | undefined {
  // A socket outlet's is what it allows for, on the part (v0.9 E219).
  if (el.symbol === "socket") return socketVa(el);
  const d = deviceOf(project, el.device);
  return givesPower(d) ? undefined : positive(d?.va);
}

/** A plant item's or module's draw: its device's; none of its own where its device gives power (v0.9 E516: a PSU, a UPS). */
function plantVa(project: Project, m: PlantItem): number | undefined {
  const d = deviceOf(project, m.device);
  return givesPower(d) ? undefined : positive(d?.va);
}

/**
 * Whether a thing's draw is counted at this point of it, each thing's at one alone: a module's at its power in, for its
 * controller; a plant's at its power from the panel (v0.8 E112: its first ticked Power input, so its load counts through its
 * Power section), else its power in/out (v0.8 E174: a UPS across its bus draws on what feeds the bus), else the first of its
 * power in and powered-in points.
 */
function drawnAt(item: PlantItem, pt: IoPoint): boolean {
  if (item.module) return pt.form === "supply-in";
  const points = item.points ?? [];
  const ticked = item.power === "panel" ? points.find((q) => q.form === "supply-in" && item.powerPoints?.includes(q.name)) : undefined;
  return (ticked ?? points.find((q) => q.form === "supply-io") ?? points.find((q) => q.form === "supply-in" || q.form === "powered-in"))?.name === pt.name;
}

/**
 * Every supply's load. With `state`, the live figure too. `undrawn` counts
 * the loads a supply reaches that have no draw set, and could have.
 */
export function supplyLoads(project: Project, c: Circuit, state?: SimState): { supplies: SupplyLoad[]; devices: DeviceLoad[]; loads: LoadFigure[]; tree: FeedNode[]; undrawn: number } {
  const els = new Map(project.pages.flatMap((pg) => pg.elements.map((e) => [e.id, e] as const)));
  const pointOf = (id: string): { item: PlantItem; pt: IoPoint } | undefined => {
    const m = POINT.exec(id);
    const item = m ? project.plant.find((p) => p.id === m[1]) : undefined;
    const pt = item?.points?.find((q) => q.name === m![2]);
    return item && pt ? { item, pt } : undefined;
  };

  /** Draw a load has of its own, before what it feeds. */
  const own = (loadId: string): number | undefined => {
    const el = els.get(loadId);
    if (el) return elementVa(project, el);
    const p = pointOf(loadId);
    if (!p || !drawnAt(p.item, p.pt)) return undefined;
    // A controller's power supply module carries the whole controller's draw. One whose device gives power (v0.9 E516)
    // gives what its modules draw, ÷ its efficiency (85% unless set), with no draw of its own; one that doesn't, as before,
    // its modules' draws, its own among them.
    if (p.item.module) {
      const ctrl = (project.controllers ?? []).find((x) => x.slots.some((s) => s.module === p.item.id));
      const mods = ctrl ? project.plant.filter((x) => x.module && ctrl.slots.some((s) => s.module === x.id)) : [p.item];
      const sum = mods.reduce((a, m) => a + (plantVa(project, m) ?? 0), 0);
      const psu = deviceOf(project, p.item.device);
      const passed = givesPower(psu) ? sum / givingEfficiency(psu!, psu!.kind ?? "") : sum;
      return passed || undefined;
    }
    return plantVa(project, p.item);
  };

  // The supplies each load feeds, and how efficiently.
  // A plant's output passes up to the first of its item's inputs that's live (v0.8 E174), in the item's order, or
  // its first where none is or for the max; a power in/out to its item's power inputs alone.
  const feedOf = (supplyId: string, live?: (load: string) => boolean): string | undefined => {
    if (els.get(supplyId)?.symbol === "transformer") return supplyId;
    const p = pointOf(supplyId);
    if (!p) return undefined;
    const ins = (p.item.points ?? []).filter((q) => q.form === "supply-in" || (p.pt.form !== "supply-io" && q.form === "powered-in")).map((q) => `plant:${p.item.id}:${q.name}`);
    return (live ? ins.find(live) : undefined) ?? ins[0];
  };
  const effOf = (supplyId: string): number => {
    const el = els.get(supplyId);
    if (el) {
      // A transformer's efficiency is its device's, 100% when it has none or none is set (v0.8 E100).
      const e = el.symbol === "transformer" ? positive(deviceOf(project, el.device)?.efficiency) : undefined;
      return e && e <= 1 ? e : 1;
    }
    const p = pointOf(supplyId);
    if (!p) return 1;
    const e = positive(deviceOf(project, p.item.device)?.efficiency);
    return e && e <= 1 ? e : p.pt.form === "supply-out" ? DEFAULT_EFFICIENCY : 1;
  };
  // A transformer is a load (its primary) and a supply (its secondary) under one id: its secondary's
  // total passes to its primary all the same (v0.8 E100).
  const feedsBy = (live?: (load: string) => boolean) => {
    const out = new Map<string, { supply: string; eff: number }[]>();
    for (const s of c.supplies) {
      // A power in/out's max (v0.8 E174) is on each of its item's power inputs: any can carry its wires.
      const p = !live && s.backup ? pointOf(s.el) : undefined;
      const fs = p ? (p.item.points ?? []).filter((q) => q.form === "supply-in").map((q) => `plant:${p.item.id}:${q.name}`) : [feedOf(s.el, live)];
      for (const f of fs) if (f) out.set(f, [...(out.get(f) ?? []), { supply: s.el, eff: effOf(s.el) }]);
    }
    return out;
  };
  const feeds = feedsBy();

  // A supply's input draws what its supply feeds: a power supply's, a UPS's, a transformer's. A sensor's signal is a source in
  // the circuit too, but not of power, so the sensor has a draw of its own, as any load has (v0.9 E959).
  const passes = (load: string): boolean => (feeds.get(load) ?? []).some((f) => ((p) => !p || p.pt.form === "supply-out" || p.pt.form === "supply-io")(pointOf(f.supply)));
  const powers = new Map<string, ReturnType<typeof hasOf>["power"]>();
  /** Counts as nothing, and could be given a draw (v0.9 E959): so what the amber line counts goes as each is typed. */
  const unset = (load: string): boolean => {
    if (own(load) || passes(load)) return false;
    const p = pointOf(load);
    // A part on a sheet, or a controller's power in.
    if (!p || (p.item.module && drawnAt(p.item, p.pt))) return true;
    if (!drawnAt(p.item, p.pt)) return false;
    const d = deviceOf(project, p.item.device);
    if (!d) return p.item.power !== "others" || !!p.item.points?.some((q) => isPowerForm(q.form));
    // What it gives ÷ its efficiency, where it gives power (v0.9 E516); nothing, where it's passive; not asked, where every
    // plant that's it is by others (v0.9 E718).
    if (!powers.has(d.id)) powers.set(d.id, givesPower(d) ? "gives" : hasOf(project, d).power);
    return powers.get(d.id) === "takes";
  };

  // What each supply gives, and the voltage its amps are worked at: its device's, or else the supply its
  // phase belongs to (v0.8 E103).
  const supplyOfNode = (node: string): number | undefined => {
    const cond = project.conductors.find((x) => x.id === node.split("~")[0]);
    const d = cond ? supplyOf(project, cond) : undefined;
    const sup = d ? project.supplies?.find((x) => x.id === d.supply) : undefined;
    return sup && sup.voltage > 0 ? sup.voltage : undefined;
  };
  const givesOfSupply = (id: string): Gives | undefined => {
    const el = els.get(id);
    const p = pointOf(id);
    // Simulate's figures need only the voltage: a device's Gives with AC or DC still to pick counts (v0.6 E30).
    return (el ? elementGives(project, el) : plantGives(project, p?.item, p?.pt.name)) ?? (el ? (el.symbol === "transformer" ? deviceOf(project, el.device)?.gives : undefined) : deviceOf(project, p?.item.device)?.gives);
  };
  const voltsCache = new Map<string, number | undefined>();
  const voltsOf = (id: string): number | undefined => {
    if (voltsCache.has(id)) return voltsCache.get(id);
    const s = c.supplies.find((x) => x.el === id);
    const v = positive(givesOfSupply(id)?.v) ?? (s ? s.phases.map(supplyOfNode).find((x) => x) : undefined);
    voltsCache.set(id, v);
    return v;
  };

  /** Why a supply's amps can't be given (v0.8 E118): what to set, its device's Gives or the supply's voltage. */
  const whyOf = (id: string | undefined): string | undefined => {
    if (!id || voltsOf(id)) return undefined;
    const el = els.get(id);
    return el?.symbol === "transformer" || pointOf(id) ? NO_VOLTS_GIVES : NO_VOLTS_SUPPLY;
  };

  /**
   * Whether a supply is AC (v0.8 E338: a transistor output switches DC only): what its device gives where it says,
   * else the supply its phase belongs to (DC only by its system); unknown where neither says.
   */
  const acOf = (id: string): boolean | undefined => {
    const g = givesOfSupply(id);
    if (g && typeof g.ac === "boolean") return g.ac;
    const s = c.supplies.find((x) => x.el === id);
    for (const ph of s?.phases ?? []) {
      const cond = project.conductors.find((x) => x.id === ph.split("~")[0]);
      const d = cond ? supplyOf(project, cond) : undefined;
      const sup = d ? project.supplies?.find((x) => x.id === d.supply) : undefined;
      if (sup) return sup.system !== "dc";
    }
    return undefined;
  };

  const solve = (mode: "worst" | "live") => {
    const uf = new UnionFind();
    for (const l of c.links) if (mode === "worst" || l.closed(state!)) uf.union(l.a, l.b);
    // A backup point (v0.8 E174) comes last: what else feeds its wires carries them for the max.
    const supplies = c.supplies.filter((s) => mode === "worst" || !s.when || !!state!.energised[s.when]).sort((a, b) => (a.backup ? 1 : 0) - (b.backup ? 1 : 0));
    const fd = mode === "live" ? feedsBy((id) => !!state!.energised[id]) : feeds;
    const order = supplies.map((s) => ({ s, ph: s.phases.map((p) => uf.find(p)), ret: new Set(s.ret.map((r) => uf.find(r))) }));
    const byLoad = new Map<string, string>();
    /** Which of its supply's lines each load is on, and whether it returns on its neutral (v0.8 E101). */
    const linesOf = new Map<string, { lines: number[]; neutral: boolean }>();
    const reached: string[] = [];
    const endsOf = new Map<string, string[]>();
    for (const l of c.loads) {
      if (l.kind === "dry") continue;
      if (mode === "live" && !(l.kind === "lamp" ? state!.lamps[l.el] : state!.energised[l.el])) continue;
      // A lamp's test terminal is one of its ends (v0.8 E117): lit through LT, it draws as through +V, once.
      const ends = [l.a, ...(l.more ?? []), ...(l.test ? [l.test] : []), l.b].map((n) => uf.find(n));
      if (!endsOf.has(l.el)) endsOf.set(l.el, ends);
      const from = order.find((o) => ends.some((e) => o.ph.includes(e)));
      if (!from) continue;
      if (!byLoad.has(l.el)) {
        byLoad.set(l.el, from.s.el);
        linesOf.set(l.el, { lines: [...new Set(ends.map((e) => from.ph.indexOf(e)).filter((i) => i >= 0))], neutral: ends.some((e) => from.ret.has(e)) });
        reached.push(l.el);
      }
    }
    const totals = new Map<string, number>();
    const busy = new Set<string>();
    const total = (supply: string): number => {
      if (totals.has(supply)) return totals.get(supply)!;
      if (busy.has(supply)) return 0;
      busy.add(supply);
      let sum = 0;
      const S = mode === "worst" ? order.find((o) => o.s.el === supply && o.s.backup) : undefined;
      // A backup point's max (v0.8 E174): everything on its wires, all on at once, as if nothing else fed them.
      if (S) {
        for (const [load, ends] of endsOf) if (load !== supply && ends.some((e) => S.ph.includes(e))) sum += draw(load);
      } else for (const [load, s] of byLoad) if (s === supply) sum += draw(load);
      busy.delete(supply);
      totals.set(supply, sum);
      return sum;
    };
    const draw = (load: string): number => (own(load) ?? 0) + (fd.get(load) ?? []).reduce((a, f) => a + total(f.supply) / f.eff, 0);
    for (const s of supplies) total(s.el);
    // What each line of a three-phase supply carries (v0.8 E101), in amps at its voltage between lines:
    // a load from a line to neutral on its line at the phase voltage; between two lines on both at the
    // line voltage; a three-phase load a third of its draw on each.
    const phases = new Map<string, number[]>();
    for (const s of supplies) {
      if (s.phases.length !== 3) continue;
      const v = voltsOf(s.el);
      if (!v) continue;
      const amps = [0, 0, 0];
      for (const [load, sup] of byLoad) {
        if (sup !== s.el) continue;
        const va = draw(load);
        const at = linesOf.get(load)!;
        const n = at.lines.length;
        if (!n || !va) continue;
        const each = at.neutral ? va / n / toNeutral(v) : n === 2 ? va / v : n === 3 ? va / (Math.sqrt(3) * v) : 0;
        for (const i of at.lines) amps[i] = amps[i]! + each;
      }
      phases.set(s.el, amps);
    }
    // The load through each protective or switching device (v0.8 E107), worked out as a supply's is: a load
    // counts through a pole that's on a way from its supply to it. So a load fed two ways (a ring, two devices in
    // parallel) counts in full through each device that can feed it, and one off a rail doesn't count through what's in
    // a loop on that rail (v0.9 E893: an output in Auto, fed and fed back through a hand-off-auto's two poles); live, only
    // through a pole that's closed. Each pole carries the current of the line or return it's on: amps at the supply's
    // voltage, a three-phase load's per line as above.
    const devices = new Map<string, { va: number; amps: number[]; supply?: string; lines: Set<number>; carried: Set<string> }>();
    const base = c.links.filter((l) => mode === "worst" || l.closed(state!));
    const through = waysThrough(base);
    const byEl = new Map<string, { a: string; b: string; more: string[] }>();
    for (const l of c.loads) if (!byEl.has(l.el)) byEl.set(l.el, { a: l.a, b: l.b, more: [...(l.more ?? []), ...(l.test ? [l.test] : [])] });
    const supplyOf = new Map(supplies.map((x) => [x.el, x]));
    // Each load's current on each of its supply's lines and on its return, amps (NaN where no voltage is known).
    const ampsOf = new Map<string, { line: number[]; ret: number }>();
    for (const [load, sup] of byLoad) {
      const S = supplyOf.get(sup)!;
      const v = voltsOf(sup);
      const va = draw(load);
      const at = linesOf.get(load)!;
      const line = S.phases.map(() => 0);
      let ret = 0;
      if (!v) {
        line.fill(Number.NaN);
        ret = Number.NaN;
      } else if (S.phases.length === 3) {
        const n = at.lines.length;
        const each = !n ? 0 : at.neutral ? va / n / toNeutral(v) : n === 2 ? va / v : n === 3 ? va / (Math.sqrt(3) * v) : 0;
        for (const i of at.lines) line[i] = each;
        ret = at.neutral && n === 1 ? each : 0;
      } else {
        const i = va / v;
        for (const k of at.lines) line[k] = i;
        ret = at.neutral ? i : 0;
      }
      ampsOf.set(load, { line, ret });
    }
    for (const [id, dev] of c.poles ?? []) {
      let va = 0;
      let supply: string | undefined;
      const lines = new Set<number>();
      const carried = new Set<string>();
      const amps = dev.poles.map((pole) => {
        if (mode === "live" && !pole.closed(state!)) return 0;
        const across = (n1: string, n2: string) => through(pole, n1, n2);
        let a = 0;
        for (const [load, sup] of byLoad) {
          const S = supplyOf.get(sup)!;
          const ends = byEl.get(load);
          if (!ends) continue;
          const all = [ends.a, ...ends.more, ends.b];
          const cur = ampsOf.get(load)!;
          let on = false;
          // Fed through it at all, whatever it draws: where it sits in what feeds what (v0.8 E113).
          const at = linesOf.get(load)!;
          S.phases.forEach((ph, i) => {
            const mine = all.filter((x) => uf.find(x) === uf.find(ph));
            if (!mine.some((x) => across(ph, x))) return;
            if (at.lines.includes(i)) on = true;
            if (cur.line[i] === 0) return;
            if (!Number.isNaN(cur.line[i]!)) a += cur.line[i]!;
            else a = Number.NaN;
            lines.add(i);
          });
          for (const r of S.ret) {
            const mine = all.filter((x) => uf.find(x) === uf.find(r));
            if (!mine.some((x) => across(r, x))) continue;
            if (at.neutral) on = true;
            if (cur.ret !== 0 || Number.isNaN(cur.ret)) a = Number.isNaN(cur.ret) ? Number.NaN : a + cur.ret;
          }
          if (on && !carried.has(load)) {
            carried.add(load);
            va += draw(load);
            supply ??= sup;
          }
        }
        return a;
      });
      devices.set(id, { va, amps, ...(supply ? { supply } : {}), lines, carried });
    }
    const draws = new Map(reached.map((l) => [l, draw(l)] as const));
    return { totals, reached, phases, devices, draws, ampsOf, byLoad, uf, base, supplies };
  };

  const worst = solve("worst");
  const live = state ? solve("live") : undefined;
  const undrawn = worst.reached.filter(unset).length;
  const seen = new Set<string>();
  const out: SupplyLoad[] = [];
  for (const s of c.supplies) {
    if (seen.has(s.el)) continue;
    seen.add(s.el);
    const el = els.get(s.el);
    const p = pointOf(s.el);
    const gives = givesOfSupply(s.el);
    const volts = voltsOf(s.el);
    // An Incoming supply is the site's: it has no rating (v0.5 A72).
    // A controller module's power output or voltage output with its most set (v0.8 E338, E339): rated at it.
    const lim = p?.item.module ? outputLimit(project, p.item, p.pt) : undefined;
    const outA = positive(lim?.maxA);
    const ratingVa = outA && volts ? outA * volts : el ? (el.symbol === "transformer" ? positive(deviceOf(project, el.device)?.ratingVa) : undefined) : positive(deviceOf(project, p?.item.device)?.ratingVa);
    const ph = worst.phases.get(s.el);
    const fed = outA ? [...worst.byLoad].filter(([, sup]) => sup === s.el).map(([l]) => c.names.get(l) ?? l) : [];
    out.push({
      id: s.el,
      name: c.names.get(s.el) ?? s.el,
      ...(gives ? { gives } : {}),
      ...(volts ? { volts } : {}),
      ...(ratingVa ? { ratingVa } : {}),
      ...(live ? { liveVa: live.totals.get(s.el) ?? 0 } : {}),
      worstVa: worst.totals.get(s.el) ?? 0,
      ...(ph ? { phases: { worst: ph, ...(live ? { live: live.phases.get(s.el) ?? [0, 0, 0] } : {}) } } : {}),
      ...(whyOf(s.el) ? { why: whyOf(s.el)! } : {}),
      ...(outA ? { output: { maxA: outA, digital: !lim!.power, ...(lim!.type ? { type: lim!.type } : {}), feeds: fed, ...(acOf(s.el) !== undefined ? { ac: acOf(s.el)! } : {}) } } : {}),
    });
  }
  // Each protective or switching device's load (v0.8 E107), in drawing order.
  const devicesOut: DeviceLoad[] = [];
  for (const [id, dev] of c.poles ?? []) {
    const w = worst.devices.get(id)!;
    const l = live?.devices.get(id);
    const el = els.get(id);
    const supply = w.supply ? c.supplies.find((x) => x.el === w.supply) : undefined;
    const volts = w.supply ? voltsOf(w.supply) : undefined;
    // A fused terminal (v0.8 E167): its strip's device's rated current, else its typed rating, as a fuse's is read.
    const op = dev.kind === "output" ? pointOf(id) : undefined;
    const lim = op ? outputLimit(project, op.item, op.pt) : undefined;
    const ratedA = op ? positive(lim?.maxA) : !el ? undefined : dev.kind === "rated" ? positive(ratingDevice(project, el)?.ratedA) : positive(ratingDevice(project, el)?.ratedA) ?? typedAmps(String(el.params.rating ?? ""));
    const strip = el?.symbol === "terminal" ? String(el.params.strip ?? "X1") : "";
    devicesOut.push({
      id,
      name: strip ? `${strip}:${c.names.get(id) ?? id}` : (c.names.get(id) ?? id),
      ...(volts ? { volts } : {}),
      three: (supply?.phases.length ?? 0) === 3 && w.lines.size > 1,
      ...(l ? { liveVa: l.va } : {}),
      worstVa: w.va,
      poles: { worst: w.amps, ...(l ? { live: l.amps } : {}) },
      ...(ratedA ? { ratedA } : {}),
      fusedTerminal: dev.kind === "fusedTerminal",
      ...(op ? { output: { ...(lim?.type ? { type: lim.type } : {}), feeds: [...w.carried].map((l) => c.names.get(l) ?? l), ...(w.supply && acOf(w.supply) !== undefined ? { ac: acOf(w.supply)! } : {}) } } : {}),
      ...(whyOf(w.supply) ? { why: whyOf(w.supply)! } : {}),
    });
  }
  // Each load's own figures (v0.8 E113): a transformer is its supply's figures, not a load's.
  const supplyIds = new Set(c.supplies.map((x) => x.el));
  const hi = (a?: { line: number[]; ret: number }) => (!a ? 0 : a.line.some((x) => Number.isNaN(x)) ? Number.NaN : Math.max(0, ...a.line));
  const loads: LoadFigure[] = worst.reached
    .filter((l) => !supplyIds.has(l))
    .map((l) => {
      const sup = worst.byLoad.get(l)!;
      const lines = c.supplies.find((x) => x.el === sup)?.phases.length === 3 ? (worst.ampsOf.get(l)?.line.filter((x) => x !== 0).length ?? 0) : 0;
      const volts = voltsOf(sup);
      return {
        id: l,
        name: c.names.get(l) ?? l,
        ...(volts ? { volts } : {}),
        three: lines === 3,
        ...(live ? { liveVa: live.draws.get(l) ?? 0 } : {}),
        worstVa: worst.draws.get(l) ?? 0,
        amps: { worst: hi(worst.ampsOf.get(l)), ...(live ? { live: hi(live.ampsOf.get(l)) } : {}) },
        drawn: !!own(l) || passes(l),
        ...(unset(l) ? { unset: true as const } : {}),
        feeds: feeds.has(l),
        ...(whyOf(sup) ? { why: whyOf(sup)! } : {}),
      };
    });
  // A supply is dead when what feeds it is reached by nothing (v0.8 E113).
  const fedBy = new Map<string, string>();
  for (const [load, fs] of feeds) for (const f of fs) fedBy.set(f.supply, load);
  for (const x of out) if (fedBy.has(x.id) && !worst.byLoad.has(fedBy.get(x.id)!)) x.dead = true;
  return { supplies: out, devices: devicesOut, loads, tree: feedTree(c, worst, fedBy, loads), undrawn };
}

/**
 * What feeds what (v0.8 E113), from the max solve: a device B is under A where taking A's poles out leaves
 * one of B's poles with neither end on its supply; its parent is the deepest such. A load sits under the
 * deepest device it counts through (E107's rule), or its supply; a supply fed by a load under that load,
 * a transformer's secondary where its primary is.
 */
function feedTree(
  c: Circuit,
  w: { devices: Map<string, { supply?: string; carried: Set<string> }>; byLoad: Map<string, string>; uf: UnionFind; base: Circuit["links"]; supplies: Circuit["supplies"] },
  fedBy: Map<string, string>,
  loads: LoadFigure[],
): FeedNode[] {
  const poles = c.poles ?? new Map();
  const sup = new Map(c.supplies.map((x) => [x.el, x] as const));
  const nodesOf = (s: string) => {
    const x = sup.get(s);
    return x ? [...x.phases, ...x.ret] : [];
  };
  // A device's supply: the one a load through it is on, or else the one its poles join.
  const supplyOfDevice = new Map<string, string | undefined>();
  for (const [id] of poles) {
    const d = w.devices.get(id);
    let s = d?.supply;
    if (!s) {
      const ends = poles.get(id)!.poles.flatMap((p: { a: string; b: string }) => [w.uf.find(p.a), w.uf.find(p.b)]);
      s = c.supplies.find((x) => nodesOf(x.el).some((n) => ends.includes(w.uf.find(n))))?.el;
    }
    supplyOfDevice.set(id, s);
  }
  const ids = [...poles.keys()];
  const below = new Map<string, Set<string>>(ids.map((id) => [id, new Set<string>()]));
  for (const a of ids) {
    const sa = supplyOfDevice.get(a);
    if (!sa) continue;
    const cut = new UnionFind();
    const mine = new Set(poles.get(a)!.poles);
    for (const l of w.base) if (!mine.has(l)) cut.union(l.a, l.b);
    const roots = new Set(nodesOf(sa).map((n) => cut.find(n)));
    for (const b of ids) {
      if (b === a || supplyOfDevice.get(b) !== sa) continue;
      const off = poles.get(b)!.poles.some((p: { a: string; b: string }) => !roots.has(cut.find(p.a)) && !roots.has(cut.find(p.b)));
      if (off) below.get(b)!.add(a);
    }
  }
  const depth = (id: string) => below.get(id)?.size ?? 0;
  const deepest = (list: string[]) => list.sort((x, y) => depth(y) - depth(x))[0];
  const out: FeedNode[] = [];
  const parentOfLoad = (l: string): string | undefined => deepest(ids.filter((d) => w.devices.get(d)?.carried.has(l))) ?? w.byLoad.get(l);
  for (const s of c.supplies) {
    if (out.some((n) => n.id === s.el)) continue;
    const feeder = fedBy.get(s.el);
    // A transformer is one node: its secondary sits where its primary does.
    const parent = feeder === s.el ? (w.byLoad.has(s.el) ? parentOfLoad(s.el) : undefined) : feeder && w.byLoad.has(feeder) ? feeder : undefined;
    out.push({ id: s.el, kind: "supply", ...(parent ? { parent } : {}) });
  }
  for (const id of ids) {
    const p = deepest([...below.get(id)!]) ?? supplyOfDevice.get(id);
    out.push({ id, kind: "device", ...(p ? { parent: p } : {}) });
  }
  for (const l of loads) {
    const p = parentOfLoad(l.id);
    out.push({ id: l.id, kind: "load", ...(p ? { parent: p } : {}) });
  }
  return out;
}

/** A device's highest pole current, amps (NaN where it isn't known). */
export const highestPole = (amps: number[] | undefined): number => (amps?.some((a) => Number.isNaN(a)) ? Number.NaN : Math.max(0, ...(amps ?? [0])));

/** Is a device over its rated current, live or at its max (v0.8 E107)? A warning, amber; a part with no rated current never is. */
export function deviceOver(d: DeviceLoad): { live: boolean; max: boolean } {
  if (!d.ratedA) return { live: false, max: false };
  const live = highestPole(d.poles.live);
  const max = highestPole(d.poles.worst);
  return { live: !Number.isNaN(live) && live > d.ratedA + 1e-9, max: !Number.isNaN(max) && max > d.ratedA + 1e-9 };
}

/** A device's figures as the sheet prints them (v0.8 E107): *0.30 A · max 0.43 A of 2 A* (v0.8 E281: *Live* goes, the first figure is what's drawn now, *max* names the other); three phase, the highest line under it. */
export function deviceFigureLines(d: DeviceLoad, unit: LoadUnit): string[] {
  const amps = (a: number) => (Number.isNaN(a) ? "-- A" : ampsText(a));
  const vaOf = (va: number, a: number) => (unit === "VA" ? vaText(va) : amps(a));
  const rated = d.ratedA ? ` of ${unit === "VA" ? (d.volts ? vaText(d.ratedA * (d.three ? toNeutral(d.volts) : d.volts)) : "-- VA") : ampsRating(d.ratedA)}` : "";
  if (!d.three) return [`${vaOf(d.liveVa ?? 0, highestPole(d.poles.live))} · max ${vaOf(d.worstVa, highestPole(d.poles.worst))}${rated}`];
  const total = (va: number) => loadText(va, unit, d.volts, true);
  return [`${total(d.liveVa ?? 0)} · max ${total(d.worstVa)}`, `A phase: ${phaseText(highestPole(d.poles.live), unit, d.volts)} · max ${phaseText(highestPole(d.poles.worst), unit, d.volts)}${rated}`];
}

/** What a load with no draw shows, where its figure would be (v0.8 E118): grey on the sheet. */
export const NO_DRAW = "no draw set";
/** Why a figure is *-- A* (v0.8 E118): no voltage known where it's worked out. */
export const NO_VOLTS_GIVES = "No voltage is known here: set what its device gives";
export const NO_VOLTS_SUPPLY = "No voltage is known here: set the supply's voltage";
/** The panel's one line for loads with no draw (v0.8 E118): amber, counting them. */
/**
 * The loads with no draw (v0.8 E164), split: the project's devices whose draw isn't set, each once, to open in Devices
 * and type in; and the loads with no device at all, to find on the drawing and give one.
 */
export function noDrawLoads(project: Project, loads: LoadFigure[]): { devices: string[]; bare: LoadFigure[] } {
  const deviceOf = (id: string) =>
    id.startsWith("plant:") ? project.plant.find((x) => x.id === id.split(":")[1])?.device : project.pages.flatMap((pg) => pg.elements).find((e) => e.id === id)?.device;
  const none = loads.filter((l) => l.unset);
  const devices = [...new Set(none.map((l) => deviceOf(l.id)).filter((x): x is string => !!x && !!project.devices?.some((d) => d.id === x)))];
  return { devices, bare: none.filter((l) => !deviceOf(l.id)) };
}

export function noDrawText(n: number): string {
  return n === 1 ? "1 load has no draw set: it counts as 0" : `${n} loads have no draw set: they count as 0`;
}

/**
 * A load's own figures as the sheet and the panel write them (v0.8 E113, E118). A load that's on or off draws
 * the same whenever it's on, so it shows its draw once: *5 VA*, *0.21 A*, three phase a line's. One that feeds a
 * supply (a power supply's input) carries what that feeds, so it keeps *0.21 A · max 0.30 A*. One with no
 * draw reads *no draw set*, and one that can't be given one nothing (v0.9 E959).
 */
export function loadFigureLines(l: LoadFigure, unit: LoadUnit, stacked = false): string[] {
  const fig = (va: number, a: number | undefined) => (unit === "VA" ? vaText(va) : a === undefined || Number.isNaN(a) ? "-- A" : ampsText(a));
  const tail = l.three && unit === "A" ? " a phase" : "";
  if (!l.drawn) return l.unset ? [NO_DRAW] : [];
  if (!l.feeds) return [`${fig(l.worstVa, l.amps.worst)}${tail}`];
  // On the sheet a load's figure stands under it on two short lines, as loads sit close together.
  if (stacked) return [`${fig(l.liveVa ?? 0, l.amps.live)}`, `max ${fig(l.worstVa, l.amps.worst)}${tail}`];
  return [`${fig(l.liveVa ?? 0, l.amps.live)} · max ${fig(l.worstVa, l.amps.worst)}${tail}`];
}

/** A rectangle, in sheet units. */
interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}
const overlaps = (a: Box, b: Box) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

/**
 * Where each part's figures go on the sheet (v0.8 E113): under it, as the entry has them, unless that runs into
 * another part or another figure; then to its right, as it is, broken at its *·*, or broken again before *of*;
 * then above it. With nowhere free, where it runs into the fewest things. Text widths are estimated (`charW` a character), so this keeps blocks
 * apart, not to the millimetre.
 */
export function placeFigures(
  blocks: { id: string; lines: string[]; centre: boolean; body: Box; bbox: Box }[],
  /** What a figure mustn't run into: each part, its texts and its rating with it, by the part's id. */
  parts: { id: string; box: Box; own?: boolean }[],
  lineH: number,
  charW: number,
): Map<string, { x: number; y: number; anchor: "start" | "middle"; lines: string[] }> {
  const out = new Map<string, { x: number; y: number; anchor: "start" | "middle"; lines: string[] }>();
  const taken: Box[] = [];
  for (const b of blocks) {
    const size = (lines: string[]) => ({ w: Math.max(...lines.map((l) => l.length)) * charW, h: lines.length * lineH });
    const broken = b.lines.flatMap((l) => l.split(" · "));
    const narrow = broken.flatMap((l) => l.replace(/ of /, "\u0000of ").split("\u0000"));
    const mid = b.body.x + b.body.w / 2;
    const under = (lines: string[]) => {
      const { w, h } = size(lines);
      return b.centre
        ? { box: { x: mid - w / 2, y: b.bbox.y + b.bbox.h + 0.3, w, h }, x: mid, y: b.bbox.y + b.bbox.h + 1.3, anchor: "middle" as const, lines }
        : { box: { x: b.bbox.x, y: b.bbox.y + b.bbox.h + 0.3, w, h }, x: b.bbox.x, y: b.bbox.y + b.bbox.h + 1.3, anchor: "start" as const, lines };
    };
    // To its right, level with its top or with its foot (below a rating printed at its top right).
    const ownRating = parts.filter((p) => p.id === b.id && p.own && p.box.x >= b.body.x + b.body.w - 0.5).map((p) => p.box.y + p.box.h);
    const top = Math.max(b.body.y, ...ownRating.map((y) => y + 0.2));
    const right = (lines: string[], foot = false) => {
      const { w, h } = size(lines);
      const y = foot ? b.body.y + b.body.h - h : top;
      return { box: { x: b.body.x + b.body.w + 1, y, w, h }, x: b.body.x + b.body.w + 1, y: y + lineH * 0.77, anchor: "start" as const, lines };
    };
    const above = (lines: string[]) => {
      const { w, h } = size(lines);
      return { box: { x: mid - w / 2, y: b.bbox.y - h - 0.6, w, h }, x: mid, y: b.bbox.y - h + 0.4, anchor: "middle" as const, lines };
    };
    const split = broken.length > b.lines.length;
    const tries = [
      under(b.lines),
      right(b.lines),
      right(b.lines, true),
      ...(split ? [right(broken), right(broken, true)] : []),
      ...(narrow.length > broken.length ? [right(narrow), right(narrow, true)] : []),
      above(b.lines),
    ];
    // A part's own rating counts against it; the rest of its own extent doesn't.
    const hits = (t: Box) => parts.filter((p) => (p.id !== b.id || p.own) && overlaps(t, p.box)).length + taken.filter((x) => overlaps(t, x)).length;
    // The first free; with none, the one that runs into the fewest things (under it, all else equal).
    const pick = tries.find((t) => !hits(t.box)) ?? tries.reduce((a, t) => (hits(t.box) < hits(a.box) ? t : a), tries[0]!);
    taken.push(pick.box);
    out.set(b.id, { x: pick.x, y: pick.y, anchor: pick.anchor, lines: pick.lines });
  }
  return out;
}

/** What *Figures* shows on the sheet in Simulate (v0.8 E113): the viewer's, as *Amps / VA* is. */
export type FigureShow = "all" | "supplies" | "loads" | "protection" | "none";

/** The panel's warning line for a device or supply over its rating (v0.8 E107): *F9-49 is over its rating: live 2.6 A of 2 A*. */
export function overText(name: string, over: { live: boolean; max: boolean }, live: string, max: string, of: string): string | undefined {
  if (over.live) return `${name} is over its rating: live ${live} of ${of}`;
  if (over.max) return `${name} can go over its rating: max ${max} of ${of}`;
  return undefined;
}

/** The unit load figures are shown in (v0.8 E103): the viewer's, Simulate's *Amps / VA*. */
export type LoadUnit = "A" | "VA";

/** VA as written: *70 VA*, *4.5 VA*, from 1000 VA up *1.2 kVA*, *25 kVA* (v0.8 E103). */
export function vaText(va: number): string {
  if (va >= 1000) {
    const k = va / 1000;
    return `${k < 10 ? Math.round(k * 10) / 10 : Math.round(k)} kVA`;
  }
  return `${Math.round(va * 10) / 10} VA`;
}
/** Amps as written: *0.30 A*, *12.5 A*. */
export function ampsText(a: number): string {
  return `${a >= 10 ? a.toFixed(1) : a.toFixed(2)} A`;
}

/**
 * A load in the unit picked (v0.8 E103): VA, or amps at `volts` (between lines
 * on three phase, where it's the whole load's line current). Amps need a
 * voltage: with none it reads *-- A*. Nothing falls back from one to the other.
 */
export function loadText(va: number, unit: LoadUnit, volts?: number, threePhase = false): string {
  if (unit === "VA") return vaText(va);
  if (!volts) return "-- A";
  return ampsText(threePhase ? va / (Math.sqrt(3) * volts) : va / volts);
}

/** What a line of a three-phase supply carries (v0.8 E101): amps, or VA at the phase voltage. */
export function phaseText(amps: number, unit: LoadUnit, volts?: number): string {
  if (unit === "A") return ampsText(amps);
  return volts ? vaText(amps * toNeutral(volts)) : "-- VA";
}

/** A supply's figures as the sheet prints them (v0.8 E103, E101): *0.30 A · max 0.43 A of 4.17 A*, and on three phase the highest line. */
export function supplyFigureLines(x: SupplyLoad, unit: LoadUnit): string[] {
  const three = !!x.phases;
  const t = (va: number) => loadText(va, unit, x.volts, three);
  const lines = [`${t(x.liveVa ?? 0)} · max ${t(x.worstVa)}${x.ratingVa ? ` of ${t(x.ratingVa)}` : ""}`];
  if (x.phases) {
    const hi = (v?: number[]) => Math.max(0, ...(v ?? [0]));
    lines.push(`A phase: ${phaseText(hi(x.phases.live), unit, x.volts)} · max ${phaseText(hi(x.phases.worst), unit, x.volts)}`);
  }
  return lines;
}

/** Is a supply over its rating, live or at its max: a warning, amber, never red (v0.8 E107's rule). */
export const overRating = (x: SupplyLoad): { live: boolean; max: boolean } => ({
  live: !!x.ratingVa && (x.liveVa ?? 0) > x.ratingVa,
  max: !!x.ratingVa && x.worstVa > x.ratingVa,
});

/** Does the project say any draws or ratings at all? */
export function usesLoads(project: Project): boolean {
  return !!project.devices?.some((d) => positive(d.va) || positive(d.ratingVa));
}
