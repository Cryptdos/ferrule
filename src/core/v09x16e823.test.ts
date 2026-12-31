/** v0.9 E823 (30 Dec 2026, 23:00): plant saved as a template and made from one, from the plant grid. */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { addDesignPlant, addDesignPoint, designTemplateOf, insertDesignTemplate, setPlantDesign } from "./design";
import { newProject, type Project } from "./model";
import { addPlant, addProjectDevice, setDevices, updatePlant } from "./ops";

const web = (f: string) => readFileSync(new URL(`../web/components/${f}`, import.meta.url), "utf8");

/** A fan with a run and a speed, its filter's switch, and a switch box the fan's plugged into on a network of the job's own. */
function job(): { p: Project; ids: string[] } {
  const p = newProject("one");
  const fan = addPlant(p, "SF-01", "Supply fan", [], {});
  addDesignPoint(p, fan.id, { name: "Run", form: "dry-in" });
  addDesignPoint(p, fan.id, { name: "Speed", form: "analogue-in" });
  const dev = addProjectDevice(p, { name: "Inverter A", maker: "", part: "", w: 90, h: 240, d: 160, kind: "plant" });
  setDevices(p, [`plant:${fan.id}`], dev.id);
  const filter = addPlant(p, "DPS-01", "Filter dirty", [], {});
  addDesignPoint(p, filter.id, { name: "Dirty", form: "contact" });
  setPlantDesign(p, fan.id, { system: "Air handling" });
  fan.pluggedInto = "p_elsewhere";
  return { p, ids: [fan.id, filter.id] };
}

describe("v0.9 E823: plant from a template", () => {
  test("put in after the row, its tags to give, with its points and its device and nothing of the job it came from", () => {
    const from = job();
    const t = designTemplateOf(from.p, from.ids, "Supply fan and filter");
    const p = newProject("two");
    const [a, b] = [addPlant(p, "SF-01", "A fan already here", [], {}), addPlant(p, "EF-01", "Extract fan", [], {})];
    const { plant, untagged } = insertDesignTemplate(p, t, { after: a.id, untagged: true });
    expect(p.plant.map((x) => [x.tag, x.description])).toEqual([["SF-01", "A fan already here"], ["", "Supply fan"], ["", "Filter dirty"], ["EF-01", "Extract fan"]]);
    expect(plant.map((x) => x.id)).toEqual([p.plant[1]!.id, p.plant[2]!.id]);
    // None's said to have lost its tag: they're to give, every one.
    expect(untagged).toBe(0);
    expect(plant.map((x) => x.points!.map((q) => q.name))).toEqual([["Run", "Speed"], ["Dirty"]]);
    expect(p.devices!.map((d) => d.name)).toEqual(["Inverter A"]);
    expect([plant[0]!.device, plant[0]!.system, plant[0]!.pluggedInto, plant[0]!.locked]).toEqual([p.devices![0]!.id, undefined, undefined, undefined]);
    // Its tag given, it's ordinary plant.
    updatePlant(p, plant[0]!.id, { tag: "SF-02" });
    expect(p.plant[1]).toMatchObject({ tag: "SF-02", description: "Supply fan" });
    expect(b.description).toBe("Extract fan");
  });
  test("at the foot with no row given; Claude's tools keep the template's tags, those taken left empty (DE-34)", () => {
    const from = job();
    const t = designTemplateOf(from.p, from.ids, "Supply fan and filter");
    const p = newProject("two");
    addDesignPlant(p, "");
    insertDesignTemplate(p, t, { untagged: true });
    expect(p.plant.map((x) => x.description)).toEqual(["", "Supply fan", "Filter dirty"]);
    const kept = insertDesignTemplate(p, t);
    expect(kept.plant.map((x) => x.tag)).toEqual(["SF-01", "DPS-01"]);
    const again = insertDesignTemplate(p, t);
    expect([again.plant.map((x) => x.tag), again.untagged]).toEqual([["", ""], 2]);
  });
});

describe("v0.9 E823: from the grid's right-click", () => {
  test("Save as a template… on the plant picked; From a template… on any row, and on the empty one", () => {
    const g = web("PlantGrid.svelte");
    expect(g).toContain('label: `Save ${ids.length === 1 ? "it" : `the ${ids.length}`} as a template…`');
    expect(g).toContain('{ label: "From a template…", title: "Plant kept in the library, put in after this, tags to give", run: () => ontemplates?.({ after: ids[ids.length - 1]! }) },');
    expect(g).toContain('emptyItems={() => [{ label: "From a template…"');
    expect(web("DataGrid.svelte")).toMatch(/if \(menuAt\.on === "empty"\) return \[\.\.\.\(onpaste \? \[\{ label: "Paste"[^\n]*\.\.\.\(emptyItems\?\.\(\) \?\? \[\]\)\];/);
    expect(web("PlantSheet.svelte")).toContain("onmade={(ids) => gridOf?.nameThem(ids)}");
  });
  test("its window: the library's, each counted, its name typed over; one deleted is asked about, as it has no undo", () => {
    const w = web("PlantTemplates.svelte");
    expect(w).toContain('editable={(_row, c) => c === "name"}');
    expect(w).toContain("points: { text: String(e.points) }");
    expect(w).toContain("ondeleterows={(rows) => (going =");
    expect(w).toContain("There's no undo.");
    expect(w).not.toContain("confirm(");
  });
});
