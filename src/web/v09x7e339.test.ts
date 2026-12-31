/** v0.9 E339, E624, E648, E799: the network's views zoom with the wheel, both the one way, out to a tenth. */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";

const v = readFileSync(new URL("components/NetworkView.svelte", import.meta.url), "utf8");

describe("E339, E799: the network's concept and draft zoom alike", () => {
  test("the wheel zooms about the pointer, out to a tenth: the concept to twice its size, the draft to eight times what it prints at", () => {
    expect(v).toContain("use:wheelZoom use:dragPan bind:this={picEl} bind:clientWidth={picW}>");
    expect(v).toContain("const ZMIN = 0.1;");
    expect(v).toContain("const ZMAX = $derived(topoOn ? 2 : 8);");
    expect(v).toContain("zoomAbout(zoom * (e.deltaY < 0 ? 1.1 : 1 / 1.1), e.clientX, e.clientY);");
    expect(v).toContain('node.addEventListener("wheel", on, { passive: false });');
    expect(v).toMatch(/\.picture \{[^}]*overflow: auto;/);
  });
  test("the zoom bar at the foot of both, and not of the grid: how far, 100% (as it prints) and Fit", () => {
    const bar = v.slice(v.indexOf('{#if view !== "grid"}\n        <!-- Its zoom at its foot'), v.indexOf(">Fit</button>"));
    expect(bar).toContain("{Math.round(zoom * 100)}%");
    expect(bar).toContain("disabled={zoom <= ZMIN + 1e-6}");
    expect(bar).toContain('title={topoOn ? "Back to 100%" : "The size it prints at"}');
  });
  test("no refitting: the draft opens with its width in view, and keeps the zoom it's given; each view's place is kept", () => {
    expect(v).toContain("dzoom ?? Math.min(1, Math.max(ZMIN, (picW - 20) / paper(diagram.w)))");
    expect(v).toContain("if (picEl) left[view] = [picEl.scrollLeft, picEl.scrollTop];");
  });
});
