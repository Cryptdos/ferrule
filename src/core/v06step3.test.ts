/** v0.6 step 3: drawing (design-v0.6.md §4). */
import { describe, expect, test } from "bun:test";
import { newProject, type Element } from "./model";
import { addElement, addPlant, placePlantView, setBoundary } from "./ops";
import { localGeometry, PLANT, plantViewLayout, requireSymbol, sideViewLayout, terminalPoint } from "./symbols";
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
    const lay = plantViewLayout(v);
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
    const lay = plantViewLayout(v);
    const power = bs.find((b) => b.t === "line" && b.pts[0]![0] === lay.terms[0]!.x - 1)!;
    expect(power.t === "line" && power.pts[2]![0]).toBe(lay.terms[1]!.x + 1);
    expect(power.t === "line" && power.pts[0]![1] < power.pts[1]![1]).toBe(true);
    const plain = addPlant(p, "U2", "", ["1", "2"]);
    expect(brackets(placePlantView(p, pg, plain.id, [80, 76])).length).toBe(0);
  });

  test("the bracket goes under a row of ids, and the view is about 0.7 taller for it", () => {
    const { p, pg } = sheet();
    const withIds = addPlant(p, "U1", "", ["1", "2"], { pins: { "1": { group: "RELAY", id: "C" }, "2": { group: "RELAY", id: "NO" } } });
    const lay = plantViewLayout(placePlantView(p, pg, withIds.id, [20, 76]));
    const b = brackets(placePlantView(p, pg, withIds.id, [60, 76]))[0]!;
    expect(b.t === "line" && b.pts[1]![1]).toBeGreaterThan(lay.termH + lay.idH);
    const plain = addPlant(p, "U2", "", ["1", "2"]);
    expect(lay.h - plantViewLayout(placePlantView(p, pg, plain.id, [100, 76])).h).toBeCloseTo(0.7 + lay.idH, 6);
  });

  test("on a side the terminals are 3 apart and the bracket runs alongside them", () => {
    const { p, pg } = sheet();
    const item = addPlant(p, "U1", "", ["1", "2"], { pins: { "1": { group: "POWER" }, "2": { group: "POWER" } } });
    for (const side of ["left", "right", "bottom"]) {
      const v = placePlantView(p, pg, item.id, [20, 40]);
      v.params.side = side;
      const g = localGeometry(v, "U1");
      const ts = g.terminals;
      const along = side === "bottom" ? 0 : 1;
      expect(Math.abs(ts[1]!.at[along] - ts[0]!.at[along])).toBe(3);
      expect(brackets(v).length).toBe(1);
      expect(sideViewLayout(v).bracketOn(side as "left")).toBe(PLANT.bracketRoom);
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
    const lay = plantViewLayout(placePlantView(p, pg, one.id, [20, 40]));
    expect(lay.terms.at(-1)!.x - lay.terms[0]!.x).toBe(9);
  });
});

import { canFlip, canRotate, viewLeastWidth, viewWidth } from "./symbols";
import { rotateElements, setFlip, setViewSpan, connect, moveElements, updateElement } from "./ops";
import { parseProject } from "./validate";
import { routePage } from "./routing";

describe("v0.6 step 3: E5, which part flips and which turns", () => {
  test("only a changeover, a selector with changeover poles, a plant view and the incoming supply flip", () => {
    const { p, pg } = sheet();
    const add = (s: string, params: Record<string, string | number | boolean> = {}) => addElement(p, pg, s, [20, 20], { params });
    expect(canFlip(add("contact", { contact: "co" }))).toBe(true);
    expect(canFlip(add("contact"))).toBe(false);
    expect(canFlip(add("selector", { changeover: true }))).toBe(true);
    expect(canFlip(add("selector"))).toBe(false);
    expect(canFlip(add("supply"))).toBe(true);
    for (const s of ["pushbutton", "isolator", "fuse", "coil", "lamp", "motor", "transformer", "terminal", "socket", "plug-socket", "earth", "busbar", "rail", "connector-block", "text", "box", "arrow", "image"]) expect(canFlip(add(s))).toBe(false);
    const item = addPlant(p, "U1", "", ["1"]);
    expect(canFlip(placePlantView(p, pg, item.id, [40, 76]))).toBe(true);
    const c = addController(p, "X");
    const m = addModule(p, c.id, { type: "di", channels: 2 });
    expect(canFlip(placePlantView(p, pg, m.id, [10, 30]))).toBe(false);
  });

  test("R turns only the incoming supply, a cable screen, a strip line and a picture all ways, text and tables level or up the page", () => {
    const { p, pg } = sheet();
    const add = (s: string) => addElement(p, pg, s, [20, 20]);
    for (const s of ["supply", "screen", "strip-line", "image"]) expect(canRotate(add(s))).toBe(true);
    for (const s of ["contact", "terminal", "socket", "plug-socket", "earth", "busbar", "rail", "link", "plant-view", "arrow", "polygon", "box", "highlight", "callout", "transformer"]) expect(canRotate({ symbol: s })).toBe(false);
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
      const v = placePlantView(p, pg, item.id, [20, 40]);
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
