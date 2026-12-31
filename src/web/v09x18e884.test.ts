/** v0.9 E884: in Simulate the 3D view's walls are solid till the slider's moved there, and as they were left out of it. */
import { describe, expect, it } from "bun:test";
import { readFileSync } from "node:fs";
import { newView3d, wallsKey } from "./view3d";

describe("the 3D view's walls in Simulate (v0.9 E884)", () => {
  it("are solid as it starts, and seen through out of it", () => {
    const v = newView3d();
    expect(v[wallsKey(true)]).toBe(1);
    expect(v[wallsKey(false)]).toBe(0.15);
  });
  it("are each kept as they were left", () => {
    const v = newView3d();
    v[wallsKey(false)] = 0.4;
    v[wallsKey(true)] = 0.7;
    expect([v[wallsKey(false)], v[wallsKey(true)], v[wallsKey(false)]]).toEqual([0.4, 0.7, 0.4]);
  });
  it("are what the window's slider sets and its scene takes", () => {
    const src = readFileSync(new URL("./components/Panel3dWindow.svelte", import.meta.url), "utf8");
    expect(src).toContain("scene?.setWalls(view[walls])");
    expect(src).toContain("bind:value={view[walls]}");
  });
});
