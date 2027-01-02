/** v0.9 E918 (ruled 1 Jan 2027, 09:47): a strip laid brings its blocks, screw and 2.5 mm² to start, asked on every new one. */
import { describe, expect, test } from "bun:test";
import { buildBms01 } from "../bench/bms01";
import { buildCp01 } from "../bench/cp01";
import { buildCp02 } from "../bench/cp02";
import { buildDb01 } from "../bench/db01";
import { buildKs01 } from "../bench/ks01";
import { newProject, type Element, type Project } from "./model";
import { addElement, addGaItem, layStripHere, lengthAsLaid, setStripSettings, takeStripOff } from "./ops";
import { newStripStart, placedStrips, stripBlocks, stripNames, stripSettingsOf, stripTerminals, terminalFn, type PlacedStrip } from "./strips";
import { displayTag } from "./tags";
import { stripNumbers } from "./termnums";

const strip = (p: Project, name: string): PlacedStrip => placedStrips(p).find((q) => q.rs.strip === name)!;
/** An empty rail on the project's first surface that has one, `len` long. */
const railFor = (p: Project, len: number) => {
  const page = p.pages.find((pg) => pg.surface && (pg.gaItems ?? []).some((i) => i.kind === "rail"))!;
  return { page, rail: addGaItem(p, page.id, { kind: "rail", x: 0, y: 0, w: len, h: 35 }) };
};
const nat = (a: string, b: string) => a.localeCompare(b, undefined, { numeric: true, sensitivity: "base" });

describe("v0.9 E918: a strip not laid before comes with a block for each of its terminals", () => {
  test("KS-01's X12: in number order, a standard block each at what's asked, as its terminal is on the drawing", () => {
    const { project: p } = buildKs01(null);
    const ts = stripTerminals(p, "X12");
    expect(strip(p, "X12")).toBeUndefined();
    const { page, rail } = railFor(p, 300);
    expect(layStripHere(p, page.id, rail.id, "X12", 20, { connection: "screw", size: 2.5 })).toBe(20);
    const bs = stripBlocks(strip(p, "X12").rs);
    const els = new Map(ts.map((e) => [e.id, e]));
    expect(bs.map((b) => displayTag(els.get(b.levels[0]!.on!)!, p))).toEqual(ts.map((e) => displayTag(e, p)).sort(nat));
    for (const b of bs) expect([b.levels.length, b.levels[0]!.conns, b.levels[0]!.fn]).toEqual([1, undefined, terminalFn(els.get(b.levels[0]!.on!)!)]);
    expect(p.strips!.X12).toMatchObject({ connection: "screw", size: 2.5 });
    expect(stripNumbers(p, "X12").every((n) => n.at)).toBe(true);
  });
  test("every strip on the five examples taken off and laid again so: no terminal without a block, and its function its terminal's", () => {
    // KS-01's 140 with those on no rail yet, 47 of them.
    const all: [Project, number][] = [[buildCp01(null).project, 175], [buildCp02(null).project, 224], [buildDb01(null).project, 10], [buildBms01(null).project, 55], [buildKs01(null).project, 140]];
    for (const [p, n] of all) {
      for (const pg of p.pages) for (const it of pg.gaItems ?? []) delete it.strips;
      delete p.strips;
      const { page, rail } = railFor(p, 5000);
      const names = stripNames(p);
      for (const s of names) layStripHere(p, page.id, rail.id, s, 0, { connection: "screw", size: 2.5 });
      const els = new Map(names.flatMap((s) => stripTerminals(p, s)).map((e) => [e.id, e] as [string, Element]));
      const on = placedStrips(p).flatMap((q) => stripBlocks(q.rs).map((b) => b.levels[0]!));
      expect([els.size, on.length]).toEqual([n, n]);
      for (const l of on) expect(l.fn).toBe(terminalFn(els.get(l.on!)!));
      // Three standard terminals do it, and an earth's where it's one (his words); a fused one at 4 mm² (V22).
      expect([...new Set(on.map((l) => l.fn))].every((f) => ["feed", "disconnect", "fuse", "earth"].includes(f))).toBe(true);
    }
  }, 200000);
  test("one kept off its rail comes with the blocks it has, as it was set up, nothing asked of it", () => {
    const { project: p } = buildKs01(null);
    const x22 = strip(p, "X22");
    const was = JSON.stringify(x22.rs.pieces);
    takeStripOff(p, x22.page.id, x22.rail.id, "X22");
    const { page, rail } = railFor(p, 300);
    layStripHere(p, page.id, rail.id, "X22", 0, { connection: "screw", size: 10 });
    expect(JSON.stringify(strip(p, "X22").rs.pieces)).toBe(was);
    expect([p.strips?.X22?.connection, p.strips?.X22?.size]).toEqual(["push", undefined]);
  });
  test("kept on the rail where it fits; longer than it, from its start, running off its end as Check says", () => {
    const { project: p } = buildKs01(null);
    const asked = { connection: "screw", size: 2.5 } as const;
    const w = lengthAsLaid(p, "X12", asked);
    const a = railFor(p, Math.ceil(w) + 10);
    expect(layStripHere(p, a.page.id, a.rail.id, "X12", 500, asked)).toBeCloseTo(Math.ceil(w) + 10 - w, 1);
    expect(strip(p, "X12").w).toBeCloseTo(w, 6);
    const q = buildKs01(null).project;
    const b = railFor(q, 20);
    expect(layStripHere(q, b.page.id, b.rail.id, "X12", 5, asked)).toBe(0);
    expect(strip(q, "X12").w).toBeGreaterThan(20);
  });
});

describe("v0.9 E918: screw and 2.5 mm² to start, or as the project's last strip was", () => {
  const two = () => {
    const p = newProject("t");
    for (const [s, x] of [["X1", 20], ["X1", 24], ["X2", 30]] as const) addElement(p, p.pages[0]!.id, "terminal", [x, 40], { params: { strip: s } });
    return p;
  };
  test("a strip with none of its own is screw (R9's fifth exception); the first new one starts so, the next as the last was", () => {
    const p = two();
    expect(stripSettingsOf(p, "X1")).toMatchObject({ connection: "screw", size: 2.5, colour: "Be" });
    expect(newStripStart(p, "X1")).toEqual({ connection: "screw", size: 2.5 });
    setStripSettings(p, "X1", { connection: "push", size: 4 });
    expect(newStripStart(p, "X2")).toEqual({ connection: "push", size: 4 });
    // One with its own already starts as it is.
    setStripSettings(p, "X2", { connection: "screw" });
    setStripSettings(p, "X3", { connection: "push" });
    expect(newStripStart(p, "X2")).toEqual({ connection: "screw", size: 2.5 });
  });
  test("what's asked is what it's laid at, its other settings the last strip's", () => {
    const { project: p } = buildKs01(null);
    expect(p.strips?.X12).toBeUndefined();
    setStripSettings(p, "X99", { connection: "push", size: 4, markers: "both" });
    const { page, rail } = railFor(p, 300);
    layStripHere(p, page.id, rail.id, "X12", 0, { connection: "screw", size: 6 });
    expect(p.strips!.X12).toMatchObject({ connection: "screw", size: 6, markers: "both" });
  });
});
