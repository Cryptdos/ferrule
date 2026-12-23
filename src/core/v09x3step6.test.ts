import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { newProject, type Project } from "./model";
import { addElement, addJumper, connect, setStripSetup, splitProblem, splitStrip, stripSplitNames, addGaItem, splitGaStrip } from "./ops";
import { refreshConductors } from "./conductors";
import { stripNames, stripTerminals } from "./strips";
import { stripsFollowOn } from "./renumber";

/** Strips X0 (six terminals, the first two jumpered), X1 and X2 (one each), and XT. */
function project(): { p: Project; x0: ReturnType<typeof addElement>[] } {
  const p = newProject("x");
  const pg = p.pages[0]!.id;
  const x0 = [0, 1, 2, 3, 4, 5].map((i) => addElement(p, pg, "terminal", [10 + 4 * i, 40], { params: { strip: "X0" } }));
  addElement(p, pg, "terminal", [60, 40], { params: { strip: "X1" } });
  addElement(p, pg, "terminal", [70, 40], { params: { strip: "X2" } });
  addElement(p, pg, "terminal", [80, 40], { params: { strip: "XT" } });
  connect(p, pg, [x0[0]!.id, "1"], [x0[1]!.id, "1"]);
  refreshConductors(p);
  addJumper(p, [x0[0]!.id, x0[1]!.id]);
  setStripSetup(p, "X0", { clamps: "both", plates: true });
  return { p, x0 };
}

describe("v0.9 E79: a strip split into two strips, never inside a jumpered run", () => {
  test("its names: the next in the run, its own letter after it, and the strips the run moves up", () => {
    const { p } = project();
    expect(stripSplitNames(p, "X0")).toEqual({ next: "X1", taken: true, family: "X0A", moves: [["X2", "X3"], ["X1", "X2"]] });
    expect(stripSplitNames(p, "X2")).toMatchObject({ next: "X3", taken: false, moves: [] });
    expect(stripSplitNames(p, "XT")).toMatchObject({ family: "XTA", taken: false });
  });
  test("refused inside a jumpered run, and after the last terminal; allowed after the run's last", () => {
    const { p, x0 } = project();
    expect(splitProblem(p, x0[0]!.id)).toMatch(/jumpered/);
    expect(splitProblem(p, x0[5]!.id)).toMatch(/last terminal/);
    expect(splitProblem(p, x0[1]!.id)).toBeNull();
  });
  test("in X0's family: the terminals after it go to X0A, numbers kept, ends and markers copied; nothing else renamed", () => {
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
  test("Layout's Split here is the same split, the second part placed as the new strip", () => {
    const { p, x0 } = project();
    const ga = p.pages.length;
    void ga;
    const pg = addGaPage(p);
    const it = addGaItem(p, pg, { kind: "device", x: 10, y: 10, w: 40, h: 40, refs: x0.map((e) => e.id), strip: "X0" });
    const part = splitGaStrip(p, pg, it.id, x0[3]!.id, "X0A");
    expect(part.strip).toBe("X0A");
    expect(part.refs).toEqual(x0.slice(3).map((e) => e.id));
    expect(() => splitGaStrip(p, pg, it.id, x0[1]!.id, "X0B")).toThrow(/jumpered/);
  });
  test("the interface: Draft's terminal and Layout's Split here open the naming window", () => {
    const props = readFileSync(new URL("../web/components/Props.svelte", import.meta.url), "utf8");
    expect(props).toContain("Split strip after this terminal");
    expect(readFileSync(new URL("../web/components/GaProps.svelte", import.meta.url), "utf8")).toContain("editor.splitting = { after: before");
    expect(readFileSync(new URL("../web/components/EditorView.svelte", import.meta.url), "utf8")).toContain("<SplitStripDialog");
    const dlg = readFileSync(new URL("../web/components/SplitStripDialog.svelte", import.meta.url), "utf8");
    expect(dlg).toContain("renumbering the strips after it");
  });
});

describe("v0.9 E74: the strip window after Design's pattern", () => {
  test("devices dragged from its list; a row's ×; jumpers listed with those offered", () => {
    const w = readFileSync(new URL("../web/components/StripWindow.svelte", import.meta.url), "utf8");
    // Its ends and markers are set up in their column only (v0.9 E143).
    expect(w).not.toContain("Drag onto the strip");
    expect(w).toContain("Ends and markers");
    expect(w).toContain("takeOff(r)");
    expect(w).toContain("suggestJumpers(editor.project, name)");
    const d = readFileSync(new URL("../web/components/StripDrawing.svelte", import.meta.url), "utf8");
    // A disconnect's knife is a block line's mark since v0.9 E361 (`knife`).
    for (const k of ["fuseTerminal", "knife", "earthTerminal", "jumper offered"]) expect(d).toContain(k);
  });
});

function addGaPage(p: Project): string {
  const pg = newProject("y").pages[0]!;
  pg.id = "ga1";
  pg.number = p.pages.length + 1;
  pg.ga = { enclosure: { w: 400, h: 500 }, view: "backplate" } as never;
  pg.gaItems = [];
  p.pages.push(pg);
  return pg.id;
}
