/** v0.7 step 3: terminals, group names, marks, link ends (design-v0.7.md §4). */
import { describe, expect, test } from "bun:test";
import { FORMAT_VERSION, newProject, type PinInfo } from "./model";
import { addPin, addPlant, connect, placePlantView, setQuickEntry, setViewMarkAt, setViewSide, updatePin, updatePlant } from "./ops";
import { addController, addModule } from "./controllers";
import { formatQuickEntry, parseQuickEntry, roleProblems } from "./points";
import { localGeometry, nearestOnOutline, outlinePoint, viewLayout, type Prim } from "./symbols";
import { elementTexts } from "./tags";
import { terminalLabel, terminalName } from "./terminals";
import { parseProject } from "./validate";

const texts = (prims: Prim[]) => prims.flatMap((x) => (x.t === "text" ? [x] : []));
function sheet() {
  const p = newProject("t");
  return { p, pg: p.pages[0]!.id };
}
function psu(p: ReturnType<typeof sheet>["p"], tag = "G1") {
  const pins: Record<string, PinInfo> = { L: { group: "MAINS" }, N: { group: "MAINS" }, E: { group: "MAINS" }, "+": { group: "24V OUT" }, "-": { group: "24V OUT" } };
  return addPlant(p, tag, "24 V DC power supply", ["L", "N", "E", "+", "-"], { pins });
}

describe("v0.7 step 3: E4, a terminal's number and id", () => {
  test("a terminal's number is a whole number; a name given for one is its id, on a number of its own", () => {
    const { p } = sheet();
    const g = psu(p);
    expect(g.terminals).toEqual(["1", "2", "3", "4", "5"]);
    expect(g.terminals.map((t) => g.pins?.[t]?.id)).toEqual(["L", "N", "E", "+", "-"]);
    expect(g.terminals.map((t) => g.pins?.[t]?.group)).toEqual(["MAINS", "MAINS", "MAINS", "24V OUT", "24V OUT"]);
    expect(() => addPin(p, g.id, "BAT+")).toThrow(/whole number/);
    expect(() => updatePin(p, g.id, "1", { number: "L1" })).toThrow(/whole number/);
    // An id can be on several terminals; numbers are each its own.
    updatePin(p, g.id, "5", { id: "+" });
    // A number in use swaps with it (v0.8 E31): 5 typed as 4, the two change places.
    updatePin(p, g.id, "5", { group: "OTHER" });
    updatePin(p, g.id, "5", { number: "4" });
    expect([g.pins?.["4"]?.group, g.pins?.["5"]?.group]).toEqual(["OTHER", "24V OUT"]);
    expect(FORMAT_VERSION).toBeGreaterThanOrEqual(30);
  });

  test("with an id: the number in a square box at the edge at 2.5 mm, the id small beside it, inside (v0.8 E144); hidden, the id alone", () => {
    const { p, pg } = sheet();
    const g = psu(p);
    const v = placePlantView(p, pg, g.id, [20, 20]);
    const lay = viewLayout(v);
    // The number's box on the edge; the id's line beside it inside.
    expect([lay.numH, lay.idH]).toEqual([2, 2]);
    const ts = texts(localGeometry(v, elementTexts(v, p)).prims);
    const one = ts.find((x) => x.text === "1")!;
    const l = ts.find((x) => x.text === "L")!;
    expect([one.size > l.size, !!one.vertical, !!l.vertical]).toEqual([true, false, false]);
    expect(one.at[1]).toBeLessThan(l.at[1]);
    updatePlant(p, g.id, { hideNumbers: true });
    const hidden = viewLayout(v);
    expect([hidden.numH, hidden.rowH]).toEqual([0, 2]);
    expect(texts(localGeometry(v, elementTexts(v, p)).prims).some((x) => x.text === "1")).toBe(false);
    expect(parseProject(JSON.parse(JSON.stringify(p))).plant[0]!.hideNumbers).toBe(true);
  });

  test("no ids: one row of boxes, each number at 2.5 mm; a view's rows stay even", () => {
    const { p, pg } = sheet();
    const sw = addPlant(p, "B1", "Pressure switch", ["1", "2", "3"]);
    const v = placePlantView(p, pg, sw.id, [20, 20]);
    expect(viewLayout(v).rowH).toBe(2);
    const n = texts(localGeometry(v, elementTexts(v, p)).prims).find((x) => x.text === "2")!;
    expect([n.size, !!n.vertical]).toEqual([localGeometry(v, "").prims.flatMap((x) => (x.t === "text" && x.role === "term" ? [x.size] : []))[0], false]);
    // Mixed: L and N with ids, 3 to 5 without: every terminal one box just off the edge (v0.8 E144, v0.9 E757), the row
    // as deep as the names beside the boxes need.
    const fc = addPlant(p, "U1", "Fan controller", ["1", "2", "3", "4", "5"], { pins: { "1": { id: "L" }, "2": { id: "N" } } });
    const fv = placePlantView(p, pg, fc.id, [60, 20]);
    const lay = viewLayout(fv);
    const rects = localGeometry(fv, "").prims.filter((x) => x.t === "poly");
    const heights = rects.map((r) => (r.t === "poly" ? Math.max(...r.pts.map((q) => q[1])) - Math.min(...r.pts.map((q) => q[1])) : 0));
    expect(heights.filter((h) => Math.abs(h - 1.45) < 1e-9).length).toBe(5);
    expect(lay.rowH).toBe(4);
  });

  test("an id longer than two characters is written up its box, the short ones across (v0.8 E15); the view grows taller for it", () => {
    const { p, pg } = sheet();
    // With *Hide terminal numbers*: the id is at the edge, as it's written with numbers shown (v0.8 E352, turning
    // round E144's and E15's id in the box): small, never turned, a long one and a short one alike.
    const short = addPlant(p, "U1", "", ["11", "12", "14"], { pins: { "11": { id: "C" }, "12": { id: "NC" }, "14": { id: "NO" } } });
    const long = addPlant(p, "U2", "", ["11", "12", "14"], { pins: { "11": { id: "COM" }, "12": { id: "NC" }, "14": { id: "NO" } } });
    short.hideNumbers = true;
    long.hideNumbers = true;
    const a = viewLayout(placePlantView(p, pg, short.id, [20, 20]));
    const vb = placePlantView(p, pg, long.id, [60, 20]);
    const b = viewLayout(vb);
    expect(b.h).toBe(a.h);
    const nc = texts(localGeometry(vb, "").prims).find((x) => x.text === "NC")!;
    const com = texts(localGeometry(vb, "").prims).find((x) => x.text === "COM")!;
    expect([!!nc.vertical, !!com.vertical]).toEqual([false, false]);
    expect(nc.size).toBe(com.size);
    // Boxes stay 2 wide and 3 apart.
    expect(b.terms.map((t) => t.x)).toEqual([0, 3, 6]);
  });

  test("what a terminal is called: its id, told apart in brackets where repeated; a wire marker's is just what's printed", () => {
    const { p } = sheet();
    const r = addPlant(p, "U1", "", ["61", "62", "64", "71", "72"], { pins: { "61": { id: "RET", group: "IN 1" }, "62": { id: "RET", group: "IN 2" }, "64": { id: "S" } } });
    expect(terminalLabel(r, "61")).toBe("RET (61)");
    expect(terminalLabel(r, "64")).toBe("S");
    expect(terminalLabel(r, "71")).toBe("71");
    // Numbers hidden only once every terminal has an id (v0.8 E384).
    updatePlant(p, r.id, { pins: { ...r.pins, "71": { id: "A" }, "72": { id: "B" } } });
    updatePlant(p, r.id, { hideNumbers: true });
    expect(terminalLabel(r, "62")).toBe("RET (IN 2)");
    expect(terminalName(r, "62")).toBe("RET");
  });

  test("the one-line entry puts names into Id, numbered on from the highest; whole numbers are numbers; typed again, a terminal keeps its number", () => {
    const q = parseQuickEntry("Mains: L N E | Run: 1 2 | Running: C NO NC");
    expect(q.terminals).toEqual(["3", "4", "5", "1", "2", "6", "7", "8"]);
    expect(["3", "4", "5", "6", "7", "8"].map((t) => q.pins[t]?.id)).toEqual(["L", "N", "E", "C", "NO", "NC"]);
    // The form is guessed from the ids.
    expect(q.points.map((x) => x.form)).toEqual(["supply-in", "powered-in", "contact"]);
    const { p } = sheet();
    const it = addPlant(p, "U1", "", q.terminals, { points: q.points, pins: q.pins });
    expect(formatQuickEntry(it)).toBe("Mains: L N E | Run: 1 2 | Running: C NO NC");
    setQuickEntry(p, it.id, "Mains: L N E | Run: 1 2 | Running: C NO NC | Fault: C NO");
    expect(it.terminals.slice(0, 8)).toEqual(["3", "4", "5", "1", "2", "6", "7", "8"]);
    // Fault's C and NO are terminals of their own: an id repeats, a number doesn't.
    expect(it.terminals.slice(8)).toEqual(["9", "10"]);
    expect(terminalLabel(it, "9")).toBe("C (9)");
  });

  test("wiring and points can name a terminal by an id only one has; the wire holds its number", () => {
    const { p, pg } = sheet();
    const g = psu(p);
    const v = placePlantView(p, pg, g.id, [20, 40]);
    const t = placePlantView(p, pg, addPlant(p, "U1", "", ["1", "2"]).id, [60, 40]);
    const w = connect(p, pg, [v.id, "L"], [t.id, "1"]);
    expect(w.from).toEqual([v.id, "1"]);
    // The old way of keeping a shared name apart (R2.C) is gone: every terminal has its own number.
    const r = addPlant(p, "K1", "", ["R1.C", "R2.C"]);
    expect(r.terminals.map((x) => [x, r.pins?.[x]?.id])).toEqual([["1", "C"], ["2", "C"]]);
  });

  test("a module's channels: numbers at 2.5 mm, ids small beside them (v0.8 E144); Generate is as it was", () => {
    const { p, pg } = sheet();
    const c = addController(p, "C");
    const m = addModule(p, c.id, { type: "ao", channels: 2 });
    const v = placePlantView(p, pg, m.id, [20, 20]);
    const ts = texts(localGeometry(v, elementTexts(v, p)).prims);
    const ids = ts.filter((x) => m.terminals.some((k) => m.pins?.[k]?.id === x.text));
    const nums = ts.filter((x) => m.terminals.includes(x.text));
    expect(ids.length).toBeGreaterThan(0);
    expect(Math.max(...ids.map((x) => x.size))).toBeLessThan(Math.min(...nums.map((x) => x.size)));
    // Properties name a point's terminals by their ids.
    expect(roleProblems(m, m.points![0]!).join(" ")).not.toMatch(/\b\d+ has no role/);
  });
});

describe("v0.7 step 3: E12, a plant view's group names are 1.8 mm", () => {
  test("group names at 1.8 mm, still capitals; a module's heading stays 2.5 mm; tags 2.5 mm", () => {
    const { p, pg } = sheet();
    const g = psu(p);
    const v = placePlantView(p, pg, g.id, [20, 20]);
    const ts = texts(localGeometry(v, elementTexts(v, p)).prims);
    const mains = ts.find((x) => x.text === "MAINS")!;
    const tag = ts.find((x) => x.role === "tag")!;
    expect(mains.size).toBeLessThan(tag.size);
    const c = addController(p, "C");
    const m = addModule(p, c.id, { type: "ao", channels: 2 });
    const mv = placePlantView(p, pg, m.id, [20, 60]);
    const heading = texts(localGeometry(mv, elementTexts(mv, p)).prims).find((x) => x.text === "ANALOGUE OUTPUTS")!;
    expect(heading.size).toBe(tag.size);
  });
});

describe("v0.7 step 3: E6, a plant's mark sits on the bottom edge of its box", () => {
  test("centred on the bottom line, white behind it; no room kept at the end; a unit taller; the text lower by its outside half", () => {
    const { p, pg } = sheet();
    const plain = psu(p);
    const marked = psu(p, "G2");
    marked.mark = "power-supply";
    updatePlant(p, marked.id, {});
    const a = viewLayout(placePlantView(p, pg, plain.id, [20, 20]));
    const vb = placePlantView(p, pg, marked.id, [60, 20]);
    const b = viewLayout(vb);
    expect(b.w).toBe(a.w);
    expect(b.h - a.h).toBe(1);
    expect(b.mark!.edge).toBe("bottom");
    expect(b.mark!.at).toEqual([(b.left + b.right) / 2, b.bottom]);
    const prims = localGeometry(vb, elementTexts(vb, p)).prims;
    const backing = prims.find((x) => x.t === "poly" && x.bg)!;
    const ys = backing.t === "poly" ? backing.pts.map((q) => q[1]) : [];
    expect(Math.min(...ys)).toBeLessThan(b.bottom);
    expect(Math.max(...ys)).toBeGreaterThan(b.bottom);
    // The tag starts below the mark's outside half.
    const tag = texts(prims).find((x) => x.role === "tag")!;
    expect(tag.at[1]).toBeGreaterThan(Math.max(...ys));
  });

  test("it slides round the outline and goes back; a view with its terminals on the bottom starts it on the top line", () => {
    const { p, pg } = sheet();
    const g = psu(p);
    g.mark = "fan";
    updatePlant(p, g.id, {});
    const v = placePlantView(p, pg, g.id, [20, 20]);
    const lay = viewLayout(v);
    const t = nearestOnOutline(lay, [lay.right + 0.3, (lay.top + lay.bottom) / 2]);
    setViewMarkAt(p, pg, v.id, t);
    expect(viewLayout(v).mark!.edge).toBe("right");
    expect(outlinePoint(lay, t).at[0]).toBe(lay.right);
    setViewMarkAt(p, pg, v.id, null);
    expect(v.params.markAt).toBeUndefined();
    setViewSide(p, pg, v.id, "bottom");
    expect(viewLayout(v).mark!.edge).toBe("top");
  });
});

describe("v0.7 step 3: E3, a link end can be turned by hand", () => {
  test("R turns it a quarter turn and it stays turned when its wire moves; Follow the wire puts it back", async () => {
    const { addElement, followWire, rotateElements } = await import("./ops");
    const { turnLinkEnds } = await import("./routing");
    const { p, pg } = sheet();
    const k = addElement(p, pg, "coil", [20, 20]);
    const end = addElement(p, pg, "link", [20, 40]);
    connect(p, pg, [k.id, "A2"], [end.id, "1"]);
    const page = p.pages[0]!;
    turnLinkEnds(page);
    const along = end.rot;
    rotateElements(p, pg, [end.id]);
    expect(end.rot).toBe(((along + 90) % 360) as typeof end.rot);
    expect(end.params.turned).toBe(true);
    // Routed again, it stays as turned.
    turnLinkEnds(page);
    expect(end.rot).toBe(((along + 90) % 360) as typeof end.rot);
    // Kept in the file.
    expect(parseProject(JSON.parse(JSON.stringify(p))).pages[0]!.elements.find((e) => e.id === end.id)!.params.turned).toBe(true);
    followWire(p, pg, end.id);
    expect(end.params.turned).toBeUndefined();
    expect(end.rot).toBe(along);
  });
});
