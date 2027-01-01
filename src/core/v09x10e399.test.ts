/** v0.9.x10 PR 1: the rules of thumb's terminal table, from the sweep (v0.9 E399). */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { newProject } from "./model";
import { addElement, addGaItem, addGaPage, layStrip, setTermFigure } from "./ops";
import { blockHeight, blockWidth, placedStrips } from "./strips";
import { TERM_FIGURES, TERM_SIZES, TERM_STACKS, blockName, impossible, stackOf, stackSizes, termFigures, termMarks, termSize } from "./termrules";
import { parseProject } from "./validate";

const read = (f: string) => readFileSync(new URL(`../${f}`, import.meta.url), "utf8");

describe("v0.9 E399: the figures", () => {
  test("sizes 2.5 to 35 mm² (V22): 1.5 is out of scope, and a size between is sized up", () => {
    expect([...TERM_SIZES]).toEqual([2.5, 4, 6, 10, 16, 35]);
    expect([termSize(1.5), termSize(3), termSize(50), termSize(undefined)]).toEqual([2.5, 4, 35, 2.5]);
  });
  test("widths by size and connection, the sweep's: 2.5 push-in 5.1 (the middle of 5.0 to 5.2), 6 screw 7.9, 10 screw 9.9", () => {
    expect(TERM_FIGURES.width.push).toEqual({ "2.5": 5.1, "4": 6.1, "6": 8.1, "10": 10, "16": 12, "35": 16 });
    expect(TERM_FIGURES.width.screw).toEqual({ "2.5": 5.1, "4": 6.1, "6": 7.9, "10": 9.9, "16": 12, "35": 16 });
  });
  test("heights by levels, a switchable level's body taller; 8 mm brackets, 1.5 mm plates, 2 mm partitions, 0.2 mm a block, markers field side", () => {
    expect(TERM_FIGURES.height.push).toEqual({ "1": 55, "2": 90, "3": 116, "1s": 77.5, "2s": 115 });
    expect(TERM_FIGURES.height.screw).toEqual({ "1": 60, "2": 69.5, "3": 116, "1s": 60, "2s": 72.5 });
    expect([TERM_FIGURES.bracket, TERM_FIGURES.plate, TERM_FIGURES.partition, TERM_FIGURES.tolerance, TERM_FIGURES.markers]).toEqual([8, 1.5, 2, 0.2, "field"]);
    const p = newProject("t");
    expect(blockHeight(p, "X1", { connection: "push", levels: [{ fn: "feed" }] })).toBe(55);
    // A fused block at its own body's since v0.9 E485 (two levels push-in 127.5); a disconnect's at the figures'.
    expect(blockHeight(p, "X1", { connection: "push", levels: [{ fn: "fuse" }, { fn: "feed" }] })).toBe(127.5);
    expect(blockHeight(p, "X1", { connection: "push", levels: [{ fn: "disconnect" }, { fn: "feed" }] })).toBe(115);
    expect(blockHeight(p, "X1", { connection: "screw", levels: [{ fn: "feed" }, { fn: "feed" }] })).toBe(69.5);
    // A strip with none of its own is screw (v0.9 E918).
    expect(blockHeight(p, "X1", { levels: [{ fn: "feed" }] })).toBe(60);
    expect(blockWidth(p, "X1", { size: 6, connection: "screw", levels: [{ fn: "fuse" }] })).toBe(8);
  });
});

describe("v0.9 E399: editable in Rules of thumb (V3)", () => {
  test("a figure typed over is the project's, kept in the file; Ferrule's again where it's emptied, or typed as Ferrule's", () => {
    const p = newProject("t");
    setTermFigure(p, "width", 5.2, { connection: "push", col: "2.5" });
    setTermFigure(p, "height", 62, { connection: "screw", col: "1" });
    setTermFigure(p, "bracket", 9);
    setTermFigure(p, "markers", "panel");
    expect(p.layoutRules?.terminals).toEqual({ width: { push: { "2.5": 5.2 } }, height: { screw: { "1": 62 } }, bracket: 9, markers: "panel" });
    expect(termFigures(p).width.push["4"]).toBe(6.1);
    const back = parseProject(JSON.parse(JSON.stringify(p)));
    expect(back.layoutRules?.terminals).toEqual(p.layoutRules!.terminals);
    setTermFigure(p, "width", null, { connection: "push", col: "2.5" });
    setTermFigure(p, "height", 60, { connection: "screw", col: "1" });
    setTermFigure(p, "bracket", 8);
    setTermFigure(p, "markers", "field");
    expect(p.layoutRules).toBeUndefined();
    expect(() => setTermFigure(p, "plate", 0)).toThrow(/more than 0/);
    expect(() => setTermFigure(p, "tolerance", -1)).toThrow(/0 or more/);
  });
  test("a strip on its rail is laid out to them", () => {
    const p = newProject("t");
    const pg = p.pages[0]!.id;
    const ts = [0, 1].map((i) => addElement(p, pg, "terminal", [20 + 4 * i, 40], { params: { strip: "X1" } }));
    const plate = addGaPage(p, "Backplate", { view: "backplate", scale: 5, enclosure: { w: 600, h: 800 } }).id;
    const rail = addGaItem(p, plate, { kind: "rail", x: 50, y: 100, w: 400, h: 35 });
    layStrip(p, plate, rail.id, "X1", ts.map((t) => t.id));
    const before = placedStrips(p)[0]!.w;
    setTermFigure(p, "width", 6.1, { connection: "screw", col: "2.5" });
    expect(placedStrips(p)[0]!.w).toBeCloseTo(before + 2, 6);
  });
  test("the Panel window's Rules of thumb shows the table and the common stacks, read only", () => {
    const w = read("web/components/PanelWindow.svelte");
    for (const t of ["<strong>Terminal blocks</strong>", "TERM_STACKS.filter", "setTermFigure(p, key", "the common stacks"]) expect(w).toContain(t);
  });
});

describe("v0.9 E399: the common stacks (V17), their plug-in points (V13) and marks (V26)", () => {
  test("each connection's, the trade's, each with the sizes it comes in: push-in's 16, screw's 11 (a neutral is a feed-through)", () => {
    // A fuse on a lower level is out (ruled 24 Dec 2026, 09:30, 09:33): fused over fused and disconnect over fused are impossible.
    expect(TERM_STACKS.filter((s) => s.push).length).toBe(16);
    expect(TERM_STACKS.some((s) => s.levels.slice(1).includes("fuse"))).toBe(false);
    expect(TERM_STACKS.filter((s) => s.screw).length).toBe(11);
    const fused = TERM_STACKS.find((s) => s.levels.join() === "fuse")!;
    expect([stackSizes(fused, "push"), fused.push!["4"], fused.screw!["4"]]).toEqual([[2.5, 4, 6], [6.1, 74], [8, 51]]);
    // Every one's sizes in scope.
    for (const s of TERM_STACKS) for (const c of ["push", "screw"] as const) for (const z of stackSizes(s, c)) expect(TERM_SIZES as readonly number[]).toContain(z);
  });
  test("plug-in points: three in a plain level's middle; a push-in switch three before and one after; a screw earth none", () => {
    const one = (fns: string) => TERM_STACKS.find((s) => s.levels.join("/") === fns)!;
    expect(one("feed").plugs.push).toEqual([{ middle: 3 }]);
    expect(one("disconnect").plugs.push).toEqual([{ before: 3, after: 1 }]);
    expect(one("earth").plugs.screw).toEqual([{}]);
  });
  test("a block's stack is catalogued, or it's speculative (09:19); exotic and discouraged by the rules, in their order", () => {
    expect(stackOf(["fuse", "feed"], "push", 2.5)).toBeTruthy();
    expect(stackOf(["feed", "fuse"], "push", 2.5)).toBeUndefined();
    const marks = (levels: { fn: "feed" | "fuse" | "disconnect" | "earth"; conns?: 3 | 4 }[], c: "push" | "screw", strip: "push" | "screw", colour?: string) => termMarks({ levels, ...(colour ? { colour } : {}) }, c, 2.5, strip).map((m) => m.mark);
    expect(marks([{ fn: "feed" }], "push", "push")).toEqual([]);
    expect(marks([{ fn: "fuse" }, { fn: "feed" }], "push", "push")).toEqual(["exotic"]);
    // Speculative and exotic are two things (ruled 24 Dec 2026, 09:19): no catalogued body, or one usually to order.
    expect(marks([{ fn: "feed" }, { fn: "disconnect" }], "push", "push")).toEqual(["speculative"]);
    // A fuse on a lower level is impossible (09:33), whatever its marks say.
    expect(impossible({ levels: [{ fn: "feed" }, { fn: "fuse" }] })).toBe("a fused lower level: a fuse fits the upper level only, a lower level's switch area being inset");
    expect(impossible({ levels: [{ fn: "fuse" }, { fn: "feed" }] })).toBe("");
    expect(marks([{ fn: "feed" }, { fn: "feed" }, { fn: "disconnect" }], "push", "push")).toEqual(["speculative", "discouraged"]);
    expect(marks([{ fn: "feed" }], "push", "push", "Bu")).toEqual(["exotic"]);
    expect(marks([{ fn: "feed" }], "screw", "push")).toEqual(["discouraged"]);
    expect(marks([{ fn: "feed" }, { fn: "feed" }, { fn: "feed" }], "push", "push")).toEqual(["discouraged"]);
    // A two-level block of three connections is one range's; of four, nobody makes it (V30).
    expect(marks([{ fn: "feed", conns: 3 }, { fn: "feed" }], "push", "push")).toEqual(["exotic"]);
    expect(termMarks({ levels: [{ fn: "feed", conns: 4 }, { fn: "feed" }] }, "push", 2.5, "push")[0]).toEqual({ mark: "speculative", why: "a two-level block of four connections: none in the catalogue: its figures are estimated" });
    expect(marks([{ fn: "feed", conns: 4 }], "push", "push")).toEqual([]);
    // Its ferruled range smaller than its wire is discouraged; the same size or bigger says nothing.
    expect(termMarks({ levels: [{ fn: "feed" }] }, "push", 2.5, "push", 4).map((m) => [m.mark, m.why])).toEqual([["discouraged", "its 2.5 mm² takes less than its 4 mm² wire"]]);
    expect(termMarks({ levels: [{ fn: "feed" }] }, "push", 4, "push", 4)).toEqual([]);
    expect(termMarks({ levels: [{ fn: "feed" }] }, "push", 6, "push", 2.5)).toEqual([]);
  });
  test("generic names (V19, as tested on procurement): what it is, its connection, size and levels; no width, maker, code or colour", () => {
    expect(blockName({ levels: [{ fn: "feed" }] }, "push", 2.5)).toBe("Terminal block, push-in, 2.5 mm², feed-through");
    expect(blockName({ levels: [{ fn: "earth" }] }, "push", 2.5)).toBe("Terminal block, push-in, 2.5 mm², earth (PE)");
    expect(blockName({ levels: [{ fn: "fuse" }, { fn: "feed" }] }, "screw", 4)).toBe("Terminal block, screw, 4 mm², double-level: fuse / feed-through");
    expect(blockName({ levels: [{ fn: "feed" }, { fn: "feed" }] }, "push", 2.5)).toBe("Terminal block, push-in, 2.5 mm², double-level: feed-through / feed-through");
    expect(blockName({ levels: [{ fn: "feed", conns: 4 }] }, "push", 2.5)).toBe("Terminal block, push-in, 2.5 mm², 4 connections, feed-through");
    // An earth foot is the body's, said after its levels.
    expect(blockName({ levels: [{ fn: "disconnect" }, { fn: "feed" }, { fn: "earth" }] }, "screw", 2.5)).toBe("Terminal block, screw, 2.5 mm², double-level: disconnect / feed-through, with PE foot");
    expect(blockName({ levels: [{ fn: "earth" }, { fn: "earth" }], linked: true }, "push", 2.5)).toBe("Terminal block, push-in, 2.5 mm², double-level: earth (PE) / earth (PE), levels linked");
    // The short form, where room is tight (the pack's pick list, v0.9 E413).
    expect(blockName({ levels: [{ fn: "fuse" }, { fn: "feed" }] }, "push", 2.5, true)).toBe("Fused / Feed-through, 2.5 mm², push-in");
  });
});
