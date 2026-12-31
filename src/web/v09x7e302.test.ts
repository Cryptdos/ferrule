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
  test("typed in its cell or its line (v0.9 E705), it's made and the plant's in it, as one undo", () => {
    const p = newProject("t");
    const it = addPlant(p, "SEF-1", "Supply fan");
    setPlantDesign(p, it.id, { system: "Ventilation" });
    expect(p.plant[0]!.system).toBe("Ventilation");
    expect(p.systems).toEqual(["Ventilation"]);
    // One it has isn't made again.
    addSystem(p, "Heating");
    setPlantDesign(p, it.id, { system: "Heating" });
    expect(p.systems).toEqual(["Ventilation", "Heating"]);
  });
  test("Duplicate: Put copies in, to start the original's; a new one made with the copies", () => {
    const s = src("DuplicateDialog.svelte");
    // v0.9 E314's window: the new system's name is kept as newSystem (made counts the copies).
    expect(s).toContain('<div class="k">Put copies in</div>');
    expect(s).toContain("for (const s of madeHere) if (!(p.systems ?? []).includes(s)) addSystem(p, s);");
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
