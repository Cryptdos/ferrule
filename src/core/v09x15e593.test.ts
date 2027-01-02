import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { buildKs01 } from "../bench/ks01";
import { panelPlaceOf, sheetPlaceOf } from "./ga";
import { displayTag } from "./tags";
import { masterOf } from "./xref";

// v0.9 E593 (ruled 28 Dec 2026, 06:58, as drafted): go to it on the panel, go to it on the sheet, from Properties. Found:
// Draft's Properties linked a part's device, coil, lamp and other end, but not its place on the panel; Panel's had its
// references in a collection alone.
const { project } = buildKs01(null);
const els = project.pages.filter((p) => !p.ga).flatMap((p) => p.elements.map((el) => ({ el, page: p })));
const byTag = (t: string) => els.find((x) => displayTag(x.el, project) === t)!.el;
const src = (f: string) => readFileSync(new URL(`../web/components/${f}`, import.meta.url), "utf8");

describe("v0.9 E593: on the panel, from Draft", () => {
  test("a lamp placed on the door: its item and the door named", () => {
    const at = panelPlaceOf(project, byTag("P1-23"))!;
    expect(at.where).toBe("Door");
    const item = project.pages.find((p) => p.id === at.page)!.gaItems!.find((i) => i.id === at.item)!;
    expect(item.refs).toContain(byTag("P1-23").id);
  });
  test("a backplate named by its compartment where there's more than one", () => {
    const iso = els.find((x) => x.el.symbol === "isolator" && panelPlaceOf(project, x.el)?.where.startsWith("Backplate"))!;
    expect(panelPlaceOf(project, iso.el)!.where).toMatch(/^Backplate C\d$/);
  });
  test("a contact's is its coil's", () => {
    const c = els.find((x) => x.el.symbol === "contact" && masterOf(project, x.el) && panelPlaceOf(project, masterOf(project, x.el)!.el))!;
    expect(panelPlaceOf(project, c.el, masterOf(project, c.el)!.el)).toEqual(panelPlaceOf(project, masterOf(project, c.el)!.el)!);
  });
  test("not placed, null (Not on the panel, with Place parts…); nothing of it placed on a panel, undefined", () => {
    const unplaced = els.find((x) => x.el.symbol === "lamp" && panelPlaceOf(project, x.el) === null);
    expect(unplaced).toBeDefined();
    expect(panelPlaceOf(project, els.find((x) => x.el.symbol === "text")!.el)).toBeUndefined();
    const field = els.find((x) => x.el.symbol === "plant-view" && !project.plant.find((p) => p.id === x.el.params.plant)?.inPanel && !project.plant.find((p) => p.id === x.el.params.plant)?.module)!;
    expect(panelPlaceOf(project, field.el)).toBeUndefined();
  });
  test("its line at the top of Draft's Properties: the link, or Not on the panel and Place parts…", () => {
    const p = src("Props.svelte");
    expect(p).toContain("On the panel: {panelPlace.where.replace(/^./, (m) => m.toLowerCase())} ↗</button>");
    expect(p).toContain('onclick={() => editor.goTo(panelPlace.item)}');
    expect(p).toContain('<span class="hint">Not on the panel</span><button type="button" class="link" title="Open Panel with Place parts, to place it" onclick={() => editor.placeParts()}>Place parts…</button>');
    // The editor's own, as Check's Show of what isn't placed opens it too (v0.9 E929).
    expect(src("../editor.svelte.ts")).toContain('this.openWindow("place");');
  });
});

describe("v0.9 E593: on the sheet, from Panel", () => {
  test("its first part's sheet and column", () => {
    const at = panelPlaceOf(project, byTag("P1-23"))!;
    const item = project.pages.find((p) => p.id === at.page)!.gaItems!.find((i) => i.id === at.item)!;
    expect(sheetPlaceOf(project, item)).toEqual({ el: byTag("P1-23").id, sheet: 1, column: 23 });
  });
  test("a plant in the panel or a module, its first view's", () => {
    const item = project.pages.flatMap((p) => p.gaItems ?? []).find((i) => i.module && !(i.refs ?? []).length)!;
    const at = sheetPlaceOf(project, item)!;
    expect(els.find((x) => x.el.id === at.el)!.el.params.plant).toBe(item.module!);
  });
  test("its line at the top of Panel's Properties, Draft opened on it; the references' collection as it was", () => {
    const g = src("GaProps.svelte");
    expect(g).toContain("On the sheet: sheet {onSheet.sheet}, column {onSheet.column} ↗</button>");
    expect(g).toContain('onclick={() => editor.goTo(onSheet.el)}');
    expect(g).toContain('label: "On the schematic",');
  });
});
