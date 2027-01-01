/** v0.9.x6 PR 2: the bill says what each thing is (E224). */
import { describe, expect, test } from "bun:test";
import { buildKs01 } from "../bench/ks01";
import { deviceRows } from "./devicerows";
import { gaCandidates, kindPlural, panelPlates, partKind, partSays } from "./ga";
import { newProject, type ParamValue, type Project } from "./model";
import { addElement, addGaItem, addPage, addPlant, addProjectDevice, ensurePanel, setPanelSize } from "./ops";
import { billOfMaterials } from "./schedules";

function setUp() {
  const p: Project = newProject("t");
  ensurePanel(p);
  setPanelSize(p, { w: 600, h: 800, d: 250 });
  const sheet = addPage(p, "Power");
  let x = 10;
  const draw = (symbol: string, params: Record<string, ParamValue> = {}) => addElement(p, sheet.id, symbol, [(x += 6), 20], { params });
  const plate = panelPlates(p)[0]!;
  const place = (ref: string) => addGaItem(p, plate.id, { kind: "device", x: 10 + (plate.gaItems ?? []).length * 40, y: 100, w: 18, h: 90, refs: [ref] });
  const bill = () => billOfMaterials(p).map((r) => [r.item, r.quantity]);
  return { p, draw, plate, place, bill };
}

describe("v0.9 E224: the bill says what each thing is", () => {
  test("the review's six: each breaker, RCBO, isolator by its function, its poles and its typed rating, a line for each sort", () => {
    const { p, draw, place, bill } = setUp();
    for (const [fn, poles, rating] of [["rcd", 1, "C32A 30mA"], ["rcd", 1, "C32A 30mA"], ["breaker", 1, "B6A"], ["breaker", 3, "C20A"], ["mpcb", 3, "4 to 6.3A"], ["overload", 3, "2.5 to 4 A"]] as const) place(draw("isolator", { function: fn, poles, rating }).id);
    place(draw("isolator", { function: "isolator", poles: 4, rating: "63A" }).id);
    place(draw("fuse", { rating: "2A" }).id);
    place(draw("isolator", { function: "breaker", poles: 1 }).id);
    expect(bill().sort()).toEqual([
      ["Circuit breaker, 1 pole, B6A (no device picked)", 1],
      // With none typed, it says so (v0.9 E914).
      ["Circuit breaker, 1 pole, rating not set (no device picked)", 1],
      ["Circuit breaker, 3 pole, C20A (no device picked)", 1],
      ["Fuse, 2A (no device picked)", 1],
      ["Isolator, 4 pole, 63A (no device picked)", 1],
      ["Motor protection breaker, 3 pole, 4 to 6.3A (no device picked)", 1],
      ["Overload relay, 3 pole, 2.5 to 4 A (no device picked)", 1],
      ["RCD / RCBO, 1 pole, C32A 30mA (no device picked)", 2],
    ]);
    // Given a device, by its device, as ever.
    const el = p.pages.flatMap((g) => g.elements).find((e) => e.params.rating === "B6A")!;
    el.device = addProjectDevice(p, { name: "MCB 1P B6", maker: "M", part: "X", kind: "mcb", w: 18, h: 90, d: 70 }).id;
    expect(bill()).toContainEqual(["MCB 1P B6", 1]);
  });
  test("door parts, switches and the rest as they're drawn", () => {
    const { p, draw } = setUp();
    const says = (symbol: string, params: Record<string, ParamValue> = {}) => partSays(p, draw(symbol, params));
    expect(says("lamp", { colour: "Gn" })).toBe("Indicator lamp, green");
    expect(says("pushbutton")).toBe("Push button, NO");
    expect(says("pushbutton", { poles: 3, pole1: "no", pole2: "nc", pole3: "no" })).toBe("Push button, 2 NO + NC");
    expect(says("pushbutton", { head: "estop", pole1: "nc" })).toBe("Emergency stop, NC");
    expect(says("selector", { positions: "3" })).toBe("Selector, 3 position");
    expect(says("selector", { positions: "2", head: "key" })).toBe("Selector, 2 position, key");
    expect(says("contact", { contact: "nc", operatedBy: "temperature" })).toBe("Temperature switch, NC");
    expect(says("contact", { contact: "co", operatedBy: "position" })).toBe("Position switch, changeover");
    expect(says("transformer", { rating: "230/24V 100VA" })).toBe("Transformer, 230/24V 100VA");
    expect(says("plug-socket", { ways: 4 })).toBe("Plug and socket, 4 way");
    expect(says("terminal")).toBe("Terminal");
    expect(says("terminal", { function: "earth" })).toBe("Earth terminal");
  });
  test("panel plant by its description, and a panel device with none", () => {
    const { p, plate, bill } = setUp();
    const psu = addPlant(p, "T1", "Power supply", ["L", "N"], { prefix: "T" });
    const bare = addPlant(p, "T2", "", ["L", "N"], { prefix: "T" });
    for (const [i, m] of [psu, bare].entries()) addGaItem(p, plate.id, { kind: "device", x: 20 + i * 80, y: 300, w: 50, h: 90, refs: [], module: m.id });
    expect(bill().sort()).toEqual([["Panel device (no device picked)", 1], ["Power supply (no device picked)", 1]]);
  });
  test("one name in *Place parts…*, Design's *Parts* and the bill: an RCBO is one in each", () => {
    const { p, draw } = setUp();
    const el = draw("isolator", { function: "rcd", poles: 1, rating: "C32A 30mA" });
    const kind = partKind(p, el);
    expect([kind, deviceRows(p).find((r) => r.key === `el:${el.id}`)!.type, gaCandidates(p, (e) => e.tag)[0]!.kind]).toEqual(["RCD / RCBO", "RCD / RCBO", "RCD / RCBO"]);
    expect(kindPlural(kind)).toBe("RCDs and RCBOs");
  });
  test("KS-01: none of the generic sizes' names on the bill, its sheet 39 RCBO named as one", () => {
    const p = buildKs01(null).project;
    expect(billOfMaterials(p).filter((r) => /per pole|\(each\)|\(22 mm\)|Interface|Panel device \(power/.test(r.item))).toEqual([]);
    expect(deviceRows(p).filter((r) => r.type === "RCD / RCBO").length).toBeGreaterThan(0);
    // A handle whose isolator has a device has none of its own to pick.
    expect(billOfMaterials(p).find((r) => / handle$/.test(r.tags))!.item).toBe("Isolator handle, red on yellow, lever");
  });
});
