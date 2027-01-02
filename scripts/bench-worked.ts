/**
 * The whole of the bench that what works what is held to (v0.9 E927); the test run has a slice of each.
 *
 *   bun scripts/bench-worked.ts every [shard] [of]         every wiring of one output, or a share of them
 *   bun scripts/bench-worked.ts <kind> <from> <to>         panels at random, by their seeds: outputs, inputs, "signals out", "signals in"
 *   bun scripts/bench-worked.ts <kind> <from> <to> part    the same, each with some of it still to do
 *   bun scripts/bench-worked.ts check <from> <to>          Check as a whole (E929): each kind's panels finished, and with one wire off
 *
 * One wrong is a fault, whatever it's in: it ends with 1, and the first of them said.
 */
import { ask, offeredInterlock, soAsDrawn, unfinish } from "../src/bench/worked/asked";
import { drawWiring, WIRINGS } from "../src/bench/worked/every";
import { finish, finishedWrong, isWhole, offWrong, told } from "../src/bench/worked/finished";
import { Dice, KINDS, type Drawn, type Kind } from "../src/bench/worked/random";

const [what = "every", a = "0", b = "1", mode = ""] = process.argv.slice(2);
const part = mode === "part";
const count = { panels: 0, asked: 0, right: 0, offered: 0, states: 0, left: 0, "so as it's drawn": 0 };
const kinds = new Map<string, number>();
const wrong: string[] = [];
/** `again`: a part-done panel drawn once more the same, its supply's cable in, to run as it's drawn. */
function look(name: string, d: Drawn, whole = true, done: string[] = [], again?: () => Drawn): void {
  // One whose relays never settle has no answer to give.
  if (d.buzzes) return void count.left++;
  count.panels++;
  count.states += d.states;
  if (d.apart) wrong.push(`${name}: the two judges differ (${d.did.join("; ")})`);
  const { answers, offered, offer } = ask(d, whole);
  for (const x of answers) {
    count.asked++;
    const k = `${x.said.kind}${"by" in x.said && x.said.by ? " by" : ""}${d.own.has(x.channel) ? "" : ", another's"}`;
    kinds.set(k, (kinds.get(k) ?? 0) + 1);
    if (!x.wrong) count.right++;
    else if (again && soAsDrawn(again(), x.channel, x.said)) (count.right++, count["so as it's drawn"]++);
    else wrong.push(`${name} on ${x.channel}: ${x.wrong} [${JSON.stringify(x.said)}; its own: ${[...d.own].join(" ") || "none"}] (${d.did.join("; ")})${done.length ? ` with ${done.join("; ")}` : ""}`);
  }
  if (offered) count.offered++;
  if (again && offered && offeredInterlock(again(), offered)) wrong.push(`${name}: it's offered ${offered}, an interlock's [its own: ${[...d.own].join(" ")}] (${d.did.join("; ")}) with ${done.join("; ")}`);
  if (offer) wrong.push(`${name}: ${offer} [${offered ?? "none"}; its own: ${[...d.own].join(" ")}] (${d.did.join("; ")})`);
}
const t = performance.now();
if (what === "every") {
  const [shard, of] = [Number(a), Number(b)];
  WIRINGS.forEach((w, i) => i % of === shard && look(`wiring ${i}`, drawWiring(w)));
} else if (what === "check") {
  const checked = { finished: 0, "nothing said": 0, "a wire off": 0, "told in one line": 0 };
  for (const [kind, draw] of Object.entries(KINDS))
    for (let seed = Number(a); seed < Number(b); seed++) {
      const d = draw(seed);
      if (!isWhole(d)) continue;
      finish(d);
      checked.finished++;
      const bad = finishedWrong(d);
      wrong.push(...bad.map((x) => `${kind} ${seed}: ${x} (${d.did.join("; ")})`));
      if (told(d).length) continue;
      checked["nothing said"]++;
      const off = offWrong(d, new Dice(seed + 9_000_000));
      if (!off) continue;
      checked["a wire off"]++;
      if (told(d).length === 1) checked["told in one line"]++;
      if (off.wrong) wrong.push(`${kind} ${seed}: with no wire from ${off.off}, ${off.wrong} (${d.did.join("; ")})`);
    }
  console.log(JSON.stringify(checked));
} else {
  const draw = KINDS[what as Kind];
  if (!draw) throw new Error(`The bench has no ${what}: every, or ${Object.keys(KINDS).join(", ")}`);
  for (let seed = Number(a); seed < Number(b); seed++) {
    const d = draw(seed);
    const done = part && !d.buzzes ? unfinish(d, new Dice(seed + 7_000_000)) : [];
    const again = () => { const e = draw(seed); unfinish(e, new Dice(seed + 7_000_000), true); return e; };
    look(`${what} ${seed}`, d, !part, done, part ? again : undefined);
  }
}
console.log(`${what} ${a} ${b} ${mode}`.trim(), JSON.stringify(count), JSON.stringify(Object.fromEntries([...kinds].sort((x, y) => y[1] - x[1]))), `${Math.round((performance.now() - t) / 1000)} s`);
for (const w of wrong.slice(0, Number(process.env.SHOW ?? 12))) console.log("  WRONG", w);
console.log(wrong.length ? `${wrong.length} wrong` : "all right");
process.exit(wrong.length ? 1 : 0);
