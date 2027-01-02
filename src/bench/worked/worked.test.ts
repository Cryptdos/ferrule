/**
 * A slice of each kind of the bench that what works what is held to (v0.9 E927): every answer right, and never one that's false
 * of a panel that's part done. The whole of it is `bun scripts/bench-worked.ts`, run before a change to `worked.ts` goes up.
 */
import { expect, test } from "bun:test";
import { ask, offeredInterlock, soAsDrawn, unfinish } from "./asked";
import { drawWiring, WIRINGS } from "./every";
import { Dice, KINDS, type Drawn, type Kind } from "./random";

/** What's wrong with what's said of a panel, if anything is; its relays never settling, there's nothing to ask. */
function wrongOf(d: Drawn, whole = true, again?: () => Drawn): string[] {
  if (d.buzzes) return [];
  const { answers, offered, offer } = ask(d, whole);
  const out = answers.filter((x) => x.wrong && !(again && soAsDrawn(again(), x.channel, x.said))).map((x) => `${x.channel}: ${x.wrong} (${d.did.join("; ")})`);
  if (d.apart) out.push(`the two judges differ (${d.did.join("; ")})`);
  if (again && offered && offeredInterlock(again(), offered)) out.push(`it's offered ${offered}, an interlock's (${d.did.join("; ")})`);
  return offer ? [...out, `${offer} (${d.did.join("; ")})`] : out;
}

test("every wiring of one output: one in four hundred of them, and each way its relays work the plant", () => {
  expect(WIRINGS).toHaveLength(56_316);
  const of = WIRINGS.filter((_, i) => i % 401 === 7);
  expect(new Set(of.map((w) => w.how)).size).toBe(13);
  expect(of.flatMap((w) => wrongOf(drawWiring(w)))).toEqual([]);
}, 60_000);

// Seeds no run of the whole has had: what's found wrong by one is a seed here as well.
const SLICE: Record<Kind, [number, number]> = { outputs: [1_000, 30], inputs: [1_000, 60], "signals out": [1_000, 60], "signals in": [1_000, 60] };
for (const [kind, [from, n]] of Object.entries(SLICE) as [Kind, [number, number]][]) {
  test(`${kind}: panels at random, all there and part done`, () => {
    const wrong: string[] = [];
    for (let seed = from; seed < from + n; seed++) {
      const half = () => { const d = KINDS[kind](seed); return [d, d.buzzes ? [] : unfinish(d, new Dice(seed + 7_000_000))] as const; };
      const again = () => { const d = KINDS[kind](seed); unfinish(d, new Dice(seed + 7_000_000), true); return d; };
      wrong.push(...wrongOf(KINDS[kind](seed)).map((x) => `${seed} ${x}`), ...wrongOf(half()[0], false, again).map((x) => `${seed}, part done: ${x}`));
    }
    expect(wrong).toEqual([]);
  }, 60_000);
}
