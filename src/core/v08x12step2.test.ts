/** v0.8.x12 step 2: a network's sets on a sheet, their block, To draw, their trace (E295; the network's own sets since v0.8.x13, E299). */
import { describe, expect, test } from "bun:test";
import { buildKs01 } from "../bench/ks01";
import { networkMembers } from "./addresses";
import { checkProject } from "./checks";
import { localGeometry } from "./symbols";
import { elementTexts } from "./tags";
import { networkChain, updateNetwork } from "./network";
import { blockLines, blockSheets, blockTerminals, placeSetBlock, removeNetSet, setGroups } from "./runs";
import { billOfMaterials } from "./schedules";

const ks = () => buildKs01(null);
const busOf = (p: ReturnType<typeof ks>["project"]) => p.networks!.find((n) => n.name === "Bus with sets")!;
const groupOf = (p: ReturnType<typeof ks>["project"]) => setGroups(p, busOf(p))[0]!;

describe("E295: the Networked Devices block", () => {
  test("OUT and RETURN on a bus with its return in the panel; OUT alone untucked; one Ethernet port on a LAN", () => {
    // A screen's terminal a side since v0.9 E771.
    expect(blockTerminals(false, true)).toEqual(["O+", "O-", "OG", "OS", "R+", "R-", "RG", "RS"]);
    expect(blockTerminals(false, false)).toEqual(["O+", "O-", "OG", "OS"]);
    expect(blockTerminals(true, true)).toEqual(["OE"]);
  });
  test("drawn with the terminals its network has, and its lines", () => {
    const { project, parts } = ks();
    const g = localGeometry(parts.runBlock!, elementTexts(parts.runBlock!, project));
    expect(g.terminals.map((t) => t.name).sort()).toEqual(["O+", "O-", "OG", "OS", "R+", "R-", "RG", "RS"].sort());
    // A line a set since E301 (v0.8.x13), then the network; no addresses since v0.9 E678 (R58).
    expect(blockLines(project, groupOf(project).id)).toEqual(["VAV-S-001 to 006 · 6 · VAV controller", "VAV-S-007 to 010 · 4 · Room sensor", "Bus with sets · Modbus RTU"]);
  });
  test("the tick off takes RETURN and its wires; a LAN keeps one Ethernet port", () => {
    const { project, parts, sheets } = ks();
    const net = busOf(project);
    updateNetwork(project, net.id, { returnInPanel: false });
    expect(parts.runBlock!.params.ret).toBe(false);
    expect(sheets.run.segments.some((s) => [s.from, s.to].some((r) => r[0] === parts.runBlock!.id && r[1].startsWith("R")))).toBe(false);
    // A Modbus RTU network can't be a LAN since v0.9 E53: a LAN protocol picked makes it one.
    updateNetwork(project, net.id, { protocol: "BACnet/IP" });
    expect(net.kind).toBe("lan");
    expect(parts.runBlock!.params.lan).toBe(true);
  });
  test("placed once; its sets removed take the block and its wires", () => {
    const { project, sheets, parts } = ks();
    const net = busOf(project);
    const g = groupOf(project);
    expect(blockSheets(project, g.id)).toEqual([project.pages.indexOf(sheets.run) + 1]);
    expect(() => placeSetBlock(project, sheets.run.id, g.id, [10, 70])).toThrow(/drawn already/);
    for (const s of [...net.sets!]) removeNetSet(project, net.id, s.id);
    expect(sheets.run.elements.some((e) => e.id === parts.runBlock!.id)).toBe(false);
    expect(sheets.run.segments.some((s) => s.from[0] === parts.runBlock!.id || s.to[0] === parts.runBlock!.id)).toBe(false);
  });
});

describe("E295: on the network by its wires", () => {
  test("wired into OUT, the sets are reached after the meter", () => {
    const { project, plant } = ks();
    const ch = networkChain(project, busOf(project));
    expect(ch.drawn).toBe(true);
    expect(ch.devices.map((d) => d.id)).toEqual([plant.busMeter!.id]);
    expect(ch.runs?.map((r) => [r.run, r.at])).toEqual([[groupOf(project).id, 1]]);
  });
  test("OUT's and RETURN's cores are one conductor, one number", () => {
    const { project, parts } = ks();
    const of = (t: string) => project.conductors.find((c) => c.terminals.some((x) => x[0] === parts.runBlock!.id && x[1] === t));
    expect(of("O+")).toBeDefined();
    expect(of("O+")).toBe(of("R+"));
    expect(of("O-")).toBe(of("R-"));
    expect(of("O+")).not.toBe(of("O-"));
  });
  test("its devices on the network, no plant made, nothing on the bill of materials", () => {
    const { project } = ks();
    const net = busOf(project);
    expect(networkMembers(project, net).map((m) => m.item.description)).toEqual(["Bus master, RS-485", "Energy meter, RS-485"]);
    // None for the sets' devices: KS-01's network concept's VAV controllers (v0.9 E661 to E677) are plant of their own.
    expect(project.plant.some((p) => /^VAV-S-0\d\d$/.test(p.tag) || /Room sensor/.test(p.description))).toBe(false);
    expect(billOfMaterials(project).some((r) => /VAV|Room sensor|Run/.test(`${r.item} ${r.part} ${r.tags}`))).toBe(false);
  });
  test("Check: KS-01's sets say nothing", () => {
    const { project } = ks();
    expect(checkProject(project).filter((f) => /VAV-S|Bus with sets/.test(f.message))).toEqual([]);
  });
});
