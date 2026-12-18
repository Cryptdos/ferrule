import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { buildKs01 } from "../bench/ks01";
import { buildPack, cellLines, rowLines, CHECKLIST_W, PACK_BOX_LINES, PACK_TABLE_HEAD } from "./buildpack";

describe("v0.9 E19: the checklist's tables one under another", () => {
  const { project: p } = buildKs01(null);
  const pages = buildPack(p).filter((pg) => pg.title.startsWith("Checklist"));
  test("each page's tables fit it stacked; Holes, then Parts to fit, carried on where long", () => {
    for (const pg of pages) expect(pg.tables!.reduce((a, t) => a + PACK_TABLE_HEAD + t.rows.reduce((b, r) => b + rowLines(t.title, r, CHECKLIST_W), 0), 0)).toBeLessThanOrEqual(PACK_BOX_LINES + PACK_TABLE_HEAD);
    const titles = pages.flatMap((pg) => pg.tables!.map((t) => t.title));
    expect(titles[0]).toBe("Holes");
    expect(titles.at(-1)).toBe("Parts to fit");
  });
  test("full width, headings larger, every tag in full", () => {
    const s = readFileSync(join(import.meta.dir, "../web/components/PackPrint.svelte"), "utf8");
    expect(s).toContain('<text class="ttitle" x="10"');
    expect(s).toContain("{@const full = PLATES_PAGE.w - 20}");
    // Every tag in full: a long list onto more lines at its column's width, none cut with an ellipsis.
    const tags = pages.flatMap((pg) => pg.tables!.filter((t) => t.title === "Parts to fit").flatMap((t) => t.rows.map((r) => r[2] ?? "")));
    for (const t of tags) {
      const ls = cellLines(t, 277 - 150);
      expect(ls.join(" ").replace(/\s+/g, " ")).toBe(t.replace(/\s+/g, " "));
      for (const l of ls) expect(l.length * 2.4 * 0.55).toBeLessThan(127 + 2.4 * 0.55 * 12);
    }
    expect(s).not.toContain("{clip(c, cols[j + 1]! - cols[j]!)}");
  });
});

describe("v0.9 E21: equal pitches said plainly", () => {
  test("KS-01's mark-out: n at m mm centres beside a row", () => {
    const { project: p } = buildKs01(null);
    const notes = buildPack(p).flatMap((pg) => (pg.runs ?? []).map((r) => r.note ?? ""));
    expect(notes.some((n) => /^\d+ at \d+ mm centres$|\d+ at \d+ mm centres/.test(n))).toBe(true);
    expect(notes.some((n) => /equal pitches/.test(n))).toBe(false);
  });
});
