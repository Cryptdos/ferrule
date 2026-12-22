/** v0.8.x5 step 6: Simulate's panel (E113): its tabs' rows, and the Power tab's tree of what feeds what. */
import { describe, expect, test } from "bun:test";
import { AvoidLib } from "libavoid-js";
import { buildKs01 } from "../bench/ks01";
import { compile } from "./sim";
import { supplyLoads } from "./supplyload";
import { panelRows, powerRows } from "./simpanel";

await AvoidLib.load();
const { project: p, plant } = buildKs01(AvoidLib.getInstance());
const c = compile(p);
const loads = supplyLoads(p, c);
const tagOf = (id: string) => c.names.get(id) ?? id;
const byTag = (tag: string) => p.pages.flatMap((pg) => pg.elements).find((e) => tagOf(e.id) === tag || tagOf(e.id).startsWith(`${tag} `))?.id;
const parentTag = (tag: string) => {
  const n = loads.tree.find((x) => tagOf(x.id) === tag || tagOf(x.id).startsWith(`${tag} `));
  return n?.parent ? tagOf(n.parent) : undefined;
};

describe("v0.8 E113: the panel's tabs", () => {
  const rows = panelRows(p, c);
  test("Operate lists what's clicked, each where it's drawn; coils and timers to flag", () => {
    const op = rows.filter((r) => r.tab === "operate");
    expect(op.find((r) => r.tag === "Q1-5")).toMatchObject({ kind: "toggle", sheet: 1, label: "INCOMER" });
    expect(op.find((r) => r.tag === "B1-43")?.kind).toBe("press");
    expect(op.some((r) => r.kind === "select" && r.sub?.includes(" · "))).toBe(true);
    expect(op.find((r) => r.tag === "R1-30" && r.kind === "flag")?.sub).toBe("Coil: click to flag");
    expect(op.find((r) => r.tag === "1-68")?.label).toBe("Fused terminal");
    expect(op.filter((r) => r.sub === "Plant output").length).toBeGreaterThan(0);
  });
  test("Watch lists what responds: coils, lamps, motors, plant inputs, and points not set up", () => {
    const w = rows.filter((r) => r.tab === "watch");
    expect(w.find((r) => r.tag === "P1-23")?.kind).toBe("lamp");
    expect(w.find((r) => r.tag === "R1-30")?.kind).toBe("coil");
    expect(w.find((r) => r.ref === `plant:${plant.pumpMotor!.id}:Power`)).toMatchObject({ kind: "input", runs: true });
    expect(w.find((r) => r.kind === "unset" && r.tag === "B3-36")?.sub).toMatch(/has no role/);
  });
  test("rows are as drawn: by sheet, then across", () => {
    const op = rows.filter((r) => r.tab === "operate");
    const orders = op.map((r) => r.order);
    const sheets = [...op].sort((a, b) => a.order - b.order).map((r) => r.sheet ?? 99);
    expect(sheets).toEqual([...sheets].sort((a, b) => a - b));
    expect(new Set(op.map((r) => r.key)).size).toBe(op.length);
    expect(orders.every((o) => Number.isFinite(o))).toBe(true);
  });
});

describe("v0.8 E113: Power, a tree of what feeds what", () => {
  test("each supply, and under it what it feeds in turn: the incomer, the transformer, its breaker, a fused terminal, its lamp", () => {
    expect(parentTag("Q1-5")).toMatch(/230V/);
    expect(parentTag("TX-1-16")).toBe("Q1-5");
    expect(parentTag("F1-16")).toBe("TX-1-16");
    expect(parentTag("1-68")).toBe("F1-16");
    expect(parentTag("P1-68")).toBe("1-68");
    // A second transformer sits under the fuse that feeds it, whatever it draws.
    expect(parentTag("TX-7-13")).toBe("F7-7");
    // A load with no draw sits where it's fed all the same.
    expect(parentTag("R4-63")).toBe("F4-71");
    // The pump is fed through its contactor's main contacts.
    expect(tagOf(loads.tree.find((x) => x.id === `plant:${plant.pumpMotor!.id}:Power`)!.parent!)).toBe("R1-30");
  });
  test("rows walk the tree, devices before the loads beside them, each counting what's under it", () => {
    const rows = powerRows(p, c, loads.tree);
    const t1 = rows.find((r) => r.tag === "TX-1-16")!;
    const f1 = rows.find((r) => r.tag === "F1-16")!;
    expect(f1.depth).toBe(t1.depth + 1);
    const under = rows.filter((r) => r.parent === f1.ref);
    const firstLoad = under.findIndex((r) => r.kind === "load");
    expect(under.slice(firstLoad).every((r) => r.kind === "load")).toBe(true);
    expect(t1.under).toBeGreaterThan(f1.under);
    // A supply with no tag reads its name, once.
    const root = rows.find((r) => r.depth === 0)!;
    expect(root.tag).toMatch(/230V/);
    expect(root.label).toBe("");
  });
  test("a load's own figures: what it draws, live and max; one with no draw counts as nothing", () => {
    const lamp = loads.loads.find((l) => l.id === byTag("P1-23"))!;
    expect(lamp.drawn).toBe(true);
    expect(lamp.worstVa).toBeCloseTo(5, 6);
    expect(lamp.amps.worst).toBeCloseTo(5 / 24, 3);
    expect(loads.loads.find((l) => l.id === `plant:${plant.tiedMotor!.id}:Power`)?.drawn).toBe(false);
    // A transformer is its supply's figures, not a load's.
    expect(loads.loads.some((l) => l.id === byTag("TX-1-16"))).toBe(false);
  });
});

describe("v0.8 E113: pins, and the figures on the sheet", () => {
  test("pins are kept in the file, each once, and a key that isn't a row's is dropped as it's read", async () => {
    const { parseProject } = await import("./validate");
    const { FORMAT_VERSION } = await import("./model");
    const json = { format: "ferrule", version: FORMAT_VERSION, id: "x", pages: [{ id: "pg1", elements: [] }], simPins: [] as unknown[] };
    json.simPins = ["operate:a", "watch:b", "operate:a", "nonsense", 5, "power:c"];
    const back = parseProject(json);
    expect(back.simPins).toEqual(["operate:a", "watch:b", "power:c"]);
    expect(FORMAT_VERSION).toBeGreaterThanOrEqual(40);
  });
  test("a load's own figure: its draw once, in the panel and on the sheet (E118 turns round E113's live and max)", async () => {
    const { loadFigureLines } = await import("./supplyload");
    const lamp = loads.loads.find((l) => l.drawn && !l.feeds)!;
    expect(loadFigureLines(lamp, "A")).toEqual([expect.stringMatching(/^\d+\.\d\d A$/)]);
    expect(loadFigureLines(lamp, "A", true)).toEqual(loadFigureLines(lamp, "A"));
    expect(loadFigureLines(lamp, "VA", true)).toEqual([expect.stringMatching(/^[\d.]+ VA$/)]);
  });
  test("a figure goes under its part; where that runs into something, to its right, broken shorter; else where it hits least", async () => {
    const { placeFigures } = await import("./supplyload");
    const body = { x: 0, y: 0, w: 4, h: 3 };
    const bbox = { x: 0, y: -1, w: 4, h: 5 };
    const lines = ["Live 1.58 A · max 1.96 A of 4.17 A"];
    // Nothing in the way: under it, from its left.
    expect(placeFigures([{ id: "t", lines, centre: false, body, bbox }], [{ id: "t", box: bbox }], 1.3, 0.6).get("t")).toMatchObject({ x: 0, anchor: "start", lines });
    // A part right under it, and another a little to the right: to its right, broken until it fits.
    const below = { id: "f", box: { x: -1, y: 4.5, w: 6, h: 3 } };
    const beside = { id: "m", box: { x: 13, y: -2, w: 6, h: 6 } };
    const at = placeFigures([{ id: "t", lines, centre: false, body, bbox }], [below, beside], 1.3, 0.6).get("t")!;
    expect(at.x).toBe(5);
    expect(at.lines).toEqual(["Live 1.58 A", "max 1.96 A", "of 4.17 A"]);
    // Two loads side by side: each centred under its own, neither on the other.
    const lamp = (x: number) => ({ id: `l${x}`, lines: ["Live 0.21 A", "max 0.21 A"], centre: true, body: { x, y: 0, w: 2, h: 2 }, bbox: { x, y: 0, w: 2, h: 2 } });
    const two = placeFigures([lamp(0), lamp(7)], [], 1.3, 0.6);
    expect(two.get("l0")).toMatchObject({ x: 1, anchor: "middle" });
    expect(two.get("l7")).toMatchObject({ x: 8, anchor: "middle" });
  });
});
