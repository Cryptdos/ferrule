import { describe, expect, test } from "bun:test";
import { contactorBlock, depthOf, panelPlates } from "./ga";
import { newProject, type Element } from "./model";
import { addElement, addGaItem, addProjectDevice, ensurePanel, linkContact, setDevices, updateProjectDevice } from "./ops";
import { panel3d } from "./panel3d";
import { billOfMaterials } from "./schedules";
import { parseProject } from "./validate";
import type { Solid } from "./solids";

function rig(extra: number) {
  const p = newProject("t");
  ensurePanel(p);
  const pg = p.pages[0]!;
  const plate = panelPlates(p)[0]!;
  const coil = addElement(p, pg.id, "coil", [10, 10], { params: { type: "contactor" } });
  const mains = addElement(p, pg.id, "isolator", [20, 10], { params: { function: "contactor", poles: 3 } });
  linkContact(p, mains.id, coil.id);
  const drawn: Element[] = Array.from({ length: extra }, (_, i) => addElement(p, pg.id, "contact", [30 + i * 10, 10], { params: { contact: "no" } }));
  for (const c of drawn) linkContact(p, c.id, coil.id);
  const d = addProjectDevice(p, { name: "Contactor 9 A", maker: "Maker C", part: "C-9", kind: "contactor", w: 45, h: 80, d: 86 });
  setDevices(p, [`el:${coil.id}`], d.id);
  const it = addGaItem(p, plate.id, { kind: "device", x: 40, y: 40, w: 45, h: 80, refs: [coil.id] });
  return { p, d, it };
}

describe("v0.9 E276, ruled 22 Dec 2026: a contactor's added contact block is a setting under its device", () => {
  test("its size proud: 34 to start, its device's where set, counted in its depth for Check", () => {
    const { p, d, it } = rig(1);
    expect(contactorBlock(p, it)).toEqual({ n: 1, proud: 34, part: "" });
    expect(depthOf(p, it)).toBe(86 + 34);
    updateProjectDevice(p, d.id, { auxBlockD: 40, auxBlockPart: "CB-2" });
    expect(depthOf(p, it)).toBe(126);
    expect(parseProject(JSON.parse(JSON.stringify(p))).devices!.find((x) => x.id === d.id)).toMatchObject({ auxBlockD: 40, auxBlockPart: "CB-2" });
    // None past what's built in: no block, its depth its own.
    updateProjectDevice(p, d.id, { builtInAux: "no" });
    expect(contactorBlock(p, it)).toBeNull();
    expect(depthOf(p, it)).toBe(86);
  });
  test("drawn in 3D at that size: the block's face 40 mm out from the body's", () => {
    const { p, d, it } = rig(3);
    updateProjectDevice(p, d.id, { auxBlockD: 40 });
    const b = panel3d(p)!.blocks.find((x) => x.id === it.id)!;
    expect(b.z[1] - b.z[0]).toBeCloseTo(126, 5);
    const zs = (b.model as Solid[]).flatMap((s) => (s.t === "box" ? [s.z[1]] : []));
    expect(Math.max(...zs)).toBeGreaterThan(86 + 39);
  });
  test("on the bill under the contactor, with its part", () => {
    const { p, d } = rig(3);
    updateProjectDevice(p, d.id, { auxBlockPart: "CB-4" });
    const rows = billOfMaterials(p).filter((r) => /Contactor 9 A/.test(r.item));
    expect(rows.map((r) => [r.item, r.part, r.quantity])).toEqual([["Contactor 9 A, needs at least 3 poles, coil voltage not set", "C-9", 1], ["Contactor 9 A: contact block, 4 way", "CB-4", 1]]);
  });
});
