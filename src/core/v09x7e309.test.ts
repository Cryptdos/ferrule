/** v0.9 E309: a network's kind first, then only the protocols that run on it. */
import { describe, expect, test } from "bun:test";
import { newProject } from "./model";
import { addNetwork, protocolsFor, updateNetwork } from "./network";
import { NET_COLS, netOptions, netRows } from "./nettable";

describe("E309: the kind, then the protocols that run on it", () => {
  test("kindsFor read the other way: KNX on both, M-Bus on a bus only", () => {
    expect(protocolsFor("lan")).toEqual(["BACnet/IP", "Modbus TCP", "KNX", "OPC UA", "MQTT"]);
    expect(protocolsFor("bus")).toEqual(["BACnet MS/TP", "Modbus RTU", "M-Bus", "KNX", "DALI", "LonWorks"]);
  });
  test("the kind changed to one its protocol doesn't run on clears the protocol; one it runs on keeps it", () => {
    const p = newProject("t");
    const n = addNetwork(p, "lan", "BACnet/IP");
    updateNetwork(p, n.id, { kind: "bus" });
    expect(n.kind).toBe("bus");
    expect(n.protocol).toBe("");
    updateNetwork(p, n.id, { protocol: "KNX" });
    updateNetwork(p, n.id, { kind: "lan" });
    expect(n.protocol).toBe("KNX");
    updateNetwork(p, n.id, { protocol: "Our own" });
    updateNetwork(p, n.id, { kind: "bus" });
    expect(n.protocol).toBe("Our own");
  });
  test("its row: *Type*, then *Protocol*, narrowed to the kind (v0.9 E792: one table, its Properties the same lines)", () => {
    expect(NET_COLS.findIndex((c) => c.key === "type")).toBeLessThan(NET_COLS.findIndex((c) => c.key === "protocol"));
    const p = newProject("t");
    addNetwork(p, "bus", "Modbus RTU");
    addNetwork(p, "lan", "");
    const [bus, lan] = netRows(p).filter((r) => r.kind === "net");
    expect(netOptions(p, bus!, "protocol")).toEqual(protocolsFor("bus"));
    expect(netOptions(p, lan!, "protocol").slice(1)).toEqual(protocolsFor("lan"));
  });
});
