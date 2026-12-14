/**
 * Where each wire is fed from (v0.8 E34, with E19's feed): the start of a
 * potential's chain, which E19 extends into the wires as built in round two.
 *
 * Read with every part closed, every switch and contact taken as made, every
 * load on: a number never depends on what's switched in Simulate. The counts
 * are from Simulate's flow (`currentFlow`): each node's hops from a supply's
 * phase along the parts that carry current. A conductor's feed is the terminal on it that
 * current comes in by, the one whose part's other side counts lowest, below
 * the conductor's own; of two, the nearer the supply, then the one drawn
 * first (earlier sheet, then higher, then further left). A conductor with
 * none, a signal between two devices, a volt-free loop or a return, has no
 * feed. Nothing here reads a wire number, so the order is always the drawing,
 * then the feed, then the number.
 */
import type { Element, Page, Project } from "./model";
import { compile, currentFlow, type Circuit, type SimState } from "./sim";
import { terminalPoint } from "./symbols";
import { isFieldWire } from "./wires";
import { colourCode } from "./wirecolours";

export interface Feed {
  el: Element;
  page: Page;
  terminal: string;
  /** The part's other side, the supply's (v0.8 E268): the terminals there (`part:terminal`), the ones current comes from. */
  from?: string[];
}

/**
 * Hops from a supply with every part closed and every load on: Simulate's
 * flow (`currentFlow`), its phases at 0, counted along the parts that carry
 * current from them (contacts, switches, fuses, joins), not on through a load
 * and back from the return side, which would make a wire near a return look
 * near a supply. A closed openable terminal is no hop (v0.8 E80). An analogue
 * output's signal isn't counted from: it's a signal, not a supply.
 */
function closedCounts(c: Circuit): Map<string, number> {
  const closed: Circuit = { ...c, links: c.links.map((l) => ({ ...l, closed: () => true })) };
  const energised: Record<string, boolean> = {};
  const lamps: Record<string, boolean> = {};
  const live = new Set<string>();
  for (const l of c.loads) {
    energised[l.el] = true;
    if (l.kind === "lamp") lamps[l.el] = true;
    for (const v of [l.a, l.b, ...(l.test ? [l.test] : []), ...(l.more ?? [])]) live.add(v);
  }
  for (const x of c.supplies) if (x.when) energised[x.when] = true;
  const s: SimState = { t: 0, inputs: {}, energised, flags: {}, timed: {}, since: {}, lamps, live: [...live], returns: [], short: false, unstable: false };
  const flow = currentFlow(closed, s);
  const near = new Map<string, [string, number][]>();
  for (const e of flow.edges) {
    if (e.virtual || e.load) continue;
    for (const [v, w] of [[e.a, e.b], [e.b, e.a]] as const) {
      const list = near.get(v);
      if (list) list.push([w, e.zero ? 0 : 1]);
      else near.set(v, [[w, e.zero ? 0 : 1]]);
    }
  }
  // A live branch that goes nowhere carries no current, so Simulate's flow leaves it out: a wire out of a
  // switch into an input, or on to nothing (v0.8 E221). It's still fed from the supply side it hangs off:
  // its counts carry on along every closed part from the nodes the flow reached (never through a load).
  const flowing = new Set(near.keys());
  for (const l of closed.links) {
    if (flowing.has(l.a) && flowing.has(l.b)) continue;
    const step = c.openable?.has(l.el) ? 0 : 1;
    for (const [v, w] of [[l.a, l.b], [l.b, l.a]] as const) {
      const list = near.get(v);
      if (list) list.push([w, step]);
      else near.set(v, [[w, step]]);
    }
  }
  // An analogue output is a signal, not a feed (E34: a signal between two devices keeps today's rule).
  const signals = new Set(c.supplies.filter((x) => c.points.get(x.el)?.form === "analogue-out").flatMap((x) => x.phases));
  const dist = new Map<string, number>();
  for (const [v, d] of flow.dist) if (d === 0 && !signals.has(v)) dist.set(v, 0);
  const queue = [...dist.keys()];
  for (let i = 0; i < queue.length; ) {
    const v = queue[i++]!;
    const d = dist.get(v)!;
    for (const [w, step] of near.get(v) ?? []) {
      const was = dist.get(w);
      if (was !== undefined && was <= d + step) continue;
      dist.set(w, d + step);
      if (step) queue.push(w);
      else queue.splice(i, 0, w);
    }
  }
  return dist;
}

/**
 * The nodes a supply reaches with every part closed and every load on (v0.8 E341): those `closedCounts` counts, the
 * wires and pins fed from a supply's phase along contacts, switches, fuses and joins, never through a load.
 */
export function suppliedNodes(c: Circuit): Set<string> {
  return new Set(closedCounts(c).keys());
}

/** Each conductor's feed, by conductor id; none where it has no feed to find. */
export function feeds(project: Project): Map<string, Feed> {
  const out = new Map<string, Feed>();
  if (!project.conductors.length) return out;
  const c = compile(project);
  const dist = closedCounts(c);
  const where = new Map<string, { el: Element; page: Page }>();
  for (const page of project.pages) for (const el of page.elements) where.set(el.id, { el, page });
  // What each node is joined to through a part, and the part: links and loads alike.
  const through = new Map<string, { el: string; other: string }[]>();
  const join = (el: string, a: string, b: string) => {
    if (a === b) return;
    for (const [v, w] of [[a, b], [b, a]] as const) {
      const list = through.get(v);
      if (list) list.push({ el, other: w });
      else through.set(v, [{ el, other: w }]);
    }
  };
  for (const l of c.links) join(l.el, l.a, l.b);
  for (const l of c.loads) {
    if (l.kind === "dry") continue;
    join(l.el, l.a, l.b);
    if (l.test) join(l.el, l.test, l.b);
    for (const m of l.more ?? []) join(l.el, m, l.b);
  }
  // The terminals at each node, for the supply side of a feed (v0.8 E268): a plant's pins are nodes of their own,
  // joined to its views' terminals, so the side is followed across the part's own joins to where there are terminals.
  const termsAt = new Map<string, string[]>();
  for (const [k, v] of c.nodes) {
    const list = termsAt.get(v);
    if (list) list.push(k);
    else termsAt.set(v, [k]);
  }
  const sideOf = (from: string, part: string, not: string): string[] => {
    const seen = new Set([from, not]);
    const queue = [from];
    const out: string[] = [];
    for (let i = 0; i < queue.length && i < 12; i++) {
      const v = queue[i]!;
      const at = termsAt.get(v);
      if (at?.length) {
        out.push(...at);
        continue;
      }
      // A node with no terminal is the part's own inside (a plant's pin): followed across its joins.
      for (const j of through.get(v) ?? []) {
        if (seen.has(j.other) || (j.el !== part && !j.other.startsWith("pin:") && !v.startsWith("pin:"))) continue;
        seen.add(j.other);
        queue.push(j.other);
      }
    }
    return out;
  };
  for (const cond of project.conductors) {
    let best: { feed: Feed; count: number; page: number; at: [number, number] } | null = null;
    for (const [id, term] of cond.terminals) {
      const w = where.get(id);
      if (!w) continue;
      const node = c.nodes.get(`${id}:${term}`) ?? cond.id;
      // A node no part carries current to from a supply (a return, a signal, after a load) has no feed.
      const own = dist.get(node);
      if (own === undefined) continue;
      let count = Infinity;
      let fromNode = "";
      for (const j of through.get(node) ?? []) {
        if (j.el !== id) continue;
        const d = dist.get(j.other);
        if (d !== undefined && d < own && d < count) {
          count = d;
          fromNode = j.other;
        }
      }
      if (count === Infinity) continue;
      const at = terminalPoint(w.el, term);
      if (!at) continue;
      const better =
        !best ||
        count < best.count ||
        (count === best.count &&
          (w.page.number < best.page || (w.page.number === best.page && (at[1] < best.at[1] || (at[1] === best.at[1] && at[0] < best.at[0])))));
      const fromTerms = fromNode ? sideOf(fromNode, id, node) : [];
      if (better) best = { feed: { el: w.el, page: w.page, terminal: term, from: fromTerms }, count, page: w.page.number, at: [at[0], at[1]] };
    }
    if (best) out.set(cond.id, best.feed);
  }
  return out;
}

/**
 * The colour on each conductor's supply side (v0.8 E268): the colour of the legs on its feed part's other side, the
 * wire or rail current comes from, by conductor id. None where it has no feed, its feed's other side has no leg, or
 * those legs differ: a wire's colour then prints, as it's where its colour starts.
 */
export function feedSideColours(project: Project): Map<string, string> {
  // Kept while what it reads is the same (v0.8 E234's speed): a nudge, a label slid or a sheet renamed changes none of
  // it, so the circuit isn't compiled again. What it reads: the wiring, the parts and their settings, the plant, the
  // supplies and each leg's colour and kind; never a position.
  // Read cheaply: what joins to what (each conductor's terminals), each leg's colour and kind, and the plant's and
  // supplies' revisions (a plant's points decide what its pins join); the parts on them are taken as they were.
  let sig = `${project.plant.length}|${project.distributions.length}|`;
  for (const c of project.conductors) sig += `${c.id}:${c.terminals.join(",")};`;
  for (const g of project.pages) for (const x of g.segments) sig += `${x.conductor}${x.colour ?? ""}${x.field === undefined ? "" : x.field ? "f" : "p"};`;
  sig += plantSig(project);
  const hit = lastColours.find((x) => x.sig === sig);
  if (hit) return hit.colours;
  const colours = feedSideColoursOf(project);
  // A few kept: an edit's operation can ask on its way through, before the wiring is brought up to date.
  lastColours.unshift({ sig, colours });
  lastColours.length = Math.min(lastColours.length, 4);
  return colours;
}
const lastColours: { sig: string; colours: Map<string, string> }[] = [];
/** The plant's points and pins and the supplies' conductors, as text, kept by identity of the plant list. */
const plantSigs = new WeakMap<object, string>();
function plantSig(project: Project): string {
  let s = plantSigs.get(project.plant);
  if (s === undefined) {
    s = JSON.stringify([project.plant.map((p) => [p.id, p.points, p.pins, p.terminals]), project.distributions.map((d) => [d.id, d.colour, d.supply])]);
    plantSigs.set(project.plant, s);
  }
  return s;
}

function feedSideColoursOf(project: Project): Map<string, string> {
  const out = new Map<string, string>();
  let all: Map<string, Feed>;
  try {
    all = feeds(project);
  } catch {
    // A drawing Simulate can't read yet (part-drawn): every colour prints.
    return out;
  }
  // Each conductor's panel legs' colours, across the sheets: a field leg's own is none (E90), the panel's colour being
  // carried through it (E43).
  const panelColours = new Map<string, Set<string>>();
  const condOf = new Map<string, string>();
  for (const c of project.conductors) for (const [id, t] of c.terminals) condOf.set(`${id}:${t}`, c.id);
  for (const page of project.pages)
    for (const sg of page.segments) {
      if (!sg.colour || isFieldWire(page, sg)) continue;
      const set = panelColours.get(sg.conductor);
      if (set) set.add(colourCode(sg.colour));
      else panelColours.set(sg.conductor, new Set([colourCode(sg.colour)]));
    }
  for (const [cond, f] of all) {
    // The legs on the feed part's supply side, where they have a colour; else the colour of the wire they're on.
    const touching = new Set<string>();
    const conds = new Set<string>();
    for (const key of f.from ?? []) {
      const i = key.indexOf(":");
      const [el, t] = [key.slice(0, i), key.slice(i + 1)];
      const c = condOf.get(key);
      if (c) conds.add(c);
      for (const page of project.pages)
        for (const sg of page.segments)
          if (((sg.from[0] === el && sg.from[1] === t) || (sg.to[0] === el && sg.to[1] === t)) && sg.colour && !isFieldWire(page, sg)) touching.add(colourCode(sg.colour));
    }
    let colours = touching;
    if (!colours.size) {
      colours = new Set<string>();
      for (const c of conds) for (const x of panelColours.get(c) ?? []) colours.add(x);
    }
    if (colours.size === 1) out.set(cond, [...colours][0]!);
  }
  return out;
}
