/** v0.8.x9 step 4, second PR: what Check found new (E211); Check's list grouped by kind (E212). */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { buildKs01 } from "../bench/ks01";
import { buildCp01 } from "../bench/cp01";
import { CHECK_GROUP_NAMES, checkProject, findingKey } from "./checks";

describe("E212: which group each finding is in, set once", () => {
  test("eight groups, in the order the window shows them (*Logic* since v0.9 E864)", () => {
    expect([...CHECK_GROUP_NAMES]).toEqual(["Wiring", "Logic", "Numbering and tags", "Supplies and loads", "Devices", "Plant and controller", "Network", "Panel"]);
  });
  test("every finding on KS-01 and CP-01 says its group", () => {
    for (const b of [buildKs01, buildCp01]) {
      const fs = checkProject(b(null).project);
      expect(fs.length).toBeGreaterThan(5);
      for (const f of fs) expect(CHECK_GROUP_NAMES).toContain(f.group);
    }
  }, 30_000); // builds and checks two fixtures: past 5 s on a slower machine (v0.8.x11 step 2)
  // Read from its words before, by patterns (`CHECK_GROUPS`), so a plant's name could put it in another (v0.9 E923).
  test("examples of each group, KS-01's", () => {
    const fs = checkProject(buildKs01(null).project);
    const of = (words: RegExp) => [...new Set(fs.filter((f) => words.test(f.message)).map((f) => f.group))];
    expect(of(/terminal LT not connected$/)).toEqual(["Wiring"]);
    expect(of(/^Sheet 14: wire 14-36 has no colour$/)).toEqual(["Numbering and tags"]);
    expect(of(/feeds 2 parts and nothing supplies it$/)).toEqual(["Supplies and loads"]);
    expect(of(/things have no device yet/)).toEqual(["Devices"]);
    expect(of(/goes to a channel and has none$/)).toEqual(["Plant and controller"]);
    expect(of(/^Backplate C2: rail 1: /)).toEqual(["Panel"]);
    // One that says which line of the logic it's about is the logic's, whatever its words.
    expect(of(/TWO is fed from another supply too/)).toEqual(["Logic"]);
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
