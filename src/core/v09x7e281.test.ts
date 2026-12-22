/** v0.9.x7 PR 7: a cam selector's back, its ways built into one body (E281). */
import { describe, expect, test } from "bun:test";
import { camModel } from "./models3d";
import { newProject } from "./model";
import { addElement, addGaItem, addProjectDevice, ensurePanel, setDevices, updateProjectDevice } from "./ops";
import { panel3d } from "./panel3d";
import { bounds, type Solid } from "./solids";

const flat = (ss: Solid[]): Solid[] => ss.flatMap((s) => (s.t === "group" ? [s, ...flat(s.parts)] : [s]));
const of = (ss: Solid[], c: string) => flat(ss).filter((s) => "c" in s && s.c === c);
const fit = { w: 48, h: 48, cut: 22.3, proud: 25, gap: 2, d: 60 };

describe("v0.9 E281: a cam selector's back", () => {
  test("one round blue body behind its adapter plate, a stage for each pair of its contacts, terminals top and bottom, an end cap", () => {
    const stages = (contacts: number) => of(camModel(fit, 0, ["0", "1"], [-45, 45], contacts), "#22355c").filter((s) => s.t === "turned").length;
    // Each stage's dark rim, and the end cap's ring.
    expect([stages(1), stages(2), stages(3), stages(5)]).toEqual([2, 2, 3, 4]);
    const m = camModel(fit, 0, ["0", "1"], [-45, 45], 4);
    // Its terminals: two each side of each stage, a screw on each looking up or down the panel.
    expect(flat(m).filter((s) => s.t === "turned" && s.axis === "y" && s.c === "#c9cdd1").length).toBe(8);
    expect(of(m, "#b9bec2").length).toBe(1);
    // Behind the door, filling its depth.
    const b = bounds(m);
    expect(Math.round(b.z[0])).toBe(-fit.gap - fit.d);
  });
  test("in a panel, its stages from the selector's contacts", () => {
    const p = newProject("t");
    ensurePanel(p);
    const door = p.pages.find((pg) => pg.surface && pg.ga?.view === "door-front")!;
    const el = addElement(p, p.pages[0]!.id, "selector", [20, 20], { params: { positions: "2", poles: 3 } });
    const d = addProjectDevice(p, { name: "Cam", maker: "", part: "", kind: "selector", w: 48, h: 48, d: 60 });
    setDevices(p, [`el:${el.id}`], d.id);
    updateProjectDevice(p, d.id, { style: "cam" });
    const it = addGaItem(p, door.id, { kind: "device", x: 100, y: 100, w: 48, h: 48, refs: [el.id] });
    const m = panel3d(p)!.blocks.find((b) => b.id === it.id)!.model!;
    // Three contacts, two stages: their rims and the end cap's ring.
    expect(of(m, "#22355c").filter((s) => s.t === "turned").length).toBe(3);
  });
});
