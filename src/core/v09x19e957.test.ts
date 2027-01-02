import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { buildBms01 } from "../bench/bms01";
import { buildCp01 } from "../bench/cp01";
import { buildDb01 } from "../bench/db01";
import { buildPack } from "./buildpack";
import { checkProject } from "./checks";
import type { Element, Project } from "./model";
import { addElement, addProjectDevice, connect, setDevices } from "./ops";
import { billOfMaterials } from "./schedules";
import { displayTag } from "./tags";
import { blockWays, waysNeeded } from "./wires";

/**
 * v0.9 E957, found in the sweep of the packs (2 Jan 2027): DB-01's four distribution blocks were asked for as *needs at least
 * 1 way*, each with six breakers on its line: a rail's wires weren't counted, and the block is where they're wired from.
 */
const blocks = (p: Project): Element[] => p.pages.flatMap((pg) => pg.elements).filter((e) => e.symbol === "busbar");

describe("v0.9 E957: a distribution block's ways are its line's", () => {
  test("DB-01's: what's drawn on it, and on its line's rails on every sheet; said so on the bill and in the pack", () => {
    const p = buildDb01(null).project;
    expect(blocks(p).map((e) => [displayTag(e, p), blockWays(p, e), waysNeeded(p, e)])).toEqual([["W10-10", 1, 7], ["W10-10A", 1, 7], ["W10-10B", 1, 7], ["W10-10C", 1, 4]]);
    expect(billOfMaterials(p).filter((r) => /Distribution block/.test(r.item)).map((r) => [r.item, r.quantity])).toEqual([["Distribution block, needs at least 4 ways", 1], ["Distribution block, needs at least 7 ways", 3]]);
    expect(JSON.stringify(buildPack(p))).not.toContain("at least 1 way");
  });
  test("CP-01's and BMS-01's, with every wire drawn on them, as they were", () => {
    for (const p of [buildCp01(null).project, buildBms01(null).project]) expect(blocks(p).map((e) => [blockWays(p, e), waysNeeded(p, e)])).toEqual([[3, 3], [3, 3]]);
  });
  test("two blocks on a line, and each is what's drawn on it: which a rail's are wired from isn't drawn; on no line, or the Earth, the same", () => {
    const p = buildDb01(null).project;
    const one = blocks(p)[0]!;
    const pg = p.pages.find((x) => x.elements.includes(one))!;
    const two = addElement(p, pg.id, "busbar", [100, 40], { params: { dist: one.params.dist!, length: 20 } });
    expect([waysNeeded(p, one), waysNeeded(p, two)]).toEqual([1, 0]);
    two.params.dist = "earth";
    expect([waysNeeded(p, one), waysNeeded(p, two)]).toEqual([7, 0]);
    delete two.params.dist;
    const lamp = addElement(p, pg.id, "lamp", [110, 60]);
    connect(p, pg.id, [two.id, "10"], [lamp.id, "+V"]);
    expect(waysNeeded(p, two)).toBe(1);
  });
  test("Check's warning is still what's drawn on it: a rail's wires may be looped on from one to the next (CK-54, R62)", () => {
    const p = buildDb01(null).project;
    const dev = addProjectDevice(p, { name: "4-way block", maker: "", part: "", kind: "block", w: 40, h: 40, d: 0, ways: 4 });
    setDevices(p, blocks(p).map((e) => `el:${e.id}`), dev.id);
    expect(checkProject(p).filter((f) => /distribution block/.test(f.message))).toEqual([]);
  });
  test("its Properties and its 3D model go by the same count", () => {
    const src = (f: string) => readFileSync(new URL(`../${f}`, import.meta.url), "utf8");
    expect(src("web/components/Props.svelte")).toContain("waysNeeded(proj, el)");
    expect(src("core/panel3d.ts")).toContain("Math.max(2, waysNeeded(project, el))");
  });
});
