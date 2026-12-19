/** v0.9.x6 PR 3: what's screwed to a side, the top or the bottom is in the build pack (E222): by where it is, not its device's ticks. */
import { describe, expect, test } from "bun:test";
import { buildKs01 } from "../bench/ks01";
import { buildPack, marksOf, outlinesOf, piecesOf } from "./buildpack";
import { checkProject } from "./checks";
import type { Mounting } from "./devices";
import { panelPlates } from "./ga";
import { newProject, type Page, type Project } from "./model";
import { addElement, addGaItem, addPage, addPlant, addProjectDevice, addWall, ensurePanel, setPanelSize, splitPlate } from "./ops";

const face = (p: Project, view: string): Page => p.pages.find((x) => x.surface && x.ga?.view === view)!;
function setUp() {
  const p: Project = newProject("t");
  ensurePanel(p);
  setPanelSize(p, { w: 800, h: 1000, d: 300 });
  return p;
}
/** The backplate split down, and a wall between the two. */
const walled = (p: Project) => {
  splitPlate(p, panelPlates(p)[0]!.id, "down", 400);
  addWall(p, panelPlates(p).map((x) => x.id) as [string, string]);
  return p.pages.find((x) => x.ga?.view === "wall")!;
};
const said = (p: Project, id: string) => checkProject(p).filter((f) => f.ids?.includes(id) && /rail|ticked|screwed|cut-out/i.test(f.message)).map((f) => f.message);
const marks = (p: Project, page: Page, of: string) => piecesOf(p).filter((x) => x.page.id === page.id).flatMap((x) => [...marksOf(p, x).filter((m) => m.of === of).map((m) => m.kind), ...outlinesOf(p, x).filter((o) => o.what.split(" · ")[0] === of).map(() => "outline")]);
const steps = (p: Project, id: string) => buildPack(p).filter((s) => s.items.some((x) => x.id === id && x.heavy)).map((s) => s.title);

describe("v0.9 E222: what's screwed to a side, the top or the bottom", () => {
  test("the review's light and door switch on the top and the left side, each device ticked *Side* alone: marked, fitted, no warning", () => {
    for (const view of ["top", "side-left"]) {
      const p = setUp();
      const on = face(p, view);
      const light = addPlant(p, "E1", "Enclosure light", ["L", "N"], { prefix: "E" });
      light.device = addProjectDevice(p, { name: "Light", maker: "", part: "", kind: "plant", w: 200, h: 40, d: 40, mounting: ["side"], model3d: "light" }).id;
      const sheet = addPage(p, "Controls");
      const sw = addElement(p, sheet.id, "contact", [20, 20], { params: { operatedBy: "position", contact: "nc" } });
      sw.tag = "S1";
      sw.device = addProjectDevice(p, { name: "Door switch", maker: "", part: "", kind: "panelSwitch", w: 30, h: 60, d: 30, mounting: ["side"] }).id;
      const a = addGaItem(p, on.id, { kind: "device", x: 40, y: 40, w: 200, h: 40, refs: [], module: light.id });
      const b = addGaItem(p, on.id, { kind: "device", x: 40, y: 120, w: 30, h: 60, refs: [sw.id] });
      expect([view, marks(p, on, "E1"), marks(p, on, "S1")]).toEqual([view, ["outline"], ["outline"]]);
      expect([steps(p, a.id), steps(p, b.id)]).toEqual([["Screwed down"], ["Screwed down"]]);
      expect([...said(p, a.id), ...said(p, b.id)]).toEqual([]);
    }
  });
  test("nine kinds of mounting on every surface: each marked once, and in one step", () => {
    const kinds: Mounting[][] = [[], ["din"], ["backplate"], ["door"], ["side"], ["din", "backplate"], ["backplate", "side"], ["din", "side"], ["door", "side"]];
    for (const ticks of kinds) {
      const p = setUp();
      const wall = walled(p);
      for (const [i, on] of [panelPlates(p)[0]!, face(p, "side-left"), face(p, "side-right"), face(p, "top"), face(p, "bottom"), wall].entries()) {
        const m = addPlant(p, `U${i + 1}`, "Box", ["L", "N"], { prefix: "U" });
        m.device = addProjectDevice(p, { name: `Box ${i}`, maker: "", part: "", kind: "plant", w: 60, h: 80, d: 40, mounting: ticks }).id;
        const it = addGaItem(p, on.id, { kind: "device", x: 60, y: 60, w: 60, h: 80, refs: [], module: m.id });
        // On the left or right side it goes through, and is asked for its cut-out; anywhere else it's screwed down there.
        const through = on.ga!.view === "side-left" || on.ga!.view === "side-right";
        const at = `${ticks.join("+") || "none"} on ${on.title}`;
        expect([at, marks(p, on, m.tag)]).toEqual([at, through ? ["unset"] : ["outline"]]);
        expect([at, steps(p, it.id).length]).toEqual([at, 1]);
      }
    }
  });
  test("Check says where each is: on the top, on the left side, on an internal wall; one ticked *DIN rail* alone and on none says that anywhere", () => {
    const p = setUp();
    const wall = walled(p);
    const put = (on: Page, tag: string, ticks: Mounting[], more: { y?: number; cutout?: string } = {}) => {
      const m = addPlant(p, tag, "Box", ["L", "N"], { prefix: "U" });
      m.device = addProjectDevice(p, { name: tag, maker: "", part: "", kind: "plant", w: 60, h: 80, d: 40, mounting: ticks, ...(more.cutout ? { cutout: more.cutout } : {}) }).id;
      return said(p, addGaItem(p, on.id, { kind: "device", x: 60, y: more.y ?? 60, w: 60, h: 80, refs: [], module: m.id }).id);
    };
    expect(put(face(p, "top"), "U1", ["door"])).toEqual(["Top: U1 is screwed down on the top, and its device isn't ticked Side"]);
    expect(put(face(p, "bottom"), "U2", ["side"])).toEqual([]);
    expect(put(wall, "U3", ["door"])).toEqual([`${wall.title}: U3 is screwed down on an internal wall, and its device isn't ticked Side`]);
    expect(put(face(p, "side-left"), "U4", ["door"], { cutout: "40 x 60" })).toEqual(["Left side: U4 goes through the left side, and its device isn't ticked Side"]);
    for (const [i, on] of [panelPlates(p)[0]!, face(p, "side-left"), face(p, "top"), wall].entries()) expect(put(on, `U${10 + i}`, ["din"], { y: 160, cutout: on.ga!.view === "side-left" ? "40 x 60" : undefined })).toEqual([`${on.title}: U${10 + i} is DIN rail mounted and on no rail`]);
    addGaItem(p, face(p, "side-right").id, { kind: "rail", x: 20, y: 80, w: 200, h: 35 });
    expect(put(face(p, "side-right"), "U20", ["side"])).toEqual(["Right side: U20 is on a DIN rail on the right side, and its device isn't ticked DIN rail"]);
  });
  test("KS-01: a light and a switch on its top, marked out and fitted, with no finding", () => {
    const p = buildKs01(null).project;
    const top = face(p, "top");
    const on = top.gaItems!.filter((x) => x.kind === "device" && !x.cutout);
    expect(on.length).toBeGreaterThan(0);
    for (const it of on) expect([steps(p, it.id), said(p, it.id)]).toEqual([["Screwed down"], []]);
  });
});
