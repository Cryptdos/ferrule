/** v0.9 E315: systems kept in order as you work: move, drag, reorder. */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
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
  test("the list: rows and named headers draggable, a header lit as it's hovered, no Move up or down; the page's Move to", () => {
    const list = readFileSync(new URL("../web/components/PlantList.svelte", import.meta.url), "utf8");
    // Through the parent list's rows and headings since v0.9 E383: the plant list's own drag.
    const parent = readFileSync(new URL("../web/components/DesignList.svelte", import.meta.url), "utf8");
    expect(list).toContain("startRow: (e, r) => startPlant(e, r.key)");
    // A system's heading, never Network equipment's (v0.9 E676: it's never dragged into a system).
    expect(list).toContain("if (g?.name && !g.panel && !g.equipment) startSystem(e, g.name);");
    expect(list).toContain("draggable: !!g.name && !g.panel");
    expect(parent).toContain("draggable={!!drag && !!g.draggable}");
    expect(parent).toContain("class:dropin={drag?.over === g.key}");
    expect(list).not.toContain(">Move up</button>");
    expect(list).toContain('prefs = { ...prefs, sort: "yours", desc: false };');
    const page = readFileSync(new URL("../web/components/PlantPage.svelte", import.meta.url), "utf8");
    expect(page).toContain('<span class="k">Move to</span>');
    expect(page).toContain("<SystemPick {systems} value={theirs}");
  });
});
