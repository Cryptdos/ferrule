/** v0.8.x5 step 2: supplies' figures. E102 AC control; E100, E103, E101 below. */
import { describe, expect, test } from "bun:test";
import { checkProject } from "./checks";

import { FORMAT_VERSION, newProject, systemOf, voltageBand, ROLE_NAMES, type Project, type SupplySystem } from "./model";
import { addElement, addProjectDevice, addSupply, conductorsOf, connect, updateProjectDevice, updateSupply } from "./ops";

function panel(system: SupplySystem) {
  const p = newProject("t");
  const pg = p.pages[0]!.id;
  const controls = addSupply(p, { name: "Controls", voltage: 24, system });
  const [a, b] = conductorsOf(p, controls.id);
  const rail = (dist: string, y: number) => addElement(p, pg, "rail", [0, y], { params: { dist, length: 140 } });
  return { p, pg, controls, r: { V: rail(a!.id, 14), O: rail(b!.id, 78) } };
}
const device = (p: Project, d: Parameters<typeof updateProjectDevice>[2]) => {
  const dev = addProjectDevice(p, { name: "Device", maker: "", part: "", kind: "", w: 10, h: 10, d: 10 });
  updateProjectDevice(p, dev.id, d);
  return dev;
};
const takes = (p: Project) => checkProject(p).filter((f) => /takes/.test(f.message)).map((f) => f.message);

describe("v0.8 E102: a supply can be AC control, +V and 0V", () => {
  test("its conductors are +V and 0V, a feed and a return; it's AC, and 24 V of it is extra-low", () => {
    expect(FORMAT_VERSION).toBeGreaterThanOrEqual(37);
    const sys = systemOf("ac-control");
    expect(sys.label).toBe("AC control");
    expect(sys.ac).toBe(true);
    expect(sys.roles.map((r) => ROLE_NAMES[r])).toEqual(["+V", "0V"]);
    expect(voltageBand({ voltage: 24, system: "ac-control" })).toBe("elv");
    const { p, controls } = panel("ac-control");
    expect(conductorsOf(p, controls.id).map((c) => c!.name)).toEqual(["+V", "0V"]);
  });

  test("a 24 V AC lamp on it isn't flagged; on DC it is; Either suits both", () => {
    for (const [system, kind, flagged] of [
      ["ac-control", "ac", false],
      ["dc", "ac", true],
      ["ac-control", "both", false],
      ["ac-control", "dc", true],
    ] as const) {
      const { p, pg, r } = panel(system);
      const lamp = addElement(p, pg, "lamp", [20, 40]);
      connect(p, pg, [r.V.id, "20"], [lamp.id, "+V"]);
      connect(p, pg, [lamp.id, "-V"], [r.O.id, "20"]);
      lamp.device = device(p, { takes: { v: 24, kind } }).id;
      expect(takes(p).length > 0).toBe(flagged);
    }
  });

  test("changing a supply to it keeps its conductors, as any change of system does", () => {
    const { p, controls } = panel("1ph");
    const before = conductorsOf(p, controls.id).map((c) => [c!.id, c!.name, c!.tag]);
    updateSupply(p, controls.id, { system: "ac-control" });
    expect(conductorsOf(p, controls.id).map((c) => [c!.id, c!.name, c!.tag])).toEqual(before);
    expect(conductorsOf(p, controls.id).map((c) => c!.role)).toEqual(["dc+", "dc0"]);
  });
});
