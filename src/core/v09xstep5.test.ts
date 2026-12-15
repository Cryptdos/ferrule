import { describe, expect, test } from "bun:test";
import { buildKs01 } from "../bench/ks01";
import { platesToMake } from "./platemake";
import { cutoutLabel, engravingBoxes, layoutPlates, DIM_TEXT, type DrawnBox } from "./platesheet";
import { textWidth } from "./textwidth";
import { frameCaption, gaWords } from "./ga";
import { addGaItem } from "./ops";
import { billOfMaterials } from "./schedules";

const overlap = (a: DrawnBox, b: DrawnBox) => a[0] < b[0] + b[2] && b[0] < a[0] + a[2] && a[1] < b[1] + b[3] && b[1] < a[1] + a[3];

describe("v0.9 E31: a cut-out's size keeps off the engraving", () => {
  test("every KS-01 plate's Ø callout is clear of its words, at the scale it's drawn", () => {
    const p = buildKs01(null).project;
    const plates = platesToMake(p).filter((pl) => pl.cutouts.length && (pl.lines.length || pl.captions.length));
    expect(plates.length).toBeGreaterThan(0);
    let checked = 0;
    for (const pl of plates)
      for (const k of [1, 2, 3]) {
        const eng = engravingBoxes(pl, k);
        for (const c of pl.cutouts) {
          const ct = c.d ? `Ø${c.d}` : `${c.w} × ${c.h}`;
          const at = cutoutLabel(c, k, ct, eng);
          const tw = textWidth(ct, DIM_TEXT);
          const b: DrawnBox = [at.x, at.y - DIM_TEXT, tw, DIM_TEXT];
          expect(eng.some((e) => overlap(e, b))).toBe(false);
          checked++;
        }
      }
    expect(checked).toBeGreaterThan(0);
  });
  test("KS-01's LP24 (S23-59's selector): the Ø drawn where E308 put it lay over its words; now clear", () => {
    const p = buildKs01(null).project;
    const cell = layoutPlates(platesToMake(p)).flatMap((pg) => pg.cells).find((c) => c.plate.tag === "LP24")!;
    const k = 1 / cell.scale;
    const eng = engravingBoxes(cell.plate, k);
    const c = cell.plate.cutouts.find((x) => x.of === "S23-59")!;
    const ct = c.d ? `Ø${c.d}` : `${c.w} × ${c.h}`;
    const boxAt = (at: { x: number; y: number }): DrawnBox => [at.x, at.y - DIM_TEXT, textWidth(ct, DIM_TEXT), DIM_TEXT];
    expect(eng.some((e) => overlap(e, boxAt(cutoutLabel(c, k, ct))))).toBe(true);
    expect(eng.some((e) => overlap(e, boxAt(cutoutLabel(c, k, ct, eng))))).toBe(false);
  });
  test("with nothing engraved, placed as before (v0.8 E308)", () => {
    const c = { at: [10, 10] as [number, number], d: 22.3 };
    expect(cutoutLabel(c, 1, "Ø22.3", [])).toEqual(cutoutLabel(c, 1, "Ø22.3"));
  });
});

describe("v0.9 E36: short codes filled in on a layout", () => {
  test("KS-01's detail B: its title's short code reads the panel's name in its caption", () => {
    const ks = buildKs01(null);
    const cap = frameCaption(ks.project, ks.ga.frameB!);
    expect(cap).toContain("LAMPS, KS-01 TEST PANEL");
    expect(cap).not.toContain("{project:");
  });
  test("a layout device's tag and name, a detail's title, and the bill of materials, with the panel's name", () => {
    const p = buildKs01(null).project;
    const door = p.pages.find((pg) => pg.surface && pg.ga?.view === "door-front")!;
    expect(gaWords(p, "{project:panelName}")).toBe("KS-01 TEST PANEL");
    const it = addGaItem(p, door.id, { kind: "device", x: 300, y: 20, w: 40, h: 20, text: "HMI for {project:panelName}", tag: "{project:panelName}" });
    expect(gaWords(p, it.tag, door)).toBe("KS-01 TEST PANEL");
    const bom = billOfMaterials(p);
    expect(bom.some((r) => r.item === "HMI for KS-01 TEST PANEL")).toBe(true);
    expect(bom.some((r) => r.item.includes("{project:"))).toBe(false);
  });
});
