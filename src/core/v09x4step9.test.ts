/** v0.9.x4 step 9: the strip window (E101, E143) and a strip on a layout (E122 to E125). */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { buildKs01 } from "../bench/ks01";
import { bareTerminalSize, itemStrip, stripSize, syncGaStrips } from "./ga";
import { addElement, addGaPage, addProjectDevice, connect, placeGaDevice, addGaItem, rotateGaItems, setDevices, setStripSetup, updateGaItem } from "./ops";
import { newProject, type Project } from "./model";
import { terminalsDo } from "./schedules";
import { levelName, stripPieceRows, stripPieces, stripTerminals } from "./strips";
import { displayTag } from "./tags";

const read = (f: string) => readFileSync(new URL(`../web/components/${f}`, import.meta.url), "utf8");
const ks = buildKs01(null).project;

describe("E101: a row a terminal, and what each one does", () => {
  test("a row a piece: each terminal by itself, a block of levels one row with its tags upper first", () => {
    const pieces = stripPieces(ks, "X5", (el) => bareTerminalSize(ks, el));
    const rows = stripPieceRows(pieces, (el) => displayTag(el, ks), () => 25);
    expect(rows).toHaveLength(pieces.length);
    expect(rows.filter((r) => r.kind === "block").map((r) => r.label)).toEqual(["25-37", "25-40", "25-42", "25-45", "25-48", "25-51 / 25-53", "25-56 / 25-59", "25-62", "25-64"]);
    expect(rows.map((r) => r.from)).toEqual(pieces.map((_, i) => i));
  });
  test("its wires' ends each side, a plant's with its point, its potential, its sheet and column", () => {
    const does = terminalsDo(ks);
    const of = (strip: string, tag: string) => does(stripTerminals(ks, strip).find((e) => displayTag(e, ks) === tag)!.id);
    expect(of("X0", "1-52")).toEqual({ panel: "K1-52:A1", field: "U1-51:2 · Fault", where: "1 · 52" });
    expect(of("X0", "1-54")).toEqual({ panel: "X0:1-51 · 24V", field: "U1-51:3 · Alarm", where: "1 · 54" });
    // On its jumper alone: it says so, with the potential the jumper brings.
    expect(of("X6", "28-40").panel).toBe("its jumper · 24V");
    expect(of("X0", "1-13").panel).toBe("Earth");
  });
  test("a tee is followed to its ends", () => {
    const p = newProject("x");
    const pg = p.pages[0]!;
    pg.boundaryY = 60;
    const t = addElement(p, pg.id, "terminal", [40, 40], { params: { strip: "X1" } });
    const j = addElement(p, pg.id, "junction", [40, 20]);
    const lamps = [30, 50].map((x) => addElement(p, pg.id, "lamp", [x, 10]));
    lamps.forEach((l, i) => (l.tag = `P${i + 1}`));
    connect(p, pg.id, [t.id, "1"], [j.id, "j"]);
    for (const l of lamps) connect(p, pg.id, [j.id, "j"], [l.id, "-V"]);
    const said = terminalsDo(p)(t.id).panel.split(", ");
    expect(said).toHaveLength(2);
    expect(said.map((x) => x.split(":")[0]).sort()).toEqual(["P1", "P2"]);
  });
  test("a level's name", () => {
    expect([0, 1].map((n) => levelName(2, n))).toEqual(["Upper", "Lower"]);
    expect([0, 1, 2].map((n) => levelName(3, n))).toEqual(["Upper", "Middle", "Lower"]);
  });
  test("the window: the strip across the top, then three columns; no dimensions on a device; tags read left to right", () => {
    const w = read("StripWindow.svelte");
    expect(w.indexOf("<StripDrawing")).toBeLessThan(w.indexOf('<div class="split">'));
    expect(w).not.toContain("sizeText(");
    expect(w).toContain("<th>Panel side</th><th>Field side</th>");
    expect(read("StripDrawing.svelte")).not.toContain("rotate(");
  });
});

/** A backplate with a level rail and an upright one, and strip X1 of so many terminals. */
function panel(n: number): { p: Project; plate: string; refs: string[] } {
  const p = newProject("x");
  const refs = Array.from({ length: n }, (_, i) => addElement(p, p.pages[0]!.id, "terminal", [20 + 4 * i, 40], { params: { strip: "X1" } }).id);
  const plate = addGaPage(p, "Backplate", { view: "backplate", scale: 5, enclosure: { w: 600, h: 800 } }).id;
  addGaItem(p, plate, { kind: "rail", x: 50, y: 100, w: 400, h: 35 });
  addGaItem(p, plate, { kind: "rail", x: 500, y: 100, w: 35, h: 400, upright: true });
  return { p, plate, refs };
}

describe("E122, E123: a strip lies along its rail, as long as its blocks", () => {
  test("a strip shorter than it's tall still lies along a level rail; on an upright one, or turned, it runs up", () => {
    const { p, plate, refs } = panel(4);
    const s = stripSize(p, refs);
    expect(s.w).toBeLessThan(s.h);
    const it = placeGaDevice(p, plate, { kind: "device", x: 100, y: 90, w: s.w, h: s.h, refs });
    expect([it.w, it.h, it.upright]).toEqual([s.w, s.h, undefined]);
    rotateGaItems(p, plate, [it.id]);
    expect([it.w, it.h, it.upright]).toEqual([s.h, s.w, true]);
    syncGaStrips(p);
    expect([it.w, it.h, it.upright]).toEqual([s.h, s.w, true]);
    rotateGaItems(p, plate, [it.id]);
    expect([it.w, it.h, it.upright]).toEqual([s.w, s.h, undefined]);
    expect(read("GaLayer.svelte")).toContain("{@const across = !it.upright}");
  });
  test("its length follows its blocks, its way kept, however its shape changes", () => {
    const { p, plate, refs } = panel(12);
    const s = stripSize(p, refs);
    const it = placeGaDevice(p, plate, { kind: "device", x: 100, y: 90, w: s.w, h: s.h, refs });
    const mid = it.y + it.h / 2;
    const d = addProjectDevice(p, { name: "Narrow", maker: "", part: "", kind: "terminal", w: 3, h: 80, d: 45 });
    setDevices(p, refs.map((r) => `el:${r}`), d.id);
    setStripSetup(p, "X1", { clamps: "both" });
    syncGaStrips(p);
    expect([it.w, it.h, it.upright]).toEqual([12 * 3 + 16, 80, undefined]);
    expect(it.y + it.h / 2).toBeCloseTo(mid, 1);
    // Sized by hand, it's put back.
    updateGaItem(p, plate, it.id, { w: 200 });
    syncGaStrips(p);
    expect(it.w).toBe(52);
  });
  test("Properties: its name, its length read only, no drag handle", () => {
    const g = read("GaProps.svelte");
    expect(g).toContain("`Terminal strip ${stripName}`");
    expect(g).toContain("mm, from its blocks.");
    const c = read("Canvas.svelte");
    expect(c.match(/itemStrip\(editor\.project, it\)/g)).toHaveLength(2); // and no parts picked through a frame since v0.9 E119
  });
});

test("KS-01's placed strips are as long as they're built", () => {
  for (const pg of ks.pages) for (const it of pg.gaItems ?? []) if (itemStrip(ks, it)) expect(Math.round((it.upright ? it.h : it.w) * 10) / 10).toBe(stripSize(ks, it.refs ?? []).w);
});

test("E125: Place parts folds away while a part picked up is placed", () => {
  expect(read("PlacePartsDialog.svelte")).toContain("away={!!editor.gaPlace}");
});
