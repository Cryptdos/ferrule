/** v0.8 round one, step 5: label plates and door legends (design-v0.8.md §4). */
import { describe, expect, test } from "bun:test";
import { FORMAT_VERSION, newProject } from "./model";
import { addElement, addGaDim, addGaItem, addGaPage, deleteGaItems, updateGaItem } from "./ops";
import { ENCL, dimLayout, doorHoleCentre, doorDeviceLayout, plateShowsText, plateTag } from "./ga";
import { parseProject } from "./validate";
import { textWidth } from "./textwidth";
import { renumber } from "./renumber";

function door() {
  const p = newProject("t");
  const ga = addGaPage(p, "", { scale: 10, enclosure: { w: 600, h: 800 }, view: "door-front" });
  return { p, ga };
}

describe("v0.8 E1: label plates, a tag each, and no text where it won't fit", () => {
  test("LP1, LP2, LP3; LP2 deleted, the next is LP4; never typed, kept through Renumber and in the file", () => {
    const { p, ga } = door();
    const plate = (x: number) => addGaItem(p, ga.id, { kind: "label", x, y: 50, w: 60, h: 15, text: "DANGER" });
    const [a, b, c] = [plate(50), plate(150), plate(250)];
    expect([a, b, c].map(plateTag)).toEqual(["LP1", "LP2", "LP3"]);
    deleteGaItems(p, ga.id, [b.id]);
    expect(plateTag(plate(350))).toBe("LP4");
    // A copy of a plate (pasted, duplicated) takes the next number too.
    expect(plateTag(addGaItem(p, ga.id, { ...a, id: undefined } as never))).toBe("LP5");
    // Not typed over.
    updateGaItem(p, ga.id, a.id, { plateNo: 9 } as never);
    expect(plateTag(a)).toBe("LP1");
    renumber(p);
    expect(plateTag(a)).toBe("LP1");
    const back = parseProject(JSON.parse(JSON.stringify(p)));
    expect(back.plateTags).toBe(5);
    expect(back.pages.find((pg) => pg.id === ga.id)!.gaItems!.map(plateTag)).toEqual(["LP1", "LP3", "LP4", "LP5"]);
    expect(FORMAT_VERSION).toBeGreaterThanOrEqual(32);
  });

  test("the words where they fit at their engraved height (never under 1.8 mm), else the tag", () => {
    const at = (scale: number, mm: number) => mm / scale / 1.847;
    const small = 1.8 / 1.847;
    const lines = ["DANGER 400 V", "ISOLATE BEFORE OPENING"];
    // A 120 × 25 plate, 5 mm text: on a 1:13.7 door the plate is under 9 mm on paper: its tag.
    expect(plateShowsText(lines, Math.max(small, at(13.7, 5)), at(13.7, 120), at(13.7, 25), textWidth)).toBe(false);
    // On a 1:1 detail the words fit.
    expect(plateShowsText(lines, Math.max(small, at(1, 5)), at(1, 120), at(1, 25), textWidth)).toBe(true);
  });
});

describe("v0.8 E5: a door device's legend above, below, left or right", () => {
  // Rewritten for v0.8 E189: the device is its own size, the legend outside it, the start above (E180).
  test("only the legend moves; the device keeps its size and its centre; above is the start", () => {
    const { p, ga } = door();
    const lamp = addElement(p, p.pages[0]!.id, "lamp", [20, 20]);
    const it = addGaItem(p, ga.id, { kind: "device", x: 100, y: 100, w: 30, h: 40, refs: [lamp.id] });
    const hole = doorHoleCentre(it);
    expect([it.w, it.h]).toEqual([22, 22]);
    for (const side of ["left", "right", "above", "below"] as const) {
      updateGaItem(p, ga.id, it.id, { legend: side === "above" ? undefined : side });
      expect(doorHoleCentre(it)).toEqual(hole);
      expect([it.w, it.h]).toEqual([22, 22]);
      const { hole: h, legend: l } = doorDeviceLayout(it, ["LAMP"]);
      expect(h).toEqual({ x: it.x, y: it.y, w: 22, h: 22 });
      if (side === "left") expect(l.x + l.w).toBeLessThan(h.x);
      if (side === "right") expect(h.x + h.w).toBeLessThan(l.x);
      if (side === "above") expect(l.y + l.h).toBeLessThan(h.y);
      if (side === "below") expect(h.y + h.h).toBeLessThan(l.y);
    }
    updateGaItem(p, ga.id, it.id, { legend: "left" });
    expect(parseProject(JSON.parse(JSON.stringify(p))).pages.find((pg) => pg.id === ga.id)!.gaItems![0]!.legend).toBe("left");
  });
});

describe("v0.8 E5: dimensions measure a door device's hole", () => {
  test("a dimension to a lamp's middle measures its hole's centre, and stays when its legend moves", () => {
    const { p, ga } = door();
    const lamp = addElement(p, p.pages[0]!.id, "lamp", [20, 20]);
    const it = addGaItem(p, ga.id, { kind: "device", x: 100, y: 100, w: 30, h: 40, refs: [lamp.id] });
    const page = p.pages.find((pg) => pg.id === ga.id)!;
    for (const axis of ["h", "v"] as const) {
      const d = addGaDim(p, ga.id, { axis, style: "chain", at: 20, points: [{ v: 0, item: ENCL, edge: "start" }, { v: 0, item: it.id, edge: "mid" }] });
      const read = () => dimLayout(p, page, d).texts.map((t) => t.text);
      const before = read();
      // The lamp is 22 mm (v0.8 E189), placed about the box it was given: its middle 115 still.
      expect(before).toEqual([axis === "h" ? "115" : "120"]);
      for (const side of ["left", "right", "below"] as const) {
        updateGaItem(p, ga.id, it.id, { legend: side });
        expect(read()).toEqual(before);
      }
      updateGaItem(p, ga.id, it.id, { legend: undefined });
    }
  });
});
