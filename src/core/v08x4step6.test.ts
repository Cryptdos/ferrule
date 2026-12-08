/** v0.8.x4 step 6: snap guides while dragging, and Align keeps a group together on a label plate (E91). */
import { describe, expect, test } from "bun:test";
import { alignGaItems } from "./align";
import { newProject } from "./model";
import { addGaItem, addGaPage } from "./ops";
import { snapGuides } from "./snapguides";

describe("v0.8 E91: snap guides", () => {
  test("an edge or centre line within reach snaps to another's, the nearest winning, and a guide is drawn", () => {
    // A lamp dragged so its centre is 0.7 left of a plate's: it snaps across, one guide down the shared centre.
    const s = snapGuides({ x: 49.3 - 11, y: 10, w: 22, h: 22 }, [{ x: 30, y: 50, w: 40, h: 10 }], 2, 0.5);
    expect(s.dx).toBe(0.5);
    expect(s.dy).toBe(0);
    const v = s.guides.filter((g) => g.axis === "x");
    expect(v.map((g) => g.at)).toContain(50);
    // The guide runs from the middle of one to the middle of the other, ending on it (v0.8 E177).
    expect(v.find((g) => g.at === 50)).toEqual({ axis: "x", at: 50, from: 21, to: 55, target: { x: 30, y: 50, w: 40, h: 10 } });
  });
  test("nothing within reach: no nudge, no guide", () => {
    const s = snapGuides({ x: 0, y: 0, w: 10, h: 10 }, [{ x: 40, y: 40, w: 10, h: 10 }], 2);
    expect(s).toEqual({ dx: 0, dy: 0, guides: [] });
  });
});

describe("v0.8 E91: Align with a label plate clicked last", () => {
  const setup = () => {
    const p = newProject("t");
    const ga = addGaPage(p, "", { scale: 5, enclosure: { w: 600, h: 800 }, view: "door-front" });
    const a = addGaItem(p, ga.id, { kind: "device", x: 100, y: 100, w: 22, h: 22 });
    const b = addGaItem(p, ga.id, { kind: "device", x: 140, y: 100, w: 22, h: 22 });
    const plate = addGaItem(p, ga.id, { kind: "label", x: 200, y: 300, w: 120, h: 15 });
    return { p, ga, a, b, plate };
  };
  test("two lamps then the plate, Align centre: they move as one block, centred on it, keeping their gap", () => {
    const { p, ga, a, b, plate } = setup();
    alignGaItems(p, ga.id, [a.id, b.id, plate.id], "centre");
    const items = p.pages.find((x) => x.id === ga.id)!.gaItems!;
    const [na, nb] = [items.find((i) => i.id === a.id)!, items.find((i) => i.id === b.id)!];
    expect(nb.x - na.x).toBe(40);
    expect((na.x + nb.x + nb.w) / 2).toBe(plate.x + plate.w / 2);
    // The plate stays put; the lamps don't move up or down.
    expect(items.find((i) => i.id === plate.id)!.x).toBe(200);
    expect([na.y, nb.y]).toEqual([100, 100]);
  });
  test("not a plate last, or picked with a box: each lines up on its own, as before", () => {
    const { p, ga, a, b } = setup();
    const c = addGaItem(p, ga.id, { kind: "device", x: 300, y: 100, w: 30, h: 30 });
    alignGaItems(p, ga.id, [a.id, b.id, c.id], "centre");
    const items = p.pages.find((x) => x.id === ga.id)!.gaItems!;
    expect(items.find((i) => i.id === a.id)!.x + 11).toBe(315);
    expect(items.find((i) => i.id === b.id)!.x + 11).toBe(315);
  });
});
