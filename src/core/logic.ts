/**
 * The drawing's logic, read off its wiring (v0.9 E862, on the user's words of 31 Dec 2026, 13:28 and 13:54): what makes each
 * relay pull in, each lamp light and each output come on. The wiring is the master and this is worked out from it, from
 * Simulate's own circuit (`compile`), so the two can't drift apart. Nothing's typed and nothing's kept (R32).
 *
 * Contacts in series are an AND, in parallel an OR; the order is the drawing's, from the live side down. A rail made from
 * another through contacts (FCCT from CCT) is a line of its own, and what's on it says only *FCCT live*. A relay that stands
 * for one thing (a plant's fault contact pulling one in) is said as that thing.
 *
 * On or off alone, as Simulate is: no values, no times but a timer's being there. Breakers, fuses and knife terminals are
 * taken as made.
 */
import { projectMemo } from "./elementindex";
import type { Element, LogicKind, PointForm, Project } from "./model";
import { circuitOf, isOpenableTerminal, pinNode, type Circuit, type Link, type SimState } from "./sim";
import { mayBe, steady, termKey } from "./logicsteady";
import { pointsAsUsed } from "./modules";
import { isAnalogueForm, plantCommons, pointRef, saysSides, throughPins } from "./points";
import { contactKind, contactOperator, isolatorAux, mainPoles } from "./symbols";
import { UnionFind } from "./unionfind";
import { partnerOf } from "./xref";

/** One thing's being on or off, or a switch's being in a position. `by`: the contacts and poles it's wired by here; `via`: the relays that stand for it. */
export interface Term {
  op: "is";
  kind: LogicKind;
  ref: string;
  on: boolean;
  /** A selector's positions, by their values. */
  at?: number[];
  by: string[];
  via?: string[];
  /** What the nearest of `via` is to be: in, or out. What's true of the contact itself, whatever that relay stands for. */
  viaOn?: boolean;
  /** Each of its contacts by the wiring either side of it (`DrawnLogic.net`), for what's lit on the sheet. */
  ends?: { el: string; a: string; b: string }[];
  /** Asked of the wiring and not in it: drawn where it would go (18:29), never read, never kept. */
  missing?: true;
  /** Drawn as what's wrong: a feed that shouldn't be there. Never read, never kept. */
  stray?: true;
}
export interface Gate {
  op: "and" | "or";
  of: Logic[];
  /** The way in that comes back round through something meant for another (a back-feed): its place in `of`. */
  back?: number;
}
export type Logic = Term | Gate | { op: "always" } | { op: "never" };

const ALWAYS: Logic = { op: "always" };
const NEVER: Logic = { op: "never" };

type OutKind = "relay" | "timer" | "lamp" | "plant" | "bms" | "rail" | "supply";
export interface Out {
  ref: string;
  kind: OutKind;
  /** A lamp that lights on a lamp test too: by what. */
  test?: Logic;
}
/** One thing worked: what it is, when it's on, what goes with it, and what the reading says of it. */
export interface Line {
  id: string;
  out: Out;
  when: Logic;
  /** What it does, whatever it's called: two wirings that do the same have the same. */
  key: string;
  /** What's worked by it alone: a lamp beside a relay, what its contact goes to; `on` false, when it's off. */
  works: { out: Out; on: boolean }[];
  /** It keeps itself in. */
  holds?: true;
  /** A way in comes back round through something meant for another. */
  back?: true;
  /** A rail joined to the one it's made from by wire alone: nothing switches it (ruled 31 Dec 2026, 18:39). */
  straight?: true;
  /** A rail made from another through fuses, breakers or isolators alone, and which: as it's meant. */
  fused?: string[];
  /** A rail that another supply comes to as well, and how: no part of `when`, as nothing on it would work by that. */
  other?: Logic;
  /** Never both at once, a changeover, or two returns: as it's meant. */
  over?: true;
}
/** One thing that works others by itself: a fault to its lamp and the BMS. */
export interface Through {
  cause: Term;
  /** `by`: the contacts that work it; `via`: the relays it's through, the nearest first. */
  effects: { out: Out; on: boolean; by: string[]; via?: string[]; viaOn?: boolean; ends?: Term["ends"] }[];
}
/** What works what, asked of the wiring as it's wired or as it's meant (v0.9 E927). */
export interface WorkedLogic {
  /**
   * What works a thing itself: a relay, a lamp, a point, a rail, each contact by the relay it's on and nothing said as anything
   * else. As it's meant, nothing where it's still to wire: it could be on by anything yet.
   */
  own: (ref: string) => Logic | undefined;
  /** What joins two pins, as a volt-free input's are (`pinNode`): a universal channel's, whatever it's used as (E746). */
  joins: (ref: string, a: string, b: string) => Logic;
  /** What's between two pins by contacts alone: how an analogue signal gets from one to the other. */
  between: (a: string, b: string) => Logic;
  /** Whether a pin has nothing on the other end of its wire, or no wire. */
  loose: (pin: string) => boolean;
  /** Whether its wire comes to what's said of itself already: an arrow with nothing at its other end, a fuse with nothing on its other side. */
  cut: (pin: string) => boolean;
  /** Whether anything's still to wire, or to say, anywhere on the drawing. */
  unfinished: () => boolean;
  /** Whether a relay or a contact anywhere has a side with nothing on it, or is on its own: it could be any line's yet. */
  spareParts: () => boolean;
  /**
   * What's still to wire, or to say, on the way to what works a thing; or, from a contact or a signal by its pins, on the way to
   * what that works. Till it's done, what's there can't say which is whose. `sure`: of one that can't come on, or a rail that
   * nothing gets to, all there'd be to say of its wiring but that.
   */
  left: (ref: string, from?: readonly string[], sure?: boolean) => Left | undefined;
  /** Of a thing that can't come on, which of its two sides goes nowhere it needs to: its own first terminal's, or what it comes back by. */
  nowhere: (ref: string) => "a" | "b" | undefined;
  /** Whether all of a relay's, a timer's or a lamp's wiring is there to be judged (v0.9 E929): nothing's still to wire, to say or to feed on the way to it, and nothing feeds it whose return isn't known. */
  settled: (ref: string) => boolean;
  /** Of one that can't come on, with every contact made: that nothing feeds it, or that it has no way back, and the piece of wire that goes nowhere; or each contact it can't do without, and what it takes to make it. */
  wants: (ref: string) => { no: "feed" | "return"; at: string } | Term[];
}
/**
 * One thing still to do (v0.9 E927): `told`, said of itself already, as a terminal with no wire is, or a relay with no way in;
 * `stops`, where wire comes to a part and goes no further, which is a cable by others as often as not, so nothing's said of it;
 * `unsaid`, a terminal of a plant's or a module's that nothing says what it does.
 */
export type Left = { why: "told" } | { why: "stops"; at: string } | { why: "unsaid"; at: string };
export interface DrawnLogic extends WorkedLogic {
  lines: Line[];
  through: Through[];
  /** Fed by nothing that could ever be on. */
  never: Out[];
  /** One piece of wiring, as the logic goes, by a part's terminal (`element:terminal`): through terminals, fuses, tees and link arrows. */
  net: (key: string) => string | undefined;
  /** Each rail's own conductors, to be looked for among what's live in Simulate. */
  rails: Map<string, string[]>;
  /** The relay whose coil is on a piece of wiring, live there being that relay in. */
  coils: Map<string, string>;
}

const isTerm = (x: Logic): x is Term => x.op === "is";
const same = (a: Term, b: Term) => a.kind === b.kind && a.ref === b.ref;
const says = (t: Term) => `${t.kind}:${t.ref}:${t.at ? t.at.join("/") : t.on}`;
const merged = (a: Term, b: Term): Term => ({ ...a, by: [...new Set([...a.by, ...b.by])], ...(a.via || b.via ? { via: [...new Set([...(a.via ?? []), ...(b.via ?? [])])] } : {}), ...(a.ends || b.ends ? { ends: [...(a.ends ?? []), ...(b.ends ?? [])].filter((x, i, l) => l.findIndex((y) => y.el === x.el && y.a === x.a && y.b === x.b) === i) } : {}) });

/** All of them: one that can't be is none, and the same thing twice is once. */
export function all(list: Logic[]): Logic {
  const out: Logic[] = [];
  for (const x of list.flatMap((q) => (q.op === "and" ? q.of : [q]))) {
    if (x.op === "always") continue;
    if (x.op === "never") return NEVER;
    if (!isTerm(x)) {
      out.push(x);
      continue;
    }
    const i = out.findIndex((q) => isTerm(q) && same(q, x));
    if (i < 0) {
      out.push(x);
      continue;
    }
    const q = out[i] as Term;
    if (x.at && q.at) {
      const at = q.at.filter((v) => x.at!.includes(v));
      if (!at.length) return NEVER;
      out[i] = { ...merged(q, x), at };
    } else if (x.on !== q.on) return NEVER;
    else out[i] = merged(q, x);
  }
  return out.length ? (out.length === 1 ? out[0]! : { op: "and", of: out }) : ALWAYS;
}

/** Any of them. `positions`: how many a selector has, so one that's in any of them is always. */
export function any(list: Logic[], positions: (ref: string) => number = () => 99): Logic {
  let out: Logic[] = [];
  // The way in that comes back round, where one of them has one, is that still among all of theirs.
  const round = list.map((q) => (q.op === "or" && q.back !== undefined ? q.of[q.back] : undefined)).find(Boolean);
  for (const x of list.flatMap((q) => (q.op === "or" ? q.of : [q]))) {
    if (x.op === "never") continue;
    if (x.op === "always") return ALWAYS;
    if (!isTerm(x)) {
      out.push(x);
      continue;
    }
    const i = out.findIndex((q) => isTerm(q) && same(q, x));
    if (i < 0) {
      out.push(x);
      continue;
    }
    const q = out[i] as Term;
    if (x.at && q.at) {
      const at = [...new Set([...q.at, ...x.at])].sort((a, b) => a - b);
      if (at.length >= positions(x.ref)) return ALWAYS;
      out[i] = { ...merged(q, x), at };
    } else if (x.on !== q.on) return ALWAYS;
    else out[i] = merged(q, x);
  }
  // One that's another with more to it adds nothing.
  if (out.length > 1) {
    const parts = out.map((x) => new Set((x.op === "and" ? x.of : [x]).map((q) => (isTerm(q) ? says(q) : JSON.stringify(q)))));
    const within = (y: Set<string>, x: Set<string>) => { for (const k of y) if (!x.has(k)) return false; return true; };
    out = out.filter((_, i) => !parts.some((y, j) => j !== i && y.size <= parts[i]!.size && (y.size < parts[i]!.size || j < i) && within(y, parts[i]!)));
  }
  const back = round ? out.indexOf(round) : -1;
  return out.length ? (out.length === 1 ? out[0]! : { op: "or", of: out, ...(back >= 0 ? { back } : {}) }) : NEVER;
}

const sameSaid = (a: Logic, b: Logic) => a === b || (isTerm(a) && isTerm(b) && says(a) === says(b));
/** Whether something every way in has is past where they meet, by the order the current passes them: a contact between that and the coil. */
const past = (t: Logic, ways: readonly Logic[][], common: readonly Logic[]): boolean =>
  ways.every((w) => { const i = w.findIndex((q) => sameSaid(q, t)); return w.every((q, j) => j < i || common.some((y) => sameSaid(q, y))); });

/** What every way in has in common said once, before them or after as it's wired: *PCCT and (Hand, or Auto and DO1)*, not PCCT twice. */
export function shared(x: Logic): Logic {
  if (x.op !== "and" && x.op !== "or") return x;
  const of = x.of.map(shared);
  if (x.op === "and") return all(of);
  const ways = of.map((q) => (q.op === "and" ? q.of : [q]));
  const both = ways[0]!.filter((t): t is Term => isTerm(t) && ways.every((w) => w.some((q) => isTerm(q) && says(q) === says(t))));
  const back = x.back === undefined ? {} : { back: x.back };
  if (!both.length) return { op: "or", of, ...back };
  const rest = ways.map((w) => all(w.filter((q) => !isTerm(q) || !both.some((t) => says(t) === says(q)))));
  if (rest.some((r) => r.op === "always")) return all(both);
  const by = both.map((t) => ways.reduce((m, w) => merged(m, w.find((q): q is Term => isTerm(q) && says(q) === says(t))!), t));
  const after = by.filter((t) => past(t, ways, both));
  return { op: "and", of: [...by.filter((t) => !after.includes(t)), { op: "or", of: rest, ...back }, ...after] };
}

/**
 * What makes no odds left out: beside *A or …*, A is off wherever else it's asked for, and beside *A and …*, on. *A, or B with
 * either C or A* is *A, or B with C*: two rungs joined in the middle say no more than they do.
 */
export function tidy(x: Logic, positions: (ref: string) => number): Logic {
  if (x.op !== "and" && x.op !== "or") return x;
  const known = x.of.filter(isTerm);
  const put = (q: Logic, t: Term): Logic => {
    if (q.op === "and" || q.op === "or") {
      const of = q.of.map((y) => put(y, t));
      const y = q.op === "and" ? all(of) : any(of, positions);
      return y.op === "or" && q.op === "or" && q.back !== undefined && y.of.length === q.of.length ? { ...y, back: q.back } : y;
    }
    if (q.op !== "is" || !same(q, t)) return q;
    if (q.at && t.at) {
      // In an *or*, it's in none of those; in an *and*, in one of them.
      const left = x.op === "or" ? q.at.filter((v) => !t.at!.includes(v)) : q.at.filter((v) => t.at!.includes(v));
      if (!left.length) return NEVER;
      if (x.op === "and" && t.at.every((v) => q.at!.includes(v))) return ALWAYS;
      return left.length === q.at.length ? q : { ...q, at: left };
    }
    return (q.on === t.on) === (x.op === "and") ? ALWAYS : NEVER;
  };
  const of = x.of.map((q) => (isTerm(q) ? q : known.reduce(put, q))).map((q) => tidy(q, positions));
  const y = x.op === "and" ? all(of) : any(of, positions);
  if (y.op === "or" && x.op === "or" && x.back !== undefined && y.of.length === x.of.length) return { ...y, back: x.back };
  return y;
}

/** Everything a piece of logic asks about, once each. */
export function asks(x: Logic): Term[] {
  if (isTerm(x)) return [x];
  if (x.op === "and" || x.op === "or") return x.of.flatMap(asks);
  return [];
}

/** The way in that comes back round, if one does. */
export function backOf(x: Logic): Logic | undefined {
  if (x.op !== "and" && x.op !== "or") return undefined;
  return x.op === "or" && x.back !== undefined ? x.of[x.back] : x.of.map(backOf).find(Boolean);
}

/** Whether it's so, given whether each thing it asks about is. */
export function holds(x: Logic, is: (t: Term) => boolean): boolean {
  switch (x.op) {
    case "always":
      return true;
    case "never":
      return false;
    case "is":
      return is(x);
    case "and":
      return x.of.every((q) => holds(q, is));
    case "or":
      return x.of.some((q) => holds(q, is));
  }
}

/** Whether a thing's as a term says it is, in Simulate. */
export function isNow(c: Circuit, s: SimState, t: Term): boolean {
  // Through a relay, it's that relay's contact that's looked at: flagged by hand, it goes over with nothing on its coil (19:59).
  if (t.via?.length && t.viaOn !== undefined) return (c.timers.has(t.via[0]!) ? !!s.timed[t.via[0]!] || s.flags[t.via[0]!] === "now" : !!s.energised[t.via[0]!] || !!s.flags[t.via[0]!]) === t.viaOn;
  switch (t.kind) {
    case "switch":
      return !!t.at?.includes(s.inputs[t.ref] ?? 0);
    case "relay":
      return (!!s.energised[t.ref] || !!s.flags[t.ref]) === t.on;
    case "timer":
      return (!!s.timed[t.ref] || s.flags[t.ref] === "now") === t.on;
    case "point":
    case "supply":
      return !!(c.outputs.get(t.ref)?.(s) ?? s.energised[t.ref]) === t.on;
    case "input":
      return (c.states.get(t.ref)?.(s) ?? (s.inputs[t.ref] ?? 0) === 1) === t.on;
    case "rail":
      return false;
  }
}

interface Edge {
  a: string;
  b: string;
  /** From `a` to `b`, in order. */
  is: Logic;
  /** The switch it is, while it's one and not several folded up. */
  l?: Link;
}
const turned = (x: Logic): Logic => (x.op === "and" ? { ...x, of: [...x.of].reverse() } : x);
const from = (e: Edge, n: string): Logic => (e.a === n ? e.is : turned(e.is));
const other = (e: Edge, n: string) => (e.a === n ? e.b : e.a);

/** The logic between two ends of a piece of wiring, from the first to the second: series and parallel folded up till one way's left; what can't be (a bridge) said way by way. */
function between(edges: Edge[], top: string, foot: string, positions: (ref: string) => number): { is: Logic; back: boolean } {
  // Folded a node at a time, each looked at again as what's round it changes: dead ends dropped, two in a row made one, two side by side one.
  const at = new Map<string, Map<string, Edge>>();
  const near = (n: string) => at.get(n) ?? at.set(n, new Map()).get(n)!;
  const drop = (e: Edge) => (near(e.a).delete(e.b), near(e.b).delete(e.a));
  const put = (e: Edge) => {
    if (e.a === e.b || e.is.op === "never") return;
    const had = near(e.a).get(e.b);
    const now = had ? { a: had.a, b: had.b, is: any([had.is, from(e, had.a)], positions) } : e;
    near(now.a).set(now.b, now);
    near(now.b).set(now.a, now);
  };
  for (const e of edges) put(e);
  for (const todo = [...at.keys()]; todo.length; ) {
    const n = todo.pop()!;
    if (n === top || n === foot) continue;
    const list = [...near(n).values()];
    if (list.length === 1) drop(list[0]!), todo.push(other(list[0]!, n));
    if (list.length !== 2) continue;
    const [p, q] = list as [Edge, Edge];
    const [x, y] = [other(p, n), other(q, n)];
    drop(p), drop(q);
    put({ a: x, b: y, is: all([from(p, x), from(q, n)]) });
    todo.push(x, y);
  }
  const es = [...new Set([...at.values()].flatMap((m) => [...m.values()]))];
  if (!es.length) return { is: NEVER, back: false };
  if (es.length === 1 && [es[0]!.a, es[0]!.b].includes(top) && [es[0]!.a, es[0]!.b].includes(foot)) return { is: from(es[0]!, top), back: false };
  // A bridge: every way through it that can be, and which of them goes through something the other way from the rest.
  const ways: { is: Logic; steps: { e: Edge; fwd: boolean }[] }[] = [];
  const go = (n: string, seen: Set<string>, got: Logic, steps: { e: Edge; fwd: boolean }[]) => {
    if (ways.length > 200) return;
    if (n === foot) return void ways.push({ is: got, steps });
    for (const e of es) {
      if (e.a !== n && e.b !== n) continue;
      const to = other(e, n);
      if (seen.has(to)) continue;
      const next = all([got, from(e, n)]);
      if (next.op === "never") continue;
      go(to, new Set([...seen, to]), next, [...steps, { e, fwd: e.a === n }]);
    }
  };
  go(top, new Set([top]), ALWAYS, []);
  if (!ways.length) return { is: NEVER, back: false };
  const set = (x: Logic) => new Set((x.op === "and" ? x.of : [x]).map((q) => (isTerm(q) ? says(q) : JSON.stringify(q))));
  const sets = ways.map((w) => set(w.is));
  const kept = ways.filter((_, i) => !sets.some((y, j) => j !== i && [...y].every((k) => sets[i]!.has(k)) && (y.size < sets[i]!.size || j < i)));
  // The way that comes back round: the longest of those that go against another through the same thing.
  const against = kept.filter((w) => w.steps.some((x) => kept.some((v) => v !== w && v.steps.some((y) => y.e === x.e && y.fwd !== x.fwd)) || false));
  const longest = [...kept].sort((a, b) => b.steps.length - a.steps.length)[0]!;
  const most = Math.max(...kept.map((w) => w.steps.length));
  const back = kept.length > 1 && kept.filter((w) => w.steps.length === most).length === 1 ? longest : against[0];
  const common = (kept[0]!.is.op === "and" ? kept[0]!.is.of : [kept[0]!.is]).filter((x) => kept.every((w) => set(w.is).has(isTerm(x) ? says(x) : JSON.stringify(x))));
  const rest = kept.map((w) => all((w.is.op === "and" ? w.is.of : [w.is]).filter((x) => !common.some((y) => (isTerm(x) && isTerm(y) ? says(x) === says(y) : x === y)))));
  const ors: Logic = rest.length > 1 ? { op: "or", of: rest, ...(back ? { back: kept.indexOf(back) } : {}) } : rest[0]!;
  const after = rest.length > 1 ? common.filter((t) => past(t, kept.map((w) => (w.is.op === "and" ? w.is.of : [w.is])), common)) : [];
  return { is: common.length ? { op: "and", of: [...common.filter((t) => !after.includes(t)), ...(ors.op === "and" ? ors.of : [ors]), ...after] } : ors, back: !!back && kept.length > 1 };
}

/** What each thing's logic is, whatever its wiring: a table of when it's on over all it asks about, or its words where that's too many. */
export function keyOf(x: Logic, positions: (ref: string) => number): string {
  if (x.op === "always" || x.op === "never") return x.op;
  const refs = [...new Map(asks(x).map((t) => [`${t.kind}:${t.ref}`, t])).entries()].sort(([a], [b]) => (a < b ? -1 : 1));
  const sizes = refs.map(([, t]) => (t.at ? positions(t.ref) : 2));
  const n = sizes.reduce((a, b) => a * b, 1);
  if (n > 8192) return JSON.stringify(x, (k, v) => (k === "by" || k === "via" || k === "viaOn" || k === "ends" || k === "back" ? undefined : v));
  let bits = "";
  let run = 0;
  for (let i = 0; i < n; i++) {
    let r = i;
    const v = new Map<string, number>();
    refs.forEach(([k], j) => {
      v.set(k, r % sizes[j]!);
      r = Math.floor(r / sizes[j]!);
    });
    run = run * 2 + (holds(x, (t) => { const q = v.get(`${t.kind}:${t.ref}`)!; return t.at ? t.at.includes(q) : (q === 1) === t.on; }) ? 1 : 0);
    if (i % 30 === 29 || i === n - 1) {
      bits += `${run.toString(36)}.`;
      run = 0;
    }
  }
  return `${refs.map(([k]) => k).join(",")}=${bits}`;
}

/** The whole drawing's logic, once for a project that won't change. */
export const logicOf = (project: Project): DrawnLogic => projectMemo(project, project, "logic", () => read(project));
/** What works what alone, as it's wired (v0.9 E927): no lines are made of it, which is most of the time a drawing's logic takes. */
export const workedLogicOf = (project: Project): WorkedLogic => projectMemo(project, project, "workedlogic", () => read(project, "stands"));
/**
 * The same as it's meant (v0.9 E927), for what works what while a drawing's part done (`unfinished`): a rail nothing feeds yet
 * taken as fed, and the side of a coil, a point or a contact that isn't wired yet taken as wired. That each is still to do is
 * said of itself.
 */
export const meantLogicOf = (project: Project): WorkedLogic => projectMemo(project, project, "meantlogic", () => read(project, "meant"));

/** A conductor that feeds what's on it, not one that comes back. */
const FEEDS = new Set<string>(["line", "l1", "l2", "l3", "dc+"]);
/** Each rail drawn of a supply's own conductors, none made from another: its supply, whether it feeds, and the wire it's on. */
function barNodes(project: Project, c: Circuit): { supply: string; feeds: boolean; node: string }[] {
  const of = new Map(project.distributions.map((d) => [d.id, d]));
  const on = new Map<string, string>();
  for (const [k, n] of c.nodes) {
    const id = k.slice(0, k.lastIndexOf(":"));
    if (!on.has(id)) on.set(id, n);
  }
  return project.pages.flatMap((pg) => pg.elements).flatMap((e) => {
    const d = (e.symbol === "rail" || e.symbol === "busbar") && typeof e.params.dist === "string" ? of.get(e.params.dist) : undefined;
    const node = on.get(e.id);
    return d && node && d.role !== "pe" && !d.from ? [{ supply: d.supply, feeds: FEEDS.has(d.role), node }] : [];
  });
}
/** `only` what works what, with no lines made of it (v0.9 E927): as it stands, or as it's meant, with what's still to wire taken as wired. */
function read(project: Project, only?: "stands" | "meant"): DrawnLogic {
  const asMeant = only === "meant";
  const c = circuitOf(project);
  const els = new Map<string, Element>(project.pages.flatMap((pg) => pg.elements.map((e) => [e.id, e] as const)));
  const input = new Map(c.inputs.map((i) => [i.el, i]));
  const positions = (ref: string) => input.get(ref)?.positions?.length ?? 2;
  const rest: SimState = { t: 0, inputs: Object.fromEntries(c.inputs.map((i) => [i.el, i.initial])), energised: {}, flags: {}, timed: {}, since: {}, lamps: {}, live: [], returns: [], short: false, unstable: false };

  // --- What's one piece of wire, with breakers, fuses and knife terminals made ---------------------------------
  const poles = new Map<string, number>();
  const made = (l: Link): boolean => {
    if (l.fixed) return true;
    const e = els.get(l.el);
    if (!e) return false;
    if (["fuse", "terminal", "socket"].includes(e.symbol)) return true;
    if (e.symbol !== "isolator" || l.src !== l.el) return false;
    // Its poles come before its auxiliary contacts, which are asked about as any contact is.
    const i = poles.get(l.el) ?? 0;
    poles.set(l.el, i + 1);
    return i < (e.params.function === "overload" ? (typeof e.params.poles === "number" ? e.params.poles : 3) : mainPoles(e).length);
  };
  const uf = new UnionFind();
  /** By wire and terminals alone, with no fuse, breaker or isolator taken as made. */
  const bare = new UnionFind();
  const guards: Link[] = [];
  const switched: { l: Link; is: Logic }[] = [];
  /** What's said of everything at rest, but for one thing. */
  const withOne = (k: "energised" | "timed" | "inputs", id: string, v: boolean | number, says: (s: SimState) => boolean): boolean => {
    const of = rest[k] as Record<string, boolean | number>;
    const had = of[id];
    of[id] = v;
    const is = says(rest);
    if (had === undefined) delete of[id];
    else of[id] = had;
    return is;
  };
  const closedWith = (l: Link, k: "energised" | "timed" | "inputs", id: string, v: boolean | number): boolean => withOne(k, id, v, l.closed);
  const termOf = (l: Link): Logic => {
    const was = l.closed(rest);
    if (c.flaggable.has(l.src)) {
      if (closedWith(l, "timed", l.src, true) !== was) return { op: "is", kind: "timer", ref: l.src, on: !was, by: [l.el] };
      if (closedWith(l, "energised", l.src, true) !== was) return { op: "is", kind: "relay", ref: l.src, on: !was, by: [l.el] };
    }
    const it = input.get(l.src) ?? input.get(l.el);
    if (it?.positions) {
      const at = it.positions.map((_, v) => v).filter((v) => closedWith(l, "inputs", it.el, v));
      return !at.length ? NEVER : at.length === it.positions.length ? ALWAYS : { op: "is", kind: "switch", ref: it.el, on: true, at, by: [l.el] };
    }
    if (it) {
      const [no, yes] = [closedWith(l, "inputs", it.el, 0), closedWith(l, "inputs", it.el, 1)];
      // Said as the thing's own words have it: a normally closed contact drawn by itself is closed, not *not operated*.
      const word = c.states.get(it.el);
      if (no !== yes) return { op: "is", kind: els.has(it.el) ? "input" : "point", ref: it.el, on: word ? withOne("inputs", it.el, yes ? 1 : 0, word) : yes, by: [l.el] };
    }
    if (closedWith(l, "timed", `${l.src}:f`, true) !== was) return { op: "is", kind: "point", ref: l.src, on: !was, by: [l.el] };
    return was ? ALWAYS : NEVER;
  };
  for (const l of c.links) {
    if (made(l)) {
      uf.union(l.a, l.b);
      const e = els.get(l.el);
      if (l.fixed || (e?.symbol === "terminal" && !isOpenableTerminal(e))) bare.union(l.a, l.b);
      else guards.push(l);
    } else switched.push({ l, is: termOf(l) });
  }
  for (const x of switched) if (x.is.op === "always") uf.union(x.l.a, x.l.b);
  const at = (n: string) => uf.find(n);
  /** A contact with the wiring either side of it. */
  const withEnds = (l: Link, x: Logic): Logic => (isTerm(x) ? { ...x, ends: [{ el: l.el, a: at(l.a), b: at(l.b) }] } : x);

  // --- Where it's live from, and what it comes back to ---------------------------------------------------------
  const nodesOf = new Map<string, string[]>();
  for (const [k, n] of c.nodes) {
    const id = k.slice(0, k.lastIndexOf(":"));
    nodesOf.get(id)?.push(n) ?? nodesOf.set(id, [n]);
  }
  const railAt = new Map<string, string>();
  for (const e of els.values()) {
    if (e.symbol !== "rail" && e.symbol !== "busbar") continue;
    const n = nodesOf.get(e.id)?.[0];
    if (n && typeof e.params.dist === "string" && !railAt.has(e.params.dist)) railAt.set(e.params.dist, at(n));
  }
  const loads = new Map(c.loads.map((l) => [l.el, l]));
  /** How many terminals are on each piece of wire: a point with nothing wired to it is spare, and says nothing. */
  const crowd = new Map<string, number>();
  for (const n of c.nodes.values()) crowd.set(at(n), (crowd.get(at(n)) ?? 0) + 1);
  const spare = (l: { a: string; b: string }) => Math.min(crowd.get(at(l.a)) ?? 0, crowd.get(at(l.b)) ?? 0) < 2;
  interface Source { phases: Set<string>; ret: Set<string>; is: Logic }
  const sources: Source[] = [];
  for (const s of c.supplies) {
    const point = s.when ? c.points.get(s.when) : undefined;
    // A power supply's output, a transformer's secondary: taken as on, as its breaker is. A controller's own output is asked about.
    const is: Logic = !s.when || s.primary || point?.form === "supply-out" ? ALWAYS : { op: "is", kind: "point", ref: s.when, on: true, by: [s.when] };
    if (point?.form === "analogue-out") continue;
    sources.push({ phases: new Set(s.phases.map(at)), ret: new Set(s.ret.map(at)), is });
  }
  /** Each supply's own rails, and the source each comes from: on its wire, or through what switches it, with no other rail on the way (v0.9 E927). */
  const ownBars: { supply: string; feeds: boolean; n: string; from?: Source }[] = barNodes(project, c).map(({ supply, feeds, node }) => ({ supply, feeds, n: at(node) }));
  /** A source that's there, not a voltage an output gives while it's on. */
  const sourceAt = (feeds: boolean, n: string) => sources.find((s) => s.is.op === "always" && (feeds ? s.phases : s.ret).has(n));
  for (const b of ownBars) b.from = sourceAt(b.feeds, b.n);
  if (ownBars.some((b) => !b.from)) {
    const rails = new Set([...els.values()].flatMap((e) => (e.symbol === "rail" || e.symbol === "busbar" ? (nodesOf.get(e.id) ?? []).map(at) : [])));
    const beside = new Map<string, string[]>();
    for (const { l } of switched) for (const [x, y] of [[at(l.a), at(l.b)], [at(l.b), at(l.a)]] as const) beside.get(x)?.push(y) ?? beside.set(x, [y]);
    for (const b of ownBars.filter((x) => !x.from)) {
      const seen = new Set([b.n]);
      for (const n of seen) for (const m of beside.get(n) ?? []) if (!rails.has(m)) (b.from ??= sourceAt(b.feeds, m)), seen.add(m);
    }
  }
  /** Those nothing on the sheets feeds. */
  const unfed = ownBars.filter((b) => !b.from);
  if (asMeant)
    for (const id of new Set(unfed.map((b) => b.supply))) {
      // As it's meant they're fed: by the source its other rails come from, where one does.
      let s = ownBars.find((b) => b.supply === id && b.from)?.from;
      if (!s) sources.push((s = { phases: new Set(), ret: new Set(), is: ALWAYS }));
      for (const b of unfed) if (b.supply === id) (b.feeds ? s.phases : s.ret).add(b.n);
    }
  const isPhase = new Set(sources.flatMap((s) => [...s.phases]));
  const isRet = new Set(sources.flatMap((s) => [...s.ret]));
  /** Rails made from others through something: FCCT from CCT. Of several that are one piece of wiring, with no more than fuses between, the one the others are made from. */
  const made2 = project.distributions.filter((d) => d.id !== "earth" && railAt.has(d.id) && !isPhase.has(railAt.get(d.id)!) && !isRet.has(railAt.get(d.id)!));
  const railOf = new Map<string, (typeof made2)[number]>();
  for (const d of made2) { const n = railAt.get(d.id)!; const had = railOf.get(n); if (!had || downOf(project, had.id, d.id)) railOf.set(n, d); }
  /** What a rail comes down from: one of its supply's own. */
  const topOf = (d: { id: string }) => project.distributions.find((x) => !x.from && (x.id === d.id || downOf(project, d.id, x.id)));
  /** One made from a neutral or a 0V, or a supply's own that comes in through a switch: what comes back to it, not what's fed. */
  const comesBack = (d: { id: string }): boolean => { const t = topOf(d); const n = t && railAt.get(t.id); return n !== undefined && (isRet.has(n) || (!isPhase.has(n) && t!.role !== "pe" && !FEEDS.has(t!.role))); };
  const supplyOfRail = (d: (typeof made2)[number]): Source | undefined => {
    // By the supply's own lines: one made from them can be joined to anything. Straight on a source's wire before through a switch.
    const kin = project.distributions.filter((x) => x.supply === d.supply && !x.from).map((x) => railAt.get(x.id)).filter((x): x is string => !!x);
    return sources.find((s) => kin.some((k) => s.phases.has(k))) ?? ownBars.find((b) => b.supply === d.supply && b.feeds && b.from)?.from;
  };

  // --- What's still to wire (v0.9 E927) --------------------------------------------------------------------------
  /** What's on each piece of wire, but what it only goes through: a terminal, a fuse, a tee. A plant's pin is one thing, however many views it's on. */
  const onWire = new Map<string, Set<string>>();
  for (const [k, n] of c.nodes) {
    const e = els.get(k.slice(0, k.lastIndexOf(":")));
    if (e && ["terminal", "junction", "link", "fuse"].includes(e.symbol)) continue;
    const who = e?.symbol === "plant-view" ? `${String(e.params.plant)}${k.slice(k.lastIndexOf(":"))}` : k;
    onWire.get(at(n))?.add(who) ?? onWire.set(at(n), new Set([who]));
  }
  const open = (n: string) => (onWire.get(at(n))?.size ?? 0) < 2;
  const ofPart = new Map<string, Link[]>();
  for (const x of switched) ofPart.get(x.l.el)?.push(x.l) ?? ofPart.set(x.l.el, [x.l]);
  /** A changeover contact's way that's spare, its other wired through: nothing's to come on it (CK-6 says nothing of one either). */
  const spareWay = (l: Link): boolean => {
    const e = els.get(l.el);
    if (e && !(e.symbol === "contact" && contactKind(e) === "co")) return false;
    const wired = open(l.a) ? l.b : l.a;
    return ofPart.get(l.el)!.some((o) => o !== l && !open(o.a) && !open(o.b) && [at(o.a), at(o.b)].includes(at(wired)));
  };
  /** A contact with one side wired and the other still to. */
  const openSide = (l: Link): boolean => open(l.a) !== open(l.b) && !spareWay(l);
  const onRail = (n: string) => isPhase.has(n) || isRet.has(n) || railOf.has(n);
  /** Wire that carries data, or a screen: it's in nobody's line, so nothing of it is anything still to do here. */
  const data = new Set<string>();
  for (const it of project.plant) {
    for (const t of it.terminals) if (it.pins?.[t]?.port) data.add(at(pinNode(it.id, t)));
    for (const q of it.points ?? []) if (q.form === "comms") for (const t of q.pins) data.add(at(pinNode(it.id, t)));
  }
  for (const e of els.values()) if (e.symbol === "screen") for (const n of nodesOf.get(e.id) ?? []) data.add(at(n));
  /** Wire that comes to a part that passes it on, and goes no further: a strip's terminal or a breaker's pole, its other side with nothing on it, which may be a cable by others, or spare. */
  const stops = new Map<string, string>();
  for (const e of els.values()) {
    if (e.symbol !== "terminal") continue;
    const [x, y] = ["1", "2"].map((t) => c.nodes.get(`${e.id}:${t}`));
    if (!x !== !y) stops.set(at((x ?? y)!), e.id);
  }
  /** Wire that goes to a fuse or a plant's *Through* with nothing on its other side, or a link arrow with nothing at its other end: said of the fuse, the plant or the arrow. */
  const cutOff = new Set<string>();
  for (const l of guards) {
    const what = els.get(l.el)?.symbol;
    const [x, y] = [l.a, l.b].map((n) => !n.startsWith(`${l.el}:`));
    if (x === y) continue;
    if (what === "isolator") stops.set(at(l.a), l.el);
    else if (what === "fuse") cutOff.add(at(l.a));
  }
  for (const e of els.values()) {
    const n = e.symbol === "link" ? c.nodes.get(`${e.id}:1`) : undefined;
    const other = n === undefined ? undefined : partnerOf(project, e)?.el;
    if (n !== undefined && (!other || !c.nodes.has(`${other.id}:1`))) cutOff.add(at(n));
  }
  const wiredPin = new Set<string>();
  for (const k of c.nodes.keys()) { const cut = k.lastIndexOf(":"); const e = els.get(k.slice(0, cut)); if (e?.symbol === "plant-view") wiredPin.add(pinNode(String(e.params.plant), k.slice(cut + 1))); }
  for (const it of project.plant)
    for (const q of it.points ?? []) {
      const pair = throughPins(q)?.map((t) => pinNode(it.id, t));
      if (pair && wiredPin.has(pair[0]!) !== wiredPin.has(pair[1]!)) cutOff.add(at(pair[0]!));
    }
  // A rail has all that's on it, one thing that stops no matter to the rest.
  for (const n of [...stops.keys()]) if (data.has(n) || onRail(n)) stops.delete(n);
  /** Wire on a terminal that nothing's said of, by whose it is: one in no point, or in one whose terminals don't say both its sides. What's on it could be anything. */
  let notSaid: Map<string, string> | undefined;
  const unsaid = (): Map<string, string> => {
    if (notSaid) return notSaid;
    notSaid = new Map();
    for (const it of project.plant) {
      const said = new Set([...plantCommons(it), ...(it.module?.commons ?? []).flat()]);
      for (const q of pointsAsUsed(project, it)) if (q.form === "comms" || q.form === "supply-in" || (q.form === "through" ? throughPins(q) : saysSides(it, q))) for (const t of q.pins) said.add(t);
      for (const t of it.terminals) {
        const n = at(pinNode(it.id, t));
        if (!said.has(t) && !open(n) && !onRail(n) && !data.has(n)) notSaid.set(n, it.id);
      }
    }
    return notSaid;
  };
  /** As it's meant, what may yet be live, or come back: a contact's side with nothing on it yet, and a terminal that nothing's said of. */
  const mayYet = new Map<string, Logic>();
  if (asMeant) {
    const mightBe = (n: string) => mayYet.set(n, { op: "is", kind: "input", ref: `?${n}`, on: true, by: [] });
    for (const { l } of switched) if (openSide(l)) mightBe(at(open(l.a) ? l.a : l.b));
    for (const n of [...unsaid().keys(), ...stops.keys()]) mightBe(n);
  }

  // --- Switches between them -----------------------------------------------------------------------------------
  const next = new Map<string, Edge[]>();
  for (const x of switched) {
    if (x.is.op === "always" || x.is.op === "never") continue;
    const e: Edge = { a: at(x.l.a), b: at(x.l.b), is: withEnds(x.l, x.is), l: x.l };
    if (e.a === e.b) continue;
    for (const n of [e.a, e.b]) next.get(n)?.push(e) ?? next.set(n, [e]);
  }
  /** Where a relay's coil is fed, its other end straight to the return: live there is that relay in. */
  const coilAt = new Map<string, string>();
  for (const l of c.loads) if (l.kind === "coil" && !l.lines && !railOf.has(at(l.a)) && !isPhase.has(at(l.a)) && isRet.has(at(l.b)) && !coilAt.has(at(l.a))) coilAt.set(at(l.a), l.el);
  /** What's between a point and any of some others, looking no further than a rail, a supply or its return; `coils`, nor than where a relay's fed; `lands`, by the switches on it that do alone, whatever it's on. */
  const reach = (foot: string, to: Map<string, Logic>, coils = false, lands?: (e: Edge) => boolean): { is: Logic; back: boolean } => {
    // On a rail that's another supply's, all it could be is fed through a contact: a relay on that rail, and one with nothing on its other side yet, hang off it.
    const hung = railOf.has(foot) && !to.has(foot);
    const relay = (n: string): Term | undefined => (coils && !hung && coilAt.has(n) ? { op: "is", kind: "relay", ref: coilAt.get(n)!, on: true, by: [coilAt.get(n)!] } : undefined);
    const own = to.get(foot) ?? relay(foot);
    if (own) return { is: own, back: false };
    // On another supply, or on a return: nothing comes to it through a contact but a short.
    if (!lands && (isPhase.has(foot) || isRet.has(foot))) return { is: NEVER, back: false };
    const seen = new Set([foot]);
    const got = new Set<Edge>();
    const ends: Edge[] = [];
    for (const q = [foot]; q.length; ) {
      const n = q.pop()!;
      for (const e of next.get(n) ?? []) {
        if (got.has(e) || (lands && n === foot && !lands(e))) continue;
        const m = other(e, n);
        const live = (hung && mayYet.has(m) ? undefined : to.get(m)) ?? relay(m);
        if (!live && (isPhase.has(m) || isRet.has(m) || railOf.has(m)) && m !== foot) continue;
        got.add(e);
        if (live) ends.push({ a: "\u0000top", b: n, is: all([live, from(e, m)]) });
        else if (!seen.has(m)) {
          seen.add(m);
          q.push(m);
        }
      }
    }
    const inner = [...got].filter((e) => seen.has(e.a) && seen.has(e.b));
    return between([...inner, ...ends], "\u0000top", foot, positions);
  };
  const railTerm = (d: { id: string }): Term => ({ op: "is", kind: "rail", ref: d.id, on: true, by: [] });
  /** Where a supply's live, its rails made from others among them, and what it comes back to. */
  const endsOf = new Map<Source, { live: Map<string, Logic>; ret: Map<string, Logic> }>();
  const ends = (s: Source) => {
    const had = endsOf.get(s);
    if (had) return had;
    const live = new Map<string, Logic>([...s.phases].map((n) => [n, s.is]));
    const ret = new Map<string, Logic>([...s.ret].map((n) => [n, ALWAYS]));
    const back: [string, { id: string }][] = [];
    for (const [n, d] of railOf) if (supplyOfRail(d) === s) comesBack(d) ? back.push([n, d]) : live.set(n, railTerm(d));
    // A switched neutral is its supply's return through what switches it, one from another after it.
    for (const [n] of back.sort(([, x], [, y]) => (downOf(project, x.id, y.id) ? 1 : downOf(project, y.id, x.id) ? -1 : 0))) {
      const way = reach(n, ret).is;
      if (way.op !== "never") ret.set(n, way);
    }
    for (const [n, x] of mayYet) if (!live.has(n) && !ret.has(n)) live.set(n, x), ret.set(n, x);
    const made = { live, ret };
    endsOf.set(s, made);
    return made;
  };
  /** What makes a load on: one end live and the other back to the same supply. */
  const across = (a: string, b: string, coils = false): { is: Logic; back: boolean } => {
    const found: { is: Logic; back: boolean }[] = [];
    // Those it's straight back to, where it's straight back to any.
    const its = sources.filter((s) => s.ret.has(a) || s.ret.has(b));
    for (const s of its.length ? its : sources) {
      const { live, ret } = ends(s);
      for (const [x, y] of [[a, b], [b, a]] as const) {
        const up = reach(x, live, coils);
        if (up.is.op === "never") continue;
        const down = reach(y, ret);
        if (down.is.op === "never") continue;
        found.push({ is: all([up.is, turned(down.is)]), back: up.back || down.back });
        break;
      }
      if (!s.ret.size || found.length) continue;
    }
    if (!found.length)
      for (const s of sources) {
        const ph = [...s.phases];
        for (const p of ph)
          for (const q of ph) {
            if (p === q || found.length) continue;
            const [up, down] = [reach(a, new Map([[p, s.is]])), reach(b, new Map([[q, ALWAYS]]))];
            if (up.is.op !== "never" && down.is.op !== "never") found.push({ is: all([up.is, turned(down.is)]), back: up.back || down.back });
          }
      }
    return found.length ? { is: any(found.map((x) => x.is), positions), back: found.some((x) => x.back) } : { is: NEVER, back: false };
  };

  const plants = new Map(project.plant.map((p) => [p.id, p]));
  // --- Each thing's own ------------------------------------------------------------------------------------------
  const raw = new Map<string, { is: Logic; back: boolean }>();
  /** A volt-free input: its two ends joined, looked for from whichever isn't on a rail (its common often is). */
  const dry = (a: string, b: string) => { const [foot, to] = onRail(b) ? [a, b] : [b, a]; return reach(foot, new Map([[to, ALWAYS]])); };
  /** Whether a load has one side wired and the other not yet. A module's spare input has its common wired, which it shares, and isn't for that. */
  const analogue = (el: string): boolean => { const q = c.points.get(el); return !!q && isAnalogueForm(q.form as PointForm); };
  const isInput = (el: string): boolean => !!plants.get(c.points.get(el)?.plant ?? "")?.module;
  const halved = (x: { el: string; a: string; b: string }): boolean => open(x.a) !== open(x.b) && !(open(x.a) && isInput(x.el));
  /** How a volt-free one's side gets to any rail, or to where its contacts go no further: all there is of a loop that doesn't close. */
  const asFar = (n: string): Logic => {
    if (onRail(n)) return ALWAYS;
    const to = new Map<string, Logic>();
    const seen = new Set([n]);
    for (const m of seen) {
      const on = new Set((next.get(m) ?? []).map((e) => other(e, m)));
      if (m !== n && (onRail(m) || on.size < 2)) { to.set(m, mayYet.get(m) ?? ALWAYS); continue; }
      for (const q of on) seen.add(q);
    }
    for (const [m, x] of mayYet) if (m !== n && seen.has(m)) to.set(m, x);
    return to.size ? reach(n, to).is : NEVER;
  };
  /** What would bring on one that can't come on as it's wired (v0.9 E927), by the side that gets somewhere, the other taken as put right. */
  const half = (x: { el: string; a: string; b: string; kind: string }): { is: Logic; back: boolean } | undefined => {
    const [a, b] = [at(x.a), at(x.b)];
    if (open(x.a) && isInput(x.el)) return undefined;
    const to = (n: string, side: "live" | "ret") => any(sources.map((s) => reach(n, ends(s)[side]).is), positions);
    const ways = x.kind === "dry" ? [asFar(a), asFar(b)] : [to(a, "live"), to(b, "live"), to(b, "ret"), to(a, "ret")];
    // A side that's always there says nothing of what's to come on the other: it could be on by anything yet.
    const is = ways.find((w) => w.op !== "never" && w.op !== "always");
    return is && { is, back: false };
  };
  /** Two ends joined, as a volt-free input's are. */
  const joins = (x: { el: string; a: string; b: string }): { is: Logic; back: boolean } => {
    const v = dry(at(x.a), at(x.b));
    return asMeant && v.is.op === "never" ? half({ ...x, kind: "dry" }) ?? v : v;
  };
  const rawOf = (id: string): { is: Logic; back: boolean } => {
    const had = raw.get(id);
    if (had) return had;
    const l = loads.get(id);
    let v = !l ? { is: NEVER, back: false } : l.kind === "dry" ? joins(l) : across(at(l.a), at(l.b), l.kind !== "coil" && l.kind !== "timer");
    if (asMeant && l && l.kind !== "dry" && v.is.op === "never") v = half(l) ?? v;
    raw.set(id, v);
    return v;
  };
  const coil = (ref: string) => { const k = loads.get(ref)?.kind; return k === "coil" || k === "timer"; };
  /** A relay that stands for one thing is said as that thing. */
  const plain = (x: Logic, busy: Set<string>): Logic => {
    if (x.op === "and" || x.op === "or") {
      const of = x.of.map((q) => plain(q, busy));
      const y = x.op === "and" ? all(of) : any(of, positions);
      return y.op === "or" && x.op === "or" && x.back !== undefined && y.of.length === x.of.length ? { ...y, back: x.back } : y;
    }
    if (!isTerm(x) || x.kind !== "relay" || busy.has(x.ref) || !coil(x.ref)) return x;
    const w = plain(rawOf(x.ref).is, new Set([...busy, x.ref]));
    if (!isTerm(w) || w.ref === x.ref) return x;
    const via = [...(x.via ?? []), x.ref, ...(w.via ?? [])];
    const mine = { by: x.by, via, viaOn: x.on, ...(x.ends ? { ends: x.ends } : {}) };
    if (x.on) return { ...w, ...mine };
    if (w.at) {
      const at2 = Array.from({ length: positions(w.ref) }, (_, v) => v).filter((v) => !w.at!.includes(v));
      return { ...w, at: at2, ...mine };
    }
    return { ...w, on: !w.on, ...mine };
  };

  const outOf = (id: string): Out | undefined => {
    const l = loads.get(id);
    if (!l) return undefined;
    if (l.kind === "coil") return { ref: id, kind: "relay" };
    if (l.kind === "timer") return { ref: id, kind: "timer" };
    if (l.kind === "lamp") {
      const test = l.test ? across(at(l.test), at(l.b)).is : NEVER;
      return { ref: id, kind: "lamp", ...(test.op !== "never" && test.op !== "always" ? { test: plain(test, new Set()) } : {}) };
    }
    if (l.kind === "transformer" || l.kind === "socket") return { ref: id, kind: "supply" };
    const pt = c.points.get(id);
    if (!pt || pt.form === "analogue-in" || pt.form === "supply-io") return undefined;
    return { ref: id, kind: plants.get(pt.plant)?.module ? "bms" : pt.form === "supply-in" ? "supply" : "plant" };
  };
  const lines: Line[] = [];
  const singles: { out: Out; is: Term }[] = [];
  const never: Out[] = [];
  const add = (out: Out, r: { is: Logic; back: boolean }) => {
    const is = tidy(shared(tidy(plain(r.is, new Set(out.kind === "relay" ? [out.ref] : [])), positions)), positions);
    if (is.op === "always") return;
    if (is.op === "never") return void (out.kind === "supply" || (loads.has(out.ref) && spare(loads.get(out.ref)!)) ? null : never.push(out));
    // A relay with no way in but its own contact keeps itself in, and nothing starts it.
    if (isTerm(is) && is.kind === "relay" && is.ref === out.ref) return void never.push(out);
    if (isTerm(is) && out.kind !== "rail" && out.kind !== "timer") return void singles.push({ out, is });
    lines.push({ id: out.ref, out, when: is, key: keyOf(is, positions), works: [], ...(asks(is).some((t) => t.kind === "relay" && t.ref === out.ref) ? { holds: true as const } : {}), ...(r.back && backOf(is) ? { back: true as const } : {}) });
  };
  const railOwn = new Map<string, { is: Logic; back: boolean }>();
  for (const [n, d] of railOf) {
    const s = supplyOfRail(d);
    if (!s) continue;
    const ret = comesBack(d);
    const from = new Map<string, Logic>(ret ? [...s.ret].map((x) => [x, ALWAYS]) : [...s.phases].map((x) => [x, s.is]));
    for (const [m, q] of railOf) if (m !== n && supplyOfRail(q) === s && comesBack(q) === ret && !downOf(project, q.id, d.id)) from.set(m, railTerm(q));
    railOwn.set(d.id, reach(n, from));
  }
  // --- What works what (v0.9 E927) ---------------------------------------------------------------------------------
  /** What an analogue signal could get through, every contact made: two wires apart there have no way between them. */
  let through: UnionFind | undefined;
  const apart = (a: string, b: string): boolean => {
    if (!through) {
      through = new UnionFind();
      for (const edges of next.values()) for (const e of edges) if (!onRail(e.a) && !onRail(e.b)) through.union(e.a, e.b);
    }
    return !onRail(a) && !onRail(b) && through.find(a) !== through.find(b);
  };
  const net = (k: string) => { const n = c.nodes.get(k); return n === undefined ? undefined : at(n); };
  /** Each piece of wire's contacts and loads, each relay's contacts, and what follows what: looked up by the wiring round one thing. */
  interface Around { contacts: Map<string, typeof switched>; loads: Map<string, typeof c.loads>; of: Map<string, typeof switched>; follows: Map<string, string[]> }
  let round: Around | undefined;
  const around = (): Around => {
    if (round) return round;
    round = { contacts: new Map(), loads: new Map(), of: new Map(), follows: new Map(c.followers.map((f) => [f.id, f.when.map((w) => w.ref)])) };
    const put = <T,>(m: Map<string, T[]>, k: string, x: T) => void (m.get(k)?.push(x) ?? m.set(k, [x]));
    for (const x of switched) {
      for (const n of new Set([at(x.l.a), at(x.l.b)])) put(round.contacts, n, x);
      put(round.of, x.l.src, x);
    }
    for (const l of c.loads) for (const n of new Set([at(l.a), at(l.b)])) put(round.loads, n, l);
    return round;
  };
  const lefts = new Map<string, Left | undefined>();
  /** `sure`: of one that can't come on, what there'd be to say of its wiring but that; what nothing feeds yet, or whose return isn't wired, among it. */
  const left = (ref: string, from?: readonly string[], sure = false): Left | undefined => {
    const key = `${ref}${from ? ">" : sure ? "!" : ""}`;
    if (lefts.has(key)) return lefts.get(key);
    // Two that are each on the way to the other.
    lefts.set(key, undefined);
    const { contacts, loads: loadsAt, of, follows } = around();
    /** Things whose own line's still to look along, and wire to look along: `on`, what it works as well as what works it. */
    const things: string[] = [];
    const wire: { n: string; on: boolean }[] = [];
    const seen = new Set<string>();
    const look = (r: string) => { if (!seen.has(r)) seen.add(r), things.push(r); };
    const along = (n: string, on: boolean) => { const k = `${on ? ">" : "<"}${n}`; if (!seen.has(k)) seen.add(k), wire.push({ n, on }); };
    const TOLD: Left = { why: "told" };
    /** What's found that isn't told of itself: kept till there's nothing left to look along, in case something is. */
    let untold: Left | undefined;
    /** A part's sides with nothing on them: said of themselves, but where one's wire comes to a part and goes no further. */
    const bareAt = (...sides: string[]): Left | undefined => {
      const to = sides.filter(open).map((n) => stops.get(at(n)));
      return to.some((x) => !x) ? TOLD : void (untold ??= { why: "stops", at: to[0]! });
    };
    /** A contact's: a changeover's isn't said of itself, nor an isolator's pole, which may be spare. */
    const bareEnd = (l: Link): Left | undefined => {
      const e = els.get(l.el);
      const spare = (e?.symbol === "contact" && contactKind(e) === "co") || (e?.symbol === "isolator" && !isolatorAux(e).some((x) => [x.a, x.b].some((t) => { const n = c.nodes.get(`${e.id}:${t}`); return n !== undefined && (n === l.a || n === l.b); })));
      return spare ? void (untold ??= { why: "stops", at: l.el }) : bareAt(l.a, l.b);
    };
    if (from) for (const n of from) along(at(n), true);
    else look(ref);
    /** Where it gives a voltage of its own, that wire's its line, as a rail's isn't. */
    const given = new Set(c.supplies.filter((s) => s.el === ref).flatMap((s) => s.phases.map(at)));
    /** A contact on no relay yet: whose it is isn't said (one worked by hand, or by a quantity, is). */
    const ofNoRelay = (id: string): boolean => { const e = els.get(id); return e?.symbol === "contact" && !contactOperator(e); };
    const find = (): Left | undefined => {
      for (;;) {
        const r = things.pop();
        if (r !== undefined) {
          const l = loads.get(r);
          // A rail that's asked about itself: what's on it, as what's to switch it may be.
          if (r === ref && railAt.has(r)) { along(railAt.get(r)!, false); continue; }
          const rail = l ? undefined : railOwn.get(r);
          // A rail that nothing gets to yet, but a supply's own, which is taken as fed; and what works one that's fed.
          if (rail) {
            if (rail.is.op === "never" && (sure || !unfed.some((b) => b.n === railAt.get(r)))) return TOLD;
            for (const t of asks(rail.is)) { if (ofNoRelay(t.ref)) return TOLD; look(t.ref); }
          }
          else if (sure && railAt.has(r)) return TOLD;
          for (const w of follows.get(r) ?? []) look(w);
          if (!l) continue;
          // A relay that can never come on is said so, or what it has left to wire is; a plant's input that something follows is only said of by what's left.
          if (rawOf(r).is.op === "never" && r !== ref) {
            if (open(l.a) || open(l.b)) {
              if (bareAt(l.a, l.b)) return TOLD;
            } else if (!sure) {
              const its = left(r, undefined, true);
              if (its?.why === "told" || (!its && coil(r))) return TOLD;
              untold = its?.why === "unsaid" ? its : (untold ?? its ?? { why: "stops", at: r });
            }
          }
          along(at(l.a), false), along(at(l.b), false);
          continue;
        }
        const x = wire.pop();
        if (!x) return untold;
        // A rail's as far as it goes: what works that is looked along, and what else hangs off it is no matter of this one's.
        if (railOf.has(x.n)) look(railOf.get(x.n)!.id);
        if (sure && (unfed.some((b) => b.n === x.n) || sources.some((s) => s.phases.has(x.n) && ![...s.ret].some((r) => !open(r))))) return TOLD;
        if (onRail(x.n) && !(from && given.has(x.n)) && x.n !== railAt.get(ref)) continue;
        if (cutOff.has(x.n)) return TOLD;
        const whose = unsaid().get(x.n);
        if (whose) untold = { why: "unsaid", at: whose };
        if (stops.has(x.n)) untold ??= { why: "stops", at: stops.get(x.n)! };
        for (const { l, is } of contacts.get(x.n) ?? []) {
          if (openSide(l) && bareEnd(l)) return TOLD;
          if (l.src === l.el && ofNoRelay(l.el)) return TOLD;
          if (isTerm(is) && l.src !== ref) look(is.ref);
          along(at(l.a), x.on), along(at(l.b), x.on);
        }
        if (!x.on) continue;
        for (const l of loadsAt.get(x.n) ?? []) {
          // What it works goes on through its contacts, and through what follows it: a lamp is the end of it, and so's a module's input.
          if (isInput(l.el)) continue;
          const works = [l.el, ...[...follows].flatMap(([f, w]) => (w.includes(l.el) ? [f] : []))].filter((k) => coil(k) || of.has(k));
          if (works.length && (open(l.a) || open(l.b)) && bareAt(l.a, l.b)) return TOLD;
          for (const k of works) {
            const its = of.get(k) ?? [];
            // A relay with no contact drawn yet, or one that isn't wired: both are said.
            if (!its.length) return TOLD;
            for (const { l: q } of its) {
              if (open(q.a) && open(q.b) && !spareWay(q) && els.has(q.el) && bareAt(q.a, q.b)) return TOLD;
              if (openSide(q) && bareEnd(q)) return TOLD;
              along(at(q.a), true), along(at(q.b), true);
            }
          }
        }
      }
    };
    const found = find();
    lefts.set(key, found);
    return found;
  };
  /** Which side of one that can't come on gets to nothing it needs: live, or back to the same supply; or for a volt-free one, what switches it. */
  const nowhere = (ref: string): "a" | "b" | undefined => {
    const l = loads.get(ref);
    if (!l) return undefined;
    const [a, b] = [at(l.a), at(l.b)];
    if ((l.kind === "dry" ? dry(a, b) : across(a, b)).is.op !== "never") return undefined;
    if (l.kind === "dry") return asFar(a).op === "never" ? "a" : "b";
    return [a, b].some((n) => sources.some((s) => reach(n, ends(s).live).is.op !== "never")) ? "b" : "a";
  };
  /** Every piece of wire that's got to from one with every contact made but one, and the contact it's got to by. */
  const got = (n: string, without?: Link): Map<string, (typeof switched)[number] | undefined> => {
    const { contacts } = around();
    const seen = new Map<string, (typeof switched)[number] | undefined>([[n, undefined]]);
    for (const [m] of seen) for (const x of contacts.get(m) ?? []) if (x.l !== without) for (const k of [at(x.l.a), at(x.l.b)]) if (!seen.has(k)) seen.set(k, x);
    return seen;
  };
  const wants: WorkedLogic["wants"] = (ref) => {
    const l = loads.get(ref);
    if (!l) return [];
    /** From its two sides to a supply's line and back to the same one, or to another of its lines: which pieces of wire, if they're got to. */
    const across = (without?: Link): { a: ReturnType<typeof got>; b: ReturnType<typeof got>; to: [string, string] } | { no: "feed" | "return"; at: string } => {
      const [a, b] = [got(at(l.a), without), got(at(l.b), without)];
      for (const s of sources)
        for (const p of s.phases)
          for (const r of [...s.ret, ...s.phases]) {
            if (p === r) continue;
            if (a.has(p) && b.has(r)) return { a, b, to: [p, r] };
            if (b.has(p) && a.has(r)) return { a, b, to: [r, p] };
          }
      const fed = [a, b].map((side) => sources.some((s) => [...s.phases].some((p) => side.has(p))));
      return fed[0] || fed[1] ? { no: "return", at: at(fed[0] ? l.b : l.a) } : { no: "feed", at: at(onRail(at(l.a)) ? l.b : l.a) };
    };
    const way = across();
    if ("no" in way) return way;
    const on = new Set<(typeof switched)[number]>();
    for (const [side, to, n] of [[way.a, way.to[0], at(l.a)], [way.b, way.to[1], at(l.b)]] as const)
      for (let m = to; m !== n; ) {
        const x = side.get(m)!;
        on.add(x);
        m = at(x.l.b) === m ? at(x.l.a) : at(x.l.b);
      }
    return [...on].flatMap((x) => (isTerm(x.is) && "no" in across(x.l) ? [x.is] : []));
  };
  const worked: WorkedLogic = {
    own: (ref) => {
      const is = (loads.has(ref) ? rawOf(ref) : railOwn.get(ref))?.is;
      return asMeant && is?.op === "never" && (coil(ref) || left(ref)) ? undefined : is;
    },
    joins: (ref, a, b) => joins({ el: ref, a, b }).is,
    between: (p, q) => { const [a, b] = [at(p), at(q)]; return a === b ? ALWAYS : apart(a, b) ? NEVER : reach(a, new Map([[b, ALWAYS]])).is; },
    loose: open,
    cut: (pin) => cutOff.has(at(pin)),
    spareParts: () =>
      c.loads.some((l) => coil(l.el) && (open(l.a) || open(l.b) || !around().of.has(l.el))) ||
      switched.some(({ l }) => { const e = els.get(l.el); return e?.symbol === "contact" && ((l.src === l.el && !contactOperator(e)) || ((open(l.a) || open(l.b)) && !spareWay(l))); }),
    unfinished: () => unfed.length > 0 || c.loads.some(halved) || switched.some((x) => openSide(x.l)) || unsaid().size > 0 || stops.size > 0 || [...cutOff].some((n) => !onRail(n)) || [...railOwn.values()].some((x) => x.is.op === "never") || c.loads.some((l) => !spare(l) && !analogue(l.el) && rawOf(l.el).is.op === "never"),
    left,
    nowhere,
    settled: (ref) => { const q = loads.get(ref); return !!q && !open(q.a) && !open(q.b) && !left(ref, undefined, true); },
    wants,
  };
  if (only) return { ...worked, lines: [], through: [], never: [], net, rails: new Map(), coils: coilAt };
  for (const [ref, way] of railOwn) add({ ref, kind: "rail" }, way);
  // A rail joined to another by wire alone is that rail, whatever was to switch it: it keeps its line, saying so.
  /** The pieces of wire each rail's bars are on, no fuse between. */
  const bars = new Map<string, Set<string>>();
  for (const e of els.values()) if ((e.symbol === "rail" || e.symbol === "busbar") && typeof e.params.dist === "string") for (const k of nodesOf.get(e.id) ?? []) bars.get(e.params.dist)?.add(bare.find(k)) ?? bars.set(e.params.dist, new Set([bare.find(k)]));
  const barOf = (dist: string): ReadonlySet<string> => bars.get(dist) ?? new Set();
  for (const d of project.distributions) {
    const n = railAt.get(d.id);
    if (!d.from || !n || d.id === "earth" || railOf.get(n) === d) continue;
    const up = project.distributions.find((x) => x.id === d.from);
    const as = (up && railAt.get(up.id) === n ? up : undefined) ?? project.distributions.find((x) => x.id !== d.id && !downOf(project, x.id, d.id) && railAt.get(x.id) === n);
    if (!as) continue;
    const [mine, its] = [barOf(d.id), barOf(as.id)];
    const wired = [...mine].some((k) => its.has(k));
    const by = guards.filter((l) => { const [a, b] = [bare.find(l.a), bare.find(l.b)]; return (mine.has(a) && its.has(b)) || (mine.has(b) && its.has(a)); }).map((l) => l.el);
    lines.push({ id: d.id, out: { ref: d.id, kind: "rail" }, when: railTerm(as), key: keyOf(railTerm(as), positions), works: [], ...(wired ? { straight: true as const } : { fused: [...new Set(by)] }) });
  }
  // Another supply that comes to one through a contact (v0.9 E875): said apart, as nothing on this one would work by it. Of several with fuses alone between, the one it lands on.
  for (const d of project.distributions) {
    const n = railAt.get(d.id);
    const l = d.from && n ? lines.find((x) => x.id === d.id) : undefined;
    if (!l || !n) continue;
    const ret = comesBack(d);
    const others = new Map(project.distributions.flatMap((x): [string, Logic][] => { const m = railAt.get(x.id); return x.supply !== d.supply && x.id !== "earth" && m && m !== n && comesBack(x) === ret ? [[m, railTerm(x)]] : []; }));
    const same = project.distributions.filter((x) => railAt.get(x.id) === n);
    const lands = (e: Edge): boolean => [e.l!.a, e.l!.b].some((k) => at(k) === n && (same.find((x) => barOf(x.id).has(bare.find(k))) ?? railOf.get(n)) === d);
    const is = reach(n, others, false, lands).is;
    if (is.op === "never") continue;
    l.other = plain(is, new Set());
    // Two returns joined is bonding, and says nothing.
    if (ret) l.over = true;
  }
  for (const l of c.loads) {
    const out = outOf(l.el);
    if (out) add(out, rawOf(l.el));
  }
  // Ways that can never be, with each relay in or out as its own line has it, are none (`steady`).
  const wired = { lines: new Map(lines.filter((l) => l.out.kind === "relay").map((l) => [termKey({ kind: "relay", ref: l.id }), l.when])), positions };
  for (const l of lines) {
    if (l.straight || l.fused || !asks(l.when).some((t) => t.kind === "relay")) continue;
    const when = tidy(steady(l.when, wired, { all, any: (x) => any(x, positions) }), positions);
    if (when.op === "never" || when.op === "always" || JSON.stringify(when) === JSON.stringify(l.when)) continue;
    l.when = when;
    l.key = keyOf(when, positions);
    if (!backOf(when)) delete l.back;
  }
  for (const l of lines) if (l.other && !mayBe([l.when, l.other], wired)) l.over = true;
  // It keeps itself in where it's asked to be in, never where it's asked to be out.
  for (const l of lines) if (l.holds && !asks(l.when).some((t) => t.kind === "relay" && t.ref === l.out.ref && t.on)) delete l.holds;
  // A lamp or anything else that does as a relay does goes with it; what a relay works by itself is its.
  const byKey = new Map(lines.filter((l) => l.out.kind === "relay").map((l) => [l.key, l]));
  const kept: Line[] = [];
  for (const l of lines) {
    const with_ = l.out.kind === "lamp" || l.out.kind === "bms" ? byKey.get(l.key) : undefined;
    if (with_) with_.works.push({ out: l.out, on: true });
    else kept.push(l);
  }
  const lineOf = new Map(kept.map((l) => [l.id, l]));
  const causes = new Map<string, Through>();
  for (const x of singles) {
    const mine = x.is.kind === "relay" || x.is.kind === "timer" || x.is.kind === "rail" ? lineOf.get(x.is.ref) : undefined;
    if (mine) {
      mine.works.push({ out: x.out, on: x.is.on });
      continue;
    }
    const k = `${x.is.kind}:${x.is.ref}:${x.is.at?.join("/") ?? ""}`;
    const t = causes.get(k) ?? { cause: { ...x.is, on: true, by: [], via: undefined as never }, effects: [] };
    delete t.cause.via;
    delete t.cause.viaOn;
    delete t.cause.ends;
    t.effects.push({ out: x.out, on: x.is.on, by: x.is.by, ...(x.is.via ? { via: x.is.via } : {}), ...(x.is.viaOn === undefined ? {} : { viaOn: x.is.viaOn }), ...(x.is.ends ? { ends: x.is.ends } : {}) });
    causes.set(k, t);
  }
  const rails = new Map<string, string[]>();
  for (const e of els.values()) if ((e.symbol === "rail" || e.symbol === "busbar") && typeof e.params.dist === "string") rails.set(e.params.dist, [...(rails.get(e.params.dist) ?? []), ...(nodesOf.get(e.id) ?? [])]);
  return { ...worked, lines: kept, through: [...causes.values()], never, net, rails, coils: coilAt };
}

/** Whether a conductor is made from another, however many steps on. */
function downOf(project: Project, id: string, of: string): boolean {
  const seen = new Set<string>();
  for (let d = project.distributions.find((x) => x.id === id); d?.from && !seen.has(d.id); d = project.distributions.find((x) => x.id === d!.from)) {
    if (d.from === of) return true;
    seen.add(d.id);
  }
  return false;
}

/** Whether anything's as a term says in Simulate now: a contact as it is, a rail by whether it's live there. */
export function soNow(logic: DrawnLogic, c: Circuit, s: SimState): (t: Term) => boolean {
  // A switched neutral is on where it's through to its supply's own.
  const live = new Set([...s.live, ...s.returns]);
  const railLive = (ref: string): boolean => (logic.rails.get(ref) ?? []).some((n) => live.has(n));
  return (t) => (t.kind === "rail" ? railLive(t.ref) === t.on : isNow(c, s, t));
}
/** Whether what a line works is on in Simulate now: as the sheet shows it, not as the line has it. */
export function outNow(logic: DrawnLogic, s: SimState, o: Out): boolean {
  switch (o.kind) {
    case "rail":
      return (logic.rails.get(o.ref) ?? []).some((n) => s.live.includes(n) || s.returns.includes(n));
    case "lamp":
      return !!s.lamps[o.ref] || !!s.energised[o.ref];
    default:
      return !!s.energised[o.ref] || !!s.flags[o.ref];
  }
}

/** What's keeping a line off, by the places of its pieces: of the ways it could come on, the one that wants the least. */
export function keepsOff(x: Logic, is: (t: Term) => boolean, path = "0"): string[] {
  if (holds(x, is)) return [];
  if (x.op === "and") return x.of.flatMap((q, i) => keepsOff(q, is, `${path}.${i}`));
  if (x.op === "or") return x.of.map((q, i) => keepsOff(q, is, `${path}.${i}`)).sort((a, b) => a.length - b.length)[0] ?? [];
  return x.op === "is" ? [path] : [];
}

/** What one thing works by itself, each as a line of its own: a fault to its lamp, a relay for it, a channel. */
export const throughLines = (t: Through): Line[] =>
  t.effects.map((e) => ({ id: e.out.ref, out: e.out, when: { ...t.cause, by: e.by, ...(t.cause.at ? {} : { on: e.on }), ...(e.via ? { via: e.via } : {}), ...(e.viaOn === undefined ? {} : { viaOn: e.viaOn }), ...(e.ends ? { ends: e.ends } : {}) }, key: "", works: [] }));

/** What's wired and can never come on, each a line of its own with nothing in it. */
export const deadLines = (logic: DrawnLogic): Line[] => logic.never.map((out) => ({ id: out.ref, out, when: NEVER, key: "never", works: [] }));

/** A thing picked for a condition, as it's asked about: a selector out of 0, anything else on. */
export function termFor(project: Project, ref: string): Term | undefined {
  const c = circuitOf(project);
  if (project.distributions.some((d) => d.id === ref)) return { op: "is", kind: "rail", ref, on: true, by: [] };
  const it = c.inputs.find((i) => i.el === ref);
  if (it?.positions) return { op: "is", kind: "switch", ref, on: true, at: [it.positions.length > 1 ? 1 : 0], by: [] };
  if (ref.startsWith("plant:")) return { op: "is", kind: "point", ref, on: true, by: [] };
  if (it) return { op: "is", kind: "input", ref, on: true, by: [] };
  if (c.timers.has(ref)) return { op: "is", kind: "timer", ref, on: true, by: [] };
  return c.loads.some((l) => l.el === ref && l.kind === "coil") ? { op: "is", kind: "relay", ref, on: true, by: [] } : undefined;
}
