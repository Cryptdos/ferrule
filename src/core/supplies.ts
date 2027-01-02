/**
 * What a supply gives and what a load takes (v0.4.x M11), and the checks
 * built on it: a load fed from a supply it can't take (M11), a distribution
 * with loads and nothing supplying it (F2).
 *
 * Gives (one value): the Incoming supply part, from the supply it picks (its
 * voltage, AC or DC by its system, v0.6 E29), and the device of a transformer or of a plant
 * item with a supply out or powered out (v0.5 A38). Takes (24 V AC or DC is
 * two): the device of a coil, timer coil or lamp, or of a plant item with a
 * supply in or powered in, a controller's power supply module included.
 * Unset means not stated.
 * A load across two of an Incoming supply's conductors is fed what's between
 * them: 230 V between a line and Neutral of a 400 V three-phase supply, 30 V
 * between +V and -V of a ±15 V one.
 */
import type { ConductorRole, Distribution, Element, IoPoint, PlantItem, Project, Supply, SupplyType } from "./model";
import { voltageSupplies } from "./voltage";
import { roleFeeds, systemOf, toNeutral, voltageBand } from "./model";
import { isBar, roleTerminal, supplyRoles, isProtective } from "./symbols";
import { isFieldLink, netJoins } from "./conductors";
import { givesOf, takesList, type ProjectDevice, type Taken } from "./devices";
import { linePins } from "./points";
import { lowVoltageOf } from "./iotype";
import { socketTakes } from "./sockets";
import { circuitOf, pinNode, type Circuit } from "./sim";
import { UnionFind } from "./unionfind";

/** "24 V DC", "24VDC", "230 V AC", "24vac" → a supply type; anything else → undefined. */
export function parseSupply(text: string): SupplyType | undefined {
  const m = /^\s*(\d+(?:\.\d+)?)\s*v?\s*(ac|dc)\s*$/i.exec(text.replace(/\s+/g, " "));
  if (!m) return undefined;
  const v = Number(m[1]);
  return v > 0 ? { v, ac: m[2]!.toLowerCase() === "ac" } : undefined;
}

/** A list typed as "24 V AC, 24 V DC" or "24 V AC/DC". */
export function parseSupplies(text: string): SupplyType[] {
  const out: SupplyType[] = [];
  for (const part of text.split(/[,;]/)) {
    const both = /^\s*(\d+(?:\.\d+)?)\s*v?\s*ac\s*\/\s*dc\s*$/i.exec(part);
    const got = both ? [{ v: Number(both[1]), ac: true }, { v: Number(both[1]), ac: false }] : [parseSupply(part)].filter((x): x is SupplyType => !!x);
    for (const g of got) if (!out.some((o) => o.v === g.v && o.ac === g.ac)) out.push(g);
  }
  return out;
}

export const formatSupply = (s: SupplyType & { to?: number }) => `${s.v}${s.to ? `–${s.to}` : ""} V ${s.ac ? "AC" : "DC"}`;
const formatSupplies = (s: (SupplyType & { to?: number })[]) => s.map(formatSupply).join(", ");
/** The same supply: AC or DC alike, and the voltage within 3% (400 V's 230.9 V to a line and Neutral is 230 V). */
const same = (a: SupplyType, b: SupplyType) => a.ac === b.ac && Math.abs(a.v - b.v) <= 0.03 * Math.max(a.v, b.v);
/** What's taken takes this supply (v0.8 E370): the same, or, for a range, AC or DC alike and the voltage within it (3% either side). */
const takesIt = (t: Taken, b: SupplyType) => (t.to ? t.ac === b.ac && b.v >= t.v * 0.97 && b.v <= t.to * 1.03 : same(t, b));

/** The supply an Incoming supply part picks (v0.6 E29). */
function pickedSupply(project: Project, el: Element): Supply | undefined {
  return el.symbol === "supply" && typeof el.params.supply === "string" ? project.supplies.find((x) => x.id === el.params.supply) : undefined;
}

/**
 * What's between two of a supply's conductors (v0.6 E29): the voltage is
 * between lines, so a line to Neutral of a three-phase supply is it over √3;
 * on a DC split supply it's either side of M, so +V to -V is twice it.
 */
export function voltageAcross(s: Pick<Supply, "voltage" | "system">, a: ConductorRole, b: ConductorRole): number {
  if (a === b) return 0;
  const feeds = [a, b].filter(roleFeeds).length;
  if (feeds === 2) return s.system === "dc-split" ? 2 * s.voltage : s.voltage;
  // Line to neutral on three phase: the nominal voltage, 230 from 400 (v0.8 E123).
  if (feeds === 1 && (s.system === "3ph" || s.system === "3ph-n")) return toNeutral(s.voltage);
  return feeds === 1 ? s.voltage : 0;
}

/** Parts Check reads for what they take against what feeds them: their device says (v0.5 A38); a socket outlet itself (v0.9 E219). */
const TAKERS = new Set(["coil", "lamp", "socket"]);

const deviceOf = (project: Project, id: string | undefined) => (id ? project.devices?.find((d) => d.id === id) : undefined);

/** What a placed part gives, if it's a supply and says: an incoming supply its own, a transformer its device's. */
export function elementGives(project: Project, el: Element): SupplyType | undefined {
  if (el.symbol === "supply") {
    const s = pickedSupply(project, el);
    return s && s.voltage > 0 ? { v: s.voltage, ac: systemOf(s.system).ac } : undefined;
  }
  if (el.symbol === "transformer") return givesOf(deviceOf(project, el.device)?.gives);
  return undefined;
}

/** What a placed part takes, if it's a load and its device says. */
function elementAccepts(project: Project, el: Element): SupplyType[] {
  if (el.symbol === "socket") return [socketTakes(el)];
  return TAKERS.has(el.symbol) ? takesList(deviceOf(project, el.device)?.takes) : [];
}

/**
 * What a plant item's supply out gives: its device's (v0.5 A38); where it has none to say, its *Power output*'s voltage
 * (v0.9 E611), the point named, or its only one.
 */
export const plantGives = (project: Project, item: PlantItem | undefined, point?: string): SupplyType | undefined => {
  if (!item) return undefined;
  const dev = givesOf(deviceOf(project, item.device)?.gives);
  if (dev) return dev;
  const outs = (item.points ?? []).filter((q) => q.form === "supply-out" || q.form === "supply-io");
  const q = point ? outs.find((x) => x.name === point) : outs.length === 1 ? outs[0] : undefined;
  const v = q && !item.module ? voltageSupplies(q.signal) : [];
  return v.length === 1 ? v[0] : undefined;
};

/**
 * What a plant item's supply in takes: its device's (v0.5 A38); where it has none to say, the point's voltage (v0.9 E611,
 * ruled 15:19: a voltage picked is stated, as a device's *Takes* is; *24 V AC/DC* passes either feed). Its roles are
 * never read.
 */
const plantTakes = (project: Project, item: PlantItem | undefined, point?: IoPoint): SupplyType[] => {
  if (!item) return [];
  const dev = takesList(deviceOf(project, item.device)?.takes);
  if (dev.length || item.module || !point) return dev;
  return voltageSupplies(point.signal);
};

/** The first few of some names, and how many more there are: *R1-4, R1-6, R1-9 and 12 more*. */
export const firstFew = (names: readonly string[], most = 3): string => (names.length <= most + 1 ? names.join(", ") : `${names.slice(0, most).join(", ")} and ${names.length - most} more`);

interface SupplyFinding {
  level: "error" | "warning" | "info";
  message: string;
  ids: string[];
  key?: string;
  inDevices?: string[];
  /** The conductor it's about. */
  dist?: string;
}


interface Reach {
  c: Circuit;
  uf: UnionFind;
  /** Each supply: what it is, its name, what it gives, the component of each phase. */
  supplies: { el: string; name: string; gives?: SupplyType; phases: Set<string>; rets: Set<string>; picked?: Supply; roles?: Map<string, ConductorRole> }[];
}

/**
 * What can reach what through any closed path: every switch closed, every
 * join made, loads cutting the circuit. A load is reached by a supply when
 * either of its ends shares a component with one of the supply's phases.
 */
function reach(project: Project, c = circuitOf(project)): Reach {
  const uf = new UnionFind();
  for (const l of c.links) uf.union(l.a, l.b);
  const els = new Map(project.pages.flatMap((pg) => pg.elements.map((e) => [e.id, e] as const)));
  const supplies = c.supplies.map((s) => {
    let gives: SupplyType | undefined;
    const el = els.get(s.el);
    // An Incoming supply's conductors by role, for what a load between two of them is fed.
    const picked = el ? pickedSupply(project, el) : undefined;
    const roles = new Map<string, ConductorRole>();
    if (el && picked) {
      const order = supplyRoles(el);
      const feeds = order.filter(roleFeeds);
      const ret = order.find((r) => !roleFeeds(r));
      s.phases.forEach((n, i) => feeds[i] && roles.set(uf.find(n), feeds[i]!));
      if (ret) s.ret.forEach((n) => roles.set(uf.find(n), ret));
    }
    if (el) gives = elementGives(project, el);
    else {
      const m = /^plant:([^:]+):(.+)$/.exec(s.el);
      if (m) gives = plantGives(project, project.plant.find((p) => p.id === m[1]), m[2]);
    }
    return {
      el: s.el,
      name: c.names.get(s.el) ?? s.el,
      ...(gives ? { gives } : {}),
      phases: new Set(s.phases.map((n) => uf.find(n))),
      rets: new Set(s.ret.map((n) => uf.find(n))),
      ...(picked ? { picked, roles } : {}),
    };
  });
  return { c, uf, supplies };
}

/** What a load takes, by the circuit's load id (an element, or a plant point's ref). */
function loadAccepts(project: Project, id: string): SupplyType[] | null {
  const m = /^plant:([^:]+):(.+)$/.exec(id);
  if (m) {
    const item = project.plant.find((p) => p.id === m[1]);
    const pt = item?.points?.find((q) => q.name === m[2]);
    // A plant's power input (v0.6 E25, E30): a digital input's voltage is its Signal, compared by CK-57.
    // A power in/out (v0.8 E174) is read as a load too, whichever it's wired as.
    if (!pt || (pt.form !== "supply-in" && pt.form !== "supply-io")) return null;
    return plantTakes(project, item, pt);
  }
  const el = project.pages.flatMap((pg) => pg.elements).find((e) => e.id === id);
  if (!el || (!TAKERS.has(el.symbol) && el.symbol !== "transformer")) return null;
  // A transformer's primary takes what its device says (v0.6 E30).
  if (el.symbol === "transformer") return takesList(deviceOf(project, el.device)?.takes);
  return elementAccepts(project, el);
}

/** A conductor of a supply (v0.6 E29), as a check sees it: the supply, the conductor and its role. */
interface On {
  supply: Supply;
  dist: Distribution;
  /** Reached only past another supply's conductor, as the mains behind a pan's isolator are from its ways (v0.9 E153). */
  behind?: true;
}

/**
 * The supply conductors on each wire (v0.6 E30): the blocks and rails that
 * pick a conductor, and an Incoming supply's arrows by role. By conductor id.
 */
export function conductorsOnWires(project: Project): Map<string, On[]> {
  const out = new Map<string, On[]>();
  const byId = new Map(project.pages.flatMap((pg) => pg.elements.map((e) => [e.id, e] as const)));
  const add = (cond: string, d: Distribution | undefined) => {
    const supply = d && project.supplies.find((x) => x.id === d.supply);
    if (!d || !supply) return;
    const list = out.get(cond) ?? [];
    if (!list.some((x) => x.dist.id === d.id)) list.push({ supply, dist: d });
    out.set(cond, list);
  };
  for (const c of project.conductors) {
    for (const [id, t] of c.terminals) {
      const el = byId.get(id);
      if (!el) continue;
      if (isBar(el) && typeof el.params.dist === "string") add(c.id, project.distributions.find((d) => d.id === el.params.dist));
      const picked = pickedSupply(project, el);
      if (picked) {
        const role = supplyRoles(el).find((r) => roleTerminal(r) === t);
        if (role) add(c.id, project.distributions.find((d) => d.supply === picked.id && d.role === role && !d.from));
      }
    }
  }
  return out;
}

/** A switched line's ids back to its supply's own line: its line, that line's line… (E49). */
function switchedFromChain(project: Project, d: Distribution): string[] {
  const out: string[] = [];
  let at = d.from;
  while (at && !out.includes(at)) {
    out.push(at);
    at = project.distributions.find((x) => x.id === at)?.from;
  }
  return out;
}

/** "Mains L", "Controls CCT". */
const named = (o: On) => `${o.supply.name} ${o.dist.name}`;
const feeds = (o: On) => roleFeeds(o.dist.role);
/** A supply's first return conductor's role, by its system: Neutral, 0V or M; none for three phase without N. */
const returnRole = (s: Supply): ConductorRole | undefined => systemOf(s.system).roles.find((r) => !roleFeeds(r));
const givesOfSupply = (s: Supply): SupplyType => ({ v: s.voltage, ac: systemOf(s.system).ac });

/** The supply conductors on each part of the circuit joined by any path, every switch closed. */
function byRootOf(wires: Map<string, On[]>, r: Reach): Map<string, On[]> {
  const byRoot = new Map<string, On[]>();
  for (const [cond, list] of wires) {
    const root = r.uf.find(cond);
    const have = byRoot.get(root) ?? [];
    for (const o of list) if (!have.some((x) => x.dist.id === o.dist.id)) have.push(o);
    byRoot.set(root, have);
  }
  return byRoot;
}

/**
 * The supply conductors each end of each load reaches, every switch closed
 * (v0.6 E30): by the circuit's components with every link made. Where that's more than one (a supply, a line
 * or a neutral switched onto another, v0.9 E153, E161), the nearest first, so what's said names the rails a load is on and not those behind a switch.
 */
function onEnds(project: Project, r: Reach): (node: string) => On[] {
  const wires = conductorsOnWires(project);
  const byRoot = byRootOf(wires, r);
  let next: Map<string, string[]> | undefined;
  const kept = new Map<string, On[]>();
  const nearest = (node: string, all: On[]): On[] => {
    if (!next) {
      next = new Map();
      const on = next;
      const to = (a: string, b: string) => void (on.get(a)?.push(b) ?? on.set(a, [b]));
      for (const l of r.c.links) {
        to(l.a, l.b);
        to(l.b, l.a);
      }
    }
    const met = new Map<string, On>();
    const seen = new Set<string>();
    const queue: [string, string | undefined][] = [[node, undefined]];
    for (let i = 0; i < queue.length; i++) {
      const [at, past] = queue[i]!;
      if (seen.has(`${at} ${past ?? ""}`)) continue;
      seen.add(`${at} ${past ?? ""}`);
      const here = wires.get(at) ?? [];
      for (const o of here) {
        const was = met.get(o.dist.id);
        const behind = !!past && past !== o.supply.id;
        if (!was) met.set(o.dist.id, { supply: o.supply, dist: o.dist, ...(behind ? { behind: true as const } : {}) });
        else if (!behind) delete was.behind;
      }
      for (const b of next.get(at) ?? []) queue.push([b, past ?? here[0]?.supply.id]);
    }
    const out = [...met.values()];
    return [...out.filter((o) => !o.behind), ...out.filter((o) => o.behind), ...all.filter((o) => !met.has(o.dist.id))];
  };
  return (node) => {
    const all = byRoot.get(r.uf.find(node)) ?? [];
    // One supply's, each a different conductor of it: nothing to choose between.
    if (new Set(all.map((o) => o.supply.id)).size < 2 && new Set(all.map((o) => o.dist.role)).size === all.length) return all;
    if (!kept.has(node)) kept.set(node, nearest(node, all));
    return kept.get(node)!;
  };
}

/**
 * A field core's band (v0.6 E43, from E29's): low voltage where its conductor
 * reaches a low-voltage supply's conductor, every switch closed, loads
 * cutting, or the output of a transformer or plant power output whose device
 * gives a low voltage; otherwise extra-low, a core on no supply (a 0–10 V
 * signal) included. A power output whose device doesn't say what it gives is
 * in the band of its plant's power input (v0.9 E257): a drive's motor cable
 * is at the voltage the drive's fed with, and what it feeds in its turn too.
 * A plant's own voltage on a digital point is low where its *Signal* says so
 * (v0.9 E952): *Relay, 230 V AC*, on its way through the panel and back.
 */
export function conductorBand(project: Project, c = circuitOf(project)): (conductor: string) => "lv" | "elv" {
  const r = reach(project, c);
  // Whichever it reaches, near or behind a switch: a band asks no more.
  const lvRoots = new Set([...byRootOf(conductorsOnWires(project), r)].filter(([, on]) => on.some((o) => voltageBand(o.supply) === "lv")).map(([root]) => root));
  const lvSources = r.supplies.filter((s) => s.gives && !s.picked && voltageBand({ voltage: s.gives.v, system: s.gives.ac ? "1ph" : "dc" }) === "lv");
  for (const item of project.plant) if (!item.module) for (const q of item.points ?? []) if (lowVoltageOf(q)) for (const t of q.pins) lvRoots.add(r.uf.find(pinNode(item.id, t)));
  const lv = (node: string): boolean => {
    const root = r.uf.find(node);
    return lvRoots.has(root) || lvSources.some((s) => s.phases.has(root) || s.rets.has(root));
  };
  let unsaid = r.supplies.filter((s) => !s.gives && !s.picked).flatMap((s) => {
    const m = /^plant:([^:]+):(.+)$/.exec(s.el);
    const item = m ? project.plant.find((p) => p.id === m[1]) : undefined;
    if (!item || item.points?.find((q) => q.name === m![2])?.form !== "supply-out") return [];
    const fed = (item.points ?? []).filter((q) => q.form === "supply-in").flatMap(linePins).map((t) => pinNode(item.id, t));
    return fed.length ? [{ s, fed }] : [];
  });
  // Round again while one more is found: an output can feed the next plant's power input.
  for (let more = true; more; ) {
    const found = unsaid.filter((x) => x.fed.some(lv));
    more = found.length > 0;
    lvSources.push(...found.map((x) => x.s));
    unsaid = unsaid.filter((x) => !found.includes(x));
  }
  return (conductor) => (lv(conductor) ? "lv" : "elv");
}

/**
 * What's between a load's two ends, every switch closed (v0.6 E30): the supplies whose conductors they're on, those it's wired
 * from before any a switch away (v0.9 E153); or, on no supply's conductors at all, a transformer or a power supply wired
 * straight to it. `gives` is none where that one doesn't say.
 */
function acrossLoad(r: Reach, at: (node: string) => On[], l: Circuit["loads"][number]): { name: string; gives?: SupplyType }[] {
  const [ona, onb] = [at(l.a), at(l.b)];
  if (!ona.length && !onb.length) {
    const ends = [r.uf.find(l.a), r.uf.find(l.b)];
    return r.supplies.filter((s) => ends.some((e) => s.phases.has(e))).map((s) => ({ name: s.name, ...(s.gives ? { gives: s.gives } : {}) }));
  }
  const by = new Map<string, { s: Supply; a?: ConductorRole; b?: ConductorRole; own?: true }>();
  const own = (o: On) => (o.behind ? {} : { own: true as const });
  for (const o of ona) by.set(o.supply.id, { ...(by.get(o.supply.id) ?? { s: o.supply }), a: o.dist.role, ...own(o) });
  for (const o of onb) by.set(o.supply.id, { ...(by.get(o.supply.id) ?? { s: o.supply }), b: o.dist.role, ...own(o) });
  const across = [...by.values()].filter((x) => x.a && x.b && x.a !== x.b && (roleFeeds(x.a) || roleFeeds(x.b)));
  return (across.some((x) => x.own) ? across.filter((x) => x.own) : across).map((x) => ({ name: x.s.name, gives: { v: voltageAcross(x.s, x.a!, x.b!), ac: systemOf(x.s.system).ac } }));
}
/** What each load is fed with, as it's wired (v0.9 E914), by its id: what a coil or a lamp whose device says no voltage is picked by. */
export function fedWith(project: Project, c = circuitOf(project)): Map<string, SupplyType> {
  const r = reach(project, c);
  const at = onEnds(project, r);
  const out = new Map<string, SupplyType>();
  for (const l of c.loads) {
    if (out.has(l.el) || l.lines?.length === 3) continue;
    const gives = acrossLoad(r, at, l).find((x) => x.gives)?.gives;
    if (gives) out.set(l.el, { ...gives, v: Math.round(gives.v) });
  }
  return out;
}

/**
 * M11: a load that says what it accepts, fed from a supply that gives
 * something else (*K3 takes 24 V AC; it's fed from G1, 24 V DC*), and one
 * line for the devices that don't say, named (v0.9 E929); a load with no device is CK-19's. Loads no supply reaches are F2's.
 */
export function supplyChecks(project: Project, c = circuitOf(project)): SupplyFinding[] {
  const out: SupplyFinding[] = [];
  const r = reach(project, c);
  const at = onEnds(project, r);
  /** The devices that don't say, and the loads each leaves unsaid. */
  const silent = new Map<ProjectDevice, Set<string>>();
  const unsaid = (l: Circuit["loads"][number]) => {
    const plant = /^plant:([^:]+):/.exec(l.el)?.[1];
    const d = deviceOf(project, plant ? project.plant.find((p) => p.id === plant)?.device : project.pages.flatMap((pg) => pg.elements).find((e) => e.id === l.el)?.device);
    if (d) silent.get(d)?.add(l.el) ?? silent.set(d, new Set([l.el]));
  };
  for (const l of c.loads) {
    if (l.kind === "dry") continue;
    const takes = loadAccepts(project, l.el);
    if (takes === null) continue;
    // A three-line load (v0.8 E165): read at the voltage between its lines, or line to neutral where a Neutral of its
    // own reaches the supply's, with every switch closed. One finding a load; E124's say a line that's wrong.
    const three = l.lines?.length === 3 ? threeLineTakes(project, c, l, at, takes) : undefined;
    if (three !== undefined) {
      if (three === "unstated") unsaid(l);
      else if (three) out.push(three);
      continue;
    }
    const fed = acrossLoad(r, at, l);
    if (!fed.length) continue;
    if (!takes.length) {
      unsaid(l);
      continue;
    }
    const who = c.names.get(l.el) ?? l.el;
    const ids = /^plant:/.test(l.el) ? [] : [l.el];
    for (const { name, gives } of fed) {
      if (!gives || takes.some((t) => takesIt(t, gives))) continue;
      out.push({ level: "warning", message: `${who} takes ${formatSupplies(takes)}; it's fed from ${name}, ${formatSupply({ ...gives, v: Math.round(gives.v) })}`, ids });
    }
  }
  out.push(...lineChecks(c, at));
  out.push(...sourceChecks(project, c, r, at));
  out.push(...returnChecks(project, c, r, at));
  if (silent.size) {
    const names = [...silent.keys()].map((d) => d.name);
    const loads = [...silent.values()].flatMap((x) => [...x]);
    out.push({
      level: "warning",
      key: "device-takes",
      message: `${names.length === 1 ? `${names[0]} doesn't say what supply it takes` : `${names.length} devices don't say what supply they take (${names.slice(0, 3).join("; ")}${names.length > 3 ? ` and ${names.length - 3} more` : ""})`}, so what feeds ${firstFew(loads.map((el) => c.names.get(el) ?? el))} can't be checked: say it in Devices…`,
      ids: loads.filter((el) => !el.startsWith("plant:")),
      inDevices: [...silent.keys()].map((d) => d.id),
    });
  }
  return out;
}

/**
 * What a three-line load takes against its supply (v0.8 E165): a plant's Power input with three
 * Lines, all on lines of one three-phase supply (anything else is E124's, `lineChecks`). Its device
 * taking the voltage between lines is right, neutral or not; taking the voltage line to neutral, right where a Neutral
 * of its own reaches the supply's, and otherwise a warning, *U1-8 takes 230 V AC; with no neutral it's across 400 V*;
 * anything else the *takes* finding as for any load. Its device not saying: counted with the loads that don't.
 * Undefined where it isn't on three lines of one supply, so nothing is said here.
 */
function threeLineTakes(project: Project, c: Circuit, l: Circuit["loads"][number], at: (node: string) => On[], takes: SupplyType[]): SupplyFinding | null | "unstated" | undefined {
  const isLine = (x: On) => x.dist.role === "l1" || x.dist.role === "l2" || x.dist.role === "l3";
  const lines = l.lines!.map((n) => at(n).find(isLine));
  const S = lines[0]?.supply;
  if (!S || lines.some((x) => !x || x.supply.id !== S.id) || new Set(lines.map((x) => x!.dist.role)).size !== 3) return undefined;
  if (!takes.length) return "unstated";
  const ac = systemOf(S.system).ac;
  const across = { v: S.voltage, ac };
  const toN = { v: toNeutral(S.voltage), ac };
  // Its own return: a Neutral on the supply's neutral. With none, its load's second end is its second line.
  const neutral = l.b !== l.lines![1] && at(l.b).some((x) => x.supply.id === S.id && x.dist.role === "neutral");
  if (takes.some((t) => takesIt(t, across))) return null;
  if (takes.some((t) => takesIt(t, toN))) {
    if (neutral) return null;
    const who = c.names.get(l.el) ?? l.el;
    return { level: "warning", message: `${who} takes ${formatSupplies(takes)}; with no neutral it's across ${S.voltage} V`, ids: /^plant:/.test(l.el) ? [] : [l.el] };
  }
  const who = c.names.get(l.el) ?? l.el;
  const gives = neutral ? toN : across;
  return { level: "warning", message: `${who} takes ${formatSupplies(takes)}; it's fed from ${S.name}, ${formatSupply(gives)}`, ids: /^plant:/.test(l.el) ? [] : [l.el] };
}

/**
 * A three-line load on three different lines (v0.8 E124): a plant's Power input with three Lines, each on a different line of one three-phase supply, read with every switch closed. One
 * warning a load, saying what's wrong: *M1: V and W are both on L2*, *M1: W isn't on a line* (on a neutral, on
 * another supply, or on nothing that's fed). A load none of whose terminals is on any supply's conductor is
 * unwired, and left to the findings that say so. Which way round they are isn't checked: a reversing starter swaps
 * two on purpose. Wiring, not loads: nothing here reads a draw or a rating.
 */
function lineChecks(c: Circuit, at: (node: string) => On[]): SupplyFinding[] {
  const out: SupplyFinding[] = [];
  const and = (xs: string[]) => (xs.length < 2 ? (xs[0] ?? "") : `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}`);
  for (const l of c.loads) {
    if (!l.lines || l.lines.length !== 3) continue;
    const names = l.lineNames ?? ["1", "2", "3"];
    const ons = l.lines.map((n) => at(n));
    if (ons.every((o) => !o.length)) continue;
    // Each terminal's line: a three-phase supply's L1, L2 or L3.
    const line = ons.map((o) => o.find((x) => (x.dist.role === "l1" || x.dist.role === "l2" || x.dist.role === "l3")));
    const said: string[] = [];
    const byLine = new Map<string, { name: string; terms: string[] }>();
    line.forEach((x, i) => {
      if (!x) return;
      const g = byLine.get(x.dist.id) ?? { name: x.dist.name, terms: [] };
      g.terms.push(names[i]!);
      byLine.set(x.dist.id, g);
    });
    for (const g of byLine.values()) if (g.terms.length > 1) said.push(`${and(g.terms)} are ${g.terms.length === 2 ? "both" : "all"} on ${g.name}`);
    // What each terminal that's not on a line is on (v0.8 E170): *W is on N*, *W is on Controls L, not a line of
    // Mains*, *W isn't wired to a supply*; terminals saying the same said together.
    const S = line.find((x) => x)?.supply;
    const what = new Map<string, string[]>();
    names.forEach((name, i) => {
      if (line[i]) return;
      const o = ons[i]!;
      const own = S ? o.find((x) => x.supply.id === S.id) : undefined;
      // With every switch closed a conductor can reach a line and the lines switched from it: name the line itself.
      const first = o.find((x) => !x.dist.from) ?? o[0];
      const k = !first ? "-" : own ? `same:${own.dist.name}` : `other:${named(first)}`;
      what.set(k, [...(what.get(k) ?? []), name]);
    });
    for (const [k, terms] of what) {
      const one = terms.length === 1;
      if (k === "-") said.push(`${and(terms)} ${one ? "isn't" : "aren't"} wired to a supply`);
      else if (k.startsWith("same:")) said.push(`${and(terms)} ${one ? "is" : "are"} on ${k.slice(5)}`);
      else said.push(`${and(terms)} ${one ? "is" : "are"} on ${k.slice(6)}${S ? `, not a line of ${S.name}` : ""}`);
    }
    if (!said.length) continue;
    const who = c.names.get(l.el) ?? l.el;
    out.push({ level: "warning", message: `${who}: ${said.join("; ")}`, ids: /^plant:/.test(l.el) ? [] : [l.el] });
  }
  return out;
}

/**
 * A source against what it feeds (v0.6 E30): a transformer's or a power
 * supply's output, against each supply it reaches, every switch closed:
 * *T1 gives 24 V AC; its output is wired to Mains, 230 V AC.* Only once its
 * device says what it gives. An Incoming supply picks its supply: it needs none.
 */
function sourceChecks(project: Project, c: Circuit, r: Reach, at: (node: string) => On[]): SupplyFinding[] {
  const out: SupplyFinding[] = [];
  const els = new Map(project.pages.flatMap((pg) => pg.elements.map((e) => [e.id, e] as const)));
  for (const s of c.supplies) {
    const el = els.get(s.el);
    const m = /^plant:([^:]+):(.+)$/.exec(s.el);
    const item = m ? project.plant.find((p) => p.id === m[1]) : undefined;
    const isSource = el?.symbol === "transformer" || !!item?.points?.some((q) => q.name === m![2] && (q.form === "supply-out" || q.form === "supply-io"));
    if (!isSource) continue;
    const gives = el ? elementGives(project, el) : plantGives(project, item, m?.[2]);
    if (!gives) continue;
    const ph = s.phases.flatMap(at);
    const rt = s.ret.flatMap(at);
    const seen = new Set<string>();
    for (const o of ph) {
      if (seen.has(o.supply.id)) continue;
      seen.add(o.supply.id);
      const back = rt.find((x) => x.supply.id === o.supply.id)?.dist.role ?? returnRole(o.supply);
      const v = back && back !== o.dist.role ? voltageAcross(o.supply, o.dist.role, back) : o.supply.voltage;
      const there = { v, ac: givesOfSupply(o.supply).ac };
      if (same(gives, there)) continue;
      const who = c.names.get(s.el) ?? s.el;
      out.push({ level: "warning", message: `${who} gives ${formatSupply(gives)}; its output is wired to ${o.supply.name}, ${formatSupply({ ...there, v: Math.round(there.v) })}`, ids: el ? [el.id] : [] });
    }
  }
  return out;
}

/**
 * A return to another supply (v0.6 E30, on trial): a load with one end on a
 * supply's feed and the other on a different supply's return, every switch
 * closed: *K1 is fed from Controls CCT and returns to Mains N.* Returns
 * bonded by a wire are one, so a bonded 0V says nothing. Simulate doesn't
 * change: it still lights the load.
 */
function returnChecks(project: Project, c: Circuit, r: Reach, at: (node: string) => On[]): SupplyFinding[] {
  const out: SupplyFinding[] = [];
  for (const l of c.loads) {
    if (l.kind === "dry") continue;
    for (const [x, y] of [
      [l.a, l.b],
      [l.b, l.a],
    ] as const) {
      const on = at(x).filter(feeds);
      const feed = on[0];
      if (!feed) continue;
      const back = at(y);
      // Its own supply's return there, bonded or not, or that of the supply its own is switched from (v0.9 E153: three
      // lines through a pan's isolator, its neutral straight to the mains'): nothing to say.
      if (back.some((o) => on.some((f) => f.supply.id === o.supply.id))) continue;
      const other = back.find((o) => !feeds(o));
      if (!other) continue;
      const who = c.names.get(l.el) ?? l.el;
      out.push({ level: "warning", message: `${who} is fed from ${named(feed)} and returns to ${named(other)}`, ids: /^plant:/.test(l.el) ? [] : [l.el] });
      break;
    }
  }
  return out;
}

/**
 * Supplies joined (v0.6 E30): a feed of one supply joined to any conductor
 * of another by wires, terminals, blocks and rails, link ends, fuses or
 * breakers: *Mains L is joined to Controls CCT*, an error. Two returns joined
 * (0V to 0V, N to 0V) is bonding and says nothing. A join through a contact,
 * button, selector or isolator is Simulate's, as a short.
 */
export function supplyJoins(project: Project): { message: string; conductors: string[]; wires?: string[]; bypassed?: true }[] {
  const wires = conductorsOnWires(project);
  const uf = new UnionFind();
  const condOf = new Map<string, string>();
  for (const c of project.conductors) for (const [id, t] of c.terminals) condOf.set(`${id}\u0000${t}`, c.id);
  /** By wires, terminals and links alone, with no fuse or breaker between. */
  const bare = new UnionFind();
  const join = (a: string, b: string, wire = false) => {
    const ca = condOf.get(a);
    const cb = condOf.get(b);
    if (ca && cb) uf.union(ca, cb);
    if (ca && cb && wire) bare.union(ca, cb);
  };
  for (const j of netJoins(project)) join(`${j.a[0]}\u0000${j.a[1]}`, `${j.b[0]}\u0000${j.b[1]}`, true);
  for (const pg of project.pages) {
    for (const el of pg.elements) {
      const fuse = el.symbol === "fuse";
      const breaker = isProtective(el);
      if (!fuse && !breaker) continue;
      const poles = typeof el.params.poles === "number" ? el.params.poles : fuse ? 1 : 3;
      for (let i = 0; i < poles; i++) join(`${el.id}\u0000${2 * i + 1}`, `${el.id}\u0000${2 * i + 2}`);
    }
  }
  const groups = new Map<string, { on: On[]; conductors: string[] }>();
  for (const c of project.conductors) {
    const root = uf.find(c.id);
    const g = groups.get(root) ?? { on: [], conductors: [] };
    g.conductors.push(c.id);
    for (const o of wires.get(c.id) ?? []) if (!g.on.some((x) => x.dist.id === o.dist.id)) g.on.push(o);
    groups.set(root, g);
  }
  const out: ReturnType<typeof supplyJoins> = [];
  for (const g of groups.values()) {
    // Named from the higher voltage's side: *Mains L is joined to Controls CCT*.
    const feed = g.on.filter(feeds).sort((a, b) => b.supply.voltage - a.supply.voltage)[0];
    if (!feed) continue;
    // Another supply's conductor, or another of this supply's (a line on Neutral is a short).
    const other = g.on.find((o) => o.supply.id !== feed.supply.id) ?? g.on.find((o) => o !== feed);
    if (!other) continue;
    // A switched line (E49) joined straight to the line it's switched from, and nothing else: CK-64, not a join of supplies.
    const chain = (o: On) => [o.dist.id, ...switchedFromChain(project, o.dist)];
    const top = g.on.find((o) => g.on.every((x) => chain(x).includes(o.dist.id)));
    if (top && g.on.length > 1) {
      // By wire alone, it's an error; through a fuse or a breaker, it's how a rail's made from another (v0.9 E875).
      const with_ = (o: On) => g.conductors.filter((cd) => (wires.get(cd) ?? []).some((x) => x.dist.id === o.dist.id));
      const byWire = (a: On, b: On) => with_(a).some((x) => with_(b).some((y) => bare.find(x) === bare.find(y)));
      const lower = g.on.filter((o) => g.on.some((x) => x !== o && chain(o).includes(x.dist.id) && byWire(o, x))).sort((a, b) => chain(b).length - chain(a).length)[0];
      if (!lower) continue;
      const up = g.on.filter((o) => o !== lower && chain(lower).includes(o.dist.id) && byWire(lower, o)).sort((a, b) => chain(a).length - chain(b).length)[0]!;
      // At the wire that makes it, on both, and not at the first sheet the rail's on.
      const both = with_(lower).filter((cd) => with_(up).includes(cd));
      out.push({ message: `${named(lower)} is wired straight to ${up.dist.name}: nothing switches it`, conductors: both.length ? both : with_(lower), bypassed: true });
      continue;
    }
    // The wires that make the join: those on both, else every wire of the joined group (a join through a fuse).
    const both = g.conductors.filter((c) => (wires.get(c) ?? []).some((o) => o.dist.id === feed.dist.id) && (wires.get(c) ?? []).some((o) => o.dist.id === other.dist.id));
    // Since v0.8 E66 a field link joins two conductors without being on both: when it's what makes the
    // join, it's the wire named, with its sheet (v0.8 E73).
    const links = both.length ? [] : fieldLinksIn(project, new Set(g.conductors), condOf);
    out.push({ message: `${named(feed)} is joined to ${named(other)}`, conductors: both.length ? both : g.conductors, ...(links.length ? { wires: links } : {}) });
  }
  return out;
}

/** The field links (v0.8 E66) between conductors of a joined group, by wire id. */
function fieldLinksIn(project: Project, conds: Set<string>, condOf: Map<string, string>): string[] {
  const out: string[] = [];
  for (const pg of project.pages) {
    const byId = new Map(pg.elements.map((e) => [e.id, e]));
    for (const seg of pg.segments) {
      if (!isFieldLink(pg, seg, byId)) continue;
      const a = condOf.get(`${seg.from[0]}\u0000${seg.from[1]}`);
      const b = condOf.get(`${seg.to[0]}\u0000${seg.to[1]}`);
      if (a && b && a !== b && conds.has(a) && conds.has(b)) out.push(seg.id);
    }
  }
  return out;
}

/**
 * F2: a distribution whose conductors carry loads that nothing supplies:
 * *24DC feeds 14 parts and nothing supplies it.* A return (N, 0 V) is
 * supplied when a supply's return is on it. Only a drawn source supplies
 * anything (v0.8 E55). Where its supply's Incoming supply is drawn, that's said with it (E802): a block or rail on a
 * supply isn't joined to where it comes in by its name, as an isolator may go between, but by a wire.
 */
export function distributionChecks(project: Project, c = circuitOf(project)): SupplyFinding[] {
  const out: SupplyFinding[] = [];
  const r = reach(project, c);
  const fed = new Set(r.supplies.flatMap((s) => [...s.phases, ...s.rets]));
  // A transformer fed backwards (v0.8 E364): another supply on its secondary and none on its primary. One warning,
  // in place of what its primary's side would say it should feed.
  const backFed = new Set<string>();
  for (const s of c.supplies) {
    if (!s.primary) continue;
    const sec = new Set([...s.phases, ...s.ret].map((n) => r.uf.find(n)));
    const pri = s.primary.map((n) => r.uf.find(n));
    const others = r.supplies.filter((x) => x.el !== s.el);
    const onSec = others.some((x) => [...x.phases, ...x.rets].some((n) => sec.has(n)));
    const onPri = others.some((x) => [...x.phases, ...x.rets].some((n) => pri.includes(n)));
    if (!onSec || onPri) continue;
    for (const n of pri) backFed.add(n);
    out.push({ level: "warning", message: `${c.names.get(s.el) ?? s.el} looks fed backwards: Primary at Bottom turns it`, ids: [s.el] });
  }
  for (const d of project.distributions) {
    // A switched line (E49) is fed through its switch: what CK-63 says if nothing switches it.
    if (d.from) continue;
    // Its conductors: those on a busbar, rail or arrow on it.
    const comps = new Set<string>();
    for (const pg of project.pages)
      for (const el of pg.elements) {
        if (el.params.dist !== d.id) continue;
        for (const cd of project.conductors) if (cd.terminals.some(([id]) => id === el.id)) comps.add(r.uf.find(cd.id));
      }
    if (!comps.size || [...comps].some((x) => fed.has(x) || backFed.has(x))) continue;
    const loads = new Set(c.loads.filter((l) => comps.has(r.uf.find(l.a)) || comps.has(r.uf.find(l.b))).map((l) => l.el));
    if (!loads.size) continue;
    const sup = project.supplies.find((x) => x.id === d.supply);
    const ins = sup ? project.pages.filter((pg) => pg.elements.some((e) => e.symbol === "supply" && e.params.supply === sup.id)).map((pg) => pg.number) : [];
    const how = ins.length ? `: ${sup!.name} comes in on sheet ${ins.join(", ")}, and no wire joins them` : "";
    out.push({ level: "warning", message: `${d.name} feeds ${loads.size} part${loads.size === 1 ? "" : "s"} and nothing supplies it${how}`, ids: [...loads].filter((x) => !/^plant:/.test(x)), dist: d.id });
  }
  return out;
}

/** How a switched line (E49) is switched from its line, read from the drawing, every switch closed. */
interface Switching {
  /** A block or rail is on it. */
  drawn: boolean;
  /** Joined to its line at all, every switch closed. */
  reached: boolean;
  /** Joined to its line by wires, terminals, fuses and breakers only: nothing switches it. */
  straight: boolean;
  /** What switches it: the switches on the shortest way from its line, element ids or plant points, in order. */
  switches: string[];
}

/**
 * A switch between two conductors: a contact, button, selector, isolator or
 * contactor, or a plant's contact; not a fuse, breaker or plain join.
 */
function isSwitch(project: Project, link: Circuit["links"][number], els: Map<string, Element>): boolean {
  if (link.fixed) return false;
  const el = els.get(link.el);
  if (!el) return /^plant:/.test(link.el);
  if (el.symbol === "fuse") return false;
  if (isProtective(el)) return false;
  return ["contact", "pushbutton", "selector", "isolator"].includes(el.symbol);
}

/** Each node's links, both ways round, once a circuit (v0.9 E396): what the shortest ways are found along. */
const linksAt = new WeakMap<Circuit, Map<string, { to: string; link: Circuit["links"][number] }[]>>();
/**
 * The shortest way from any of `from` to any of `to` through a circuit's links that `ok` lets by, every switch closed:
 * its links in order from where it starts, or null. What switches a switched line (E49) and what a line's fed through
 * (v0.9 E396) are both read along it.
 */
export function shortestWay(c: Circuit, from: string[], to: Set<string>, ok: (l: Circuit["links"][number]) => boolean = () => true): Circuit["links"][number][] | null {
  let adj = linksAt.get(c);
  if (!adj) {
    const made = new Map<string, { to: string; link: Circuit["links"][number] }[]>();
    const edge = (a: string, b: string, link: Circuit["links"][number]) => {
      const list = made.get(a);
      if (list) list.push({ to: b, link });
      else made.set(a, [{ to: b, link }]);
    };
    for (const l of c.links) {
      edge(l.a, l.b, l);
      edge(l.b, l.a, l);
    }
    linksAt.set(c, (adj = made));
  }
  const prev = new Map<string, { at: string; link: Circuit["links"][number] } | null>(from.map((n) => [n, null]));
  const queue = [...from];
  for (let i = 0; i < queue.length; i++) {
    const at = queue[i]!;
    if (to.has(at)) {
      const path: Circuit["links"][number][] = [];
      for (let p = prev.get(at); p; p = prev.get(p.at)) path.unshift(p.link);
      return path;
    }
    for (const { to: next, link } of adj.get(at) ?? []) {
      if (prev.has(next) || !ok(link)) continue;
      prev.set(next, { at, link });
      queue.push(next);
    }
  }
  return null;
}

/**
 * What switches each switched line (E49), from the drawing: the parts
 * between a block or rail on it and one on its line (or its supply's Incoming
 * supply's arrow), every switch closed. By switched line id.
 */
export function switchings(project: Project, c = circuitOf(project)): Map<string, Switching> {
  const out = new Map<string, Switching>();
  const lines = project.distributions.filter((d) => d.from);
  if (!lines.length) return out;
  const els = new Map(project.pages.flatMap((pg) => pg.elements.map((e) => [e.id, e] as const)));
  const wires = conductorsOnWires(project);
  const nodesOn = (dist: string) => [...wires].filter(([, list]) => list.some((o) => o.dist.id === dist)).map(([cond]) => cond);
  for (const d of lines) {
    const mine = nodesOn(d.id);
    const theirs = nodesOn(d.from!);
    const drawn = mine.length > 0;
    const target = new Set(mine);
    const any = drawn && theirs.length ? shortestWay(c, theirs, target) : null;
    const plain = any ? shortestWay(c, theirs, target, (l) => !isSwitch(project, l, els)) : null;
    const switches = [...new Set((any ?? []).filter((l) => isSwitch(project, l, els)).map((l) => l.el))];
    out.set(d.id, { drawn, reached: !!any, straight: !!plain, switches });
  }
  return out;
}

/**
 * Switched lines against the drawing (E49): one drawn that nothing on the
 * drawing switches from its line (CK-63), every switch closed.
 */
export function switchedLineChecks(project: Project, c = circuitOf(project)): SupplyFinding[] {
  const out: SupplyFinding[] = [];
  for (const [id, s] of switchings(project, c)) {
    const d = project.distributions.find((x) => x.id === id)!;
    const from = project.distributions.find((x) => x.id === d.from);
    const sup = project.supplies.find((x) => x.id === d.supply);
    if (!s.drawn || s.reached || !from || !sup) continue;
    const bars = project.pages.flatMap((pg) => pg.elements).filter((e) => isBar(e) && e.params.dist === id).map((e) => e.id);
    // A neutral needn't be switched (v0.9 E161: a three-pole isolator leaves a board's fed straight), but it's fed.
    const why = roleFeeds(d.role) ? `is switched from ${from.name}, but nothing on the drawing switches it` : `comes from ${from.name}, but nothing on the drawing joins them`;
    out.push({ level: "warning", message: `${sup.name} ${d.name} ${why}`, ids: bars, dist: d.id });
  }
  return out;
}

/** An RCD or RCBO as it's called: one with a breaker's curve in its rating, *C32A 30mA* or its device's *type C*, is an RCBO. */
function rcdCalled(project: Project, el: Element): string {
  const d = deviceOf(project, el.device);
  const text = `${d?.prints ?? ""} ${d ? "" : String(el.params.rating ?? "")}`;
  return /\b[BCD] ?\d/i.test(text) || /\btype [BCD]\b/i.test(text) ? "an RCBO" : "an RCD or RCBO";
}

/**
 * A neutral that goes round an RCD or RCBO (v0.9 E243): a load whose line comes through one and whose neutral doesn't, or
 * the other way about, would trip it as soon as it drew anything. An end comes through it where it reaches its supply
 * with every switch closed, and doesn't with that one taken out: so it's followed through a terminal, an isolator or a
 * contactor. A load with no neutral (a motor on three lines, a transformer between two) isn't asked.
 */
export function rcdChecks(project: Project, c = circuitOf(project)): SupplyFinding[] {
  const out: SupplyFinding[] = [];
  const rcds = project.pages.flatMap((pg) => pg.elements.filter((e) => e.symbol === "isolator" && e.params.function === "rcd"));
  if (!rcds.length) return out;
  // Only a supply's own conductors feed: a line switched from one (an RCD's own output on rails of its own) is fed through it.
  const sources = [...conductorsOnWires(project)].flatMap(([cond, list]) => list.filter((o) => !o.dist.from).map((o) => ({ cond, o })));
  /** The supplies each node reaches, by what it reaches of them: a line, or the neutral. */
  const reached = (without?: Set<Circuit["links"][number]>) => {
    const uf = new UnionFind();
    for (const l of c.links) if (!without?.has(l)) uf.union(l.a, l.b);
    const line = new Map<string, Set<string>>();
    const neutral = new Map<string, Set<string>>();
    for (const { cond, o } of sources) {
      const to = roleFeeds(o.dist.role) ? line : o.dist.role === "neutral" ? neutral : undefined;
      if (!to) continue;
      const root = uf.find(cond);
      to.set(root, (to.get(root) ?? new Set()).add(o.supply.id));
    }
    const has = (m: Map<string, Set<string>>, node: string) => m.get(uf.find(node));
    return { line: (n: string) => has(line, n), neutral: (n: string) => has(neutral, n) };
  };
  const whole = reached();
  const and = (xs: string[]) => (xs.length < 2 ? (xs[0] ?? "") : `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}`);
  const some = (xs: string[]) => (xs.length > 3 ? [...xs.slice(0, 2), `${xs.length - 2} more`] : xs);
  for (const el of rcds) {
    const own = c.poles?.get(el.id)?.poles;
    if (!own?.length) continue;
    const cut = reached(new Set(own));
    const round: { id: string; who: string; neutral: boolean }[] = [];
    for (const l of c.loads) {
      if (l.kind === "dry") continue;
      const ends = [...new Set([l.a, l.b, ...(l.lines ?? []), ...(l.more ?? [])])];
      const ns = ends.filter((n) => whole.neutral(n));
      const ls = ends.filter((n) => whole.line(n) && !whole.neutral(n) && [...whole.line(n)!].some((s) => ns.some((x) => whole.neutral(x)!.has(s))));
      if (!ns.length || !ls.length) continue;
      const lineBy = ls.some((n) => !cut.line(n));
      const neutralBy = ns.some((n) => !cut.neutral(n));
      if (lineBy !== neutralBy) round.push({ id: l.el, who: c.names.get(l.el) ?? l.el, neutral: lineBy });
    }
    const who = c.names.get(el.id) ?? "An RCD";
    for (const neutral of [true, false]) {
      const these = round.filter((x) => x.neutral === neutral);
      if (!these.length) continue;
      const names = these.map((x) => x.who);
      const one = names.length === 1;
      out.push({
        level: "error",
        message: `${who} is ${rcdCalled(project, el)}, and ${one ? `${names[0]}'s neutral` : `the neutrals of ${and(some(names))}`} ${neutral ? `${one ? "doesn't" : "don't"} come through it` : `${one ? "comes" : "come"} through it but ${one ? "its line doesn't" : "their lines don't"}`}: it would trip as soon as ${one ? "it's" : "one's"} loaded`,
        ids: [el.id, ...these.map((x) => x.id).filter((id) => !id.startsWith("plant:"))],
      });
    }
  }
  return out;
}
