/** v0.8.x10 step 10b: To draw is a window, opened from Draft and Design; Draft's Plant window goes (E262). */
import { describe, expect, test } from "bun:test";
import { existsSync, readFileSync } from "node:fs";

const web = (p: string) => readFileSync(new URL(`../web/${p}`, import.meta.url), "utf8");
const bar = web("components/EditorView.svelte");

describe("E262: To draw, a window", () => {
  test("on Draft's row where Plant was (in Design, the plant list's chip since v0.8 E348); it tiles", () => {
    expect(bar.match(/label="To draw…" active=\{!!open\.todraw\} onclick=\{\(\) => toggle\("todraw"\)\}/g)?.length).toBe(1);
    expect(bar).not.toContain('<button class:active={!!open.todraw} onclick={() => toggle("todraw")}');
    expect(readFileSync(new URL("../web/components/PlantPage.svelte", import.meta.url), "utf8")).toContain("Place it in Draft →");
    // Wider since v0.9 E418: a list and a page.
    expect(bar).toContain('<Modal title="To draw" store="todraw" width={1180} away={editor.todrawAway} onclose={() => toggle("todraw")}>');
    expect(web("docking.svelte.ts")).toContain('export const DOCKABLE = ["todraw",');
  });
  test("it leaves Design's tabs; Draft's Plant window is gone", () => {
    expect(bar).not.toContain('editor.designView = "todraw"');
    expect(web("editor.svelte.ts")).toContain('designView: "equipment" | "parts" | "controller" | "network" = $state("equipment");');
    expect(existsSync(new URL("../web/components/PlantDialog.svelte", import.meta.url))).toBe(false);
    expect(bar).not.toContain('toggle("plant")');
  });
  test("it does all the Plant window did: not drawn first, then drawn, each placeable", () => {
    const td = web("components/ToDrawView.svelte");
    expect(td).toContain("startPlacing(editor, t.item)");
    expect(td).toContain("Place another view");
  });
});
