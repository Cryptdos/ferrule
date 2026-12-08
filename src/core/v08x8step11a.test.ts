/** v0.8.x8 step 11a: snap guides, their switch, a box in Layout, nothing hidden off the plate (E177, E178, E182, E186). */
import { describe, expect, test } from "bun:test";
import { checkProject } from "./checks";
import { drawnGaItems } from "./ga";
import { newProject } from "./model";
import { addElement, addGaItem, addGaPage } from "./ops";
import { snapGuides } from "./snapguides";

describe("E177: one guide each way, to the nearest that matches", () => {
  test("a text dragged past two others lined up with it: one line, to the nearer, ending on it", () => {
    const near = { x: 30, y: 0, w: 10, h: 4 };
    const far = { x: 80, y: 0, w: 10, h: 4 };
    const s = snapGuides({ x: 0, y: 0.3, w: 10, h: 4 }, [far, near], 1, 1);
    const across = s.guides.filter((g) => g.axis === "y");
    expect(across).toHaveLength(1);
    expect(across[0]!.target).toEqual(near);
    expect(across[0]!.to).toBe(near.x + near.w / 2);
  });
  test("both ways: lined up level and lined up above one another", () => {
    const s = snapGuides({ x: 0.4, y: 20.2, w: 10, h: 4 }, [{ x: 0, y: 0, w: 10, h: 4 }, { x: 30, y: 20, w: 10, h: 4 }], 1, 1);
    expect(s.guides.map((g) => g.axis).sort()).toEqual(["x", "y"]);
  });
  test("only what's near counts: a match across the sheet draws nothing", () => {
    const s = snapGuides({ x: 0, y: 0, w: 10, h: 4 }, [{ x: 500, y: 0, w: 10, h: 4 }], 1, 1);
    expect(s.guides).toEqual([]);
  });
});

describe("E186: nothing on a layout is hidden by being off its plate", () => {
  test("an item right off the plate is drawn, and Check names it", () => {
    const p = newProject("x");
    const bp = addGaPage(p, "BP", { scale: 5, enclosure: { w: 600, h: 800 }, view: "backplate" });
    const k = addElement(p, p.pages[0]!.id, "coil", [10, 10]);
    const it = addGaItem(p, bp.id, { kind: "device", x: 2000, y: 100, w: 18, h: 80, refs: [k.id] });
    const page = p.pages.find((x) => x.id === bp.id)!;
    expect(drawnGaItems(p, page).some((d) => d.it.id === it.id)).toBe(true);
    expect(checkProject(p).some((f) => / is off the backplate/.test(f.message) && f.ids.includes(it.id))).toBe(true);
  });
});
