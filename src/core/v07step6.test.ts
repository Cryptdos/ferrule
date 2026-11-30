/** v0.7 step 6: Design (design-v0.7.md §4). */
import { describe, expect, test } from "bun:test";
import { newProject, type PinInfo } from "./model";
import { addPlant, addProjectDevice, placePlantView, setDevices, setGroupPort, updatePlant } from "./ops";
import { addNetwork, networkData, putOnNetwork, updateNetwork } from "./network";
import { networkDiagram } from "./networkdraw";
import { PROTOCOL_FIELDS, addressChecks, addressField, fieldProblem, fillDown, networkCsvRows, networkMembers, networkSchedule, nextValue, protocolFields, setAddress, setNetworkAddressing, setNetworkSetting, settingsText, usedElsewhere } from "./addresses";
import { checkProject } from "./checks";
import { parseProject } from "./validate";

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
    // Settings, printed in the heading.
    setNetworkSetting(p, net.id, "baud", "19200");
    setNetworkSetting(p, net.id, "framing", "8E1");
    expect(settingsText(net)).toBe("19200 8E1");
  });

  test("fill down counts on from the first picked row", () => {
    expect([nextValue("192.168.10.21"), nextValue("1"), nextValue("FCU-09"), nextValue("x")]).toEqual(["192.168.10.22", "2", "FCU-10", "x"]);
    const { p, net, meters } = bus();
    setAddress(p, meters[0]!.id, net.id, "unit", "1");
    fillDown(p, net.id, meters.map((m) => m.id), "unit");
    expect(meters.map((m) => m.addresses?.[net.id]?.unit)).toEqual(["1", "2", "3"]);
    expect(() => fillDown(p, net.id, meters.map((m) => m.id), "nope")).toThrow();
  });

  test("Check: duplicates, ranges, the subnet, used elsewhere, the host's port, and how many have none", () => {
    const { p, net, meters, host } = bus();
    const msgs = () => checkProject(p).map((f) => [f.level, f.message] as const);
    // None given: counted, as info.
    // The host is the bus's master on Modbus RTU: it has none, and isn't counted.
    expect(msgs()).toContainEqual(["info", "3 devices have no address yet (not on a network with Addresses by others)"]);
    setNetworkAddressing(p, net.id, { byOthers: true });
    expect(msgs().some(([, m]) => /no address yet/.test(m))).toBe(false);
    setNetworkAddressing(p, net.id, { byOthers: false });
    setAddress(p, meters[0]!.id, net.id, "unit", "3");
    setAddress(p, meters[1]!.id, net.id, "unit", "3");
    setAddress(p, meters[2]!.id, net.id, "unit", "300");
    expect(msgs()).toContainEqual(["error", `EM-01 and EM-02 have the same unit id on ${net.name}, 3`]);
    expect(msgs()).toContainEqual(["warning", `EM-03 on ${net.name}: Unit id 300 is outside 1 to 247`]);
    setNetworkAddressing(p, net.id, { usedElsewhere: "10 to 20, 3" });
    expect(msgs()).toContainEqual(["error", `EM-01's unit id 3 is used elsewhere on the job (${net.name})`]);
    // The host's device: what its port speaks and takes.
    const dev = addProjectDevice(p, { name: "Controller", maker: "", part: "", kind: "", w: 100, h: 90, d: 0, comms: { serial: ["BACnet MS/TP"], busMax: 2 } });
    setDevices(p, [`plant:${host.id}`], dev.id);
    expect(msgs()).toContainEqual(["warning", `${net.name} is Modbus RTU, which A1's serial port doesn't speak (BACnet MS/TP)`]);
    expect(msgs()).toContainEqual(["warning", `${net.name} has 3 devices; A1's port takes 2`]);
  });

  test("BACnet/IP: the subnet, and a device instance unique in the project", () => {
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
    expect(msgs).toContain("CH-01: 192.168.11.41 isn't in LAN 1's subnet, 192.168.10.0/24");
    expect(msgs).toContain("CH-01 and BLR-01 have the same BACnet device instance, 10040");
    expect(fieldProblem(protocolFields("BACnet/IP").device[0]!, "192.168.1.300")).toBe("192.168.1.300 isn't an IP address");
    expect(fieldProblem(protocolFields("BACnet/IP").device[1]!, "4194303")).toMatch(/outside 0 to 4194302/);
    expect(usedElsewhere("192.168.10.1 to .20, 10000 to 10020").ips).toEqual([[3232238081, 3232238100]]);
  });

  test("where it shows: the diagram, {address}, the Network schedule, and the file", () => {
    const { p, net, meters } = bus();
    setNetworkSetting(p, net.id, "baud", "19200");
    setAddress(p, meters[0]!.id, net.id, "unit", "1");
    const data = networkData(p);
    expect(data.buses[0]).toMatchObject({ settings: "19200", addresses: ["unit 1", "", ""] });
    const texts = networkDiagram(data).prims.flatMap((x) => (x.t === "text" ? [x.text] : []));
    expect(texts).toContain("unit 1");
    expect(texts.some((t) => t.includes("Modbus RTU · 19200 · 3 devices"))).toBe(true);
    // On a device's view: nothing, unless {address} is in its Information line.
    updatePlant(p, meters[0]!.id, { info: "Address {address}" });
    expect(addressField(p, meters[0]!)).toBe("unit 1");
    const v = placePlantView(p, p.pages[0]!.id, meters[0]!.id, [20, 30]);
    setAddress(p, meters[0]!.id, net.id, "unit", "1");
    expect(v.params.pinfo).toBe("Address unit 1");
    const s = networkSchedule(p);
    expect(s.columns).toEqual(["Unit id"]);
    expect(networkCsvRows(s)[1]).toMatchObject({ network: net.name, protocol: "Modbus RTU", settings: "19200", device: "EM-01", "Unit id": "1" });
    setNetworkAddressing(p, net.id, { usedElsewhere: "10 to 19", byOthers: true });
    const back = parseProject(JSON.parse(JSON.stringify(p)));
    expect(back.networks![0]).toMatchObject({ settings: { baud: "19200" }, byOthers: true, usedElsewhere: "10 to 19" });
    expect(back.plant.find((x) => x.id === meters[0]!.id)!.addresses).toEqual({ [net.id]: { unit: "1" } });
  });

  test("addressChecks is one set of rules for every protocol: Other compares what's typed", () => {
    const p = newProject("t");
    const n = addNetwork(p, "bus", "KNX");
    const a = addPlant(p, "L1", "Lights 1");
    const b = addPlant(p, "L2", "Lights 2");
    putOnNetwork(p, [a.id, b.id], n.id);
    setAddress(p, a.id, n.id, "address", "1.1.5");
    setAddress(p, b.id, n.id, "address", "1.1.5");
    expect(addressChecks(p, () => undefined).map((f) => f.message)).toContain(`L1 and L2 have the same address on ${n.name}, 1.1.5`);
  });
});
