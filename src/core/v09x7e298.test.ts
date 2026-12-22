/** v0.9 E298: no channels yet is one line, and Suggest asks how first. */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { newProject, type Project } from "./model";
import { addController, addModule, updateController } from "./controllers";
import { acceptSuggestion, addDesignPoint, addSystem, allocate, setPlantDesign, suggestAllocation, suggestAnswersOf } from "./design";
import { addPlant, plantLabel } from "./ops";
import { designChecks } from "./checks";
import { parseProject } from "./validate";

/** Two systems, *Ventilation* and *Fire*, each with plant of volt-free points, and a controller of two 4-channel DI modules. */
function site() {
  const p = newProject("t");
  addSystem(p, "Ventilation");
  addSystem(p, "Fire alarm");
  const add = (system: string, tag: string, n: number) => {
    const it = addPlant(p, tag, tag);
    setPlantDesign(p, it.id, { system });
    for (let i = 0; i < n; i++) addDesignPoint(p, it.id, { name: `P${i + 1}`, form: "contact" });
    return it;
  };
  add("Ventilation", "FCU-02", 1);
  add("Ventilation", "FCU-01", 2);
  add("Fire alarm", "FA-01", 2);
  const c = addController(p, "Outstation");
  const a = addModule(p, c.id, { type: "di", channels: 4 });
  const b = addModule(p, c.id, { type: "di", channels: 4 });
  return { p, c, a, b };
}
const said = (p: Project, lines: ReturnType<typeof suggestAllocation>) =>
  lines.map((l) => `${plantLabel(p.plant.find((x) => x.id === l.plant)!)} ${l.point} → ${l.channel ? `${plantLabel(p.plant.find((x) => x.id === l.channel!.module)!)}:${l.channel.point}` : "none"}`);

describe("E298: one line in Check while no point is on a channel yet", () => {
  test("one line with Suggest…; once any point is on one, one by one", () => {
    const { p, a } = site();
    expect(designChecks(p).filter((f) => /channel/.test(f.message)).map((f) => [f.message, !!f.suggest])).toEqual([["5 points have no channel yet", true]]);
    const fcu = p.plant.find((x) => x.tag === "FCU-01")!;
    allocate(p, fcu.id, "P1", { module: a.id, point: a.points![0]!.name });
    const now = designChecks(p).filter((f) => /goes to a channel and has none/.test(f.message));
    expect(now).toHaveLength(4);
    expect(designChecks(p).some((f) => f.suggest)).toBe(false);
  });
});

describe("E298: Suggest asks how first", () => {
  test("to start: systems in tag order, plant by tag, each system together", () => {
    const { p } = site();
    expect(suggestAnswersOf(p)).toEqual({ systems: ["Fire alarm", "Ventilation"], within: "tag", fill: "together" });
  });
  test("each system together on one module where it fits; the order within by tag, numbers as numbers", () => {
    const { p } = site();
    expect(said(p, suggestAllocation(p))).toEqual(["FA-01 P1 → A?:DI1", "FA-01 P2 → A?:DI2", "FCU-01 P1 → A?:DI1", "FCU-01 P2 → A?:DI2", "FCU-02 P1 → A?:DI3"]);
    const lines = suggestAllocation(p);
    // Fire on the first module, Ventilation (three points, two left there) together on the second.
    expect(new Set(lines.slice(0, 2).map((l) => l.channel!.module)).size).toBe(1);
    expect(new Set(lines.slice(2).map((l) => l.channel!.module)).size).toBe(1);
    expect(lines[0]!.channel!.module).not.toBe(lines[2]!.channel!.module);
  });
  test("the modules filled in order; the systems dragged into another order", () => {
    const { p, a } = site();
    const order = suggestAllocation(p, { systems: ["Ventilation", "Fire alarm"], within: "tag", fill: "order" });
    expect(order.map((l) => l.channel!.module === a.id)).toEqual([true, true, true, true, false]);
    expect(said(p, order).slice(0, 3)).toEqual(["FCU-01 P1 → A?:DI1", "FCU-01 P2 → A?:DI2", "FCU-02 P1 → A?:DI3"]);
  });
  test("each module leaves its spare (E317)", () => {
    const { p, c } = site();
    updateController(p, c.id, { spareWanted: 50 });
    // Two of each 4-channel module left: four placed, one with no room.
    const lines = suggestAllocation(p, { systems: ["Fire alarm", "Ventilation"], within: "tag", fill: "order" });
    expect(lines.filter((l) => l.channel)).toHaveLength(4);
    expect(lines.filter((l) => !l.channel)).toHaveLength(1);
  });
  test("Apply places them as one, and keeps the answers for the next, in the file too", () => {
    const { p } = site();
    const answers = { systems: ["Ventilation", "Fire alarm"], within: "description" as const, fill: "order" as const };
    expect(acceptSuggestion(p, suggestAllocation(p, answers), answers)).toBe(5);
    expect(p.suggest).toEqual(answers);
    expect(suggestAnswersOf(parseProject(JSON.parse(JSON.stringify(p))))).toEqual(answers);
    // Only points with no channel: nothing left to place.
    expect(suggestAllocation(p)).toEqual([]);
  });
  test("the window: its four parts, Apply blue; Check's Suggest… opens it", () => {
    const w = readFileSync(new URL("../web/components/SuggestDialog.svelte", import.meta.url), "utf8");
    for (const h of ["1</span> System order", "2</span> Order within each system", "3</span> How the modules fill", "4</span> Preview"]) expect(w).toContain(h);
    expect(w).toContain('<button class="primary" disabled={!kept} onclick={apply}>Apply</button>');
    expect(readFileSync(new URL("../web/components/ChecksDialog.svelte", import.meta.url), "utf8")).toContain("}}>Suggest…</button");
  });
});
