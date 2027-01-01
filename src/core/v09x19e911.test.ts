import { describe, expect, test } from "bun:test";
import { buildBms01 } from "../bench/bms01";
import { buildCp01 } from "../bench/cp01";
import { buildCp02 } from "../bench/cp02";
import { buildDb01 } from "../bench/db01";
import { buildKs01 } from "../bench/ks01";
import { inventory, inventoryPages } from "./inventory";
import { newProject, type Project } from "./model";
import { addGaItem, ensurePanel } from "./ops";
import { panelPlates } from "./ga";
import { billOfMaterials } from "./schedules";

/** v0.9 E911 (ruled 1 Jan 2027, 07:58): the inventory's terminal strips a list of their own, and its lamps by their colour. */
const all: [string, Project][] = [["CP-01", buildCp01(null).project], ["CP-02", buildCp02(null).project], ["DB-01", buildDb01(null).project], ["BMS-01", buildBms01(null).project], ["KS-01", buildKs01(null).project]];
const PIECE = /^(Push-in|Screw), |^End plate|^Partition plate|^End bracket|^Group marker|^Jumper|cover, for|^Fuse.*fused terminal|^Terminal marker/;

describe("v0.9 E911: terminal strips a list of their own on the inventory", () => {
  test("everything a strip's built of is on it and nowhere else, as many as the bill has", () => {
    for (const [name, p] of all) {
      const inv = inventory(p);
      expect([name, inv.parts.filter((r) => PIECE.test(r.what)), inv.strips.filter((r) => !PIECE.test(r.what))]).toEqual([name, [], []]);
      const bill = new Map<string, number>();
      for (const r of billOfMaterials(p)) if (PIECE.test(r.item)) bill.set(r.item, (bill.get(r.item) ?? 0) + r.quantity);
      expect([name, new Map(inv.strips.map((r) => [r.what, Number(r.n)] as const))]).toEqual([name, bill]);
    }
  });
  test("in the order they're picked up: blocks, end plates, partitions, brackets, jumpers, covers, fuses, markers", () => {
    const kinds = ["block", "End plate", "Partition plate", "End bracket", "Group marker", "Jumper", "cover", "Fuse", "Terminal marker"];
    const kind = (w: string) => (/^(Push-in|Screw),/.test(w) ? 0 : kinds.findIndex((k, i) => i > 0 && (k === "cover" ? /cover/i.test(w) && !/^End plate/.test(w) : w.startsWith(k))));
    for (const [name, p] of all) {
      const at = inventory(p).strips.map((r) => kind(r.what));
      expect([name, at]).toEqual([name, [...at].sort((a, b) => a - b)]);
      expect(at).not.toContain(-1);
    }
  });
  test("under its own heading after Parts to fit, its tags the strips', or a fuse's terminals; none where a panel has no strip", () => {
    for (const [name, p] of all) {
      const titles = inventoryPages(inventory(p)).flat().flatMap((l) => (l.t === "title" ? [l.text.replace(" (continued)", "")] : []));
      expect([name, [...new Set(titles)]]).toEqual([name, ["Cut to length", "Fixings", "Parts to fit", "Terminal strips"]]);
    }
    const cp02 = inventory(all[1]![1]).strips;
    expect(cp02.find((r) => /^End bracket/.test(r.what))!.tags).toMatch(/^X\d/);
    const p = newProject("t");
    ensurePanel(p);
    addGaItem(p, panelPlates(p)[0]!.id, { kind: "rail", x: 50, y: 50, w: 400, h: 35 });
    expect(inventory(p).strips).toEqual([]);
    expect(inventoryPages(inventory(p)).flat().some((l) => l.t === "title" && /strips/.test(l.text))).toBe(false);
  });
  test("it takes no more pages than it did: CP-01 2, CP-02 2, DB-01 1, BMS-01 2, KS-01 6 (7 before)", () => {
    expect(all.map(([, p]) => inventoryPages(inventory(p)).length)).toEqual([2, 2, 1, 2, 6]);
  });
});

describe("v0.9 E911: a lamp's line says its colour, on the inventory and the bill", () => {
  test("CP-02's 50: 39 red, 9 green, one yellow and one white, each a line with its tags", () => {
    const p = all[1]![1];
    const lamps = [["Indicator lamp 22 mm, 24 V AC, green", 9], ["Indicator lamp 22 mm, 24 V AC, red", 39], ["Indicator lamp 22 mm, 24 V AC, white", 1], ["Indicator lamp 22 mm, 230 V AC, yellow", 1]];
    expect(inventory(p).parts.filter((r) => /lamp/.test(r.what)).map((r) => [r.what, Number(r.n)])).toEqual(lamps);
    expect(billOfMaterials(p).filter((r) => /lamp/.test(r.item)).map((r) => [r.item, r.quantity])).toEqual(lamps);
  });
});
