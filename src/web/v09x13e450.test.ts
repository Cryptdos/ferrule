import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { KEYS } from "./keys";

// v0.9 E450: Shift-click picks a range in the table (ruled 16:54, on mock-up 05). Found on 0.9.145: Shift and Ctrl both
// added one row. Tried in the app: row 6 clicked, row 8 Shift-clicked, three blocks picked and *Jumper · 3 rows* lit.
const win = readFileSync(new URL("./components/TerminalsWindow.svelte", import.meta.url), "utf8");

describe("v0.9 E450: Shift-click picks a range", () => {
  test("Shift-click picks every row from the last clicked; Ctrl-click adds a row or takes it away", () => {
    expect(KEYS.find((k) => k.id === "strip-pick-run")).toMatchObject({ key: "Shift+click", mods: ["shift"] });
    expect(KEYS.find((k) => k.id === "strip-pick-add")).toMatchObject({ key: "Ctrl+click", mods: ["ctrl"] });
    expect(win).toContain('if (e && held(e, "strip-pick-run") && a >= 0 && z >= 0) {');
    expect(win).toContain("const run = [...new Set(rows.slice(Math.min(a, z), Math.max(a, z) + 1).map(pieceOf).filter((x): x is string => !!x))];");
    expect(win).toContain("pickAnchor = r.key;");
  });
  test("on a level's row, that level on each block of the run that has it, for J", () => {
    expect(win).toContain("pickedLevels = lv === undefined ? {} : Object.fromEntries(run.filter((id) => (blocks.find((b) => b.id === id)?.levels.length ?? 0) > lv).map((id) => [id, lv]));");
  });
});
