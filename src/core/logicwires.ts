/**
 * What's lit on the sheets for a block of the logic, or for everything into an *AND* or an *OR* (v0.9 E863, ruled 31 Dec 2026, 19:16 and
 * 19:17: "should I see the wire focus so I know what part I'm looking at"): its contact, and the wire either side of it to
 * what's next to it in the same line, through tees, terminals, fuses and link arrows, on every sheet it runs on. So a contact
 * on another sheet is lit here by the arrows it goes out and comes back by.
 */
import { plantById, projectMemo } from "./elementindex";
import { asks, type DrawnLogic, type Line, type Logic, type Term } from "./logic";
import type { Page, Project } from "./model";
import { viewsOf } from "./modules";
import { isBar } from "./symbols";
import { partnerOf } from "./xref";

export interface Lit {
  /** The parts themselves: contacts, plant's and modules' views, rails. */
  parts: string[];
  /** The link arrows the wires go through. */
  arrows: string[];
  segs: string[];
}
/** What a wire's lit on through. */
const THROUGH = new Set(["junction", "terminal", "fuse", "isolator", "link", "rail", "busbar"]);

interface Wiring {
  /** From each part's terminal, the wires at it and where each goes. */
  wires: Map<string, { seg: string; to: string }[]>;
  /** Each part's wired terminals. */
  keys: Map<string, string[]>;
  symbol: Map<string, string>;
  /** The other end of each link arrow. */
  pair: Map<string, string>;
  /** Each conductor's bars. */
  rails: Map<string, string[]>;
}
const wiringOf = (project: Project): Wiring =>
  projectMemo(project, project, "logicwires", () => {
    const w: Wiring = { wires: new Map(), keys: new Map(), symbol: new Map(), pair: new Map(), rails: new Map() };
    const put = <T>(m: Map<string, T[]>, k: string, v: T) => void (m.get(k)?.push(v) ?? m.set(k, [v]));
    for (const page of project.pages) {
      for (const e of page.elements) {
        w.symbol.set(e.id, e.symbol);
        const other = e.symbol === "link" ? partnerOf(project, e) : null;
        if (other) w.pair.set(e.id, other.el.id);
        if ((e.symbol === "rail" || e.symbol === "busbar") && typeof e.params.dist === "string") put(w.rails, e.params.dist, e.id);
      }
      for (const s of page.segments) {
        const [a, b] = [`${s.from[0]}:${s.from[1]}`, `${s.to[0]}:${s.to[1]}`];
        put(w.wires, a, { seg: s.id, to: b });
        put(w.wires, b, { seg: s.id, to: a });
        for (const k of [a, b]) { const id = k.slice(0, k.lastIndexOf(":")); if (!w.keys.get(id)?.includes(k)) put(w.keys, id, k); }
      }
    }
    return w;
  });
const partOf = (key: string) => key.slice(0, key.lastIndexOf(":"));
const onNets = new WeakMap<DrawnLogic, Map<string, string[]>>();
/** The taps of every rail, by the piece of wiring each is on. */
function railNets(logic: DrawnLogic, w: Wiring): Map<string, string[]> {
  const had = onNets.get(logic);
  if (had) return had;
  const out = new Map<string, string[]>();
  for (const id of [...w.rails.values()].flat()) for (const k of w.keys.get(id) ?? []) { const n = logic.net(k); if (n !== undefined) out.get(n)?.push(k) ?? out.set(n, [k]); }
  onNets.set(logic, out);
  return out;
}

/** The shortest way along one piece of wiring from any of some terminals to any of others: its wires, and the arrows it goes by. */
function way(w: Wiring, net: (k: string) => string | undefined, n: string, from: readonly string[], to: ReadonlySet<string>): { segs: string[]; arrows: string[] } | undefined {
  const came = new Map<string, { key: string; seg?: string } | null>(from.map((k) => [k, null]));
  for (let edge = [...from]; edge.length; ) {
    const next: string[] = [];
    for (const k of edge) {
      if (to.has(k)) {
        const [segs, arrows]: [string[], string[]] = [[], []];
        for (let at: string | undefined = k; at; ) {
          const back: { key: string; seg?: string } | null | undefined = came.get(at);
          if (w.symbol.get(partOf(at)) === "link") arrows.push(partOf(at));
          if (back?.seg) segs.push(back.seg);
          at = back?.key;
        }
        return { segs, arrows: [...new Set(arrows)] };
      }
      const go = (key: string, seg?: string) => { if (!came.has(key) && net(key) === n) (came.set(key, { key: k, ...(seg ? { seg } : {}) }), next.push(key)); };
      for (const x of w.wires.get(k) ?? []) go(x.to, x.seg);
      const id = partOf(k);
      if (!THROUGH.has(w.symbol.get(id) ?? "")) continue;
      for (const x of w.keys.get(id) ?? []) go(x);
      for (const x of w.keys.get(w.pair.get(id) ?? "") ?? []) go(x);
    }
    edge = next;
  }
  return undefined;
}

/** The blocks of a piece of logic, by their places. */
export function placed(x: Logic, path = "0"): { path: string; term: Term }[] {
  if (x.op === "is") return [{ path, term: x }];
  return x.op === "and" || x.op === "or" ? x.of.flatMap((q, i) => placed(q, `${path}.${i}`)) : [];
}
/** What's in series with a block: the blocks beside it in its own *AND*, and in each it's within. */
function inSeries(x: Logic, path: string): Set<string> {
  const out = new Set<string>();
  const steps = path.split(".").slice(1).map(Number);
  let [q, at] = [x, "0"];
  for (const i of steps) {
    if (q.op !== "and" && q.op !== "or") break;
    if (q.op === "and") q.of.forEach((y, k) => { if (k !== i && y.op === "is") out.add(`${at}.${k}`); });
    const y: Logic | undefined = q.of[i];
    if (!y) break;
    [q, at] = [y, `${at}.${i}`];
  }
  return out;
}

/**
 * Where a thing's drawn: itself, or for a plant's point or a module's channel, the views that show its terminals (ruled 31 Dec
 * 2026, 21:24: *BMS DI10* went to its module's first part, which has DI1 to DI8); all of its views where none does yet.
 */
export function viewsFor(project: Project, ref: string): { id: string; pins?: Set<string> }[] {
  const m = /^plant:([^:]+):(.+)$/.exec(ref);
  if (!m) return [{ id: ref }];
  const pins = plantById(project, m[1])?.points?.find((q) => q.name === m[2])?.pins;
  const views = viewsOf(project, m[1]!).map((v) => v.el);
  const has = views.filter((e) => { const shown = String(e.params.show ?? "").split(",").filter(Boolean); return !shown.length || !!pins?.some((x) => shown.includes(x)); });
  return (has.length ? has : views).map((e) => ({ id: e.id, ...(pins ? { pins: new Set(pins) } : {}) }));
}

/** Every part that shows a thing, wherever it's drawn: its views, or a conductor's rails. */
export const partsFor = (project: Project, ref: string): string[] =>
  project.distributions.some((d) => d.id === ref) ? project.pages.flatMap((pg) => pg.elements.filter((e) => isBar(e) && e.params.dist === ref).map((e) => e.id)) : viewsFor(project, ref).map((v) => v.id);

/** What's lit for some of a line's blocks, by their places; none said, for what it works alone. */
export function litFor(project: Project, logic: DrawnLogic, l: Line, paths: readonly string[], seen: Logic = l.when): Lit {
  const w = wiringOf(project);
  const net = logic.net;
  const pinOf = (k: string) => k.slice(k.lastIndexOf(":") + 1);
  /** A thing's own wired terminals: a plant's or a module's point by its pins. */
  const keysOf = (ref: string): string[] => viewsFor(project, ref).flatMap((v) => (w.keys.get(v.id) ?? []).filter((k) => !v.pins || v.pins.has(pinOf(k))));
  const railEls = (dist: string) => w.rails.get(dist) ?? [];
  const railKeys = (dist: string) => railEls(dist).flatMap((id) => w.keys.get(id) ?? []);
  const railsOn = (n: string) => railNets(logic, w).get(n) ?? [];
  /** A contact's own two terminals: a selector's pole and no other on the same wires. */
  const ends = (t: Term): { n: string; keys: string[] }[] =>
    (t.ends ?? []).flatMap((e) => {
      const on = (n: string) => keysOf(e.el).filter((k) => net(k) === n);
      const [a, b] = [on(e.a), on(e.b)];
      const pole = (k: string) => k.slice(0, -1);
      const pairs = a.filter((x) => b.some((y) => y !== x && pole(y) === pole(x)));
      const mine = pairs.length ? { a: pairs, b: b.filter((y) => pairs.some((x) => pole(x) === pole(y))) } : { a, b };
      return [{ n: e.a, keys: mine.a }, { n: e.b, keys: mine.b }];
    });
  const all = placed(seen);
  const at = new Map(all.map((p) => [p.path, ends(p.term)]));
  const outKeys = l.out.kind === "rail" ? railKeys(l.out.ref) : keysOf(l.out.ref);
  const lit: Lit = { parts: [], arrows: [], segs: [] };
  const join = (n: string, from: string[], to: string[]) => {
    const r = from.length && to.length ? way(w, net, n, from, new Set(to)) : undefined;
    if (r) (lit.segs.push(...r.segs), lit.arrows.push(...r.arrows));
  };
  for (const p of paths) {
    const term = all.find((x) => x.path === p)?.term;
    if (!term) continue;
    /** The others in it on one piece of wiring, those in series with it by themselves where there are any. */
    const near = inSeries(seen, p);
    const beside = (n: string, of: (q: string) => boolean) => [...at.entries()].filter(([q]) => q !== p && of(q)).flatMap(([, es]) => es.filter((x) => x.n === n).flatMap((x) => x.keys));
    const outs = (n: string) => outKeys.filter((k) => net(k) === n);
    if (!term.ends) {
      // A rail, a coil it's fed beside, a point that gives it power: that, and the wire on from it to the first of the line's own.
      const keys = term.kind === "rail" ? railKeys(term.ref) : keysOf(term.ref);
      lit.parts.push(...(term.kind === "rail" ? railEls(term.ref) : viewsFor(project, term.ref).map((v) => v.id)));
      for (const n of new Set(keys.map(net))) if (n) join(n, [...beside(n, () => true), ...outs(n)], keys.filter((k) => net(k) === n));
      continue;
    }
    lit.parts.push(...term.ends.flatMap((e) => viewsFor(project, e.el).map((v) => v.id)));
    for (const e of at.get(p) ?? []) {
      const mine = [...beside(e.n, (q) => near.has(q)), ...outs(e.n), ...railsOn(e.n)];
      join(e.n, e.keys, mine.length ? mine : beside(e.n, () => true));
    }
  }
  if (!paths.length) {
    lit.parts.push(...(l.out.kind === "rail" ? railEls(l.out.ref) : viewsFor(project, l.out.ref).map((v) => v.id)));
    const ins = [...at.values()].flat();
    for (const k of outKeys) {
      const n = net(k);
      if (!n) continue;
      const mine = ins.filter((e) => e.n === n).flatMap((e) => e.keys);
      // Straight off a rail, with no contact on that wire.
      const rails = at.size && !mine.length ? all.filter((x) => x.term.kind === "rail" && x.term.ref !== l.out.ref).flatMap((x) => railKeys(x.term.ref).filter((q) => net(q) === n)) : [];
      join(n, [k], [...mine, ...rails]);
    }
  }
  return { parts: [...new Set(lit.parts)], arrows: [...new Set(lit.arrows)], segs: [...new Set(lit.segs)] };
}

/** The sheet a rail's made on, through a contact, or by the wire or the fuse that joins it; else the first it's drawn on. 0, none. */
export function madeOn(project: Project, logic: DrawnLogic, l: Line): number {
  const by = new Set(asks(l.when).flatMap((t) => t.by));
  const segs = new Set(by.size ? [] : litFor(project, logic, l, []).segs);
  const on = (f: (p: Page) => boolean) => project.pages.find(f)?.number;
  return on((p) => p.elements.some((e) => by.has(e.id))) ?? on((p) => p.segments.some((s) => segs.has(s.id))) ?? on((p) => p.elements.some((e) => e.symbol === "rail" && e.params.dist === l.out.ref)) ?? 0;
}
