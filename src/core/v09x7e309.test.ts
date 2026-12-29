/** v0.9 E309: a network's kind first, then only the protocols that run on it. */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { newProject } from "./model";
import { addNetwork, protocolsFor, updateNetwork } from "./network";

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
  test("its Properties: Kind first, then Protocol, narrowed to the kind (v0.9 E652: rows, the steps before)", () => {
    const v = readFileSync(new URL("../web/components/NetProps.svelte", import.meta.url), "utf8");
    expect(v.indexOf('{ id: "kind", category: "Network", label: "Kind"')).toBeLessThan(v.indexOf('id: "protocol", category: "Network", label: "Protocol"'));
    // *Leaves from* since v0.9 E675 (*Interface*, E643; *Port* before).
    expect(v.indexOf('id: "protocol", category: "Network", label: "Protocol"')).toBeLessThan(v.indexOf('label: "Leaves from",'));
    expect(v).toContain("...PROTOCOLS.filter((p) => protocolsFor(net.kind).includes(p) || p === net.protocol)");
    const s = readFileSync(new URL("../web/components/ProtocolSelect.svelte", import.meta.url), "utf8");
    expect(s).toContain("const offered = $derived(only ? PROTOCOLS.filter((p) => only.includes(p) || p === value) : PROTOCOLS);");
  });
});
