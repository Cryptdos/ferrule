/** v0.9 E106 to E113: the build pack's tables, header, passes, centres, steps and fused terminal. */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { buildKs01 } from "../bench/ks01";
import { buildPack, centresOf, PACK_NEAR, PACK_STEP_MAX, passesOf, stepsOf, type PackMark } from "./buildpack";
import { LAYOUT_RULES, layoutRules } from "./ga";
import { setLayoutRules } from "./ops";
import { billOfMaterials } from "./schedules";
import { parseProject } from "./validate";

const { project: p } = buildKs01(null);
const pack = buildPack(p);
const print = readFileSync(new URL("../web/components/PackPrint.svelte", import.meta.url), "utf8");
const hole = (x: number, y: number): PackMark => ({ kind: "hole", x, y, d: 4 });

test("v0.9 E106: the inventory's and the checklist's tables in one format, grouped by piece or section, Length in mm", () => {
  const inv = pack.filter((x) => x.title.startsWith("Build inventory")).flatMap((x) => x.tables!);
  expect([...new Set(inv.map((t) => t.title))]).toEqual(["Cut to length", "Fixings", "Parts to fit"]);
  expect(inv[0]!.head).toEqual(["Section", "Length, mm", "Qty", "Pieces"]);
  const holes = pack.filter((x) => x.title.startsWith("Checklist")).flatMap((x) => x.tables!).find((t) => t.title === "Holes")!;
  for (const t of [inv[0]!, inv.find((x) => x.title === "Fixings")!, holes]) {
    expect(t.group).toBe(true);
    // A group's rows are together, so its name is written once.
    const runs = t.rows.map((r) => r[0]).filter((n, i, a) => n !== a[i - 1]);
    expect(new Set(runs).size).toBe(runs.length);
  }
  expect(print).toContain("{#if !(t.group && j === 0 && i > 0 && t.rows[i - 1]![0] === c)}");
});

test("v0.9 E108: a plate's fields are filled in wherever the pack and the bill name it", () => {
  const words = JSON.stringify(pack);
  expect(words).not.toContain("{project:");
  expect(billOfMaterials(p).some((r) => r.tags.includes(`S/N ${p.project.serialNo}`) || r.tags.includes(p.project.serialNo))).toBe(true);
  expect(JSON.stringify(billOfMaterials(p))).not.toContain("{project:");
});

describe("v0.9 E109: marks nearer than the mark-out spacing go on another pass", () => {
  test("15 mm to start (10 until v0.9 E171), a rule of thumb kept in the file", () => {
    expect(LAYOUT_RULES.markSpacing).toBe(15);
    expect(passesOf([10, 18, 25, 40].map((x) => hole(x, 50))).map((q) => q.map((m) => m.x))).toEqual([[10, 25, 40], [18]]);
    const q = structuredClone(p);
    setLayoutRules(q, { markSpacing: 25 });
    expect(layoutRules(parseProject(JSON.parse(JSON.stringify(q)))).markSpacing).toBe(25);
    for (const pg of buildPack(q).filter((x) => x.title === "Mark out" && x.runs)) {
      const at = pg.runs!.filter((r) => r.dir === "h").map((r) => r.at).sort((a, b) => a - b);
      for (let i = 1; i < at.length; i++) expect(at[i]! - at[i - 1]!).toBeGreaterThanOrEqual(25);
    }
  });
});

test("v0.9 E110: a row at set centres is joined, its words said in the list (v0.9 E171; at its end before)", () => {
  expect(centresOf([hole(100, 50), hole(180, 50), hole(260, 50), hole(10, 90), hole(50, 90)])).toEqual([{ y: 50, x1: 100, x2: 260 }]);
  expect(centresOf([hole(100, 50), hole(180, 50), hole(290, 50)])).toEqual([]);
  // Every row joined is one the figures say *n at m mm centres* of, and the other way about.
  for (const pg of pack.filter((x) => x.centres)) expect(pg.centres!.map((c) => c.y).sort()).toEqual(pg.runs!.filter((r) => r.dir === "v" && /mm centres/.test(r.note ?? "")).map((r) => r.at).sort());
  expect(pack.some((x) => x.centres?.length)).toBe(true);
});

describe("v0.9 E111: drill and screw-down steps have their dimensions from the datum", () => {
  const drills = pack.filter((x) => x.title.startsWith("Drill"));
  test("a drill step's figures are its own holes', in passes the mark-out spacing apart", () => {
    expect(drills.some((x) => /pass 2 of/.test(x.of))).toBe(true);
    for (const pg of drills) {
      const heavy = pg.marks!.filter((m) => m.heavy);
      expect(pg.runs!.filter((r) => r.dir === "h").map((r) => r.at)).toEqual([...new Set(heavy.map((m) => m.x))].sort((a, b) => a - b));
      expect(pg.rows[0]!.no).toBe(heavy.length);
    }
    // Every hole marked out is drilled once.
    const marked = pack.filter((x) => x.title === "Mark out").flatMap((x) => x.marks!.filter((m) => !m.done && (m.kind === "hole" || m.kind === "pilot"))).length;
    expect(drills.reduce((n, x) => n + x.rows[0]!.no, 0)).toBe(marked);
  });
  test("a screw-down step has each thing's corners, as its mark-out had", () => {
    const pg = pack.find((x) => x.title === "Screwed down")!;
    for (const it of pg.items.filter((i) => i.heavy)) {
      expect(pg.runs!.some((r) => r.dir === "h" && r.at === Math.round(it.x))).toBe(true);
      expect(pg.runs!.some((r) => r.dir === "v" && r.at === Math.round(it.y + it.h))).toBe(true);
    }
  });
});

describe("v0.9 E112: more done in one step", () => {
  test("like operations near each other go together, up to four; ones far off don't", () => {
    const at = [0, 50, 100, 150, 180, 900].map((x) => ({ x }));
    expect(stepsOf(at, () => "plate", () => false, { near: (a, b) => Math.abs(a.x - b.x) <= PACK_NEAR }).map((s) => s.map((t) => t.x))).toEqual([[0, 50, 100, 150], [180], [900]]);
  });
  test("KS-01: its label plates go in steps of up to four, near each other; every one is fitted once", () => {
    const plates = pack.filter((x) => x.title.endsWith("label plates"));
    expect(plates.some((x) => x.rows.length === PACK_STEP_MAX)).toBe(true);
    const fitted = plates.flatMap((x) => x.items.filter((i) => i.heavy).map((i) => i.id));
    expect(new Set(fitted).size).toBe(fitted.length);
    // PAN1's own pages (v0.9 E153) aside, and the cutting out and the plates inside the door (v0.9 E163, E164).
    expect(pack.filter((x) => !x.of.startsWith("Backplate C1") && x.title !== "Cut out" && x.title !== "Inside the door: label plates" && x.title !== "Mark out" && !x.title.startsWith("Drill")).length).toBeLessThan(48); // the top's two since v0.9 E222, a door switch and a light on the left side since v0.9 E209, a shelf since E196
  });
});

test("v0.9 E113: a fused terminal has its carrier outlined with its fuse on it", () => {
  expect(print).toContain('class="sp-carrier"');
  expect(print).toContain('<line class="sp-fuse"');
});
