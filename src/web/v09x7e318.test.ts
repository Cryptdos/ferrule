/** v0.9 E318: a compact plant list, and a wider bar to put it in. */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";

const src = (f: string) => readFileSync(new URL(`./components/${f}`, import.meta.url), "utf8");

describe("E318: the bar's edge drags; Compact", () => {
  test("the lists' edge drags, one width for every view, kept on this machine", () => {
    const d = src("DesignView.svelte");
    expect(d).toContain('const LIST_KEY = "ferrule.designList";');
    // Parts' grid a width of its own since v0.9 E473, dragged by the same edge.
    expect(d).toContain('<div class="design" style:--design-list="{listW}px" style:--parts-grid="{gridW}px">');
    expect(d).toContain('role="separator" aria-orientation="vertical"');
    expect(d).toContain('window.addEventListener("pointermove", move);');
    // Network has no list since v0.9 E648: its concept the whole width, *To add* over its left.
    for (const f of ["DesignView.svelte", "ControllerView.svelte"]) expect(src(f)).toContain("grid-template-columns: var(--design-list, 360px) minmax(0, 1fr);");
    expect(src("NetworkView.svelte")).not.toContain("var(--design-list");
  });
  test("two lines narrow, one line in named columns wide; no switch since v0.9 E428 (it was Compact, at the head)", () => {
    const s = src("PlantList.svelte");
    expect(s).not.toContain("compact: v.compact");
    // Laid out by the parent list since v0.9 E383, its columns named by the plant list; by its width alone since E428.
    const list = src("DesignList.svelte");
    expect(list).toContain('<div class="plist compact" class:shrink3={thirdShrinks}');
    expect(list).not.toContain("CompactSwitch");
    expect(s).toContain('columns={["Tag", "Description", "Points", ""]}');
    expect(list).toContain("{#each columns as c, i (i)}<span>{c}</span>{/each}");
    expect(list).toContain("@container (min-width: 560px)");
    expect(s).toContain('whatTitle: p.description || ""');
    // Its words plain, whatever they are (grey italic where worked out and not yet kept, v0.9 E296, till v0.9 E619): its
    // state said right of them where its shape has a pattern (v0.9 E620).
    expect(list).toContain('<span class="what" title={r.whatTitle ?? ""}>{r.what || "–"}</span>');
  });
  test("its badges in their IO type's colours", () => {
    const s = src("PlantList.svelte");
    expect(s).toContain('<span class="tb {b.kind.toLowerCase()}"');
    for (const k of ["ai", "di", "do", "ao"]) expect(s).toContain(`.tb.${k} {`);
  });
});
