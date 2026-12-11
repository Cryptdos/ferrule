/** v0.8.x11 step 4a: a DIN rail keeps its own way and is drawn with its slots along it (E286). */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { buildKs01 } from "../bench/ks01";
import { DIN_RAIL_MM, RAIL_SLOT, railFill, railSlots, runsUp } from "./ga";
import { FORMAT_VERSION } from "./model";
import { addGaItem, rotateGaItems, updateGaItem } from "./ops";
import { parseProject } from "./validate";

describe("E286: a rail's way is its own", () => {
  const { project, sheets } = buildKs01(null);
  const plate = project.pages.find((p) => p.ga && p.gaItems?.some((i) => i.kind === "rail" && i.w === 28))!;
  const id = plate.gaItems!.find((i) => i.kind === "rail" && i.w === 28)!.id;
  const short = () => plate.gaItems!.find((i) => i.id === id)!;
  test("KS-01's 28 mm rail, drawn level, is level: shorter than its 35 mm, it isn't taken as upright", () => {
    expect(short().h).toBe(DIN_RAIL_MM);
    expect(runsUp(short())).toBe(false);
    expect(railSlots(short()).slots).toEqual([{ along: 14, length: 18 }]);
    // Too short for one whole slot: none, drawn solid (v0.8 E313 turns round E286's shortened slot).
    expect(railSlots({ w: 15, h: 35 }).slots).toEqual([]);
  });
  test("its length is typed along its way; R turns its way and keeps its width and length", () => {
    updateGaItem(project, plate.id, short().id, { w: 30 });
    expect([short().w, short().h]).toEqual([30, 35]);
    rotateGaItems(project, plate.id, [short().id]);
    expect(short().upright).toBe(true);
    expect([short().w, short().h]).toEqual([35, 30]);
    rotateGaItems(project, plate.id, [short().id]);
    expect(runsUp(short())).toBe(false);
  });
  test("added with no way given, its shape says; given level (upright: undefined), it's level however short", () => {
    const up = addGaItem(project, plate.id, { kind: "rail", x: 300, y: 20, w: 35, h: 120 });
    expect(up.upright).toBe(true);
    const level = addGaItem(project, plate.id, { kind: "rail", x: 300, y: 200, w: 20, h: 35, upright: undefined });
    expect(level.upright).toBeUndefined();
    const fat = addGaItem(project, plate.id, { kind: "rail", x: 300, y: 300, w: 80, h: 50 });
    expect([fat.w, fat.h, fat.upright]).toEqual([80, 35, undefined]);
  });
  test("the file keeps it, from format 57", () => {
    const back = parseProject(JSON.parse(JSON.stringify(project)));
    const rails = back.pages.flatMap((p) => p.gaItems ?? []).filter((i) => i.kind === "rail");
    expect(rails.some((r) => r.upright === true)).toBe(true);
    expect(FORMAT_VERSION).toBeGreaterThanOrEqual(57);
  });
  test("a rail's fill reads its way, not its shape", () => {
    expect(railFill(sheets.doorPlate ?? plate).every((f) => typeof f.length === "number")).toBe(true);
  });
});

describe("E286: perforated rail", () => {
  test("slots 18 × 6.3 mm every 25 mm, centred on the length, lips 4 mm in", () => {
    expect(RAIL_SLOT).toEqual({ length: 18, width: 6.3, pitch: 25, lip: 4 });
    const s = railSlots({ w: 330, h: 35 }).slots;
    expect(s.length).toBe(13);
    expect(s[0]!.along + s.at(-1)!.along).toBeCloseTo(330, 5);
    expect(s[1]!.along - s[0]!.along).toBe(25);
    expect(railSlots({ w: 35, h: 100, upright: true }).slots.length).toBe(4);
  });
  test("drawn from them in the layer, along its own way, no dashed line", () => {
    const layer = readFileSync(new URL("../web/components/GaLayer.svelte", import.meta.url), "utf8");
    expect(layer).toContain("{@const rs = railSlots(it)}");
    expect(layer).not.toContain('class="slots"');
    expect(layer).not.toMatch(/it\.kind === "rail"[\s\S]{0,200}w >= h/);
  });
});
