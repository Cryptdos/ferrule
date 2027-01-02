import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { buildPack, stripColRows } from "./buildpack";
import { buildKs01 } from "../bench/ks01";
import { buildCp02 } from "../bench/cp02";
import { pushIn } from "./pushin.testkit";

let cpBuilt: ReturnType<typeof buildCp02> | null = null;
/** CP-02, built once and copied: it's slow to build. */
const cp02 = () => {
  cpBuilt ??= buildCp02(null);
  return { project: structuredClone(cpBuilt.project) };
};

/** A strip of `n` blocks on a rail by itself, a jumper over those from one to another. */
async function forty(n: number, from: number, to: number) {
  const { newProject } = await import("./model");
  const { addElement, addGaItem, addGaPage, addStripJumper, layStrip } = await import("./ops");
  const { placedStrips } = await import("./strips");
  const { stripSteps } = await import("./buildpack");
  const p = newProject("x");
  const pg = p.pages[0]!.id;
  const t = Array.from({ length: n }, (_, i) => addElement(p, pg, "terminal", [4 + 3 * (i % 40), 20 + 10 * Math.floor(i / 40)], { params: { strip: "X9" } }));
  const plate = addGaPage(p, "Backplate", { view: "backplate", scale: 5, enclosure: { w: 600, h: 800 } }).id;
  const rail = addGaItem(p, plate, { kind: "rail", x: 50, y: 100, w: 500, h: 35 });
  const blocks = layStrip(p, plate, rail.id, "X9", t.map((e) => e.id), { at: 0 });
  pushIn(p);
  addStripJumper(p, plate, rail.id, "X9", blocks.slice(from, to).map((b) => b.id), 0);
  return stripSteps(p, placedStrips(p).find((q) => q.rs.strip === "X9")!);
}

describe("v0.9 E73: a terminal strip built up piece by piece, numbered as it goes", () => {
  const { project: ks } = buildKs01(null);
  pushIn(ks);
  const x5 = buildPack(ks).find((pg) => pg.strip?.name === "X5")!;
  // Its blocks named in full, as their lines name them, since v0.9 E478: levels, connection, size, colour.
  test("its pick list by setup (v0.9 E413, over E397's by generic name): its blocks, then the bill's brackets, plates and jumpers, then its markers by width", () => {
    expect(x5.strip!.pick!.map(({ n, what, details, sub }) => ({ n, what: [what, details].filter(Boolean).join(": "), ...(sub ? { sub } : {}) }))).toEqual([
      // Each its short code first since v0.9 E490.
      // Each kind's markers a sub-item of it since v0.9 E579, their numbers said (*10 × Marker, 5.1 mm, 25-37 to 25-64*
      // by their width, last, before).
      { n: 3, what: "Push-in, feed-through, 2.5 mm², grey" },
      { n: 3, what: "Marker: 25-37, 25-40, 25-42", sub: true },
      // Its blue ones, the grey's body: no plate between (a colour alone isn't a profile). Each end plate a sub-item of
      // the block it closes since v0.9 E575 (a line by its width and colour before: *End plate, 1.5 mm, blue*).
      { n: 2, what: "Push-in, feed-through, 2.5 mm², blue" },
      { n: 2, what: "Marker: 25-45, 25-48", sub: true },
      { n: 1, what: "End plate", sub: true },
      { n: 2, what: "Push-in, feed-through / feed-through, 2.5 mm², blue" },
      // The lower level's first (R56).
      { n: 4, what: "Marker: 25-53, 25-51, 25-59, 25-56", sub: true },
      { n: 1, what: "End plate", sub: true },
      // Its earths screw blocks, as their device had them; green and yellow by their function, their plate as they are.
      // Its first earth has none since v0.9 E449; its last is given one.
      { n: 2, what: "Screw, earth, 2.5 mm², green and yellow" },
      { n: 1, what: "Marker: 25-64", sub: true },
      { n: 1, what: "End plate", sub: true },
      { n: 2, what: "End bracket, 8 mm" },
      { n: 1, what: "Jumper, 3 way" },
    ]);
  });
  test("a line a piece, left to right: the marker (its number, no strip name) in before it's clicked on; a jumper straight after its last block", () => {
    const l = x5.strip!.lines;
    expect(l.map((x) => x.no)).toEqual(l.map((_, i) => i + 1));
    // Its part, then what to do under it, since v0.9 E576: no *click it on*; where it's clipped on said for its first
    // piece only, from the rail's end (v0.9 E572); its markers in their column, their side said once over the list (v0.9 E910).
    expect(l[0]).toMatchObject({ part: "End bracket, 8 mm", do: ["Clip it on 10 mm from the rail's left end"] });
    // Named in full whatever its strip's setup since v0.9 E478 (its size and connection were left out where its strip's).
    expect(l[1]).toMatchObject({ no: 2, marker: "25-37", part: "Push-in, feed-through, 2.5 mm², grey", do: [] });
    expect(l[1]!.rows).toEqual([l[1]!.part]);
    // Its channel too, where its side has two (v0.9 E402): a feed-through's has.
    expect(l[4]).toMatchObject({ no: 5, marker: "", part: "Jumper, 3 way", do: ["Into 25-37, 25-40, 25-42, channel 1"], jumper: true });
    // The lower level's marker first (R56, ruled 24 Dec 2026, 09:45).
    expect(l[8]).toMatchObject({ marker: "25-53 / 25-51", part: "Push-in, feed-through / feed-through, 2.5 mm², blue", do: ["on the lower, feed-through", "on the upper, feed-through"], levels: [{ marker: "25-53", row: 1 }, { marker: "25-51", row: 2 }] });
    // A screw earth in a push-in strip says so; its first has no marker since v0.9 E449, its last is given one.
    expect(l.find((x) => x.part.startsWith("Screw, earth") && x.unmarked)).toBeTruthy();
    expect(l.find((x) => x.marker === "25-64")!.do).toEqual([]);
    expect(l.at(-1)).toMatchObject({ part: "End bracket, 8 mm", do: [] });
  });
  test("a strip that shows its name on its brackets (v0.9 E405): its marker in each, before it's clicked on", () => {
    const x7 = buildPack(ks).find((pg) => pg.strip?.name === "X7")!.strip!;
    expect([x7.lines[0]!.marker, x7.lines.at(-1)!.marker]).toEqual(["X7", "X7"]);
    expect(x7.lines[0]!.do).toEqual(["X7 marker in", "Clip it on 127.1 mm from the rail's left end"]);
    expect(x7.pic.filter((q) => q.named).length).toBe(2);
  });
  test("the strip's picture: every piece, this page's now; its jumper; where it goes, the whole backplate", () => {
    expect(x5.strip!.pic.every((q) => q.at === "now")).toBe(true);
    expect(x5.strip!.jumpers).toEqual([{ from: 1, to: 3, foot: 1, at: "now" }]);
    expect(x5.area).toBeTruthy();
    expect(x5.items.some((it) => it.heavy)).toBe(true);
  });
  // Two columns a page since v0.9 E578, each as many rows as the room over the picture takes, a step kept whole in one
  // (26 lines a page before).
  test("over a page: the pick list on the first only, lines numbered on, earlier pages' pieces done", async () => {
    const pages = await forty(80, 0, 2);
    expect(pages.length).toBe(2);
    const first = pages[0]!.lines;
    expect(first.some((l) => l.col === 1)).toBe(true);
    const rows = stripColRows(pages[0]!.band);
    for (const l of first) expect(l.at + l.rows.length).toBeLessThanOrEqual(rows);
    expect([!!pages[0]!.pick, !!pages[1]!.pick]).toEqual([true, false]);
    expect(pages[1]!.lines[0]!.no).toBe(first.length + 1);
    expect(pages[1]!.lines[0]).toMatchObject({ col: 0, at: 0 });
    expect(pages[1]!.pic.some((q) => q.at === "done")).toBe(true);
    expect(pages[0]!.pic.some((q) => q.at === "later")).toBe(true);
  }, 60000);
  // Two columns a page since v0.9 E578, each as deep as its picture's band leaves (v0.9 E571), a block a row (its part; its
  // markers' side was another, till v0.9 E910): a run of four blocks starting where fewer than its rows are left on the page
  // starts the next.
  test("the break rule on a strip of 80: a jumper that would cross the page starts the second; one longer than a page breaks as any other", async () => {
    // A column holds its bracket, two rows, and `col1` blocks, the next `col2`; the run's first block `b` leaves four rows.
    const n = stripColRows((await forty(80, 0, 2))[0]!.band);
    const [col1, col2] = [n - 2, n];
    const b = col1 + col2 - 3;
    // Lines: its bracket, then a block each; block b is line b + 1, the jumper after the run's last.
    const steps = await forty(80, b - 1, b + 3);
    expect(steps).toHaveLength(2);
    expect(steps[0]!.lines).toHaveLength(b);
    expect(steps[0]!.lines.at(-1)).toMatchObject({ col: 1 });
    expect(steps[1]!.lines.slice(0, 5).map((l) => l.jumper ?? false)).toEqual([false, false, false, false, true]);
    // Over all eighty it's longer than a page: the page fills as any other, both its columns.
    const long = await forty(80, 0, 80);
    expect(long[0]!.lines).toHaveLength(1 + col1 + col2);
  });
  // Its fitting list in two columns, the strip under them along the foot, since v0.9 E578.
  test("drawn: pick list and where it goes at the left, the fitting list in two columns at the right, the strip under them", () => {
    const pp = readFileSync(new URL("../web/components/PackPrint.svelte", import.meta.url), "utf8");
    for (const t of ["Pick list", "Where it goes", '[["Done", 0], ["#", STRIP_C.no + 1], ["Marker", STRIP_C.marker], ["What", STRIP_C.text]]', "{@const lay = picLayout(st, STRIP_PAGE.pic)}", "{@const x0 = STRIP_PAGE.cols[l.col]!}"]) expect(pp).toContain(t);
  });
});
