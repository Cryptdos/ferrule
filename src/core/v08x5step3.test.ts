/** v0.8.x5 step 3: a motor (E106) and a socket outlet (E111) are loads with devices. */
import { describe, expect, test } from "bun:test";
import { checkProject } from "./checks";
import { deviceRows } from "./devicerows";
import { deviceSays } from "./devices";
import { newProject, type Project } from "./model";
import { addElement, addProjectDevice, addSupply, connect, setDevices, updateProjectDevice } from "./ops";
import { compile, initialState } from "./sim";
import { supplyLoads } from "./supplyload";

const device = (p: Project, d: Parameters<typeof updateProjectDevice>[2]) => {
  const dev = addProjectDevice(p, { name: "Device", maker: "", part: "", kind: "", w: 10, h: 10, d: 10 });
  updateProjectDevice(p, dev.id, d);
  return dev;
};

function single() {
  const p = newProject("t");
  const pg = p.pages[0]!.id;
  const mains = addSupply(p, { name: "Mains", voltage: 230, system: "1ph" });
  const inc = addElement(p, pg, "supply", [10, 6], { params: { supply: mains.id } });
  return { p, pg, inc };
}

describe("v0.8 E106: a motor has a device, draws its load and simulates", () => {
  test("single phase, L against N: on, drawing its device's draw on its supply", () => {
    const { p, pg, inc } = single();
    const m = addElement(p, pg, "motor", [20, 30], { params: { phases: "1" } });
    connect(p, pg, [inc.id, "L"], [m.id, "L"]);
    connect(p, pg, [inc.id, "N"], [m.id, "N"]);
    m.device = device(p, { kind: "motor", takes: { v: 230, kind: "ac" }, va: 400 }).id;
    const c = compile(p);
    const s = initialState(c);
    expect(s.energised[m.id]).toBe(true);
    expect(supplyLoads(p, c, s).supplies.find((x) => x.id === inc.id)!.liveVa).toBeCloseTo(400, 6);
  });

  test("a row in the Devices view under Motors; its device takes Takes and Draw; Check reads what it takes", () => {
    const { p, pg, inc } = single();
    const m = addElement(p, pg, "motor", [20, 30], { params: { phases: "1" } });
    connect(p, pg, [inc.id, "L"], [m.id, "L"]);
    connect(p, pg, [inc.id, "N"], [m.id, "N"]);
    const row = deviceRows(p).find((r) => r.key === `el:${m.id}`)!;
    expect(row.group).toBe("motors");
    expect(row.suits).toEqual(["motor"]);
    expect(deviceSays("motor").takes).toBe(true);
    const d = device(p, { kind: "motor", takes: { v: 400, kind: "ac" }, va: 1500 });
    setDevices(p, [row.key], d.id);
    expect(m.device).toBe(d.id);
    expect(checkProject(p).some((f) => /takes 400 V AC; it's fed from/.test(f.message))).toBe(true);
  });
});

describe("v0.8 E111: a socket outlet draws what its device says", () => {
  test("on while there's a voltage across L and N, counted on its supply; a plug and socket isn't a load", () => {
    const { p, pg, inc } = single();
    const x = addElement(p, pg, "socket", [20, 30]);
    connect(p, pg, [inc.id, "L"], [x.id, "L"]);
    connect(p, pg, [inc.id, "N"], [x.id, "N"]);
    expect(deviceSays("socket").takes).toBe(true);
    x.device = device(p, { kind: "socket", takes: { v: 230, kind: "ac" }, va: 230 }).id;
    const c = compile(p);
    expect(c.loads.some((l) => l.el === x.id)).toBe(true);
    const s = initialState(c);
    expect(supplyLoads(p, c, s).supplies.find((y) => y.id === inc.id)!.worstVa).toBeCloseTo(230, 6);
    const ps = addElement(p, pg, "plug-socket", [40, 30]);
    expect(compile(p).loads.some((l) => l.el === ps.id)).toBe(false);
  });
});
