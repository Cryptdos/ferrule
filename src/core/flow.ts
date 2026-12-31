/**
 * Current flowing, as drawn (v0.6 E17): the wires of a sheet that carry
 * current now, and which way. Red says a wire is live; moving dashes say
 * current is flowing in it, from the live side round to the return. A live
 * wire that goes nowhere is red and still.
 */
import type { Page } from "./model";
import { isFieldLink } from "./conductors";
import { currentFlow, RETURN_COUNT, type Circuit, type SimState } from "./sim";
import { requireSymbol } from "./symbols";

/**
 * Each wire carrying current on the sheet, by its id: 1 from its first end to its last, -1 the other way: the panel's own,
 * then the dry inputs' loops on the wires that carry none of it (E801, v0.9 E889), out of the Input and into the Common.
 */
export function flowOnPage(page: Page, c: Circuit, s: SimState): Map<string, 1 | -1> {
  const out = waysOf(page, c, currentFlow(c, s));
  for (const [id, way] of waysOf(page, c, currentFlow(c, s, true))) if (!out.has(id)) out.set(id, way);
  return out;
}

function waysOf(page: Page, c: Circuit, flow: ReturnType<typeof currentFlow>): Map<string, 1 | -1> {
  const out = new Map<string, 1 | -1>();
  const dist = flow.dist;
  if (!flow.edges.length) return out;
  // A closed openable terminal carrying current (v0.8 E80) joins its two pieces again: drawn as the one
  // conductor they are on the drawing, as if it weren't there. Opened, its pieces are apart.
  const joinedTo = new Map<string, string>();
  const root = (n: string): string => {
    let r = n;
    while (joinedTo.has(r)) r = joinedTo.get(r)!;
    return r;
  };
  for (const e of flow.edges) {
    if (!e.zero) continue;
    const [a, b] = [root(e.a), root(e.b)];
    // The conductor's own id (no "~") stands for the pieces, as it has their count.
    if (a !== b) a.includes("~") ? joinedTo.set(a, b) : joinedTo.set(b, a);
  }
  const edges = flow.edges.filter((e) => !e.zero).map((e) => (joinedTo.size ? { ...e, a: root(e.a), b: root(e.b) } : e));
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
  // Each live supply's phases in order (L1, L2, L3), and how many edges each load has: a load across
  // exactly two of one supply's lines, with no return, is one loop (v0.8 E122).
  const phaseAt = new Map<string, { el: string; i: number }>();
  for (const x of flow.lines) x.phases.forEach((n, i) => { if (!phaseAt.has(root(n))) phaseAt.set(root(n), { el: x.el, i }); });
  const loadEdges = new Map<string, number>();
  for (const e of edges) if (e.load) loadEdges.set(e.el, (loadEdges.get(e.el) ?? 0) + 1);
  for (const e of edges) {
    if (e.load && loadEdges.get(e.el) === 1) {
      const [pa, pb] = [phaseAt.get(e.a), phaseAt.get(e.b)];
      if (pa && pb && pa.el === pb.el && pa.i !== pb.i) {
        // In on the lower-numbered line and back on the other, round the loop, as between a line and a
        // neutral; the supply takes it back on that line as it would at its return.
        const [first, second] = pa.i < pb.i ? [e.a, e.b] : [e.b, e.a];
        mark(first, e.el, "out");
        mark(second, e.el, "in");
        mark(second, pa.el, "out");
        continue;
      }
    }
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
  // Each wire's node: its conductor, or its piece of it beside an openable terminal (v0.8 E80).
  const nodeOf = (x: (typeof page.segments)[number]) => root(c.wireNode?.get(x.id) ?? x.conductor);
  const byId = new Map(page.elements.map((e) => [e.id, e]));
  const segs = page.segments.filter((x) => at.has(nodeOf(x)));
  const byConductor = new Map<string, typeof segs>();
  for (const x of segs) {
    const list = byConductor.get(nodeOf(x));
    if (list) list.push(x);
    else byConductor.set(nodeOf(x), [x]);
  }
  // A plant or module view's pins carry current each by itself: which of them do, on each conductor.
  const views = new Set(page.elements.filter((e) => e.symbol === "plant-view").map((e) => e.id));
  const viewPins = new Set<string>();
  for (const e of edges) {
    if (!views.has(e.el)) continue;
    for (const pin of [e.a, e.b]) if (pin.startsWith("pin:")) viewPins.add(`${e.el}\u0000${pin.slice(pin.lastIndexOf(":") + 1)}`);
  }
  // On one wire, only the terminals a part joins are one point (v0.8 E99): a terminal's two sides, a plant
  // view's joined pins, what each part's `bridged` says (as `conductors.ts` reads it), and a block or rail, all
  // one bar. Every other part's terminals are each their own point: a terminal that carries no current is an
  // end of its own, so a branch to it goes nowhere, and current isn't drawn through a part as if it were wire.
  const partOf = new Map(page.elements.map((e) => [e.id, e]));
  const barIds = new Set(page.elements.filter((e) => e.symbol === "busbar" || e.symbol === "rail").map((e) => e.id));
  const groupsOf = new Map<string, string[][]>();
  const vertexOf = new Map<string, string>();
  const vertex = ([id, t]: [string, string]): string => {
    const k = `${id}\u0000${t}`;
    const known = vertexOf.get(k);
    if (known !== undefined) return known;
    let v: string;
    if (views.has(id)) v = c.viewGroups?.get(k) ?? k;
    else if (barIds.has(id) || !partOf.has(id)) v = id;
    else {
      let groups = groupsOf.get(id);
      if (!groups) {
        const el = partOf.get(id)!;
        groups = el.symbol === "plant-view" ? [] : (requireSymbol(el.symbol).bridged?.(el) ?? []);
        groupsOf.set(id, groups);
      }
      const g = groups.find((x) => x.includes(t));
      v = g ? `${id}\u0000${g.join(",")}` : k;
    }
    vertexOf.set(k, v);
    return v;
  };
  // A link end carries the wire on to another sheet: current passes through it.
  const ends = new Set(page.elements.filter((e) => e.symbol === "link").map((e) => e.id));
  // A field link between panel parts (v0.8 E66) joins two conductors without being either: where it carries
  // current it passes it on, as a link end does (v0.8 E78). On each side, the terminal it lands on is where
  // current comes in or goes on, by which side is nearer the supply; the link's own wire, kept with its first
  // end's conductor, ends at the far terminal the same way.
  const carrying = new Map(edges.filter((e) => !e.virtual).map((e) => [e.el, e]));
  const passAt = new Map<string, Map<string, "in" | "out" | "both">>();
  const keyOf = ([id, t]: [string, string]) => (views.has(id) ? `${id}\u0000${t}` : id);
  for (const x of page.segments) {
    const e = carrying.get(x.id);
    if (!e || !isFieldLink(page, x, byId)) continue;
    const way = (here: string, there: string) => {
      const [dh, dt] = [dist.get(here), dist.get(there)];
      return dh === undefined || dt === undefined || dh === dt ? "both" : dt < dh ? "in" : "out";
    };
    const put = (cond: string, end: [string, string], w: "in" | "out" | "both") => passAt.set(cond, (passAt.get(cond) ?? new Map()).set(keyOf(end), w));
    put(e.a, x.to, way(e.a, e.b));
    put(e.b, x.to, way(e.b, e.a));
  }
  // Blocks and rails standing in for the supply: where its phase is, current comes in from them.
  const bars = new Set(page.elements.filter((e) => e.symbol === "busbar" || e.symbol === "rail").map((e) => e.id));
  // A lamp's test terminal fed from a rail by name (v0.8 E142) takes its current off its line with no wire drawn to it
  // (v0.9 E426): joined to the line's conductor by its lamp, not by a wire. The lamps drawing current that way, by the
  // conductor they draw it from.
  const testsOn = new Map<string, Set<string>>();
  for (const l of c.loads) {
    if (l.kind !== "lamp" || !l.test) continue;
    const t = root(l.test);
    if (!edges.some((e) => e.load && e.el === l.el && e.a === t)) continue;
    for (const e of edges) if (!e.load && !e.virtual && e.el === l.el && (e.a === t || e.b === t)) {
      const n = e.a === t ? e.b : e.a;
      testsOn.set(n, (testsOn.get(n) ?? new Set()).add(l.el));
    }
  }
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
    const pass = passAt.get(cond);
    const reach = new Set<string>();
    // Where a lamp draws current through its test terminal and has no wire on this conductor here, the conductor's
    // rails here are where it goes on, by name, as a link end passes it on to another sheet (v0.9 E426).
    const tests = testsOn.get(cond);
    if (tests) {
      const here = new Set(list.flatMap((x) => [x.from[0], x.to[0]]));
      if ([...tests].some((el) => !here.has(el))) for (const id of here) if (bars.has(id)) reach.add(id);
    }
    const isEnd = (id: string) => ends.has(id) || reach.has(id);
    const role = (end: [string, string]) => {
      const through = pass?.get(keyOf(end));
      if (through) return through;
      // A pin carrying no current has no role; a Through point's pins pass it on, as a terminal does (v0.7 E26).
      if (views.has(end[0]) && !viewPins.has(`${end[0]}\u0000${end[1]}`)) return c.viewGroups?.has(`${end[0]}\u0000${end[1]}`) ? active.get(end[0]) : undefined;
      if (bar && bars.has(end[0])) return bar;
      const r = active.get(end[0]);
      if (r === "both" && bars.has(end[0])) return side;
      return r ?? (isEnd(end[0]) ? "both" : undefined);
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
    // v0.8 E79: current fed in where it comes in, taken out where it leaves, every wire an equal
    // resistance; each point's level solved once, and current runs from the higher end to the lower.
    const linkV = new Set(kept.flatMap((x) => [x.from, x.to].filter((end) => isEnd(end[0])).map(vertex)));
    // A link end carries current on to another sheet: out of this one on a feed, into it on a return.
    const passing = [...linkV].filter((v) => !ins.has(v) && !outs.has(v));
    let hi = side === "out" ? new Set([...ins, ...passing]) : ins;
    let lo = side === "in" ? new Set([...outs, ...passing]) : outs;
    if (!hi.size) hi = new Set([...linkV].filter((v) => !lo.has(v)));
    if (!lo.size) lo = new Set([...linkV].filter((v) => !hi.has(v)));
    if (hi.size && lo.size) {
      const adj = new Map<string, string[]>();
      for (const x of kept) {
        const [a, b] = [vertex(x.from), vertex(x.to)];
        if (a === b) continue;
        adj.set(a, [...(adj.get(a) ?? []), b]);
        adj.set(b, [...(adj.get(b) ?? []), a]);
      }
      const feed = (v: string) => (hi.has(v) ? 1 / hi.size : 0) - (lo.has(v) ? 1 / lo.size : 0);
      const ground = [...lo][0]!;
      const pot = new Map<string, number>([...adj.keys()].map((v) => [v, 0]));
      for (let it = 0; it < 200000; it++) {
        let moved = 0;
        for (const [v, ns] of adj) {
          if (v === ground) continue;
          const nv = (ns.reduce((t, w) => t + pot.get(w)!, 0) + feed(v)) / ns.length;
          moved = Math.max(moved, Math.abs(nv - pot.get(v)!));
          pot.set(v, nv);
        }
        if (moved < 1e-13) break;
      }
      for (const x of kept) {
        const [a, b] = [vertex(x.from), vertex(x.to)];
        if (a === b) { out.set(x.id, 1); continue; }
        const d = (pot.get(a) ?? 0) - (pot.get(b) ?? 0);
        if (Math.abs(d) > 1e-7) out.set(x.id, d > 0 ? 1 : -1);
      }
      continue;
    }
    const back = outs.size > 0 && outs.size < ins.size;
    const depth = new Map<string, number>();
    const queue: string[] = [];
    for (const v of back ? outs : ins) depth.set(v, 0), queue.push(v);
    // Coming from another sheet: in at its link end.
    if (!queue.length) for (const x of kept) for (const end of [x.from, x.to]) if (isEnd(end[0]) && !depth.has(vertex(end))) depth.set(vertex(end), 0), queue.push(vertex(end));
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
