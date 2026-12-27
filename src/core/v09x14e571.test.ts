import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { buildKs01 } from "../bench/ks01";
import { STRIP_PAGE, stripSteps } from "./buildpack";
import type { Project } from "./model";
import { PIC_BAND, PIC_CALL, PIC_SCALES, picLayout } from "./strippic";
import { placedStrips } from "./strips";

// v0.9 E571 (ruled 27 Dec 2026, 08:43, as last drafted): a strip's picture in the pack at a third of full size, the same
// for every strip (smaller only where a long strip won't fit the page's width), its scale said, *Scale 1:3*; its numbers
// what's read, each block's callout written at 3 mm up its leader (2 mm before), its band as tall as they take, never
// shrinking the blocks; the numbers on its blocks' faces left off. Found on a print of the pack: X30 at 0.48 of full
// size, X22 at 0.17, its numbers too small to read.
const ks = buildKs01(null).project as Project;
const step = (s: string) => stripSteps(ks, placedStrips(ks).find((q) => q.rs.strip === s)!)[0]!;
const lay = (s: string) => picLayout(step(s), STRIP_PAGE.pic);
const pp = readFileSync(new URL("../web/components/PackPrint.svelte", import.meta.url), "utf8");

describe("v0.9 E571: a strip's picture at a size that reads, as X30's does", () => {
  test("every one of KS-01's strips at 1:3, X22 as X30; a long strip at the next scale down that fits the band", () => {
    for (const s of ["X30", "X22", "X19", "X21", "X0", "X33"]) expect([s, lay(s).n, lay(s).k]).toEqual([s, 3, 1 / 3]);
    const x0 = step("X0");
    // Four times as long: no longer fits at 1:3 past the tag, so at the first scale it does.
    const long = { pic: [...x0.pic, ...x0.pic, ...x0.pic, ...x0.pic] };
    const total = long.pic.reduce((a, q) => a + q.w, 0);
    const l = picLayout(long, STRIP_PAGE.pic);
    expect(l.n).toBe(PIC_SCALES.find((n) => total / n <= STRIP_PAGE.pic.w - PIC_BAND.tag)!);
    expect(l.n).toBeGreaterThan(3);
    expect(l.w).toBeLessThanOrEqual(STRIP_PAGE.pic.w - PIC_BAND.tag);
  });
  test("its callouts at 3 mm; its band as tall as they, its blocks and what's under them take, the blocks never shrunk", () => {
    expect(PIC_CALL.t).toBe(3);
    for (const s of ["X22", "X21", "X30"]) {
      const l = lay(s);
      expect(l.over).toBeGreaterThanOrEqual(l.co.h);
      expect(l.h).toBeCloseTo(l.over + l.tall * l.k + l.under, 6);
      // The page's band is the picture's: the columns over it as deep as that leaves.
      expect(step(s).band).toBeCloseTo(l.h, 6);
    }
    // X22's numbers, up its leaders, make its band taller than X30's, with no numbers on its blocks.
    expect(lay("X22").h).toBeGreaterThan(lay("X30").h);
  });
  test("drawn: no numbers on the blocks' faces, its jumpers by its levels still; its scale in the picture's bottom right corner", () => {
    expect(pp).not.toContain("{#each bl.words as t, n (n)}");
    expect(pp).toContain("pl.bl.jumps");
    expect(pp).toContain(">Scale 1:{lay.n}</text>");
    expect(pp).toContain('x={STRIP_PAGE.pic.x + STRIP_PAGE.pic.w} y={STRIP_PAGE.pic.foot - 1} text-anchor="end"');
  });
});
