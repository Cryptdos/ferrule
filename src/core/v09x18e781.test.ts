/** v0.9 E781 (ruled 31 Dec 2026, 14:20 to 14:44): components drawn alone, from the *Symbols* of *Characters and fields*. */
import { describe, expect, test } from "bun:test";
import { AvoidLib } from "libavoid-js";
import { buildKs01 } from "../bench/ks01";
import { findParts } from "../web/partfind";
import { paletteItems } from "../web/partkeys";
import { legendEntries } from "./annotations";
import { checkProject } from "./checks";
import { clipOf, pasteClip } from "./copy";
import { DRAWN_PARTS, drawPart, findDrawn, isDrawnPart } from "./drawnparts";
import type { Element, Project } from "./model";
import { addElement, addPage, deleteElements, rotateElements, updateElement } from "./ops";
import { billOfMaterials, cableSchedule, pointsSchedule, terminalSchedule, wireMarkerExport } from "./schedules";
import { sheetHolds } from "./sheetlist";
import { compile } from "./sim";
import { benchOf, getSymbol, localGeometry, requireSymbol } from "./symbols";
import { takesLabel } from "./tablegrid";
import { parseProject } from "./validate";

await AvoidLib.load();
const read = (p: Project) => parseProject(JSON.parse(JSON.stringify(p)));

describe("components drawn alone (v0.9 E781)", () => {
  test("the eight, by the names they have: Annotate's, on no list to place from, with nothing to tag, wire or label", () => {
    expect(DRAWN_PARTS.map((d) => d.name)).toEqual(["Resistor", "Capacitor", "Resistor and capacitor", "Diode", "Varistor", "Surge arrester", "Ferrite", "Inductor"]);
    for (const d of DRAWN_PARTS) {
      const def = requireSymbol(d.id);
      const el = { id: "x", symbol: d.id, tag: "", label: "", pos: [0, 0], rot: 0, zone: "internal", params: {}, links: [] } as unknown as Element;
      expect([def.palette, def.bench, def.kind(el), benchOf(el), isDrawnPart(el), takesLabel(el)]).toEqual([false, "annotate", null, "annotate", true, false]);
      for (const rot of [0, 90, 180, 270] as const) expect(localGeometry({ ...el, rot }, "").terminals).toEqual([]);
    }
    expect(paletteItems("annotate").some((i) => i.key.startsWith("drawn-"))).toBe(false);
    expect(paletteItems("draft").some((i) => i.key.startsWith("drawn-"))).toBe(false);
  });

  test("level, its leads from where it's put to 3 along, two cores apart; Length takes them further, Legs stand it on two terminals", () => {
    const ends = (length: number, legs: number) => {
      const at = drawPart(DRAWN_PARTS[0]!, length, legs).prims.flatMap((p) => (p.t === "line" ? p.pts : []));
      return { left: at.some((v) => v[0] === 0 && v[1] === 0), right: at.some((v) => v[0] === length && v[1] === 0), top: Math.min(...at.map((v) => v[1])) };
    };
    expect(ends(3, 0)).toEqual({ left: true, right: true, top: 0 });
    expect(ends(6, 0)).toEqual({ left: true, right: true, top: 0 });
    // The ends stay where they are; it goes up.
    expect(ends(3, 2)).toEqual({ left: true, right: true, top: -2 });
  });

  test("a wire it's put on doesn't run through it: paper under each but the diode, whose line does", () => {
    for (const d of DRAWN_PARTS) expect([d.id, drawPart(d, 3, 0).prims.some((p) => p.t === "poly" && p.bg)]).toEqual([d.id, d.id !== "drawn-diode"]);
  });

  test("a varistor's U is level whichever way it's turned", () => {
    for (const rot of [0, 90, 180, 270] as const) {
      const u = localGeometry({ id: "x", symbol: "drawn-varistor", tag: "", label: "", pos: [0, 0], rot, zone: "internal", params: { length: 3, legs: 0 }, links: [] } as unknown as Element, "").prims.filter((p) => p.t === "text");
      expect(u).toHaveLength(1);
      expect(u[0]).toMatchObject({ text: "U", anchor: "middle" });
      expect((u[0] as { vertical?: boolean }).vertical).toBeUndefined();
    }
  });

  test("put on, turned, copied and deleted as anything of Annotate's is; saved and opened again as it was", () => {
    const { project: p } = buildKs01(AvoidLib.getInstance());
    const [a, b] = [p.pages[0]!, addPage(p, "Another")];
    const el = addElement(p, a.id, "drawn-rc", [20.4, 30.2]);
    expect([el.pos, el.tag, el.label, el.params]).toEqual([[20, 30], "", "", { length: 3, legs: 0 }]);
    rotateElements(p, a.id, [el.id]);
    updateElement(p, a.id, el.id, { params: { length: 6, legs: 2 } });
    pasteClip(p, b.id, clipOf(p, a, [el.id]), [0, 0]);
    expect(b.elements.map((e) => [e.symbol, e.rot, e.params.length, e.params.legs])).toEqual([["drawn-rc", 90, 6, 2]]);
    const again = read(p).pages.find((x) => x.id === b.id)!;
    expect(again.elements.map((e) => [e.symbol, e.rot, e.params.length, e.params.legs])).toEqual([["drawn-rc", 90, 6, 2]]);
    deleteElements(p, b.id, b.elements.map((e) => e.id));
    expect(b.elements).toEqual([]);
  });

  test("on a layout sheet too, as a note is", () => {
    const { project: p } = buildKs01(AvoidLib.getInstance());
    const layout = p.pages.find((x) => x.ga && !x.surface)!;
    expect(addElement(p, layout.id, "drawn-ferrite", [20, 20]).symbol).toBe("drawn-ferrite");
  });

  test("KS-01 with them and without: Check, the wires, the schedules, the bill, the legend and Simulate say the same", () => {
    const { project: p, sheets } = buildKs01(AvoidLib.getInstance());
    const drawn = p.pages.flatMap((pg) => pg.elements.filter(isDrawnPart).map((e) => ({ pg, e })));
    // One of each, and the one that stands on the return leg's two terminals.
    expect(drawn.map((x) => x.pg.id)).toEqual(Array(9).fill(sheets.run.id));
    expect(new Set(drawn.map((x) => x.e.symbol)).size).toBe(8);
    // A circuit's list of what everything's called has every note on it as well: its parts, links and nodes are what's read.
    const circuit = (q: Project) => Object.entries(compile(q)).filter(([k]) => k !== "names");
    const said = (q: Project) =>
      JSON.stringify([checkProject(q).map((f) => [f.level, f.message]), terminalSchedule(q), cableSchedule(q), pointsSchedule(q), wireMarkerExport(q), billOfMaterials(q), legendEntries(q).map((l) => l.name), q.conductors, circuit(q)], (_, v) => (v instanceof Map ? [...v] : v instanceof Set ? [...v] : v));
    const without = read(p);
    for (const pg of without.pages) pg.elements = pg.elements.filter((e) => !isDrawnPart(e));
    expect(said(read(p)) === said(without)).toBe(true);
  });

  test("What's on a sheet doesn't name one: its tables and pictures are what it's for", () => {
    const { project: p } = buildKs01(AvoidLib.getInstance());
    const pg = addPage(p, "Notes");
    addElement(p, pg.id, "drawn-resistor", [20, 20]);
    addElement(p, pg.id, "arrow", [20, 30]);
    expect(sheetHolds(p, pg)).toBe("2 items");
    addElement(p, pg.id, "legend", [40, 20]);
    expect(sheetHolds(p, pg)).toBe("Symbol legend");
  });

  test("found by its name, then by what else it's called; and a parts list says where it is", () => {
    expect(findDrawn("").length).toBe(8);
    expect(findDrawn("surge").map((d) => d.name)).toEqual(["Surge arrester", "Varistor"]);
    expect(findDrawn("terminating resistor").map((d) => d.name)).toEqual(["Resistor", "Resistor and capacitor"]);
    expect(findDrawn("choke").map((d) => d.name)).toEqual(["Inductor"]);
    expect(findDrawn("breaker")).toEqual([]);
    for (const bench of ["draft", "annotate"] as const) expect(findParts(bench, "resistor")).toMatchObject({ first: null, where: { text: "Resistor, drawing only, is in", go: "symbols" } });
    // What's on a list is still said first.
    expect(findParts("draft", "arrow").where).toMatchObject({ go: "annotate" });
    expect(getSymbol("drawn-resistor")!.name).toBe("Resistor");
  });
});
