/** v0.9 E216: a motor is plant: the Motor part gone, a *Motor* mark, and a drive's U V W feeding it (R51). */
import { describe, expect, test } from "bun:test";
import { AvoidLib } from "libavoid-js";
import { buildKs01 } from "../bench/ks01";
import { checkProject } from "./checks";
import { parseDeviceEntry } from "./devices";
import { textUnits } from "./geometry";
import { SUITS, suitGroup } from "./ga";
import { newProject, PLANT_MARKS, type Project } from "./model";
import { addElement, addPlant, addSupply, conductorsOf, connect, deleteSegments, placePlantView } from "./ops";
import { pointRef } from "./points";
import { compile, initialState, toggle } from "./sim";
import { panelRows } from "./simpanel";
import { getSymbol, localGeometry, markOutline, markPrims } from "./symbols";
import { motorPlant } from "./testing";

await AvoidLib.load();

/** Three-phase rails, a drive fed from them and giving U V W, and a motor on its output. */
function driven() {
  const p = newProject("x");
  const pg = p.pages[0]!.id;
  const three = addSupply(p, { name: "Mains", voltage: 400, system: "3ph-n" });
  const inc = addElement(p, pg, "supply", [10, 4], { params: { supply: three.id } });
  const rails = conductorsOf(p, three.id).map((d, i) => addElement(p, pg, "rail", [4, 10 + i * 3], { params: { dist: d.id, length: 80 } }));
  (["L1", "L2", "L3", "N"] as const).forEach((t, i) => connect(p, pg, [inc.id, t], [rails[i]!.id, String(6 + i * 3)]));
  const vsd = addPlant(p, "", "Drive", ["L1", "L2", "L3", "PE", "U", "V", "W", "PE2"], {
    prefix: "T",
    points: [
      { name: "Mains", form: "supply-in", pins: ["L1", "L2", "L3", "PE"], roles: { L1: "line", L2: "line", L3: "line", PE: "earth" } },
      { name: "Motor", form: "supply-out", pins: ["U", "V", "W", "PE2"], roles: { U: "line", V: "line", W: "line", PE2: "earth" } },
    ],
  });
  const dv = placePlantView(p, pg, vsd.id, [30, 30]);
  ["L1", "L2", "L3"].forEach((t, i) => connect(p, pg, [rails[i]!.id, String(26 + i * 3)], [dv.id, t]));
  const m = motorPlant(p, pg, [70, 50], { description: "Fan motor" });
  const wires = ["U", "V", "W"].map((t) => connect(p, pg, [dv.id, t], [m.view.id, t]));
  return { p, pg, vsd, m, wires, out: pointRef(vsd.id, "Motor") };
}

describe("v0.9 E216: a drive feeds its motor", () => {
  test("U, V and W with no Neutral are three phases of one source: the motor runs while the drive's on, and not before", () => {
    const { p, m, out } = driven();
    const c = compile(p);
    const off = initialState(c);
    expect(off.energised[m.ref]).toBeFalsy();
    const on = toggle(c, off, out);
    expect(on.energised[m.ref]).toBe(true);
    expect(on.short).toBe(false);
    expect(toggle(c, on, out).energised[m.ref]).toBeFalsy();
  });
  test("one of the three lost, it stops", () => {
    const { p, pg, m, out, wires } = driven();
    deleteSegments(p, pg, [wires[1]!.id]);
    const c = compile(p);
    expect(toggle(c, initialState(c), out).energised[m.ref]).toBeFalsy();
  });
  test("a motor's, a fan's and a pump's power input reads Running or Off in Watch; other plant's, Sees on or Sees off", () => {
    const { p, m, vsd } = driven();
    const row = (id: string) => panelRows(p, compile(p)).find((r) => r.tab === "watch" && r.ref.startsWith(`plant:${id}:`))!;
    expect(row(m.item.id)).toMatchObject({ kind: "input", runs: true });
    expect(row(vsd.id).runs).toBeUndefined();
    vsd.mark = "pump";
    expect(row(vsd.id).runs).toBe(true);
  });
});

describe("v0.9 E216: the part gone, the mark in its place", () => {
  test("no Motor part, no Motor kind of device, and a Motor mark", () => {
    expect(getSymbol("motor")).toBeUndefined();
    expect(SUITS.some((s) => s.key === "motor")).toBe(false);
    expect(suitGroup("motor")).toBe("Other");
    expect(PLANT_MARKS.find((m) => m.value === "motor")?.label).toBe("Motor");
  });
  test("its mark is M over 3~ in a circle, at 1.8 mm, all of it inside; 1~ where one line feeds it", () => {
    const prims = markPrims("motor", 0, 0);
    const words = prims.flatMap((x) => (x.t === "text" ? [x] : []));
    expect(words.map((t) => t.text)).toEqual(["M", "3~"]);
    expect(words.every((t) => t.size === textUnits("detail"))).toBe(true);
    const ring = prims.find((x) => x.t === "circle")!;
    expect(Math.max(...markOutline("motor", 0, 0)!.map(([x]) => x))).toBeCloseTo(ring.t === "circle" ? ring.r : 0, 6);
    const p = newProject("x");
    const pg = p.pages[0]!.id;
    const said = (phases: 1 | 3) => localGeometry(motorPlant(p, pg, [40, 40], { phases }).view, "").prims.flatMap((x) => (x.t === "text" && /~/.test(x.text) ? [x.text] : []));
    expect([said(3), said(1)]).toEqual([["3~"], ["1~"]]);
  });
  test("a motor's device in the shared library becomes a plant's, its rating kept in its notes", () => {
    const was = parseDeviceEntry({ id: "a", name: "Pump motor", kind: "motor", rating: "1.5kW 3.4A FLC", notes: "Foot mounted", takes: { v: 400, kind: "ac" }, va: 1500 });
    expect(was).toMatchObject({ name: "Pump motor", kind: "plant", notes: "Foot mounted\nRating: 1.5kW 3.4A FLC", va: 1500 });
    expect(parseDeviceEntry({ ...was }).notes).toBe(was.notes);
  });
});

describe("v0.9 E216, R51: what's drawn in the field and isn't plant", () => {
  const said = (p: Project) => checkProject(p).filter((f) => f.level === "warning" && /drawn in the field isn't plant/.test(f.message));
  const field = (symbol: string) => {
    const p = newProject("x");
    p.systems = ["Heating"];
    addElement(p, p.pages[0]!.id, symbol, [40, 70], { label: "IT" }).zone = "external";
    return said(p).length;
  };
  test("a socket and a transformer stay parts, and an earth, an earth block, a connector and a strip line are wiring: none is said", () => {
    expect(["socket", "transformer", "earth", "connector-block", "plug-socket", "strip-line"].map(field)).toEqual([0, 0, 0, 0, 0, 0]);
  });
  test("a contact, a push button, a selector, a coil, a lamp and a fuse still are", () => {
    expect(["contact", "pushbutton", "selector", "coil", "lamp", "fuse"].map(field)).toEqual([1, 1, 1, 1, 1, 1]);
  });
});

describe("v0.9 E216: KS-01's motors", () => {
  const { project: p, plant } = buildKs01(AvoidLib.getInstance());
  test("five, all plant, each with its mark", () => {
    expect(p.pages.flatMap((pg) => pg.elements).some((e) => (e.symbol as string) === "motor")).toBe(false);
    expect(["tiedMotor", "pumpMotor", "twoOnL2", "extract", "wideMotor"].map((k) => plant[k]?.mark)).toEqual(["motor", "pump", "motor", "motor", "motor"]);
  });
});
