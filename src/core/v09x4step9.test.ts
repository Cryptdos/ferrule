/**
 * v0.9.x4 step 9: what each terminal does (E101) and Place parts (E125). The strip window's rows and a strip placed on a
 * layout (E122 to E124) went with v0.9 E397: a strip is laid on its rail as blocks, and its window is E400's.
 */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { buildKs01 } from "../bench/ks01";
import { addElement, connect } from "./ops";
import { newProject } from "./model";
import { panelSaid, terminalsDo } from "./schedules";
import { levelName, stripTerminals } from "./strips";
import { displayTag } from "./tags";
import { ownNumbers } from "./ownnumbers.testkit";

const read = (f: string) => readFileSync(new URL(`../web/components/${f}`, import.meta.url), "utf8");
// Every supply ticked Number by terminal (v0.9 E483's opt-out): the terminals keep the sheet-columns these tests read.
const ks = ownNumbers(buildKs01(null).project);

describe("E101: what each terminal does", () => {
  // Each side a list, and its supply by its line in place of its name, once, since v0.9 E916 and E917.
  test("its wires' ends each side, a plant's with its point, its supply, its sheet and column", () => {
    const does = terminalsDo(ks);
    const of = (strip: string, tag: string) => does(stripTerminals(ks, strip).find((e) => displayTag(e, ks) === tag)!.id);
    expect(of("X0", "1-52")).toEqual({ panel: ["R1-52:A1"], field: ["U1-51:2 · Fault"], where: "1 · 52" });
    expect(of("X0", "1-54")).toEqual({ panel: ["X0:1-51"], supply: { name: "24V 3", colour: "Rd" }, field: ["U1-51:3 · Alarm"], where: "1 · 54" });
    expect(panelSaid(of("X0", "1-54"))).toBe("X0:1-51, 24V 3");
    // Linked on the drawing to its neighbours (v0.9 E398: a jumper is the strip's, not the drawing's).
    expect(panelSaid(of("X6", "28-40"))).toBe("X6:28-31, X6:28-49, 24V 3");
    expect(of("X0", "1-13").panel).toEqual(["Earth"]);
  });
  test("a tee is followed to its ends", () => {
    const p = newProject("x");
    const pg = p.pages[0]!;
    pg.boundaryY = 60;
    const t = addElement(p, pg.id, "terminal", [40, 40], { params: { strip: "X1" } });
    const j = addElement(p, pg.id, "junction", [40, 20]);
    const lamps = [30, 50].map((x) => addElement(p, pg.id, "lamp", [x, 10]));
    lamps.forEach((l, i) => (l.tag = `P${i + 1}`));
    connect(p, pg.id, [t.id, "1"], [j.id, "j"]);
    for (const l of lamps) connect(p, pg.id, [j.id, "j"], [l.id, "-V"]);
    const said = terminalsDo(p)(t.id).panel;
    expect(said).toHaveLength(2);
    expect(said.map((x) => x.split(":")[0]).sort()).toEqual(["P1", "P2"]);
  });
  test("a level's name", () => {
    expect([0, 1].map((n) => levelName(2, n))).toEqual(["Upper", "Lower"]);
    expect([0, 1, 2].map((n) => levelName(3, n))).toEqual(["Upper", "Middle", "Lower"]);
  });
});

test("E125: Place parts folds away while a part picked up is placed", () => {
  expect(read("PlacePartsDialog.svelte")).toContain("away={!!editor.gaPlace}");
});
