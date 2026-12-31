/** v0.9 E812, found 31 Dec 2026: supplies pasted into another project are what they were, by their conductors' roles and not their places. */
import { describe, expect, test } from "bun:test";
import { buildDb01 } from "../bench/db01";
import { SUPPLY_SYSTEMS, newProject, type Project } from "./model";
import { addSupply, addSwitchedLine, conductorsOf } from "./ops";
import { SUPPLY_COLS, setSupplyCell, supplyRows, supplyText, type SCol } from "./supplygrid";
import { pasteSupplies, suppliesPastedSaid } from "./supplypaste";

describe("v0.9 E812: supplies pasted into another project", () => {
  const copyOf = (p: Project, keep: (id: string) => boolean = () => true): Partial<Record<SCol, string>>[] =>
    supplyRows(p).filter((r) => keep(r.supply.name)).map((r) => Object.fromEntries(SUPPLY_COLS.filter((c) => c.key !== "fed" && c.key !== "sheets").map((c) => [c.key, supplyText(p, r, c.key as Exclude<SCol, "fed" | "sheets">)])));
  const said = (p: Project) => copyOf(p).map((l) => Object.values(l).join("|"));
  test("they come out the same: roles, switched lines under theirs, numbers, marks, colours, sizes", () => {
    const every = newProject("t");
    for (const { value } of SUPPLY_SYSTEMS) addSupply(every, { name: `S ${value}`, voltage: 24, system: value });
    for (const s of every.supplies) {
      const [first, second] = conductorsOf(every, s.id);
      const u = addSwitchedLine(every, first!.id, { name: "U", colour: "RdWh", tag: 40 });
      addSwitchedLine(every, u.id, { name: "UU" });
      setSupplyCell(every, first!.id, "name", second!.name === "N" ? "LN" : "X1");
      setSupplyCell(every, second!.id, "size", "2.5");
      setSupplyCell(every, second!.id, "byName", "Yes");
      setSupplyCell(every, second!.id, "byTerminal", "Yes");
    }
    for (const p of [every, buildDb01(null).project]) {
      const to = newProject("t");
      expect(pasteSupplies(to, copyOf(p)).left).toEqual([]);
      expect(said(to)).toEqual(said(p));
    }
  });
  test("a switched line goes under the one it's from, in whatever order they come; one from nothing here is said", () => {
    const p = newProject("t");
    const lines = [
      { supply: "Controls", system: "AC control", voltage: "24 V", role: "from UL", name: "UL2", tag: "9" },
      { supply: "Controls", role: "from CCT", name: "UL", tag: "8", colour: "Red" },
      { supply: "Controls", role: "0V", name: "0V", tag: "4", colour: "Black" },
      { supply: "Controls", role: "+V", name: "CCT", tag: "3", size: "1.0" },
      { supply: "Controls", role: "from L9", name: "LOST" },
    ];
    const did = pasteSupplies(p, lines);
    expect(supplyRows(p).map((r) => [supplyText(p, r, "role"), r.d.name, r.d.tag, r.d.colour ?? "", r.d.size ?? "", r.depth])).toEqual([
      ["+V", "CCT", 3, "", "1.0", 0],
      ["from CCT", "UL", 8, "Rd", "", 1],
      ["from UL", "UL2", 9, "Rd", "", 2],
      ["0V", "0V", 4, "Bk", "", 0],
    ]);
    expect(did.left).toEqual(["LOST: there's no L9 for it to be switched from"]);
  });
  test("one here already is left as it is, and said; the Earth's is passed over; a blank name is the one above's", () => {
    const p = newProject("t");
    const m = addSupply(p, { name: "Mains", voltage: 400, system: "3ph" });
    setSupplyCell(p, conductorsOf(p, m.id)[0]!.id, "size", "10");
    const did = pasteSupplies(p, [
      { supply: "Earth", system: "Built in", role: "Earth", name: "E", colour: "Green-yellow" },
      { supply: "Mains", system: "Single phase AC", voltage: "230 V", role: "Line", name: "L", size: "2.5" },
      { supply: "UPS", system: "Single phase AC", voltage: "230 V", role: "Line", name: "UL" },
      { supply: "", role: "Neutral", name: "UN" },
    ]);
    expect(p.supplies.map((s) => [s.name, s.system, s.voltage])).toEqual([["Mains", "3ph", 400], ["UPS", "1ph", 230]]);
    expect(conductorsOf(p, m.id)[0]!.size).toBe("10");
    expect(conductorsOf(p, p.supplies[1]!.id).map((d) => d.name)).toEqual(["UL", "UN"]);
    expect(suppliesPastedSaid(p, did)).toBe("UPS added. Mains is here already, left as it is");
  });
  test("a whole supply of its own pasted again is a copy under the next name; two conductors' names can change places", () => {
    const p = newProject("t");
    const s = addSupply(p, { name: "Mains", voltage: 230, system: "1ph" });
    addSwitchedLine(p, conductorsOf(p, s.id)[0]!.id, { name: "UL1" });
    expect(suppliesPastedSaid(p, pasteSupplies(p, copyOf(p), true))).toBe("Mains (2) added");
    expect(supplyRows(p).filter((r) => r.supply.name === "Mains (2)").map((r) => r.d.name)).toEqual(["L", "UL1", "N"]);
    // One line of it alone isn't a supply.
    expect(pasteSupplies(p, [copyOf(p)[1]!], true)).toEqual({ made: [], here: ["Mains"], left: [] });
    const q = newProject("t");
    pasteSupplies(q, [{ supply: "S", system: "Three phase AC", role: "L1", name: "L2" }, { supply: "S", role: "L2", name: "L3" }, { supply: "S", role: "L3", name: "L1" }]);
    expect(conductorsOf(q, q.supplies[0]!.id).map((d) => d.name)).toEqual(["L2", "L3", "L1"]);
  });
  test("what can't be read is left at what a new one has, and said once", () => {
    const p = newProject("t");
    const did = pasteSupplies(p, [{ supply: "S", system: "wye", voltage: "lots", role: "Line", name: "L", colour: "teal" }, { supply: "S", role: "+V", name: "x" }]);
    expect(p.supplies.map((s) => [s.name, s.system, s.voltage])).toEqual([["S", "1ph", 0]]);
    expect(did.left.length).toBe(4);
    expect(suppliesPastedSaid(p, did)).toBe("S added. L: wye isn't a system, and 3 more left out");
  });
});
