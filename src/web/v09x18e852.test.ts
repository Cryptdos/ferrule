/** v0.9 E852, ruled 31 Dec 2026, 15:08: "consistency. Y". One name for one thing. */
import { describe, expect, test } from "bun:test";
import { checkProject, groupOf } from "../core/checks";
import { layoutOf } from "../core/gridsheet";
import { newProject } from "../core/model";
import { networkLayout, networkSheetRows, networkTemplate, reviewNetwork, takeNetwork } from "../core/netsheet";
import { NET_COLS, netRows, setNetCell } from "../core/nettable";
import { addNetwork } from "../core/network";
import { addEquipment } from "../core/equipment";
import { addSupply, updateDistribution } from "../core/ops";
import { PLANT_COLS } from "../core/plantgrid";
import { headed } from "./pastecells";

const site = () => {
  const p = newProject("one name");
  const lan = addNetwork(p, "lan");
  addEquipment(p, "switch");
  const row = () => netRows(p).find((r) => r.kind === "equip")!;
  setNetCell(p, row(), "network", lan.name);
  setNetCell(p, row(), "name", "Switch by the door");
  return p;
};

describe("v0.9 E852: Network's *Name* is *Description*, as Equipment's is", () => {
  test("the table's column, its sheet's heading and its template's", () => {
    expect(NET_COLS.find((c) => c.key === "name")!.label).toBe("Description");
    expect(PLANT_COLS.find((c) => c.key === "description")!.label).toBe("Description");
    expect(NET_COLS.map((c) => c.label)).not.toContain("Name");
    expect(networkSheetRows(site())[0]).toContain("Description");
    expect(networkTemplate()[0]!.rows[0]).toContain("Description");
  });
  test("a sheet exported before it was renamed still comes in, and says the same", () => {
    const p = site();
    const rows = networkSheetRows(p);
    const old = [rows[0]!.map((h) => (h === "Description" ? "Name" : h)), ...rows.slice(1).map((r) => r.map((c) => (c === "Switch by the door" ? "Switch 9" : c)))];
    const l = networkLayout(old)!;
    expect(l.not).toEqual([]);
    const r = reviewNetwork(p, l.lines);
    takeNetwork(p, r.rows, l.lines, {}, () => true);
    expect(networkSheetRows(p).flat()).toContain("Switch 9");
  });
  test("a column copied from one lands in the other, by either name", () => {
    for (const said of ["Description", "Name", "name"]) {
      expect(headed([["Tag", said], ["EF-01", "Extract fan"]], NET_COLS)?.keys).toEqual(["tag", "name"]);
      expect(headed([["Tag", said], ["EF-01", "Extract fan"]], PLANT_COLS)?.keys).toEqual(["tag", "description"]);
      // On its own, over the column it's pasted at.
      expect(headed([[said], ["Extract fan"]], NET_COLS, "name")?.rest).toEqual([["Extract fan"]]);
    }
    // A name of its own comes first: *Name* is another column's nowhere here.
    expect(headed([["Name", "Kind"], ["a", "b"]], [{ key: "n", label: "Name" }, { key: "d", label: "Description", also: ["Name"] }, { key: "k", label: "Kind" }])?.keys).toEqual(["n", "k"]);
  });
  test("*Description* says nothing of whose sheet it is: a list of plant with a network is Equipment's still", () => {
    expect(networkLayout([["Tag", "Description", "Network"], ["EF-01", "Extract fan", "Bus 1"]])).toBeUndefined();
    expect(layoutOf([["Tag", "Name", "Point", "IO type"], ["EF-01", "Extract fan", "Enable", "DO"]])).toMatchObject({ kind: "grid", not: [], lines: [{ cells: { tag: "EF-01", description: "Extract fan" } }] });
  });
});

describe("v0.9 E852: a supply's wire number is never called a tag", () => {
  test("Check says two with one number, in *Supplies and loads*", () => {
    const p = newProject("supplies");
    addSupply(p, { name: "Controls", voltage: 24, conductors: [{ name: "CCT", tag: 3 }, { name: "CCT0", tag: 4 }] });
    addSupply(p, { name: "Smoke", voltage: 24, conductors: [{ name: "SCT", tag: 3 }, { name: "SCT0", tag: 5 }] });
    const f = checkProject(p).filter((x) => /wire number/.test(x.message));
    expect(f.map((x) => [x.level, x.message, groupOf(x)])).toEqual([["error", "Supplies CCT and SCT have the same wire number, 3: every wire on either would be numbered 3", "Supplies and loads"]]);
    expect(() => updateDistribution(p, p.distributions[0]!.id, { tag: 1.5 })).toThrow("A supply's wire number is a whole number, 0 or more");
  });
});
