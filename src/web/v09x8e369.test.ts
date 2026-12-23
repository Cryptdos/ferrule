import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";

const g = readFileSync(new URL("./components/GaLayer.svelte", import.meta.url), "utf8");

describe("v0.9 E369: a cam switch drawn as itself on a layout", () => {
  test("on the door's front its square plate, its words round it and its lever, no bezel or round button", () => {
    expect(g).toContain('<rect class="camplate" {x} {y} width={w} height={h} />');
    expect(g).toContain("{#if !camOf(it)}<circle class=\"button\"");
    expect(g).toMatch(/\{#if camOf\(it\)\}\s*<!-- Its lever on its hub/);
  });
  test("inside, its body alone, square at its size", () => {
    expect(g).toContain('<rect class="behind" x={cx - u(cam.w) / 2} y={cy - u(cam.h) / 2} width={u(cam.w)} height={u(cam.h)} />');
  });
});
