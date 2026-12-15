/** v0.8.x12 step 6: label plates inside the door and on the backplate; Check (E23). */
import { describe, expect, test } from "bun:test";
import { buildKs01 } from "../bench/ks01";
import { plateChecks } from "./checks";
import { viewTakes } from "./ga";
import { newProject } from "./model";
import { addElement, addGaItem, addGaPage, addPage, updateGaItem } from "./ops";
import { plateFixing, plateHoles } from "./plates";

describe("E23: where a plate goes (LA-10 turned)", () => {
  test("a door front, inside a door and a backplate", () => {
    expect(viewTakes("door-front", "label")).toBe(true);
    expect(viewTakes("door-back", "label")).toBe(true);
    expect(viewTakes("backplate", "label")).toBe(true);
    expect(viewTakes("detail", "label")).toBe(false);
  });
  test("inside the door, adhesive only: no holes drawn whatever it's set to", () => {
    const { sheets } = buildKs01(null);
    const rating = sheets.insideDoor.gaItems!.find((x) => x.text?.startsWith("S/N"))!;
    expect(plateFixing(rating, true)).toBe("adhesive");
    expect(plateHoles(rating, true).at).toEqual([]);
  });
});

describe("E23: Check", () => {
  test("inside the door, a plate over a door device's cut-out (CK-92); its Show the plate", () => {
    const { project, sheets } = buildKs01(null);
    const said = plateChecks(project, sheets.insideDoor);
    expect(said).toHaveLength(1);
    expect(said[0]!.message).toMatch(/^Door: inside: LP\d+, inside the door, is over P\d+-\d+'s cut-out$/);
    expect(said[0]!.ids).toEqual([sheets.insideDoor.gaItems!.find((x) => x.text === "OVER A LAMP")!.id]);
  });
  test("set to 4 holes inside the door: said, and still adhesive (CK-93)", () => {
    const { project, sheets } = buildKs01(null);
    const rating = sheets.insideDoor.gaItems!.find((x) => x.text?.startsWith("S/N"))!;
    updateGaItem(project, sheets.insideDoor.id, rating.id, { fixing: "4" });
    expect(plateChecks(project, sheets.insideDoor).some((f) => /is set to 4 holes, but inside the door a plate is adhesive/.test(f.message))).toBe(true);
  });
  test("on a door front, a cut-out off a plate's edge, over a hole, over its symbol (CK-91)", () => {
    const p = newProject("t");
    const sch = addPage(p, "Lamps");
    const lamps = [0, 1, 2].map((i) => addElement(p, sch.id, "lamp", [10 + 10 * i, 20], { label: `L${i}` }));
    const door = addGaPage(p, "Door", { scale: 5, enclosure: { w: 600, h: 400 }, view: "door-front" });
    const plate = addGaItem(p, door.id, { kind: "label", x: 100, y: 100, w: 200, h: 60, text: "PLATE", textMm: 5 });
    updateGaItem(p, door.id, plate.id, { symbol: "warning" });
    // Its middle on the plate, its 22.3 mm cut-out over the top edge.
    addGaItem(p, door.id, { kind: "device", x: 239, y: 92, w: 22, h: 22, refs: [lamps[0]!.id] });
    // Over the right-hand hole (192, 30 on the plate).
    addGaItem(p, door.id, { kind: "device", x: 270, y: 119, w: 22, h: 22, refs: [lamps[1]!.id] });
    // Over the symbol.
    addGaItem(p, door.id, { kind: "device", x: 125, y: 119, w: 22, h: 22, refs: [lamps[2]!.id] });
    const said = plateChecks(p, door).map((f) => f.message);
    expect(said.some((m) => /cut-out runs off LP1's edge/.test(m))).toBe(true);
    expect(said.some((m) => /cut-out is over one of LP1's fixing holes/.test(m))).toBe(true);
    expect(said.some((m) => /cut-out is over LP1's symbol/.test(m))).toBe(true);
  });
});
