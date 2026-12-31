import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { buildKs01 } from "../bench/ks01";
import type { Project } from "./model";
import { SHARED_COLS, WIRES, cellValue, fillDown, kindCols, setColumn, tableCell, tableThings, thingId, thingKind, type TThing } from "./tablegrid";

// v0.9 E477 (ruled 25 Dec 2026, 16:43 to 17:00, on mock-up 12; the draft is docs/design-table-grid.md): the Table as the
// project's data grid. Every setting Properties has, set across the project, its columns by the kind picked in its list;
// wires and cables kinds in it; Fill down and a series; a ↗ on each row; no import or export; what's generated never typed.
const web = (f: string) => readFileSync(new URL(`../web/components/${f}`, import.meta.url), "utf8");
const tv = web("TableView.svelte");
const grid = web("DataGrid.svelte");
const fresh = () => buildKs01(null).project;
const ofKind = (p: Project, k: string) => tableThings(p).filter((t) => thingKind(t) === k);
const keys = (p: Project, k: string) => kindCols(p, k, ofKind(p, k)).map((c) => c.key);

describe("v0.9 E477: the Table's columns by kind (16:43)", () => {
  test("a coil's: its Type first, then its device, label, label width and Tag fixed, in Properties' order (mock-up 12)", () => {
    const p = fresh();
    const ks = keys(p, "coil");
    expect(ks[0]).toBe("p:type");
    // No Tag fixed column since v0.9 E507: a fixed tag is a flag on its Tag cell.
    const at = ["p:type", "device", "label", "labelWidth"].map((k) => ks.indexOf(k));
    expect(ks).not.toContain("fixed");
    expect(at.every((i) => i >= 0)).toBe(true);
    expect([...at].sort((a, b) => a - b)).toEqual(at);
    expect(kindCols(p, "coil", ofKind(p, "coil")).find((c) => c.key === "p:type")!.label).toBe("Type");
  });
  test("All and By sheet keep what every kind shares: its type and its label (Tag fixed a flag since v0.9 E507)", () => {
    expect(SHARED_COLS.map((c) => c.label)).toEqual(["Type", "Label"]);
  });
  test("never a rail's supply or core colour (v0.9 E311): each asks whether its wires follow, a rail at a time", () => {
    const p = fresh();
    expect(keys(p, "rail")).not.toContain("p:colour");
    expect(keys(p, "rail")).not.toContain("p:dist");
  });
  test("what's generated is shown, never typed (R53): a tag, a wire's number, a cable's cores", () => {
    const p = fresh();
    // A plant view's tag is its plant's own, typed, since v0.9 E595: every other tag is Renumber's.
    for (const t of tableThings(p)) expect(tableCell(p, t, "tag").edit).toEqual(t.kind === "el" && t.el.symbol === "plant-view" && !t.el.params.pmod ? { kind: "text" } : undefined);
    const screen = ofKind(p, "screen")[0]!;
    expect(keys(p, "screen")).toEqual(expect.arrayContaining(["p:cable", "cores"]));
    expect(tableCell(p, screen, "cores").edit).toBeUndefined();
  });
});

describe("v0.9 E477: wires and cables kinds in it (16:45)", () => {
  test("each wire a row, under Wire: its number its tag; its lock, size, colour, stripe, cable and kind its columns", () => {
    const p = fresh();
    const wires = ofKind(p, WIRES);
    expect(wires.length).toBe(p.conductors.filter((c) => p.pages.some((pg) => !pg.ga && pg.segments.some((s) => s.conductor === c.id))).length);
    // A wire's number locked is flagged on its tag since v0.9 E507, its Lock number column gone.
    expect(kindCols(p, WIRES, wires).map((c) => c.label)).toEqual(["Size", "Core colour", "Stripe", "Cable", "Kind"]);
    const w = wires.find((t) => t.kind === "wire" && !!t.cond.number)!;
    expect(tableCell(p, w, "tag").text).toBe((w as Extract<TThing, { kind: "wire" }>).cond.number);
  });
  test("a wire's colour, size, cable and kind set on several at once; Auto gives the colour back", () => {
    const p = fresh();
    // Two that take it, whichever come first: one off an incoming supply is a field core always, one with a stripe keeps it.
    const two = ofKind(p, WIRES).filter((t) => t.kind === "wire" && t.legs.length === 1 && !t.legs[0]!.colourSet && !!tableCell(p, t, "wkind").edit).slice(0, 2);
    setColumn(p, two, "colour", "Bu");
    setColumn(p, two, "cable", "Cat6");
    setColumn(p, two, "wkind", "field");
    const again = tableThings(p).filter((t) => two.some((x) => thingId(x) === thingId(t))) as Extract<TThing, { kind: "wire" }>[];
    for (const t of again) {
      expect(t.legs.every((s) => s.colourSet && s.colour === "Bu")).toBe(true);
      expect(t.cond.cable).toBe("Cat6");
      expect(t.legs.every((s) => s.field === true)).toBe(true);
      expect(tableCell(p, t, "colour").text).toBe("Blue");
    }
    setColumn(p, again, "colour", "~auto");
    for (const t of tableThings(p).filter((t) => two.some((x) => thingId(x) === thingId(t))) as Extract<TThing, { kind: "wire" }>[]) expect(t.legs.every((s) => !s.colourSet)).toBe(true);
  });
});

describe("v0.9 E477: several picked rows take a value at once (16:43, E467)", () => {
  test("a coil's Type, label and Tag fixed set on several, each as several picked in Properties take it", () => {
    const p = fresh();
    const coils = ofKind(p, "coil").slice(0, 3);
    setColumn(p, coils, "p:type", "contactor");
    setColumn(p, coils, "label", "SAME");
    setColumn(p, coils, "fixed", "1");
    const els = p.pages.flatMap((pg) => pg.elements).filter((e) => coils.some((t) => thingId(t) === e.id));
    expect(els.every((e) => e.params.type === "contactor" && e.label === "SAME" && e.params.locked === true)).toBe(true);
  });
  test("a value typed or picked reads as what it sets: a pick by its words or its value, a figure kept in its range", () => {
    const p = fresh();
    const coil = ofKind(p, "coil")[0]!;
    const type = tableCell(p, coil, "p:type");
    expect(cellValue(type, "Timer (T)")).toBe("timer");
    expect(cellValue(type, "timer")).toBe("timer");
    expect(cellValue(type, "a lamp")).toBeNull();
    const width = tableCell(p, coil, "labelWidth");
    expect(cellValue(width, "900")).toBe("150");
    expect(cellValue(width, "wide")).toBeNull();
  });
});

describe("v0.9 E477: Fill down, and a series where a value ends in a figure (17:00)", () => {
  test("FAN 1 down to FAN 4; a figure's width kept; words with no figure copied, and a figure copied where it's no series", () => {
    expect(fillDown("FAN 1", 4, true)).toEqual(["FAN 1", "FAN 2", "FAN 3", "FAN 4"]);
    expect(fillDown("FAN 09", 3, true)).toEqual(["FAN 09", "FAN 10", "FAN 11"]);
    expect(fillDown("RUN", 3, true)).toEqual(["RUN", "RUN", "RUN"]);
    expect(fillDown("12", 3, false)).toEqual(["12", "12", "12"]);
  });
  test("the bar's Fill down went (v0.9 E504): its series is the grid's Fill series", () => {
    expect(tv).not.toContain(">Fill down</button>");
    expect(tv).not.toContain("function fillAll(");
  });
});

describe("v0.9 E477: a ↗ on each row, no Show, no import or export (16:44, 16:47)", () => {
  test("each row's tag has a ↗ that goes to it; picking a row goes nowhere, and the bar's Show went", () => {
    expect(tv).toContain('...(key === "tag" ? { go: r.t.kind === "wire" ? "Go to the wire on its sheet" : "Go to it on its sheet" } : {}),');
    expect(tv).toContain("ongo={go}");
    expect(tv).not.toContain(">Show</button>");
    expect(tv).not.toContain("editor.goTo(ids[0]");
    expect(grid).toContain('{#if cell.go}<button type="button" class="go" title={cell.go} aria-label={cell.go}');
  });
  test("its foot's copy with the column heads went; copy and paste are between its own cells", () => {
    expect(tv).not.toContain("withHeads");
    expect(tv).not.toContain("grid-copy-heads");
    // Its foot's keys every editable grid's since v0.9 E512: Enter, copy and paste, undo.
    expect(tv).toContain("const footKeys = gridFootKeys();");
    expect(tv).toContain("onpaste={paste}");
    expect(tv).not.toMatch(/csv|Export|Import/);
  });
  test("a kind's columns wider than the window scroll in the grid alone, the window kept where it is", () => {
    expect(grid).toMatch(/\.dgrid \{\n    position: relative;\n    display: flex;\n    flex: 1;\n    min-height: 0;\n    \/\* [^*]*\*\/\n    min-width: 0;/);
    expect(grid).toContain("input?.focus({ preventScroll: true });");
    // Only the find list goes to its own picked row.
    expect([...grid.matchAll(/^.*scrollIntoView\(.*$/gm)].every((m) => /find|\.fl/i.test(m[0]))).toBe(true);
  });
});
