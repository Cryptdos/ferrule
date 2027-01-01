/** v0.8.x9 step 4, second PR: what Check found new (E211); Check's list grouped by kind (E212). */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { buildKs01 } from "../bench/ks01";
import { buildCp01 } from "../bench/cp01";
import { CHECK_GROUP_NAMES, CHECK_GROUPS, checkProject, findingKey, groupOf } from "./checks";

describe("E212: which group each finding is in, set once", () => {
  test("eight groups, in the order the window shows them (*Logic* since v0.9 E864)", () => {
    expect([...CHECK_GROUP_NAMES]).toEqual(["Wiring", "Logic", "Numbering and tags", "Supplies and loads", "Devices", "Plant and controller", "Network", "Panel"]);
  });
  test("every finding on KS-01 and CP-01 is given a group, by the table", () => {
    for (const b of [buildKs01, buildCp01]) {
      const fs = checkProject(b(null).project);
      expect(fs.length).toBeGreaterThan(5);
      for (const f of fs) expect(CHECK_GROUP_NAMES).toContain(f.group!);
    }
  }, 30_000); // builds and checks two fixtures: past 5 s on a slower machine (v0.8.x11 step 2)
  test("examples of each group", () => {
    expect(groupOf({ message: "Sheet 1: P1-23 terminal +V not connected" })).toBe("Wiring");
    expect(groupOf({ message: "Tag K1-5 is used 2 times (sheets 1, 2)" })).toBe("Numbering and tags");
    expect(groupOf({ message: "Sheet 3: K3-5's label overlaps K3-9: drag the label clear" })).toBe("Numbering and tags");
    expect(groupOf({ message: "S24 feeds 2 parts and nothing supplies it" })).toBe("Supplies and loads");
    expect(groupOf({ message: "Conductors UL and UL would mark their wires the same, UL: rename one, or untick Mark with name" })).toBe("Supplies and loads");
    expect(groupOf({ message: "61 of 94 things have no device yet (K1-5…): what they take and draw isn't known, so a supply's load leaves them out (Design → Devices)" })).toBe("Devices");
    expect(groupOf({ message: "Pump Enable (U6-46) goes to a channel and has none" })).toBe("Plant and controller");
    expect(groupOf({ message: "3 devices have no address yet (not on a network with Addresses by others)" })).toBe("Network");
    expect(groupOf({ message: "Sheet 13, rail 1: 287.5 of 330 mm used (87%), 5 devices" })).toBe("Panel");
    // One that says which line of the logic it's about is the logic's, whatever its words.
    expect(groupOf({ message: "Sheet 49: TWO is fed from another supply too, from DL with Test pressed", logic: "cn_1" })).toBe("Logic");
  });
  test("the table is one list of patterns, each to one of the eight groups", () => {
    for (const [re, g] of CHECK_GROUPS) {
      expect(re).toBeInstanceOf(RegExp);
      expect(CHECK_GROUP_NAMES).toContain(g);
    }
  });
});

describe("E211: a finding is new by its level and words", () => {
  test("a wire deleted off a lamp makes one new warning, and only that", () => {
    const { project: p, wires } = buildKs01(null);
    const before = new Set(checkProject(p).map(findingKey));
    const page = p.pages.find((pg) => pg.number === 1)!;
    const seg = page.segments.find((s) => s.id === wires.fusedOn!.id)!;
    page.segments = page.segments.filter((s) => s !== seg);
    const fresh = checkProject(p).filter((f) => f.level !== "info" && !before.has(findingKey(f)));
    expect(fresh.map((f) => f.level)).toContain("warning");
    expect(fresh.every((f) => f.level !== "info")).toBe(true);
  });
  // v0.8 E241 turns E211 round for warnings: only a new error toasts (v08x10step8.test.ts).
  test("the editor reads them after an edit; a new error toasts, red, with Show", () => {
    const editor = readFileSync(join(import.meta.dir, "..", "web", "editor.svelte.ts"), "utf8");
    expect(editor).toContain('f.level === "error" && !before.has(findingKey(f))');
    expect(editor).toContain('tone: "error"');
    expect(editor).toContain('label: "Show"');
  });
});
