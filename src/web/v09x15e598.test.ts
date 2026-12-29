import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";

// v0.9 E598 (ruled 28 Dec 2026, 23:58, as drafted): a plant's page goes to where it's drawn. Its head gets Parts' page's
// *Go to it on the drawing*, the same icon: Draft opens on its view, picked and in view. Drawn on more than one sheet, its
// line says *drawn on sheets 3, 5*, each number going to its view there, the icon to the first. Not drawn, the icon is
// greyed and the line keeps *Place it in Draft →*.
const page = readFileSync(join(import.meta.dir, "components", "PlantPage.svelte"), "utf8");

describe("v0.9 E598: a plant's page goes to where it's drawn", () => {
  test("its head's ↗, as Parts' page's, to its first view; greyed, not drawn", () => {
    expect(page).toContain('<button class="icon" aria-label="Go to it on the drawing" title={views.length ? "Go to it on the drawing" : "Not drawn: Place it in Draft →, on its line"} disabled={!views.length} onclick={() => views[0] && editor.goTo(views[0].el.id)}><Icon name="goTo" /></button>');
    expect(page).toContain("const views = $derived(plant ? viewsOf(editor.project, plant.id) : []);");
  });
  test("drawn on more than one sheet, each sheet's number goes to its view there", () => {
    expect(page).toContain("{#if drawnAt.length > 1} · drawn on sheets {#each drawnAt as v, i (v.page.id)}");
    expect(page).toContain('<button class="link sheetno" onclick={() => editor.goTo(v.el.id)} title="Go to it on sheet {v.page.number}">{v.page.number}</button>');
  });
  test("not drawn, its line keeps Place it in Draft →", () => {
    expect(page).toContain(">Place it in Draft →</button>");
  });
});
