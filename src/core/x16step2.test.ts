/** v0.8.x16 step 2: a module is never edited as plant (E349). */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { addController, addModule } from "./controllers";
import { addDesignPoint, deleteDesignPoint, designTemplateOf, duplicatePlant, setPlantDesign, updateChannel, updateDesignPoint } from "./design";
import { newProject } from "./model";
import { addPlant } from "./ops";

const MSG = "A module's points are its channels: change them in the controller";

function project() {
  const p = newProject("E349");
  const m = addModule(p, addController(p, "C").id, { type: "di", channels: 4, pattern: { ids: "DI", group: "DI#" } });
  const fan = addPlant(p, "F1", "Supply fan", ["C", "NO"], { pins: { C: { group: "RUN" }, NO: { group: "RUN" } } });
  return { p, m, fan };
}

describe("E349: Equipment's ops refuse a module, with one message", () => {
  test("its device, prefix, system, connects by, mark and power: setPlantDesign", () => {
    const { p, m, fan } = project();
    expect(() => setPlantDesign(p, m.id, { system: "AHU" })).toThrow(MSG);
    expect(() => setPlantDesign(p, m.id, { mark: "fan" } as never)).toThrow(MSG);
    setPlantDesign(p, fan.id, { system: "AHU" });
    expect(fan.system).toBe("AHU");
  });

  test("a point's form, signal, goes to (updateDesignPoint); deleting one (deleteDesignPoint); adding one, as always", () => {
    const { p, m } = project();
    const ch = m.points![0]!.name;
    expect(() => updateDesignPoint(p, m.id, ch, { form: "none" } as never)).toThrow(MSG);
    expect(() => deleteDesignPoint(p, m.id, ch)).toThrow(MSG);
    expect(() => addDesignPoint(p, m.id)).toThrow(MSG);
    expect(m.points!.length).toBe(4);
  });

  test("what Controller edits a channel with is its own: updateChannel takes a module, and refuses plant", () => {
    const { p, m, fan } = project();
    const ch = m.points![0]!.name;
    // Its signal is read from the point on it (v0.9 E788): its label's its own.
    expect(() => updateChannel(p, m.id, ch, { signal: "Volt-free" } as never)).toThrow("read from the point on it");
    expect(() => updateChannel(p, fan.id, "RUN", {} as never)).toThrow("isn't a module");
  });

  test("Duplicate ×n and Save as template", () => {
    const { p, m, fan } = project();
    expect(() => duplicatePlant(p, [m.id])).toThrow(MSG);
    expect(() => duplicatePlant(p, [fan.id, m.id])).toThrow(MSG);
    expect(() => designTemplateOf(p, [m.id], "T")).toThrow(MSG);
    expect(duplicatePlant(p, [fan.id]).plant).toHaveLength(1);
  });
});

describe("E349: each of Design's views keeps its own pick", () => {
  const web = (f: string) => readFileSync(join(import.meta.dir, "..", "web", f), "utf8");
  test("the editor keeps a pick a view, and designPick is the showing view's", () => {
    const e = web("editor.svelte.ts");
    expect(e).toContain('designPicks: Record<DesignPickView, DesignPick> = $state({ plant: { plant: [] }, parts: { plant: [] }, controller: { plant: [] }, network: { plant: [] } });');
    // Parts a view of its own since v0.8 E348: Equipment's pick is its plant's.
    expect(e).toContain('return this.designView === "equipment" ? "plant" : this.designView;');
    expect(e).toMatch(/get designPick\(\): DesignPick \{\s*return this\.designPicks\[this\.designPickView\];/);
    expect(e).toMatch(/set designPick\(v: DesignPick\) \{\s*this\.designPicks\[this\.designPickView\] = v;/);
  });
  test("Equipment's page opens plant only; Check's Show on a module's finding lands on Controller", () => {
    // One way to a plant in Design since v0.9 E676's: a module's Controller, network equipment's Network.
    expect(web("components/ChecksDialog.svelte")).toContain("editor.goToPlant(d.plant, d.point);");
    expect(web("editor.svelte.ts")).toContain('this.designView = item?.module ? "controller" : "equipment";');
  });
});
