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
 * with no draw count as nothing, and are counted.
 */
import type { Element, IoPoint, PlantItem, Project } from "./model";
import type { Gives } from "./devices";
import { type Circuit, type SimState } from "./sim";
import { elementGives, plantGives } from "./supplies";
import { supplyOf } from "./conductors";

/** A power supply's efficiency when none is set. */
export const DEFAULT_EFFICIENCY = 0.85;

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
}

class UF {
  private p = new Map<string, string>();
  find(x: string): string {
    let r = x;
    while (this.p.has(r) && this.p.get(r) !== r) r = this.p.get(r)!;
    return r;
  }
  union(a: string, b: string) {
    const ra = this.find(a);
    const rb = this.find(b);
    if (ra !== rb) this.p.set(ra, rb);
  }
}

const positive = (v: unknown): number | undefined => (typeof v === "number" && Number.isFinite(v) && v > 0 ? v : undefined);
const POINT = /^plant:([^:]+):(.+)$/;

const deviceOf = (project: Project, id: string | undefined) => (id ? project.devices?.find((d) => d.id === id) : undefined);

/** A part's draw: its device's. */
function elementVa(project: Project, el: Element): number | undefined {
  return positive(deviceOf(project, el.device)?.va);
}

/** A plant item's or module's draw: its device's. */
function plantVa(project: Project, m: PlantItem): number | undefined {
  return positive(deviceOf(project, m.device)?.va);
}

/**
 * Every supply's load. With `state`, the live figure too. `undrawn` counts
 * the loads a supply reaches that have no draw set.
 */
export function supplyLoads(project: Project, c: Circuit, state?: SimState): { supplies: SupplyLoad[]; undrawn: number } {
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
    if (!p) return undefined;
    // A controller's power supply module carries the whole controller's draw, its own with it.
    if (p.item.module) {
      if (p.pt.form !== "supply-in") return undefined;
      const ctrl = (project.controllers ?? []).find((x) => x.slots.some((s) => s.module === p.item.id));
      const mods = ctrl ? project.plant.filter((x) => x.module && ctrl.slots.some((s) => s.module === x.id)) : [p.item];
      const sum = mods.reduce((a, m) => a + (plantVa(project, m) ?? 0), 0);
      return sum || undefined;
    }
    // A plant item draws through its first supply in or powered in.
    const first = (p.item.points ?? []).find((q) => q.form === "supply-in" || q.form === "powered-in");
    return first?.name === p.pt.name ? plantVa(project, p.item) : undefined;
  };

  // The supplies each load feeds, and how efficiently.
  const feeds = new Map<string, { supply: string; eff: number }[]>();
  const feedOf = (supplyId: string): string | undefined => {
    if (els.get(supplyId)?.symbol === "transformer") return supplyId;
    const p = pointOf(supplyId);
    if (!p) return undefined;
    const input = (p.item.points ?? []).find((q) => q.form === "supply-in" || q.form === "powered-in");
    return input ? `plant:${p.item.id}:${input.name}` : undefined;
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
  for (const s of c.supplies) {
    const f = feedOf(s.el);
    if (f) feeds.set(f, [...(feeds.get(f) ?? []), { supply: s.el, eff: effOf(s.el) }]);
  }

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
    return (el ? elementGives(project, el) : plantGives(project, p?.item)) ?? (el ? (el.symbol === "transformer" ? deviceOf(project, el.device)?.gives : undefined) : deviceOf(project, p?.item.device)?.gives);
  };
  const voltsCache = new Map<string, number | undefined>();
  const voltsOf = (id: string): number | undefined => {
    if (voltsCache.has(id)) return voltsCache.get(id);
    const s = c.supplies.find((x) => x.el === id);
    const v = positive(givesOfSupply(id)?.v) ?? (s ? s.phases.map(supplyOfNode).find((x) => x) : undefined);
    voltsCache.set(id, v);
    return v;
  };

  const solve = (mode: "worst" | "live") => {
    const uf = new UF();
    for (const l of c.links) if (mode === "worst" || l.closed(state!)) uf.union(l.a, l.b);
    const supplies = c.supplies.filter((s) => mode === "worst" || !s.when || !!state!.energised[s.when]);
    const order = supplies.map((s) => ({ s, ph: s.phases.map((p) => uf.find(p)), ret: new Set(s.ret.map((r) => uf.find(r))) }));
    const byLoad = new Map<string, string>();
    /** Which of its supply's lines each load is on, and whether it returns on its neutral (v0.8 E101). */
    const linesOf = new Map<string, { lines: number[]; neutral: boolean }>();
    const reached: string[] = [];
    for (const l of c.loads) {
      if (l.kind === "dry") continue;
      if (mode === "live" && !(l.kind === "lamp" ? state!.lamps[l.el] : state!.energised[l.el])) continue;
      const ends = [l.a, ...(l.more ?? []), l.b].map((n) => uf.find(n));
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
      for (const [load, s] of byLoad) if (s === supply) sum += draw(load);
      busy.delete(supply);
      totals.set(supply, sum);
      return sum;
    };
    const draw = (load: string): number => (own(load) ?? 0) + (feeds.get(load) ?? []).reduce((a, f) => a + total(f.supply) / f.eff, 0);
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
        const each = at.neutral ? va / n / (v / Math.sqrt(3)) : n === 2 ? va / v : n === 3 ? va / (Math.sqrt(3) * v) : 0;
        for (const i of at.lines) amps[i] = amps[i]! + each;
      }
      phases.set(s.el, amps);
    }
    return { totals, reached, phases };
  };

  const worst = solve("worst");
  const live = state ? solve("live") : undefined;
  const undrawn = worst.reached.filter((l) => !own(l) && !feeds.has(l)).length;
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
    const ratingVa = el ? (el.symbol === "transformer" ? positive(deviceOf(project, el.device)?.ratingVa) : undefined) : positive(deviceOf(project, p?.item.device)?.ratingVa);
    const ph = worst.phases.get(s.el);
    out.push({
      id: s.el,
      name: c.names.get(s.el) ?? s.el,
      ...(gives ? { gives } : {}),
      ...(volts ? { volts } : {}),
      ...(ratingVa ? { ratingVa } : {}),
      ...(live ? { liveVa: live.totals.get(s.el) ?? 0 } : {}),
      worstVa: worst.totals.get(s.el) ?? 0,
      ...(ph ? { phases: { worst: ph, ...(live ? { live: live.phases.get(s.el) ?? [0, 0, 0] } : {}) } } : {}),
    });
  }
  return { supplies: out, undrawn };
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
  return volts ? vaText((amps * volts) / Math.sqrt(3)) : "-- VA";
}

/** A supply's figures as the sheet prints them (v0.8 E103, E101): *Live 0.30 A · max 0.43 A of 4.17 A*, and on three phase the highest line. */
export function supplyFigureLines(x: SupplyLoad, unit: LoadUnit): string[] {
  const three = !!x.phases;
  const t = (va: number) => loadText(va, unit, x.volts, three);
  const lines = [`Live ${t(x.liveVa ?? 0)} · max ${t(x.worstVa)}${x.ratingVa ? ` of ${t(x.ratingVa)}` : ""}`];
  if (x.phases) {
    const hi = (v?: number[]) => Math.max(0, ...(v ?? [0]));
    lines.push(`A phase: live ${phaseText(hi(x.phases.live), unit, x.volts)} · max ${phaseText(hi(x.phases.worst), unit, x.volts)}`);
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
