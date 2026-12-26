/** v0.8.x13 step 11: Place parts is laid out, and behaves, as the Devices window (E315). */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const src = (f: string) => readFileSync(join(import.meta.dir, f), "utf8");

describe("E315: one list for Place parts and the Devices window", () => {
  const place = src("components/PlacePartsDialog.svelte");
  const devices = src("components/DevicesWindow.svelte");
  const list = src("components/GroupedList.svelte");
  test("both draw their rows through GroupedList", () => {
    expect(place).toContain("<GroupedList groups={listGroups}");
    // The Devices window's on the parent list since v0.9 E415.
    expect(devices).toContain("<DesignList");
    // The table and the kind chips are gone from Place parts: its kinds are its headings; its chips its filters (v0.9 E458).
    expect(place).not.toContain('<table class="parts">');
    expect(place).not.toContain("{#each kinds as k (k)}");
  });
  test("a search, then its filters as chips with counts and its order (v0.9 E458: three drop-downs before)", () => {
    expect(place).not.toContain('<option value="*">Every kind</option>');
    expect(place).toContain("`Left to place ${counts.left}`");
    expect(place).toContain('<option value="tag">By tag</option>');
  });
  test("placed parts stay listed under All, ticked; the picked one and the next said at the right", () => {
    expect(place).toContain('side: "placed ✓", done: true');
    expect(place).toContain('{ text: "picked up", tone: "picked" }');
    expect(place).toContain('{ text: "next with Alt", tone: "next" }');
    // Alt's next skips what's placed.
    expect(place).toContain("listed.slice(i + 1).find((c) => leftKeys.has(key(c)))");
  });
  test("its device a cell (v0.9 E458; a chip before), amber with none; the foot says what's picked up and what Alt picks up next", () => {
    expect(place).toContain('{ key: "dev", text: "no device", unset: true }');
    expect(place).toContain("Alt+click places it and picks up ${nextRow.label}.");
    expect(list).toContain('<span class="cell" class:unset={c.unset}');
  });
  test("it docks as Devices does", () => {
    expect(src("docking.svelte.ts")).toMatch(/DOCKABLE = \[[^\]]*"place"[^\]]*"devices"/);
  });
});
