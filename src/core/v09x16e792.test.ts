/**
 * E792 (ruled 30 Dec 2026, 18:32): Network as one table, a row a network, a box, a device, a set or the controller; its
 * cells what the concept and Details set; the table out to a sheet and back.
 */
import { describe, expect, test } from "bun:test";
import { buildCp01 } from "../bench/cp01";
import { buildCp02 } from "../bench/cp02";
import { buildKs01 } from "../bench/ks01";
import { newProject, clone, type Project } from "./model";
import { layoutOf } from "./gridsheet";
import { copyNetRows, dropNetRows, moveNetRows, netCell, netEditable, netFromEmpty, netOptions, netRows, portsSaid, setNetCell, type NCol, type NRow } from "./nettable";
import { needsReview, networkLayout, networkSheet, networkSheetRows, networkTemplate, reviewNetwork, takeNetwork } from "./netsheet";
import { readXlsx, writeXlsx } from "./xlsx";
import { netDots } from "../web/netdots";

const row = (p: Project, id: string): NRow => netRows(p).find((r) => r.id === id)!;
const text = (p: Project, id: string, ...cs: NCol[]) => cs.map((c) => netCell(p, row(p, id), c).text);
const kinds = (rows: { kind: string }[]) => rows.reduce<Record<string, number>>((a, r) => ({ ...a, [r.kind]: (a[r.kind] ?? 0) + 1 }), {});

/** A site LAN with a switch and a touchscreen on it, and a bus of zone controllers. */
function site() {
  const p = newProject("t");
  const lan = netFromEmpty(p, "", "network", "Site LAN");
  const sw = netFromEmpty(p, lan.slice(2), "type", "Switch");
  setNetCell(p, row(p, sw), "ifs", "8 ethernet + 2 fibre");
  const dev = netFromEmpty(p, lan.slice(2), "name", "Touchscreen");
  setNetCell(p, row(p, dev), "plug", "Switch 1");
  const bus = netFromEmpty(p, "", "network", "Bus 1");
  const set = netFromEmpty(p, bus.slice(2), "tag", "VAV-N-001 to 015");
  return { p, lan, sw, dev, bus, set };
}

describe("E792: the rows and their cells", () => {
  test("typed from the foot: a network by its name, a box by its type, a device by its name, a set by its tags", () => {
    const { p, lan, sw, dev, bus, set } = site();
    expect(netRows(p).map((r) => [r.kind, r.depth])).toEqual([["net", 0], ["equip", 1], ["dev", 2], ["net", 0], ["set", 1]]);
    expect(text(p, lan, "network", "type", "plug", "used")).toEqual(["Site LAN", "Site LAN", "by others", "1 of 1 uplink"]);
    expect(text(p, sw, "type", "name", "plug", "ifs", "used")).toEqual(["Switch", "Switch 1", "Site LAN", "8 × Ethernet, 2 × Fibre", "2 of 8 Ethernet, 0 of 2 Fibre"]);
    expect(text(p, dev, "type", "name", "plug")).toEqual(["Device", "Touchscreen", "Switch 1"]);
    expect(text(p, bus, "type", "count")).toEqual(["Bus", "15"]);
    expect(text(p, set, "type", "tag", "count")).toEqual(["Set", "VAV-N-001 to 015", "15"]);
  });
  test("a row nothing's set on can be made anything; a device that only talks, a box with its name, or a set by How many", () => {
    const { p, bus, dev } = site();
    const blank = netFromEmpty(p, "", "type", "Device");
    expect(netOptions(p, row(p, blank), "type")).toContain("LAN");
    const lan2 = setNetCell(p, row(p, blank), "type", "LAN").row!;
    expect(row(p, lan2).kind).toBe("net");
    expect(netOptions(p, row(p, dev), "type")).not.toContain("LAN");
    const box = setNetCell(p, row(p, dev), "type", "Converter").row!;
    expect(text(p, box, "type", "name", "plug")).toEqual(["Converter", "Touchscreen", "Switch 1"]);
    const one = netFromEmpty(p, bus.slice(2), "tag", "MTR-01");
    const six = setNetCell(p, row(p, one), "count", "6").row!;
    expect(text(p, six, "type", "tag", "count")).toEqual(["Set", "MTR-01 to 06", "6"]);
  });
  test("ports as they're typed; those wired on a sheet stay", () => {
    expect(portsSaid("8 × Ethernet, 2 × Fibre")).toEqual([{ kind: "ethernet", n: 8 }, { kind: "fibre", n: 2 }]);
    expect(portsSaid("RS485 x 2 + 1 m-bus")).toEqual([{ kind: "rs485", n: 2 }, { kind: "mbus", n: 1 }]);
    expect(() => portsSaid("2 × Token ring")).toThrow("Token ring isn't a kind of port");
    const { p, sw } = site();
    setNetCell(p, row(p, sw), "ifs", "5 × Ethernet");
    expect(text(p, sw, "ifs")).toEqual(["5 × Ethernet"]);
    const patch = netFromEmpty(p, row(p, sw).net, "type", "Patch point");
    expect(() => setNetCell(p, row(p, patch), "ifs", "4 × Ethernet")).toThrow("two ports");
    setNetCell(p, row(p, patch), "ifs", "2 × Fibre");
    expect(text(p, patch, "ifs")).toEqual(["2 × Fibre"]);
  });
  test("what a type has no use for says so, and what's another's to say isn't set here", () => {
    const { p, lan, dev, bus, set } = site();
    expect(netCell(p, row(p, lan), "device").dead).toBeDefined();
    expect(netCell(p, row(p, set), "plug").dead).toBe("On a bus they're all on the one cable");
    expect(netEditable(p, row(p, dev), "protocol")).toBe(false);
    expect(netEditable(p, row(p, bus), "used")).toBe(false);
    expect(() => setNetCell(p, row(p, dev), "protocol", "Modbus RTU")).toThrow("The site gives Ethernet");
  });
  test("taken away: a network leaves its things on none; what's plant with IO only comes off its network", () => {
    const { p, dev, bus, set } = site();
    dropNetRows(p, [row(p, bus)]);
    expect(netRows(p).some((r) => r.id === set)).toBe(false);
    expect(dropNetRows(p, [row(p, dev)])).toEqual({ gone: 1, off: 0, kept: 0 });
    const { project: ks } = buildKs01(null);
    const io = netRows(ks).find((r) => r.kind === "dev" && r.net && (ks.plant.find((x) => x.id === r.plant)!.points ?? []).some((q) => q.form !== "comms" && q.pins.length));
    if (io) expect(dropNetRows(ks, [io])).toEqual({ gone: 0, off: 1, kept: 0 });
  });
  test("copied, each its next tag and name free, plugged in the same; moved, their order on their network", () => {
    const { p, sw, dev, bus } = site();
    const [again] = copyNetRows(p, [row(p, dev)]);
    expect(text(p, again!, "name", "plug")).toEqual(["Touchscreen", "Switch 1"]);
    const [box] = copyNetRows(p, [row(p, sw)]);
    expect(text(p, box!, "name", "ifs")).toEqual(["Switch 2", "8 × Ethernet, 2 × Fibre"]);
    const a = netFromEmpty(p, bus.slice(2), "tag", "EM-01");
    const b = netFromEmpty(p, bus.slice(2), "tag", "EM-02");
    const on = () => netRows(p).filter((r) => r.net === bus.slice(2) && r.kind === "dev").map((r) => r.id);
    expect(on()).toEqual([a, b]);
    moveNetRows(p, [row(p, b)], row(p, a));
    expect(on()).toEqual([b, a]);
  });
});

describe("E792: as Properties had it (E652's rows, on the table's cells)", () => {
  test("where a network leaves from: any box with a port of its kind, Draft's once it's wired; asked of a bus, not of a LAN", () => {
    const { project: cp } = buildCp01(null);
    const fans = netRows(cp).find((r) => r.kind === "net" && netCell(cp, r, "network").text === "AHU fans bus")!;
    expect(netCell(cp, fans, "plug").held).toBe("By its wiring on Draft: moved there");
    const { p, lan, bus } = site();
    const conv = netFromEmpty(p, lan.slice(2), "type", "Converter");
    setNetCell(p, row(p, conv), "ifs", "1 × Ethernet, 1 × RS-485");
    expect(netOptions(p, row(p, bus), "plug")).toEqual(["", "Converter 1"]);
    expect(netDots(p, row(p, bus), undefined).plug?.level).toBe("todo");
    setNetCell(p, row(p, bus), "plug", "Converter 1");
    expect(text(p, bus, "plug")).toEqual(["Converter 1 · RS-485"]);
    expect(netDots(p, row(p, bus), undefined).plug).toBeUndefined();
    const own = netFromEmpty(p, "", "type", "LAN");
    expect(netDots(p, row(p, own), undefined).plug).toBeUndefined();
  });
  test("a converter with two ports it could link by says which, else it's worked out; a device's ports are the device's", () => {
    const { p, lan } = site();
    const conv = netFromEmpty(p, lan.slice(2), "type", "Converter");
    expect(netCell(p, row(p, conv), "up").dead).toBeDefined();
    setNetCell(p, row(p, conv), "ifs", "1 × Ethernet, 1 × Fibre");
    expect(netOptions(p, row(p, conv), "up")).toEqual(["", "ETH1", "SFP1"]);
    setNetCell(p, row(p, conv), "up", "SFP1");
    expect(text(p, conv, "up")).toEqual(["SFP1"]);
    const { project: ks } = buildKs01(null);
    const boxed = netRows(ks).find((r) => r.kind === "equip" && netCell(ks, r, "ifs").held)!;
    expect(() => setNetCell(ks, boxed, "ifs", "99 × Ethernet")).toThrow("set in Devices");
  });
});

describe("E792: out to a sheet and back", () => {
  test("an export of any project comes straight back the same", () => {
    for (const p of [site().p, buildCp02(null).project, buildKs01(null).project]) {
      const l = networkLayout(readXlsx(writeXlsx([networkSheet(p)])))!;
      expect(kinds(reviewNetwork(p, l.lines, { whole: true }).rows)).toEqual({ same: netRows(p).length });
    }
  });
  test("into an empty project it gives the same sheet, whatever order its rows are in", () => {
    const { p } = site();
    const rows = networkSheetRows(p);
    for (const list of [rows.slice(1), rows.slice(1).reverse()]) {
      const q = newProject("q");
      const l = networkLayout([rows[0]!, ...list])!;
      const r = reviewNetwork(q, l.lines);
      expect(kinds(r.rows)).toEqual({ add: 5 });
      takeNetwork(q, r.rows, l.lines, {}, () => true);
      expect(networkSheetRows(q).slice(1).sort()).toEqual(rows.slice(1).sort());
    }
  });
  test("a changed cell is a change, said; an empty one leaves what's there; what's not in it is offered to go", () => {
    const { p } = site();
    const l = networkLayout([["Network", "Type", "Name", "Tag", "How many", "Plugged into"], ["Bus 1", "Set", "", "VAV-N-001 to 015", "20", ""], ["Site LAN", "Widget", "Odd", "", "", ""]])!;
    const r = reviewNetwork(p, l.lines, { whole: true });
    expect(kinds(r.rows)).toEqual({ change: 1, problem: 1, gone: 4 });
    expect(r.rows.find((x) => x.cells.type === "Widget")!.bad!.type!.says).toContain("Widget isn't a type");
    expect(needsReview(p, l.lines)).toBe(true);
    const before = clone(p);
    const named = networkLayout([["Network", "Name", "Plugged into"], ["Site LAN", "Touchscreen", "Site LAN"]])!;
    const c = reviewNetwork(p, named.lines);
    expect(c.rows.map((x) => [x.kind, x.what])).toEqual([["change", "Plugged into Switch 1 → Site LAN"]]);
    expect(p).toEqual(before);
    takeNetwork(p, c.rows, named.lines, {}, () => true);
    expect(netRows(p).map((x) => x.depth)).toEqual([0, 1, 1, 0, 1]);
  });
  test("its template's examples are never taken; a sheet of points is Equipment's", () => {
    const t = layoutOf(networkTemplate()[0]!.rows);
    expect(t.kind === "network" && [t.lines.length, t.examples]).toEqual([0, 6]);
    expect(networkLayout([["Tag", "Point", "IO type", "Network"], ["EF-01", "Comms", "COMMS", "Bus 1"]])).toBeUndefined();
  });
});
