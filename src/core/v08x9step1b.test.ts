/** v0.8.x9 step 1, second PR: wire numbers at 2.0 mm, and along the wire where there's no room beside it (E220). */
import { describe, expect, test } from "bun:test";
import { buildKs01 } from "../bench/ks01";
import { TEXT_MM, MIN_TEXT_MM, UNIT_MM } from "./geometry";
import { sheetWireTexts } from "./wireroom";
import { routeOf, wireTextBox, wireTexts } from "./wires";
import { textWidth } from "./textwidth";

describe("E220, E271: wire number sizes", () => {
  test("a sheet-column number is 2.3 mm again (v0.8 E271), as tags, terminal numbers and rail names are; nothing under 1.8", () => {
    expect(TEXT_MM.wire).toBe(2.3);
    expect(TEXT_MM.tag).toBe(2.3);
    expect(MIN_TEXT_MM).toBe(1.8);
  });
  test("at 2.3 mm a four-character number still fits between poles 3 units apart; five don't (v0.8 E271)", () => {
    const w = textWidth("9-99", TEXT_MM.wire / UNIT_MM) * UNIT_MM;
    expect(3 * UNIT_MM - 0.45 * UNIT_MM - 0.08 * UNIT_MM - w).toBeGreaterThan(0);
    expect(3 * UNIT_MM - 0.45 * UNIT_MM - textWidth("99-99", TEXT_MM.wire / UNIT_MM) * UNIT_MM).toBeLessThan(0);
  });
  test("a sheet-column number is drawn at the wire size, a supply's at the tag size", () => {
    const pts: [number, number][] = [[10, 10], [30, 10]];
    expect(wireTexts(pts, { number: "1-68" })[0]!.size).toBe("wire");
    expect(wireTexts(pts, { number: "3", supplyNumber: true })[0]!.size).toBe("tag");
  });
});

describe("E220: KS-01 sheet 10, a motor's numbers past sheet 9 in columns past 9", () => {
  const { project: p, parts, wires } = buildKs01(null);
  const page = p.pages.find((pg) => pg.number === 10)!;
  const texts = sheetWireTexts(p, page);
  const num = (id: string) => texts.get(id)!.find((t) => t.role === "number")!;
  test("each number is five characters, at 2.0 mm", () => {
    for (const w of [wires.wideU!, wires.wideV!, wires.wideW!]) {
      expect(num(w.id).text).toMatch(/^10-\d\d$/);
      expect(num(w.id).size).toBe("wire");
    }
    expect(parts.wideMotor).toBeDefined();
  });
  test("U's sits upright on its left; V's and W's have no room on their left and are written along (v0.8 E238)", () => {
    expect(num(wires.wideU!.id).vertical).toBe(false);
    expect(num(wires.wideV!.id).vertical).toBe(true);
    expect(num(wires.wideW!.id).vertical).toBe(true);
  });
  test("none touches another wire", () => {
    const legs = [wires.wideU!, wires.wideV!, wires.wideW!].map((w) => routeOf(page, w));
    for (const w of [wires.wideU!, wires.wideV!, wires.wideW!]) {
      const b = wireTextBox(num(w.id));
      legs.forEach((pts, k) => {
        if ([wires.wideU!, wires.wideV!, wires.wideW!][k]!.id === w.id) return;
        const xs = pts.map((q) => q[0]);
        const x = xs[xs.length - 1]!;
        // The motor's vertical leg at x: the text's box keeps clear of it.
        expect(x <= b.x || x >= b.x + b.w).toBe(true);
      });
    }
  });
});
