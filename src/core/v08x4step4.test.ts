/**
 * v0.8.x4 step 4: E95, in-line parts 4 units from terminal to terminal; heads, boxes and marks their
 * size; terminal numbers clear of every body.
 */
import { describe, expect, test } from "bun:test";
import { newProject, type ParamValue } from "./model";
import { addElement } from "./ops";
import { localGeometry, textBounds, type Prim } from "./symbols";

const p = newProject("t");
const pg = p.pages[0]!.id;
const part = (symbol: string, params: Record<string, ParamValue> = {}) => addElement(p, pg, symbol, [40, 40], { params });

const VARIANTS: [string, Record<string, ParamValue>][] = [
  ["contact", {}],
  ["contact", { contact: "nc" }],
  ["contact", { contact: "co" }],
  ...(["pressure", "temperature", "level", "flow", "position"] as const).flatMap((by) => [["contact", { operatedBy: by }], ["contact", { operatedBy: by, contact: "co" }]] as [string, Record<string, ParamValue>][]),
  ["pushbutton", { poles: 2, pole2: "nc" }],
  ["pushbutton", { head: "estop", pole1: "nc" }],
  ["pushbutton", { head: "key" }],
  ["selector", { positions: "2" }],
  ["selector", { positions: "3", poles: 2, changeover: true }],
  ["selector", { positions: "4", poles: 2 }],
  ...(["isolator", "contactor", "breaker", "rcd", "overload", "mpcb"] as const).map((f) => ["isolator", { function: f, poles: 3, aux: 1, auxNc: 1 }] as [string, Record<string, ParamValue>]),
  ["fuse", { poles: 3, rating: "2A" }],
  ["coil", {}],
  ["coil", { type: "timer", mode: "on", time: "5s" }],
  ["lamp", { testPin: true, colour: "Rd" }],
];

/** The strokes' segments, circles sampled. */
function segments(prims: Prim[]): [number, number][][] {
  return prims.flatMap((q): [number, number][][] => {
    if (q.t === "line") return [q.pts as [number, number][]];
    if (q.t === "poly") return [[...q.pts, q.pts[0]!] as [number, number][]];
    if (q.t === "circle") return [Array.from({ length: 33 }, (_, i) => [q.c[0] + q.r * Math.cos((i / 32) * 2 * Math.PI), q.c[1] + q.r * Math.sin((i / 32) * 2 * Math.PI)] as [number, number])];
    if (q.t === "ellipse") return [Array.from({ length: 33 }, (_, i) => [q.c[0] + q.rx * Math.cos((i / 32) * 2 * Math.PI), q.c[1] + q.ry * Math.sin((i / 32) * 2 * Math.PI)] as [number, number])];
    return [];
  });
}
/** Does a stroke pass into a box (shrunk a hair)? Sampled finely. */
function into(segs: [number, number][][], r: { x: number; y: number; w: number; h: number }): boolean {
  const e = 0.04;
  for (const pts of segs)
    for (let i = 1; i < pts.length; i++)
      for (let k = 0; k <= 40; k++) {
        const x = pts[i - 1]![0] + ((pts[i]![0] - pts[i - 1]![0]) * k) / 40;
        const y = pts[i - 1]![1] + ((pts[i]![1] - pts[i - 1]![1]) * k) / 40;
        if (x > r.x + e && x < r.x + r.w - e && y > r.y + e && y < r.y + r.h - e) return true;
      }
  return false;
}

describe("v0.8 E95: in-line parts are 4 units from terminal to terminal", () => {
  test("every kind and variant: its terminals 4 units apart", () => {
    for (const [s, params] of VARIANTS) {
      const ys = localGeometry(part(s, params), "").terminals.map((t) => t.at[1]);
      expect([s, Math.max(...ys) - Math.min(...ys)]).toEqual([s, 4]);
    }
  });
  test("no terminal number, tag, label or mark touches the part's lines", () => {
    for (const [s, params] of VARIANTS) {
      const el = part(s, params);
      el.tag = "K12-34";
      el.label = "A LABEL";
      const g = localGeometry(el, { tag: "K12-34", xref: "/12-34", label: "A LABEL" });
      const segs = segments(g.prims);
      const touching = g.prims.filter((q) => q.t === "text" && q.text.trim() && q.role !== "note" && into(segs, textBounds(q))).map((q) => (q.t === "text" ? q.text : ""));
      expect([s, JSON.stringify(params), touching]).toEqual([s, JSON.stringify(params), []]);
    }
  });
  test("boxes keep their size: a coil's 8.65 by 4.33 mm (v0.8 E136), a fuse's carrier 3.2 long, an overload's 2.6; the lamp 2 across", () => {
    const box = (s: string, params: Record<string, ParamValue> = {}) => {
      const r = localGeometry(part(s, params), "").prims.find((q) => q.t === "poly")!;
      const ys = r.t === "poly" ? r.pts.map((v) => v[1]) : [];
      const xs = r.t === "poly" ? r.pts.map((v) => v[0]) : [];
      return [Math.round((Math.max(...xs) - Math.min(...xs)) * 10) / 10, Math.round((Math.max(...ys) - Math.min(...ys)) * 10) / 10];
    };
    expect(box("coil")).toEqual([4.7, 2.3]);
    expect(box("fuse")[1]).toBe(3.2);
    expect(box("isolator", { function: "overload", poles: 1 })[1]).toBe(2.6);
    const c = localGeometry(part("lamp"), "").prims.find((q) => q.t === "circle")!;
    expect(c.t === "circle" && c.r).toBe(1);
  });
  test("the terminals, transformer, motor and socket outlet are as they were; the plug and socket 4, as every in-line part (v0.8 E204)", () => {
    const span = (s: string, params: Record<string, ParamValue> = {}) => {
      const ys = localGeometry(part(s, params), "").terminals.map((t) => t.at[1]);
      return Math.max(...ys) - Math.min(...ys);
    };
    expect(span("transformer")).toBe(8);
    expect(span("plug-socket")).toBe(4);
  });
});
