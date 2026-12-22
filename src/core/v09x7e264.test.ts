/** v0.9.x7 PR 7: the earth bonds come out of the 3D view (E264), reversing v0.9 E261. */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { buildCp01 } from "../bench/cp01";
import { buildKs01 } from "../bench/ks01";
import { piecesOf } from "./buildpack";
import * as forshow from "./forshow";
import { bondPicture, togetherList } from "./packend";
import { panel3d } from "./panel3d";

describe("v0.9 E264: the earth bonds come out of the 3D view", () => {
  test("no leads, lugs or studs in the model, and nothing to bring them back", () => {
    for (const { project } of [buildKs01(null), buildCp01(null)]) {
      const m = panel3d(project)!;
      expect("bonds" in m).toBe(false);
    }
    expect(Object.keys(forshow).filter((k) => /bond|lead|lug|swing/i.test(k))).toEqual([]);
    const scene = readFileSync("src/web/scene3d.ts", "utf8");
    expect(scene).not.toMatch(/bonds|addLead|lugModel|leadPath/);
    // The door swings open as far as it did before the bonds came in.
    expect(scene).toContain("const OPEN = 100;");
    const win = readFileSync("src/web/components/Panel3dWindow.svelte", "utf8");
    expect(win).not.toMatch(/bond|earth lead/i);
  });
  test("the build pack isn't touched: Put together still says what bonds to what, and so does its picture", () => {
    const { project } = buildCp01(null);
    const list = togetherList(project, piecesOf(project));
    expect(list.bonds.length).toBeGreaterThan(0);
    expect(list.bonds[0]).toEqual(["Door, leaf 1", "the enclosure"]);
    expect(bondPicture(project).hinges).toEqual(["left", "right"]);
    expect(readFileSync("src/web/components/PackPrint.svelte", "utf8")).toContain("{#snippet bonds(q: BondPicture)}");
  });
  test("LA-112 is struck through", () => {
    const spec = readFileSync("docs/functional-specification.md", "utf8");
    const la112 = spec.split("\n").find((l) => l.startsWith("- **LA-112**"))!;
    expect(la112).toMatch(/^- \*\*LA-112\*\* ~~/);
    expect(la112).toContain("v0.9 E264");
  });
});
