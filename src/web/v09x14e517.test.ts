import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";

// v0.9 E517: Check opens tall (as drafted). Found on 0.9.153: it opened as tall as its findings, so a heading opened
// meant dragging it longer or scrolling the page.
const src = (f: string) => readFileSync(new URL(`./components/${f}`, import.meta.url), "utf8");

describe("v0.9 E517: Check opens 85% of the screen tall", () => {
  test("its window opens at 85% of the screen's height, or what's under the bars (v0.9 E791), 960 px wide; once dragged, as dragged", () => {
    expect(src("ChecksDialog.svelte")).toContain('<Modal bind:this={win} title="Check" store="checks" width={960} vh={85} {onclose}>');
    const modal = src("Modal.svelte");
    expect(modal).toContain("style:height={size && !min ? `min(${size.h}px, 100vh)` : vh && !min ? `min(${vh}vh, 100vh - ${top0 + cascade + 8}px)` : undefined}");
    expect(modal).toContain("class:sized={(!!size || !!vh) && !min}");
  });
  test("its findings scroll inside it, its side list too", () => {
    const ck = src("ChecksDialog.svelte");
    expect(ck).toContain(".inline .main {\n    overflow: auto;\n    min-height: 0;\n  }");
  });
});
