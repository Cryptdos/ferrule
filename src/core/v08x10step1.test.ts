/**
 * v0.8.x10 step 1: an edit doesn't hold the sheet up (E234). What a redraw works out from a project (a sheet's labels,
 * its earth wires, its parts' texts, the room for wire text) is kept for a project the editor has settled, and worked
 * out once a redraw, not once for each link end or each pass; the editor writes the project out once an edit.
 */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { AvoidLib } from "libavoid-js";
import { buildCp02 } from "../bench/cp02";
import { projectMemo, settleProject, withElementIndex } from "./elementindex";
import { elementTexts } from "./tags";
import { sheetWireTexts, wireTextHits } from "./wireroom";
import { earthConductors, legLabels, routeOf } from "./wires";
import { moveElements } from "./ops";
import { routePage } from "./routing";
import { refreshConductors } from "./conductors";
import { syncDetailFrames, syncDoorDevices } from "./ga";
import { syncStripNumbers } from "./strips";
import type { Project } from "./model";

await AvoidLib.load();
const avoid = AvoidLib.getInstance();
const base = buildCp02(avoid).project;
const json = JSON.stringify(base);

/** One redraw of a sheet as the canvas and the sheet ask for it: three passes, as the screen makes. */
function redraw(p: Project, pageNo: number): void {
  const page = p.pages[pageNo - 1]!;
  withElementIndex(p, () => new Map(page.elements.map((e) => [e.id, elementTexts(e, p)])));
  withElementIndex(p, () => sheetWireTexts(p, page));
  withElementIndex(p, () => new Map(page.elements.map((e) => [e.id, elementTexts(e, p)])));
}

/** One edit as the editor makes it (`apply`): a copy, the change, the sheet routed and the project brought up to date. */
function nudge(p0: string, pageNo: number, id: string, dx: number): { p: Project; json: string } {
  const p: Project = JSON.parse(p0);
  const page = p.pages[pageNo - 1]!;
  moveElements(p, page.id, [id], [dx, 0]);
  routePage(avoid, page);
  refreshConductors(p);
  syncStripNumbers(p);
  syncDoorDevices(p);
  syncDetailFrames(p);
  settleProject(p);
  return { p, json: JSON.stringify(p) };
}

describe("E234: an edit on a full sheet", () => {
  test("a settled project's labels, earth wires, texts and wire text are worked out once and kept", () => {
    const p: Project = JSON.parse(json);
    settleProject(p);
    const page = p.pages[11]!;
    expect(legLabels(p, page)).toBe(legLabels(p, page));
    expect(earthConductors(p)).toBe(earthConductors(p));
    expect(sheetWireTexts(p, page)).toBe(sheetWireTexts(p, page));
    expect(elementTexts(page.elements[0]!, p)).toBe(elementTexts(page.elements[0]!, p));
    // A drag's routes are worked out afresh, never kept.
    const route = (s: (typeof page.segments)[number]) => routeOf(page, s);
    expect(legLabels(p, page, route)).not.toBe(legLabels(p, page, route));
  });

  test("a project not settled is worked out each time: an operation's copy never keeps stale work", () => {
    const p: Project = JSON.parse(json);
    expect(earthConductors(p)).not.toBe(earthConductors(p));
    let n = 0;
    projectMemo(p, p, "x", () => n++);
    projectMemo(p, p, "x", () => n++);
    expect(n).toBe(2);
  });

  test("what's kept is what would be worked out: nothing changes on paper", () => {
    const plain: Project = JSON.parse(json);
    const kept: Project = JSON.parse(json);
    settleProject(kept);
    for (const n of [3, 12, 16]) {
      const a = plain.pages[n - 1]!, b = kept.pages[n - 1]!;
      expect(JSON.stringify([...sheetWireTexts(kept, b)])).toBe(JSON.stringify([...sheetWireTexts(plain, a)]));
      expect(JSON.stringify(b.elements.map((e) => elementTexts(e, kept)))).toBe(JSON.stringify(a.elements.map((e) => elementTexts(e, plain))));
      expect(JSON.stringify(wireTextHits(kept, b))).toBe(JSON.stringify(wireTextHits(plain, a)));
    }
  });

  test("a nudge on CP-02 sheet 12 and its redraw take under 400 ms", () => {
    const page = base.pages[11]!;
    const lamp = page.elements.find((e) => e.symbol === "lamp")!;
    // Warm: the first run loads what's lazily loaded.
    let at = json;
    for (let i = 0; i < 2; i++) {
      const { p, json: j } = nudge(at, 12, lamp.id, i % 2 ? -1 : 1);
      redraw(p, 12);
      at = j;
    }
    const times: number[] = [];
    for (let i = 0; i < 5; i++) {
      const t0 = performance.now();
      const { p, json: j } = nudge(at, 12, lamp.id, i % 2 ? -1 : 1);
      redraw(p, 12);
      times.push(performance.now() - t0);
      at = j;
    }
    times.sort((a, b) => a - b);
    // Measured at 0.8.143 on the build machine: about 60 to 120 ms. Before E234 a redraw alone took over 1 s here.
    console.log("E234 nudge + redraw, ms:", times.map(Math.round).join(" "));
    expect(times[2]!).toBeLessThan(400);
  });

  test("the editor holds its project plain, written out once an edit, and replaces it for a pin or a sheet seen", () => {
    const ed = readFileSync(join(import.meta.dir, "..", "web", "editor.svelte.ts"), "utf8");
    expect(ed).toContain("#project: Project = $state.raw()!");
    expect(ed).toContain("settleProject(p);");
    expect(ed).not.toContain("$state.snapshot(this.project)");
    expect(ed).toContain("json: this.projectJson()");
    expect(ed).not.toMatch(/this\.project\.simPins\s*=/);
  });
});
