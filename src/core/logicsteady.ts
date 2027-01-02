/**
 * What the wiring can be, with nothing moving: every relay, rail and point worked by it as its own line has it, all at once,
 * as they are on the panel (v0.9 E862, E864, E865). A way in that wants a relay out while the rest of it has that relay in is
 * wired and is no way (31 Dec 2026, 19:39: an interlock was wired as the back-feed's note said to, and the back-feed was still
 * told); whether one thing can ever be on with another, and where two lines differ, are looked for among the same states.
 */
import type { Logic, Term } from "./logic";

type Positions = (ref: string) => number;
export const termKey = (t: { kind: string; ref: string }): string => `${t.kind}:${t.ref}`;
/** The contact itself, where it's said as what its relay stands for: that relay in or out. */
const real = (t: Term): Term => (t.via?.length && t.viaOn !== undefined ? { op: "is", kind: "relay", ref: t.via[0]!, on: t.viaOn, by: [] } : t);
const terms = (x: Logic): Term[] => (x.op === "is" ? [real(x)] : x.op === "and" || x.op === "or" ? x.of.flatMap(terms) : []);
/** What's looked at for one answer: past this it's given up. A drawing's own take tens. */
const STEPS = 4000;
/** More goes into it than can be worked through as it's drawn. */
export class TooLong extends Error {}

/** What's known of the drawing, for a search of its states. */
export interface Wired {
  /** What each thing that's worked is on by, by its `termKey`; one that isn't here can be either way. */
  lines: ReadonlyMap<string, Logic>;
  positions: Positions;
  /** How each is with nothing wrong and nothing pressed: 1 or 0, a switch's position. Each is tried so first. */
  usual?: (t: Term) => number;
  /**
   * The one that's being asked about, by its `termKey`: what the rest has of it is as it was a moment ago, either way, never as
   * its own line has it now. Two pumps, one with the other's contact in its wiring and the other with none: the second still
   * comes in over the first, though the first drops out for it.
   */
  before?: string;
}
const lineOf = (by: Wired, k: string): Logic | undefined => (k === by.before ? undefined : by.lines.get(k));
/** How each thing is in one state: 1 or 0, a switch's position. */
export type State = ReadonlyMap<string, number>;

const fits = (t: Term, v: number): boolean => (t.at ? t.at.includes(v) : (v === 1) === t.on);
/** So, not so, or not known yet, with some of what it asks about settled. */
export function soIn(x: Logic, is: State): boolean | undefined {
  switch (x.op) {
    case "always":
      return true;
    case "never":
      return false;
    case "is": {
      const t = real(x);
      const v = is.get(termKey(t));
      return v === undefined ? undefined : fits(t, v);
    }
    case "and":
    case "or": {
      const stop = x.op === "or";
      let open = false;
      for (const q of x.of) {
        const v = soIn(q, is);
        if (v === stop) return stop;
        if (v === undefined) open = true;
      }
      return open ? undefined : !stop;
    }
  }
}

/** A logic with each thing it asks about by its number, for one search: that reads it thousands of times, and a name's slow to look up. */
type Numbered = { so: boolean } | { n: number; t: Term } | { any: boolean; of: Numbered[] };

/** A state with all of `want` so, where there is one. */
export function stateWith(want: readonly Logic[], by: Wired): State | undefined {
  const keys = new Map<string, number>();
  const asked: Term[] = [];
  const lines: (Logic | undefined)[] = [];
  const todo = want.flatMap(terms);
  for (let i = 0; i < todo.length; i++) {
    const t = todo[i]!;
    const k = termKey(t);
    if (keys.has(k)) continue;
    keys.set(k, asked.length);
    asked.push(t);
    const w = lineOf(by, k);
    lines.push(w);
    if (w) todo.push(...terms(w));
  }
  const numbered = (x: Logic): Numbered => {
    if (x.op === "and" || x.op === "or") return { any: x.op === "or", of: x.of.map(numbered) };
    if (x.op !== "is") return { so: x.op === "always" };
    const t = real(x);
    return { n: keys.get(termKey(t))!, t };
  };
  const wants = want.map(numbered);
  const own = lines.map((w) => w && numbered(w));
  /** Each line with what it works, and each that's wanted, which works nothing; and by each thing's number, those that ask about it. */
  const read = [...own.flatMap((w, n) => (w ? [{ n, w }] : [])), ...wants.map((w) => ({ n: -1, w }))];
  const askedBy = asked.map((): typeof read => []);
  for (const r of read) {
    const had = new Set<number>();
    const look = (x: Numbered): void => void ("n" in x ? had.add(x.n) : "of" in x && x.of.forEach(look));
    look(r.w);
    for (const n of had) askedBy[n]!.push(r);
  }
  /** How each is, by its number: -1 where it isn't known yet. */
  const is = new Int16Array(asked.length).fill(-1);
  /** So, not so, or not known yet: 1, 0 or -1. */
  const so = (x: Numbered): number => {
    if ("n" in x) { const v = is[x.n]!; return v < 0 ? -1 : fits(x.t, v) ? 1 : 0; }
    if ("so" in x) return x.so ? 1 : 0;
    const stop = x.any ? 1 : 0;
    let open = false;
    for (const q of x.of) {
      const v = so(q);
      if (v === stop) return stop;
      if (v < 0) open = true;
    }
    return open ? -1 : 1 - stop;
  };
  const set: number[] = [];
  const put = (n: number, v: number) => void ((is[n] = v), set.push(n));
  const back = (to: number) => { while (set.length > to) is[set.pop()!] = -1; };
  /** What's settled followed through, each thing on or off by its own line as soon as that's known: whether it can still be. Only what asks about it's read again. */
  const follow = (from: typeof read): boolean => {
    for (const todo = [...from]; todo.length; ) {
      const { n, w } = todo.pop()!;
      const v = so(w);
      if (v < 0) continue;
      const had = n < 0 ? 1 : is[n]!;
      if (had < 0) put(n, v), todo.push(...askedBy[n]!);
      else if ((had === 1) !== (v === 1)) return false;
    }
    return true;
  };
  const usual = (t: Term) => by.usual?.(t) ?? 0;
  const values = (t: Term): number[] => (t.at ? Array.from({ length: by.positions(t.ref) }, (_, v) => v) : [0, 1]);
  /** What to settle next for it to be so, or not: down through what isn't known, a relay by its own line, to what nothing works, or comes round to itself. */
  const toward = (x: Numbered, yes: boolean, seen: readonly number[]): { n: number; t: Term; v: number } | undefined => {
    if (so(x) >= 0) return undefined;
    if ("n" in x) {
      const { n, t } = x;
      const good = values(t).filter((v) => fits(t, v) === yes);
      const v = good.includes(usual(t)) ? usual(t) : (good[0] ?? 0);
      const w = seen.includes(n) ? undefined : own[n];
      return (w && toward(w, v === 1, [...seen, n])) ?? { n, t, v };
    }
    if ("of" in x) for (const q of x.of) { const n = toward(q, yes, seen); if (n) return n; }
    return undefined;
  };
  let steps = 0;
  const go = (from: typeof read): boolean => {
    if (++steps > STEPS) throw new TooLong();
    const at = set.length;
    if (!follow(from)) return back(at), false;
    let next: { n: number; t: Term; v: number } | undefined;
    for (const w of wants) if ((next = toward(w, true, []))) break;
    // All of it's so: whatever's left, as it usually is, and what comes round to itself either way it can.
    if (!next) {
      const n = is.indexOf(-1);
      if (n < 0) return true;
      next = { n, t: asked[n]!, v: own[n] ? 0 : usual(asked[n]!) };
    }
    const { n, t, v: first } = next;
    for (const v of [first, ...values(t).filter((v) => v !== first)]) {
      const here = set.length;
      put(n, v);
      if (go(askedBy[n]!)) return true;
      back(here);
    }
    return back(at), false;
  };
  return go(read) ? new Map([...keys].map(([k, n]) => [k, is[n]!])) : undefined;
}

/** What a thing's as in a state, as it's asked about. */
function asIn(t: Term, s: State, by: Wired): Term {
  const so = soIn(t, s) === true;
  const v = s.get(termKey(t));
  const at = t.at && (v !== undefined ? [v] : so ? t.at : Array.from({ length: by.positions(t.ref) }, (_, q) => q).filter((q) => !t.at!.includes(q)));
  return { op: "is", kind: t.kind, ref: t.ref, by: [], ...(at ? { on: true, at } : { on: t.on === so }) };
}
const asUsual = (t: Term, by: Wired): boolean => !t.at && by.usual !== undefined && by.usual(t) === (t.on ? 1 : 0);

/** What makes it so in a state, or not: the least that does. `deep`, each thing that's worked said by what works it, but one that comes round to itself. */
export function reasonIn(x: Logic, s: State, by: Wired, deep: boolean): Term[] {
  const go = (q: Logic, seen: readonly string[]): Term[] => {
    if (q.op === "is") {
      const k = termKey(real(q));
      const w = deep && !seen.includes(k) ? lineOf(by, k) : undefined;
      return w ? go(w, [...seen, k]) : [asIn(deep ? real(q) : q, s, by)];
    }
    if (q.op !== "and" && q.op !== "or") return [];
    const so = soIn(q, s);
    const same = q.of.filter((y) => soIn(y, s) === so).map((y) => go(y, seen));
    if (so === (q.op === "and")) return same.flat();
    const odd = (l: Term[]) => l.filter((t) => !asUsual(t, by)).length;
    return same.sort((a, b) => odd(a) - odd(b) || a.length - b.length)[0] ?? [];
  };
  return [...new Map(go(x, []).map((t) => [termKey(t), t])).values()];
}

/**
 * How all of `want` comes about, with the least out of the ordinary: what makes `why` so, each thing in that which can be as it
 * usually is being so. Nothing where it never does.
 */
export function wayWith(want: readonly Logic[], by: Wired, why: (s: State) => Term[]): Term[] | undefined {
  let s = stateWith(want, by);
  if (!s) return undefined;
  let said = why(s);
  const pins: Logic[] = [];
  const tried = new Set<string>();
  for (let t; (t = said.find((q) => !asUsual(q, by) && !tried.has(termKey(q)))); ) {
    tried.add(termKey(t));
    const v = by.usual?.(t) ?? 0;
    const pin: Logic = { op: "is", kind: t.kind, ref: t.ref, by: [], ...(t.at ? { on: true, at: [v] } : { on: v === 1 }) };
    const again = stateWith([...want, ...pins, pin], by);
    if (!again) continue;
    // Fewer things to say, or it's left: one put back can need two others.
    const next = why(again);
    const odd = (l: Term[]) => l.filter((q) => !asUsual(q, by)).length;
    if (odd(next) >= odd(said)) continue;
    pins.push(pin);
    s = again;
    said = next;
  }
  return said;
}

/** Whether all of `want` can be so at once; taken that it can where that's too long to say. */
export function mayBe(want: readonly Logic[], by: Wired): boolean {
  try {
    return !!stateWith(want, by);
  } catch (e) {
    if (e instanceof TooLong) return true;
    throw e;
  }
}
/** A line's logic with the ways that can't be left out; as it was where none can (a relay that breaks its own coil). */
export function steady(x: Logic, by: Wired, join: { all: (l: Logic[]) => Logic; any: (l: Logic[]) => Logic }): Logic {
  const go = (q: Logic, round: readonly Logic[]): Logic => {
    if (q.op === "and") return join.all(q.of.map((y, i) => go(y, [...round, ...q.of.filter((_, j) => j !== i)])));
    if (q.op !== "or") return q;
    const kept = q.of.filter((y) => ![...round, y].some((z) => terms(z).some((t) => t.kind === "relay")) || mayBe([...round, y], by));
    if (!kept.length) return q;
    const of = kept.map((y) => go(y, round));
    const back = q.back === undefined ? -1 : kept.indexOf(q.of[q.back]!);
    const y = join.any(of);
    return y.op === "or" && back >= 0 && y.of.length === of.length ? { ...y, back } : y;
  };
  return go(x, []);
}
