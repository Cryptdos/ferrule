/** v0.8.x12 step 5: a label plate's colours, symbol, fixing holes, a height a line, fields in its text (E23). */
import { sheetCount, sheetsOf, surfacesOf } from "./panel";
import { describe, expect, test } from "bun:test";
import { buildKs01 } from "../bench/ks01";
import { resolveFields } from "./fields";
import { FORMAT_VERSION, newProject } from "./model";
import { addGaItem, addGaPage, updateGaItem } from "./ops";
import { PLATE_SYMBOLS, plateColours, plateFixing, plateHoles, plateLineSizes, plateLinesLayout, plateTextBox, symbolBox, symbolPaths } from "./plates";
import { parseProject } from "./validate";

const door = () => {
  const p = newProject("t");
  const pg = addGaPage(p, "Door", { scale: 5, enclosure: { w: 600, h: 400 }, view: "door-front" });
  const it = addGaItem(p, pg.id, { kind: "label", x: 20, y: 20, w: 240, h: 60, text: "DANGER 400 V\nISOLATE BEFORE OPENING", textMm: 10 });
  return { p, pg, it };
};

describe("E23: colours", () => {
  test("White to start; the text worked out: black on White and Yellow, white on the rest", () => {
    const { it } = door();
    expect(it.colour).toBeUndefined();
    expect(plateColours(it).text).toBe("black");
    expect(plateColours({ colour: "yellow" }).text).toBe("black");
    for (const c of ["red", "green", "blue"] as const) expect(plateColours({ colour: c }).text).toBe("white");
    expect(plateColours({ colour: "yellow" }).name).toBe("Yellow, black text");
  });
});

describe("E23: the library of sixteen", () => {
  test("sixteen in four groups, each drawn", () => {
    expect(PLATE_SYMBOLS.length).toBe(16);
    expect([...new Set(PLATE_SYMBOLS.map((s) => s.group))]).toEqual(["Warning", "Do this", "Electrical", "Arrow"]);
    for (const s of PLATE_SYMBOLS) expect(symbolPaths(s.value).length).toBeGreaterThan(0);
    expect(symbolPaths("arrow", "right")[0]!.d).not.toBe(symbolPaths("arrow", "up")[0]!.d);
  });
  test("at the left, two thirds of the height, clear of the left hole; the words in what's left", () => {
    const { p, pg, it } = door();
    updateGaItem(p, pg.id, it.id, { symbol: "electricity" });
    const sb = symbolBox(it)!;
    expect(sb.size).toBeCloseTo(40);
    const hole = plateHoles(it).at[0]!;
    expect(sb.x).toBeGreaterThan(hole[0] + plateHoles(it).d / 2);
    expect(plateTextBox(it).x).toBeCloseTo(sb.x + sb.size);
    updateGaItem(p, pg.id, it.id, { fixing: "adhesive" });
    expect(symbolBox(it)!.x).toBeCloseTo(10);
  });
  test("an arrow's way kept only while it's an arrow", () => {
    const { p, pg, it } = door();
    updateGaItem(p, pg.id, it.id, { symbol: "arrow", arrow: "left" });
    expect(it.arrow).toBe("left");
    updateGaItem(p, pg.id, it.id, { symbol: "earth" });
    expect(it.arrow).toBeUndefined();
  });
});

describe("E23: fixing", () => {
  test("a new plate has 2 holes (R9's exception), at mid height, twice their diameter in", () => {
    const { it } = door();
    expect(plateFixing(it, false)).toBe("2");
    // Ø3.2 to start since v0.9 E25 (the push rivet's hole), twice it in.
    expect(plateHoles(it)).toEqual({ d: 3.2, at: [[6.4, 30], [240 - 6.4, 30]] });
  });
  test("4 holes a corner; adhesive none; a door back's adhesive only", () => {
    const { p, pg, it } = door();
    updateGaItem(p, pg.id, it.id, { fixing: "4", holeMm: 5 });
    expect(plateHoles(it)).toEqual({ d: 5, at: [[10, 10], [230, 10], [10, 50], [230, 50]] });
    expect(plateHoles(it, true).at).toEqual([]);
    updateGaItem(p, pg.id, it.id, { fixing: "adhesive" });
    expect(plateHoles(it).at).toEqual([]);
    expect(() => updateGaItem(p, pg.id, it.id, { holeMm: 0 })).toThrow();
  });
});

describe("E23: a text height a line, and fields", () => {
  test("the second line its own, else the first's; laid out a line at a time", () => {
    const { p, pg, it } = door();
    expect(plateLineSizes(it, 2)).toEqual([10, 10]);
    updateGaItem(p, pg.id, it.id, { text2Mm: 7 });
    expect(plateLineSizes(it, 2)).toEqual([10, 7]);
    const lay = plateLinesLayout(undefined, { x: 0, y: 0, w: 240, h: 60 }, [10, 7], 1);
    expect(lay.ys[1]! - lay.ys[0]!).toBeCloseTo(5 + 2.5 + 3.5);
  });
  test("a plate's text takes fields: the serial number", () => {
    const { p } = door();
    expect(resolveFields("S/N {project:serialNo}", p)).toBe(`S/N ${p.project.serialNo}`);
  });
});

describe("E23: in the file, and KS-01", () => {
  test("read and written; White, 2 holes and Ø 3.2 not written (v0.9 E25)", () => {
    const { p, pg, it } = door();
    updateGaItem(p, pg.id, it.id, { colour: "yellow", symbol: "arrow", arrow: "down", fixing: "4", holeMm: 5, text2Mm: 7 });
    const back = parseProject(JSON.parse(JSON.stringify(p)));
    const b = back.pages.find((x) => x.id === pg.id)!.gaItems!.find((x) => x.id === it.id)!;
    expect([b.colour, b.symbol, b.arrow, b.fixing, b.holeMm, b.text2Mm]).toEqual(["yellow", "arrow", "down", "4", 5, 7]);
    updateGaItem(p, pg.id, it.id, { colour: "white", fixing: undefined, holeMm: 3.2 });
    expect([it.colour, it.fixing, it.holeMm]).toEqual([undefined, undefined, undefined]);
    expect(FORMAT_VERSION).toBeGreaterThanOrEqual(62);
  });
  test("KS-01's Label plates: a plate a symbol, the danger plate yellow with two holes", () => {
    const { project, sheets } = buildKs01(null);
    const plates = sheets.plates.gaItems!.filter((x) => x.kind === "label");
    expect(plates.filter((x) => x.symbol).length).toBe(17);
    const danger = plates.find((x) => x.text?.startsWith("DANGER"))!;
    expect([danger.colour, danger.symbol, plateFixing(danger, false), danger.text2Mm]).toEqual(["yellow", "electricity", "2", 7]);
    // The door of plates is a surface (v0.9 E1), shown on its layout sheet, sheet 21.
    expect(sheets.plates.surface).toBe(true);
    expect(sheetsOf(project)[20]!.title).toBe("Label plates");
  });
});
