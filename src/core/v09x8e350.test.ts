/** v0.9.x8 PR 1: *Names* on Simulate's bar while it shows the panel (E350). */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";

describe("v0.9 E350", () => {
  test("Simulate's bar has *Names* while it's showing the panel, the same setting as Panel's", () => {
    const s = readFileSync("src/web/components/EditorView.svelte", "utf8");
    expect(s).toMatch(/\{#if bench === "live" && editor\.page\.surface\}\s*<!--[^>]*-->\s*<button class="icon" class:active=\{editor\.gaNames\} onclick=\{\(\) => \{ editor\.gaNames = !editor\.gaNames; saveGaNames\(editor\); \}\}/);
    // The canvas draws names wherever the sheet's a panel's, whatever the bench.
    expect(readFileSync("src/web/components/Canvas.svelte", "utf8")).toContain("gaNames={editor.gaNames && !!page.ga}");
  });
});
