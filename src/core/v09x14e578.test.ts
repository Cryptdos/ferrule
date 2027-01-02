import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { buildKs01 } from "../bench/ks01";
import { buildPack, STRIP_PAGE, stripColRows, stripSteps } from "./buildpack";
import type { Project } from "./model";
import { footOf } from "./packpages";
import { placedStrips } from "./strips";
import { PACK_HEAD } from "./packplace";

// v0.9 E578 (ruled 27 Dec 2026, 08:43, as last drafted): a strip page with its picture along its foot under the fitting
// list's two columns; at its left the pick list, then where it goes and where you are down to the page's foot; a step
// kept whole in a column; each line's marker in a dashed pill; on every page a builder works through, *Initial when done*
// in the head's top right corner, its box and *All steps completed as stated* under it, no tick box, the foot given to
// the page. Found on a print of the pack: about twenty steps a page in one column, X30 over two pages.
const ks = buildKs01(null).project as Project;
const pages = (s: string) => buildPack(ks).filter((pg) => pg.strip?.name === s);
const pp = readFileSync(new URL("../web/components/PackPrint.svelte", import.meta.url), "utf8");
const head = readFileSync(new URL("../web/components/PackHead.svelte", import.meta.url), "utf8");

describe("v0.9 E578: a strip page, its fitting list in two columns over its picture", () => {
  test("X30 on one page; X0 over as few as its rows take, in both columns", () => {
    expect(pages("X30")).toHaveLength(1);
    expect(new Set(pages("X0")[0]!.strip!.lines.map((l) => l.col))).toEqual(new Set([0, 1]));
    const x0 = pages("X0").map((pg) => pg.strip!);
    const rows = x0.flatMap((s) => s.lines).reduce((a, l) => a + l.rows.length, 0);
    expect(x0.length).toBe(Math.ceil(rows / (2 * stripColRows(x0[0]!.band))));
  });
  test("a step kept whole in a column: where it won't fit at a column's foot, the column ends short and it starts the next", () => {
    for (const ps of placedStrips(ks))
      for (const st of stripSteps(ks, ps)) {
        // As deep as its picture's band leaves (v0.9 E571).
        const n = stripColRows(st.band, st.row);
        let last: { col: number; end: number } = { col: 0, end: 0 };
        for (const l of st.lines) {
          expect(l.at + l.rows.length).toBeLessThanOrEqual(n);
          // In order down a column, then down the next.
          if (l.col === last.col) expect(l.at).toBe(last.end);
          else expect([l.col, l.at]).toEqual([1, 0]);
          last = { col: l.col, end: l.at + l.rows.length };
        }
      }
  });
  test("the page's parts: its left column, its two columns, the picture under them, its tag in line with their start", () => {
    expect(STRIP_PAGE.left.x + STRIP_PAGE.left.w).toBeLessThan(STRIP_PAGE.cols[0]);
    expect(STRIP_PAGE.cols[0] + STRIP_PAGE.col.w).toBeLessThan(STRIP_PAGE.cols[1]);
    expect(STRIP_PAGE.cols[1] + STRIP_PAGE.col.w).toBeLessThanOrEqual(287);
    expect(STRIP_PAGE.pic.x).toBe(STRIP_PAGE.cols[0]);
    expect(pp).toContain("const STRIP_PIC = { x: STRIP_PAGE.pic.x, w: STRIP_PAGE.pic.w };");
    // Where it goes down to the page's foot.
    expect(pp).toContain("{@const ov = overFrame(pg.area, pick ? pick.foot + UNDER_PICK.gap : PLATES_TOP, footOf(pg))}");
  });
  test("each line's marker in a dashed pill; a block with its markers off has none", () => {
    expect(pp).toContain('<rect class="pill"');
    expect(pp).toMatch(/\.pill \{[^}]*stroke-dasharray/);
    const x5 = pages("X5")[0]!.strip!.lines;
    expect(x5.filter((l) => l.unmarked).map((l) => l.marker)).toEqual([""]);
  });
  test("Initial when done in the head of every page a builder works through; no tick list at the foot", () => {
    expect(head).toContain(">Initial when done</text>");
    expect(head).toContain(">All steps completed as stated</text>");
    expect(pp).toContain("initial={!!pg.step || !!pg.inventory}");
    expect(pp).not.toContain("Tick when done");
    for (const pg of buildPack(ks)) expect("done" in pg).toBe(false);
    // To its border, the set's details in its head (v0.9 E932, 22:22).
    expect(footOf({})).toBe(203);
    // Beside its title, at the one place on every page (v0.9 E932; the page's top right corner before).
    expect(head).toContain("x={B.x} y={B.y} width={B.w} height={B.h}");
    expect(PACK_HEAD.x + PACK_HEAD.room).toBeLessThan(PACK_HEAD.box.x);
  });
});
