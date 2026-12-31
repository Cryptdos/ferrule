import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { buildKs01 } from "../bench/ks01";
import { CAPTION_MM, detailSpace, fitViewScale, isView, plateRect, syncSurfaceScales, viewRect } from "./ga";
import { newProject, type Page, type Project } from "./model";
import { addLayoutSheet, deleteGaItems, ensurePanel, lockSurface, movePage, placeSurface, placeView, setGaSettings, updateGaItem } from "./ops";

// v0.9 E534 (as drafted, ruled 23:33 on mock-ups 05 and 06): Panel's Properties button goes, turning round v0.9 E97; a
// backplate's own plate to the Panel window's Enclosure page, its generic sizes to Rules of thumb; *Scale on paper* goes,
// turning round v0.9 E12's *a surface's scale is its notes' and the views' of it*: a view's scale is chosen as it's
// placed, the largest that fits to start, and a surface's own labels are sized for its first view's scale.
const web = (f: string) => readFileSync(new URL(`../web/components/${f}`, import.meta.url), "utf8");
const face = (p: Project, view: string): Page => p.pages.find((x) => x.surface && x.ga?.view === view)!;
function setUp() {
  const p: Project = newProject("t");
  ensurePanel(p);
  return p;
}

describe("v0.9 E534: a surface's labels follow its first view; a view's scale chosen as it's placed", () => {
  test("a view placed with no scale starts at the largest that fits a layout sheet, its caption under it", () => {
    const p = setUp();
    const plate = face(p, "backplate");
    const n = fitViewScale(p, plate);
    const v = placeView(p, addLayoutSheet(p, "Layout").id, plate.id);
    expect(v.zoom).toBeCloseTo(1 / n, 9);
    const r = viewRect(p, plate);
    const s = detailSpace();
    expect(r.w / n).toBeLessThanOrEqual(s.w - 10);
    expect(r.h / n + CAPTION_MM).toBeLessThanOrEqual(s.h - 10);
  });
  test("a surface's scale is its first view's, in sheet order: placed, changed, the sheets moved, a view deleted", () => {
    const p = setUp();
    const plate = face(p, "backplate");
    const own = plate.ga!.scale;
    const a = addLayoutSheet(p, "A");
    const b = addLayoutSheet(p, "B");
    const vb = placeView(p, b.id, plate.id);
    updateGaItem(p, b.id, vb.id, { zoom: 1 / 10 });
    expect(plate.ga!.scale).toBe(10);
    const va = placeView(p, a.id, plate.id);
    updateGaItem(p, a.id, va.id, { zoom: 1 / 5 });
    // Sheet A comes first: its view is the first.
    expect(plate.ga!.scale).toBe(5);
    movePage(p, a.id, p.pages.filter((x) => !x.surface).length - 1);
    expect(plate.ga!.scale).toBe(10);
    deleteGaItems(p, b.id, [vb.id]);
    expect(plate.ga!.scale).toBe(5);
    // With none, it keeps the one it has.
    deleteGaItems(p, a.id, [va.id]);
    expect(plate.ga!.scale).toBe(5);
    expect(own).toBeGreaterThan(0);
  });
  test("syncSurfaceScales says whether anything changed", () => {
    const p = setUp();
    const plate = face(p, "backplate");
    const v = placeView(p, addLayoutSheet(p, "L").id, plate.id);
    expect(syncSurfaceScales(p)).toBe(false);
    v.zoom = 1 / 20;
    expect(syncSurfaceScales(p)).toBe(true);
    expect(plate.ga!.scale).toBe(20);
  });
  test("KS-01: each surface's labels sized for its first view's scale", () => {
    const { project: p } = buildKs01(null);
    const first = (s: Page) => p.pages.filter((x) => !x.surface).flatMap((x) => (x.gaItems ?? []).filter((it) => isView(it) && it.surface === s.id))[0];
    const got = Object.fromEntries(p.pages.filter((s) => s.surface && first(s)).map((s) => [s.title, s.ga!.scale]));
    expect(got).toEqual({ Door: 7.5, "Door: inside": 7.5, "Left side": 15, "Backplate C1": 15, "Backplate C2": 7.5, "Right side": 7.5, Top: 10, Bottom: 10, "Wall C1|C2: left face": 10, "Wall C1|C2: right face": 20 });
    for (const s of p.pages.filter((x) => x.surface && first(x))) expect([s.title, 1 / first(s)!.zoom!]).toEqual([s.title, s.ga!.scale]);
  });
  test("a locked surface's refusal names the padlock: its settings, and their tick, are gone", () => {
    const p = setUp();
    const plate = face(p, "backplate");
    lockSurface(p, plate.id, true);
    expect(() => placeSurface(p, plate.id, 10, 10)).toThrow("click the padlock by its name to unlock it");
  });
});

describe("v0.9 E534: Panel's Properties button goes; a surface's own settings to the Panel window", () => {
  test("Panel's bar has no Properties; picking a part still opens its own", () => {
    const ev = web("EditorView.svelte");
    expect(ev).not.toContain('icon="gear" label="Properties"');
    expect(ev).toContain("{#if gaSelected || editor.sheetSettings}");
  });
  test("the surface's settings are gone from Properties: no Scale on paper, no Locked in place, no plate, no generic sizes", () => {
    const g = web("GaProps.svelte");
    for (const t of ["Scale on paper", "Locked in place", "Backplate width (mm)", "Generic sizes…"]) expect(g).not.toContain(t);
    expect(g).toContain("its size, its doors and its plate are set in the Panel window.");
  });
  test("a backplate picked in the Enclosure page: its plate's W and H in one grid with its compartment's, 25 mm in beside them", () => {
    const e = web("PanelEnclosure.svelte");
    expect(e).toContain('<span class="k">{one.kind === "door" ? "Door" : "Compartment"}</span>');
    expect(e).toContain('title="The backplate inside its compartment: positions and dimensions on it are measured from its top-left corner">Its plate</span>');
    expect(e).toContain("const setPlate = (size: { w: number; h: number } | null) => plate && one && act((p) => setGaSettings(p, plate.id, { plate: size }), [one.key]);");
    expect(e).toContain(">25 mm in from the enclosure</button>");
    // The figures it shows and sets are the plate's own.
    const p = setUp();
    const plate = face(p, "backplate");
    const was = plateRect(plate.ga!, p.panel);
    setGaSettings(p, plate.id, { plate: { w: was.w - 50, h: was.h - 40 } });
    expect(plateRect(plate.ga!, p.panel)).toMatchObject({ w: was.w - 50, h: was.h - 40 });
    setGaSettings(p, plate.id, { plate: null });
    expect(plateRect(plate.ga!, p.panel)).toEqual(was);
  });
  test("generic sizes under Rules of thumb, a card of their own", () => {
    const w = web("PanelWindow.svelte");
    expect(w).toContain("<strong>Generic sizes</strong>");
    // On the grid since v0.9 E820.
    expect(w).toContain("onset={(sets) => figures(sets, (p, k, c, v) => setGaSize(p, k, { [c]: v }))}");
    expect(w.indexOf("<strong>Generic sizes</strong>")).toBeGreaterThan(w.indexOf("<strong>Rules of thumb</strong>"));
  });
});
