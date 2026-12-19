/** v0.9.x6 PR 4: rail and trunking go on before what's screwed down (E251), which is dashed on their step. */
import { expect, test } from "bun:test";
import { buildCp01 } from "../bench/cp01";
import { buildKs01 } from "../bench/ks01";
import { buildPack } from "./buildpack";

test("v0.9 E251: every surface's rail and trunking first, then what's screwed down, then the rest, on each example", () => {
  for (const { project } of [buildKs01(null), buildCp01(null)]) {
    const pack = buildPack(project);
    const at = (re: RegExp) => pack.flatMap((q, i) => (re.test(q.title) ? [i] : []));
    const runs = at(/^Rail and trunking/);
    const down = at(/^Screwed down/);
    expect(runs.length * down.length).toBeGreaterThan(0);
    expect(Math.max(...at(/^(Mark out|Drill|Cut out)/))).toBeLessThan(Math.min(...runs));
    expect(Math.max(...runs)).toBeLessThan(Math.min(...down));
    expect(Math.max(...down)).toBeLessThan(Math.min(...at(/label plates|what's fitted|^On /)));
  }
});

test("v0.9 E251: what's screwed down is dashed on the rail and trunking step, its room left, and goes on with those light", () => {
  const { project: p, ga } = buildKs01(null);
  const of = (t: string) => buildPack(p).find((q) => q.title === t && q.of === "Backplate C1")!;
  const runs = of("Rail and trunking");
  expect(runs.items.filter((it) => it.next !== undefined).map((it) => [it.id, it.next, it.heavy])).toEqual([[ga.pan!.id, "PAN1", false]]);
  const down = of("Screwed down");
  expect(down.items.filter((it) => !it.heavy)).toHaveLength(runs.rows.length);
  expect(down.items.filter((it) => it.heavy).map((it) => it.id)).toEqual([ga.pan!.id]);
});
