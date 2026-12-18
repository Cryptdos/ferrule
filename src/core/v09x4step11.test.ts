/** v0.9.x4 step 11: every panel has its surfaces, always, laid out as a net (E85, E86), its names (E91), its top, bottom and internal walls (E150). */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { buildCp02 } from "../bench/cp02";
import { buildKs01 } from "../bench/ks01";
import { buildPack } from "./buildpack";
import { checkProject } from "./checks";
import { doorPanes, enclosureBoxes, gaSize, plateNames } from "./ga";
import { FORMAT_VERSION, NEW_PANEL, newProject, type Page, type Project } from "./model";
import { addGaItem, addGaPage, arrangeAsNet, deletePage, ensurePanel, lockSurface, placeSurface, placeView, setGaSettings, setPanelSize, splitDoor, syncPanel } from "./ops";
import { surfacesOf } from "./panel";
import { panel3d } from "./panel3d";
import { netPlaces, panelCanvas, surfacePlace } from "./panelview";
import { parseProject } from "./validate";

const src = (f: string) => readFileSync(new URL(`../web/${f}`, import.meta.url), "utf8");
const of = (p: Project, title: string): Page => surfacesOf(p).find((s) => s.title === title)!;
const titles = (p: Project) => surfacesOf(p).map((s) => s.title);
const ALWAYS = ["Door", "Door: inside", "Left side", "Backplate", "Right side", "Top", "Bottom"];
const fresh = (box = {}) => {
  const p = newProject("t");
  ensurePanel(p, box);
  return p;
};
/** No two surfaces over each other, wherever they're placed. */
const apart = (p: Project) => {
  const all = panelCanvas(p);
  return all.every((a) => all.every((b) => a === b || a.x + a.w <= b.x || b.x + b.w <= a.x || a.y + a.h <= b.y || b.y + b.h <= a.y));
};
/** Two columns of one door each, a compartment behind each, and a wall between them. */
const twoColumns = () => {
  const p = fresh({ w: 1000, h: 800, d: 300 });
  splitDoor(p, of(p, "Door").id, 0, 0, "down");
  const plate = of(p, "Backplate");
  const [a, b] = doorPanes(of(p, "Door"));
  Object.assign(plate.ga!, { at: [a!.x, a!.y], enclosure: { w: a!.w, h: a!.h, d: 300 } });
  addGaPage(p, "", { view: "backplate", scale: 10, enclosure: { w: b!.w, h: b!.h, d: 300 }, at: [b!.x, b!.y] });
  p.panel!.walls = [{ id: "w1", upright: true, at: b!.x, from: 0, to: 800 }];
  syncPanel(p);
  return p;
};

describe("E85: every panel has its surfaces, always", () => {
  test("a new panel: its door, the door's inside, its left side, its backplate, its right side, its top and its bottom, each worked out from one box", () => {
    const p = fresh();
    expect(titles(p)).toEqual(ALWAYS);
    expect(p.panel).toEqual(NEW_PANEL);
    const size = (t: string) => gaSize(p, of(p, t));
    expect([size("Door"), size("Door: inside"), size("Backplate")]).toEqual(Array(3).fill({ w: 600, h: 800 }));
    expect([size("Left side"), size("Right side")]).toEqual(Array(2).fill({ w: 250, h: 800 }));
    expect([size("Top"), size("Bottom")]).toEqual(Array(2).fill({ w: 600, h: 250 }));
    // Made once: asked again, nothing's added.
    expect(ensurePanel(p)).toBe(false);
    expect(titles(p)).toEqual(ALWAYS);
  });
  test("made round the door and the backplate a project has: nothing on them moves", () => {
    const p = newProject("t");
    const door = addGaPage(p, "Door", { view: "door-front", scale: 5, enclosure: { w: 700, h: 900 } });
    const plate = addGaPage(p, "Backplate", { view: "backplate", scale: 5, enclosure: { w: 700, h: 900, d: 350 } });
    const rail = addGaItem(p, plate.id, { kind: "rail", x: 40, y: 60, w: 500, h: 35 });
    ensurePanel(p);
    expect(p.panel).toEqual({ w: 700, h: 900, d: 350 });
    expect([of(p, "Door").id, of(p, "Backplate").id]).toEqual([door.id, plate.id]);
    expect([rail.x, rail.y]).toEqual([40, 60]);
  });
  test("resized: every surface follows; what's on them stays; no size of nothing", () => {
    const p = fresh({ w: 800, h: 1000, d: 300 });
    const rail = addGaItem(p, of(p, "Backplate").id, { kind: "rail", x: 40, y: 60, w: 500, h: 35 });
    setPanelSize(p, { w: 900, d: 250 });
    expect(gaSize(p, of(p, "Top"))).toEqual({ w: 900, h: 250 });
    expect(gaSize(p, of(p, "Right side"))).toEqual({ w: 250, h: 1000 });
    expect(of(p, "Backplate").ga!.enclosure).toEqual({ w: 900, h: 1000, d: 250 });
    expect([rail.x, rail.y, rail.w]).toEqual([40, 60, 500]);
    expect(() => setPanelSize(p, { d: 0 })).toThrow(/a depth, in mm/);
  });
  test("the door's size typed is the panel's", () => {
    const p = fresh();
    setGaSettings(p, of(p, "Door").id, { enclosure: { w: 800, h: 1200 } });
    expect(p.panel).toMatchObject({ w: 800, h: 1200 });
    expect(gaSize(p, of(p, "Left side"))).toEqual({ w: 250, h: 1200 });
  });
  test("no surface is deleted, nor stands apart from its panel; KS-01's label plates are on its door", () => {
    const { project: ks } = buildKs01(null);
    expect(titles(ks).filter((x) => !x.startsWith("Wall")).map((x) => x.replace(/ C\d$/, ""))).toEqual(ALWAYS.flatMap((x) => (x === "Backplate" ? [x, x] : [x])));
    for (const s of surfacesOf(ks)) expect(() => deletePage(ks, s.id)).toThrow();
    expect(of(ks, "Door").gaItems!.filter((it) => it.kind === "label").length).toBeGreaterThan(20);
  });
  test("kept in the file; the format moved on", () => {
    expect(FORMAT_VERSION).toBeGreaterThanOrEqual(97);
    const p = twoColumns();
    const back = parseProject(JSON.parse(JSON.stringify(p)));
    expect(back.panel).toEqual(p.panel!);
    expect(surfacesOf(back).map((s) => [s.title, s.ga])).toEqual(surfacesOf(p).map((s) => [s.title, s.ga]));
  });
  test("SOURCE: every project opened has its panel; no Surface… to add one; the panel's one size in the Panel window", () => {
    expect(src("editor.svelte.ts")).toContain("ensurePanel(project);");
    expect(src("components/SheetTree.svelte")).not.toContain("Surface…");
    expect(src("components/PanelEnclosure.svelte")).toContain("const box = $derived(project.panel);");
  });
});

describe("E86: Arrange as net lays no surface over another", () => {
  test("the row and the top and bottom, as E85 has them; with compartments and a wall too", () => {
    for (const p of [fresh(), twoColumns(), buildCp02(null).project]) {
      arrangeAsNet(p);
      expect(apart(p)).toBe(true);
      const x = (t: string) => panelCanvas(p).find((s) => s.page.title.startsWith(t))!.x;
      expect([x("Door: inside"), x("Door"), x("Left side"), x("Backplate"), x("Right side")].every((v, i, all) => !i || v > all[i - 1]!)).toBe(true);
    }
  }, 60_000);
  test("one surface dragged over another and the backplate locked: arranged round it, nothing over anything", () => {
    const p = fresh();
    const plate = of(p, "Backplate");
    lockSurface(p, plate.id, false);
    placeSurface(p, plate.id, 3000, 500);
    lockSurface(p, plate.id, true);
    placeSurface(p, of(p, "Right side").id, 3100, 600);
    expect(apart(p)).toBe(false);
    arrangeAsNet(p);
    expect(surfacePlace(p, plate)).toEqual({ x: 3000, y: 500 });
    expect(apart(p)).toBe(true);
  });
  test("another one locked too goes to its place in the net, still locked", () => {
    const p = fresh();
    const side = of(p, "Right side");
    placeSurface(p, side.id, of(p, "Door").place?.x ?? 0, 0);
    lockSurface(p, of(p, "Backplate").id, true);
    lockSurface(p, side.id, true);
    arrangeAsNet(p);
    expect(side.locked).toBe(true);
    expect(apart(p)).toBe(true);
  });
});

describe("E91: no column and row where there's one", () => {
  test("Backplate and Door; a second compartment names both by column, a split column by row", () => {
    const p = fresh();
    expect([...plateNames(p).values()]).toEqual([""]);
    const q = twoColumns();
    expect(titles(q).filter((t) => t.startsWith("Backplate"))).toEqual(["Backplate C1", "Backplate C2"]);
    // Check and the pack say them as the canvas does.
    const { project: cp } = buildCp02(null);
    expect(checkProject(cp).some((f) => /C1|R1/.test(f.message))).toBe(false);
    expect(buildPack(cp).some((x) => x.of.startsWith("Backplate") && !/C\d/.test(x.of))).toBe(true);
  }, 60_000);
});

describe("E150: the top, the bottom and internal walls", () => {
  test("rail, trunking, parts and cut-outs on the top, the bottom and a wall's faces; no label plate or earth bar", () => {
    const p = twoColumns();
    for (const t of ["Top", "Bottom", "Wall"]) {
      const s = surfacesOf(p).find((x) => x.title.startsWith(t))!;
      expect(addGaItem(p, s.id, { kind: "rail", x: 10, y: 10, w: 200, h: 35 }).kind).toBe("rail");
      expect(addGaItem(p, s.id, { kind: "trunking", x: 10, y: 120, w: 200, h: 40 }).kind).toBe("trunking");
      expect(addGaItem(p, s.id, { kind: "device", x: 220, y: 60, w: 40, h: 40, text: "M20 gland", cutout: "20.5" }).cutout).toBe("20.5");
      expect(() => addGaItem(p, s.id, { kind: "label", x: 10, y: 10, w: 40, h: 15 })).toThrow();
      expect(() => addGaItem(p, s.id, { kind: "earthbar", x: 10, y: 10, w: 80, h: 15 })).toThrow();
    }
  });
  test("a wall has two faces, named for the compartments either side; gone, they go with it and their views", () => {
    const p = twoColumns();
    const faces = surfacesOf(p).filter((s) => s.ga!.view === "wall");
    expect(faces.map((s) => s.ga!.wall!.face)).toEqual(["left", "right"]);
    for (const f of faces) {
      expect(f.title).toContain("C1|C2");
      expect(gaSize(p, f)).toEqual({ w: 300, h: 800 });
    }
    expect(new Set(faces.map((f) => f.title)).size).toBe(2);
    const net = netPlaces(p);
    for (const f of faces) expect(net.get(f.id)!.x).toBeGreaterThan(net.get(of(p, "Right side").id)!.x);
    const sheet = p.pages.find((x) => !x.surface)!;
    sheet.ga = { view: "detail", scale: 1, enclosure: { w: 1, h: 1 } };
    placeView(p, sheet.id, faces[0]!.id);
    delete p.panel!.walls;
    syncPanel(p);
    expect(surfacesOf(p).some((s) => s.ga!.view === "wall")).toBe(false);
    expect(sheet.gaItems!.length).toBe(0);
  });
  test("KS-01's gland plate: three glands through the bottom, the UPS standing on it; marked out with its holes, in 3D at its foot", () => {
    const { project: ks } = buildKs01(null);
    const bottom = of(ks, "Bottom");
    expect(bottom.gaItems!.map((it) => it.cutout ?? "")).toEqual(["20.5", "20.5", "25.5", ""]);
    const pages = buildPack(ks).filter((x) => x.of.startsWith("Bottom"));
    expect(pages[0]!.title).toBe("Mark out");
    expect(pages.flatMap((x) => x.marks ?? []).filter((m) => m.d === 20.5).length).toBeGreaterThanOrEqual(2);
    const ups = panel3d(ks)!.blocks.find((b) => b.name.startsWith("Standing UPS"))!;
    expect(ups.y[1]).toBe(ks.panel!.h);
    expect(enclosureBoxes(ks)!.sides.length).toBeGreaterThan(0);
  });
  test("SOURCE: the canvas says which way each is seen", () => {
    const layer = src("components/GaLayer.svelte");
    expect(layer).toContain("FROM ABOVE");
    expect(layer).toContain("FROM BELOW");
  });
});
