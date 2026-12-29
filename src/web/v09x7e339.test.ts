/** v0.9 E339: the network diagram zooms with the wheel. */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";

const v = readFileSync(new URL("components/NetworkView.svelte", import.meta.url), "utf8");

describe("E339: the network diagram zooms with the wheel", () => {
  test("the wheel zooms round the pointer: the draft 1 to 8 times, the concept a tenth to twice (v0.9 E648); scrollbars and a drag move round it (v0.9 E624)", () => {
    expect(v).toContain('<div class="picture" class:topo={topoOn} class:spacing={space} use:wheelZoom use:dragPan bind:this={picEl}>');
    expect(v).toContain("const next = Math.min(8, Math.max(1, zoom * (e.deltaY < 0 ? 1.2 : 1 / 1.2)));");
    expect(v).toContain("const next = Math.min(2, Math.max(ZMIN, old * (e.deltaY < 0 ? 1.1 : 1 / 1.1)));");
    expect(v).toContain('node.addEventListener("wheel", on, { passive: false });');
    expect(v).toContain("node.scrollLeft += q.left + u * q.width - e.clientX;");
    expect(v).toContain('style:width="{zoom * 100}%" style:max-width="{980 * zoom}px"');
    expect(v).toMatch(/\.picture \{[^}]*overflow: auto;/);
  });
  test("no refitting: picking another network leaves the zoom as it is", () => {
    // Nothing sets the zoom but the wheel.
    expect(v.match(/\bzoom = (?!\$state)/g)).toEqual(["zoom = "]);
  });
});
