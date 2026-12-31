import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";

import { newProject } from "./model";
import { addController, addModule, saveModuleDevice } from "./controllers";
import { terminalsLine } from "./ops";

describe("v0.9 E395: a module's terminals say how they stand with its device's", () => {
  test("as its device's; not as its device's, amber, saying what differs; its count alone with none", () => {
    const p = newProject("t");
    const c = addController(p, "Test");
    const m = addModule(p, c.id, { type: "di", channels: 4 });
    // Kept as a device: its model holds its terminals, so it stands as its device's.
    saveModuleDevice(p, m.id);
    const dev = p.devices!.find((d) => d.id === m.device)!;
    const n = m.terminals.length;
    expect(terminalsLine(p, m)).toEqual({ said: `${n} · the same as its device's` });
    m.terminals.push("99");
    expect(terminalsLine(p, m)).toEqual({ said: `${n + 1} · not as its device's`, says: `${dev.name} has them otherwise: their count, order, ids or groups` });
    const m2 = addModule(p, c.id, { type: "do", channels: 4 });
    expect(terminalsLine(p, m2)).toEqual({ said: `${m2.terminals.length}` });
  });
  test("a point with none says so, by its name", () => {
    const p = newProject("t");
    const m = addModule(p, addController(p, "Test").id, { type: "di", channels: 2 });
    m.points!.push({ name: "24V out", form: "supply-out", pins: [] });
    expect(terminalsLine(p, m)).toEqual({ said: `${m.terminals.length} · a point has none`, says: "None on 24V out" });
  });
  test("it's on the module's *Terminals* line, on Controller", () => {
    const list = readFileSync(new URL("../web/components/ModuleSetUp.svelte", import.meta.url), "utf8");
    expect(list).toContain('read("terms", "Terminals", m.terminals.length ? terms!.said : "None yet"');
    expect(list).toContain("terms!.says ? { warn: true, hint: terms!.says }");
  });
});
