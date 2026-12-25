/** v0.9 E330: a module's commons a step, and its views' link in its head. */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { newProject } from "./model";
import { addController, addModule, deviceCommons, setModuleCommons, sharedPins } from "./controllers";
import { addProjectDevice, setDevices, updateProjectDevice } from "./ops";
import { parseProject } from "./validate";

const src = (f: string) => readFileSync(new URL(`../web/components/${f}`, import.meta.url), "utf8");

function oneModule() {
  const p = newProject("t");
  const c = addController(p, "Outstation");
  const m = addModule(p, c.id, { type: "di", channels: 8 });
  return { p, m };
}

describe("E330: a module's commons", () => {
  test("a new DI module's commons are linked inside, and the step sets them either way", () => {
    const { p, m } = oneModule();
    expect(sharedPins(m).length).toBeGreaterThan(1);
    expect(m.module!.commons?.length).toBe(1);
    setModuleCommons(p, m.id, false);
    expect(p.plant.find((x) => x.id === m.id)!.module!.commons).toBeUndefined();
  });
  test("its device can say (R46): every module that's this device takes it, and the step can't go against it", () => {
    const { p, m } = oneModule();
    const dev = addProjectDevice(p, { name: "DI module, 8", maker: "", part: "", kind: "module", w: 35, h: 90, d: 0 });
    setDevices(p, [`plant:${m.id}`], dev.id);
    updateProjectDevice(p, dev.id, { commons: "each" });
    const mod = p.plant.find((x) => x.id === m.id)!;
    expect(deviceCommons(p, mod)).toBe("each");
    expect(mod.module!.commons).toBeUndefined();
    expect(() => setModuleCommons(p, m.id, true)).toThrow("Its device says its commons are each its own: change it on the device");
    updateProjectDevice(p, dev.id, { commons: "linked" });
    expect(p.plant.find((x) => x.id === m.id)!.module!.commons?.length).toBe(1);
    // Kept in the file with the device.
    expect(parseProject(JSON.parse(JSON.stringify(p))).devices!.find((d) => d.id === dev.id)!.commons).toBe("linked");
  });
  test("Commons, a step of its own; the views' link in the page head's line", () => {
    const props = src("ControllerProps.svelte");
    expect(props).toContain('{ key: "commons", label: "Commons", hint: "joined inside it, or each its own"');
    expect(props).toContain(">Linked inside</button>");
    expect(props).toContain(">Each its own</button>");
    expect(props).not.toContain("Commons linked inside");
    expect(src("ControllerView.svelte")).toContain('{#each viewsOf(editor.project, m.id) as v (v.el.id)}{" · "}<button class="link"');
    // A category of its page's grid since v0.9 E415, with its note.
    expect(src("DeviceProps.svelte")).toContain('add({ id: "commons", category: "Commons"');
  });
});
