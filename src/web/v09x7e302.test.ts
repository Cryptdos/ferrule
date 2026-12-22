/** v0.9 E302: a system made where you pick one. */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { addSystem, duplicatePlant, setPlantDesign } from "../core/design";
import { newProject } from "../core/model";
import { addPlant } from "../core/ops";

const src = (f: string) => readFileSync(new URL(`./components/${f}`, import.meta.url), "utf8");

describe("E302: New system… where a system's picked", () => {
  test("SystemPick: the systems, No system, and New system… with a name box; a name it has picks it", () => {
    const s = src("SystemPick.svelte");
    expect(s).toContain(">New system…</button>");
    expect(s).toContain("if (systems.includes(n)) onpick(n, e);");
    expect(s).toContain("else onnew(n, e);");
  });
  test("the System step makes it and puts the plant in it, as one undo, and moves on", () => {
    const s = src("PlantSetUp.svelte");
    expect(s).toContain("editor.apply((p) => (addSystem(p, name), setPlantDesign(p, plant.id, { system: name })))");
    const p = newProject("t");
    const it = addPlant(p, "SEF-1", "Supply fan");
    addSystem(p, "Ventilation");
    setPlantDesign(p, it.id, { system: "Ventilation" });
    expect(p.plant[0]!.system).toBe("Ventilation");
  });
  test("Duplicate: Put copies in, to start the original's; a new one made with the copies", () => {
    const s = src("DuplicateDialog.svelte");
    // v0.9 E314's window: the new system's name is kept as newSystem (made counts the copies).
    expect(s).toContain('<div class="k">Put copies in</div>');
    expect(s).toContain("if (newSystem && !(p.systems ?? []).includes(newSystem)) addSystem(p, newSystem);");
    expect(s).toContain("if (into !== undefined) for (const id of ids) setPlantDesign(p, id, { system: into });");
    const p = newProject("t");
    addSystem(p, "Level 1");
    const it = addPlant(p, "FCU-01", "Fan coil 1");
    setPlantDesign(p, it.id, { system: "Level 1" });
    const r = duplicatePlant(p, [it.id], 2);
    expect(r.plant.map((x) => x.system)).toEqual(["Level 1", "Level 1"]);
    addSystem(p, "Level 2");
    for (const c of r.plant) setPlantDesign(p, c.id, { system: "Level 2" });
    expect(p.plant.filter((x) => x.system === "Level 2")).toHaveLength(2);
  });
});
