/** v0.8.x9 step 7a: a door device drawn bolder (E231), its code centred and hidden while lit (E224), a legend on a label plate with no box (E226). */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { buildKs01 } from "../bench/ks01";
import { doorCode, doorDevicePart, doorLegendBox, DOOR_CODE_GAP, plateUnder } from "./ga";
import { CAP_HEIGHT, textWidth } from "./textwidth";

const SMALLEST = 1;
const layer = readFileSync(new URL("../web/components/GaLayer.svelte", import.meta.url), "utf8");

describe("E231: the code is as large as fits", () => {
  test("it grows with its lens, and its corners stay inside it", () => {
    const a = doorCode(["Gn"], 3, SMALLEST)!;
    const b = doorCode(["Gn"], 6, SMALLEST)!;
    expect(b.size).toBeCloseTo(a.size * 2, 6);
    const w = textWidth("Gn", b.size) / 2;
    const h = (CAP_HEIGHT * b.size) / 2;
    expect(Math.hypot(w, h)).toBeLessThan(6);
  });
  test("none where it won't fit at the smallest size: the device is drawn empty and a detail reads it", () => {
    expect(doorCode(["PB", "Gn"], 0.5, SMALLEST)).toBeNull();
    expect(doorCode([], 5, SMALLEST)).toBeNull();
  });
  test("at the smallest size its corners may reach the lens, as the code did before", () => {
    const k = Math.hypot(textWidth("Wh", 1) / 2, CAP_HEIGHT / 2);
    const c = doorCode(["Wh"], k * SMALLEST * 1.05, SMALLEST)!;
    expect(c.size).toBe(SMALLEST);
  });
  test("a heavy bezel, a lens in its colour, a push button's cap ring, an emergency stop's dashed head", () => {
    expect(layer).toMatch(/\.bezel \{\s*fill: #fff;\s*stroke: #000;\s*stroke-width: 0\.25;/);
    // Its hatch gone since v0.9 E270: the lens in its colour, unlit.
    expect(layer).toContain("{@const lc = LAYOUT_COLOURS.lens(code)}");
    expect(layer).toContain('<circle class="button-in"');
    expect(layer).toContain('<circle class="head"');
  });
});

describe("E224: the code centred by its capitals, and hidden while lit", () => {
  test("one line: its capitals' middle on the lens's centre", () => {
    const c = doorCode(["Rd"], 4, SMALLEST)!;
    expect(c.baselines[0]! - (c.size * CAP_HEIGHT) / 2).toBeCloseTo(0, 9);
  });
  test("two lines (PB over its colour): the block's middle on the centre", () => {
    const c = doorCode(["PB", "Gn"], 4, SMALLEST)!;
    const top = c.baselines[0]! - c.size * CAP_HEIGHT;
    expect(top + c.baselines[1]!).toBeCloseTo(0, 9);
    expect(c.baselines[1]! - c.baselines[0]!).toBeCloseTo(c.size * (CAP_HEIGHT + DOOR_CODE_GAP), 9);
  });
  test("no code is drawn on a lit lamp, nor by the font's middle line", () => {
    const lit = layer.slice(layer.indexOf("{#if on}"), layer.indexOf("{:else}", layer.indexOf("{#if on}")));
    expect(lit).not.toContain("<text");
    expect(layer).not.toMatch(/class="code[^"]*"[^>]*dominant-baseline/);
  });
});

describe("E226: a legend on a label plate is the plate's engraving", () => {
  const { project: p, sheets } = buildKs01(null);
  const door = sheets.doorFront;
  const devices = (door.gaItems ?? []).filter((it) => it.kind === "device");
  const tagOf = (it: (typeof devices)[number]) => doorDevicePart(p, it)?.el.label;
  test("L1 to L3 are on the PHASES plate; RUNNING isn't", () => {
    const phases = devices.filter((it) => ["L1", "L2", "L3"].includes(String(tagOf(it))));
    expect(phases.length).toBe(3);
    for (const it of phases) expect(plateUnder(door, it)?.text).toBe("PHASES");
    expect(plateUnder(door, devices.find((it) => tagOf(it) === "RUNNING")!)).toBeUndefined();
  });
  test("its box isn't drawn there, but Check still reads its size", () => {
    // Its own plate is drawn only where it isn't on a label plate (E226), in its colour with its holes (v0.8 E307).
    expect(layer).toContain("{@const own = tp ?? (!onPlate ? lgm : null)}");
    for (const it of devices.filter((d) => plateUnder(door, d) && doorDevicePart(p, d)?.kind === "lamp")) expect(doorLegendBox(p, it, door.ga!.scale, door)).not.toBeNull();
  });
});
