/**
 * Current flowing, as drawn (v0.6 E17): the wires of a sheet that carry
 * current now, and which way. Red says a wire is live; moving dashes say
 * current is flowing in it, from the live side round to the return. A live
 * wire that goes nowhere is red and still.
 */
import type { Page } from "./model";
import { currentFlow, RETURN_COUNT, type Circuit, type SimState } from "./sim";

/** Each wire carrying current on the sheet, by its id: 1 from its first end to its last, -1 the other way. */
export function flowOnPage(page: Page, c: Circuit, s: SimState): Map<string, 1 | -1> {
  const out = new Map<string, 1 | -1>();
  const { edges, dist } = currentFlow(c, s);
  if (!edges.length) return out;
  const returns = new Set(edges.filter((e) => e.virtual).map((e) => e.b));
  // The supplies whose own terminal is on each conductor: its phase, or its return.
  const sourceOn = new Map<string, Set<string>>();
  for (const e of edges) {
    if (!e.virtual) continue;
    for (const n of [e.a, e.b]) sourceOn.set(n, (sourceOn.get(n) ?? new Set()).add(e.el));
  }
  // What carries current at each node, and whether current comes in through it or goes on.
  const at = new Map<string, Map<string, "in" | "out" | "both">>();
  const mark = (node: string, el: string, way: "in" | "out") => {
    const m = at.get(node) ?? new Map<string, "in" | "out" | "both">();
    const was = m.get(el);
    m.set(el, was && was !== way ? "both" : way);
    at.set(node, m);
  };
  for (const e of edges) {
    if (e.virtual) {
      // A supply pushes current into its phase and takes it back at its return.
      mark(e.a, e.el, "in");
      mark(e.b, e.el, "out");
      continue;
    }
    const da = dist.get(e.a);
    const db = dist.get(e.b);
    if (da === undefined || db === undefined || da === db) {
      mark(e.a, e.el, "in");
      mark(e.b, e.el, "in");
      continue;
    }
    // Current runs from the lower count to the higher: in at the far end, on at the near.
    mark(e.a, e.el, da < db ? "out" : "in");
    mark(e.b, e.el, da < db ? "in" : "out");
  }
  const segs = page.segments.filter((x) => at.has(x.conductor));
  const byConductor = new Map<string, typeof segs>();
  for (const x of segs) {
    const list = byConductor.get(x.conductor);
    if (list) list.push(x);
    else byConductor.set(x.conductor, [x]);
  }
  // A plant or module view's pins carry current each by itself: which of them do, on each conductor.
  const views = new Set(page.elements.filter((e) => e.symbol === "plant-view").map((e) => e.id));
  const viewPins = new Set<string>();
  for (const e of edges) {
    if (!views.has(e.el)) continue;
    for (const pin of [e.a, e.b]) if (pin.startsWith("pin:")) viewPins.add(`${e.el}\u0000${pin.slice(pin.lastIndexOf(":") + 1)}`);
  }
  // On one wire every terminal of a part is the same point: a terminal strip, a tee. A plant view's pins aren't:
  // a pin that carries no current is an end of its own, so a branch to it goes nowhere.
  const vertex = ([id, t]: [string, string]) => (views.has(id) ? (c.viewGroups?.get(`${id}\u0000${t}`) ?? `${id}\u0000${t}`) : id);
  // A link end carries the wire on to another sheet: current passes through it.
  const ends = new Set(page.elements.filter((e) => e.symbol === "link").map((e) => e.id));
  // Blocks and rails standing in for the supply: where its phase is, current comes in from them.
  const bars = new Set(page.elements.filter((e) => e.symbol === "busbar" || e.symbol === "rail").map((e) => e.id));
  for (const [cond, list] of byConductor) {
    const active = at.get(cond)!;
    // The parts on this wire that carry current: a wire's end on one of them is where current enters or leaves.
    // A block or rail on the supply's phase is where current comes in; on its return, where it goes back.
    // Source first, then rail: where the supply's own terminal is on this conductor on this sheet, a block or rail
    // is a piece of the wire, with whatever current it carries.
    const src = sourceOn.get(cond);
    const sources = src ? [...new Set(list.flatMap((x) => [x.from[0], x.to[0]]).filter((id) => src.has(id)))] : [];
    // Out of the source and on along the bar; or back along the bar and into the source.
    const ways = new Set(sources.map((id) => active.get(id)));
    const turned = ways.size === 1 ? (ways.has("in") ? "out" : ways.has("out") ? "in" : undefined) : undefined;
    const bar = sources.length ? turned : dist.get(cond) === 0 ? "in" : returns.has(cond) ? "out" : undefined;
    // A rail passing current along itself is "both" where current goes in and on: its side says which it is here.
    const side = (dist.get(cond) ?? 0) < RETURN_COUNT / 2 ? "in" : "out";
    const role = (end: [string, string]) => {
      // A pin carrying no current has no role; a Through point's pins pass it on, as a terminal does (v0.7 E26).
      if (views.has(end[0]) && !viewPins.has(`${end[0]}\u0000${end[1]}`)) return c.viewGroups?.has(`${end[0]}\u0000${end[1]}`) ? active.get(end[0]) : undefined;
      if (bar && bars.has(end[0])) return bar;
      const r = active.get(end[0]);
      if (r === "both" && bars.has(end[0])) return side;
      return r ?? (ends.has(end[0]) ? "both" : undefined);
    };
    // Prune the branches that go nowhere: an end on nothing that carries current, met by one wire only.
    const live = new Set(list.map((x) => x.id));
    for (let changed = true; changed; ) {
      changed = false;
      const degree = new Map<string, number>();
      for (const x of list) if (live.has(x.id)) for (const end of [x.from, x.to]) degree.set(vertex(end), (degree.get(vertex(end)) ?? 0) + 1);
      for (const x of list) {
        if (!live.has(x.id)) continue;
        if ([x.from, x.to].some((end) => !role(end) && degree.get(vertex(end)) === 1)) {
          live.delete(x.id);
          changed = true;
        }
      }
    }
    const kept = list.filter((x) => live.has(x.id));
    if (!kept.length) continue;
    // Which way along each wire: out from where current comes in. On a return, current comes in at every
    // load and leaves at one place: there it's counted from where it leaves, and turned round (v0.8 E28).
    const places = (way: "in" | "out") => new Set(kept.flatMap((x) => [x.from, x.to].filter((end) => role(end) === way).map(vertex)));
    const ins = places("in");
    const outs = places("out");
    const back = outs.size > 0 && outs.size < ins.size;
    const depth = new Map<string, number>();
    const queue: string[] = [];
    for (const v of back ? outs : ins) depth.set(v, 0), queue.push(v);
    // Coming from another sheet: in at its link end.
    if (!queue.length) for (const x of kept) for (const end of [x.from, x.to]) if (ends.has(end[0]) && !depth.has(vertex(end))) depth.set(vertex(end), 0), queue.push(vertex(end));
    while (queue.length) {
      const v = queue.shift()!;
      for (const x of kept) {
        const [a, b] = [vertex(x.from), vertex(x.to)];
        const w = a === v ? b : b === v ? a : null;
        if (w === null || depth.has(w)) continue;
        depth.set(w, depth.get(v)! + 1);
        queue.push(w);
      }
    }
    for (const x of kept) {
      const da = depth.get(vertex(x.from)) ?? 0;
      const db = depth.get(vertex(x.to)) ?? 0;
      out.set(x.id, (back ? db <= da : db >= da) ? 1 : -1);
    }
  }
  return out;
}
