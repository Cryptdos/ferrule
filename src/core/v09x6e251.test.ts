/** v0.9.x6 PR 4: rail and trunking go on before what's screwed down (E251); on one page where both go on it (v0.9 E949). */
import { expect, test } from "bun:test";
import { buildCp01 } from "../bench/cp01";
import { buildCp02 } from "../bench/cp02";
import { buildKs01 } from "../bench/ks01";
import { buildLargest } from "../bench/largest";
import { buildPack, type PackPage } from "./buildpack";
import { isPiece, pieceFrame, pieceNumbers } from "./packplace";
import { layTable } from "./packtable";

const runsIn = (q: PackPage) => q.rows.filter((r) => /^(Trunking|DIN rail)/.test(r.group ?? ""));
const downIn = (q: PackPage) => (q.title.startsWith("Screwed down") ? q.rows : q.rows.filter((r) => /^Screwed down/.test(r.group ?? "")));
const packs = ([["KS-01", buildKs01(null).project], ["CP-01", buildCp01(null).project], ["CP-02", buildCp02(null).project], ["the largest", buildLargest()]] as const).map(([name, p]) => ({ name, p, pack: buildPack(p) }));
const fitting = (pack: PackPage[]) => pack.filter((q) => /^(Rail|Screwed down)/.test(q.title) && isPiece(q));

test("v0.9 E251, E949: a surface's rail and trunking first, then what's screwed down, and each surface done before the next", () => {
  for (const { name, pack } of packs) {
    const at = (re: RegExp) => pack.flatMap((q, i) => (re.test(q.title) ? [i] : []));
    const steps = at(/^(Rail|Screwed down)/);
    expect(Math.max(...at(/^(Mark out|Drill and cut)/))).toBeLessThan(Math.min(...steps));
    expect(Math.max(...steps)).toBeLessThan(Math.min(...at(/^Fit|^On /)));
    const seen: string[] = [];
    for (const q of fitting(pack)) {
      if (seen.at(-1) !== q.of) expect([name, q.of, seen.includes(q.of)]).toEqual([name, q.of, false]), seen.push(q.of);
      // On the one page, and on the surface's two: never a rail after what's screwed down.
      const kinds = q.rows.map((r) => (runsIn(q).includes(r) ? 0 : 1));
      expect([name, q.of, kinds]).toEqual([name, q.of, [...kinds].sort()]);
      if (q.title.startsWith("Screwed down")) expect(pack.slice(pack.indexOf(q)).some((x) => x.of === q.of && x.fitRuns)).toBe(false);
    }
  }
});

test("v0.9 E949: the two on one page wherever they go on one, initialled once; two steps where they won't", () => {
  for (const { name, pack } of packs) for (const of of new Set(fitting(pack).map((q) => q.of))) {
    const its = fitting(pack).filter((q) => q.of === of);
    const [runs, down] = [its.flatMap(runsIn), its.flatMap(downIn)];
    if (!runs.length || !down.length) continue;
    const one = its.length === 1;
    expect([name, of, new Set(its.map((q) => q.step)).size]).toEqual([name, of, one ? 1 : 2]);
    // Its numbers run on, rail and trunking and then the rest, each as it was marked out.
    const nos = [...runs, ...down].map((r) => r.no!);
    expect([name, of, new Set(nos).size]).toEqual([name, of, nos.length]);
  }
  expect(packs.find((x) => x.name === "CP-02")!.pack.filter((q) => /^(Rail|Screwed down)/.test(q.title)).map((q) => q.head)).toEqual(["Rail, trunking and what's screwed down on the backplate"]);
  expect(packs[0]!.pack.filter((q) => /^(Rail|Screwed down)/.test(q.title) && q.of === "Backplate C2").map((q) => q.title)).toEqual(["Rail and trunking", "Rail and trunking (continued)", "Screwed down"]);
});

test("v0.9 E949: on one page each kind is under what's done with it, both are drawn and numbered, and nothing's dashed", () => {
  for (const { name, pack } of packs) for (const q of fitting(pack).filter((x) => runsIn(x).length && downIn(x).length)) {
    expect([name, q.of, q.say]).toEqual([name, q.of, "Fit these in order"]);
    const heads = layTable(q).lines.flatMap((l) => (l.t === "group" ? [l.lines.flat().map((s) => s.text).join("").replace(/:.*/, "")] : []));
    // Its label plates after them all, where it has any (v0.9 E964).
    if (heads.at(-1) === "Label plates") heads.pop();
    expect(heads.at(-1)).toBe("Screwed down");
    expect(heads.slice(0, -1).every((h) => h === "Trunking" || h === "DIN rail")).toBe(true);
    expect(runsIn(q).every((r) => r.group!.endsWith(": on its centre line, its ends at the ticks"))).toBe(true);
    expect(downIn(q)[0]!.group).toMatch(/^Screwed down: each with fixings/);
    expect(q.items.some((it) => it.next !== undefined)).toBe(false);
    expect([name, q.of, q.items.filter((it) => it.heavy).map((it) => it.id).sort()]).toEqual([name, q.of, q.rows.map((r) => r.id!).sort()]);
    expect(pieceNumbers(q, pieceFrame(q).k).map((n) => n.no).sort((a, b) => a - b)).toEqual(q.rows.filter((r) => !r.group!.startsWith("Label plates")).map((r) => r.no!).sort((a, b) => a - b));
  }
});

test("v0.9 E251: on two, what's screwed down is dashed on the rail and trunking's, its room left, and goes on with those light", () => {
  const { pack } = packs[0]!;
  const [runs, more, down] = pack.filter((q) => /^(Rail|Screwed down)/.test(q.title) && q.of === "Backplate C2");
  expect(runs!.items.filter((it) => it.next !== undefined).map((it) => it.id).sort()).toEqual([...more!.rows, ...down!.rows].map((r) => r.id!).sort());
  expect(down!.items.filter((it) => !it.heavy)).toHaveLength(runs!.rows.length + more!.rows.length);
});
