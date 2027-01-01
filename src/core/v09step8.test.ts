import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { buildKs01 } from "../bench/ks01";
import { checkProject } from "./checks";
import { LAYOUT_RULES, layoutRules } from "./ga";
import type { Project } from "./model";
import { setLayoutRules, updateProjectDevice } from "./ops";
import { parseProject } from "./validate";

const src = (f: string) => readFileSync(new URL(`../${f}`, import.meta.url), "utf8");
const lines = (p: Project, re: RegExp) => checkProject(p).filter((f) => re.test(f.message)).map((f) => `${f.level}: ${f.message}`);
const ROOM = /nearer than \d+ mm to trunking$/;
const SPARE = /% spare, less than \d+%$/;
const CLEAR = / clear (above|below) has /;

describe("v0.9 E9: three layout checks, each a figure to set", () => {
  test("the figures: 25 mm and 20% to start, held once for the panel, kept in the file", () => {
    const { project: p } = buildKs01(null);
    expect(layoutRules(p)).toEqual({ ...LAYOUT_RULES });
    setLayoutRules(p, { trunkingRoom: 30, spareRail: 10 });
    expect(parseProject(JSON.parse(JSON.stringify(p))).layoutRules).toEqual({ trunkingRoom: 30, spareRail: 10 });
    setLayoutRules(p, { trunkingRoom: null, spareRail: null });
    expect(p.layoutRules).toBeUndefined();
    expect(() => setLayoutRules(p, { spareRail: 120 })).toThrow(/0 to 100/);
  });

  test("room from trunking: on KS-01's rail 3, nothing nearer than 25 mm; the figure at 31, X0 and the row under the run; at 20, gone", () => {
    const { project: p } = buildKs01(null);
    // Backplate C2's: C1's rail holds v0.9 E453's case, its tall strips' own lines among KS-01's findings.
    const c2 = (q: Project) => lines(q, ROOM).filter((l) => l.includes("Backplate C2"));
    expect(lines(p, ROOM).filter((l) => l.includes("Backplate C1"))).toEqual([
      "info: Backplate C1: rail 1: X31 (5.8 mm), X33 (16.3 mm) nearer than 25 mm to trunking",
      "info: Backplate C1: rail 1: X31 (6.8 mm) nearer than 25 mm to trunking",
      "info: Backplate C1: rail 1: X31 (6.8 mm), X33 (17.3 mm) nearer than 25 mm to trunking",
    ]);
    // X0 is longer since v0.9 E397, so the row after it moved along, Q14-6 out from under the run (it was 22.5 mm).
    expect(c2(p)).toEqual([]);
    // X0 30.8 mm off since v0.9 E485, its fused block at its own 73.5 (it was 28.8 mm at 77.5): the figure at 31.
    setLayoutRules(p, { trunkingRoom: 31 });
    // And X25, on rail 11 under the rest since v0.9 E584, its blocks of three connections the longer.
    expect(c2(p)).toEqual(["info: Backplate C2: rail 3: X0 (30.8 mm), Q1-5 (25 mm), F1-16 (25 mm), F9-61 (25 mm) nearer than 31 mm to trunking", "info: Backplate C2: rail 11: X25 (28.6 mm) nearer than 31 mm to trunking"]);
    setLayoutRules(p, { trunkingRoom: 20 });
    expect(c2(p)).toEqual([]);
  });

  test("spare rail: rails 2 and 3 with less than 20% free; the figure at 0, the lines gone", () => {
    const { project: p } = buildKs01(null);
    // Rail 3 holds X0, longer since v0.9 E397 and again since v0.9 E406's partition plates, counted with its parts.
    // And C1's rail, its four strips of v0.9 E453's case on it (9% spare since v0.9 E561's fused blocks of levels at their
    // body's width; 8% since v0.9 E560 took out its plates between widths alone, 7% before).
    expect(lines(p, SPARE)).toEqual(["info: Backplate C1: rail 1: 9% spare, less than 20%", "info: Backplate C2: rail 3: 4% spare, less than 20%", "info: Backplate C2: rail 2: 2% spare, less than 20%"]);
    setLayoutRules(p, { spareRail: 0 });
    expect(lines(p, SPARE)).toEqual([]);
  });

  test("a device's clearance: the network switch's 100 mm clear below, the trunking in it; 40 mm, the line gone", () => {
    const { project: p } = buildKs01(null);
    const dev = p.devices!.find((d) => d.name === "Network switch, unmanaged")!;
    expect(dev.clearBelow).toBe(100);
    expect(lines(p, CLEAR)).toEqual(["info: Backplate C2: U18-33's 100 mm clear below has trunking in it"]);
    updateProjectDevice(p, dev.id, { clearBelow: 40 });
    expect(lines(p, CLEAR)).toEqual([]);
    updateProjectDevice(p, dev.id, { clearAbove: 30, clearBelow: undefined });
    expect(dev.clearBelow).toBeUndefined();
    expect(parseProject(JSON.parse(JSON.stringify(p))).devices!.find((d) => d.id === dev.id)!.clearAbove).toBe(30);
  });

  test("never an error or a warning: info lines only (R35)", () => {
    const { project: p } = buildKs01(null);
    expect(checkProject(p).filter((f) => ROOM.test(f.message) || SPARE.test(f.message) || CLEAR.test(f.message)).every((f) => f.level === "info")).toBe(true);
  });

  test("the interface: the panel's figures in the Panel window (v0.9 E14; they were a surface's settings), Clear above and below on a device", () => {
    // A property list since v0.9 E855.
    expect(src("web/components/PanelWindow.svelte")).toContain("rows={ruleOfThumbRows(editor.project)}");
    expect(src("core/rulesrows.ts")).toContain('{ key: "trunkingRoom", label: "Room from trunking", unit: "mm"');
    // Two rows of its page's grid since v0.9 E415.
    for (const l of ['label: "Clear above"', 'label: "Clear below"']) expect(src("web/components/DeviceProps.svelte")).toContain(l);
  });
});
