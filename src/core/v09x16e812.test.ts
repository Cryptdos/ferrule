/** v0.9 E812 (ruled 30 Dec 2026, 21:18): the Supplies window on the grid, a row a conductor. Here, what its cells say and set. */
import { describe, expect, test } from "bun:test";
import { buildCp01 } from "../bench/cp01";
import { EARTH_DIST, newProject, type Project } from "./model";
import { addSupply, addSwitchedLine, conductorsOf } from "./ops";
import { pasteSupplies } from "./supplypaste";
import { SUPPLY_COLS, deleteSupplyRows, fedThrough, readColour, readSystem, readVolts, setSupplyCell, supplyPropSets, supplyProps, supplyRows, supplyText } from "./supplygrid";

const mains = () => { const p = newProject("t"); const s = addSupply(p, { name: "Mains", voltage: 400, system: "3ph-n" }); return { p, s, own: () => conductorsOf(p, s.id) }; };
const says = (p: Project) => supplyRows(p).map((r) => (["supply", "system", "voltage", "role", "name", "tag"] as const).map((c) => supplyText(p, r, c)).join(" | "));

describe("v0.9 E812: Supplies on the grid", () => {
  test("a row a conductor, its supply's own on each; a switched line under what it's from", () => {
    const { p, own } = mains();
    const [l1] = own();
    addSwitchedLine(p, l1!.id, { name: "UL1" });
    expect(says(p)).toEqual([
      "Mains | Three phase AC + N | 400 V | L1 | L1 | 1",
      "Mains | Three phase AC + N | 400 V | from L1 | UL1 | 5",
      "Mains | Three phase AC + N | 400 V | L2 | L2 | 2",
      "Mains | Three phase AC + N | 400 V | L3 | L3 | 3",
      "Mains | Three phase AC + N | 400 V | Neutral | N | 4",
    ]);
    expect(supplyRows(p).map((r) => [r.first, r.depth])).toEqual([[true, 0], [false, 1], [false, 0], [false, 0], [false, 0]]);
  });
  test("what's typed is read: a system, volts, a colour, a size; what isn't is refused, saying what is", () => {
    expect([readSystem("DC"), readSystem("3 phase AC + N"), readSystem("three"), readSystem("1-ph"), readSystem("wye")]).toEqual(["dc", "3ph-n", "3ph", "1ph", undefined]);
    expect([readVolts("24"), readVolts("24 V"), readVolts("230V AC"), readVolts(""), readVolts("lots")]).toEqual([24, 24, 230, 0, undefined]);
    expect([readColour("Brown"), readColour("bn"), readColour("Blue / White"), readColour("BuWh"), readColour("none"), readColour("teal")]).toEqual(["Bn", "Bn", "BuWh", "BuWh", "", undefined]);
    const { p, own } = mains();
    const id = own()[0]!.id;
    setSupplyCell(p, id, "colour", "Brown"); setSupplyCell(p, id, "size", "2.5 mm²"); setSupplyCell(p, id, "tag", "11"); setSupplyCell(p, id, "byName", "Yes");
    expect(own()[0]).toMatchObject({ colour: "Bn", size: "2.5", tag: 11, markWithName: true });
    setSupplyCell(p, id, "byName", "No");
    expect(own()[0]!.markWithName).toBeUndefined();
    expect(() => setSupplyCell(p, id, "colour", "teal")).toThrow("isn't a colour here");
    expect(() => setSupplyCell(p, id, "system", "wye")).toThrow("Single phase AC");
    expect(() => setSupplyCell(p, id, "voltage", "lots")).toThrow("type its volts");
    expect(() => setSupplyCell(p, id, "role", "L2")).toThrow("change the System");
    expect(() => setSupplyCell(p, EARTH_DIST, "name", "PE")).toThrow("built in");
  });
  test("a supply's own set on any of its rows; its system changed, the rows it hasn't now go", () => {
    const { p, s, own } = mains();
    const last = own()[3]!.id;
    setSupplyCell(p, last, "supply", "Incoming"); setSupplyCell(p, last, "voltage", "230 V"); setSupplyCell(p, last, "system", "Single phase AC");
    expect(p.supplies).toEqual([{ ...s, name: "Incoming", voltage: 230, system: "1ph" }]);
    // A name that's still its role's letter goes with its role, where nothing's on it yet; one typed is kept.
    expect(own().map((d) => [d.role, d.name])).toEqual([["line", "L"], ["neutral", "N"]]);
    setSupplyCell(p, own()[1]!.id, "name", "RTN"); setSupplyCell(p, last, "system", "DC");
    expect(own().map((d) => [d.role, d.name])).toEqual([["dc+", "+V"], ["dc0", "RTN"]]);
    setSupplyCell(p, own()[0]!.id, "system", "Single phase AC");
    // One that went with a change made just before it is left, not an error.
    expect(() => setSupplyCell(p, "gone", "name", "x")).not.toThrow();
  });
  test("a switched line's from another line, by its name", () => {
    const { p, own } = mains();
    const u = addSwitchedLine(p, own()[0]!.id, { name: "U1" });
    setSupplyCell(p, u.id, "role", "from L3");
    expect(p.distributions.find((d) => d.id === u.id)).toMatchObject({ from: own()[2]!.id, role: "l3" });
    expect(() => setSupplyCell(p, u.id, "role", "from U1")).toThrow("can't be switched from");
  });
  test("lines pasted past the last row: a new supply a name, its conductors in order", () => {
    const { p } = mains();
    const did = pasteSupplies(p, [
      { supply: "Controls", system: "DC", voltage: "24 V", name: "24V", tag: "100", colour: "Blue" },
      { supply: "Controls", name: "0V", tag: "0", colour: "Blue / White" },
      { supply: "Mains", name: "no" },
      { supply: "" },
    ]);
    expect(says(p).slice(4)).toEqual(["Controls | DC | 24 V | +V | 24V | 100", "Controls | DC | 24 V | 0V | 0V | 0"]);
    expect(p.distributions.slice(-2).map((d) => d.colour)).toEqual(["Bu", "BuWh"]);
    expect(did).toEqual({ made: [p.distributions.at(-2)!.id], here: ["Mains"], left: [] });
  });
  test("rows deleted: a switched line by itself, a supply where all its own are picked, its own never by themselves", () => {
    const { p, own } = mains();
    const u = addSwitchedLine(p, own()[0]!.id, { name: "U1" });
    expect(deleteSupplyRows(p, [u.id, own()[1]!.id])).toEqual({ supplies: 0, lines: 1, bars: 0, kept: ["L2"] });
    expect(own().length).toBe(4);
    expect(deleteSupplyRows(p, own().map((d) => d.id))).toMatchObject({ supplies: 1, lines: 0, kept: [] });
    expect([p.supplies.length, p.distributions.filter((d) => d.id !== EARTH_DIST).length]).toEqual([0, 0]);
  });
  test("the picked one's rows, a stripe kept as its colour's changed", () => {
    const { p, own } = mains();
    const r = supplyRows(p)[0]!;
    expect(supplyProps(p, r, undefined).map((x) => x.label)).toEqual(["Name", "System", "Voltage", "Role", "Name", "Wire number", "Mark with name", "Number by terminal", "Colour", "Stripe", "Size", "Fed through", "Sheets"]);
    setSupplyCell(p, r.id, "colour", "Blue / White");
    const d = own()[0]!;
    expect([supplyPropSets(d, "colour", "Rd"), supplyPropSets(d, "stripe", ""), supplyPropSets(d, "tag", "9")]).toEqual([{ col: "colour", value: "RdWh" }, { col: "colour", value: "Bu" }, { col: "tag", value: "9" }]);
  });
  test("what feeds each, read from the example's drawing", () => {
    const p = buildCp01(null).project;
    const fed = fedThrough(p);
    const said = supplyRows(p).map((r) => `${r.supply.name} ${r.d.name}: ${fed.get(r.id)?.text ?? ""}${fed.get(r.id)?.warn ? ` !${fed.get(r.id)!.warn}` : ""}`);
    expect(said.length).toBe(p.distributions.filter((d) => d.id !== EARTH_DIST).length);
    expect(said.some((x) => /: .+/.test(x))).toBe(true);
    expect(SUPPLY_COLS.map((c) => c.label)).toContain("Fed through");
  });
});
