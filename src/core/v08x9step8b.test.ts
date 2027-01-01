/** v0.8.x9 step 8b: an earth bar's length from its points (E229); the earth points a job needs, said (E230). */
import { sheetName } from "./panel";
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { buildKs01 } from "../bench/ks01";
import { earthPointsLine, checkProject } from "./checks";
import { newProject } from "./model";
import { deleteGaItems } from "./ops";

const props = readFileSync(new URL("../web/components/GaProps.svelte", import.meta.url), "utf8");

// E229's length from three times the thread is turned round by E254 (v0.8.x10 step 5b): see v08x10step5b.test.ts.

describe("E230: the earth points a job needs are said", () => {
  test("in a bar's Properties and as Check's info line, always once one's drawn; short, the warning", () => {
    const { project: p, ga, sheets } = buildKs01(null);
    expect(earthPointsLine(p)).toBe("17 earth connections on the drawing; the layout's bars have 31 ways");
    // A row of a bar's Properties (v0.9 E414: the grid's), *The job needs*.
    expect(props).toContain("const need = earthPointsLine(editor.project);");
    expect(props).toContain('if (need) add({ id: "barNeed", category: c, label: "The job needs", value: need, editor: { kind: "read" }, why: "How many earths the drawing has, to size the bars by" });');
    const said = () => checkProject(p).filter((f) => /earth connection/.test(f.message)).map((f) => `${f.level}: ${f.message}`);
    expect(said()).toEqual([`info: ${sheetName(sheets.doorPlate)}: 17 earth connections on the drawing; the layout's bars have 31 ways`]);
    // Its pan assembly's own earth bars off (v0.9 E153), and two of its three (the M4 one since v0.9 E343).
    for (const pg of p.pages) if (pg.gaItems) pg.gaItems = pg.gaItems.filter((it) => it.kind !== "assembly");
    deleteGaItems(p, sheets.doorPlate.id, [ga.earthBar2!.id, ga.earthBar3!.id]);
    expect(said()).toEqual([`warning: ${sheetName(sheets.doorPlate)}: 17 earth connections on the drawing; the layout's bars have 3 ways: 14 short`]);
  });
  test("none drawn: nothing said", () => {
    expect(earthPointsLine(newProject("x"))).toBeNull();
  });
});
