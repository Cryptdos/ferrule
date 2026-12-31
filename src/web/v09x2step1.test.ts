import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { keepPlace, placeOf } from "./places";
import { EDGES } from "./sizing";

const read = (f: string) => readFileSync(new URL(f, import.meta.url), "utf8");

describe("v0.9 E71: every window sized by dragging its edges", () => {
  const m = read("components/Modal.svelte");
  test("a floating window has a grip on each edge and corner; a tiled one has none", () => {
    expect(EDGES).toEqual(["n", "s", "e", "w", "ne", "nw", "se", "sw"]);
    expect(m).toContain('<div class="grip {edge}" aria-hidden="true" onpointerdown={(e) => sizeDown(e, edge)}');
    // The grips are in the floating window's branch, after its body: a docked window is its tile's size.
    const docked = m.indexOf("{#if docked}");
    const floating = m.indexOf("{:else}", docked);
    expect(m.indexOf('class="grip {edge}"')).toBeGreaterThan(floating);
    for (const c of ["ns-resize", "ew-resize", "nesw-resize", "nwse-resize"]) expect(m).toContain(`cursor: ${c};`);
  });
  test("it's held above its least size and within the screen", () => {
    // How is `sizing.ts` since v0.9 E146, tested there (v09x4step2.test.ts).
    expect(m).toContain("sizedBy(s.edge, s, e.clientX - s.cx, e.clientY - s.cy, { w: window.innerWidth, h: window.innerHeight })");
  });
  test("its size is kept as its place is, and given back when it opens again", () => {
    expect(m).toContain("keepPlace(KEY, { ...(pos ?? {}), min, ...(size ?? {}) });");
    expect(m).toContain("saved?.w && saved?.h ? { w: saved.w, h: saved.h } : null");
    keepPlace("win.test-e71", { x: 10, y: 20, min: false, w: 640, h: 300 });
    expect(placeOf("win.test-e71")).toEqual({ x: 10, y: 20, min: false, w: 640, h: 300 });
  });
  test("once sized its body fills it and scrolls; folded away it's its bar alone", () => {
    // Or a share of the screen's height to open at, where a window asks for one (v0.9 E517: Check's 85%).
    expect(m).toContain("style:height={size && !min ? `min(${size.h}px, 100vh)` : vh && !min ? `min(${vh}vh, 100vh - ${top0 + cascade + 8}px)` : undefined}");
    expect(m).toMatch(/\.window\.sized \.body \{\s+flex: 1 1 auto;/);
  });
  test("the 3D view grows with its window", () => {
    expect(read("components/Panel3dWindow.svelte")).toMatch(/\.view \{\s+(position: relative;\s+)?height: 560px;\s+flex: 1 1 auto;\s+min-height: 200px;/);
  });
});

describe("v0.9 E66: Check's window wide enough to read", () => {
  test("Check opens at 960 px; Expectations, a grid since v0.9 E810, wider", () => {
    // Its window held, to fold it when a finding's ↗ goes to the drawing, since v0.9 E527.
    expect(read("components/ChecksDialog.svelte")).toContain('<Modal bind:this={win} title="Check" store="checks" width={960} vh={85} {onclose}>');
    expect(read("components/ExpectationsDialog.svelte")).toContain("width={1440}");
  });
});
