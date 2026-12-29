// v0.9 E420: networks as a grid (N1's board 2, ruled 23 Dec 2026 18:47, as drawn, with E419's rulings): a row a device,
// grouped by network with its heading's words; From the drawing or Design only; a set one row, opening to a row each;
// Design only marked; the chips' counts. Its addresses in their columns, a clash flagged with the next free, the Check
// chip and the subnet in a heading went with v0.9 E678 (R58): what's typed stays in the file.
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { newProject, type Project } from "./model";
import { addPlant } from "./ops";
import { addNetwork, putOnNetwork } from "./network";
import { setAddress, setNetworkSetting } from "./addresses";
import { addNetSet } from "./runs";
import { deviceCols, gridPasteSheet, netCell, netCounts, netEditable, netGroups, netSub, setNetCell } from "./netgrid";

function rig(): { p: Project; net: string; a: string; b: string } {
  const p = newProject("t");
  const net = addNetwork(p, "lan", "BACnet/IP");
  setNetworkSetting(p, net.id, "subnet", "192.168.30.0/24");
  const a = addPlant(p, "RC-001", "Room controller");
  const b = addPlant(p, "RC-002", "Room controller");
  putOnNetwork(p, [a.id, b.id], net.id);
  setAddress(p, a.id, net.id, "ip", "192.168.30.11");
  setAddress(p, a.id, net.id, "instance", "3011");
  setAddress(p, b.id, net.id, "ip", "192.168.30.12");
  return { p, net: net.id, a: a.id, b: b.id };
}
const rowOf = (p: Project, net: string, plant: string) => netGroups(p).find((g) => g.net.id === net)!.rows.find((r) => r.plant === plant)!;

describe("v0.9 E420: a row a device, grouped by network", () => {
  test("each network its group, headed with its protocol, kind and what it hangs off; its devices a row each", () => {
    const { p, net, a, b } = rig();
    const g = netGroups(p).find((x) => x.net.id === net)!;
    // Its subnet in its heading till v0.9 E678.
    expect(g.sub).toBe("BACnet/IP · LAN · on no port yet");
    expect(netSub(p, g.net)).toBe(g.sub);
    expect(g.rows.map((r) => r.plant)).toEqual([a, b]);
    const r = rowOf(p, net, a);
    // Its name first and strong, its tag after once given (v0.9 E672).
    expect(netCell(p, r, "description")).toEqual({ text: "Room controller", strong: true });
    expect(netCell(p, r, "tag")).toEqual({ text: "RC-001" });
    expect(netCell(p, r, "kind").text).toBe("Device");
  });
  test("no address columns (v0.9 E678): the devices' addresses are kept in the file, shown nowhere", () => {
    const { p, a } = rig();
    // *Name* before *Tag* since v0.9 E672; *Plugged into* in place of *On, at its port* since v0.9 E655.
    expect(deviceCols(p).map((c) => c.label)).toEqual(["Network", "From", "Name", "Tag", "Kind", "Plugged into", "Device"]);
    expect(p.plant.find((x) => x.id === a)!.addresses).toBeDefined();
  });
  test("on it in Design only, till it's wired: its From chip dashed, its place not wired yet; the chips count it", () => {
    const { p, net, a } = rig();
    const r = rowOf(p, net, a);
    expect(netCell(p, r, "from").chip).toEqual({ text: "Design only", dashed: true, title: "On it in Design only, until it's wired on the drawing" });
    // *Plugged into* since v0.9 E655: on it in Design only, in no box, it's straight in.
    expect(netCell(p, r, "on").text).toBe("straight in");
    expect(netCounts(p)).toEqual({ drawing: 0, design: 2 });
  });
  test("a set one row, its tags; opened, a row each", () => {
    const { p, net } = rig();
    addNetSet(p, net, { device: "VAV controller", count: 4, tagFrom: "VAV-S-001", firstAddress: "192.168.30.50" });
    const row = netGroups(p).find((g) => g.net.id === net)!.rows.find((r) => r.kind === "set")!;
    expect(netCell(p, row, "tag").text).toBe("VAV-S-001 to VAV-S-004");
    expect(netCell(p, row, "description").text).toBe("VAV controller · a set of 4");
    expect(netCell(p, row, "kind").text).toBe("Set");
    const open = netGroups(p, new Set([row.id])).find((g) => g.net.id === net)!.rows.filter((r) => r.kind === "setdev");
    expect(open.map((r) => netCell(p, r, "tag").text)).toEqual(["VAV-S-001", "VAV-S-002", "VAV-S-003", "VAV-S-004"]);
  });
});

describe("v0.9 E420: what's edited", () => {
  test("From and Kind aren't edited; a device's tag is, and what it's plugged into (v0.9 E655)", () => {
    const { p, net, a } = rig();
    const r = rowOf(p, net, a);
    expect(netEditable(p, r, "from")).toBe(false);
    expect(netEditable(p, r, "kind")).toBe(false);
    expect(netEditable(p, r, "on")).toBe(true);
    expect(netEditable(p, r, "tag")).toBe(true);
    setNetCell(p, r, "tag", "RC-010");
    expect(p.plant.find((x) => x.id === a)!.tag).toBe("RC-010");
  });
  test("the grid's window: no Check chip, no search by an address, a paste with no Address column", () => {
    const view = readFileSync(join(import.meta.dir, "../web/components/NetworkView.svelte"), "utf8");
    expect(view).not.toContain('gridFilter = "check"');
    expect(view).toContain('gridTab === "devices" ? "Find a device…"');
    const grid = readFileSync(join(import.meta.dir, "../web/components/NetworkGrid.svelte"), "utf8");
    // Read as a sheet with no Address column, made by `gridPasteSheet` since v0.9 E654 (cells into cells, or whole rows).
    expect(grid).toContain("const got = gridPasteSheet(shown, text, at.col as NCol, net.name);");
    expect(gridPasteSheet(["tag", "description"], "RC-001\tRoom controller", "tag", "LAN 1").sheet.split("\n")[0]).toBe("Network,Tag,Description");
    expect(grid).not.toContain("netWrongs");
  });
});
