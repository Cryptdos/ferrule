/**
 * A slice of each kind of the bench that what works what is held to (v0.9 E927): every answer right, and never one that's false
 * of a panel that's part done. The whole of it is `bun scripts/bench-worked.ts`, run before a change to `worked.ts` goes up.
 */
import { expect, test } from "bun:test";
import { ask, offeredInterlock, soAsDrawn, unfinish } from "./asked";
import { drawWiring, WIRINGS } from "./every";
import { finish, finishedWrong, isWhole, offWrong, told } from "./finished";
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

/**
 * Check as a whole (v0.9 E929, R62): a panel that's finished has nothing warned of it, but what its wiring truly never lets in;
 * with one wire off, it has, by the wire's ends and nothing further on, and nothing that isn't so.
 */
test("a finished panel has nothing left to warn of; one with a wire off has, and it's told of itself", () => {
  // Those the runs of the whole found wrong, and a slice none of them has had.
  const found: [Kind, number][] = [["outputs", 51_020], ["outputs", 53_200], ["inputs", 51_774], ["inputs", 60_531], ["inputs", 60_624], ["outputs", 62_055]];
  const slice = (Object.keys(KINDS) as Kind[]).flatMap((k) => Array.from({ length: 30 }, (_, i): [Kind, number] => [k, 2_000 + i]));
  const wrong: string[] = [];
  const seen = { finished: 0, clear: 0, off: 0 };
  for (const [kind, seed] of [...found, ...slice]) {
    const d = KINDS[kind](seed);
    if (!isWhole(d)) continue;
    finish(d);
    seen.finished++;
    wrong.push(...finishedWrong(d).map((x) => `${kind} ${seed}: ${x} (${d.did.join("; ")})`));
    if (told(d).length) continue;
    seen.clear++;
    const off = offWrong(d, new Dice(seed + 9_000_000));
    if (!off) continue;
    seen.off++;
    if (off.wrong) wrong.push(`${kind} ${seed}: with no wire from ${off.off}, ${off.wrong} (${d.did.join("; ")})`);
  }
  expect(wrong).toEqual([]);
  expect(seen).toEqual({ finished: 54, clear: 53, off: 53 });
}, 60_000);

// Seeds no run of the whole has had: what's found wrong by one is a seed here as well.
const SLICE: Record<Kind, [number, number]> = { outputs: [1_000, 30], inputs: [1_000, 60], "signals out": [1_000, 60], "signals in": [1_000, 60] };
const FOUND: Partial<Record<Kind, number[]>> = { outputs: [400_423, 403_464], inputs: [400_379, 400_451, 401_266, 422_794, 503_920] };
for (const [kind, [from, n]] of Object.entries(SLICE) as [Kind, [number, number]][]) {
  test(`${kind}: panels at random, all there and part done`, () => {
    const wrong: string[] = [];
    for (const seed of [...(FOUND[kind] ?? []), ...Array.from({ length: n }, (_, i) => from + i)]) {
      const half = () => { const d = KINDS[kind](seed); return [d, d.buzzes ? [] : unfinish(d, new Dice(seed + 7_000_000))] as const; };
      const again = () => { const d = KINDS[kind](seed); unfinish(d, new Dice(seed + 7_000_000), true); return d; };
      wrong.push(...wrongOf(KINDS[kind](seed)).map((x) => `${seed} ${x}`), ...wrongOf(half()[0], false, again).map((x) => `${seed}, part done: ${x}`));
    }
    expect(wrong).toEqual([]);
  }, 60_000);
}
