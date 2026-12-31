/**
 * What each switch, breaker and isolator feeds, and what each supply's line is fed through (v0.9 E396): Simulate says
 * the first in a line under each one's name in *Pinned* and *Operate*, Supplies the second under each line, as it says
 * what switches a switched line (DR-97). Both are read off the drawing, so nothing is typed.
 *
 * **What a part feeds** is what working it alone changes, everything else in its starting position, worked out once as
 * Simulate starts, so it doesn't change as things are worked: a breaker, an isolator, a fuse or a closed switch *feeds*
 * what goes dead when it's opened (*Feeds 24V 3, 0V 4 · 29 wires*); a push button, an open switch or a plant's output
 * *switches* what comes on when it's closed (*Switches LT 11, from 24V*); a selector says what each position it turns
 * to switches. Its lines are named with their numbers and the wires on none counted, or, where it feeds no line, its
 * circuit's wires are named; hovering the line lists every wire.
 *
 * **What a line is fed through** is the parts on the shortest way from its source (an Incoming supply or a
 * transformer's secondary, else a plant's power output) to a block or rail on it, every switch closed:
 * *Through F1-16 SECONDARY*.
 */
import { EARTH_DIST, type Distribution, type Project } from "./model";
import { circuitOf, initialState, settle, type Circuit, type SimState } from "./sim";
import { conductorsOnWires, shortestWay } from "./supplies";
import { natural } from "./plantsort";
import { isBar } from "./symbols";

/** One line under a part's name in Simulate: what it says, and every wire it names, on hovering it. */
export interface FeedLine {
  text: string;
  title: string;
}

/** What working each hand-worked part changes (v0.9 E396), by its id as the circuit's inputs have it: none where nothing. */
export function feedLines(project: Project, c: Circuit = circuitOf(project)): Map<string, FeedLine[]> {
  const out = new Map<string, FeedLine[]>();
  const start = settle(c, initialState(c));
  const onAt = (s: SimState) => new Set([...s.live, ...s.returns]);
  const was = onAt(start);
  const conductors = new Map(project.conductors.map((x) => [x.id, x] as const));
  const onLines = conductorsOnWires(project);
  // A node is a conductor, or the piece of one on its side of an opened terminal (v0.8 E80); the rest aren't wires.
  const wireOf = (node: string) => {
    const id = node.replace(/~\d+$/, "");
    return conductors.has(id) ? id : undefined;
  };
  const lineName = (id: string | undefined) => project.distributions.find((d) => d.id === id)?.name ?? "";
  /** A line as its wires are marked: its name and number, *24V 3*, or its name alone where it marks them. */
  const lineSaid = (d: Distribution) => (d.markWithName || d.tag === undefined ? d.name : `${d.name} ${d.tag}`);
  const printed = (d: Distribution) => (d.markWithName || d.tag === undefined ? d.name : String(d.tag));
  /** What a set of wires says after its verb, and every wire in it. */
  const said = (wires: Set<string>, from: boolean): { text: string; every: string[] } => {
    const lines = new Map<string, Distribution>();
    const loose = new Set<string>();
    let unnumbered = 0;
    for (const id of wires) {
      const on = onLines.get(id);
      if (on?.length) for (const o of on) lines.set(o.dist.id, o.dist);
      else {
        const no = conductors.get(id)!.number.trim();
        if (no) loose.add(no);
        else unnumbered++;
      }
    }
    const ls = [...lines.values()].sort((a, b) => (a.tag ?? Infinity) - (b.tag ?? Infinity) || natural(a.name, b.name));
    const named = [...loose].sort(natural);
    const every = [...new Set(ls.map(printed))].concat(named);
    const count = named.length + unnumbered;
    if (ls.length) {
      const froms = from ? [...new Set(ls.filter((d) => d.from).map((d) => lineName(d.from)))].filter(Boolean) : [];
      return { text: `${ls.map(lineSaid).join(", ")}${froms.length ? `, from ${froms.join(", ")}` : ""}${count ? ` · ${count} wire${count === 1 ? "" : "s"}` : ""}`, every };
    }
    // No line of its own: its circuit's wires by their numbers, the first few, the rest counted.
    const shown = named.slice(0, SHOWN);
    const more = named.length - shown.length + unnumbered;
    return { text: shown.length ? `${shown.join(", ")}${more ? ` and ${more} more` : ""}` : `${more} wire${more === 1 ? "" : "s"}`, every };
  };
  /** What working it to `state` says: what goes dead it feeds, what comes on it switches. */
  const sentence = (state: SimState): FeedLine | undefined => {
    const now = onAt(state);
    const off = new Set([...was].filter((n) => !now.has(n)).map(wireOf).filter((x): x is string => !!x));
    const on = new Set([...now].filter((n) => !was.has(n)).map(wireOf).filter((x): x is string => !!x));
    if (!off.size && !on.size) return undefined;
    const parts: { verb: string; text: string; every: string[] }[] = [];
    if (off.size) parts.push({ verb: "Feeds", ...said(off, false) });
    if (on.size) parts.push({ verb: "Switches", ...said(on, true) });
    return {
      text: parts.map((p, i) => `${i ? p.verb.toLowerCase() : p.verb} ${p.text}`).join("; "),
      title: parts.map((p) => `${p.verb} ${p.every.length ? p.every.join(", ") : "wires not numbered yet"}`).join("\n"),
    };
  };
  for (const i of c.inputs) {
    const at = (v: number) => settle(c, { ...start, inputs: { ...start.inputs, [i.el]: v } });
    if (i.kind === "select") {
      // A selector: what each position it turns to switches, in the order they're on its face (v0.8 E365).
      const positions = i.face ?? (i.positions ?? ["", ""]).map((_, k) => k);
      const lines: FeedLine[] = [];
      for (const p of positions) {
        if (p === (start.inputs[i.el] ?? i.initial)) continue;
        const s = sentence(at(p));
        if (s) lines.push({ text: `At ${i.positions?.[p] || p + 1}: ${s.text.charAt(0).toLowerCase()}${s.text.slice(1)}`, title: s.title });
      }
      if (lines.length) out.set(i.el, lines);
      continue;
    }
    const s = sentence(at(i.initial ? 0 : 1));
    if (s) out.set(i.el, [s]);
  }
  return out;
}

/** How many of a circuit's wires a line names where it feeds no line of its own: the rest are counted. */
const SHOWN = 6;

/** What a supply's own line is fed through (v0.9 E396): its source, and the parts after it in order, none if it's wired straight. */
export interface Through {
  from: string;
  parts: string[];
}

/**
 * What each supply's own line is fed through (v0.9 E396), by line id: none for a switched line (what switches it is
 * DR-97's), the Earth, a line on no sheet, or one nothing on the drawing feeds.
 */
export function throughs(project: Project, c: Circuit = circuitOf(project)): Map<string, Through> {
  const out = new Map<string, Through>();
  const els = new Map(project.pages.flatMap((pg) => pg.elements.map((e) => [e.id, e] as const)));
  // Where each source's current leaves it: an Incoming supply's or a transformer's first, else a plant's.
  const drawn = c.supplies.filter((s) => ["supply", "transformer"].includes(els.get(s.el)?.symbol ?? ""));
  const starts = (list: Circuit["supplies"]) => list.flatMap((s) => [...s.phases, ...s.ret]);
  const sourceAt = new Map<string, string>();
  for (const s of [...c.supplies].reverse()) for (const n of [...s.phases, ...s.ret]) sourceAt.set(n, s.el);
  for (const s of drawn) for (const n of [...s.phases, ...s.ret]) sourceAt.set(n, s.el);
  for (const d of project.distributions) {
    if (d.from || d.id === EARTH_DIST) continue;
    const bars = new Set([...els.values()].filter((e) => isBar(e) && e.params.dist === d.id).map((e) => e.id));
    if (!bars.size) continue;
    const target = new Set<string>();
    for (const k of project.conductors) for (const [id, t] of k.terminals) if (bars.has(id)) target.add(c.nodes.get(`${id}:${t}`) ?? k.id);
    if (!target.size) continue;
    const from = starts(drawn);
    const path = (from.length ? shortestWay(c, from, target) : null) ?? shortestWay(c, starts(c.supplies), target);
    if (!path) continue;
    const first = path[0] ? [path[0].a, path[0].b].find((n) => sourceAt.has(n)) : [...target].find((n) => sourceAt.has(n));
    out.set(d.id, { from: (first && sourceAt.get(first)) ?? "", parts: [...new Set(path.filter((l) => !l.fixed).map((l) => l.el))] });
  }
  return out;
}
