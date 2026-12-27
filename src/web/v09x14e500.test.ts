import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";

// v0.9 E500: the Table opens wider where the screen has room (as drafted): 90% of the screen's width, never narrower than
// before (1100 px); once dragged, as dragged (E71). Found on 0.9.153: it opened at 1100 px on a wide screen.
const src = (f: string) => readFileSync(new URL(`./components/${f}`, import.meta.url), "utf8");

describe("v0.9 E500: the Table opens at 90% of the screen, never under 1100 px", () => {
  test("its window asks for 90% and 1100 px", () => {
    expect(src("EditorView.svelte")).toContain('<Modal title="Table" store="table" vw={90} width={1100}');
  });
  test("a window's share of the screen keeps its width as its least, and never more than the screen", () => {
    const m = src("Modal.svelte");
    expect(m).toContain("const cssW = $derived(vw ? `min(max(${vw}vw, ${width ?? 380}px), 96vw)` : `min(${w}px, 96vw)`);");
    // Dragged, it's as dragged (E71): its kept size wins.
    expect(m).toContain("style:width={size ? `min(${size.w}px, 100vw)` : cssW}");
  });
});
