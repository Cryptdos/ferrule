/** v0.8.x11 step 3: a wire's colour slides by itself (E276); a wrapped link label is justified to its arrow's side (E285). */
import { describe, expect, test } from "bun:test";
import { buildKs01 } from "../bench/ks01";
import { FORMAT_VERSION, type Project } from "./model";
import { resetWireTexts, setWireColourAt, setWireLabelAt } from "./ops";
import { localGeometry } from "./symbols";
import { elementTexts } from "./tags";
import { withElementIndex } from "./elementindex";
import { parseProject } from "./validate";
import { wireTexts } from "./wires";
import { sheetWireTexts } from "./wireroom";

const pts: [number, number][] = [[10, 10], [10, 40]];

describe("E276: a wire's number and colour are two labels", () => {
  test("undragged, the colour is across from the number (E272)", () => {
    const t = wireTexts(pts, { number: "4-12", colour: "Og" });
    const n = t.find((x) => x.role !== "colour")!;
    const c = t.find((x) => x.role === "colour")!;
    expect(c.at[0]).toBeGreaterThan(10);
    expect(Math.abs(c.at[1] - n.at[1])).toBeLessThan(2);
  });
  test("the colour slid on its own goes where it's put; the number stays", () => {
    const base = wireTexts(pts, { number: "4-12", colour: "Og" });
    const t = wireTexts(pts, { number: "4-12", colour: "Og", colourAt: 0.9 });
    expect(t.find((x) => x.role !== "colour")!.at).toEqual(base.find((x) => x.role !== "colour")!.at);
    expect(t.find((x) => x.role === "colour")!.at[1]).toBeGreaterThan(36);
  });
  test("the number slid alone takes an unslid colour with it, but never a slid one", () => {
    const n = wireTexts(pts, { number: "4-12", colour: "Og", labelAt: 0.2 });
    expect(Math.abs(n.find((x) => x.role === "colour")!.at[1] - n.find((x) => x.role !== "colour")!.at[1])).toBeLessThan(2);
    const both = wireTexts(pts, { number: "4-12", colour: "Og", labelAt: 0.2, colourAt: 0.9 });
    expect(both.find((x) => x.role === "colour")!.at[1]).toBeGreaterThan(36);
    expect(both.find((x) => x.role !== "colour")!.at[1]).toBeLessThan(20);
  });
  test("a colour that doesn't print still doesn't, slid or not (E268)", () => {
    expect(wireTexts(pts, { number: "4-12", colourAt: 0.5 }).some((x) => x.role === "colour")).toBe(false);
  });
  test("KS-01: SLIDE to SLID's colour sits far down its wire, its number where it's placed", () => {
    const { project, sheets, wires } = buildKs01(null);
    const seg = wires.slidColour!;
    expect(seg.colourAt).toBe(0.85);
    const t = sheetWireTexts(project, sheets.wtext)!.get(seg.id)!;
    const n = t.find((x) => x.role !== "colour")!;
    const c = t.find((x) => x.role === "colour")!;
    expect(c.at[1] - n.at[1]).toBeGreaterThan(5);
  });
  test("set, reset puts both back; the file keeps it, at format 56", () => {
    const { project, sheets, wires } = buildKs01(null);
    const id = wires.slidColour!.id;
    setWireLabelAt(project, sheets.wtext.id, id, 0.3);
    setWireColourAt(project, sheets.wtext.id, id, 0.7);
    const back = parseProject(JSON.parse(JSON.stringify(project)));
    const s = back.pages.find((p) => p.id === sheets.wtext.id)!.segments.find((x) => x.id === id)!;
    expect([s.labelAt, s.colourAt]).toEqual([0.3, 0.7]);
    resetWireTexts(project, sheets.wtext.id, id);
    const r = project.pages.find((p) => p.id === sheets.wtext.id)!.segments.find((x) => x.id === id)!;
    expect([r.labelAt, r.colourAt]).toEqual([undefined, undefined]);
    expect(FORMAT_VERSION).toBeGreaterThanOrEqual(56);
  });
});

describe("E285: a wrapped link label is justified to its arrow's side", () => {
  const { project } = buildKs01(null);
  const block = (label: string) => {
    for (const pg of project.pages)
      for (const el of pg.elements)
        if (el.symbol === "link" && el.label === label) {
          const g = withElementIndex(project, () => localGeometry(el, elementTexts(el, project)));
          return g.prims.filter((p) => p.t === "text" && p.block) as Extract<(typeof g.prims)[number], { t: "text" }>[];
        }
    throw new Error(label);
  };
  test("its arrow on its left (as placed): its lines start together", () => {
    const b = block("TO CONTROLLER");
    expect(b.length).toBe(2);
    expect(new Set(b.map((q) => q.anchor))).toEqual(new Set(["start"]));
    expect(new Set(b.map((q) => q.at[0])).size).toBe(1);
  });
  test("dragged left of its arrow: its lines end together, on the right", () => {
    const b = block("TO DI1");
    expect(b.length).toBe(2);
    expect(b.every((q) => q.anchor === "end" && q.at[0] < -0.6)).toBe(true);
    expect(new Set(b.map((q) => q.at[0])).size).toBe(1);
  });
  test("dragged under its arrow: centred", () => {
    const b = block("FROM DOOR SWITCH");
    expect(b.length).toBe(2);
    expect(b.every((q) => q.anchor === "middle")).toBe(true);
    expect(new Set(b.map((q) => q.at[0])).size).toBe(1);
  });
});
