/** v0.9 E310: a system's delete asks what becomes of its plant. */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { addSystem, deleteSystem, deleteSystemAndPlant, setPlantDesign, systemPlant, systemTakes } from "./design";
import { newPage, newProject } from "./model";
import { addPlant, placePlantView } from "./ops";

function project() {
  const p = newProject("t");
  addSystem(p, "Ventilation");
  if (!p.pages.length) p.pages.push(newPage(1));
  const pg = p.pages[0]!;
  const a = addPlant(p, "SEF-1", "Supply fan", ["1", "2"]);
  const b = addPlant(p, "EF-1", "Extract fan", ["1", "2"]);
  for (const it of [a, b]) setPlantDesign(p, it.id, { system: "Ventilation" });
  return { p, pg, a, b };
}

describe("E310: Keep its plant, or Delete its plant too", () => {
  test("what it takes is said first", () => {
    const { p, pg, a, b } = project();
    expect(systemTakes(p, "Ventilation").said).toBe("2 plant, none of them drawn");
    placePlantView(p, pg.id, a.id, [20, 20]);
    placePlantView(p, pg.id, b.id, [60, 20]);
    expect(systemTakes(p, "Ventilation").said).toBe(`2 plant, and 2 views of them drawn on sheet ${pg.number}`);
  });
  test("Keep its plant: it moves to No system, as before", () => {
    const { p } = project();
    deleteSystem(p, "Ventilation");
    expect(p.plant).toHaveLength(2);
    expect(p.plant.every((x) => !x.system)).toBe(true);
  });
  test("Delete its plant too: its plant and their views go, then the system", () => {
    const { p, pg, a } = project();
    placePlantView(p, pg.id, a.id, [20, 20]);
    deleteSystemAndPlant(p, "Ventilation");
    expect(pg.elements.filter((e) => e.symbol === "plant-view")).toHaveLength(0);
    expect(p.plant).toHaveLength(0);
    expect(p.systems ?? []).toEqual([]);
    expect(systemPlant(p, "Ventilation")).toEqual([]);
  });
  test("both menus ask through the editor; an empty system just goes", () => {
    const ed = readFileSync(new URL("../web/editor.svelte.ts", import.meta.url), "utf8");
    expect(ed).toContain("if (systemPlant(this.project, name).length) {");
    const list = readFileSync(new URL("../web/components/PlantList.svelte", import.meta.url), "utf8");
    expect(list).toContain("editor.askDeleteSystem(g.name)");
    const dlg = readFileSync(new URL("../web/components/DeleteSystemDialog.svelte", import.meta.url), "utf8");
    expect(dlg).toContain(">Keep its plant</button>");
    expect(dlg).toContain('<button class="danger" onclick={all} title="The system goes, and its plant with it">Delete its plant too</button>');
  });
});
