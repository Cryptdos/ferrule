import { describe, expect, test } from "bun:test";
import { buildBms01 } from "../bench/bms01";
import { buildCp01 } from "../bench/cp01";
import { buildKs01 } from "../bench/ks01";
import { buildPack } from "./buildpack";
import { lastTrunkingDepth, panelPlates, trunkingSaid, trunkingSize } from "./ga";
import { inventory } from "./inventory";
import { newProject, type Project } from "./model";
import { addGaItem, ensurePanel, setTrunkingDepth } from "./ops";
import { billOfMaterials, cutList, cutPieces } from "./schedules";

/**
 * v0.9 E934 (ruled 1 Jan 2027, 22:20): "I don't think we're specifying the depth of trunking anywhere. So we've got the
 * width, like 40mm wide trunking, but … trunking can have variable depths."
 */
const all: [string, Project][] = ([["KS-01", buildKs01], ["CP-01", buildCp01], ["BMS-01", buildBms01]] as const).map(([n, b]) => [n, b(null).project]);
const runs = (p: Project) => p.pages.flatMap((x) => (x.surface ? (x.gaItems ?? []) : [])).filter((it) => it.kind === "trunking");

describe("v0.9 E934: trunking's depth wherever a run's listed", () => {
  test("its width by its depth, or that none's set; a run shorter than it's wide by its own way", () => {
    expect(trunkingSaid({ w: 400, h: 40, depth: 60 })).toBe("Trunking 40 wide × 60 deep");
    expect(trunkingSaid({ w: 40, h: 400, upright: true })).toBe("Trunking 40 wide, depth not set");
    expect(trunkingSaid({ w: 30, h: 100, depth: 80 })).toBe("Trunking 100 wide × 80 deep");
  });
  test("one name on the bill, the cut list, the inventory and the pack's steps", () => {
    for (const [name, p] of all) {
      const names = [...new Set(runs(p).map(trunkingSaid))].sort();
      expect(names.length).toBeGreaterThan(0);
      const trunk = (xs: string[]) => [...new Set(xs.filter((x) => x.startsWith("Trunking")))].sort();
      expect([name, trunk(billOfMaterials(p).map((r) => r.item))]).toEqual([name, names]);
      expect([name, trunk(cutList(p).rows.map((r) => r.section))]).toEqual([name, names]);
      expect([name, trunk(inventory(p).cut.map((s) => s.section))]).toEqual([name, names]);
      const pack = buildPack(p);
      const of = new Map(runs(p).map((it) => [it.id, trunkingSaid(it)]));
      expect(pack.flatMap((q) => q.lines ?? []).some((l) => l.kind === "trunking")).toBe(true);
      for (const q of pack) for (const r of q.lines ?? []) if (r.kind === "trunking") expect([name, r.what.replace(", upright", "")]).toEqual([name, of.get(r.id)!]);
      // Metres by its length, whichever way it lies.
      expect([name, Math.round(billOfMaterials(p).filter((r) => r.item.startsWith("Trunking")).reduce((a, r) => a + r.quantity, 0) * 1000)]).toEqual([name, runs(p).reduce((a, it) => a + trunkingSize(it).length, 0)]);
    }
    // KS-01 has both: the runs under PAN1 60 deep, the rest with none set.
    expect(new Set(cutPieces(all[0]![1]).map((c) => c.section).filter((s) => s.startsWith("Trunking 40")))).toEqual(new Set(["Trunking 40 wide × 60 deep", "Trunking 40 wide, depth not set"]));
  });
  test("two depths of one width are two lines to cut", () => {
    const p = newProject("t");
    ensurePanel(p);
    const plate = panelPlates(p)[0]!.id;
    for (const depth of [60, 80]) addGaItem(p, plate, { kind: "trunking", x: 50, y: depth * 5, w: 400, h: 40, depth });
    expect(inventory(p).cut.map((s) => [s.section, s.rows.map((r) => [r.n, r.long])])).toEqual([["Trunking 40 wide × 60 deep", [[1, 400]]], ["Trunking 40 wide × 80 deep", [[1, 400]]]]);
  });
  test("the depth a new run starts at, where none's been set since the project was opened: the panel's last run's that has one", () => {
    const p = newProject("t");
    ensurePanel(p);
    const plate = panelPlates(p)[0]!.id;
    expect(lastTrunkingDepth(p)).toBeUndefined();
    const a = addGaItem(p, plate, { kind: "trunking", x: 50, y: 50, w: 400, h: 40 });
    const b = addGaItem(p, plate, { kind: "trunking", x: 50, y: 250, w: 400, h: 40 });
    setTrunkingDepth(p, plate, a.id, 60);
    expect(lastTrunkingDepth(p)).toBe(60);
    setTrunkingDepth(p, plate, b.id, 80);
    expect(lastTrunkingDepth(p)).toBe(80);
    setTrunkingDepth(p, plate, b.id, null);
    expect(lastTrunkingDepth(p)).toBe(60);
  });
});
