// v0.9 E421: Duplicate ×n on networks (ruled 23 Dec 2026 18:49): copying a device on a network counts on its addresses
// (IP, device instance, device name with {n}); the copies kept each on its own or as a set; addresses past the network's
// range said, with Widen it; each copy checked as it's made.
import { describe, expect, test } from "bun:test";
import { newProject, type Project } from "./model";
import { addPlant } from "./ops";
import { addNetwork, putOnNetwork } from "./network";
import { addressOf, setAddress, setNetworkSetting } from "./addresses";
import { duplicateAsTagged } from "./design";
import { setTags } from "./runs";
import { addressCopies, copiesAsSet, copyChecks, copyFields, copyValue, netOfCopy, pastRange, widenSubnet } from "./netcopies";

function rig(ip = "10.10.5.20"): { p: Project; net: string; id: string } {
  const p = newProject("t");
  const net = addNetwork(p, "lan", "BACnet/IP");
  setNetworkSetting(p, net.id, "subnet", "10.10.5.0/24");
  const rc = addPlant(p, "RC-001", "Room controller");
  putOnNetwork(p, [rc.id], net.id);
  setAddress(p, rc.id, net.id, "ip", ip);
  setAddress(p, rc.id, net.id, "instance", "1001");
  setAddress(p, rc.id, net.id, "name", "Room controller 1");
  return { p, net: net.id, id: rc.id };
}

describe("v0.9 E421: its addresses count on", () => {
  test("its IP, its device instance and its device name, from the original's next", () => {
    const { p, id } = rig();
    const it = p.plant.find((x) => x.id === id)!;
    const net = netOfCopy(p, it)!;
    const fs = copyFields(p, net, it);
    expect(fs.map((f) => [f.key, f.from])).toEqual([
      ["ip", "10.10.5.21"],
      ["instance", "1002"],
      ["name", "Room controller 2"],
    ]);
    expect([0, 1, 11].map((k) => fs.map((f) => copyValue(f, k)))).toEqual([
      ["10.10.5.21", "1002", "Room controller 2"],
      ["10.10.5.22", "1003", "Room controller 3"],
      ["10.10.5.32", "1013", "Room controller 13"],
    ]);
    // A name with {n}: its count, from 1.
    expect(copyValue({ key: "name", label: "Device name", kind: "text", from: "Room controller {n}", step: 1 }, 4)).toBe("Room controller 5");
  });
  test("each on its own: the copies made with their addresses, counted on", () => {
    const { p, net, id } = rig();
    const it = p.plant.find((x) => x.id === id)!;
    const fs = copyFields(p, p.networks![0]!, it);
    const r = duplicateAsTagged(p, [id], [["RC-002"], ["RC-003"]]);
    addressCopies(p, p.networks![0]!, r.plant.map((x) => x.id), fs);
    expect(r.plant.map((x) => addressOf(x, net))).toEqual([
      { ip: "10.10.5.21", instance: "1002", name: "Room controller 2" },
      { ip: "10.10.5.22", instance: "1003", name: "Room controller 3" },
    ]);
  });
  test("a set: one row on its network, its tags counted on, or named where they don't count by one", () => {
    const { p, net, id } = rig();
    const it = p.plant.find((x) => x.id === id)!;
    const fs = copyFields(p, p.networks![0]!, it);
    const s = copiesAsSet(p, p.networks![0]!, it, ["RC-002", "RC-003", "RC-004"], fs);
    expect(setTags(s)).toBe("RC-002 to RC-004");
    expect(s.firstAddress).toBe("10.10.5.21");
    expect(p.plant).toHaveLength(1);
    const named = copiesAsSet(p, p.networks![0]!, it, ["RC-010", "RC-012"], fs);
    expect(named.names?.map((n) => n.tag)).toEqual(["RC-010", "RC-012"]);
    void net;
  });
});

describe("v0.9 E421: past the network's range, and checked as made", () => {
  // The board's /23 was a rough example: 10.10.5.x and 10.10.6.x share a /22 (10.10.4.0 to 10.10.7.255), not a /23.
  test("10.10.6.1 to 10.10.6.6 are past the network's 10.10.5.0/24: Widen it to /22", () => {
    const { p, id } = rig("10.10.5.248");
    const it = p.plant.find((x) => x.id === id)!;
    const net = p.networks![0]!;
    const fs = copyFields(p, net, it);
    const past = pastRange(net, fs, 12)!;
    expect(past).toEqual({ said: "10.10.6.1 to 10.10.6.6 are past the network's 10.10.5.0/24", widen: 22 });
    widenSubnet(p, net.id, past.widen!);
    expect(net.settings?.subnet).toBe("10.10.4.0/22");
    expect(pastRange(net, fs, 12)).toBeUndefined();
  });
  test("a copy's instance taken already is said on its row", () => {
    const { p, id } = rig();
    const other = addPlant(p, "AHU-01", "Air handler");
    putOnNetwork(p, [other.id], p.networks![0]!.id);
    setAddress(p, other.id, p.networks![0]!.id, "instance", "1003");
    const it = p.plant.find((x) => x.id === id)!;
    const checks = copyChecks(p, p.networks![0]!, copyFields(p, p.networks![0]!, it), 3);
    expect(checks).toEqual([[], ["device instance 1003 is AHU-01's"], []]);
  });
});
