import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { buildCp02 } from "../bench/cp02";
import { buildKs01 } from "../bench/ks01";
import { buildPack, STRIP_PAGE, stripColRows } from "./buildpack";
import { isPiece, tableFoot } from "./packplace";
import { layTable, railTables, TABLE } from "./packtable";

/** v0.9 E236: a box to tick by everything the pack says to do, 3 mm, starting its row. */
const packs = { ks01: buildPack(buildKs01(null).project), cp02: buildPack(buildCp02(null).project) };
const svelte = (f: string) => readFileSync(new URL(`../web/components/${f}.svelte`, import.meta.url), "utf8");

describe("v0.9 E236: a box starts every row of every step", () => {
  test("the one table's rows (v0.9 E935), a strip's pieces, the inventory's and the last pages' each draw one, 3 mm, before the row's number", () => {
    expect(TABLE.box).toBe(3);
    const ticks = (t: string) => [...t.matchAll(/<rect class="tick"[^>]*width=\{([^}]*)\} height=\{([^}]*)\}/g)].map((m) => [m[1], m[2]]);
    for (const f of ["PackTable", "PackPrint"]) {
      expect(ticks(svelte(f)).length).toBe(svelte(f).match(/<rect class="tick"/g)!.length);
      for (const t of ticks(svelte(f))) expect([f, t]).toEqual([f, ["TABLE.box", "TABLE.box"]]);
    }
  });

  test("every step has rows to tick: lines to draw and corners to mark, holes, pieces, parts, a strip's lines or what's put together", () => {
    for (const pack of Object.values(packs))
      for (const pg of pack.filter((x) => x.step)) expect([pg.title, pg.rows.length + (pg.holes?.length ?? 0) + (pg.strip?.lines.length ?? 0) + (pg.together?.lines.length ?? 0) > 0]).toEqual([pg.title, true]);
  });

  test("a table's rows each have room for their box, and are over what's at the page's foot", () => {
    expect(TABLE.row).toBeGreaterThanOrEqual(TABLE.box + 1);
    let seen = 0;
    for (const pack of Object.values(packs))
      for (const pg of pack.filter((x) => x.area && !x.strip)) {
        const tables = pg.rail ? railTables(pg, pg.rail.down ?? 0).tables : [layTable(pg)];
        for (const t of tables) for (const l of t.lines) expect([pg.title, l.t, l.tall >= (l.t === "note" ? 0 : TABLE.row)]).toEqual([pg.title, l.t, true]);
        if (isPiece(pg)) expect([pg.title, pg.of, tables[0]!.foot <= tableFoot(pg) + 1e-6]).toEqual([pg.title, pg.of, true]);
        seen++;
      }
    expect(seen).toBeGreaterThan(40);
  });

  test("a hole has its box marking out and its box again drilling: two jobs", () => {
    const door = packs.ks01.filter((x) => x.of.startsWith("Door"));
    const marked = door.filter((x) => x.title === "Mark out").flatMap((x) => x.rows.map((r) => r.mark));
    const drilled = door.flatMap((x) => x.holes ?? []).flatMap((g) => g.each.flatMap((e) => e.letters));
    expect(drilled.length).toBeGreaterThan(10);
    for (const l of drilled) expect(marked).toContain(l);
  });

  // Two columns a page since v0.9 E578, each as many 3.9 mm rows as the room over the picture takes (26 lines a page at
  // the right, each on a 4.2 mm row, before).
  test("a strip's fitting list in two columns, each as many rows as its room takes, each on a 3.9 mm row", () => {
    expect(STRIP_PAGE.row).toBe(3.9);
    for (const pack of Object.values(packs)) for (const pg of pack) for (const l of pg.strip?.lines ?? []) expect(l.at + l.rows.length).toBeLessThanOrEqual(stripColRows(pg.strip!.band, pg.strip!.row));
  });
});
