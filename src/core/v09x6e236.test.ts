import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { buildCp02 } from "../bench/cp02";
import { buildKs01 } from "../bench/ks01";
import { buildPack, STRIP_PAGE, stripColRows } from "./buildpack";
import { footOf, listColumns, listRoom, listTall, LIST_HEAD, LIST_ROW, PACK_LINE, pageKey } from "./packpages";

/** v0.9 E236: a box to tick by everything the pack says to do, 3 mm, starting its row. */
const packs = { ks01: buildPack(buildKs01(null).project), cp02: buildPack(buildCp02(null).project) };
const svelte = readFileSync(new URL("../web/components/PackPrint.svelte", import.meta.url), "utf8");

describe("v0.9 E236: a box starts every row of every step", () => {
  test("a marks' list, a fitting step's, rail's and trunking's, a rail's parts and a strip's pieces each draw one, 3 mm, before the row's number", () => {
    expect(LIST_ROW.box).toBe(3);
    for (const [from, box] of [
      ["{#snippet listAt(", "width={LIST_ROW.box} height={LIST_ROW.box}"],
      ["<!-- What to take for this step", 'width="3" height="3"'],
      ["<!-- The fitting list in two columns", 'width="3" height="3"'],
    ] as const) {
      const at = svelte.indexOf(from);
      expect(at).toBeGreaterThan(0);
      expect(svelte.slice(at, at + 2600)).toContain(box);
    }
    expect(svelte).not.toContain('<rect class="box"');
  });

  test("every step has rows to tick: lines to draw and corners to mark, marks, pieces, parts, a strip's lines or what's put together", () => {
    for (const pack of Object.values(packs))
      for (const pg of pack.filter((x) => x.step))
        expect([pg.title, (pg.drawn ? pg.drawn.lines.length + pg.drawn.outlines.length : 0) + (pg.list?.length ?? 0) + pg.rows.length + (pg.strip?.lines.length ?? 0) + (pg.fit?.lines.length ?? 0) + (pg.drill?.length ?? 0) + (pg.together?.lines.length ?? 0) > 0]).toEqual([pg.title, true]);
  });

  test("a list's rows, a little further apart, are within their columns, clear of the key and of what's to tick at the foot", () => {
    expect(LIST_ROW.one).toBeGreaterThanOrEqual(LIST_ROW.box + 1);
    let seen = 0;
    for (const pack of Object.values(packs))
      for (const pg of pack.filter((x) => x.list?.length && !x.drawn)) {
        const { marks, forms } = pageKey(pg);
        const key = marks.length + forms.length;
        const { cols, fits } = listColumns(pg.list!, key, footOf(pg));
        expect([pg.title, pg.of, fits]).toEqual([pg.title, pg.of, true]);
        expect(cols.flat()).toHaveLength(pg.list!.length);
        const room = listRoom(0, footOf(pg));
        expect(cols[0].reduce((a, r) => a + listTall(r), 0)).toBeLessThanOrEqual(room.first + 1e-6);
        seen++;
      }
    expect(seen).toBeGreaterThan(7); // Marking out alone since v0.9 E906.
    expect(LIST_HEAD).toBeGreaterThan(PACK_LINE);
  });

  test("a hole has its box marking out and its box again drilling: two jobs", () => {
    const door = packs.ks01.filter((x) => x.of.startsWith("Door"));
    const marked = door.filter((x) => x.title === "Mark out").flatMap((x) => x.list!.flatMap((r) => r.lines.map((l) => l.letter).filter(Boolean)));
    const drilled = door.flatMap((x) => x.drill ?? []).flatMap((g) => g.rows.flatMap((r) => r.each.map((e) => e.letter)));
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
