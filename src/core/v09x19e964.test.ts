/** v0.9 E964: a surface's label plates go on with its rail, its trunking and what's screwed down, on the one page. */
import { describe, expect, test } from "bun:test";
import { buildBms01 } from "../bench/bms01";
import { buildCp01 } from "../bench/cp01";
import { buildCp02 } from "../bench/cp02";
import { buildDb01 } from "../bench/db01";
import { buildKs01 } from "../bench/ks01";
import { buildLargest } from "../bench/largest";
import { buildPack, type PackPage } from "./buildpack";
import type { Project } from "./model";
import { addGaItem } from "./ops";
import { layTable } from "./packtable";

const all: [string, Project][] = [["CP-01", buildCp01(null).project], ["CP-02", buildCp02(null).project], ["DB-01", buildDb01(null).project], ["BMS-01", buildBms01(null).project], ["KS-01", buildKs01(null).project], ["the largest", buildLargest()]];
const fitted = (q: PackPage) => !q.marks && !q.holes && !q.rail && !q.strip;
const plates = (q: PackPage) => q.rows.filter((r) => /^LP/.test(r.mark ?? ""));
const frame = (q: PackPage) => /^(Rail|Screwed down)/.test(q.title) && fitted(q);
const groups = (q: PackPage) => layTable(q).lines.flatMap((l) => (l.t === "group" ? [l.lines.map((s) => s.map((w) => w.text).join("")).join(" ")] : []));
const backplate = (p: Project) => p.pages.find((x) => x.surface && x.ga?.view === "backplate")!;
const on = (pack: PackPage[], of: string) => pack.filter((q) => q.of === of && fitted(q));

describe("v0.9 E964: label plates with the backplate's equipment", () => {
  // "yeah that label plate would go on as part of the backplate equipment" (2 Jan 2027, 11:42): CP-02's had page 12 to itself.
  test("CP-02's by its isolator is the last thing on the page for its rail and what's screwed down, and has no step of its own", () => {
    const its = on(buildPack(all[1]![1]), "Backplate");
    expect(its.map((q) => q.title)).toEqual(["Rail, trunking and what's screwed down"]);
    const [q] = its as [PackPage];
    expect(groups(q)).toEqual(["DIN rail: on its centre line, its ends at the ticks", "Screwed down: each with fixings through its own holes; each device with its label above it", "Label plates: each stuck on, to its edges"]);
    expect(q.say).toBe("Fit these in order");
    const row = q.rows.at(-1)!;
    expect(row).toMatchObject({ mark: "LP3", what: "112 × 31 mm", across: "76 to 188 (762)", down: "290 to 321 (1429)" });
    // Held as its heading says, so its line doesn't.
    expect(row.fixed).toBeUndefined();
    expect(q.items.find((it) => it.id === row.id)).toMatchObject({ heavy: true, stuck: true, mark: "LP3" });
    // Its edges round the piece with the others', each figure once.
    for (const [dir, at] of [["h", 76], ["h", 188], ["v", 290], ["v", 321]] as const) expect(q.runs!.filter((r) => r.dir === dir && r.at === at).length).toBe(1);
    expect(new Set(q.runs!.map((r) => `${r.dir} ${r.at}`)).size).toBe(q.runs!.length);
  });

  test("on every panel: each plate once, after all else on its page; by itself on a step only where a page had no room, or the piece has things through it", () => {
    let joined = 0;
    for (const [name, p] of all) {
      const pack = buildPack(p);
      const ids = pack.filter(fitted).flatMap(plates).map((r) => r.id!);
      expect([name, new Set(ids).size]).toEqual([name, ids.length]);
      for (const q of pack.filter((x) => frame(x) && plates(x).length)) {
        joined++;
        expect([name, q.of, q.rows.slice(-plates(q).length)]).toEqual([name, q.of, plates(q)]);
        expect([name, q.of, q.rows.length > plates(q).length, q.items.some((it) => it.next !== undefined)]).toEqual([name, q.of, true, false]);
        // What's drawn heavy is what's listed.
        expect([name, q.of, q.items.filter((it) => it.heavy).map((it) => it.id).sort()]).toEqual([name, q.of, q.rows.map((r) => r.id!).sort()]);
      }
      for (const q of pack.filter((x) => x.title.startsWith("Fit") && plates(x).length === x.rows.length)) expect([name, q.of, on(pack, q.of).some(frame)]).toEqual([name, q.of, false]);
    }
    // CP-01's, CP-02's, KS-01's inside its door and the largest's.
    expect(joined).toBe(4);
  });

  test("what holds the most of them is said over them, and any other on its line; one riveted is drilled for first, as it was", () => {
    const { project: p } = buildCp02(null);
    const back = backplate(p);
    const two = [300, 500].map((x) => addGaItem(p, back.id, { kind: "label", x, y: 700, w: 80, h: 20, text: `RAIL ${x}` }));
    const pack = buildPack(p);
    const [q] = on(pack, "Backplate") as [PackPage];
    expect(groups(q).at(-1)).toBe("Label plates: each with 2 × push rivet Ø3.2");
    expect(plates(q).map((r) => [r.mark, r.fixed])).toEqual([["LP3", "adhesive"], ["LP4", undefined], ["LP5", undefined]]);
    const line = layTable(q).lines.find((l) => l.t === "row" && l.row.mark === "LP3")!;
    expect(line.t === "row" && line.words.flat().map((w) => w.text).join("")).toContain("adhesive");
    for (const it of two) expect(q.items.find((x) => x.id === it.id)!.holes?.length).toBe(2);
    expect(pack.findIndex((x) => x.holes && x.of === "Backplate")).toBeLessThan(pack.indexOf(q));
  });

  test("with no room on that page, or a grommet to go in too, they're on a step of their own", () => {
    const { project: p } = buildCp02(null);
    const back = backplate(p);
    for (let i = 0; i < 36; i++) addGaItem(p, back.id, { kind: "label", x: 60 + (i % 9) * 90, y: 1500 + Math.floor(i / 9) * 30, w: 80, h: 20, text: `CIRCUIT ${i + 1}` });
    const many = on(buildPack(p), "Backplate");
    expect(many.map((q) => q.title)[0]).toBe("Rail, trunking and what's screwed down");
    expect(plates(many[0]!)).toEqual([]);
    expect(many.slice(1).every((q) => q.title.startsWith("Fit"))).toBe(true);
    expect(many.slice(1).flatMap(plates).length).toBe(37);

    const { project: g } = buildCp02(null);
    addGaItem(g, backplate(g).id, { kind: "device", x: 500, y: 1550, w: 50, h: 50, text: "TO THE DOOR", cutout: "Ø50" } as never);
    const its = on(buildPack(g), "Backplate");
    expect(its.map((q) => q.title)).toEqual(["Rail, trunking and what's screwed down", "Fit"]);
    expect(its[1]!.rows.map((r) => r.mark)).toEqual(["LP3", "A"]);
  });

  test("a surface with rail alone, or only what's screwed down: each list under what's done with it", () => {
    const { project: p } = buildCp02(null);
    const back = backplate(p);
    back.gaItems = back.gaItems!.filter((it) => ["rail", "label"].includes(it.kind));
    const [q] = on(buildPack(p), "Backplate") as [PackPage];
    expect([q.title, q.say, ...groups(q)]).toEqual(["Rail and trunking", "Fit these in order", "DIN rail: on its centre line, its ends at the ticks", "Label plates: each stuck on, to its edges"]);
    expect(q.notes!.every((n) => n.startsWith("Rail and trunking: "))).toBe(true);
    const { project: d } = buildCp02(null);
    const plate = backplate(d);
    plate.gaItems = plate.gaItems!.filter((it) => ["earthbar", "label"].includes(it.kind));
    const [r] = on(buildPack(d), "Backplate") as [PackPage];
    expect([r.title, r.say, ...groups(r)]).toEqual(["Screwed down", "Fit these in order", "Screwed down: each with fixings through its own holes", "Label plates: each stuck on, to its edges"]);
  });
});
