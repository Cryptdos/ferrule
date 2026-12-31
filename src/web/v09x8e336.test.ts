/** v0.9.x8 PR 2: *Show* clears a filter that's hiding its row, saying so (E336, ruled 22 Dec 2026 on 0.9.123). */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";

const read = (f: string) => readFileSync(`src/web/components/${f}`, "utf8");

describe("v0.9 E336: Show always shows what it picks", () => {
  test("Equipment, Parts and Network clear their quick filters, and every grid its columns' own, each saying so", () => {
    expect(read("PlantSheet.svelte")).toContain("quick = [];\n    editor.flash(`Filter cleared to show ${plantLabel(it)}`);");
    expect(read("PlantGrid.svelte")).toContain("if (!shown.has(r.id)) onhidden?.(it);");
    expect(read("NetSheet.svelte")).toContain('editor.flash("Filter cleared to show it");');
    // A column's own filter too, in every grid.
    expect(read("DataGrid.svelte")).toMatch(/export function pickRow\(id: string, sameCol = false\) \{\s*unhide\(\[id\]\);/);
    expect(read("DevicesView.svelte")).toMatch(/if \(row && !rows\.includes\(row\) && quick\.length\) \{\s*quick = \[\];\s*editor\.flash\(`Filter cleared to show/);
    // Network has no list since v0.9 E648: Check's marks are on the concept's cards, nothing hidden to show.
    expect(read("NetworkView.svelte")).not.toContain("onlyCheck");
  });
});
