/** v0.8.x12 step 7b: a lamp's or push button's legend through its plate (E296). */
import { describe, expect, test } from "bun:test";
import { buildKs01 } from "../bench/ks01";
import { doorLegendBox, doorHoleCentre } from "./ga";
import { platesToMake } from "./platemake";
import { updateGaItem } from "./ops";
import { parseProject } from "./validate";

const ks = buildKs01(null);
const doorLamp = (label: string) => {
  const el = ks.sheets.legends.elements.find((e) => e.label === label)!;
  return ks.sheets.plates.gaItems!.find((x) => x.refs?.[0] === el.id)!;
};

describe("E296: through its plate", () => {
  test("ticked, one plate round the lamp and its legend on its side; the lamp doesn't move", () => {
    const it = doorLamp("LEFT");
    const before = doorHoleCentre(it);
    const box = doorLegendBox(ks.project, it, ks.sheets.plates.ga!.scale, ks.sheets.plates)!;
    expect(box.x).toBeLessThan(it.x);
    expect(box.x + box.w).toBeGreaterThan(it.x + it.w);
    expect(box.y).toBeLessThan(it.y);
    expect(doorHoleCentre(it)).toEqual(before);
  });
  test("each a legend plate to make, round its cut-out, adhesive; NOT THROUGH has none", () => {
    const made = platesToMake(ks.project);
    for (const label of ["ABOVE", "BELOW", "LEFT", "RIGHT"]) {
      const pl = made.find((x) => x.kind === "legend" && x.lines.some((l) => l.text === label))!;
      expect(pl.cutouts).toHaveLength(1);
      expect([pl.fixing, pl.holes.at.length]).toEqual(["Adhesive", 0]);
      const c = pl.cutouts[0]!;
      const word = pl.lines[0]!.at;
      if (label === "ABOVE") expect(word[1]).toBeLessThan(c.at[1]);
      if (label === "BELOW") expect(word[1]).toBeGreaterThan(c.at[1]);
      if (label === "LEFT") expect(word[0]).toBeLessThan(c.at[0]);
      if (label === "RIGHT") expect(word[0]).toBeGreaterThan(c.at[0]);
    }
    const plain = made.find((x) => x.kind === "legend" && x.lines.some((l) => l.text.startsWith("NOT")))!;
    expect(plain.cutouts).toEqual([]);
  });
  test("a lamp's or push button's only; kept in the file; unticked, as before", () => {
    const it = doorLamp("ABOVE");
    const back = parseProject(JSON.parse(JSON.stringify(ks.project)));
    expect(back.pages.find((p) => p.id === ks.sheets.plates.id)!.gaItems!.find((x) => x.id === it.id)!.through).toBe(true);
    updateGaItem(ks.project, ks.sheets.plates.id, it.id, { through: undefined });
    expect(it.through).toBeUndefined();
    const phases = ks.sheets.doorFront.gaItems!.find((x) => x.kind === "device" && x.refs?.[0] === ks.parts.modeSelector!.id)!;
    expect(() => updateGaItem(ks.project, ks.sheets.doorFront.id, phases.id, { through: true })).toThrow(/lamp's or a push button's/);
  });
});
