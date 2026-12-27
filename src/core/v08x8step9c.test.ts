/** v0.8.x8 step 9c: a plant point that's a power input and a backup output, *Power in/out* (E174). */
import { describe, expect, test } from "bun:test";
import { AvoidLib } from "libavoid-js";
import { buildKs01 } from "../bench/ks01";
import { checkProject } from "./checks";
import { newProject, POINT_FORMS, POINT_ROLES } from "./model";
import { addElement, addPlant, addProjectDevice, addSupply, connect, placePlantView, updatePoint } from "./ops";
import { cleanPoints, isOutputForm, pointRef } from "./points";
import * as sim from "./sim";
import { panelRows } from "./simpanel";
import { supplyLoads } from "./supplyload";

await AvoidLib.load();

describe("E174: the form", () => {
  test("Power in/out, with Power's other forms; Line and Neutral or +V and 0V; never clicked or followed", () => {
    expect(POINT_FORMS.find((f) => f.value === "supply-io")).toMatchObject({ label: "Power in/out", group: "power" });
    expect(POINT_ROLES["supply-io"].map((r) => r.role)).toEqual(["line", "neutral", "+v", "0v", "earth"]);
    expect(isOutputForm("supply-io")).toBe(false);
    const [pt] = cleanPoints([{ name: "Bus", form: "supply-io", pins: ["1", "2"], roles: { "1": "+v", "2": "0v" }, follows: [{ ref: "x", on: true }], delay: 5 }], ["1", "2"]);
    expect(pt!.follows).toBeUndefined();
    expect(pt!.delay).toBeUndefined();
  });
});

describe("E174: KS-01 sheet 14, a UPS across its bus", () => {
  const { project: p, parts, plant } = buildKs01(AvoidLib.getInstance());
  const c = sim.compile(p);
  const ref = (it: { id: string }, n: string) => pointRef(it.id, n);
  const bus = ref(plant.ups!, "Bus");
  const run = (s: sim.SimState, ...clicks: string[]) => clicks.reduce((x, id) => sim.settle(c, sim.toggle(c, x, id)), s);
  const fig = (s: sim.SimState, id: string) => supplyLoads(p, c, s).supplies.find((x) => x.id === id)!;
  const on = run(sim.initialState(c), ref(plant.battery1!, "Out"), ref(plant.battery2!, "Out"));
  test("mains on: the lamp lit, the UPS a load, its draw in the power supply's figures; the batteries carry nothing", () => {
    expect(on.lamps[parts.backedLamp!.id]).toBe(true);
    expect(on.energised[bus]).toBe(true);
    expect(on.energised[`${bus}:backup`]).toBe(false);
    // The lamp's 6 VA: the UPS's own 4 VA isn't read since v0.9 E516, a device that gives power drawing what it gives
    // ÷ its efficiency, its losses in that (ruled 26 Dec 21:34: a draw of its own on top counted them twice).
    expect(fig(on, ref(plant.psu!, "Out")).liveVa).toBeCloseTo(6, 6);
    expect(fig(on, ref(plant.battery1!, "Out")).liveVa).toBe(0);
    expect(on.short).toBe(false);
  });
  test("mains off: the lamp still lit, the UPS giving, its load on battery 1 through its efficiency", () => {
    const off = run(on, parts.mainsBackup!.id);
    expect(off.lamps[parts.backedLamp!.id]).toBe(true);
    expect(off.energised[`${bus}:backup`]).toBe(true);
    expect(off.energised[bus]).toBe(false);
    expect(fig(off, ref(plant.psu!, "Out")).liveVa).toBe(0);
    expect(fig(off, bus).liveVa).toBeCloseTo(6, 6);
    expect(fig(off, ref(plant.battery1!, "Out")).liveVa).toBeCloseTo(6 / 0.9, 6);
    expect(fig(off, ref(plant.battery2!, "Out")).liveVa).toBe(0);
    // Battery 1 off: the first live input is battery 2's.
    const b2 = run(off, ref(plant.battery1!, "Out"));
    expect(b2.lamps[parts.backedLamp!.id]).toBe(true);
    expect(fig(b2, ref(plant.battery2!, "Out")).liveVa).toBeCloseTo(6 / 0.9, 6);
    // Both off: the bus drops.
    const none = run(b2, ref(plant.battery2!, "Out"));
    expect(none.lamps[parts.backedLamp!.id]).toBe(false);
    expect(none.energised[`${bus}:backup`]).toBe(false);
    // Mains back: a load again, with nothing to back up from.
    const back = run(none, parts.mainsBackup!.id);
    expect(back.lamps[parts.backedLamp!.id]).toBe(true);
    expect(back.energised[bus]).toBe(true);
    expect(back.unstable || off.unstable || b2.unstable).toBe(false);
  });
  test("its max: the bus on the power supply; on the UPS, everything on its wires; on each battery, that through it", () => {
    const s = fig(on, ref(plant.psu!, "Out"));
    // The lamp's 6 VA, the UPS's own draw left out (v0.9 E516).
    expect(s.worstVa).toBeCloseTo(6, 6);
    expect(fig(on, bus).worstVa).toBeCloseTo(6, 6);
    expect(fig(on, ref(plant.battery1!, "Out")).worstVa).toBeCloseTo(6 / 0.9, 6);
    expect(fig(on, ref(plant.battery2!, "Out")).worstVa).toBeCloseTo(6 / 0.9, 6);
  });
  test("its row in Watch: Power in/out", () => {
    expect(panelRows(p, c).find((r) => r.ref === bus)).toMatchObject({ tab: "watch", kind: "backup", sub: "Power in/out" });
  });
  test("Check says nothing of it: it takes and gives 24 V DC, and the bus is fed", () => {
    const tags = [plant.ups!, plant.psu!, plant.battery1!, plant.battery2!].map((x) => x.tag);
    // But where the power supply's fitted, which is v0.9 E203's case: it meets what's on the door.
    const said = checkProject(p).filter((f) => f.level !== "info" && !f.message.includes("inside the enclosure") && tags.some((t) => t && f.message.includes(t)));
    expect(said.map((f) => f.message)).toEqual([]);
  });
});

/** A bus with a power supply on mains, and backups across it, each with a battery of its own. */
function rig(backups: number, psu = true) {
  const p = newProject("x");
  const pg = p.pages[0]!.id;
  const mains = addSupply(p, { name: "Mains", voltage: 230, system: "1ph" });
  const inc = addElement(p, pg, "supply", [4, 4], { params: { supply: mains.id } });
  const q = addElement(p, pg, "isolator", [10, 10], { params: { poles: 1 } });
  const dev = (d: Record<string, unknown>) => addProjectDevice(p, { name: "d", maker: "", part: "", w: 20, h: 20, d: 20, kind: "plant", ...d } as never).id;
  const w = (a: [{ id: string }, string], b: [{ id: string }, string]) => connect(p, pg, [a[0].id, a[1]], [b[0].id, b[1]]);
  const lamp = addElement(p, pg, "lamp", [40, 70]);
  lamp.device = dev({ kind: "lamp", va: 12, takes: { v: 24, kind: "dc" } });
  let head: [{ id: string }, string][] | undefined;
  if (psu) {
    const it = addPlant(p, "", "PSU", ["L", "N", "a", "b"], {
      points: [
        { name: "In", form: "supply-in", pins: ["L", "N"], roles: { L: "line", N: "neutral" } },
        { name: "Out", form: "supply-out", pins: ["a", "b"], roles: { a: "+v", b: "0v" } },
      ],
    });
    updatePoint(p, it.id, "Out", { follows: [{ ref: pointRef(it.id, "In"), on: true }] });
    it.device = dev({ gives: { v: 24, ac: false }, takes: { v: 230, kind: "ac" } });
    const v = placePlantView(p, pg, it.id, [10, 30]);
    w([inc, "L"], [q, "1"]);
    w([q, "2"], [v, "L"]);
    w([inc, "N"], [v, "N"]);
    head = [[v, "a"], [v, "b"]];
  }
  const ups = Array.from({ length: backups }, (_, i) => {
    const u = addPlant(p, "", `UPS ${i + 1}`, ["a", "b", "c", "d"], {
      points: [
        { name: "Bus", form: "supply-io", pins: ["a", "b"], roles: { a: "+v", b: "0v" } },
        { name: "Battery", form: "supply-in", pins: ["c", "d"], roles: { c: "+v", d: "0v" } },
      ],
    });
    u.device = dev({ va: 2, gives: { v: 24, ac: false }, takes: { v: 24, kind: "dc" } });
    const b = addPlant(p, "", `Battery ${i + 1}`, ["a", "b"], { points: [{ name: "Out", form: "supply-out", pins: ["a", "b"], roles: { a: "+v", b: "0v" } }] });
    b.device = dev({ gives: { v: 24, ac: false } });
    const uv = placePlantView(p, pg, u.id, [40 + i * 20, 30]);
    const bv = placePlantView(p, pg, b.id, [40 + i * 20, 50]);
    w([bv, "a"], [uv, "c"]);
    w([bv, "b"], [uv, "d"]);
    if (head) {
      w(head[0], [uv, "a"]);
      w(head[1], [uv, "b"]);
    }
    head = [[uv, "a"], [uv, "b"]];
    return { u, b, uv };
  });
  w(head![0], [lamp, "+V"]);
  w([lamp, "-V"], head![1]);
  return { p, q, lamp, ups };
}

describe("E174: tried before it's built on", () => {
  test("two backup points on one bus with nothing else: both give, together, and it's no short or fault", () => {
    const { p, lamp, ups } = rig(2, false);
    const c = sim.compile(p);
    const s = ups.reduce((x, { b }) => sim.settle(c, sim.toggle(c, x, pointRef(b.id, "Out"))), sim.initialState(c));
    expect(s.lamps[lamp.id]).toBe(true);
    expect(ups.every(({ u }) => s.energised[`${pointRef(u.id, "Bus")}:backup`])).toBe(true);
    expect(s.short).toBe(false);
    // Nothing about its sources or loads: no short, nothing unfed, nothing taking or giving the wrong supply.
    expect(checkProject(p).filter((f) => /supplies it|joined to| takes \d|gives \d|fed from|short/.test(f.message)).map((f) => f.message)).toEqual([]);
  });
  test("with mains back it changes over at once, with no timers: nothing blinks, nothing chatters", () => {
    const { p, q, lamp, ups } = rig(1);
    const c = sim.compile(p);
    const key = pointRef(ups[0]!.u.id, "Bus");
    let s = sim.settle(c, sim.toggle(c, sim.initialState(c), pointRef(ups[0]!.b.id, "Out")));
    for (let i = 0; i < 4; i++) {
      s = sim.settle(c, sim.toggle(c, s, q.id));
      expect(s.lamps[lamp.id]).toBe(true);
      expect(!!s.energised[`${key}:backup`]).toBe(i % 2 === 0);
      expect(sim.nextTimer(c, s)).toBeNull();
      expect(s.unstable).toBe(false);
    }
  });
  test("a backup whose input is fed only from another backup's wires comes on after it (v0.8 E214, turning round one pass)", () => {
    const { p, q, ups } = rig(1);
    // A second UPS whose Battery is the first's bus, its own bus a lamp of its own.
    const pg = p.pages[0]!.id;
    const u2 = addPlant(p, "", "UPS 2", ["a", "b", "c", "d"], {
      points: [
        { name: "Bus", form: "supply-io", pins: ["a", "b"], roles: { a: "+v", b: "0v" } },
        { name: "Battery", form: "supply-in", pins: ["c", "d"], roles: { c: "+v", d: "0v" } },
      ],
    });
    const v2 = placePlantView(p, pg, u2.id, [100, 30]);
    const l2 = addElement(p, pg, "lamp", [100, 70]);
    connect(p, pg, [ups[0]!.uv.id, "a"], [v2.id, "c"]);
    connect(p, pg, [ups[0]!.uv.id, "b"], [v2.id, "d"]);
    connect(p, pg, [v2.id, "a"], [l2.id, "+V"]);
    connect(p, pg, [l2.id, "-V"], [v2.id, "b"]);
    const c = sim.compile(p);
    let s = sim.settle(c, sim.toggle(c, sim.initialState(c), pointRef(ups[0]!.b.id, "Out")));
    // Mains on: UPS 2's Battery is live from the bus, its own wires fed by nothing else: it gives.
    expect(s.lamps[l2.id]).toBe(true);
    s = sim.settle(c, sim.toggle(c, s, q.id));
    expect(s.energised[`${pointRef(ups[0]!.u.id, "Bus")}:backup`]).toBe(true);
    // The pass repeats until nothing more comes on (E214): UPS 2's Battery is live from the first's bus, so it gives.
    expect(s.lamps[l2.id]).toBe(true);
  });
});
