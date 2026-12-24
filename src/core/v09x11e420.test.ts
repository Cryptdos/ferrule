// v0.9 E420: networks as a grid (N1's board 2, ruled 23 Dec 2026 18:47, as drawn, with E419's rulings): a row a device,
// grouped by network with its heading's words; From the drawing or Design only; a set one row, opening to a row each;
// its addresses in their columns, a clash flagged with the next free; Design only marked; the chips' counts.
import { describe, expect, test } from "bun:test";
import { newProject, type Project } from "./model";
import { addPlant } from "./ops";
import { addNetwork, putOnNetwork } from "./network";
import { setAddress, setNetworkSetting } from "./addresses";
import { addNetSet } from "./runs";
import { netCell, netCounts, netEditable, netGroups, netSub, netWrongs, setNetCell } from "./netgrid";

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
  test("each network its group, headed with its protocol, kind and subnet; its devices a row each", () => {
    const { p, net, a, b } = rig();
    const g = netGroups(p).find((x) => x.net.id === net)!;
    expect(g.sub).toBe("BACnet/IP · LAN · 192.168.30.0/24 · on no port yet");
    expect(netSub(p, g.net)).toBe(g.sub);
    expect(g.rows.map((r) => r.plant)).toEqual([a, b]);
    const r = rowOf(p, net, a);
    expect(netCell(p, r, "tag")).toEqual({ text: "RC-001", strong: true });
    expect(netCell(p, r, "ip").text).toBe("192.168.30.11");
    expect(netCell(p, r, "instance").text).toBe("3011");
    expect(netCell(p, r, "kind").text).toBe("Device");
  });
  test("on it in Design only, till it's wired: its From chip dashed, its place not wired yet; the chips count it", () => {
    const { p, net, a } = rig();
    const r = rowOf(p, net, a);
    expect(netCell(p, r, "from").chip).toEqual({ text: "Design only", dashed: true, title: "On it in Design only, until it's wired on the drawing" });
    expect(netCell(p, r, "on").text).toBe("not wired yet");
    expect(netCounts(p)).toEqual({ drawing: 0, design: 2, check: 0 });
  });
  test("a set one row, its tags and addresses as ranges; opened, a row each", () => {
    const { p, net } = rig();
    const set = addNetSet(p, net, { device: "VAV controller", count: 4, tagFrom: "VAV-S-001", firstAddress: "192.168.30.50" });
    const row = netGroups(p).find((g) => g.net.id === net)!.rows.find((r) => r.kind === "set")!;
    expect(netCell(p, row, "tag").text).toBe("VAV-S-001 to VAV-S-004");
    expect(netCell(p, row, "description").text).toBe("VAV controller · a set of 4");
    expect(netCell(p, row, "kind").text).toBe("Set");
    expect(netCell(p, row, "ip").text).toBe("192.168.30.50 to 192.168.30.53");
    const open = netGroups(p, new Set([row.id])).find((g) => g.net.id === net)!.rows.filter((r) => r.kind === "setdev");
    expect(open.map((r) => netCell(p, r, "tag").text)).toEqual(["VAV-S-001", "VAV-S-002", "VAV-S-003", "VAV-S-004"]);
    expect(netCell(p, open[2]!, "ip").text).toBe("192.168.30.52");
    // Its first address edited from its row, the rest counting on.
    setNetCell(p, row, "ip", "192.168.30.60");
    expect(set.firstAddress).toBe("192.168.30.60");
  });
});

describe("v0.9 E420: an address that clashes, flagged with the next free", () => {
  test("192.168.30.11 is RC-001's too: the next free offered, Use it putting it right", () => {
    const { p, net, b } = rig();
    const r = rowOf(p, net, b);
    setNetCell(p, r, "ip", "192.168.30.11");
    const c = netCell(p, r, "ip");
    expect(c.wrong).toEqual({ says: "192.168.30.11 is RC-001's too", meant: "192.168.30.12" });
    expect(netWrongs(p, r)).toBe(1);
    expect(netCounts(p).check).toBe(2);
    setNetCell(p, r, "ip", c.wrong!.meant!);
    expect(netCell(p, r, "ip")).toEqual({ text: "192.168.30.12" });
  });
  test("a device instance is the project's: one on another network clashes too", () => {
    const { p, net, b } = rig();
    const other = addNetwork(p, "lan", "BACnet/IP");
    const c = addPlant(p, "AHU-01", "Air handler");
    putOnNetwork(p, [c.id], other.id);
    setAddress(p, c.id, other.id, "instance", "3011");
    expect(netCell(p, rowOf(p, other.id, c.id), "instance").wrong?.says).toBe("3011 is RC-001's too");
    void net;
    void b;
  });
  test("what isn't an address is kept as typed and flagged", () => {
    const { p, net, b } = rig();
    const r = rowOf(p, net, b);
    setNetCell(p, r, "ip", "192.168.30");
    expect(netCell(p, r, "ip").text).toBe("192.168.30");
    expect(netCell(p, r, "ip").wrong).toBeDefined();
  });
  test("From, Kind and On aren't edited; a device's tag and addresses are", () => {
    const { p, net, a } = rig();
    const r = rowOf(p, net, a);
    expect(netEditable(p, r, "from")).toBe(false);
    expect(netEditable(p, r, "kind")).toBe(false);
    expect(netEditable(p, r, "on")).toBe(false);
    expect(netEditable(p, r, "tag")).toBe(true);
    expect(netEditable(p, r, "ip")).toBe(true);
    setNetCell(p, r, "tag", "RC-010");
    expect(p.plant.find((x) => x.id === a)!.tag).toBe("RC-010");
  });
});
