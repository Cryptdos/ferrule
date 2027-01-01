/**
 * Ways in that can never be, left out of what's read (v0.9 E862, 31 Dec 2026, 19:39: an interlock was wired as the back-feed's
 * note said to, and the back-feed was still told). A way that wants a relay out while the rest of it has that relay in is wired and is no way:
 * with *Hand* and *Cooling* the cooling relay's in, so its normally closed contact is open. Each relay asked about is as its own
 * line has it, all at once, as they are on the panel when nothing's moving.
 */
import type { Logic, Term } from "./logic";

type Positions = (ref: string) => number;
const key = (t: Term) => `${t.kind}:${t.ref}`;
const terms = (x: Logic): Term[] => (x.op === "is" ? [x] : x.op === "and" || x.op === "or" ? x.of.flatMap(terms) : []);
/** What it takes to look at one way: past this it's left as it was read. */
const STEPS = 4000;

/** So, not so, or not known yet, with some of what it asks about settled. */
function worth(x: Logic, is: ReadonlyMap<string, number>): boolean | undefined {
  switch (x.op) {
    case "always":
      return true;
    case "never":
      return false;
    case "is": {
      const v = is.get(key(x));
      return v === undefined ? undefined : x.at ? x.at.includes(v) : (v === 1) === x.on;
    }
    case "and":
    case "or": {
      const stop = x.op === "or";
      let open = false;
      for (const q of x.of) {
        const v = worth(q, is);
        if (v === stop) return stop;
        if (v === undefined) open = true;
      }
      return open ? undefined : !stop;
    }
  }
}

/** Whether all of `want` can be so at once, each relay in it in or out as its own line has it. */
export function canBe(want: readonly Logic[], lines: ReadonlyMap<string, Logic>, positions: Positions): boolean {
  const all = want.flatMap(terms);
  const rules: { ref: string; is: Logic }[] = [];
  const seen = new Set<string>();
  for (const todo = [...all]; todo.length; ) {
    const t = todo.pop()!;
    const w = t.kind === "relay" && !seen.has(t.ref) ? lines.get(t.ref) : undefined;
    if (!w) continue;
    seen.add(t.ref);
    rules.push({ ref: t.ref, is: w });
    todo.push(...terms(w));
  }
  const asked = new Map([...all, ...rules.flatMap((r) => terms(r.is))].map((t) => [key(t), t]));
  const order = [...asked.values()];
  const is = new Map<string, number>();
  let steps = 0;
  const fits = () => want.every((x) => worth(x, is) !== false) && rules.every((r) => { const [a, b] = [is.get(`relay:${r.ref}`), worth(r.is, is)]; return a === undefined || b === undefined || (a === 1) === b; });
  const go = (i: number): boolean => {
    if (++steps > STEPS) return true;
    if (!fits()) return false;
    const t = order[i];
    if (!t) return true;
    const values = t.at ? Array.from({ length: positions(t.ref) }, (_, v) => v) : t.on ? [1, 0] : [0, 1];
    for (const v of values) {
      is.set(key(t), v);
      if (go(i + 1)) return true;
    }
    is.delete(key(t));
    return false;
  };
  return go(0);
}

/** A line's logic with the ways that can't be left out; as it was where none can (a relay that breaks its own coil). */
export function steady(x: Logic, lines: ReadonlyMap<string, Logic>, positions: Positions, join: { all: (l: Logic[]) => Logic; any: (l: Logic[]) => Logic }): Logic {
  const go = (q: Logic, round: readonly Logic[]): Logic => {
    if (q.op === "and") return join.all(q.of.map((y, i) => go(y, [...round, ...q.of.filter((_, j) => j !== i)])));
    if (q.op !== "or") return q;
    const kept = q.of.filter((y) => ![...round, y].some((z) => terms(z).some((t) => t.kind === "relay")) || canBe([...round, y], lines, positions));
    if (!kept.length) return q;
    const of = kept.map((y) => go(y, round));
    const back = q.back === undefined ? -1 : kept.indexOf(q.of[q.back]!);
    const y = join.any(of);
    return y.op === "or" && back >= 0 && y.of.length === of.length ? { ...y, back } : y;
  };
  return go(x, []);
}
