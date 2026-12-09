/**
 * v0.8.x10 step 2a: a wire's number on its left or along it, never its right, and settable (E238); its colour across
 * on the other side of its wire (E272, in place of E239 and E269); wire numbers at 2.3 mm again (E271); a link end's
 * label wraps at its *Label width* (E235).
 */
import { describe, expect, test } from "bun:test";
import { buildKs01 } from "../bench/ks01";
import { TEXT_MM } from "./geometry";
import { newProject } from "./model";
import type { Vec } from "./geometry";
import { parseProject } from "./validate";
import { sheetWireTexts, wireTextHits } from "./wireroom";
import { wireTextBox, wireTexts, type Room } from "./wires";
import { addElement, setWireKind, updateElement } from "./ops";
import { localGeometry } from "./symbols";
import { elementTexts } from "./tags";

const down: Vec[] = [
  [10, 10],
  [10, 40],
];
const blocked = (...rs: { x: number; y: number; w: number; h: number }[]): Room => (r) =>
  !rs.some((q) => Math.min(r.x + r.w, q.x + q.w) - Math.max(r.x, q.x) > 0.05 && Math.min(r.y + r.h, q.y + q.h) - Math.max(r.y, q.y) > 0.05);

describe("E238: a wire's number keeps to its left or runs along its wire", () => {
  test("never on the right: no room on the left anywhere, it's written along the wire", () => {
    const room = blocked({ x: 5, y: 0, w: 3.4, h: 60 });
    const t = wireTexts(down, { number: "99-99A", room });
    expect(t[0]!.vertical).toBe(true);
    expect(t[0]!.at[0]).toBeLessThan(10);
  });
  test("Across keeps it upright on the left even where it then sits on something; Along runs it up the wire", () => {
    const room = blocked({ x: 6, y: 0, w: 3, h: 60 });
    const across = wireTexts(down, { number: "99-99A", room, way: "across" })[0]!;
    expect(across.vertical).toBe(false);
    expect(across.anchor).toBe("end");
    expect(room(wireTextBox(across))).toBe(false);
    const along = wireTexts(down, { number: "9-9", way: "along" })[0]!;
    expect(along.vertical).toBe(true);
  });
  test("a level run reads across whatever the setting", () => {
    const level: Vec[] = [
      [10, 10],
      [40, 10],
    ];
    for (const way of [undefined, "across", "along"] as const) expect(wireTexts(level, { number: "1-24", way })[0]!.vertical).toBe(false);
  });
  test("the setting is kept in the file, and Auto is nothing kept", () => {
    const p = newProject("T");
    const pg = p.pages[0]!;
    const a = addElement(p, pg.id, "terminal", [10, 10]);
    const b = addElement(p, pg.id, "terminal", [10, 30]);
    const { connect } = require("./ops") as typeof import("./ops");
    const seg = connect(p, pg.id, [a.id, "2"], [b.id, "1"]);
    setWireKind(p, pg.id, [seg.id], { numberWay: "along" });
    expect(parseProject(JSON.parse(JSON.stringify(p))).pages[0]!.segments[0]!.numberWay).toBe("along");
    setWireKind(p, pg.id, [seg.id], { numberWay: null });
    expect(seg.numberWay).toBeUndefined();
  });
});

describe("E272: a wire's colour across, on the other side of its wire from the number", () => {
  test("upright: number left, colour right, level; level: number over, colour under, at the same point", () => {
    const [n, c] = wireTexts(down, { number: "1-46", colour: "Rd" });
    expect(n!.at[0]).toBeLessThan(10);
    expect(c!.at[0]).toBeGreaterThan(10);
    expect(c!.vertical).toBe(false);
    const level = wireTexts(
      [
        [10, 10],
        [40, 10],
      ],
      { number: "1-46", colour: "Rd" },
    );
    expect(level[0]!.at[1]).toBeLessThan(10);
    expect(level[1]!.at[1]).toBeGreaterThan(10);
    expect(level[1]!.at[0]).toBeCloseTo(level[0]!.at[0]);
  });
  test("with the number Along, the colour still reads across on the right", () => {
    const [n, c] = wireTexts(down, { number: "1-46", colour: "Rd", way: "along" });
    expect(n!.vertical).toBe(true);
    expect(c!.vertical).toBe(false);
    expect(c!.at[0]).toBeGreaterThan(10);
  });
  test("no room on its side: moved along the wire, never to the number's side", () => {
    const room = blocked({ x: 10.2, y: 20, w: 5, h: 10 });
    const c = wireTexts(down, { number: "1-46", colour: "Rd", room }).find((x) => x.role === "colour")!;
    expect(c.at[0]).toBeGreaterThan(10);
    expect(room(wireTextBox(c))).toBe(true);
  });
});

describe("E271: wire numbers at 2.3 mm", () => {
  test("one size for every wire number", () => {
    expect(TEXT_MM.wire).toBe(2.3);
    expect(TEXT_MM.wire).toBe(TEXT_MM.tag);
  });
});

describe("E238, E272 on KS-01 sheet 16: three poles 3 units apart", () => {
  const { project: p, wires, sheets } = buildKs01(null);
  const page = sheets.wtext;
  const texts = sheetWireTexts(p, page);
  const num = (id: string) => texts.get(id)!.find((t) => t.role === "number")!;
  const colour = (id: string) => texts.get(id)!.find((t) => t.role === "colour")!;
  test("the wires between the breakers carry six characters; none is right of its wire; their colour is", () => {
    const ids = [wires.pole1Mid!, wires.pole2Mid!, wires.pole3Mid!].map((s) => s.id);
    expect(ids.map((id) => num(id).text).filter((t) => t.length === 6)).toHaveLength(3);
    for (const id of ids) {
      const seg = page.segments.find((s) => s.id === id)!;
      const x = seg.points[seg.points.length - 1]![0];
      const b = wireTextBox(num(id));
      expect(b.x + b.w).toBeLessThanOrEqual(x);
      expect(colour(id).text).toBe("Og");
      expect(colour(id).at[0]).toBeGreaterThan(x);
    }
  });
  test("the inner poles' six-character numbers run along their wires", () => {
    expect(num(wires.pole2Mid!.id).vertical).toBe(true);
    expect(num(wires.pole3Mid!.id).vertical).toBe(true);
  });
  test("out of the lower breaker, onto terminals that say their numbers, nothing prints (E270, E268)", () => {
    for (const w of [wires.pole1Out!, wires.pole2Out!, wires.pole3Out!]) expect(texts.get(w.id) ?? []).toEqual([]);
  });
  test("nothing on the sheet's wire text sits on anything", () => {
    expect(wireTextHits(p, page)).toEqual([]);
  });
});

describe("E235: a link end's label wraps at its Label width", () => {
  test("a long label goes onto lines of its width", () => {
    const p = newProject("T");
    const pg = p.pages[0]!;
    const link = addElement(p, pg.id, "link", [20, 20], { label: "TO THE BMS CONTROLLER INPUT" });
    const one = localGeometry(link, elementTexts(link, p)).prims.filter((q) => q.t === "text");
    expect(one).toHaveLength(1);
    updateElement(p, pg.id, link.id, { params: { ...link.params, labelWidth: 10 } });
    const lines = localGeometry(link, elementTexts(link, p)).prims.filter((q) => q.t === "text");
    expect(lines.length).toBeGreaterThan(1);
    const ys = lines.map((q) => (q as { at: Vec }).at[1]);
    expect(new Set(ys).size).toBe(lines.length);
  });
});

describe("the file's format", () => {
  test("moves on for a wire's Number (E238)", () => {
    const { FORMAT_VERSION } = require("./model") as typeof import("./model");
    expect(FORMAT_VERSION).toBeGreaterThanOrEqual(52);
  });
});
