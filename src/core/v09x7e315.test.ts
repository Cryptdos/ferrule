/** v0.9 E315: systems kept in order as you work: move, drag, reorder. */
import { describe, expect, test } from "bun:test";

import { addSystem, movePlantToSystem, placePlant, placeSystem, setPlantDesign } from "./design";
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

describe("E315: Move to, drag, reorder", () => {
  test("Move to: several picked go into a system, or No system; only their system changes", () => {
    const { p, a, b } = project();
    movePlantToSystem(p, [a.id, b.id], "Cooling");
    expect(p.plant.filter((x) => x.system === "Cooling")).toHaveLength(2);
    movePlantToSystem(p, [a.id], "");
    expect(p.plant.find((x) => x.id === a.id)!.system).toBeUndefined();
    expect(() => movePlantToSystem(p, [a.id], "Nowhere")).toThrow();
  });
  test("a plant dragged up or down sets its place, which Your order shows", () => {
    const { p, a, b } = project();
    placePlant(p, b.id, a.id);
    expect(p.plant.map(plantLabel).slice(0, 2)).toEqual(["EF-1", "SEF-1"]);
    placePlant(p, b.id, null);
    expect(p.plant.filter((x) => x.system === "Ventilation").map(plantLabel)).toEqual(["SEF-1", "EF-1"]);
  });
  test("a system's header dragged reorders the systems, in place of Move up and Move down", () => {
    const { p } = project();
    placeSystem(p, "Cooling", "Ventilation");
    expect(p.systems).toEqual(["Cooling", "Ventilation", "Heating"]);
    placeSystem(p, "Cooling", null);
    expect(p.systems).toEqual(["Ventilation", "Heating", "Cooling"]);
  });
});
