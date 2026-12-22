/** v0.9 E297: the plant list sorts by your choice. */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { addController, addModule } from "./controllers";
import { addDesignPoint, allocate, setPlantDesign } from "./design";
import { newProject, plantLabel } from "./model";
import { addPlant } from "./ops";
import { natural, sortPlant } from "./plantsort";

function project() {
  const p = newProject("t");
  // Made out of order, as on site: 09B before 09A, then 10, 08B, 08A, 09.
  for (const t of ["FCU-04-N-09B-TT", "FCU-04-N-09A-TT", "FCU-04-N-10-TT", "FCU-04-N-08B-TT", "FCU-04-N-08A-TT", "FCU-04-N-09-TT"]) addPlant(p, t, `Fan coil ${t.slice(9, 12)}`);
  return p;
}
const tags = (list: { tag: string; prefix?: string }[]) => list.map(plantLabel);

describe("E297: Sort by", () => {
  test("numbers sort as numbers: 08A, 08B, 09, 09A, 09B, 10; the same choice again reverses it", () => {
    const p = project();
    expect(tags(sortPlant(p, p.plant, "tag"))).toEqual(["FCU-04-N-08A-TT", "FCU-04-N-08B-TT", "FCU-04-N-09-TT", "FCU-04-N-09A-TT", "FCU-04-N-09B-TT", "FCU-04-N-10-TT"]);
    expect(tags(sortPlant(p, p.plant, "tag", true))[0]).toBe("FCU-04-N-10-TT");
    expect(natural("08A", "09")).toBeLessThan(0);
    expect(natural("9", "10")).toBeLessThan(0);
  });
  test("your order is the project's, as made (and as dragged, E315)", () => {
    const p = project();
    expect(tags(sortPlant(p, p.plant, "yours"))).toEqual(tags(p.plant));
  });
  test("by description, then tag; by type, its mark, none last", () => {
    const p = project();
    const [a, b] = p.plant;
    setPlantDesign(p, a!.id, { mark: "valve" });
    setPlantDesign(p, b!.id, { mark: "fan" });
    const byType = tags(sortPlant(p, p.plant, "type"));
    expect(byType.slice(0, 2)).toEqual([plantLabel(b!), plantLabel(a!)]);
    expect(tags(sortPlant(p, p.plant, "description"))[0]).toBe("FCU-04-N-08A-TT");
  });
  test("by channel: the unwired ones first, then by controller, module and channel", () => {
    const p = project();
    const c = addController(p, "Test");
    const m1 = addModule(p, c.id, { type: "uio", channels: 4 });
    const m2 = addModule(p, c.id, { type: "uio", channels: 4 });
    const [x, y] = p.plant;
    for (const it of [x!, y!]) addDesignPoint(p, it.id, { name: "Value", form: "analogue-out" });
    allocate(p, x!.id, "Value", { module: m2.id, point: (m2.points ?? [])[0]!.name });
    allocate(p, y!.id, "Value", { module: m1.id, point: (m1.points ?? [])[1]!.name });
    const field = p.plant.filter((it) => !it.module);
    const order = tags(sortPlant(p, field, "channel"));
    expect(order.slice(-2)).toEqual([plantLabel(y!), plantLabel(x!)]);
  });
  test("the list's head has Sort by, remembered on this machine, never in the project", () => {
    const s = readFileSync(new URL("../web/components/PlantList.svelte", import.meta.url), "utf8");
    expect(s).toContain('const PREFS = "ferrule.plantList";');
    expect(s).toContain("prefs = { ...prefs, sort: by, desc: prefs.sort === by ? !prefs.desc : false };");
    expect(s).toContain("shown: sortPlant(editor.project, g.plant.filter(passes), prefs.sort, prefs.desc)");
  });
});
