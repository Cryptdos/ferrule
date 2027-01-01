import { describe, expect, test } from "bun:test";
import { buildKs01 } from "../bench/ks01";
import { clone, newProject, type Project } from "./model";
import { placedStrips, stripBlocks, stripSettingsOf, type PlacedStrip } from "./strips";
import { applyStripRow, stripDefault, stripRows } from "./termpage";
import { addStripPiece, newStripOnRail, setStripDefault } from "./ops";

/** v0.9 E405: a strip's settings and its default block. */
const ks = buildKs01(null).project;
const strip = (p: Project, name: string): PlacedStrip => placedStrips(p).find((q) => q.rs.strip === name)!;

describe("v0.9 E405: a strip's page is the property grid (13:28, 15:50, 17:26)", () => {
  test("its connection, size, colour, markers' side, group marker and default block, each saying where it's from", () => {
    const rows = stripRows(ks, "X7");
    // With its *Number order* action since v0.9 E547 (under ··· on the window's bar before).
    expect(rows.map((r) => r.label)).toEqual(["Connection", "Size", "Colour", "Markers", "Group marker", "Number order", "Default block"]);
    expect(rows.find((r) => r.id === "s.group")).toMatchObject({ value: "1", from: "here" });
    expect(rows.find((r) => r.id === "s.markers")).toMatchObject({ value: "field", from: "Ferrule's start" });
    expect(rows.find((r) => r.id === "s.dflt")!.shown).toBe("Feed-through");
  });
  test("each changed on the strip; a value back to its start is the start again", () => {
    const p = clone(ks);
    applyStripRow(p, "X0", "s.size", "4");
    applyStripRow(p, "X0", "s.connection", "screw");
    applyStripRow(p, "X0", "s.markers", "panel");
    applyStripRow(p, "X0", "s.group", "0");
    expect(p.strips!.X0).toEqual({ size: 4, connection: "screw", markers: "panel", group: false });
    applyStripRow(p, "X0", "s.markers", "field");
    applyStripRow(p, "X0", "s.group", "project");
    expect(p.strips!.X0).toEqual({ size: 4, connection: "screw" });
    expect(stripSettingsOf(p, "X0").size).toBe(4);
  });
  test("a block falls back to the strip: the strip's size changed, every block without its own takes it", () => {
    const p = clone(ks);
    const before = strip(p, "X0").pieces.find((x) => x.kind === "block")!.w;
    applyStripRow(p, "X0", "s.size", "6");
    expect(strip(p, "X0").pieces.find((x) => x.kind === "block")!.w).toBeGreaterThan(before);
  });
});

describe("v0.9 E405: its default block, the + menu's D (17:26)", () => {
  test("a plain feed-through until it's changed; changed, D puts in that block, as a pattern without numbers", () => {
    const p = clone(ks);
    expect(stripDefault(p, "X6")).toEqual({ levels: [{ fn: "feed" }] });
    const ps = strip(p, "X6");
    const fused = stripBlocks(ps.rs)[4]!;
    setStripDefault(p, "X6", fused);
    expect(stripDefault(p, "X6").levels).toEqual([{ fn: "fuse" }, { fn: "feed" }]);
    const d = addStripPiece(p, ps.page.id, ps.rail.id, "X6", "default", null);
    expect(d.kind === "block" && d.levels).toEqual([{ fn: "fuse" }, { fn: "feed" }]);
    // Its own size and connection come with it, as KS-01's fused block has them.
    expect(stripRows(p, "X6").find((r) => r.id === "s.dflt")!.shown).toBe("Fused / Feed-through, 4 mm², screw");
    setStripDefault(p, "X6", null);
    expect(p.strips?.X6?.dflt).toBeUndefined();
  });
});

// Every new strip asks since v0.9 E918, starting as the last was.
describe("v0.9 E405: a new strip copies the project's last strip's settings; what it's asked is its own", () => {
  test("a new strip on a rail takes the last strip's settings; one known already keeps its own", () => {
    const p = clone(ks);
    const ps = strip(p, "X0");
    applyStripRow(p, "X0", "s.size", "4");
    newStripOnRail(p, ps.page.id, ps.rail.id, "X44", 200);
    expect(p.strips!.X44).toEqual(p.strips!.X0);
    expect(() => newStripOnRail(p, ps.page.id, ps.rail.id, "X44", 220)).toThrow("on that rail already");
  });
  test("a project's first strip takes what it was asked; nothing is built in", () => {
    const p = clone(ks);
    delete p.strips;
    const ps = strip(p, "X0");
    newStripOnRail(p, ps.page.id, ps.rail.id, "X45", 200, { connection: "screw", size: 4 });
    expect(p.strips!.X45).toEqual({ connection: "screw", size: 4 });
    const q = newProject("t");
    expect(q.strips).toBeUndefined();
  });
});

describe("v0.9 E405 with LA-129: a speculative block is made a default as any; an impossible one isn't", () => {
  test("X19's block, speculative (a fuse on its upper level over its knife), is made the strip's default", () => {
    const p = clone(ks);
    const b = stripBlocks(strip(p, "X19").rs)[0]!;
    b.levels = [{ fn: "fuse" }, { fn: "disconnect" }, { fn: "feed" }];
    setStripDefault(p, "X19", b);
    expect(p.strips!.X19!.dflt!.levels.map((l) => l.fn)).toEqual(["fuse", "disconnect", "feed"]);
  });
  test("an impossible block already there (an old file's) isn't made a default", () => {
    const p = clone(ks);
    const b = stripBlocks(strip(p, "X19").rs)[0]!;
    b.levels = [{ fn: "disconnect" }, { fn: "disconnect" }, { fn: "disconnect" }];
    expect(() => setStripDefault(p, "X19", b)).toThrow("Not a default");
  });
});
