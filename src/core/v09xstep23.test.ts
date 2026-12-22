import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { buildKs01 } from "../bench/ks01";
import { doorDevicePart, doorLegendBox, selectorPlate } from "./ga";

describe("v0.9 E37: a layout prints as it's drawn", () => {
  const { project: p } = buildKs01(null);
  const door = p.pages.find((pg) => (pg.gaItems ?? []).some((it) => doorDevicePart(p, it)?.kind === "lamp"))!;
  const lamps = door.gaItems!.filter((it) => doorDevicePart(p, it)?.kind === "lamp");

  test("a legend's words are its engraving at any scale: the same box on the canvas and in a view at another scale (PRE FILTER)", () => {
    for (const it of lamps) expect(doorLegendBox(p, it, 5, door)).toEqual(doorLegendBox(p, it, 2, door));
  });

  test("a selector's words the same on its plate at any scale (SOURCE)", () => {
    const pg = p.pages.find((x) => (x.gaItems ?? []).some((it) => doorDevicePart(p, it)?.kind === "selector"))!;
    const it = pg.gaItems!.find((i) => doorDevicePart(p, i)?.kind === "selector")!;
    const at = (scale: number) => selectorPlate(p, { ...pg, ga: { ...pg.ga!, scale } }, it);
    expect(at(5)!.textMm).toBe(at(2)!.textMm);
    expect(at(5)!.w).toBe(at(2)!.w);
  });

  test("a lens's in its colour (v0.9 E270, where its hatch scaled with it): drawn the same on the canvas and in any view", () => {
    const s = readFileSync(join(import.meta.dir, "../web/components/GaLayer.svelte"), "utf8");
    expect(s).not.toContain("ga-lens-hatch");
    expect(s).toContain('<circle class="lens" class:off={!!lit} {cx} {cy} r={r * 0.72} style:fill={lc} />');
  });
});
