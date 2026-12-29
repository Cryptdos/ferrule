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
  test("the steps: Kind first, then Protocol, narrowed to the kind; the kind's change opens Protocol again", () => {
    const v = readFileSync(new URL("../web/components/NetworkView.svelte", import.meta.url), "utf8");
    expect(v.indexOf('{ key: "kind", label: "Kind"')).toBeLessThan(v.indexOf('{ key: "protocol", label: "Protocol"'));
    // *Leaves from* since v0.9 E675 (*Interface*, E643; *Port* before).
    expect(v.indexOf('{ key: "protocol", label: "Protocol"')).toBeLessThan(v.indexOf('{ key: "port", label: "Leaves from"'));
    expect(v).toContain('<ProtocolSelect value={net.protocol} only={protocolsFor(net.kind)}');
    const s = readFileSync(new URL("../web/components/ProtocolSelect.svelte", import.meta.url), "utf8");
    expect(s).toContain("const offered = $derived(only ? PROTOCOLS.filter((p) => only.includes(p) || p === value) : PROTOCOLS);");
  });
});
