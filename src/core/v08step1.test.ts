/** v0.8 round one, step 1: fixes that move nothing on a printed sheet (design-v0.8.md §4). */
import { describe, expect, test } from "bun:test";
import { newProject, type PinInfo } from "./model";
import { addElement, addPlant, connect, setGroupPort, updateElement } from "./ops";
import { controlBusbars } from "./testing";
import * as sim from "./sim";
import { flowOnPage } from "./flow";
import { addNetwork, putOnNetwork, updateNetwork } from "./network";
import { fillDown, setAddress } from "./addresses";
import { parseProject } from "./validate";

describe("v0.8 E28: current on a return runs towards the supply", () => {
  test("a wire between two loads' returns runs towards where the current leaves, however it was drawn", () => {
    const p = newProject("t");
    const pg = p.pages[0]!.id;
    const page = p.pages[0]!;
    const { cct, ov } = controlBusbars(p, pg);
    const s1 = addElement(p, pg, "contact", [20, 30]);
    const s2 = addElement(p, pg, "contact", [40, 30]);
    const k1 = addElement(p, pg, "coil", [20, 60]);
    const k2 = addElement(p, pg, "coil", [40, 60]);
    connect(p, pg, [cct.id, "20"], [s1.id, "13"]);
    connect(p, pg, [cct.id, "40"], [s2.id, "13"]);
    connect(p, pg, [s1.id, "14"], [k1.id, "A1"]);
    connect(p, pg, [s2.id, "14"], [k2.id, "A1"]);
    // k1's return goes through k2's terminal to 0 V; the wire between them is drawn from k2 to k1.
    connect(p, pg, [k2.id, "A2"], [k1.id, "A2"]);
    connect(p, pg, [k2.id, "A2"], [ov.id, "40"]);
    const c = sim.compile(p);
    let s = sim.initialState(c);
    s = sim.toggle(c, s, s1.id);
    s = sim.toggle(c, s, s2.id);
    expect(s.energised[k1.id]).toBe(true);
    expect(s.energised[k2.id]).toBe(true);
    const f = flowOnPage(page, c, s);
    const seg = (a: string, b: string) => page.segments.find((x) => [x.from[0], x.to[0]].includes(a) && [x.from[0], x.to[0]].includes(b))!;
    const dir = (a: string, b: string) => {
      const x = seg(a, b);
      const v = f.get(x.id);
      return v === undefined ? undefined : x.from[0] === a ? v : -v;
    };
    expect(dir(k1.id, k2.id)).toBe(1);
    expect(dir(k2.id, ov.id)).toBe(1);
    // The live side is as before: out from the rail.
    expect(dir(cct.id, s1.id)).toBe(1);
    expect(dir(s1.id, k1.id)).toBe(1);
  });
});

describe("v0.8 E10: Fill down passes over a master", () => {
  test("every row picked, the first a Modbus RTU master: it counts on from the first that takes an address", () => {
    const p = newProject("t");
    const pins: Record<string, PinInfo> = { "1": { id: "A", group: "COM A" }, "2": { id: "B", group: "COM A" } };
    const host = addPlant(p, "A1", "Controller (host)", ["1", "2"], { pins });
    setGroupPort(p, host.id, "COM A", true);
    const net = addNetwork(p, "bus", "Modbus RTU");
    updateNetwork(p, net.id, { port: { plant: host.id, group: "COM A" } });
    const meters = [1, 2, 3].map((i) => addPlant(p, `EM-0${i}`, `Energy meter ${i}`));
    putOnNetwork(p, meters.map((m) => m.id), net.id);
    const all = [host.id, ...meters.map((m) => m.id)];
    expect(() => fillDown(p, net.id, all, "unit")).toThrow("Type the first one's, then fill down");
    setAddress(p, meters[0]!.id, net.id, "unit", "5");
    fillDown(p, net.id, all, "unit");
    expect(meters.map((m) => m.addresses?.[net.id]?.unit)).toEqual(["5", "6", "7"]);
    expect(host.addresses).toBeUndefined();
  });
});

describe("v0.8 E37: a label dragged with Ctrl stays where it's dropped", () => {
  test("a label block and a rail's name keep the hundredth, through saving and opening", () => {
    const p = newProject("t");
    const pg = p.pages[0]!.id;
    const { cct } = controlBusbars(p, pg);
    const lamp = addElement(p, pg, "lamp", [30, 40]);
    updateElement(p, pg, lamp.id, { labelAt: [1.37, -0.62] });
    expect(lamp.labelAt).toEqual([1.37, -0.62]);
    updateElement(p, pg, cct.id, { nameAt: { end: "left", at: [0.73, 1.21] } });
    expect(cct.namesAt?.left).toEqual([0.73, 1.21]);
    // Half units, as the drag gives without Ctrl, stay half units.
    updateElement(p, pg, lamp.id, { labelAt: [1.5, -1] });
    expect(lamp.labelAt).toEqual([1.5, -1]);
    updateElement(p, pg, lamp.id, { labelAt: [1.37, -0.62] });
    const back = parseProject(JSON.parse(JSON.stringify(p)));
    const el = back.pages[0]!.elements.find((e) => e.id === lamp.id)!;
    expect(el.labelAt).toEqual([1.37, -0.62]);
    expect(back.pages[0]!.elements.find((e) => e.id === cct.id)!.namesAt?.left).toEqual([0.73, 1.21]);
  });
});

describe("v0.8 E30: Align lines parts up by their terminals", () => {
  test("contacts over a coil come out in line every way; one part with the sheet goes by its body", async () => {
    const { alignElements } = await import("./align");
    const { localGeometry } = await import("./symbols");
    const p = newProject("t");
    const pg = p.pages[0]!.id;
    const pins = (el: { id: string; pos: [number, number]; symbol: string }) =>
      localGeometry(p.pages[0]!.elements.find((e) => e.id === el.id)!, "").terminals.map((t) => [t.name, t.at[0] + el.pos[0], t.at[1] + el.pos[1]] as const);
    for (const how of ["left", "centre", "right"] as const) {
      const k = addElement(p, pg, "coil", [30, 60]);
      const cs = [addElement(p, pg, "contact", [12, 20]), addElement(p, pg, "contact", [44, 30]), addElement(p, pg, "contact", [70, 40])];
      alignElements(p, pg, [...cs.map((c) => c.id), k.id], how);
      const x = pins(k)[0]![1];
      expect(pins(k).every((t) => t[1] === x)).toBe(true);
      for (const c of cs) expect(pins(c).map((t) => t[1])).toEqual([x, x]);
    }
    // Up and down: two coils side by side, top lines up their A1s.
    const a = addElement(p, pg, "coil", [100, 30]);
    const b = addElement(p, pg, "contact", [110, 47]);
    alignElements(p, pg, [a.id, b.id], "top");
    expect(Math.min(...pins(a).map((t) => t[2]))).toBe(Math.min(...pins(b).map((t) => t[2])));
  });

  test("a three-pole part's centre is its middle pole (a three-pole push button)", async () => {
    const { alignElements } = await import("./align");
    const { localGeometry } = await import("./symbols");
    const p = newProject("t");
    const pg = p.pages[0]!.id;
    const k = addElement(p, pg, "coil", [31, 60]);
    const m = addElement(p, pg, "pushbutton", [10, 20], { params: { poles: 3 } });
    alignElements(p, pg, [m.id, k.id], "centre");
    const xs = localGeometry(m, "").terminals.map((t) => t.at[0] + m.pos[0]);
    const mid = [...new Set(xs)].sort((x, y) => x - y)[1];
    expect(mid).toBe(localGeometry(k, "").terminals[0]!.at[0] + k.pos[0]);
  });
});
