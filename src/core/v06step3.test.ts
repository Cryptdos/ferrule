/** v0.6 step 3: drawing (design-v0.6.md §4). */
import { describe, expect, test } from "bun:test";
import { newProject, type Element, type Page, type Segment } from "./model";
import { addElement, addPage, addPlant, linkFromSource, placePlantView, setBoundary } from "./ops";
import { inLabelBlock, labelBlockRect, localGeometry, PLANT, viewLayout, requireSymbol, segsWidth, tagWithPlaces, terminalPoint, type Prim } from "./symbols";
import { textUnits, type Vec } from "./geometry";
import { CAP_HEIGHT, textWidth } from "./textwidth";
import { elementTexts } from "./tags";
import { linkPlace, locate } from "./xref";
import { moduleTitle, otherViewPlaces } from "./modules";
import { fanIn, fannedTextAt, fanOffsets, routeOf } from "./wires";
import { CELL_PITCH, freeCellX } from "./blocks";
import { addController, addModule } from "./controllers";

const sheet = () => {
  const p = newProject("t");
  return { p, pg: p.pages[0]!.id };
};
const brackets = (el: Element) => localGeometry(el, "U1").prims.filter((q) => q.t === "line" && q.pts.length === 4 && q.w !== undefined);

describe("v0.6 step 3: E1, terminals 3 apart and a bracket for each group", () => {
  test("a view's terminals are 3 apart in boxes 2 wide, so a two- and a three-pole part wire straight down", () => {
    const { p, pg } = sheet();
    const item = addPlant(p, "U1", "Fan", ["L", "N", "L1", "L2", "L3"], { pins: { L: { group: "LINE" }, N: { group: "LINE" }, L1: { group: "SUPPLY" }, L2: { group: "SUPPLY" }, L3: { group: "SUPPLY" } } });
    const v = placePlantView(p, pg, item.id, [20, 76]);
    const lay = viewLayout(v);
    const xs = lay.terms.map((t) => t.x);
    expect(xs[1]! - xs[0]!).toBe(3);
    expect(xs[3]! - xs[2]!).toBe(3);
    expect(xs[4]! - xs[3]!).toBe(3);
    // Boxes 2 wide: a unit between them.
    const boxes = localGeometry(v, "U1").prims.filter((q) => q.t === "poly" && q.pts[0]![1] === 0 && q.pts.length >= 4);
    expect(boxes.length).toBe(5);
    for (const b of boxes) if (b.t === "poly") expect(Math.max(...b.pts.map((q) => q[0])) - Math.min(...b.pts.map((q) => q[0]))).toBe(PLANT.box);
    // A two-pole and a three-pole breaker over them: their poles are 3 apart too.
    const q2 = addElement(p, pg, "isolator", [terminalPoint(v, "L")![0], 30], { params: { poles: 2 } });
    const q3 = addElement(p, pg, "isolator", [terminalPoint(v, "L1")![0], 30], { params: { poles: 3 } });
    expect(terminalPoint(q2, "4")![0]).toBe(terminalPoint(v, "N")![0]);
    expect(terminalPoint(q3, "4")![0]).toBe(terminalPoint(v, "L2")![0]);
    expect(terminalPoint(q3, "6")![0]).toBe(terminalPoint(v, "L3")![0]);
  });

  test("each named group has a bracket, a group of one too; terminals with no group have none", () => {
    const { p, pg } = sheet();
    const named = addPlant(p, "U1", "", ["1", "2", "3"], { pins: { "1": { group: "POWER" }, "2": { group: "POWER" }, "3": { group: "FAULT" } } });
    const v = placePlantView(p, pg, named.id, [20, 76]);
    const bs = brackets(v);
    expect(bs.length).toBe(2);
    // From the outside edge of the first box to the outside edge of the last, ends turned up.
    const lay = viewLayout(v);
    const power = bs.find((b) => b.t === "line" && b.pts[0]![0] === lay.terms[0]!.x - 1)!;
    expect(power.t === "line" && power.pts[2]![0]).toBe(lay.terms[1]!.x + 1);
    expect(power.t === "line" && power.pts[0]![1] < power.pts[1]![1]).toBe(true);
    const plain = addPlant(p, "U2", "", ["1", "2"]);
    expect(brackets(placePlantView(p, pg, plain.id, [80, 76])).length).toBe(0);
  });

  test("the bracket goes under a row of ids, a clear unit below them, and the view is 1.1 taller for it", () => {
    const { p, pg } = sheet();
    const withIds = addPlant(p, "U1", "", ["1", "2"], { pins: { "1": { group: "RELAY", id: "C" }, "2": { group: "RELAY", id: "NO" } } });
    const lay = viewLayout(placePlantView(p, pg, withIds.id, [20, 76]));
    // A second view, all its terminals named (a further one starts empty, v0.8 E61).
    const b = brackets(placePlantView(p, pg, withIds.id, [60, 76], withIds.terminals))[0]!;
    expect(b.t === "line" && b.pts[1]![1]).toBeGreaterThan(lay.rowH);
    const plain = addPlant(p, "U2", "", ["1", "2"]);
    expect(lay.h - viewLayout(placePlantView(p, pg, plain.id, [100, 76])).h).toBeCloseTo(1.1 + lay.idH, 6);
  });

  test("on a side the terminals are 3 apart and the bracket runs alongside them", () => {
    const { p, pg } = sheet();
    const item = addPlant(p, "U1", "", ["1", "2"], { pins: { "1": { group: "POWER" }, "2": { group: "POWER" } } });
    for (const side of ["left", "right", "bottom"]) {
      const v = placePlantView(p, pg, item.id, [20, 40], item.terminals);
      v.params.side = side;
      const g = localGeometry(v, "U1");
      const ts = g.terminals;
      const along = side === "bottom" ? 0 : 1;
      expect(Math.abs(ts[1]!.at[along] - ts[0]!.at[along])).toBe(3);
      expect(brackets(v).length).toBe(1);
      expect(viewLayout(v).bracketOn(side as "left")).toBe(PLANT.bracketRoom);
    }
  });

  test("a module view's channels each have a bracket over their ids", () => {
    const { p, pg } = sheet();
    const c = addController(p, "Outstation");
    const m = addModule(p, c.id, { type: "di", channels: 4 });
    const v = placePlantView(p, pg, m.id, [10, 30]);
    expect(brackets(v).length).toBe(m.points!.length);
  });

  test("terminals on the boundary are at least 3 apart: one dropped closer moves along", () => {
    expect(CELL_PITCH).toBe(3);
    const { p, pg } = sheet();
    setBoundary(p, pg, 70);
    addElement(p, pg, "terminal", [30, 70]);
    const page = p.pages[0]!;
    expect(Math.abs(freeCellX(page, 31, new Set()) - 30)).toBeGreaterThanOrEqual(3);
  });

  test("a view is 1 unit wider for every terminal after the first in each group", () => {
    const { p, pg } = sheet();
    const one = addPlant(p, "U1", "", ["1", "2", "3", "4"], { pins: Object.fromEntries(["1", "2", "3", "4"].map((t) => [t, { group: "SIXTEEN CHARACTER" }])) });
    const lay = viewLayout(placePlantView(p, pg, one.id, [20, 40]));
    expect(lay.terms.at(-1)!.x - lay.terms[0]!.x).toBe(9);
  });
});

import { canFlip, canRotate, viewLeastWidth, viewWidth } from "./symbols";
import { rotateElements, setFlip, setViewSpan, connect, moveElements, updateElement } from "./ops";
import { parseProject } from "./validate";
import { routePage } from "./routing";

describe("v0.6 step 3: E5, which part flips and which turns", () => {
  test("only a changeover, a selector with changeover poles and the incoming supply flip (no plant view, v0.7 E8)", () => {
    const { p, pg } = sheet();
    const add = (s: string, params: Record<string, string | number | boolean> = {}) => addElement(p, pg, s, [20, 20], { params });
    expect(canFlip(add("contact", { contact: "co" }))).toBe(true);
    expect(canFlip(add("contact"))).toBe(false);
    expect(canFlip(add("selector", { changeover: true }))).toBe(true);
    expect(canFlip(add("selector"))).toBe(false);
    expect(canFlip(add("supply"))).toBe(true);
    for (const s of ["pushbutton", "isolator", "fuse", "coil", "lamp", "motor", "transformer", "terminal", "socket", "plug-socket", "earth", "busbar", "rail", "connector-block", "text", "box", "arrow", "image"]) expect(canFlip(add(s))).toBe(false);
    const item = addPlant(p, "U1", "", ["1"]);
    expect(canFlip(placePlantView(p, pg, item.id, [40, 76]))).toBe(false);
    const c = addController(p, "X");
    const m = addModule(p, c.id, { type: "di", channels: 2 });
    expect(canFlip(placePlantView(p, pg, m.id, [10, 30]))).toBe(false);
  });

  test("R turns only the incoming supply, a cable screen, a strip line and a picture all ways, text and tables level or up the page", () => {
    const { p, pg } = sheet();
    const add = (s: string) => addElement(p, pg, s, [20, 20]);
    // A link end turns too, by hand (v0.7 E3).
    for (const s of ["supply", "screen", "strip-line", "image", "link"]) expect(canRotate(add(s))).toBe(true);
    for (const s of ["contact", "terminal", "socket", "plug-socket", "earth", "busbar", "rail", "plant-view", "arrow", "polygon", "box", "highlight", "callout", "transformer"]) expect(canRotate({ symbol: s })).toBe(false);
    const t = add("legend");
    rotateElements(p, pg, [t.id]);
    expect(t.rot).toBe(270);
    rotateElements(p, pg, [t.id]);
    expect(t.rot).toBe(0);
    expect(() => rotateElements(p, pg, [add("earth").id])).toThrow("An earth doesn't turn");
  });

  test("flipped, only the symbol turns over: a selector's position names, tag and label stay put", () => {
    const { p, pg } = sheet();
    const s = addElement(p, pg, "selector", [30, 30], { label: "DUTY", params: { changeover: true, positions: "3", pos1: "SF1", pos0: "OFF", pos2: "SF2" } });
    const texts = () => Object.fromEntries(localGeometry(s, { tag: "S1", label: "DUTY" }).prims.filter((q) => q.t === "text").map((q) => [q.t === "text" ? q.text : "", q.t === "text" ? q.at : null]));
    const was = texts();
    setFlip(p, pg, [s.id], true);
    const now = texts();
    for (const k of ["SF1", "OFF", "SF2", "S1", "DUTY"]) expect(now[k]).toEqual(was[k]);
  });

  test("a part flipped or turned that no longer can be is drawn the usual way", () => {
    const { p, pg } = sheet();
    const k = addElement(p, pg, "contact", [20, 20], { params: { contact: "co" } });
    setFlip(p, pg, [k.id], true);
    const e = addElement(p, pg, "earth", [40, 40]);
    const raw = JSON.parse(JSON.stringify(p));
    raw.pages[0].elements.find((x: { id: string }) => x.id === k.id).params.contact = "no";
    raw.pages[0].elements.find((x: { id: string }) => x.id === e.id).rot = 90;
    const back = parseProject(raw);
    expect(back.pages[0]!.elements.find((x) => x.id === k.id)!.flip).toBeUndefined();
    expect(back.pages[0]!.elements.find((x) => x.id === e.id)!.rot).toBe(0);
  });

  test("a link end points along its wire, and turns with it when the wire is moved", () => {
    const { p, pg } = sheet();
    const page = p.pages[0]!;
    const lamp = addElement(p, pg, "lamp", [40, 20]);
    const link = addElement(p, pg, "link", [40, 40]);
    connect(p, pg, [lamp.id, "-V"], [link.id, "1"]);
    routePage(null, page);
    expect(link.rot).toBe(0);
    // The wire now comes from the left: it points right, away from it.
    moveElements(p, pg, [lamp.id], [-30, 20]);
    routePage(null, page);
    expect(link.rot).toBe(270);
  });
});

describe("v0.6 step 3: E2, the earth block", () => {
  const nums = (g: ReturnType<typeof localGeometry>) => g.terminals.filter((t) => /^\d+$/.test(t.name));
  test("vertical: a single strip 2 wide, terminals on the left; a double 4 wide, odd left and even right", () => {
    const { p, pg } = sheet();
    const single = localGeometry(addElement(p, pg, "connector-block", [20, 20], { params: { terminals: 6, strip: "single" } }), "");
    expect([single.body.w, single.body.h]).toEqual([2, 12]);
    expect(new Set(nums(single).map((t) => t.dir))).toEqual(new Set(["left"]));
    const dbl = localGeometry(addElement(p, pg, "connector-block", [40, 20], { params: { terminals: 6, strip: "double" } }), "");
    expect([dbl.body.w, dbl.body.h]).toEqual([4, 6]);
    const t = Object.fromEntries(dbl.terminals.map((x) => [x.name, x]));
    expect([t["1"]!.dir, t["2"]!.dir, t["3"]!.dir]).toEqual(["left", "right", "left"]);
    // 1 and 2 opposite each other.
    expect(t["1"]!.at[1]).toBe(t["2"]!.at[1]);
    expect(t["3"]!.at[1] - t["1"]!.at[1]).toBe(2);
  });

  test("R switches it to horizontal: terminals 3 apart, odd along the top and even along the bottom, an end point at each end", () => {
    const { p, pg } = sheet();
    const b = addElement(p, pg, "connector-block", [40, 20], { params: { terminals: 12, strip: "double" } });
    rotateElements(p, pg, [b.id]);
    const g = localGeometry(b, "");
    const t = Object.fromEntries(g.terminals.map((x) => [x.name, x]));
    expect([t["1"]!.dir, t["2"]!.dir]).toEqual(["up", "down"]);
    expect(t["3"]!.at[0] - t["1"]!.at[0]).toBe(3);
    expect([t.E1!.dir, t.E2!.dir]).toEqual(["left", "right"]);
    const single = addElement(p, pg, "connector-block", [40, 60], { params: { terminals: 24, strip: "single" } });
    rotateElements(p, pg, [single.id]);
    const s = localGeometry(single, "");
    expect(new Set(nums(s).map((x) => x.dir))).toEqual(new Set(["up"]));
    expect(s.body.w).toBe(72);
  });

  test("2 to 24 terminals; made double from an odd single strip, it goes up to the next even number", () => {
    const { p, pg } = sheet();
    const b = addElement(p, pg, "connector-block", [20, 20], { params: { terminals: 5, strip: "single" } });
    updateElement(p, pg, b.id, { params: { strip: "double" } });
    expect(b.params.terminals).toBe(6);
    expect(localGeometry(b, "").terminals.filter((t) => /^\d+$/.test(t.name)).length).toBe(6);
  });

  test("it's called Earth block", () => {
    expect(requireSymbol("connector-block").name).toBe("Earth block");
  });
});

describe("v0.6 step 3: E6, a typed width is the width drawn", () => {
  test("with a mark, the typed width is the view's width edge to edge; at or under the least it follows the least", () => {
    const { p, pg } = sheet();
    const item = addPlant(p, "U1", "", ["1", "2"], { pins: { "1": { group: "RUN" }, "2": { group: "RUN" } } });
    item.mark = "fan";
    for (const [mark, letters] of [["fan", ""], ["other", "IAQ"]] as const) {
      const v = placePlantView(p, pg, item.id, [20, 40], item.terminals);
      v.params.pmark = mark;
      v.params.pmarkt = letters;
      const least = viewLeastWidth(v);
      expect(Number.isInteger(least)).toBe(true);
      expect(viewWidth(v)).toBe(least);
      setViewSpan(p, pg, v.id, least + 4);
      expect(viewWidth(v)).toBe(least + 4);
      setViewSpan(p, pg, v.id, least);
      expect(v.params.span).toBeUndefined();
      expect(viewWidth(v)).toBe(least);
    }
  });
});

describe("v0.6 step 3: E7, the transformer", () => {
  test("form 2, 8 units tall, an unnamed earth terminal 5 right of P1, and the safety mark when ticked", () => {
    const { p, pg } = sheet();
    const t = addElement(p, pg, "transformer", [20, 20]);
    const g = localGeometry(t, "T1");
    const at = Object.fromEntries(g.terminals.map((x) => [x.name, x.at]));
    expect([at.P1, at.P2, at.S1, at.S2]).toEqual([[0, -4], [3, -4], [0, 4], [3, 4]]);
    expect(at.E).toEqual([5, 0]);
    expect(g.prims.some((q) => q.t === "text" && q.text === "E")).toBe(false);
    expect(g.prims.filter((q) => q.t === "arc").length).toBe(6);
    expect(requireSymbol("transformer").params.some((x) => x.key === "screen")).toBe(false);
    const circles = (el: typeof t) => localGeometry(el, "T1").prims.filter((q) => q.t === "circle" && !q.fill).length;
    expect(circles(t)).toBe(0);
    updateElement(p, pg, t.id, { params: { safety: true } });
    expect(circles(t)).toBe(2);
  });
});

describe("v0.6 step 3: E13, a link end's place over its label, one block", () => {
  test("the place sits over the label and the two drag together", () => {
    const { p, pg } = sheet();
    const a = addElement(p, pg, "link", [20, 20], { label: "FAN RUN" });
    const texts = { tag: "", label: "FAN RUN", xref: "(2-14)" };
    for (const rot of [0, 90, 180, 270] as const) {
      a.rot = rot;
      const g = localGeometry(a, texts);
      const lab = g.prims.find((q) => q.t === "text" && q.role === "label") as Extract<Prim, { t: "text" }>;
      const ref = g.prims.find((q) => q.t === "text" && q.role === "xref") as Extract<Prim, { t: "text" }>;
      expect(ref.at[1]).toBeLessThan(lab.at[1]);
      expect(ref.at[0]).toBe(lab.at[0]);
      expect(ref.anchor).toBe(lab.anchor);
      expect(inLabelBlock(ref)).toBe(true);
    }
    // Dragged: both go.
    a.rot = 0;
    const before = labelBlockRect(a, localGeometry(a, texts))!;
    a.labelAt = [3, -2];
    const g = localGeometry(a, texts);
    const after = labelBlockRect(a, g)!;
    expect([after.x - before.x, after.y - before.y]).toEqual([3, -2]);
    const ref = g.prims.find((q) => q.t === "text" && q.role === "xref") as Extract<Prim, { t: "text" }>;
    const was = localGeometry({ ...a, labelAt: undefined }, texts).prims.find((q) => q.t === "text" && q.role === "xref") as Extract<Prim, { t: "text" }>;
    expect(ref.at[0] - was.at[0]).toBe(3);
    // An unlinked end has no place: its label alone, on the wire's line on a horizontal end.
    a.rot = 270;
    a.labelAt = undefined;
    const lone = localGeometry(a, { tag: "", label: "FAN RUN", xref: "" });
    const lab = lone.prims.find((q) => q.t === "text" && q.role === "label") as Extract<Prim, { t: "text" }>;
    // At 1.8 mm since v0.8 E35.
    expect(lab.at[1]).toBeCloseTo((textUnits("detail") * CAP_HEIGHT) / 2, 9);
  });
});

describe("v0.6 step 3: E26, a link end's place carries a letter when it shares a column", () => {
  const pair = () => {
    const p = newProject("t");
    const s1 = p.pages[0]!.id;
    const s2 = addPage(p, "Two").id;
    // Column 24 of sheet 1, top down: a terminal, a source, a coil and a destination.
    addElement(p, s1, "terminal", [47, 10]);
    const src = addElement(p, s1, "link", [47, 20]);
    addElement(p, s1, "coil", [47, 30]);
    const dst = addElement(p, s1, "link", [47, 50], { params: { source: false } });
    const far1 = addElement(p, s2, "link", [20, 20], { params: { source: false } });
    const far2 = addElement(p, s2, "link", [60, 20]);
    linkFromSource(p, src.id, far1.id);
    linkFromSource(p, far2.id, dst.id);
    return { p, s1, src, dst, far1, far2 };
  };

  test("the highest keeps the plain place; those below get A, B, C; only link ends count", () => {
    const { p, src, dst, far1, far2 } = pair();
    expect(elementTexts(far1, p).xref).toBe("(1-24)");
    expect(elementTexts(far2, p).xref).toBe("(1-24A)");
    expect(linkPlace(locate(p, dst.id)!.page, dst)).toBe("1-24A");
    expect(linkPlace(locate(p, src.id)!.page, src)).toBe("1-24");
    // Three in one column.
    const third = addElement(p, p.pages[0]!.id, "link", [46, 70]);
    expect(linkPlace(p.pages[0]!, third)).toBe("1-24B");
  });

  test("worked out live: move one up past the other and both partners' brackets swap", () => {
    const { p, s1, dst, far1, far2 } = pair();
    moveElements(p, s1, [dst.id], [0, -40]);
    expect(elementTexts(far2, p).xref).toBe("(1-24)");
    expect(elementTexts(far1, p).xref).toBe("(1-24A)");
  });
});

describe("v0.6 step 3: E28, a plant drawn more than once says where else it's drawn", () => {
  const runs = (el: Element, p: ReturnType<typeof newProject>) =>
    localGeometry(el, elementTexts(el, p)).prims.flatMap((q) => (q.t === "text" && q.block ? [q] : []));

  test("each view prints its other views' places after its tag, smaller, on the tag's line", () => {
    const p = newProject("t");
    const pages = [p.pages[0]!.id, addPage(p, "2").id, addPage(p, "3").id];
    const fan = addPlant(p, "U1", "Fan", ["1", "2", "3"]);
    const v1 = placePlantView(p, pages[0]!, fan.id, [22, 60], ["1"]);
    placePlantView(p, pages[1]!, fan.id, [48, 60], ["2"]);
    placePlantView(p, pages[2]!, fan.id, [78, 60], ["3"]);
    expect(otherViewPlaces(p, v1)).toEqual(["2-25", "3-40"]);
    const t = runs(v1, p);
    const tag = t.find((q) => q.role === "tag")!;
    const places = t.find((q) => q.role === "xref")!;
    expect(tag.text).toBe("U1");
    expect(places.text).toBe("(2-25, 3-40)");
    expect(places.at[1]).toBe(tag.at[1]);
    expect(places.at[0]).toBeGreaterThan(tag.at[0] + textWidth("U1", tag.size));
    expect(places.size).toBeCloseTo(textUnits("detail"), 9);
    expect(tag.size).toBeCloseTo(textUnits("tag"), 9);
    // A plant drawn once prints none.
    const once = addPlant(p, "U2", "", ["1"]);
    const v = placePlantView(p, pages[0]!, once.id, [100, 60]);
    expect(runs(v, p).some((q) => q.role === "xref")).toBe(false);
    expect(elementTexts(v, p).views).toBeUndefined();
  });

  test("two views on one sheet; five wrap at a comma within the view plus 1.5 each side", () => {
    const p = newProject("t");
    const pg = p.pages[0]!.id;
    const vav = addPlant(p, "VAV-01", "", ["1", "2", "3", "4", "5"]);
    const views = [10, 30, 50, 70, 90].map((x, i) => placePlantView(p, pg, vav.id, [x, 60], [String(i + 1)]));
    expect(otherViewPlaces(p, views[0]!)).toEqual(["1-16", "1-26", "1-36", "1-46"]);
    const t = runs(views[0]!, p).filter((q) => q.role === "xref");
    expect(t.length).toBeGreaterThan(1);
    expect(t.every((q) => /,$/.test(q.text) || /\)$/.test(q.text))).toBe(true);
    const lay = viewLayout(views[0]!);
    const width = Math.max(lay.right - lay.left + 3, 12);
    expect(tagWithPlaces("VAV-01", ["1-16", "1-26", "1-36", "1-46"], width).every((l) => segsWidth(l) <= width + 1e-9)).toBe(true);
  });

  test("a module split in two, and in three: each view lists its other views; no 'continued from'", () => {
    const p = newProject("t");
    const pages = [p.pages[0]!.id, addPage(p, "2").id, addPage(p, "3").id];
    const c = addController(p, "AHU-1 outstation");
    const m = addModule(p, c.id, { type: "di", channels: 12 });
    const pins = (a: number, b: number) => m.points!.slice(a, b).flatMap((x) => x.pins);
    const a = placePlantView(p, pages[0]!, m.id, [10, 25], pins(0, 4));
    const b = placePlantView(p, pages[1]!, m.id, [10, 25], pins(4, 8));
    expect(moduleTitle(p, a)).toMatch(/^A\S* \(2-6\) · /);
    expect(moduleTitle(p, b)).toMatch(/^A\S* \(1-6\) · /);
    expect(moduleTitle(p, b)).not.toMatch(/continued/);
    const c3 = placePlantView(p, pages[2]!, m.id, [40, 25], pins(8, 12));
    expect(moduleTitle(p, a)).toMatch(/\(2-6, 3-21\)/);
    expect(moduleTitle(p, c3)).toMatch(/\(1-6, 2-6\)/);
    // Drawn smaller after the tag, on the title row.
    const t = localGeometry(b, elementTexts(b, p)).prims.flatMap((q) => (q.t === "text" && q.role === "xref" ? [q] : []));
    expect(t.map((q) => q.text)).toEqual(["(1-6, 3-21)"]);
    expect(t[0]!.size).toBeCloseTo(textUnits("detail"), 9);
  });
});

describe("v0.6 step 3: E46, wires that share a terminal fan in", () => {
  /** A view with terminals +, -, G, 4 at y 60, and wires to them from link ends above, routed by hand. */
  const bus = () => {
    const p = newProject("t");
    const pg = p.pages[0]!.id;
    const page = p.pages[0]!;
    const item = addPlant(p, "U1", "Drive", ["+", "-", "G", "4"]);
    const v = placePlantView(p, pg, item.id, [60, 60]);
    const T = (n: string) => terminalPoint(v, n)!;
    const wire = (from: Vec, term: string, out = false) => {
      const k = addElement(p, pg, "link", from);
      const s = out ? connect(p, pg, [v.id, term], [k.id, "1"]) : connect(p, pg, [k.id, "1"], [v.id, term]);
      const t = T(term);
      const pts: Vec[] = [from, [t[0], from[1]], t];
      s.points = out ? pts.reverse() : pts;
      return s;
    };
    return { p, page, v, T, wire };
  };
  const route = (page: Page) => (s: Segment) => routeOf(page, s);

  test("two from above: 1 unit apart, centred, meeting the terminal over the last unit; the route kept is as it was", () => {
    const { page, T, wire } = bus();
    const a = wire([10, 30], "+");
    const b = wire([130, 30], "+", true);
    const kept = [a.points.map((q) => [...q]), b.points.map((q) => [...q])];
    const fans = fanIn(page, route(page));
    const t = T("+");
    const da = fans.get(a.id)!.points;
    const db = fans.get(b.id)!.points;
    // From the left, on the left; from the right, on the right (its route runs from the terminal).
    expect(da).toEqual([[10, 30], [t[0] - 0.5, 30], [t[0] - 0.5, t[1] - 1], t]);
    expect(db).toEqual([t, [t[0] + 0.5, t[1] - 1], [t[0] + 0.5, 30], [130, 30]]);
    expect([a.points, b.points]).toEqual(kept as Vec[][]);
  });

  test("three: one either side and one straight in; four share the same space", () => {
    const { page, T, wire } = bus();
    const three = [wire([10, 36], "-"), wire([10, 40], "-"), wire([130, 36], "-", true)];
    const four = [wire([10, 44], "G"), wire([10, 48], "G"), wire([130, 44], "G", true), wire([130, 48], "G", true)];
    const fans = fanIn(page, route(page));
    const across = (s: Segment, t: Vec) => {
      const pts = fans.get(s.id)?.points ?? s.points;
      const run = s.from[0] === s.to[0] ? pts : s.to[1] === "-" || s.to[1] === "G" ? pts[pts.length - 2]! : pts[1]!;
      return Math.round(((run as Vec)[0] - t[0]) * 1000) / 1000;
    };
    expect(three.map((s) => across(s, T("-"))).sort((x, y) => x - y)).toEqual([-1, 0, 1]);
    expect(fans.has(three.find((s) => across(s, T("-")) === 0)!.id)).toBe(false);
    expect(four.map((s) => across(s, T("G"))).sort((x, y) => x - y)).toEqual([-1, -0.333, 0.333, 1]);
    expect(fanOffsets(5)).toEqual([-1, -0.5, 0, 0.5, 1]);
  });

  test("two from above and one from below: only the two fan; junctions don't", () => {
    const p = newProject("t");
    const pg = p.pages[0]!.id;
    const page = p.pages[0]!;
    const t = addElement(p, pg, "terminal", [30, 40]);
    const up = terminalPoint(t, "1")!;
    const down = terminalPoint(t, "2")!;
    const la = addElement(p, pg, "link", [20, 20]);
    const lb = addElement(p, pg, "link", [40, 20]);
    const lc = addElement(p, pg, "link", [30, 60]);
    const a = connect(p, pg, [la.id, "1"], [t.id, "1"]);
    a.points = [[20, 20], [20, 30], [up[0], 30], up];
    const b = connect(p, pg, [lb.id, "1"], [t.id, "1"]);
    b.points = [[40, 20], [40, 30], [up[0], 30], up];
    const c = connect(p, pg, [t.id, "2"], [lc.id, "1"]);
    c.points = [down, [30, 60]];
    const fans = fanIn(page, route(page));
    expect([...fans.keys()].sort()).toEqual([a.id, b.id].sort());
    expect(fans.get(a.id)!.points[2]).toEqual([up[0] - 0.5, 30]);
    expect(fans.get(b.id)!.points[2]).toEqual([up[0] + 0.5, 30]);
    // A junction is a tee: wires meeting at one aren't fanned.
    const j = addElement(p, pg, "junction", [80, 40]);
    const lj = addElement(p, pg, "link", [70, 20]);
    const lk = addElement(p, pg, "link", [90, 20]);
    const x = connect(p, pg, [lj.id, "1"], [j.id, "j"]);
    x.points = [[70, 20], [70, 30], [80, 30], [80, 40]];
    const y = connect(p, pg, [lk.id, "1"], [j.id, "j"]);
    y.points = [[90, 20], [90, 30], [80, 30], [80, 40]];
    const again = fanIn(page, route(page));
    expect(again.has(x.id) || again.has(y.id)).toBe(false);
  });

  test("a straight wire turns out a unit from its far end; a label on the moved run goes with it, elsewhere it stays", () => {
    const { page, T, wire } = bus();
    const t = T("4");
    const a = wire([t[0], 20], "4");
    a.points = [[t[0], 20], t];
    const b = wire([130, 30], "4", true);
    const fans = fanIn(page, route(page));
    const da = fans.get(a.id)!.points;
    expect(da[0]).toEqual([t[0], 20]);
    expect(da[1]).toEqual([t[0] - 0.5, 21]);
    expect(da[da.length - 1]).toEqual(t);
    // A label on a's only run moves across with it; one on b's run along y 30 stays.
    expect(fannedTextAt([t[0] - 0.35, 40], fans.get(a.id))).toEqual([t[0] - 0.85, 40]);
    expect(fannedTextAt([100, 29.65], fans.get(b.id))).toEqual([100, 29.65]);
  });
});
