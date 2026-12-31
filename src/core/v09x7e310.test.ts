/** v0.9 E310: a system goes and its plant stays; taken off in *Systems…* since v0.9 E723, with nothing to ask. */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { addSystem, deleteSystem, setPlantDesign } from "./design";
import { newProject } from "./model";
import { addPlant } from "./ops";

describe("E310: a system taken off", () => {
  test("its plant is left with no system", () => {
    const p = newProject("t");
    addSystem(p, "Ventilation");
    for (const [tag, what] of [["SEF-1", "Supply fan"], ["EF-1", "Extract fan"]] as const) setPlantDesign(p, addPlant(p, tag, what, ["1", "2"]).id, { system: "Ventilation" });
    deleteSystem(p, "Ventilation");
    expect(p.systems ?? []).toEqual([]);
    expect(p.plant).toHaveLength(2);
    expect(p.plant.every((x) => !x.system)).toBe(true);
  });
  test("its ✕ says so (its plant deleted with it: picked by their system and deleted, as any rows)", () => {
    const w = readFileSync(new URL("../web/components/SystemsWindow.svelte", import.meta.url), "utf8");
    expect(w).toContain('title="Take it off: its {count(s)} plant are left with no system"');
  });
});
