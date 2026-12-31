import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { buildKs01 } from "../bench/ks01";
import { stripSteps } from "./buildpack";
import { clone, type Project, type TermBlock } from "./model";
import { setBlocks } from "./ops";
import { panel3d } from "./panel3d";
import { terminalMarkerExport } from "./schedules";
import { blockMarked, placedStrips, stripBlocks, stripBom, type PlacedStrip } from "./strips";
import { stripPieceShapes } from "./termdraw";
import { applyBlockRow, blockRows } from "./termpage";
import { railTakes, railView, tableRows } from "./termtable";
import { parseProject } from "./validate";

// v0.9 E449: an earth block has no marker unless given one (ruled 16:54, on mock-up 05): its *Marker* setting turns its
// marker on or off, and the pack's count of markers follows. Found on 0.9.145: every block got its markers, an earth's
// too, with no way to turn them off.
const ks = buildKs01(null).project;
const strip = (p: Project, n: string): PlacedStrip => placedStrips(p).find((q) => q.rs.strip === n)!;
const x5 = (p: Project) => stripBlocks(strip(p, "X5").rs);
const earth: TermBlock = { id: "e", kind: "block", levels: [{ fn: "earth" }] };

describe("v0.9 E449: an earth block has no marker unless given one", () => {
  test("an earth block has none to start, any other one a level; its Marker setting says otherwise", () => {
    expect(blockMarked(earth)).toBe(false);
    expect(blockMarked({ ...earth, marker: true })).toBe(true);
    const feed: TermBlock = { id: "f", kind: "block", levels: [{ fn: "feed" }] };
    expect(blockMarked(feed)).toBe(true);
    expect(blockMarked({ ...feed, marker: false })).toBe(false);
    // A block of a feed-through and an earth isn't an earth block.
    expect(blockMarked({ ...feed, levels: [{ fn: "feed" }, { fn: "earth" }] })).toBe(true);
  });
  test("set in the block's page, kept only where it isn't as the block starts; kept through a save", () => {
    const p = clone(ks);
    const ps = strip(p, "X5");
    const [first, last] = [x5(p).at(-2)!, x5(p).at(-1)!];
    // KS-01: X5's last earth given one, its first left without.
    expect([first.marker, last.marker]).toEqual([undefined, true]);
    const row = blockRows(p, ps, first, 8).find((r) => r.id === "marker")!;
    expect(row).toMatchObject({ category: "Finish", label: "Marker", value: "off", from: "as it starts" });
    applyBlockRow(p, ps.page.id, ps.rail.id, "X5", [first.id], "marker", "on");
    expect(x5(p).at(-2)!.marker).toBe(true);
    applyBlockRow(p, ps.page.id, ps.rail.id, "X5", [first.id], "marker", "off");
    expect(x5(p).at(-2)!.marker).toBeUndefined();
    setBlocks(p, ps.page.id, ps.rail.id, "X5", [x5(p)[0]!.id], { marker: false });
    expect(x5(p)[0]!.marker).toBe(false);
    expect(stripBlocks(strip(parseProject(JSON.parse(JSON.stringify(p))), "X5").rs)[0]!.marker).toBe(false);
  });
  test("counted on the bill, the pick list and the terminal markers only where it's on; the pack fits it with none", () => {
    const ps = strip(ks, "X5");
    const marks = stripBom(ks, ps.rs, ps.pieces).filter((l) => l.what.startsWith("Terminal marker")).reduce((a, l) => a + l.n, 0);
    // Nine blocks, two of two levels: eleven levels, its first earth's none.
    expect(marks).toBe(10);
    expect(terminalMarkerExport(ks).filter((r) => r.strip === "X5" && r.kind === "Terminal")).toHaveLength(10);
    const step = stripSteps(ks, ps)[0]!;
    // Its part, then what to do under it, since v0.9 E576: the side said, no *click it on*.
    expect(step.lines.filter((l) => /^Screw, earth,/.test(l.part)).map((l) => l.what.replace(/\d+-\d+/g, "#"))).toEqual([
      "Screw, earth, 2.5 mm², green and yellow: No marker",
      "Screw, earth, 2.5 mm², green and yellow: Marker in on the field side: #",
    ]);
    expect(step.pick!.filter((l) => /Marker/.test(l.what)).reduce((a, l) => a + l.n, 0)).toBe(10);
  });
  test("What this rail takes counts the markers the bill does, every rail of KS-01: none for a block with its marker off", () => {
    const rails = new Map<string, PlacedStrip>();
    for (const ps of placedStrips(ks)) rails.set(ps.rail.id, ps);
    for (const ps of rails.values()) {
      const view = railView(ks, ps.page, ps.rail);
      const takes = railTakes(ks, view).filter((l) => /^(Number|Blank) markers$/.test(l.what)).reduce((a, l) => a + l.n, 0);
      const bill = view.strips.flatMap((q) => stripBom(ks, q.rs, q.pieces)).filter((l) => l.what.startsWith("Terminal marker")).reduce((a, l) => a + l.n, 0);
      expect([ps.rs.strip, takes]).toEqual([ps.rs.strip, bill]);
    }
  });
  test("drawn without it, in 2D and 3D, its carrier's place kept; the table says no marker", () => {
    const ps = strip(ks, "X5");
    const shapes = (b: TermBlock) => stripPieceShapes(ks, ps, ps.pieces.find((q) => q.piece?.id === b.id)!);
    const markers = (b: TermBlock) => shapes(b).filter((s) => "role" in s && s.role === "marker");
    expect(markers(x5(ks).at(-2)!)).toEqual([]);
    expect(markers(x5(ks).at(-1)!).length).toBeGreaterThan(0);
    // In 3D: the first earth given its marker, X5's model has one more marker (a white box and its number) on it.
    const solids = (p: Project) => panel3d(p)!.blocks.find((b) => b.id === `strip:${ps.rail.id}:X5`)!.model!.length;
    const on = clone(ks);
    const q = strip(on, "X5");
    setBlocks(on, q.page.id, q.rail.id, "X5", [x5(on).at(-2)!.id], { marker: true });
    expect(solids(on) - solids(ks)).toBe(2);
    const rows = tableRows(ks, ps);
    expect(rows.filter((r) => r.noMarker).map((r) => r.no)).toEqual(["8"]);
    const win = readFileSync(new URL("../web/components/TerminalsWindow.svelte", import.meta.url), "utf8");
    // Ticked or not in the table's own *Marker* column since v0.9 E774.
    expect(readFileSync(new URL("../web/components/TermTable.svelte", import.meta.url), "utf8")).toContain('out.marker = { text: blockMarked(b) ? "Yes" : "No", tick: blockMarked(b), title: "Its number markers, one a level" };');
    // Twice where the strip's markers are on both sides since v0.9 E556.
    expect(win).toContain("const markers = $derived(blocks.reduce((a, b) => a + (blockMarked(b) ? b.levels.length : 0), 0) * markerEnds(stripSettingsOf(editor.project, strip).markers));");
  });
});
