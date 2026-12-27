/** v0.9.x4 step 12: the panel's front, its doors and backplates split, merged, matched, taken out, and internal walls (E90, E150). */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { buildKs01 } from "../bench/ks01";
import { checkProject } from "./checks";
import { ENCL, doorPanes, handleInLine, handleTie, paneName, paneRef, panelPlates, plateCell, plateRect, wallName } from "./ga";
import { FORMAT_VERSION, newProject, type GaItem, type Page, type Project } from "./model";
import { addGaDim, addGaItem, addPlate, addWall, barePlaces, ensurePanel, matchDoors, mergeDoors, mergePlates, removeDoor, removePlate, removeWall, resizePlate, setGaSettings, setPanelSize, splitDoor, splitPlate, updateDoor } from "./ops";
import { surfacesOf } from "./panel";
import { panelCanvas } from "./panelview";
import { closeOver, extendLine, gridNames, lineBetween, resizeCell, unionOf } from "./tiling";
import { parseProject } from "./validate";

const src = (f: string) => readFileSync(new URL(`../web/components/${f}`, import.meta.url), "utf8");
const fresh = (w = 600, h = 420) => {
  const p = newProject("t");
  ensurePanel(p, { w, h, d: 250 });
  return { p, front: p.pages.find((x) => x.ga?.view === "door-front")!, plate: () => panelPlates(p) };
};
const doors = (front: Page) => doorPanes(front).map((d) => [paneName(d), d.x, d.y, d.w, d.h, d.hinge]);
const cells = (p: Project) => panelPlates(p).map((x) => { const c = plateCell(x); return [x.title, c.x, c.y, c.w, c.h]; });
/** Where a part is in the enclosure, whichever plate it's on. */
const inBox = (p: Project, it: GaItem): [string, number, number] => {
  const pg = p.pages.find((x) => x.gaItems?.includes(it))!;
  const c = plateCell(pg);
  const r = plateRect(pg.ga!, p.panel);
  return [pg.title, c.x + r.x + it.x, c.y + r.y + it.y];
};
/** The mock-up's panel: two doors stacked at the left, two beside them. */
const mockup = () => {
  const f = fresh();
  splitDoor(f.p, f.front.id, 0, 0, "down", 200);
  splitDoor(f.p, f.front.id, 1, 0, "down", 200);
  splitDoor(f.p, f.front.id, 0, 0, "across");
  return f;
};

describe("the cells: one set of rules for doors and backplates", () => {
  const four = [{ x: 0, y: 0, w: 200, h: 210 }, { x: 0, y: 210, w: 200, h: 210 }, { x: 200, y: 0, w: 400, h: 420 }];
  test("a rectangle or not; the line between two, carried on as far as nothing crosses it", () => {
    expect(unionOf([four[0]!, four[1]!])).toEqual({ x: 0, y: 0, w: 200, h: 420 });
    expect(unionOf([four[0]!, four[2]!])).toBeNull();
    const l = lineBetween(four[0]!, four[2]!)!;
    expect(l).toEqual({ upright: true, at: 200, from: 0, to: 210 });
    expect(extendLine(four, l, { w: 600, h: 420 })).toMatchObject({ from: 0, to: 420 });
    expect(extendLine(four, lineBetween(four[0]!, four[1]!)!, { w: 600, h: 420 })).toMatchObject({ upright: false, at: 210, from: 0, to: 200 });
    expect(lineBetween(four[1]!, { x: 500, y: 0, w: 10, h: 10 })).toBeNull();
  });
  test("an edge moved takes everything along it; a cell taken out, its neighbours close over it", () => {
    const r = resizeCell(four, 0, "w", 250, { w: 600, h: 420 })!;
    expect(r.cells.map((c) => [c.x, c.w])).toEqual([[0, 250], [0, 250], [250, 350]]);
    expect(resizeCell(four, 0, "h", 100, { w: 600, h: 420 })!.cells.map((c) => c.h)).toEqual([100, 320, 420]);
    expect(resizeCell(four, 2, "w", 590, { w: 600, h: 420 })).toBeNull();
    expect(closeOver(four, 0)!.map((c) => [c.y, c.h])).toEqual([[0, 420], [0, 420]]);
    expect(closeOver(four, 2)!.map((c) => c.w)).toEqual([600, 600]);
  });
  test("named by column and row, *C2+3* across two, and by the doors' lines too", () => {
    expect(gridNames(four).map((n) => n.name)).toEqual(["C1:R1", "C1:R2", "C2"]);
    expect(gridNames([four[2]!], [{ x: 200, y: 0, w: 200, h: 420 }, { x: 400, y: 0, w: 200, h: 420 }, four[0]!]).map((n) => n.name)).toEqual(["C2+3"]);
  });
});

describe("E90: the doors", () => {
  test("split across and down, one door at a time: the mock-up's four, named and hinged", () => {
    const { front } = mockup();
    expect(doors(front)).toEqual([
      ["C1:R1", 0, 0, 200, 210, "left"],
      ["C1:R2", 0, 210, 200, 210, "left"],
      ["C2", 200, 0, 200, 420, "right"],
      ["C3", 400, 0, 200, 420, "right"],
    ]);
  });
  test("merged where they make a rectangle, refused where they don't; taken out, the one beside takes the room", () => {
    const { p, front } = mockup();
    expect(() => mergeDoors(p, front.id, [[0, 0], [1, 0]])).toThrow(/don't make one rectangle/);
    mergeDoors(p, front.id, [[1, 0], [2, 0]]);
    expect(doors(front).at(-1)).toEqual(["C2", 200, 0, 400, 420, "right"]);
    removeDoor(p, front.id, 0, 1);
    expect(doors(front)).toEqual([["C1", 0, 0, 200, 420, "left"], ["C2", 200, 0, 400, 420, "right"]]);
    removeDoor(p, front.id, 1, 0);
    expect(doors(front)).toEqual([["C1", 0, 0, 600, 420, "left"]]);
    expect(() => removeDoor(p, front.id, 0, 0)).toThrow(/A panel has a door/);
  });
  test("a width typed, a hinge changed, a name; nothing on the door moves", () => {
    const { p, front } = mockup();
    const it = addGaItem(p, front.id, { kind: "device", x: 300, y: 50, w: 30, h: 30 });
    updateDoor(p, front.id, 0, 0, { w: 240 });
    updateDoor(p, front.id, 1, 0, { hinge: "left", name: "Controls" });
    expect(doors(front).map((d) => [d[0], d[1], d[3], d[5]])).toEqual([["C1:R1", 0, 240, "left"], ["C1:R2", 0, 240, "left"], ["Controls", 240, 160, "left"], ["C3", 400, 200, "right"]]);
    expect([it.x, it.y]).toEqual([300, 50]);
    expect(() => updateDoor(p, front.id, 1, 0, { w: 400 })).toThrow(/doesn't leave room/);
  });
  test("two full-height doors are a plain door's two leaves, as they were; a third makes them doors", () => {
    const { p, front } = fresh();
    splitDoor(p, front.id, 0, 0, "down");
    expect(front.ga!.leaves).toEqual([{ w: 300, hinge: "left" }, { w: 300, hinge: "right" }]);
    expect(front.ga!.doors).toBeUndefined();
    splitDoor(p, front.id, 0, 0, "across");
    expect(front.ga!.leaves).toBeUndefined();
    expect(front.ga!.doors!.length).toBe(3);
  });
  test("a dimension from a door's edge, and a sheet showing one door, follow the door that's there", () => {
    const { p, front } = mockup();
    const d = addGaDim(p, front.id, { axis: "h", style: "chain", points: [{ v: 400, item: paneRef({ col: 2, row: 0 }), edge: "start" }, { v: 450 }], at: 100 });
    setGaSettings(p, front.id, { pane: [2, 0] });
    mergeDoors(p, front.id, [[0, 0], [0, 1]]);
    removeDoor(p, front.id, 0, 0);
    // C2 and C3 are C1 and C2 now.
    expect(d.dim!.points[0]!.item).toBe(paneRef({ col: 1, row: 0 }));
    expect(front.ga!.pane).toEqual([1, 0]);
    mergeDoors(p, front.id, [[0, 0], [1, 0]]);
    expect(d.dim!.points[0]!.item).toBe(ENCL);
    expect(front.ga!.pane).toBeUndefined();
  });
});

describe("E90: the backplates", () => {
  test("Match the doors: a backplate behind each door in one go, each part on the plate its centre is on, where it was", () => {
    const { p, plate } = mockup();
    const at = (x: number, y: number) => addGaItem(p, plate()[0]!.id, { kind: "device", x, y, w: 40, h: 60 });
    const a = at(20, 20);
    const b = at(400, 100);
    const across = at(155, 300); // over the line at 200 (its centre at 200 − 25 + … on C1:R2)
    const before = [a, b, across].map((it) => inBox(p, it).slice(1));
    matchDoors(p);
    expect(cells(p)).toEqual([
      ["Backplate C1:R1", 0, 0, 200, 210],
      ["Backplate C1:R2", 0, 210, 200, 210],
      ["Backplate C2", 200, 0, 200, 420],
      ["Backplate C3", 400, 0, 200, 420],
    ]);
    expect([a, b, across].map((it) => inBox(p, it).slice(1))).toEqual(before);
    expect(inBox(p, a)[0]).toBe("Backplate C1:R1");
    expect(inBox(p, b)[0]).toBe("Backplate C3");
    // Across the line: Check says so, for the user to sort by hand.
    expect(checkProject(p).some((f) => f.ids?.includes(across.id) && /outside the backplate|off the/.test(f.message))).toBe(true);
    expect(() => matchDoors(p)).toThrow(/behind each door already/);
  });
  test("merged, nothing moves: each part measured from the merged plate; the first one's surface has them all", () => {
    const { p, plate } = mockup();
    matchDoors(p);
    const [, , c2, c3] = plate();
    const x = addGaItem(p, c3!.id, { kind: "device", x: 10, y: 20, w: 40, h: 60 });
    const was = inBox(p, x).slice(1);
    expect(() => mergePlates(p, [plate()[0]!.id, c2!.id])).toThrow(/don't make one rectangle/);
    mergePlates(p, [c2!.id, c3!.id]);
    expect(cells(p).at(-1)).toEqual(["Backplate C2+3", 200, 0, 400, 420]);
    expect(inBox(p, x)).toEqual(["Backplate C2+3", ...was] as [string, number, number]);
    expect(c2!.gaItems).toContain(x);
    expect(p.pages.includes(c3!)).toBe(false);
  });
  test("split at a door's line nearest its middle, else its middle; the surface stays with the half that has its parts", () => {
    const { p, front, plate } = fresh(900, 600);
    splitDoor(p, front.id, 0, 0, "down", 350);
    const it = addGaItem(p, plate()[0]!.id, { kind: "device", x: 600, y: 20, w: 40, h: 60 });
    const was = plate()[0]!.id;
    splitPlate(p, was, "down");
    expect(cells(p).map((c) => c.slice(1))).toEqual([[0, 0, 350, 600], [350, 0, 550, 600]]);
    expect(plate()[1]!.id).toBe(was);
    expect(inBox(p, it)).toEqual(["Backplate C2", 625, 45]);
    splitPlate(p, plate()[0]!.id, "across");
    expect(cells(p)[1]).toEqual(["Backplate C1:R2", 0, 300, 350, 300]);
    expect(() => splitPlate(p, plate()[0]!.id, "across", 10)).toThrow(/at least 20 mm/);
  });
  test("a dimension goes with what it measures; a point on a part that's gone to another plate stays where it was", () => {
    const { p, front, plate } = fresh(800, 600);
    splitDoor(p, front.id, 0, 0, "down");
    const one = plate()[0]!;
    const l = addGaItem(p, one.id, { kind: "device", x: 50, y: 50, w: 40, h: 60 });
    const m = addGaItem(p, one.id, { kind: "device", x: 200, y: 50, w: 40, h: 60 });
    const r = addGaItem(p, one.id, { kind: "device", x: 500, y: 50, w: 40, h: 60 });
    const d = addGaDim(p, one.id, { axis: "h", style: "chain", points: [{ v: 50, item: l.id, edge: "start" }, { v: 200, item: m.id, edge: "start" }, { v: 500, item: r.id, edge: "start" }], at: 20 });
    matchDoors(p);
    const its = p.pages.find((x) => x.gaItems?.includes(d))!;
    expect(its.title).toBe("Backplate C1");
    expect(d.dim!.points.map((q) => [q.v, q.item ?? null])).toEqual([[50, l.id], [200, m.id], [500, null]]);
  });
  test("taken out: not with parts on it, nor the last; its place is left bare, and filled again", () => {
    const { p, front, plate } = fresh(800, 600);
    splitDoor(p, front.id, 0, 0, "down");
    expect(() => removePlate(p, plate()[0]!.id)).toThrow(/A panel has a backplate/);
    matchDoors(p);
    const it = addGaItem(p, plate()[1]!.id, { kind: "device", x: 10, y: 10, w: 40, h: 60 });
    expect(() => removePlate(p, plate()[1]!.id)).toThrow(/has parts on it/);
    plate()[1]!.gaItems = plate()[1]!.gaItems!.filter((x) => x !== it);
    removePlate(p, plate()[1]!.id);
    expect(cells(p).map((c) => c.slice(1))).toEqual([[0, 0, 400, 600]]);
    expect(barePlaces(p)).toEqual([{ x: 400, y: 0, w: 400, h: 600 }]);
    addPlate(p, barePlaces(p)[0]!);
    expect(cells(p).map((c) => c[0])).toEqual(["Backplate C1", "Backplate C2"]);
    expect(() => addPlate(p, { x: 0, y: 0, w: 10, h: 10 })).toThrow(/a backplate there/);
  });
  test("resized, its neighbour gives the room; the panel made bigger, the last column and row grow", () => {
    const { p, front, plate } = fresh(800, 600);
    splitDoor(p, front.id, 0, 0, "down");
    matchDoors(p);
    const it = addGaItem(p, plate()[1]!.id, { kind: "device", x: 10, y: 10, w: 40, h: 60 });
    const was = inBox(p, it).slice(1);
    resizePlate(p, plate()[0]!.id, { w: 300 });
    expect(cells(p).map((c) => [c[1], c[3]])).toEqual([[0, 300], [300, 500]]);
    expect(inBox(p, it).slice(1)).toEqual(was);
    setPanelSize(p, { w: 1000, h: 700 });
    expect(cells(p).map((c) => [c[3], c[4]])).toEqual([[300, 700], [700, 700]]);
    expect(inBox(p, it).slice(1)).toEqual(was);
  });
  test("split, merged or resized, no surface is left over another; one moved by hand stays", () => {
    const { p, front, plate } = fresh(800, 600);
    const apart = () => { const all = panelCanvas(p); return all.every((a) => all.every((b) => a === b || a.x + a.w <= b.x || b.x + b.w <= a.x || a.y + a.h <= b.y || b.y + b.h <= a.y)); };
    for (const s of surfacesOf(p)) s.place = { ...panelCanvas(p).find((x) => x.page === s)! } as never;
    for (const s of surfacesOf(p)) s.place = { x: s.place!.x + 50, y: s.place!.y + 70 };
    setPanelSize(p, { w: 1400, d: 400 });
    expect(apart()).toBe(true);
    splitDoor(p, front.id, 0, 0, "down");
    matchDoors(p);
    addWall(p, [plate()[0]!.id, plate()[1]!.id]);
    expect(apart()).toBe(true);
    const top = surfacesOf(p).find((s) => s.title === "Top")!;
    top.place = { x: -5000, y: -5000 };
    setPanelSize(p, { w: 1500 });
    expect(top.place).toEqual({ x: -5000, y: -5000 });
  });
});

describe("E150, E90: internal walls", () => {
  test("Add wall, on the line between two backplates, as far as no backplate crosses it; two faces, named for it", () => {
    const { p, plate } = mockup();
    matchDoors(p);
    mergePlates(p, plate().slice(2).map((x) => x.id));
    const id = addWall(p, [plate()[0]!.id, plate()[2]!.id]);
    const w = p.panel!.walls![0]!;
    expect(w).toEqual({ id, upright: true, at: 200, from: 0, to: 420 });
    expect(wallName(p, w)).toBe("Wall C1|C2");
    expect(surfacesOf(p).filter((s) => s.ga!.view === "wall").map((s) => s.title)).toEqual(["Wall C1|C2: left face", "Wall C1|C2: right face"]);
    expect(() => addWall(p, [plate()[1]!.id, plate()[2]!.id])).toThrow(/already/);
    // A level one between the two at the left stops at it.
    addWall(p, [plate()[0]!.id, plate()[1]!.id]);
    expect(p.panel!.walls![1]).toMatchObject({ upright: false, at: 210, from: 0, to: 200 });
    expect(() => addWall(p, [plate()[0]!.id, plate()[0]!.id])).toThrow(/between two backplates/);
  });
  test("in the way of a merge: refused, naming it; its line moved, it goes too; taken out only with nothing on it", () => {
    const { p, front, plate } = fresh(800, 600);
    splitDoor(p, front.id, 0, 0, "down");
    matchDoors(p);
    const id = addWall(p, [plate()[0]!.id, plate()[1]!.id]);
    expect(() => mergePlates(p, plate().map((x) => x.id))).toThrow(/Wall C1\|C2 is in the way/);
    expect(plate().length).toBe(2);
    resizePlate(p, plate()[0]!.id, { w: 250 });
    expect(p.panel!.walls![0]!.at).toBe(250);
    const face = surfacesOf(p).find((s) => s.ga!.view === "wall")!;
    const rail = addGaItem(p, face.id, { kind: "rail", x: 10, y: 10, w: 100, h: 35 });
    expect(() => removeWall(p, id)).toThrow(/has parts on it/);
    face.gaItems = face.gaItems!.filter((x) => x !== rail);
    removeWall(p, id);
    expect(p.panel!.walls).toBeUndefined();
    mergePlates(p, plate().map((x) => x.id));
    expect(cells(p)).toEqual([["Backplate", 0, 0, 800, 600]]);
  });
  test("KS-01: split at 500, its cases on C2, the isolator's body still behind its handle; a wall with a rail, trunking and a grommet; kept in the file", () => {
    expect(FORMAT_VERSION).toBeGreaterThanOrEqual(98);
    const { project: ks, parts } = buildKs01(null);
    expect(cells(ks)).toEqual([["Backplate C1", 0, 0, 500, 1040], ["Backplate C2", 500, 0, 400, 1040]]);
    expect(handleInLine(handleTie(ks, parts.doorIsolator!.id)!)).toBe(true);
    expect(surfacesOf(ks).find((s) => s.title === "Wall C1|C2: left face")!.gaItems!.map((x) => x.kind)).toEqual(["rail", "trunking", "device", "device", "device"]); // and a socket outlet since v0.9 E194, a cable pass since v0.9 E279
    const back = parseProject(JSON.parse(JSON.stringify(ks)));
    expect(back.panel).toEqual(ks.panel!);
    expect(cells(back)).toEqual(cells(ks));
  });
});

describe("E90: the Panel window's first page", () => {
  const page = src("PanelEnclosure.svelte");
  test("Door and Backplate, each part picked, Shift for several; its buttons", () => {
    expect(page).toContain('onclick={() => show("door")}');
    expect(page).toContain('onclick={() => show("backplate")}');
    expect(page).toContain('held(e, "select-add")');
    for (const b of ["Match the doors", "Split across", "Split down", "Merge", "Add wall", "Remove", "Add backplate"]) expect(page).toContain(b);
  });
  test("a door's swing lines meet at its hinge side", () => {
    expect(page).toContain("L {left ? b.x : b.x + b.w} {b.y + b.h / 2}");
  });
  test("the door's settings point to it; no columns typed there", () => {
    const g = src("GaProps.svelte");
    // The surface's settings went with Panel's *Properties* (v0.9 E534): what's left says where they're set.
    expect(g).toContain("its size, its doors and its plate are set in the Panel window");
    expect(g).not.toContain("Columns of doors…");
  });
});
