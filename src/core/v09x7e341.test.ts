/** v0.9.x7 PR 7: trunking over a backplate's cut-off corner isn't warned of (E341). */
import { describe, expect, test } from "bun:test";
import { buildKs01 } from "../bench/ks01";
import { checkProject } from "./checks";
import { panelPlates, plateRect } from "./ga";
import { newProject } from "./model";
import { addGaDevice, addGaItem, ensurePanel, setPanelSize } from "./ops";
import { overCut } from "./plateshape";

const said = (p: Parameters<typeof checkProject>[0]) => checkProject(p).filter((f) => /cut off/.test(f.message)).map((f) => f.message);

describe("v0.9 E341: trunking over a cut-off corner", () => {
  const panel = () => {
    const p = newProject("t");
    ensurePanel(p);
    setPanelSize(p, { w: 600, h: 800, d: 250 });
    const plate = panelPlates(p)[0]!;
    return { p, plate, ...plateRect(plate.ga!, p.panel) };
  };
  test("trunking over each of the four corners isn't asked; a rail or a device there still is", () => {
    const { p, plate, w, h } = panel();
    const runs = [
      { x: 0, y: 0, w: 200, h: 40 },
      { x: w - 40, y: 0, w: 40, h: 200 },
      { x: w - 200, y: h - 40, w: 200, h: 40 },
      { x: 0, y: h - 200, w: 40, h: 200 },
    ];
    for (const r of runs) {
      expect(overCut({ w, h }, r)).toBe(true);
      addGaItem(p, plate.id, { kind: "trunking", ...r });
    }
    expect(said(p)).toEqual([]);
    const other = panel();
    addGaItem(other.p, other.plate.id, { kind: "rail", ...runs[0]!, h: 35 });
    addGaDevice(other.p, other.plate.id, { name: "Cable clamp", tag: "CL8", x: w - 42, y: h - 32, w: 40, h: 30, depth: 30 });
    expect(said(other.p)).toEqual([`${other.plate.title}: a DIN rail is over a corner of the backplate that's cut off`, `${other.plate.title}: CL8 is over a corner of the backplate that's cut off`]);
  });
  test("KS-01: its trunking along C2's foot from its left edge is over the corner, and only CL1 is said", () => {
    const { project: p, ga } = buildKs01(null);
    const c2 = panelPlates(p)[1]!;
    const run = ga.cornerRun!;
    expect(run.kind).toBe("trunking");
    expect((c2.gaItems ?? []).some((it) => it.id === run.id)).toBe(true);
    expect(overCut(plateRect(c2.ga!, p.panel), run)).toBe(true);
    expect(said(p)).toEqual(["Backplate C2: CL1 is over a corner of the backplate that's cut off"]);
  });
});
