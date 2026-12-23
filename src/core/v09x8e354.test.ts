/** v0.9.x8 PR 1: the 3D view drawn again at once, after a new size or a fold (E354). */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";

describe("v0.9 E354", () => {
  test("a new size draws the picture in the same step, never leaving a blank frame till the next", () => {
    const s = readFileSync("src/web/scene3d.ts", "utf8");
    expect(s).toMatch(/private size\(\): void \{[\s\S]*?this\.renderer\.setSize\(w, h\);[\s\S]*?this\.renderer\.render\(this\.scene, this\.camera\);[\s\S]*?\}/);
  });
  test("a window folded and opened again: its picture moves into the new box, its size followed there", () => {
    const s = readFileSync("src/web/scene3d.ts", "utf8");
    expect(s).toMatch(/moveTo\(host: HTMLElement\): void \{[\s\S]*?this\.ro\?\.disconnect\(\);[\s\S]*?host\.appendChild\(this\.renderer\.domElement\);[\s\S]*?this\.ro\?\.observe\(host\);[\s\S]*?this\.size\(\);/);
    const w = readFileSync("src/web/components/Panel3dWindow.svelte", "utf8");
    expect(w).toContain("if (host && scene) scene.moveTo(host);");
    // Modal still drops a folded window's body: the new box is the one that's moved into.
    expect(readFileSync("src/web/components/Modal.svelte", "utf8")).toContain("{#if !min}");
  });
});
