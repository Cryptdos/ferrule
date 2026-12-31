/** v0.8.x13 step 13: a set on a LAN and Subnet (E300); the block's lines (E301); by others shown (E305). */
import { describe, expect, test } from "bun:test";
import { buildKs01 } from "../bench/ks01";
import { newProject } from "./model";
import { addNetwork, networkData, networkDiagram } from "./network";
import { networkSideChecks, networkFields, setNetworkSetting } from "./addresses";
import { addNetSet, addressAt, blockLines, setGroups } from "./runs";

describe("E300: an IP carries past .254; Subnet on any LAN", () => {
  test("into the part before, .1 on", () => {
    expect(addressAt("10.10.5.250", 4)).toBe("10.10.5.254");
    expect(addressAt("10.10.5.250", 5)).toBe("10.10.6.1");
    expect(addressAt("10.10.5.250", 11)).toBe("10.10.6.7");
    expect(addressAt("192.168.10.21", 3)).toBe("192.168.10.24");
  });
  test("a LAN of a protocol with no Subnet of its own takes one; a bus doesn't", () => {
    expect(networkFields({ protocol: "KNX", kind: "lan" }).map((f) => f.key)).toEqual(["subnet", "settings"]);
    expect(networkFields({ protocol: "KNX", kind: "bus" }).map((f) => f.key)).toEqual(["settings"]);
    expect(networkFields({ protocol: "BACnet/IP", kind: "lan" }).filter((f) => f.key === "subnet").length).toBe(1);
    const p = newProject("t");
    const net = addNetwork(p, "lan", "KNX");
    setNetworkSetting(p, net.id, "subnet", "10.0.0.0/24");
    addNetSet(p, net.id, { device: "Gateway", count: 2, tagFrom: "G-1", firstAddress: "10.0.1.5" });
    // Out of its subnet was Check's till v0.9 E678 (R58).
    expect(networkSideChecks(p, () => undefined)).toEqual([]);
  });
  // A set running past its subnet was Check's (v0.8 E300) till v0.9 E678: KS-01's twelve are quiet on a /24 too.
  test("KS-01's twelve on /22 or /24, Check quiet", () => {
    const { project: p } = buildKs01(null);
    const net = p.networks!.find((n) => n.name === "LAN with a set")!;
    const said = () => networkSideChecks(p, () => undefined).filter((f) => /RC-0|LAN with a set/.test(f.message)).map((f) => f.message);
    expect(said()).toEqual([]);
    setNetworkSetting(p, net.id, "subnet", "10.10.5.0/24");
    expect(said()).toEqual([]);
  });
});

describe("E301: a line a set", () => {
  test("KS-01's block: two lines, one a set, then the network", () => {
    const { project: p } = buildKs01(null);
    const bus = p.networks!.find((n) => n.name === "Bus with sets")!;
    // Each set's addresses after it (*unit 10 to 15*) till v0.9 E678 (R58).
    expect(blockLines(p, setGroups(p, bus)[0]!.id)).toEqual(["VAV-S-001 to 006 · 6 · VAV controller", "VAV-S-007 to 010 · 4 · Room sensor", "Bus with sets · Modbus RTU"]);
  });
  test("every set a line, however many (v0.9 E771: the first seven and how many more before)", () => {
    const p = newProject("t");
    const net = addNetwork(p, "bus", "Modbus RTU");
    for (let i = 0; i < 10; i++) addNetSet(p, net.id, { device: "D", count: 1, tagFrom: `D-${i + 1}` });
    const lines = blockLines(p, setGroups(p, net)[0]!.id);
    expect(lines.length).toBe(11);
    expect(lines[9]).toBe("D-10 · 1 · D");
  });
});

describe("E305: addresses by others shown", () => {
  // Said under the network's name till v0.9 E678 (R58): *by others* is kept in the file, shown nowhere.
  test("the diagram no longer says so under the network's name", () => {
    const { project: p } = buildKs01(null);
    const d = networkDiagram(networkData(p));
    const texts = d.prims.filter((x) => x.t === "text").map((x) => (x as { text: string }).text);
    expect(texts.some((t) => /by others/.test(t))).toBe(false);
  });
  // Till v0.9 E678 (R58) the table's empty address cells said *by others*: the address table went.
  test("the table has no address cells, and nothing says by others", () => {
    const src = require("node:fs").readFileSync(require("node:path").join(import.meta.dir, "../web/components/NetworkView.svelte"), "utf8") as string;
    expect(src).not.toContain("byOthers");
    expect(src).not.toContain("Fill down");
  });
});
