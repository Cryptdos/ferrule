import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { newProject } from "./model";
import { addController, addModule, saveModuleDevice } from "./controllers";
import { addPlant, addProjectDevice, terminalsLine } from "./ops";

const web = (f: string) => readFileSync(new URL(`../web/components/${f}`, import.meta.url), "utf8");

describe("v0.9 E395: a module's terminals foot says what a plant's does", () => {
  test("a module whose terminals differ from its device's: not as its device's, amber, open by itself", () => {
    const p = newProject("t");
    const c = addController(p, "Test");
    const m = addModule(p, c.id, { type: "di", channels: 4 });
    // Kept as a device: its model holds its terminals, so it stands as its device's.
    saveModuleDevice(p, m.id);
    const n = m.terminals.length;
    expect(terminalsLine(p, m)).toEqual({ said: `${n} · the same as its device's`, warn: false, auto: false });
    // One more terminal than its device's: not as its device's, amber, open by itself.
    m.terminals.push("99");
    const line = terminalsLine(p, m);
    expect(line.said).toBe(`${n + 1} · not as its device's`);
    expect(line.warn).toBe(true);
    expect(line.auto).toBe(true);
    // A module with no device says how many alone, as a plant with none does.
    const m2 = addModule(p, c.id, { type: "do", channels: 4 });
    expect(terminalsLine(p, m2).said).toBe(`${m2.terminals.length}`);
  });
  test("the same as a plant's: as its device's, and a point with none", () => {
    const p = newProject("t");
    const a = addPlant(p, "FCU-01", "Fan coil", ["1", "2"]);
    const dev = addProjectDevice(p, { name: "Fan coil", maker: "", part: "", kind: "", w: 20, h: 20, d: 0, terminals: [{ n: "1" }, { n: "2" }] });
    a.device = dev.id;
    expect(terminalsLine(p, a)).toEqual({ said: "2 · the same as its device's", warn: false, auto: false });
    a.points = [{ name: "Run", form: "contact", pins: [] } as never];
    expect(terminalsLine(p, a)).toEqual({ said: "2 · the same as its device's · a point has none", warn: true, auto: true });
  });
  test("one foot for both: the working-out is the foot's, each page hands it its item alone", () => {
    const foot = web("TermFoot.svelte");
    expect(foot).toContain("const line = $derived(terminalsLine(editor.project, item));");
    expect(foot).toContain("f.design?.plant === item.id");
    expect(web("PlantPage.svelte")).toContain("<TermFoot bind:this={foot} bind:open={termsOpen} {editor} item={plant} />");
    expect(web("ControllerView.svelte")).toContain("<TermFoot bind:this={foot} bind:open={termsOpen} {editor} item={shown} />");
  });
});
