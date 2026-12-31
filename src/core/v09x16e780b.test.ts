import { describe, expect, test } from "bun:test";
import { addController, addModule } from "./controllers";
import { newProject } from "./model";
import { moduleSheets, placeModuleSheets } from "./modulesheets";
import { addPlant, placePlantView } from "./ops";
import { localGeometry } from "./symbols";
import { parseProject } from "./validate";

describe("v0.9 E780: modules with nothing set up on them yet", () => {
  test("a power supply, a host and an adapter with no terminals are placed side by side, and the project's read back", () => {
    const p = newProject("T");
    const c = addController(p, "Panel controller");
    for (const type of ["psu", "host", "adapter", "di"] as const) addModule(p, c.id, { type });
    const [first] = placeModuleSheets(p, moduleSheets(p), 2, 66);
    const boxes = first!.elements.map((e) => {
      const b = localGeometry(e, "").body;
      return { from: e.pos[0] + b.x, to: e.pos[0] + b.x + b.w };
    });
    expect(boxes.length).toBe(3);
    for (const [i, b] of boxes.entries()) {
      expect(b.to - b.from).toBeGreaterThanOrEqual(16);
      if (i) expect(b.from).toBeGreaterThanOrEqual(boxes[i - 1]!.to);
    }
    // Its place wasn't a number, so the file it was saved to couldn't be read.
    expect(() => parseProject(JSON.parse(JSON.stringify(p)))).not.toThrow();
  });
  test("every one's top is where a module's goes, though the first of them are made taller by one drawn after (E752)", () => {
    const p = newProject("T");
    const c = addController(p, "Panel controller");
    for (const type of ["host", "di", "ao"] as const) addModule(p, c.id, { type });
    const views = placeModuleSheets(p, moduleSheets(p), 2, 66).flatMap((pg) => pg.elements.filter((e) => e.symbol === "plant-view"));
    const at = views.map((e) => {
      const b = localGeometry(e, "").body;
      return [e.pos[1] + b.y, b.h];
    });
    expect(at.length).toBe(3);
    // The host's ran over the sheet's frame: it was placed as low a box as it was by itself, then grew up from its foot.
    expect(at.map((x) => x[0])).toEqual([8, 8, 8]);
    expect(new Set(at.map((x) => x[1])).size).toBe(1);
  });
});

describe("a width typed on plant with nothing along its top or bottom", () => {
  test("its box is that wide, its terminals where they were: down its left, its right, or none yet", () => {
    for (const [side, terminals] of [["left", ["1", "2"]], ["right", ["1", "2"]], ["top", []]] as const) {
      const p = newProject("T");
      const it = addPlant(p, "FCU-1", "Fan coil", [...terminals], terminals.length ? { points: [{ name: "Fault", form: "contact", pins: [...terminals] }] } : {});
      const v = placePlantView(p, p.pages[0]!.id, it.id, [40, 30]);
      v.params.side = side;
      const { body: was, terminals: before } = localGeometry(v, "");
      v.params.span = 20;
      const { body: b, terminals: after } = localGeometry(v, "");
      expect([side, b.w]).toEqual([side, 20]);
      expect(after).toEqual(before);
      // It grows away from the side its terminals are on.
      if (side === "right") expect(b.x + b.w).toBe(was.x + was.w);
      else expect(b.x).toBe(was.x);
    }
  });
});
