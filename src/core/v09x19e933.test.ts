import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { buildBms01 } from "../bench/bms01";
import { buildCp01 } from "../bench/cp01";
import { buildCp02 } from "../bench/cp02";
import { buildDb01 } from "../bench/db01";
import { buildKs01 } from "../bench/ks01";
import { INV, INV_PLATE, inventory, inventoryPages, type InvLine } from "./inventory";
import { panelPlates } from "./ga";
import { newProject, type Project } from "./model";
import { addGaItem, ensurePanel, setDevices } from "./ops";
import { PACK_BOTTOM, PACK_TOP } from "./packpages";
import { platesToMake } from "./platemake";
import { billOfMaterials } from "./schedules";

/**
 * v0.9 E933 (ruled 1 Jan 2027, 22:12 and 22:14): "I'm going over parts to fit and I don't know how relevant having tags is
 * here"; and a label plate by what it looks like: "if the manufacturer of the label plates has just chucked them in a bag.
 * Then how do I identify them? The only thing I'd have to identify them off of is what they look like, which does include
 * their dimensions."
 */
const all: [string, Project][] = ([["CP-01", buildCp01], ["CP-02", buildCp02], ["DB-01", buildDb01], ["BMS-01", buildBms01], ["KS-01", buildKs01]] as const).map(([n, b]) => [n, b(null).project]);
const of = (name: string) => all.find(([n]) => n === name)![1];
type Plate = Extract<InvLine, { t: "plate" }>;
const plated = (p: Project) => inventoryPages(inventory(p)).map((ls) => ls.filter((l): l is Plate => l.t === "plate"));

describe("v0.9 E933: tags only where there's something to ask about", () => {
  test("a line with tags is one with something not said, or no device picked; and every such line has them", () => {
    // What it needs is said (*needs at least 3 ways*), so a part with its device picked isn't asked about for that.
    const short = /not set|NO RATING/;
    for (const [name, p] of all) {
      const inv = inventory(p);
      for (const r of [...inv.parts, ...inv.strips]) expect([name, r.what, !!r.tags]).toEqual([name, r.what, (short.test(r.what) && !r.what.endsWith(", spare")) || !!r.unpicked]);
      expect(inv.fixings.filter((r) => r.tags)).toEqual([]);
    }
  });
  test("CP-02's two transformers with no device and its fuses with no rating, by their tags and their terminals", () => {
    // As they were till v0.9 E913 finished it: nothing's left to ask about on it now.
    expect(inventory(of("CP-02")).parts.concat(inventory(of("CP-02")).strips).filter((r) => r.tags)).toEqual([]);
    const { project: p, parts } = buildCp02(null);
    setDevices(p, [parts.tx1, parts.tx2].map((e) => `el:${e!.id}`), null);
    for (const pg of p.pages) for (const e of pg.elements) if (e.symbol === "terminal" && e.params.function === "fuse") delete e.params.rating;
    const inv = inventory(p);
    expect(inv.parts.filter((r) => r.tags).map((r) => r.tags)).toEqual(["TX-2-14, TX-14-19"]);
    expect(inv.strips.filter((r) => r.tags).map((r) => [r.what, r.n, r.tags!.split(", ").length])).toEqual([["Fuse, 5×20 mm, NO RATING", "12", 12]]);
  });
  test("a fused terminal with no number on it, by the strip it's on", () => {
    const row = inventory(of("KS-01")).strips.find((r) => r.what === "Fuse, 5×20 mm, NO RATING")!;
    expect([row.n, row.tags]).toEqual(["5", "44-47, X30, X31, X32, X33"]);
  });
  // No column of its own since v0.9 E935, two tables side by side: under what's picked for it.
  test("what to ask about is on its line, after the device picked for it or that there's none", () => {
    let asked = 0;
    const line = (l: InvLine) => (l.t === "got" ? l.b.map((w) => w.map((x) => x.text).join("")).join(" ") : "");
    for (const [name, p] of all) {
      const inv = inventory(p);
      const rows = [...inv.parts, ...inv.strips];
      const lines = inventoryPages(inv).flat().filter((l) => l.t === "got").slice(inv.fixings.length);
      expect([name, lines.length]).toEqual([name, rows.length]);
      for (const [i, r] of rows.entries()) {
        expect([name, r.what, line(lines[i]!)]).toEqual([name, r.what, [r.unpicked ? "no device picked" : (r.maker ?? ""), r.tags ? `ask about ${r.tags}` : ""].filter(Boolean).join(" ")]);
        if (r.tags) asked++;
      }
    }
    expect(asked).toBeGreaterThan(4);
  });
});

describe("v0.9 E933: a label plate by what it looks like", () => {
  test("every plate that's made is there, a label plate's or a part's own legend, and none by its size among the parts", () => {
    for (const [name, p] of all) {
      const inv = inventory(p);
      const made = platesToMake(p).map((x) => x.tag.replace(/ legend$/, ""));
      expect([name, inv.plates.flatMap((x) => x.marks).sort(), inv.plates.reduce((a, x) => a + x.n, 0)]).toEqual([name, [...made].sort(), made.length]);
      expect([name, inv.parts.filter((r) => /^Label plate/.test(r.what))]).toEqual([name, []]);
      // The bill, for ordering, still has the label plates by their sizes.
      expect([name, billOfMaterials(p).filter((r) => r.plate).every((r) => /^Label plate/.test(r.item))]).toEqual([name, true]);
      expect(plated(p).flat().length).toBe(inv.plates.length);
    }
  });
  test("alike in every way, they're one with both their numbers; one word different, two", () => {
    const p = newProject("t");
    ensurePanel(p);
    const plate = panelPlates(p)[0]!.id;
    for (const [i, text] of ["DANGER", "DANGER", "LIVE"].entries()) addGaItem(p, plate, { kind: "label", x: 50, y: 50 + 60 * i, w: 100, h: 40, text });
    const got = inventory(p).plates;
    expect(got.map((x) => [x.n, x.marks.length, x.plate.lines.map((l) => l.text)])).toEqual([[2, 2, ["DANGER"]], [1, 1, ["LIVE"]]]);
    expect(plated(p).flat().map((l) => l.under.map((u) => [u.b, u.text]))).toEqual([[["LP1, LP2", "100 × 40"]], [["LP3", "100 × 40"]]]);
  });
  test("its words large enough to read, or said under it; its tag and its size on the one line", () => {
    let said = 0;
    for (const [name, p] of all)
      for (const l of plated(p).flat()) {
        const words = [...l.plate.lines, ...l.plate.captions];
        const at = [name, l.marks.join(", ")];
        const reads = words.every((w) => w.mm * l.k >= INV_PLATE.least);
        const under = l.under.filter((u) => !u.b).map((u) => u.text).join(" ");
        expect([...at, under.replaceAll(" / ", " ")]).toEqual([...at, reads ? "" : words.map((w) => w.text).join(" ").replace(/\s+/g, " ")]);
        expect([...at, l.under.find((u) => u.text && u.b)!.text]).toEqual([...at, `${l.plate.w} × ${l.plate.h}`]);
        expect([...at, l.k <= 1]).toEqual([...at, true]);
        if (!reads) said++;
      }
    expect(said).toBeGreaterThan(0);
  });
  test("each inside its page, none over the next", () => {
    for (const [name, p] of all)
      for (const ls of plated(p)) {
        const box = (l: Plate) => ({ x0: l.x, x1: l.x + INV_PLATE.tick + l.plate.w * l.k, y0: l.y, y1: l.y + l.plate.h * l.k + l.under.length * INV_PLATE.line });
        for (const [i, l] of ls.entries()) {
          const b = box(l);
          expect([name, l.marks[0], INV.xs.some((x) => b.x0 >= x && b.x1 <= x + INV.w + 1e-6), b.y0 >= PACK_TOP, b.y1 <= PACK_BOTTOM + 1e-6]).toEqual([name, l.marks[0], true, true, true]);
          for (const m of ls.slice(i + 1)) {
            const c = box(m);
            expect([name, l.marks[0], m.marks[0], b.x1 <= c.x0 || c.x1 <= b.x0 || b.y1 <= c.y0 || c.y1 <= b.y0]).toEqual([name, l.marks[0], m.marks[0], true]);
          }
        }
      }
  });
  test("one drawing of a plate, the engraver's export's and the inventory's", () => {
    const web = (f: string) => readFileSync(new URL(`../web/components/${f}.svelte`, import.meta.url), "utf8");
    for (const f of ["PlatesPrint", "PackPrint"]) expect(web(f)).toContain("<MadePlate ");
    expect(web("PlatesPrint")).not.toContain("symbolPaths");
  });
});
