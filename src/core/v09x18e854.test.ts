/** v0.9 E854: Check says where a rail's colour is under a section's title, and the two examples' are slid clear. */
import { describe, expect, test } from "bun:test";
import { AvoidLib } from "libavoid-js";
import { buildCp02 } from "../bench/cp02";
import { buildDb01 } from "../bench/db01";
import { codeOverlaps } from "./checks";
import { newProject } from "./model";
import { addElement, addSection, updateElement, updateProjectInfo, updateSection } from "./ops";
import { codeRects, isBar, localGeometry, sectionTitle } from "./symbols";
import { elementTexts } from "./tags";
import { conductor } from "./testing";

await AvoidLib.load();
const lib = AvoidLib.getInstance();

describe("a rail's colour under a section's title (v0.9 E854)", () => {
  /** A 24 V rail starting under a section's title. */
  function one(title: string) {
    const p = newProject("t");
    const page = p.pages[0]!;
    const sec = addSection(p, page.id, title, [2, 2, 100, 60]);
    const rail = addElement(p, page.id, "rail", [10, 5], { params: { length: 60, dist: conductor(p, "CCT", "dc+", { colour: "Rd" }).id } });
    return { p, page, sec, rail, said: () => codeOverlaps(p).map((f) => [f.level, f.message]) };
  }
  test("said as any other is, and only while it's under one: nothing moves by itself", () => {
    const { p, page, rail, said } = one("HEAT PUMP 2");
    const was = JSON.stringify(page.elements);
    expect(said()).toEqual([["info", expect.stringMatching(/^Sheet 1: .*'s colour code sits on its section's title: slide it clear along the rail$/)]]);
    expect(JSON.stringify(page.elements)).toBe(was);
    updateElement(p, page.id, rail.id, { codeAt: { end: "left", at: 6 } });
    expect(said()).toEqual([]);
    updateElement(p, page.id, rail.id, { codeAt: { end: "left", at: 1 } });
    expect(said()).toHaveLength(1);
  });
  test("a title that stops short of it says nothing; its fields are read as they print", () => {
    const { p, page, sec, said } = one("HP");
    expect(said()).toEqual([]);
    updateProjectInfo(p, { panelName: "MCC" });
    updateSection(p, page.id, sec.id, { label: "{project:panelName}" });
    expect(said()).toEqual([]);
    updateProjectInfo(p, { panelName: "A LONG NAME FOR IT" });
    expect(said()).toHaveLength(1);
  });
  test("CP-02 and DB-01 say nothing, their top rails' colours past the title in a column with those under them", () => {
    for (const p of [buildCp02(lib).project, buildDb01(lib).project]) {
      expect(codeOverlaps(p)).toEqual([]);
      const slid = p.pages.filter((pg) => pg.elements.some((e) => e.codesAt && e.pos[1] < 20));
      expect(slid.length).toBe(p.pages.some((x) => x.title === "Heat pump 2") ? 13 : 5);
      for (const pg of slid) {
        const codes = pg.elements.filter((e) => isBar(e) && e.codesAt && e.pos[1] < 20).map((e) => codeRects(e, localGeometry(e, elementTexts(e, p))).find((c) => c.end === "left")!.r.x);
        expect(new Set(codes.map((x) => x.toFixed(2))).size).toBe(1);
        expect(codes[0]!).toBeGreaterThan(sectionTitle(pg.sections[0]!.rect, pg.sections[0]!.label).r.x);
      }
    }
  });
});
