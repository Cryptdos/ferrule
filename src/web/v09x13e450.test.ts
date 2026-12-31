import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { KEYS } from "./keys";

// v0.9 E450: Shift-click picks a range in the table (ruled 16:54, on mock-up 05). Found on 0.9.145: Shift and Ctrl both
// added one row. Tried in the app: row 6 clicked, row 8 Shift-clicked, three blocks picked and *Jumper · 3 rows* lit.
// The grid's own range since v0.9 E774, as in every other.
const table = readFileSync(new URL("./components/TermTable.svelte", import.meta.url), "utf8");

describe("v0.9 E450: Shift-click picks a range", () => {
  test("Shift-click picks every row from the last clicked; Ctrl-click adds a row or takes it away", () => {
    expect(KEYS.find((k) => k.id === "strip-pick-run")).toMatchObject({ key: "Shift+click", mods: ["shift"] });
    expect(KEYS.find((k) => k.id === "strip-pick-add")).toMatchObject({ key: "Ctrl+click", mods: ["ctrl"] });
    expect(table).toContain("const ids = piecesOf(p.rows.map((x) => x.row));");
  });
  test("on a level's row, that level on each block picked, for J", () => {
    expect(table).toContain("onpicked(ids, Object.fromEntries(rs.filter((r) => r.block && r.level !== undefined).map((r) => [r.block!, r.level!])));");
  });
});
