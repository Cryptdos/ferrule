/** v0.9.x4 step 21: E87, E126, E127, E129, the 3D view. */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { buildKs01 } from "../bench/ks01";
import { startLook, wallLook } from "../web/scene3d";
import { LAYOUT_RULES, layoutRules } from "./ga";
import { newProject, type Project } from "./model";
import { addElement, addGaItem, addProjectDevice, ensurePanel, setLayoutRules, updateProjectDevice } from "./ops";
import { PROUD, panel3d } from "./panel3d";
import { parseProject } from "./validate";
import { ruleOfThumbRows } from "./rulesrows";

const src = (f: string) => readFileSync(`src/web/${f}`, "utf8");
/** A panel with a lamp on its door, over a label plate or not. */
function lampOnDoor(plate = false) {
  const p: Project = newProject("x");
  ensurePanel(p);
  const door = p.pages.find((x) => x.ga?.view === "door-front")!;
  const dev = addProjectDevice(p, { name: "Lamp", maker: "", part: "", kind: "lamp", w: 22, h: 22, d: 45 });
  const l = addElement(p, p.pages[0]!.id, "lamp", [20, 20]);
  l.device = dev.id;
  if (plate) addGaItem(p, door.id, { kind: "label", x: 80, y: 80, w: 60, h: 60, text: "RUN" });
  const it = addGaItem(p, door.id, { kind: "device", x: 100, y: 100, w: 22, h: 22, refs: [l.id] });
  const at = () => {
    const v = panel3d(p)!;
    return { v, b: v.blocks.find((b) => b.id === it.id)!, label: v.blocks.find((b) => b.kind === "label") };
  };
  return { p, dev, at };
}

describe("E127: a door device stands proud by its own depth; the door is 2 mm thick", () => {
  test("a 22 mm lamp 13 mm in front of the door's face, its body behind it from its inside face", () => {
    const { v, b } = lampOnDoor().at();
    expect(v.door!.t).toBe(2);
    expect(b.z).toEqual([v.d - 45, v.d + 2 + 13]);
    expect(PROUD.lamp).toBe(13);
  });
  test("its device's own, where it says one; over a label plate, from the plate's face", () => {
    const { p, dev, at } = lampOnDoor(true);
    updateProjectDevice(p, dev.id, { proud: 21 });
    const { v, b, label } = at();
    expect(label!.z).toEqual([v.d + 2, v.d + 3.5]);
    expect(b.z[1]).toBe(v.d + 3.5 + 21);
    expect(parseProject(JSON.parse(JSON.stringify(p))).devices![0]!.proud).toBe(21);
    expect(() => updateProjectDevice(p, dev.id, { proud: -2 })).toThrow();
    updateProjectDevice(p, dev.id, { proud: undefined });
    expect(at().b.z[1]).toBe(v.d + 3.5 + 13);
  });
  test("the door's thickness is one of the panel's figures, 2 mm to start", () => {
    const { p, at } = lampOnDoor();
    expect(LAYOUT_RULES.doorThickness).toBe(2);
    setLayoutRules(p, { doorThickness: 1.5 });
    expect(at().v.door!.t).toBe(1.5);
    expect(layoutRules(parseProject(JSON.parse(JSON.stringify(p)))).doorThickness).toBe(1.5);
    expect(() => setLayoutRules(p, { doorThickness: 0 })).toThrow();
    expect(ruleOfThumbRows(p).find((r) => r.id === "doorThickness")).toMatchObject({ label: "Door thickness", value: "1.5", editor: { kind: "number", unit: "mm" } });
  });
});

describe("E126: the door's front hides what's behind it; plates stand on the door", () => {
  test("a plate is on the door's face at its thickness, not in its sheet", () => {
    const { v, label } = lampOnDoor(true).at();
    expect(label!.z[0]).toBe(v.d + v.door!.t);
    expect(label!.z[1] - label!.z[0]).toBe(1.5);
  });
  test("KS-01: nothing on the door's front starts inside the door's sheet", () => {
    const v = panel3d(buildKs01(null).project)!;
    const face = v.d + v.door!.t;
    for (const b of v.blocks.filter((x) => x.door && x.z[0] >= v.d && (x.kind === "label" || x.kind === "handle"))) expect(b.z[0]).toBeGreaterThanOrEqual(face);
  });
  test("at full the walls and the door are solid, and write where they are; under that they're seen through", () => {
    expect(wallLook(1)).toEqual({ opacity: 1, transparent: false, depthWrite: true });
    expect(wallLook(0.95)).toEqual({ opacity: 0.95, transparent: true, depthWrite: false });
  });
});

describe("E87: the 3D view keeps its camera when the layout changes", () => {
  const s = src("scene3d.ts");
  test("the camera is set when the view opens and by Reset view, and never as the panel is drawn again", () => {
    expect(s.match(/camera\.position\.set\(/g)!.length).toBe(1);
    expect(s).toContain("if (first) this.lookFrom(this.from ?? startLook(m, this.camera.aspect));");
    expect(src("components/Panel3dWindow.svelte")).toContain(">Reset view</button>");
    expect(startLook({ w: 900, h: 1040, d: 250 }).at).toEqual([0, 0, 0]);
  });
  test("a change to the panel gives the same scene a new model: the scene's made once", () => {
    const w = src("components/Panel3dWindow.svelte");
    expect(w.match(/PanelScene\.load\(/g)!.length).toBe(1);
    expect(w).toContain("if (model) scene?.set(model);");
  });
});

describe("E129: the 3D view can be tiled", () => {
  test("it's one of the windows that go in a tile, and 3D… on Panel's bar opens and closes it", () => {
    const d = src("docking.svelte.ts");
    // One of the dockable windows (the Terminals window after it since v0.9 E400).
    expect(d).toMatch(/DOCKABLE = \[[^\]]*"view3d"[^\]]*\] as const/);
    expect(d).toContain('view3d: "Panel in 3D",');
    const e = src("components/EditorView.svelte");
    // Through `toggle3d` since v0.9 E539, which lets a rail's framing go before it opens.
    expect(e).toContain("onclick={toggle3d}");
    expect(e).toContain('toggle("view3d");');
    expect(e).toContain('{:else if name === "view3d"}');
  });
});
