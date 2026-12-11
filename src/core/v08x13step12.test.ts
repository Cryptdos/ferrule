/** v0.8.x13 step 12: sets sit on their network, the run goes as a level (E299); what a set is, typed (E302). */
import { describe, expect, test } from "bun:test";
import { buildKs01 } from "../bench/ks01";
import { FORMAT_VERSION, newProject } from "./model";
import { addNetwork, networkData, putOnNetwork, setGroupPlaces, updateNetwork } from "./network";
import { addDesignPlant } from "./design";
import { addNetSet, blockLines, moveNetSet, placeSetBlock, setDeviceNames, setGroups } from "./runs";
import { requireSymbol } from "./symbols";

function bus() {
  const p = newProject("t");
  const net = addNetwork(p, "bus", "Modbus RTU");
  const a = addDesignPlant(p);
  const b = addDesignPlant(p);
  putOnNetwork(p, [a.id, b.id], net.id);
  return { p, net, a, b };
}

describe("E299: sets on the network", () => {
  test("the format moves on; the block is Networked Devices", () => {
    expect(FORMAT_VERSION).toBeGreaterThanOrEqual(67);
    expect(requireSymbol("run").name).toBe("Networked Devices");
  });
  test("a set is added at the end of the order; moved as a row, past a set or a device", () => {
    const { p, net } = bus();
    const s1 = addNetSet(p, net.id, { device: "VAV controller", count: 2, tagFrom: "V-1" });
    const s2 = addNetSet(p, net.id, { count: 3 });
    expect(setGroupPlaces(p, net).map((g) => [g.at, g.group.sets.map((s) => s.id)])).toEqual([[2, [s1.id, s2.id]]]);
    // s2 up past s1: they swap, one block still.
    moveNetSet(p, net.id, s2.id, -1);
    expect(setGroups(p, net)[0]!.sets.map((s) => s.id)).toEqual([s2.id, s1.id]);
    // s2 up again, past the second device: two blocks now, parted by it.
    moveNetSet(p, net.id, s2.id, -1);
    expect(setGroupPlaces(p, net).map((g) => [g.at, g.group.sets.length])).toEqual([
      [1, 1],
      [2, 1],
    ]);
    // On the diagram, each where it sits.
    expect(networkData(p).buses[0]!.runs!.map((r) => r.at)).toEqual([1, 2]);
  });
  test("a block placed for a group goes when its group does", () => {
    const { p, net } = bus();
    const s1 = addNetSet(p, net.id, { count: 2, tagFrom: "V-1" });
    addNetSet(p, net.id, { count: 2 });
    moveNetSet(p, net.id, s1.id, -1);
    const groups = setGroups(p, net);
    expect(groups.length).toBe(2);
    const blk = placeSetBlock(p, p.pages[0]!.id, groups[1]!.id, [40, 40]);
    // Brought back together: one group, so the second block goes.
    moveNetSet(p, net.id, s1.id, 1);
    expect(setGroups(p, net).length).toBe(1);
    expect(p.pages[0]!.elements.some((e) => e.id === blk.id)).toBe(false);
  });
  test("the return tick is the network's: the block takes RETURN", () => {
    const { p, net } = bus();
    addNetSet(p, net.id, { count: 2 });
    const blk = placeSetBlock(p, p.pages[0]!.id, setGroups(p, net)[0]!.id, [40, 40]);
    expect(blk.params.ret).toBe(false);
    updateNetwork(p, net.id, { returnInPanel: true });
    expect(blk.params.ret).toBe(true);
    expect(blockLines(p, setGroups(p, net)[0]!.id)[1]).toBe("Networked Devices on Bus 1 · 2 × device");
  });
  test("KS-01: the meter, then its two sets in one block", () => {
    const { project: p } = buildKs01(null);
    const net = p.networks!.find((n) => n.name === "Bus with sets")!;
    expect(net.sets!.map((s) => s.device)).toEqual(["VAV controller", "Room sensor"]);
    expect(setGroupPlaces(p, net).map((g) => [g.at, g.group.sets.length])).toEqual([[1, 2]]);
  });
});

describe("E302: what a set is, typed", () => {
  test("words, offered from the project's other sets; no device needed", () => {
    const { p, net } = bus();
    addNetSet(p, net.id, { device: "Room sensor" });
    addNetSet(p, net.id, { device: "VAV controller" });
    expect(setDeviceNames(p)).toEqual(["Room sensor", "VAV controller"]);
    expect(p.devices ?? []).toEqual([]);
  });
});
