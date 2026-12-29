// v0.9 E421: Duplicate ×n on networks (ruled 23 Dec 2026 18:49): the copies kept each on its own or as a set. Its
// addresses counted on (IP, device instance, device name with {n}), past the network's range with Widen it, and checked
// as each copy was made, went with v0.9 E678 (R58): Duplicate counts tags alone, as on the network board.
import { describe, expect, test } from "bun:test";
import { newProject, type Project } from "./model";
import { addPlant } from "./ops";
import { addNetwork, putOnNetwork } from "./network";
import { addressOf, setAddress, setNetworkSetting } from "./addresses";
import { duplicateAsTagged } from "./design";
import { setTags } from "./runs";
import { copiesAsSet, copiesOnNetwork, netOfCopy } from "./netcopies";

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

describe("v0.9 E421, with v0.9 E678: tags alone", () => {
  test("each on its own: the copies on the network, none of the original's addresses with them", () => {
    const { p, net, id } = rig();
    const it = p.plant.find((x) => x.id === id)!;
    expect(netOfCopy(p, it)?.id).toBe(net);
    const r = duplicateAsTagged(p, [id], [["RC-002"], ["RC-003"]]);
    // A copy starts with what its original holds; its address on the network is dropped (an address held twice).
    expect(r.plant.map((x) => addressOf(x, net))).toEqual([{ ip: "10.10.5.20", instance: "1001", name: "Room controller 1" }, { ip: "10.10.5.20", instance: "1001", name: "Room controller 1" }]);
    copiesOnNetwork(p, p.networks![0]!, r.plant.map((x) => x.id));
    expect(r.plant.map((x) => x.addresses)).toEqual([undefined, undefined]);
    expect(r.plant.map((x) => x.tag)).toEqual(["RC-002", "RC-003"]);
    // The original keeps its own, in its file.
    expect(addressOf(it, net)).toEqual({ ip: "10.10.5.20", instance: "1001", name: "Room controller 1" });
  });
  test("a set: one row on its network, its tags counted on, or named where they don't count by one; no address", () => {
    const { p, id } = rig();
    const it = p.plant.find((x) => x.id === id)!;
    const s = copiesAsSet(p, p.networks![0]!, it, ["RC-002", "RC-003", "RC-004"]);
    expect(setTags(s)).toBe("RC-002 to RC-004");
    expect(s.firstAddress).toBeUndefined();
    expect(p.plant).toHaveLength(1);
    const named = copiesAsSet(p, p.networks![0]!, it, ["RC-010", "RC-012"]);
    expect(named.names).toEqual([{ tag: "RC-010" }, { tag: "RC-012" }]);
  });
  test("the window: no fields counting on, no range said, no copy checked for an address", () => {
    const src = require("node:fs").readFileSync(require("node:path").join(import.meta.dir, "../web/components/DuplicateDialog.svelte"), "utf8") as string;
    expect(src).not.toContain("nfields");
    expect(src).not.toContain("with an address taken");
    expect(src).not.toContain("Widen it to");
    expect(src).toContain("copiesOnNetwork(");
  });
});
