/** v0.9 E337: Design's lists worked from the keyboard. */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { KEYS } from "./keys";
import { listKeyRows } from "./listkeys";

const src = (f: string) => readFileSync(new URL(f, import.meta.url), "utf8");

describe("E337: a list is one Tab stop, worked by its keys", () => {
  test("the four lists take the keys", () => {
    // Network has no list since v0.9 E648.
    for (const [f, name] of [["ControllerView", "Modules"]])
      expect(src(`./components/${f}.svelte`)).toMatch(new RegExp(`<div class="scroll( compact)?" use:listKeys=\\{\\{ editor, name: "${name}" \\}\\}`));
    // Equipment's and Parts' through their one parent list (v0.9 E383), each naming itself.
    expect(src("./components/DesignList.svelte")).toContain('<div class="scroll" use:listKeys={{ editor, name }}');
    expect(src("./components/PlantList.svelte")).toContain('name="Plant"');
    expect(src("./components/DevicesView.svelte")).toContain('name="Parts"');
    // Its rows stay out of Tab's way: the list is the one stop.
    expect(src("./components/ControllerView.svelte").includes('class="pt"\n          role="button"\n          tabindex="0"')).toBe(false);
  });
  test("↑ ↓ Home End move; Space ticks; Shift with an arrow a range; Enter its set-up; ← → fold a header", () => {
    const k = src("./listkeys.ts");
    for (const key of ['case "ArrowDown":', 'case "ArrowUp":', 'case "Home":', 'case "End":', 'case " ":', 'case "Enter":', 'case "ArrowLeft":', 'case "ArrowRight":']) expect(k.includes(key)).toBe(true);
    expect(k.includes("click(row, { ctrlKey: true })")).toBe(true);
    expect(k.includes("range ? { shiftKey: true } : {}")).toBe(true);
    expect(k.includes('startsWith("Set up")')).toBe(true);
  });
  test("its keys are rows of their own (R41), shown in the bottom bar while it holds the keyboard", () => {
    expect(listKeyRows().map((r) => r.id)).toEqual(["list-tick", "list-range", "list-move", "list-open", "list-fold"]);
    expect((KEYS as readonly { on: readonly string[] }[]).filter((r) => r.on.includes("design-list")).length).toBe(5);
    expect(src("./components/EditorView.svelte").includes('{:else if (bench !== "design" || editor.bar?.list) && editor.bar?.rows.length}')).toBe(true);
    expect(src("./style.css").includes(".klist:focus-visible .kat {")).toBe(true);
  });
});
