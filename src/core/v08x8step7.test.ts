/** v0.8.x8 step 7: wire numbers read across, and tags and numbers at 2.3 mm (E153). */
import { describe, expect, test } from "bun:test";
import { buildKs01 } from "../bench/ks01";
import { checkProject } from "./checks";
import { TEXT_MM, UNIT_MM, textUnits, type Rect, type Vec } from "./geometry";
import { newProject } from "./model";
import { addElement, connect } from "./ops";
import { refreshConductors } from "./conductors";
import { renumber } from "./renumber";
import { sheetWireTexts, wireTextHits } from "./wireroom";
import { wireTextBox, wireTexts, type Room } from "./wires";

const { project: ks, sheets } = buildKs01(null);
const blocked = (...rs: Rect[]): Room => (r) => !rs.some((q) => Math.min(r.x + r.w, q.x + q.w) - Math.max(r.x, q.x) > 0.05 && Math.min(r.y + r.h, q.y + q.h) - Math.max(r.y, q.y) > 0.05);
const down: Vec[] = [
  [10, 10],
  [10, 40],
];

describe("E153: 2.3 mm", () => {
  test("tags, wire numbers, terminal numbers and rail names are 2.3 mm; labels and detail stay 1.8", () => {
    expect(TEXT_MM.tag).toBe(2.3);
    expect(textUnits("tag") * UNIT_MM).toBeCloseTo(2.3, 6);
    expect(TEXT_MM.detail).toBe(1.8);
    // The title block and the frame's numbers keep 2.5 mm (the note size).
    expect(TEXT_MM.note).toBe(2.5);
  });
});

describe("E153: a wire's number is upright", () => {
  test("beside a vertical leg, left of it, ending against it; its colour across on the right, level with it (v0.8 E272)", () => {
    const [n, c] = wireTexts(down, { number: "17-38", colour: "Bu" });
    expect([n!.vertical, n!.anchor, c!.vertical, c!.anchor]).toEqual([false, "end", false, "start"]);
    expect(n!.at[0]).toBeLessThan(10);
    expect(c!.at[0]).toBeGreaterThan(10);
    expect(wireTextBox(c!).y + wireTextBox(c!).h / 2).toBeCloseTo(wireTextBox(n!).y + wireTextBox(n!).h / 2, 1);
  });
  test("where the left has no room, along the leg, never right of it (v0.8 E238)", () => {
    const room = blocked({ x: 5, y: 0, w: 3.6, h: 50 });
    const [n] = wireTexts(down, { number: "17-38", room });
    expect(n!.vertical).toBe(true);
    expect(n!.at[0]).toBeLessThan(10);
  });
  test("where neither side has room, moved along the leg to where it has", () => {
    const mid = wireTexts(down, { number: "17-38" })[0]!;
    const room = blocked({ x: 5, y: 20, w: 10, h: 10 });
    const n = wireTexts(down, { number: "17-38", room })[0]!;
    expect(n.anchor).toBe("end");
    expect(n.at[1]).not.toBeCloseTo(mid.at[1]);
    expect(room(wireTextBox(n))).toBe(true);
  });
  test("then along the wire's other runs; nowhere clear, where it was", () => {
    const bent: Vec[] = [
      [10, 10],
      [10, 30],
      [25, 30],
    ];
    const room = blocked({ x: 0, y: 0, w: 20, h: 29.6 });
    const n = wireTexts(bent, { number: "17-38", room })[0]!;
    expect(n.at[1]).toBeCloseTo(29.65);
    const none = blocked({ x: 0, y: 0, w: 100, h: 100 });
    expect(wireTexts(bent, { number: "17-38", room: none })).toEqual(wireTexts(bent, { number: "17-38" }));
  });
  test("a cable and a size read across on its colour's side, in the order a cable's chosen (v0.9 E684: up the wire before)", () => {
    const t = wireTexts(down, { number: "1", size: "120mm²", cable: "4C 120" });
    expect(t.map((x) => [x.role, x.vertical])).toEqual([
      ["number", false],
      ["cable", false],
      ["size", false],
    ]);
  });
  test("each kept clear of the text already placed on the sheet", () => {
    const p = newProject("x");
    const pg = p.pages[0]!;
    // Two wires side by side, 6 apart: the second's number can't sit left of it, over the first's.
    const a1 = addElement(p, pg.id, "coil", [20, 10]);
    const a2 = addElement(p, pg.id, "coil", [20, 40]);
    const b1 = addElement(p, pg.id, "coil", [26, 10]);
    const b2 = addElement(p, pg.id, "coil", [26, 40]);
    connect(p, pg.id, [a1.id, "A2"], [a2.id, "A1"]);
    connect(p, pg.id, [b1.id, "A2"], [b2.id, "A1"]);
    refreshConductors(p);
    renumber(p);
    const all = [...sheetWireTexts(p, pg).values()].flat().map(wireTextBox);
    for (let i = 0; i < all.length; i++)
      for (let j = i + 1; j < all.length; j++) {
        const [r, q] = [all[i]!, all[j]!];
        expect(Math.min(r.x + r.w, q.x + q.w) - Math.max(r.x, q.x) > 0.05 && Math.min(r.y + r.h, q.y + q.h) - Math.max(r.y, q.y) > 0.05).toBe(false);
      }
  });
});

describe("E153: Check says where a number still sits on something (CK-85)", () => {
  test("a number between two drops too close for it either side", () => {
    const p = newProject("x");
    const pg = p.pages[0]!;
    const q = addElement(p, pg.id, "isolator", [20, 10], { params: { function: "breaker", poles: 3, operator: "none" } });
    // Its wires short (since v0.8 E220 a number with no room either side is written along a wire long enough for it).
    const t = addElement(p, pg.id, "socket", [20, 22]);
    connect(p, pg.id, [q.id, "2"], [t.id, "L"]);
    connect(p, pg.id, [q.id, "4"], [t.id, "N"]);
    connect(p, pg.id, [q.id, "6"], [t.id, "E"]);
    refreshConductors(p);
    renumber(p);
    // Too long for the gap either side, and (since v0.8 E220) for the wire's length read along it.
    for (const c of p.conductors) c.number = "10-100-100-100";
    const f = checkProject(p).filter((m) => /sits on/.test(m.message));
    expect(f.length).toBeGreaterThan(0);
    expect(f[0]!.level).toBe("info");
    expect(f[0]!.message).toMatch(/^Sheet 1: wire 10-100-100-100's number sits on a wire: slide it clear along its wire$/);
  });
  test("KS-01: sheet 9's chain at 6 apart, every number upright and clear (sheet 1's wire round K1-52 was the case until v0.8 E220's 2.0 mm numbers gave it room)", () => {
    expect(wireTextHits(ks, sheets.chain)).toEqual([]);
    const texts = [...sheetWireTexts(ks, sheets.chain).values()].flat();
    expect(texts.length).toBeGreaterThan(5);
    expect(texts.every((t) => !t.vertical)).toBe(true);
  });
});
