/** v0.8.x11 step 4b: a device can't be put down on trunking, or trunking on a device (E287). */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { buildCp01 } from "../bench/cp01";
import { buildKs01 } from "../bench/ks01";
import { alignGaItems } from "./align";
import { checkProject, groupOf } from "./checks";
import { onTrunking } from "./ga";
import { addGaItem, moveGaItems, nudgeGaItems, OpError, rotateGaItems, updateGaItem } from "./ops";

const setup = () => {
  const { project, ga } = buildKs01(null);
  const plate = project.pages.find((p) => p.gaItems?.some((i) => i.id === ga.trunk1.id))!;
  const dev = plate.gaItems!.find((i) => i.kind === "device" && i.x >= 170 && Math.abs(i.y + i.h / 2 - 267.5) < 1)!; // a breaker on the rail
  return { project, plate, trunk1: ga.trunk1, trunk2: ga.trunk2, dev };
};
const refused = (fn: () => unknown) => {
  try {
    fn();
  } catch (e) {
    return e instanceof OpError ? e.message : String(e);
  }
  return null;
};

describe("E287: the test, boxes on one plate", () => {
  test("a device or earth bar over trunking is on it; trunking over trunking and a device on its rail aren't", () => {
    const { plate, trunk1 } = setup();
    const found = onTrunking(plate);
    expect(found.length).toBe(1); // KS-01's K7-46, set there as a file would have it
    expect(found[0]!.run.id).toBe(trunk1.id);
    expect(found.every((c) => c.item.kind === "device" || c.item.kind === "earthbar")).toBe(true);
  });
});

describe("E287: refused by every way in, and put back", () => {
  // A refused edit is thrown out whole: the editor runs every edit on a copy and keeps it only if it isn't refused.
  test("dragged onto trunking: refused, with a plain message naming it", () => {
    const { project, plate, dev } = setup();
    expect(refused(() => moveGaItems(project, plate.id, [dev.id], [0, 180 - (dev.y + dev.h / 2)]))).toMatch(/^Q\S+ can't sit on trunking$/);
  });
  test("placed on it, nudged onto it, aligned onto it", { timeout: 30000 }, () => {
    const placed = setup();
    expect(refused(() => addGaItem(placed.project, placed.plate.id, { kind: "device", x: 50, y: 165, w: 20, h: 20, tag: "X9" }))).toBe("X9 can't sit on trunking");
    const nudged = setup();
    const a = addGaItem(nudged.project, nudged.plate.id, { kind: "device", x: 50, y: 205, w: 20, h: 20, tag: "X8" });
    expect(refused(() => nudgeGaItems(nudged.project, nudged.plate.id, [a.id], [0, -10]))).toBe("X8 can't sit on trunking");
    const aligned = setup();
    const b = addGaItem(aligned.project, aligned.plate.id, { kind: "device", x: 50, y: 205, w: 20, h: 20, tag: "X7" });
    expect(refused(() => alignGaItems(aligned.project, aligned.plate.id, [b.id, aligned.trunk1.id], "top"))).toBe("X7 can't sit on trunking");
  });
  test("trunking dragged longer or wider onto a device, turned onto one, or a new run over one: refused", () => {
    const { project, plate, trunk2, dev } = setup();
    expect(refused(() => updateGaItem(project, plate.id, trunk2.id, { h: 400 }))).toMatch(/can't sit on trunking/);
    const run = addGaItem(project, plate.id, { kind: "trunking", x: 330, y: 380, w: 15, h: 40 });
    expect(refused(() => rotateGaItems(project, plate.id, [run.id]))).toBeNull();
    expect(refused(() => addGaItem(project, plate.id, { kind: "trunking", x: dev.x - 5, y: dev.y, w: 30, h: 40 }))).toMatch(/can't sit on trunking/);
  });
  test("an earth bar is refused as one; trunking over trunking is allowed", () => {
    const { project, plate, trunk1 } = setup();
    const bar = plate.gaItems!.find((i) => i.kind === "earthbar")!;
    expect(refused(() => moveGaItems(project, plate.id, [bar.id], [0, trunk1.y + 5 - bar.y]))).toBe("An earth bar can't sit on trunking");
    // Clear of the upright rail's relays (v0.8.x16, E378).
    expect(refused(() => addGaItem(project, plate.id, { kind: "trunking", x: 270, y: 100, w: 40, h: 80 }))).toBeNull();
  });
  test("one already on trunking (from a file) isn't moved, and isn't refused for staying there", () => {
    const { project, plate } = setup();
    const k = onTrunking(plate)[0]!.item;
    expect(refused(() => moveGaItems(project, plate.id, [k.id], [5, 0]))).toBeNull();
  });
});

describe("E287: Check says it once, and the fixtures have none", () => {
  test("KS-01: one warning, in Layout", () => {
    const { project } = buildKs01(null);
    const f = checkProject(project).filter((x) => x.message.endsWith("sits on trunking"));
    expect(f.map((x) => x.message)).toEqual(["Backplate: C1 R1: K7-46 sits on trunking"]);
    expect(f[0]!.level).toBe("warning");
    expect(groupOf(f[0]!)).toBe("Layout");
  });
  test("CP-01's controller sits on its rail, not on the trunking under it", () => {
    const { project } = buildCp01(null);
    for (const pg of project.pages) if (pg.ga) expect(onTrunking(pg)).toEqual([]);
  });
  test("while carried, what would land on trunking is outlined in amber", () => {
    const canvas = readFileSync(new URL("../web/components/Canvas.svelte", import.meta.url), "utf8");
    expect(canvas).toContain('<rect class="ontrunk"');
    expect(canvas).toMatch(/\.ontrunk \{[^}]*stroke: var\(--warn\)/);
  });
});
