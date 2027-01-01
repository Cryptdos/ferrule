import { readFileSync } from "node:fs";
import { describe, expect, test } from "bun:test";
import { buildCp02 } from "../bench/cp02";
import { buildKs01 } from "../bench/ks01";
import { STRIP_PAGE, stripSteps } from "./buildpack";
import { clone, type Project } from "./model";
import { setStripSettings } from "./ops";
import { PIC_CALL, picLayout, type PicCalls, type PicLayout } from "./strippic";
import { placedStrips } from "./strips";

// v0.9 E909 (ruled 1 Jan 2027, 07:31, "Those terminal tags will need to go to where the marker is located", and 07:58 on
// a picture of it): in the pack's picture of a strip each block's number is on the side its markers are on, its line down
// to its marker (a block of levels' through each), one a block; none for a block with no marker. Fanned out in order, so
// no line crosses another's. A terminal's note for the builder is carried on from its number.
const ks = buildKs01(null).project as Project;
const step = (p: Project, s: string) => stripSteps(p, placedStrips(p).find((q) => q.rs.strip === s)!)[0]!;
const lay = (p: Project, s: string) => picLayout(step(p, s), STRIP_PAGE.pic);
const sided = (side: "panel" | "both", ...strips: string[]) => {
  const p = clone(ks);
  for (const s of strips) setStripSettings(p, s, { markers: side });
  return p;
};
const pp = readFileSync(new URL("../web/components/PackPrint.svelte", import.meta.url), "utf8");

describe("v0.9 E909: a strip's numbers go to their markers", () => {
  test("on the side its markers are on, or the field side where they're on both; the other way up on a strip turned on its rail", () => {
    const said = (l: PicLayout) => [l.co.items.map((c) => c.text), l.cu.items.map((c) => c.text)];
    const numbers = ["25-37", "25-40", "25-42", "25-45", "25-48", "25-53 / 25-51", "25-59 / 25-56", "25-64"];
    expect(said(lay(ks, "X5"))).toEqual([numbers, []]);
    expect(said(lay(sided("both", "X5"), "X5"))).toEqual([numbers, []]);
    expect(said(lay(sided("panel", "X5"), "X5"))).toEqual([[], numbers]);
    // X14 is turned on its rail: its field side's down.
    expect(placedStrips(ks).find((q) => q.rs.strip === "X14")!.rs.turned).toBe(true);
    const x14 = lay(ks, "X14");
    expect([x14.co.items.length, x14.cu.items.length]).toEqual([0, 5]);
  });
  test("a block with no marker, an earth's to start, has no number there", () => {
    const pic = step(ks, "X5").pic;
    const earths = pic.filter((q) => q.kind === "earthTerminal");
    expect(earths.map((q) => q.callout)).toEqual([undefined, "25-64"]);
  });
  test("its line goes just into its marker; a block of levels', through the lower one's into the upper's", () => {
    const st = step(ks, "X5");
    const marks = (i: number) => st.pic[i]!.shapes.flatMap((s) => (s.t === "rect" && s.role === "marker" ? [{ top: -s.y, foot: -s.y - s.h }] : [])).sort((a, b) => b.top - a.top);
    let levels = 0;
    for (const c of lay(ks, "X5").co.items) {
      const [outer, inner] = marks(c.i);
      const last = inner ?? outer!;
      // From its block's edge, past the outer one's whole depth where it has two, to just inside the last.
      expect(c.edge).toBeGreaterThanOrEqual(outer!.top);
      expect(c.to!).toBeLessThan(last.top);
      expect(c.to!).toBeGreaterThan(last.foot);
      if (inner) {
        levels++;
        expect(c.to!).toBeLessThan(outer!.foot);
        expect(c.text).toContain(" / ");
      }
    }
    expect(levels).toBe(2);
    expect(pp).toContain(`<line class="sp-own {cls}"`);
  });
  const clear = (calls: PicCalls, name: string) => {
    const items = [...calls.items].sort((a, b) => a.from - b.from);
    for (let n = 1; n < items.length; n++) {
      // In the order of their blocks, so no line crosses another's.
      expect([name, items[n]!.x > items[n - 1]!.x]).toEqual([name, true]);
      // Nobody's line through another's digits: as far apart as half of them, and two on a row a whole number's apart.
      for (let m = 0; m < n; m++) {
        const far = items[n]!.x - items[m]!.x;
        expect([name, far >= (items[n]!.row === items[m]!.row ? PIC_CALL.t : PIC_CALL.t * 0.35)]).toEqual([name, true]);
      }
    }
  };
  test("fanned out in order, no line across another's or another's number: every strip of KS-01 and CP-02, both ways", () => {
    const cp = buildCp02(null).project as Project;
    for (const p of [ks, cp, sided("panel", ...placedStrips(ks).map((q) => q.rs.strip))]) for (const ps of placedStrips(p)) for (const st of stripSteps(p, ps)) for (const c of [picLayout(st, STRIP_PAGE.pic)].flatMap((l) => [l.co, l.cu])) clear(c, ps.rs.strip);
  });
  test("by their own blocks where they fit, on as few rows as keep them near; a long strip's on two", () => {
    for (const s of ["X22", "X14"]) expect(Math.max(...[lay(ks, s)].flatMap((l) => [...l.co.items, ...l.cu.items]).map((c) => c.row))).toBe(0);
    const cp = buildCp02(null).project as Project;
    const x1 = lay(cp, "X1").co;
    expect(x1.items.length).toBeGreaterThan(30);
    expect(x1.rowAt).toHaveLength(2);
    for (const c of x1.items) expect(Math.abs(c.x - c.from)).toBeLessThanOrEqual(6);
  });
  test("a note for the builder on from its number, whichever side that's on; a spare's own, with no number, under the strip", () => {
    const over = lay(ks, "X25");
    expect([over.no.items.length, over.nu.items.length]).toEqual([2, 0]);
    // From where its number is.
    expect(over.no.items.flatMap((c) => c.from).sort()).toEqual(over.co.items.map((c) => c.x).sort());
    const under = lay(sided("panel", "X25"), "X25");
    expect([under.no.items.length, under.nu.items.length]).toEqual([0, 2]);
    const p = clone(ks);
    const ps = placedStrips(p).find((q) => q.rs.strip === "X30")!;
    const b = ps.rs.pieces.find((q) => q.kind === "block")!;
    if (b.kind !== "block") throw new Error("no block");
    b.builderNote = "Left for the lift";
    const x30 = lay(p, "X30");
    expect(x30.nu.items.map((c) => c.text)).toEqual(["Left for the lift"]);
    expect(x30.cu.items.map((c) => [c.text, c.len, c.row])).toEqual([["", 0, 0]]);
  });
  test("the band as tall as they take, either side; a line straight out past a partition plate's end before it slants", () => {
    for (const s of ["X25", "X22", "X14", "X0"]) {
      const l = lay(ks, s);
      expect(l.over).toBeGreaterThanOrEqual(l.co.h + l.no.h);
      expect(l.under).toBeGreaterThanOrEqual(l.cu.h + l.nu.h);
      const proud = Math.max(0, ...step(ks, s).pic.filter((q) => q.partition).map((q) => q.h - l.tall)) * l.k * 0.5;
      expect(l.co.clear).toBeCloseTo(proud, 6);
      expect(l.co.lead).toBeGreaterThanOrEqual(proud + PIC_CALL.lead - 1e-9);
    }
  });
});
