/** v0.7 step 6: Design (design-v0.7.md §4). */
import { describe, expect, test } from "bun:test";
import { newProject, type PinInfo } from "./model";
import { addPlant, addProjectDevice, deviceKeySuits, placePlantView, setDevices, setGroupPort, updatePlant } from "./ops";
import { addNetwork, networkData, putOnNetwork, updateNetwork } from "./network";
import { networkDiagram } from "./networkdraw";
import { PROTOCOL_FIELDS, networkSideChecks, networkCsvRows, networkMembers, networkSchedule, protocolFields, setAddress, setNetworkAddressing, setNetworkSetting } from "./addresses";
import { checkProject } from "./checks";
import { parseProject } from "./validate";
import { POINTS_COLS, pointsSchedule, toCsv } from "./schedules";
import { addDesignPoint, addSystem, allocate, addDesignPlant } from "./design";
import { addController, addModule } from "./controllers";

/** A host with a serial port (COM A) and three meters on a Modbus RTU bus. */
function bus() {
  const p = newProject("t");
  const pins: Record<string, PinInfo> = { "1": { id: "A", group: "COM A" }, "2": { id: "B", group: "COM A" } };
  const host = addPlant(p, "A1", "Controller (host)", ["1", "2"], { pins });
  setGroupPort(p, host.id, "COM A", true);
  const net = addNetwork(p, "bus", "Modbus RTU");
  updateNetwork(p, net.id, { port: { plant: host.id, group: "COM A" } });
  const meters = [1, 2, 3].map((i) => addPlant(p, `EM-0${i}`, `Energy meter ${i}`));
  putOnNetwork(p, meters.map((m) => m.id), net.id);
  return { p, host, net, meters };
}

describe("v0.7 step 6: E22, device addresses and network settings", () => {
  test("each protocol is a row of data: its network fields and its device fields", () => {
    const row = (pr: string) => [protocolFields(pr).network.map((f) => f.label), protocolFields(pr).device.map((f) => f.label)];
    expect(row("BACnet/IP")).toEqual([["Subnet", "Gateway", "UDP port", "BACnet network number", "BBMD address"], ["IP address", "Device instance", "Device name"]]);
    expect(row("BACnet MS/TP")).toEqual([["Baud rate", "BACnet network number", "Max master"], ["MAC address", "Device instance", "Device name"]]);
    expect(row("Modbus TCP")).toEqual([["Subnet", "Gateway", "TCP port"], ["IP address", "Unit id"]]);
    expect(row("Modbus RTU")).toEqual([["Baud rate", "Parity and stop bits"], ["Unit id"]]);
    // M-Bus, KNX and anything typed use Other's.
    expect(row("M-Bus")).toEqual([["Settings"], ["Address"]]);
    expect(protocolFields("Modbus RTU").network[1]!.options).toEqual(["8E1", "8N1", "8N2"]);
    expect(Object.keys(PROTOCOL_FIELDS)).toEqual(["BACnet/IP", "BACnet MS/TP", "Modbus TCP", "Modbus RTU", "Other"]);
  });

  test("a network's members: its port's owner first, each device by its port; an address for each", () => {
    const { p, host, net, meters } = bus();
    expect(networkMembers(p, net).map((m) => [m.item.tag, m.port, m.host])).toEqual([["A1", "COM A", true], ...meters.map((m) => [m.tag, "", false])]);
    setAddress(p, meters[0]!.id, net.id, "unit", "1");
    expect(meters[0]!.addresses).toEqual({ [net.id]: { unit: "1" } });
    setAddress(p, meters[0]!.id, net.id, "unit", "");
    expect(meters[0]!.addresses).toBeUndefined();
    expect(() => setAddress(p, host.id, net.id, "ip", "10.0.0.1")).toThrow();
    // Settings, held in the file (printed in the heading till v0.9 E678, R58).
    setNetworkSetting(p, net.id, "baud", "19200");
    setNetworkSetting(p, net.id, "framing", "8E1");
    expect(net.settings).toEqual({ baud: "19200", framing: "8E1" });
  });

  // Fill down, counting on from the first picked row, went with the address table (v0.9 E678, R58).

  // Duplicates, ranges, the subnet, used elsewhere and how many have none were Check's till v0.9 E678 (ruled 29 Dec 2026,
  // 01:55; R58): what's typed stays in the file, and Check says nothing of it. The host's port is the network side's own.
  test("Check: nothing of addresses; the host's port, what it speaks and takes", () => {
    const { p, net, meters, host } = bus();
    const msgs = () => checkProject(p).map((f) => [f.level, f.message] as const);
    expect(msgs().some(([, m]) => /no address yet/.test(m))).toBe(false);
    setAddress(p, meters[0]!.id, net.id, "unit", "3");
    setAddress(p, meters[1]!.id, net.id, "unit", "3");
    setAddress(p, meters[2]!.id, net.id, "unit", "300");
    setNetworkAddressing(p, net.id, { usedElsewhere: "10 to 20, 3" });
    expect(msgs().some(([, m]) => /unit id|outside 1 to 247|used elsewhere/.test(m))).toBe(false);
    // The host's device: what its port speaks and takes.
    // Of its kind (v0.9 E49: a device suiting Anything is no longer given to a part with a kind).
    const dev = addProjectDevice(p, { name: "Controller", maker: "", part: "", kind: deviceKeySuits(p, `plant:${host.id}`)![0]!, w: 100, h: 90, d: 0, comms: { serial: ["BACnet MS/TP"], busMax: 2 } });
    setDevices(p, [`plant:${host.id}`], dev.id);
    // Named by name, the tag after in brackets once given (v0.9 E672): *A1's* before it.
    expect(msgs()).toContainEqual(["warning", `${net.name} is Modbus RTU, which Controller (host) (A1)'s serial port doesn't speak (BACnet MS/TP)`]);
    expect(msgs()).toContainEqual(["warning", `${net.name} has 3 devices; Controller (host) (A1)'s port takes 2`]);
  });

  // An IP out of its subnet and an instance used twice were Check's till v0.9 E678: the protocol's own rules stay data.
  test("BACnet/IP: the subnet, and a device instance, said nothing of by Check", () => {
    const p = newProject("t");
    const lan = addNetwork(p, "lan", "BACnet/IP");
    const lan2 = addNetwork(p, "lan", "BACnet/IP");
    const a = addPlant(p, "CH-01", "Chiller");
    const b = addPlant(p, "BLR-01", "Boiler");
    putOnNetwork(p, [a.id], lan.id);
    putOnNetwork(p, [b.id], lan2.id);
    setNetworkSetting(p, lan.id, "subnet", "192.168.10.0/24");
    setAddress(p, a.id, lan.id, "ip", "192.168.11.41");
    setAddress(p, a.id, lan.id, "instance", "10040");
    setAddress(p, b.id, lan2.id, "instance", "10040");
    const msgs = checkProject(p).map((f) => f.message);
    expect(msgs.some((m) => /isn't in LAN 1's subnet|same BACnet device instance/.test(m))).toBe(false);
    // What the protocol allows and what's used elsewhere were read for Check till v0.9 E678: the fields are data alone.
    expect(protocolFields("BACnet/IP").device.map((f) => f.key)).toEqual(["ip", "instance", "name"]);
  });

  // The diagram, `{address}` and the Network schedule showed them till v0.9 E678 (R58): kept in the file, shown nowhere.
  test("where it shows: nowhere but the file (v0.9 E678)", () => {
    const { p, net, meters } = bus();
    setNetworkSetting(p, net.id, "baud", "19200");
    setAddress(p, meters[0]!.id, net.id, "unit", "1");
    const data = networkData(p);
    expect(data.buses[0]).not.toHaveProperty("settings");
    expect(data.buses[0]).not.toHaveProperty("addresses");
    const texts = networkDiagram(data).prims.flatMap((x) => (x.t === "text" ? [x.text] : []));
    expect(texts).not.toContain("unit 1");
    expect(texts.some((t) => t.includes("Modbus RTU · 3 devices"))).toBe(true);
    // `{address}` in its Information line is left as typed, as any field whose source is gone.
    updatePlant(p, meters[0]!.id, { info: "Address {address}" });
    const v = placePlantView(p, p.pages[0]!.id, meters[0]!.id, [20, 30]);
    setAddress(p, meters[0]!.id, net.id, "unit", "1");
    expect(v.params.pinfo).toBe("Address {address}");
    const s = networkSchedule(p);
    expect(networkCsvRows(s)[1]).toEqual({ network: net.name, protocol: "Modbus RTU", device: "EM-01", description: meters[0]!.description, port: "" });
    setNetworkAddressing(p, net.id, { usedElsewhere: "10 to 19", byOthers: true });
    const back = parseProject(JSON.parse(JSON.stringify(p)));
    expect(back.networks![0]).toMatchObject({ settings: { baud: "19200" }, byOthers: true, usedElsewhere: "10 to 19" });
    expect(back.plant.find((x) => x.id === meters[0]!.id)!.addresses).toEqual({ [net.id]: { unit: "1" } });
  });

  // Other's typed addresses compared, one set of rules for every protocol, till v0.9 E678.
  test("the network side's findings say nothing of an address typed twice", () => {
    const p = newProject("t");
    const n = addNetwork(p, "bus", "KNX");
    const a = addPlant(p, "L1", "Lights 1");
    const b = addPlant(p, "L2", "Lights 2");
    putOnNetwork(p, [a.id, b.id], n.id);
    setAddress(p, a.id, n.id, "address", "1.1.5");
    setAddress(p, b.id, n.id, "address", "1.1.5");
    expect(networkSideChecks(p, () => undefined)).toEqual([]);
  });
});
