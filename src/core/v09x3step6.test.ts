import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { newProject, type Project } from "./model";
import { addElement, addGaItem, addGaPage, connect, layStrip, setStripSettings, splitProblem, splitStrip, stripSplitNames } from "./ops";
import { refreshConductors } from "./conductors";
import { levelNumbers, placedStrips, stripNames, stripTerminals } from "./strips";
import { stripsFollowOn } from "./renumber";

/** Strips X0 (six terminals, the first two linked), X1 and X2 (one each), and XT. */
function project(): { p: Project; x0: ReturnType<typeof addElement>[] } {
  const p = newProject("x");
  const pg = p.pages[0]!.id;
  const x0 = [0, 1, 2, 3, 4, 5].map((i) => addElement(p, pg, "terminal", [10 + 4 * i, 40], { params: { strip: "X0" } }));
  addElement(p, pg, "terminal", [60, 40], { params: { strip: "X1" } });
  addElement(p, pg, "terminal", [70, 40], { params: { strip: "X2" } });
  addElement(p, pg, "terminal", [80, 40], { params: { strip: "XT" } });
  connect(p, pg, [x0[0]!.id, "1"], [x0[1]!.id, "1"]);
  refreshConductors(p);
  setStripSettings(p, "X0", { group: true, connection: "screw" });
  return { p, x0 };
}

describe("v0.9 E79: a strip split into two strips", () => {
  test("its names: the next in the run, its own letter after it, and the strips the run moves up", () => {
    const { p } = project();
    expect(stripSplitNames(p, "X0")).toEqual({ next: "X1", taken: true, family: "X0A", moves: [["X2", "X3"], ["X1", "X2"]] });
    expect(stripSplitNames(p, "X2")).toMatchObject({ next: "X3", taken: false, moves: [] });
    expect(stripSplitNames(p, "XT")).toMatchObject({ family: "XTA", taken: false });
  });
  test("refused after the last terminal; a jumper is a strip's since v0.9 E398, so none stops it", () => {
    const { p, x0 } = project();
    expect(splitProblem(p, x0[5]!.id)).toMatch(/last terminal/);
    expect(splitProblem(p, x0[0]!.id)).toBeNull();
  });
  test("in X0's family: the terminals after it go to X0A, numbers kept, its settings copied; nothing else renamed", () => {
    const { p, x0 } = project();
    splitStrip(p, x0[2]!.id, "X0A");
    expect(stripTerminals(p, "X0").map((e) => e.id)).toEqual(x0.slice(0, 3).map((e) => e.id));
    expect(stripTerminals(p, "X0A").map((e) => e.id)).toEqual(x0.slice(3).map((e) => e.id));
    expect(p.strips!.X0A).toEqual(p.strips!.X0);
    expect(stripNames(p).sort()).toEqual(["X0", "X0A", "X1", "X2", "XT"]);
    // Renumber's follow-on keeps it: the first after the split is typed.
    stripsFollowOn(p);
    expect(stripTerminals(p, "X0A")).toHaveLength(3);
  });
  test("renumbered: X0 split makes X1, X1 becomes X2, X2 becomes X3", () => {
    const { p, x0 } = project();
    splitStrip(p, x0[2]!.id, "X1", { renumber: true });
    expect(stripTerminals(p, "X1").map((e) => e.id)).toEqual(x0.slice(3).map((e) => e.id));
    expect(stripTerminals(p, "X2")).toHaveLength(1);
    expect(stripTerminals(p, "X3")).toHaveLength(1);
    expect(stripTerminals(p, "XT")).toHaveLength(1);
  });
  test("a typed name taken is refused; so is a renumber naming another", () => {
    const { p, x0 } = project();
    expect(() => splitStrip(p, x0[2]!.id, "X1")).toThrow(/already/);
    expect(() => splitStrip(p, x0[2]!.id, "X9", { renumber: true })).toThrow(/makes the new strip X1/);
  });
  test("split where it's laid on a rail (v0.9 E397): its numbers after the split come off X0's blocks, which stay where they are", () => {
    const { p, x0 } = project();
    const plate = addGaPage(p, "Backplate", { view: "backplate", scale: 5, enclosure: { w: 600, h: 800 } }).id;
    const rail = addGaItem(p, plate, { kind: "rail", x: 50, y: 100, w: 400, h: 35 });
    layStrip(p, plate, rail.id, "X0", x0.map((e) => e.id));
    const before = placedStrips(p)[0]!.pieces.map((q) => `${q.kind}@${q.at}`);
    splitStrip(p, x0[2]!.id, "X0A");
    const after = placedStrips(p)[0]!;
    expect(after.rs.pieces.map((b) => (b.kind === "block" ? levelNumbers(b.levels[0]!).length : -1))).toEqual([1, 1, 1, 0, 0, 0]);
    expect(after.pieces.map((q) => `${q.kind}@${q.at}`)).toEqual(before);
  });
  test("the interface: Draft's terminal opens the naming window; Layout has no Split here (v0.9 E397)", () => {
    const props = readFileSync(new URL("../web/components/Props.svelte", import.meta.url), "utf8");
    expect(props).toContain("Split strip after this terminal");
    expect(readFileSync(new URL("../web/components/GaProps.svelte", import.meta.url), "utf8")).not.toContain("editor.splitting");
    expect(readFileSync(new URL("../web/components/EditorView.svelte", import.meta.url), "utf8")).toContain("<SplitStripDialog");
    const dlg = readFileSync(new URL("../web/components/SplitStripDialog.svelte", import.meta.url), "utf8");
    expect(dlg).toContain("renumbering the strips after it");
  });
});
