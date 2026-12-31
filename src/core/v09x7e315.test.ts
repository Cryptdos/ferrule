/** v0.9 E315: plant kept in order as you work: dragged by its row (v0.9 E705); its system is its cell, the systems in order in *Systems…* (E723). */
import { describe, expect, test } from "bun:test";

import { addSystem, placePlant, setPlantDesign } from "./design";
import { newProject, plantLabel } from "./model";
import { addPlant } from "./ops";

function project() {
  const p = newProject("t");
  for (const s of ["Ventilation", "Heating", "Cooling"]) addSystem(p, s);
  const a = addPlant(p, "SEF-1", "Supply fan");
  const b = addPlant(p, "EF-1", "Extract fan");
  const c = addPlant(p, "P-1", "Pump");
  for (const it of [a, b]) setPlantDesign(p, it.id, { system: "Ventilation" });
  setPlantDesign(p, c.id, { system: "Heating" });
  return { p, a, b, c };
}

describe("E315: a plant dragged", () => {
  test("a plant dragged up or down sets its place, which the grid shows unsorted", () => {
    const { p, a, b } = project();
    placePlant(p, b.id, a.id);
    expect(p.plant.map(plantLabel).slice(0, 2)).toEqual(["EF-1", "SEF-1"]);
    placePlant(p, b.id, null);
    expect(p.plant.filter((x) => x.system === "Ventilation").map(plantLabel)).toEqual(["SEF-1", "EF-1"]);
  });
});
