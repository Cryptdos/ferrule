import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { fitViewScale, fitZoom, isView } from "../core/ga";
import { newProject, type Page, type Project } from "../core/model";
import { addGaItem, addLayoutSheet, ensurePanel } from "../core/ops";

// v0.9 E535 (as drafted, ruled 26 Dec 2026, 23:33 on mock-up 06 and 23:43 on mock-up 06b): Annotate's views and details
// placed from one window, *Place views and details…*, laid out as the Panel and Devices windows; the browser's *Views* and
// *Details* go (turning round v0.9 E119's *a layout's views from the browser's Views*).
const web = (f: string) => readFileSync(join(import.meta.dir, "components", f), "utf8");
const win = web("PlaceViewsDialog.svelte");
const face = (p: Project, view: string): Page => p.pages.find((x) => x.surface && x.ga?.view === view)!;

describe("v0.9 E535: Annotate's views and details placed from one window", () => {
  test("Annotate's bar: Place views and details… on a layout sheet, opening its window there; Place parts on the panel", () => {
    const ev = web("EditorView.svelte");
    expect(ev).toContain('label="Place views and details…" active={!!open.place}');
    expect(ev).not.toContain('label="Place detail…"');
    expect(ev).toContain('{:else if name === "place" && editor.page.ga?.view === "detail" && !editor.page.surface}');
    expect(ev).toContain("<PlaceViewsDialog {editor} onclose=");
    expect(win).toContain('<Modal bind:this={win} title="Place views and details"');
  });
  test("a list at its left: Views, each surface and where it's shown, then Details, each folding as it opens (P24)", () => {
    expect(win).toContain('{ key: "views" as const, name: "Views", sub: "each surface whole"');
    expect(win).toContain('{ key: "details" as const, name: "Details", sub: "a part drawn bigger"');
    expect(win).toContain('let opened: ("views" | "details")[] = $state([]);');
    // The fold button since v0.9 E583.
    expect(win).toContain("<FoldAllButton expands={allFolded}");
    // One not shown yet in amber.
    expect(win).toContain('<span class="pt-ssub" class:amber={!r.shown}>');
    expect(win).toContain('(!r.shown ? "Not shown yet"');
  });
  test("the one picked at its right: its picture, its scale before it's placed, Rotate, where it's shown, Place on this sheet", () => {
    expect(win).toContain("<Sheet {project} page={preview.pg} />");
    expect(win).toContain("ch?.zoom ?? 1 / fitViewScale(project, s, turned)");
    expect(win).toContain('title="The largest scale it fits a layout sheet at">Fit</button>');
    expect(win).toContain('{row.turned ? "Turned" : "Rotate"}</button>');
    expect(win).toContain('>Show ↗</button>');
    expect(win).toContain('"Place on this sheet"');
    expect(win).toContain("or drag it from the list onto the sheet");
  });
  test("a row dragged onto the sheet places it where it's let go; a click on the sheet places what's picked up", () => {
    expect(win).toContain("editor.placeDrag = placeOf(r);");
    const cv = web("Canvas.svelte");
    expect(cv).toContain('const takesFrame = () => (editor.placeDrag && page.ga?.view === "detail" && !page.surface ? editor.placeDrag : null);');
    expect(cv).toContain("placeFrameAt(fr, sheetToGa(frame, toUnits(e)));");
    expect(cv).toContain("if (pl.detail || pl.surface) {");
    expect(cv).toContain('...(pl.surface ? { surface: pl.surface } : { detail: pl.detail })');
  });
  test("what it places is a view's frame at the scale picked, or a detail's at the largest that fits", () => {
    const p: Project = newProject("t");
    ensurePanel(p);
    const sheet = addLayoutSheet(p, "Layout");
    const plate = face(p, "backplate");
    const n = fitViewScale(p, plate);
    const v = addGaItem(p, sheet.id, { kind: "frame", surface: plate.id, x: 0, y: 0, w: 1, h: 1, zoom: 1 / n });
    expect(isView(v)).toBe(true);
    expect(v.zoom).toBeCloseTo(1 / n, 9);
    const d = addGaItem(p, plate.id, { kind: "detail", x: 10, y: 10, w: 100, h: 60 });
    // 100 × 60 mm at 2:1 fits a layout sheet, its caption under it: the largest there is.
    expect(fitZoom(d.w, d.h)).toBe(2);
  });
  test("the browser's Views and Details went; Place parts holds the panel's parts alone", () => {
    const panel = web("GaPanel.svelte");
    expect(panel).not.toContain(">Place view</button>");
    expect(panel).not.toContain('<div class="title">Details</div>');
    const pp = web("PlacePartsDialog.svelte");
    expect(pp).toContain('title="Place parts"');
    expect(pp).not.toContain("Not shown yet");
  });
});
