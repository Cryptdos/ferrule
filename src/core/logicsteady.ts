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

/** A state with all of `want` so, where there is one. */
export function stateWith(want: readonly Logic[], by: Wired): State | undefined {
  const asked = new Map<string, Term>();
  const own = new Map<string, Logic>();
  const todo = want.flatMap(terms);
  for (let i = 0; i < todo.length; i++) {
    const t = todo[i]!;
    const k = termKey(t);
    if (asked.has(k)) continue;
    asked.set(k, t);
    const w = lineOf(by, k);
    if (!w) continue;
    own.set(k, w);
    todo.push(...terms(w));
  }
  const is = new Map<string, number>();
  const set: string[] = [];
  const put = (k: string, v: number) => void (is.set(k, v), set.push(k));
  const back = (to: number) => { while (set.length > to) is.delete(set.pop()!); };
  /** What's settled followed through, each thing on or off by its own line as soon as that's known: whether it can still be. */
  const follow = (): boolean => {
    for (let more = true; more; ) {
      more = false;
      for (const [k, w] of own) {
        const v = soIn(w, is);
        if (v === undefined) continue;
        const had = is.get(k);
        if (had === undefined) put(k, v ? 1 : 0), (more = true);
        else if ((had === 1) !== v) return false;
      }
    }
    return want.every((w) => soIn(w, is) !== false);
  };
  const usual = (t: Term) => by.usual?.(t) ?? 0;
  const values = (t: Term): number[] => (t.at ? Array.from({ length: by.positions(t.ref) }, (_, v) => v) : [0, 1]);
  /** What to settle next for it to be so, or not: down through what isn't known, a relay by its own line, to what nothing works, or comes round to itself. */
  const toward = (x: Logic, so: boolean, seen: readonly string[]): { t: Term; v: number } | undefined => {
    if (soIn(x, is) !== undefined) return undefined;
    if (x.op === "is") {
      const t = real(x);
      const k = termKey(t);
      const good = values(t).filter((v) => fits(t, v) === so);
      const v = good.includes(usual(t)) ? usual(t) : (good[0] ?? 0);
      const w = seen.includes(k) ? undefined : own.get(k);
      return (w && toward(w, v === 1, [...seen, k])) ?? { t, v };
    }
    if (x.op === "and" || x.op === "or") for (const q of x.of) { const n = toward(q, so, seen); if (n) return n; }
    return undefined;
  };
  let steps = 0;
  const go = (): boolean => {
    if (++steps > STEPS) throw new TooLong();
    const at = set.length;
    if (!follow()) return back(at), false;
    let n: { t: Term; v: number } | undefined;
    for (const w of want) if ((n = toward(w, true, []))) break;
    // All of it's so: whatever's left, as it usually is, and what comes round to itself either way it can.
    if (!n) for (const [k, t] of asked) if (!is.has(k)) { n = { t, v: own.has(k) ? 0 : usual(t) }; break; }
    if (!n) return true;
    const k = termKey(n.t);
    for (const v of [n.v, ...values(n.t).filter((v) => v !== n.v)]) {
      const here = set.length;
      put(k, v);
      if (go()) return true;
      back(here);
    }
    return back(at), false;
  };
  return go() ? is : undefined;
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
