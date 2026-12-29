// KS-01's network concept (v0.9.x15 PR 10): the network board's kitchen sink as KS-01's network, a case for each thing to
// check on the concept (v0.9 E661 to E677), every name generic (R45). Its expected results, as `ksnet.ts` sets them out.
import { describe, expect, test } from "bun:test";
import { AvoidLib } from "libavoid-js";
import { checkProject } from "../core/checks";
import type { Network, PlantItem } from "../core/model";
import { bridgeable, busLoads, dropOn, dropRefusal, kindCounts, lanTree, linkUpKind, plugNodeOf, topology, type PlugNode } from "../core/nettopo";
import { setTagList } from "../core/runs";
import { updateProjectDevice } from "../core/ops";
import { parseProject } from "../core/validate";
import { buildKs01 } from "./ks01";

await AvoidLib.load();
const { project: p, plant } = buildKs01(AvoidLib.getInstance());
const net = (name: string): Network => p.networks!.find((n) => n.name === name)!;
const site = net("Site LAN");
const boxOf = (ks: PlugNode[], id: string): (PlugNode & { kind: "box" }) | undefined => {
  for (const k of ks) {
    if (k.kind !== "box") continue;
    if (k.item.id === id) return k;
    const f = boxOf(k.kids, id);
    if (f) return f;
  }
  return undefined;
};
const counts = (it: PlantItem) => kindCounts(p, it, boxOf(lanTree(p, site).top, it.id)).map((c) => `${c.used} of ${c.total} ${c.label}`);
const fresh = () => parseProject(JSON.parse(JSON.stringify(p)));

describe("KS-01's network concept: Site LAN", () => {
  test("two uplinks, two used: the controller straight in and the floor switch", () => {
    const lt = lanTree(p, site);
    expect([lt.links, lt.uplinks]).toEqual([2, 2]);
    expect(lt.top.filter((k) => k.kind === "box").map((k) => (k as { item: PlantItem }).item.id)).toContain(plant.nsFloorSwitch!.id);
  });
  test("the floor switch: its link up, eight boxes, RC-01 and its ring back, the room controllers' chain; fibre to media converter A", () => {
    expect(counts(plant.nsFloorSwitch!)).toEqual(["11 of 16 Ethernet", "1 of 2 Fibre"]);
  });
  test("media converter A links up by fibre, worked out; B by its Ethernet, picked (v0.9 E663)", () => {
    expect(linkUpKind(p, plant.nsMediaA!)).toBe("fibre");
    expect(counts(plant.nsMediaA!)).toEqual(["1 of 1 Ethernet", "1 of 1 Fibre"]);
    expect(counts(plant.nsMediaB!)).toEqual(["1 of 1 Ethernet", "0 of 1 Fibre"]);
  });
  test("the plant room switch short by design: six of its five Ethernet, its link up among them", () => {
    expect(counts(plant.nsPlantRoomSwitch!)).toEqual(["6 of 5 Ethernet"]);
    expect(lanTree(p, site).short.map((s) => `${s.item.description}: ${s.by} ${s.kind}`)).toContain("Plant room switch, five ports: 1 Ethernet");
  });
  test("the energy gateway: its link up and the display on bridged ports, Meter LAN off ETH1 alone; nothing said", () => {
    expect(counts(plant.nsEnergyGateway!)).toEqual(["3 of 4 Ethernet"]);
    expect(bridgeable(p, plant.nsEnergyGateway!)).toEqual(["ETH2", "ETH3", "ETH4"]);
    expect(lanTree(p, site).bridging).toEqual([]);
  });
  test("its ETH3 and ETH4 unticked: a switch is wanted; a second LAN off it: they'd be one LAN (Check's two findings)", () => {
    const q = fresh();
    const egw = q.plant.find((x) => x.id === plant.nsEnergyGateway!.id)!;
    updateProjectDevice(q, egw.device!, { bridges: ["ETH2"] });
    const said = checkProject(q).map((f) => f.message);
    expect(said).toContain("Energy gateway, four Ethernet: 1 plugged straight in, its ports bridged only ETH2: a switch is wanted");
  });
  test("RC-01 to RC-03: a chain of 3 of their device's 20, closed back by RSTP, a ring of 4 of the floor switch's 50", () => {
    expect(plugNodeOf(p, site, plant.nsRc1!.id)).toMatchObject({ chain: 3, chainMost: 20, ring: { n: 4, most: 50 } });
  });
  test("RC-04 dropped on RC-03: a chain of 4, a ring of 5; the lighting server, one port, refuses a drop", () => {
    const q = fresh();
    const s = q.networks!.find((n) => n.name === "Site LAN")!;
    expect(dropRefusal(q, { kind: "item", id: plant.nsRc4!.id }, { kind: "equip", id: plant.nsRc3!.id })).toBe("");
    dropOn(q, { kind: "item", id: plant.nsRc4!.id }, { kind: "equip", id: plant.nsRc3!.id });
    expect(plugNodeOf(q, s, plant.nsRc1!.id)).toMatchObject({ chain: 4, ring: { n: 5, most: 50 } });
  });
  test("six room controllers as a set, daisy-chained off the floor switch: a chain of 6 of their device's 20", () => {
    const k = boxOf(lanTree(p, site).top, plant.nsFloorSwitch!.id)!.kids.find((x) => x.kind === "set")!;
    expect([k.chain, k.chainMost]).toEqual([6, 20]);
  });
});

describe("KS-01's network concept: off the BACnet router", () => {
  test("LAN 1 its own LAN: three straight into its one port, two short", () => {
    const lt = lanTree(p, net("LAN 1"));
    expect([lt.links, lt.uplinks]).toEqual([3, 1]);
  });
  test("MS/TP 1 to 3 in a row; their loads in unit loads, a half-unit-load set and one device set to half", () => {
    expect(["MS/TP 1", "MS/TP 2", "MS/TP 3"].map((n) => busLoads(p, net(n))?.said)).toEqual(["8.5 of 32 UL", "21 of 32 UL", "5.5 of 32 UL"]);
  });
  test("MS/TP 2's set by ranges: VAV-S-[1|2]-[01..10], twenty tags (v0.9 E671)", () => {
    const st = net("MS/TP 2").sets![0]!;
    expect(st.pattern).toBe("VAV-S-[1|2]-[01..10]");
    const tags = setTagList(st);
    expect([tags.length, tags[0], tags[10], tags[19]]).toEqual([20, "VAV-S-1-01", "VAV-S-2-01", "VAV-S-2-10"]);
  });
  test("a thing named before it's tagged: the air quality sensor, by its name (v0.9 E672)", () => {
    expect(plant.nsAirQuality!.tag ?? "").toBe("");
    expect(plant.nsAirQuality!.network).toBe(net("LAN 1").id);
  });
});

describe("KS-01's network concept: buses' loads", () => {
  test("Modbus RTU 1 with a pulse converter on it by its RS-485; M-Bus ten of twenty; DALI twenty-four of sixty-four; KNX over", () => {
    expect(busLoads(p, net("Modbus RTU 1"))?.said).toBe("5 of 32 UL");
    expect(plant.nsPulseConverter!.network).toBe(net("Modbus RTU 1").id);
    expect(busLoads(p, net("M-Bus"))?.said).toBe("10 of 20 UL");
    expect(busLoads(p, net("DALI 1"))).toMatchObject({ said: "24 of 64 addresses", over: false });
    expect(busLoads(p, net("KNX 1"))).toMatchObject({ said: "66 of 64 devices", over: true });
  });
});

describe("KS-01's network concept: to add", () => {
  test("a switch and a patch point with no interfaces loose; a Modbus drive refused on a BACnet bus, saying why", () => {
    const loose = topology(p).loose.map((k) => (k as { item: PlantItem }).item.id);
    expect(loose).toEqual(expect.arrayContaining([plant.nsLooseSwitch!.id, plant.nsLoosePatch!.id]));
    expect(plant.nsLooseSwitch!.ports ?? []).toEqual([]);
    expect(dropRefusal(p, { kind: "item", id: plant.nsDrive2!.id }, { kind: "net", id: net("MS/TP 3").id })).toBe("Drive, extract fan speaks Modbus RTU, not BACnet MS/TP");
  });
});
