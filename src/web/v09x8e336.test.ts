/** v0.9.x8 PR 2: *Show* clears a filter that's hiding its row, saying so (E336, ruled 22 Dec 2026 on 0.9.123). */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";

const read = (f: string) => readFileSync(`src/web/components/${f}`, "utf8");

describe("v0.9 E336: Show always shows what it picks", () => {
  test("Equipment and Parts clear their chip and their find, the controller's and Network's list their *Check*, each saying so", () => {
    expect(read("PlantList.svelte")).toMatch(/if \(it && !passes\(it\) && \(filter \|\| q\.trim\(\)\)\) \{\s*filter = "";\s*q = "";\s*editor\.flash\(`Filter cleared to show \$\{plantLabel\(it\)\}`\);/);
    expect(read("DevicesView.svelte")).toMatch(/if \(row && !rows\.includes\(row\) && \(filter \|\| q\.trim\(\)\)\) \{\s*filter = "";\s*q = "";\s*editor\.flash\(`Filter cleared to show/);
    expect(read("ControllerView.svelte")).toMatch(/if \(m && onlyCheck && !flags\.has\(m\.id\)\) \{\s*onlyCheck = false;\s*editor\.flash\(/);
    // Network has no list since v0.9 E648: Check's marks are on the concept's cards, nothing hidden to show.
    expect(read("NetworkView.svelte")).not.toContain("onlyCheck");
  });
});
