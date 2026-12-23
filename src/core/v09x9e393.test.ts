import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { newProject, type Project } from "./model";
import { addElement, addPage, connect, cutFor, cutIntoWire, deleteElements, setConductorNumber } from "./ops";
import { routeOf } from "./wires";
import { terminalPoint } from "./symbols";

/** A sheet with a coil near its top, another near its foot, and a line drawn from one down to the other. */
function setUp() {
  const p: Project = newProject("t");
  const page = addPage(p, "Cut in");
  const rail = addElement(p, page.id, "coil", [40, 8]);
  const coil = addElement(p, page.id, "coil", [40, 60]);
  const line = connect(p, page.id, [rail.id, "A2"], [coil.id, "A1"]);
  return { p, page, rail, coil, line };
}
const wiresOn = (p: Project, pageId: string, id: string) => p.pages.find((x) => x.id === pageId)!.segments.filter((s) => s.from[0] === id || s.to[0] === id);

describe("v0.9 E393: a part cut into a wire", () => {
  test("a contact dropped on a line drawn first is cut into it: split where it lands, its ends on the contact's terminals, the piece between gone", () => {
    const { p, page, rail, coil, line } = setUp();
    const at: [number, number] = [40, 24];
    const k = addElement(p, page.id, "contact", at);
    const cut = cutFor(page, k);
    expect(cut).not.toBeNull();
    expect(cut!.seg).toBe(line.id);
    cutIntoWire(p, page.id, k.id, cut!);
    const segs = page.segments;
    expect(segs.find((s) => s.id === line.id)).toBeUndefined();
    const toK = wiresOn(p, page.id, k.id);
    expect(toK).toHaveLength(2);
    // Each end where it was: the top coil's on the contact's top, the bottom coil's on its bottom.
    const top = toK.find((s) => s.from[0] === rail.id || s.to[0] === rail.id)!;
    const bottom = toK.find((s) => s.from[0] === coil.id || s.to[0] === coil.id)!;
    expect([top.from, top.to].find((r) => r[0] === k.id)![1]).toBe("13");
    expect([bottom.from, bottom.to].find((r) => r[0] === k.id)![1]).toBe("14");
    // Nothing runs through the contact any more: the piece between its terminals went.
    const t13 = terminalPoint(k, "13")!;
    const t14 = terminalPoint(k, "14")!;
    for (const s of segs) {
      const pts = routeOf(page, s);
      const mid: [number, number] = [(t13[0] + t14[0]) / 2, (t13[1] + t14[1]) / 2];
      expect(pts.some((q, i) => i < pts.length - 1 && q[0] === mid[0] && pts[i + 1]![0] === mid[0] && Math.min(q[1], pts[i + 1]![1]) < mid[1] && mid[1] < Math.max(q[1], pts[i + 1]![1]))).toBe(false);
    }
  });
  test("as found, before it: a part placed on a wire joined nothing (made to fail first)", () => {
    const { p, page } = setUp();
    const k = addElement(p, page.id, "contact", [40, 24]);
    // Placed alone, nothing is cut: the canvas cuts it in, as one undo with its placing.
    expect(wiresOn(p, page.id, k.id)).toHaveLength(0);
  });
  test("only where two of its terminals are on the wire's run, away from its ends", () => {
    const { page, p } = setUp();
    // Beside the line: nothing to cut.
    expect(cutFor(page, addElement(p, page.id, "contact", [52, 24]))).toBeNull();
    // At its end: one terminal on its run, the other past its end.
    expect(cutFor(page, addElement(p, page.id, "contact", [40, 10]))).toBeNull();
  });
  test("the wire's number stays on the piece it's printed on; the other is numbered as a new wire is; a locked one stays locked", () => {
    const p: Project = newProject("t");
    const page = addPage(p, "Cut in");
    const a = addElement(p, page.id, "coil", [40, 8]);
    const b = addElement(p, page.id, "coil", [40, 60]);
    const line = connect(p, page.id, [a.id, "A2"], [b.id, "A1"]);
    setConductorNumber(p, line.conductor, "77", true);
    // Printed where it was dragged to: near its bottom end.
    line.labelAt = 0.9;
    const k = addElement(p, page.id, "contact", [40, 24]);
    cutIntoWire(p, page.id, k.id, cutFor(page, k)!);
    const toK = wiresOn(p, page.id, k.id);
    const nearB = toK.find((s) => s.from[0] === b.id || s.to[0] === b.id)!;
    const nearA = toK.find((s) => s.from[0] === a.id || s.to[0] === a.id)!;
    const numberOf = (id: string) => p.conductors.find((c) => c.id === id)!;
    expect(numberOf(nearB.conductor).number).toBe("77");
    expect(numberOf(nearB.conductor).locked).toBe(true);
    expect(numberOf(nearA.conductor).number).toBe("");
    expect(numberOf(nearA.conductor).locked).toBeFalsy();
  });
  test("deleting the part deletes the wires joined to it, as it does now", () => {
    const { p, page } = setUp();
    const k = addElement(p, page.id, "contact", [40, 24]);
    cutIntoWire(p, page.id, k.id, cutFor(page, k)!);
    deleteElements(p, page.id, [k.id]);
    expect(wiresOn(p, page.id, k.id)).toHaveLength(0);
  });
  test("in the canvas: a part placed new, or moved with none of its terminals wired; Alt places it as now; carried, the cut shown", () => {
    const c = readFileSync(new URL("../web/components/Canvas.svelte", import.meta.url), "utf8");
    expect(c).toContain('const cut = !held(e, "place-uncut") ? cutFor(pg, made) : null;');
    expect(c).toContain("if (cut) cutIntoWire(p, editor.pageId, id, cut);");
    expect(c).toContain("const cutIn = $derived.by(");
    expect(c).toMatch(/<polyline class="cutwire"/);
    expect(c).toMatch(/<polyline class="cutgap"/);
    const keys = readFileSync(new URL("../web/keys.ts", import.meta.url), "utf8");
    expect(keys).toContain('id: "place-uncut"');
  });
});
