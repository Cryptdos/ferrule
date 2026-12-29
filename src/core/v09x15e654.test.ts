// v0.9 E654: a paste in the network grid as every grid's: cells into the cells it's pasted on, a whole row as a new row
// through the network sheet's review, its tag shown taken with the next offered, equipment coming in as equipment.
import { describe, expect, test } from "bun:test";
import { deviceCols, gridPasteSheet, nextNameFree, nextTagFree, type NCol } from "./netgrid";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { readNetworkFile } from "./importnetworks";
import { newProject } from "./model";

describe("v0.9 E654: a whole row pasted wherever the cursor is", () => {
  const shown = deviceCols(newProject("t")).map((c) => c.key).filter((k) => k !== "network") as NCol[];
  // A row copied whole (picked by its number): every cell of it, in the table's order.
  const cells: Partial<Record<NCol, string>> = { from: "Design only", description: "Display, reception", tag: "DSP-01", kind: "Device", on: "straight in", ul: "1 UL", device: "Touchscreen, seven inch" };
  const row = shown.map((c) => cells[c] ?? "").join("\t");

  test("pasted on its Device cell, it's read from its first column: its tag and description, on the cursor's network", () => {
    // Before: laid out from the Device cell, its last column, only its first cell landed (in Device) and the rest fell off.
    const got = gridPasteSheet(shown, row, "device", "BMS network");
    expect(got.whole).toBe(true);
    const read = readNetworkFile(got.sheet);
    expect(read.rows.map((r) => [r.network, r.tag, r.description])).toEqual([["BMS network", "DSP-01", "Display, reception"]]);
    // What the sheet can't say comes with it, by its line.
    expect(Object.values(got.meta)).toEqual([{ kind: "Device", device: "Touchscreen, seven inch", description: "Display, reception" }]);
  });
});

describe("v0.9 E654: cells into cells; a taken tag offered the next, never put in; equipment as equipment", () => {
  const shown = deviceCols(newProject("t")).map((c) => c.key).filter((k) => k !== "network") as NCol[];
  test("cells copied (not whole rows) aren't rows: they go into the cells from the one picked", () => {
    const got = gridPasteSheet(shown, "DSP-07\tDisplay, lobby", "tag", "BMS network");
    expect(got.whole).toBe(false);
  });
  test("the next tag counted on from a taken one, its digits' width kept; the next name for equipment", () => {
    expect(nextTagFree(new Set(["DSP-01", "DSP-02"]), "DSP-01")).toBe("DSP-03");
    expect(nextTagFree(new Set(["AHU"]), "AHU")).toBe("AHU-2");
    expect(nextNameFree(new Set(["switch 1", "switch 2"]), "Switch 1")).toBe("Switch 3");
  });
  test("the review: a whole row's taken tag a problem with Use the next; equipment made as equipment, after the cursor's row", () => {
    const v = readFileSync(join(import.meta.dir, "../web/components/NetPasteReview.svelte"), "utf8");
    expect(v).toContain("what: `${tag} is in the project already: give it a tag of its own`, fixes: next ? [{ label: `Use ${next}`, col: \"tag\", value: next }] : []");
    expect(v).toContain("const it = addEquipment(p, ek);");
    expect(v).toContain("p.plant.splice(i < 0 ? p.plant.length : i + 1, 0, ...added);");
    const g = readFileSync(join(import.meta.dir, "../web/components/NetworkGrid.svelte"), "utf8");
    expect(g).toContain("const got = gridPasteSheet(shown, text, at.col as NCol, net.name);");
    expect(g).toContain("paste = { read, where: net.name, ...(got.whole ? { asNew: true, meta: got.meta, ...(r?.plant ? { after: r.plant } : {}) } : {}) };");
  });
});
