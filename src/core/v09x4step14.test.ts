/** v0.9.x4 step 14: the panel's four views, its names and padlocks, its overview, rail on its sides, and a finding shown on it (E82 to E84, E88, E89, E116, E121). */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { buildCp02 } from "../bench/cp02";
import { buildKs01 } from "../bench/ks01";
import { buildPack } from "./buildpack";
import { checkProject } from "./checks";
import { candidateFits, placedAs } from "./ga";
import { newProject } from "./model";
import { addGaItem, ensurePanel, addPlant } from "./ops";
import { surfacesOf } from "./panel";
import { PANEL_GAP, PANEL_VIEWS, inView, panelPicture } from "./panelview";

const src = (f: string) => readFileSync(new URL(`../web/${f}`, import.meta.url), "utf8");

describe("E116: four views of the panel", () => {
  const { project: ks } = buildKs01(null);
  const of = (t: string) => surfacesOf(ks).find((s) => s.title === t)!;
  const shown = (t: string, v: Parameters<typeof panelPicture>[2]) => panelPicture(ks, of(t), v)!.map((s) => [s.page.title, s.x, s.y]);
  test("Net, Door, Backplate, Field, in that order, the net the default", () => {
    expect(PANEL_VIEWS.map((v) => v.name)).toEqual(["Net", "Door", "Backplate", "Field"]);
    expect(panelPicture(ks, of("Door"))!.length).toBe(surfacesOf(ks).length);
  });
  test("Door: the door and its inside, side by side", () => {
    expect(shown("Door", "door")).toEqual([["Door", 0, 0], ["Door: inside", 900 + PANEL_GAP, 0]]);
  });
  test("Backplate: the backplates where they are in the panel, the wall's faces beside them", () => {
    expect(shown("Backplate C2", "backplate")).toEqual([
      ["Backplate C1", 0, 0],
      ["Backplate C2", 500, 0],
      ["Wall C1|C2: left face", 900 + PANEL_GAP, 0],
      ["Wall C1|C2: right face", 900 + 250 + 2 * PANEL_GAP, 0],
    ]);
  });
  test("Field: the door beside the backplates, as at the open panel", () => {
    expect(shown("Door", "field").map((s) => s[0])).toEqual(["Door", "Backplate C1", "Backplate C2"]);
  });
  test("nothing's copied or moved: each surface keeps its place on the net; one a preset doesn't show is on the net", () => {
    const before = surfacesOf(ks).map((s) => JSON.stringify(s.place));
    for (const v of PANEL_VIEWS) panelPicture(ks, of("Door"), v.view);
    expect(surfacesOf(ks).map((s) => JSON.stringify(s.place))).toEqual(before);
    expect(inView("door", of("Right side"))).toBe(false);
    expect(panelPicture(ks, of("Right side"), "door")!.length).toBe(surfacesOf(ks).length);
  });
  test("SOURCE: on the bar in Panel and in Simulate, which keeps the one showing; going to a surface it doesn't show goes to the net", () => {
    const ev = src("components/EditorView.svelte");
    expect(ev).toContain('{#if editor.page.surface && (bench === "ga" || bench === "live")}');
    // One menu since v0.9 E429, the view showing ticked; picking one shows it.
    expect(ev).toContain("else editor.showPanelView(key as PanelView);");
    expect(src("editor.svelte.ts")).toContain('if (to?.surface && !inView(this.panelView, to)) this.panelView = "net";');
    expect(src("components/Canvas.svelte")).toContain("panelPicture(editor.project, page, editor.panelView)");
  });
});

describe("E82, E83, E84: a surface's name on the canvas", () => {
  const c = src("components/Canvas.svelte");
  test("a padlock by a locked one's name, a click on it locking and unlocking it", () => {
    expect(c).toContain("onclick={() => !sim && editor.apply((p) => lockSurface(p, s.page.id, !s.page.locked))}");
    expect(c).not.toContain("· locked");
  });
  test("one size on screen at any zoom, over its paper's top left; the one worked on outlined round its name", () => {
    expect(c).toContain("const TAG = 13;");
    expect(c).toContain("scale({px})");
    expect(c).toContain('{#if g.own}<rect class="surface-box"');
  });
  test("moved, the view stays where it is", () => {
    expect(c).toContain("view = { ...view, x: view.x - (h.x - was.x) * k, y: view.y - (h.y - was.y) * k };");
  });
});

describe("E88: rail and trunking on the sides", () => {
  test("laid out as inside the door, a part clipped on it on its rail, one off it still through the side", () => {
    const p = newProject("t");
    ensurePanel(p, { w: 600, h: 800, d: 300 });
    const left = surfacesOf(p).find((s) => s.title === "Left side")!;
    expect(addGaItem(p, left.id, { kind: "rail", x: 20, y: 100, w: 200, h: 35 }).kind).toBe("rail");
    expect(addGaItem(p, left.id, { kind: "trunking", x: 20, y: 200, w: 200, h: 40 }).kind).toBe("trunking");
    expect(() => addGaItem(p, left.id, { kind: "label", x: 10, y: 10, w: 40, h: 15 })).toThrow();
    const on = addGaItem(p, left.id, { kind: "device", x: 50, y: 75, w: 36, h: 85, refs: [], text: "Heater" });
    const through = addGaItem(p, left.id, { kind: "device", x: 50, y: 400, w: 120, h: 120, refs: [], module: addPlant(p, "FAN", "Filter fan", ["L", "N"], { prefix: "M" }).id });
    expect([placedAs(p, left, on), placedAs(p, left, through)]).toEqual(["din", "side"]);
    expect(candidateFits({ door: false }, "side-left")).toBe(true);
    expect(candidateFits({ door: true }, "side-left")).toBe(false);
    // Only the one through it wants a cut-out.
    expect(checkProject(p).filter((f) => /cut-out/.test(f.message)).map((f) => f.ids)).toEqual([[through.id]]);
  });
  test("KS-01's left side in the pack: marked out with its fixings, its rail and trunking cut and fitted, its heater on the rail", () => {
    const { project: ks } = buildKs01(null);
    const pages = buildPack(ks).filter((x) => x.of.startsWith("Left side"));
    expect(pages.map((x) => x.title.replace(/ \d.*/, "").replace(/ Ø.*/, ""))).toContain("Mark out");
    expect(pages.filter((x) => x.fitRuns).flatMap((x) => x.rows.map((r) => r.group!.replace(/:.*/, "")))).toEqual(["Trunking", "DIN rail", "Screwed down", "Screwed down", "Screwed down"]);
    expect(pages.some((x) => x.title.startsWith("On rail") && x.rows.some((r) => r.what.includes("Heater")))).toBe(true);
    const marks = pages.flatMap((x) => x.marks ?? []);
    // A line for its rail and one for its trunking (v0.9 E242), held by fixings, named by no type (v0.9 E342).
    expect(pages.flatMap((x) => x.lines ?? [])).toHaveLength(2);
    expect(pages.find((x) => x.fitRuns)!.notes![0]).toStartWith("Rail and trunking: fixings, through its own slots.");
    // Nothing goes through it, so no cut-out is asked for, in the pack or by Check.
    expect(marks.filter((m) => ["unset", "hole", "rect"].includes(m.kind))).toEqual([]);
    expect(checkProject(ks).some((f) => f.message.startsWith("Left side") && f.message.includes("cut-out"))).toBe(false);
  });
  test("CP-02's pack is as it was", () => {
    const { project: cp } = buildCp02(null);
    expect(buildPack(cp).some((x) => /side|Top|Bottom/.test(x.of))).toBe(false);
  }, 60_000);
});

describe("E89, E121: the overview, and a finding on the panel", () => {
  test("the overview shows everything on the panel's canvas, with where the view is in it", () => {
    const a = src("components/Atlas.svelte");
    expect(a).toContain('viewBox="{shows.x} {shows.y} {shows.w} {shows.h}"');
    expect(a).toContain("{#each panel.surfaces as s (s.id)}");
    expect(src("components/Canvas.svelte")).toContain("panel={overview}");
  });
  test("Show picks every part a finding names, on whichever surface, and frames them", () => {
    expect(src("components/ChecksDialog.svelte")).toContain("editor.goToAll(f.ids);");
    const ed = src("editor.svelte.ts");
    expect(ed).toContain("this.selection = ids.filter((id) => here.has(id) || panel?.has(id));");
    const c = src("components/Canvas.svelte");
    expect(c).toContain("if (framePicked()) return;");
    expect(c).toContain("(s.page.gaItems ?? []).filter((i) => editor.selection.includes(i.id)");
  });
});
