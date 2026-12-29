/**
 * KS-01's network concept (v0.9.x15 PR 10): the network board's kitchen sink as KS-01's network, a case for each thing to
 * check on the concept (v0.9 E661 to E677), every name generic (R45). Nothing of it is drawn: it's Design's, seen on the
 * concept and on the network sheet's diagram. On the site's LAN, which KS-01 has:
 *
 * - Two uplinks: the controller straight in (KS-01's has no Ethernet, so it's an Ethernet interface short), the floor
 *   switch the second (E668).
 * - Under the floor switch, sixteen Ethernet and two fibre: media converter A, two-way, worked out to link up by fibre,
 *   the plant room switch under it short by design (six of five Ethernet); media converter B, picked to link up by its
 *   Ethernet (v0.9 E663); the BACnet router, the Modbus gateway, the M-Bus converter (twenty unit loads), the DALI
 *   converter and the KNX interface, each with its upstream interface; the energy gateway; three room controllers
 *   chained and closed back into a ring; a set of six room controllers daisy-chained (E677 B).
 * - Off the BACnet router: LAN 1, a LAN of its own, three straight into its one port (two short); MS/TP 1 (fifteen
 *   half-unit-load devices), MS/TP 2 (a set by ranges, E671) and MS/TP 3 (one device of half a unit load), in a row to
 *   reorder (E647).
 * - Off the Modbus gateway: Modbus RTU 1 (a pulse converter on it by its RS-485) and Modbus RTU 2. Off the M-Bus
 *   converter: M-Bus, a meter of two unit loads and a set (ten of twenty). DALI 1: twenty-four of sixty-four. KNX 1:
 *   sixty-six of sixty-four, over by design.
 * - Off the energy gateway (its ETH2 to ETH4 bridged): Meter LAN, from its ETH1, alone.
 * - On no network: a switch and a patch point with no interfaces, a drive that speaks Modbus RTU, a chiller and a fourth
 *   room controller to chain by a drop.
 */
import type { NetPort, NetPortKind, Network, PinInfo, PlantItem, Project } from "../core/model";
import type { ProjectDevice } from "../core/devices";
import { addNetwork, putOnNetwork, updateNetwork } from "../core/network";
import { addNetSet, setSetPattern } from "../core/runs";
import { addEquipment, setDevicePorts } from "../core/equipment";
import { addPlant, setDevices, updateProjectDevice } from "../core/ops";
import { setPlantDesign } from "../core/design";

type DevFn = (d: { name: string; part: string; kind: string; w: number; h: number }) => ProjectDevice;

export function addNetworkConcept(p: Project, site: Network, dev: DevFn): Record<string, PlantItem> {
  const out: Record<string, PlantItem> = {};
  const ports = (...specs: [NetPortKind, string[], Partial<NetPort>?][]): NetPort[] => {
    let k = 0;
    return specs.flatMap(([kind, names, extra]) => names.map((name) => ({ key: `~P${++k}`, kind, name, ...(extra ?? {}) })));
  };
  const eth = (n: number) => Array.from({ length: n }, (_, i) => `ETH${i + 1}`);
  const UP = { upstream: true as const };
  /** A network equipment device holding its interfaces (v0.9 E669), its kind said. */
  const eqDev = (name: string, part: string, list: NetPort[], equipKind: "switch" | "converter", w = 36, more: Partial<ProjectDevice> = {}) => {
    const d = dev({ name, part, kind: "netEquipment", w, h: 90 });
    setDevicePorts(p, d.id, list);
    updateProjectDevice(p, d.id, { equipKind, ...more });
    return d;
  };
  /** Equipment of a kind, described, given its device: it takes its interfaces. */
  const equip = (kind: "switch" | "converter" | "patch", description: string, d?: ProjectDevice) => {
    const it = addEquipment(p, kind);
    it.description = description;
    if (d) setDevices(p, [`plant:${it.id}`], d.id);
    return it;
  };
  /** Put on a network, plugged into a box on it; none, its root. */
  const on = (n: Network, into: PlantItem | "", ...items: PlantItem[]) => {
    putOnNetwork(p, items.map((x) => x.id), n.id);
    for (const it of items) {
      if (into) it.pluggedInto = into.id;
      else delete it.pluggedInto;
    }
  };
  /** A network leaving a box's interface, by its port group. */
  const off = (from: PlantItem, group: string, kind: "lan" | "bus", name: string, protocol: string): Network => {
    const n = addNetwork(p, kind, protocol);
    updateNetwork(p, n.id, { name, protocol, port: { plant: from.id, group } });
    return n;
  };
  /** A comms device, tagged and described, on a network where one's given. */
  const device = (tag: string, description: string, protocol: string, net?: Network, more: { terminals?: string[]; pins?: Record<string, PinInfo> } = {}) => {
    const it = addPlant(p, tag, description, more.terminals ?? [], more.pins ? { pins: more.pins } : {});
    setPlantDesign(p, it.id, { connects: "comms", protocol, ...(net ? { network: net.id } : {}) });
    return it;
  };
  /** A device with Ethernet ports of its own, ETH 1 and on, as a module's are grouped. */
  const ethPins = (n: number) => ({
    terminals: Array.from({ length: n }, (_, i) => `~ETH${i + 1}`),
    pins: Object.fromEntries(Array.from({ length: n }, (_, i) => [`~ETH${i + 1}`, { id: `ETH ${i + 1}`, group: `ETH ${i + 1}`, shownAs: "ethernet" as const }])),
  });

  // The devices, holding their interfaces (E669); a gateway's upstream fixed by the product (E663); a media converter two-way.
  const sw16 = eqDev("Network switch, sixteen ports, two fibre uplinks", "NSW-16", ports(["ethernet", eth(16)], ["fibre", ["SFP1", "SFP2"]]), "switch", 90, { ringMost: 50 });
  const sw5 = eqDev("Network switch, five ports", "NSW-5", ports(["ethernet", eth(5)]), "switch", 54);
  const mcDev = eqDev("Media converter, fibre to Ethernet", "MC-1", ports(["fibre", ["FX1"], { connector: "sc" }], ["ethernet", ["ETH1"]]), "converter");
  const brDev = eqDev("BACnet router, IP to MS/TP", "BR-3", ports(["ethernet", ["ETH1"], UP], ["ethernet", ["ETH2"]], ["rs485", ["COM A", "COM B", "COM C"]]), "converter", 54);
  const gmDev = eqDev("Gateway, Modbus TCP to RTU", "GW-MB2", ports(["ethernet", ["ETH1"], UP], ["rs485", ["COM A", "COM B"]]), "converter");
  const mbDev = eqDev("M-Bus converter, Ethernet, twenty loads", "MBC-20", ports(["ethernet", ["ETH1"], UP], ["mbus", ["MBUS1"]]), "converter");
  updateProjectDevice(p, mbDev.id, { comms: { busMax: 20 } });
  const daliDev = eqDev("DALI converter, Ethernet", "DLC-1", ports(["ethernet", ["ETH1"], UP], ["dali", ["DALI1"]]), "converter");
  updateProjectDevice(p, daliDev.id, { comms: { busMax: 64 } });
  const knxDev = eqDev("KNX interface, IP to TP", "KNX-IP", ports(["ethernet", ["ETH1"], UP], ["knx", ["KNX1"]]), "converter");
  const pulseDev = eqDev("Pulse converter, four inputs", "PC-4", ports(["rs485", ["COM A"], UP], ["pulse", ["DI1", "DI2", "DI3", "DI4"]]), "converter");
  // Its second to fourth Ethernet ports can be bridged (E677 B): its first, alone, is a LAN of its own.
  const egwDev = eqDev("Energy gateway, four Ethernet", "EGW-4", ports(["ethernet", ["ETH1", "ETH2", "ETH3", "ETH4"]]), "converter", 54, { bridges: ["ETH2", "ETH3", "ETH4"] });
  const rcDev = dev({ name: "Room controller, IP, two Ethernet", part: "RC-2E", kind: "plant", w: 90, h: 90 });
  // Their device recommends twenty in a daisy chain (E677 B).
  updateProjectDevice(p, rcDev.id, { chainMost: 20 });

  // The site's LAN: two uplinks; the controller straight in, the floor switch the other (E668).
  site.uplinks = 2;
  const floor = equip("switch", "Floor switch, sixteen ports, two fibre uplinks", sw16);
  on(site, "", floor);
  const mcA = equip("converter", "Media converter, fibre to Ethernet, A", mcDev);
  const mcB = equip("converter", "Media converter, fibre to Ethernet, B", mcDev);
  // B's upstream picked for this use (E663): it links up by its Ethernet, its fibre free.
  mcB.upFrom = "ETH1";
  const router = equip("converter", "BACnet router, IP to MS/TP", brDev);
  const gwM = equip("converter", "Gateway, Modbus TCP to RTU", gmDev);
  const mbus = equip("converter", "M-Bus converter, Ethernet", mbDev);
  const dali = equip("converter", "DALI converter, Ethernet", daliDev);
  const knx = equip("converter", "KNX interface, IP to TP", knxDev);
  const egw = equip("converter", "Energy gateway, four Ethernet", egwDev);
  on(site, floor, mcA, mcB, router, gwM, mbus, dali, knx, egw);
  const plantSw = equip("switch", "Plant room switch, five ports", sw5);
  on(site, mcA, plantSw);
  // Short by design (E668): five Ethernet, six used, its link up among them.
  const ch1 = device("CH-01", "Chiller, plant room", "BACnet/IP", site);
  const em10 = device("EM-10", "Energy meter, plant room", "BACnet/IP", site);
  const dsp1 = device("DSP-01", "Display, plant room", "BACnet/IP", site);
  on(site, plantSw, ch1, em10, dsp1);
  const rd = addNetSet(p, site.id, { device: "Room display", count: 2, tagFrom: "RD-01", description: "Room display" });
  rd.pluggedInto = plantSw.id;

  // Off the BACnet router: LAN 1, its own, three straight into its one port, short till a switch takes the port (E668).
  const lan1 = off(router, "Ethernet", "lan", "LAN 1", "BACnet/IP");
  const dsp2 = device("DSP-02", "Display, reception", "BACnet/IP", lan1);
  const lgt = device("LGT-01", "Lighting server", "BACnet/IP", lan1);
  // Named, no tag yet (v0.9 E672).
  const aq = device("", "Air quality sensor, plant room", "BACnet/IP", lan1);
  // MS/TP 1 to 3 beside LAN 1, to put in another order along their row (E647).
  const ms1 = off(router, "COM A", "bus", "MS/TP 1", "BACnet MS/TP");
  const vN = addNetSet(p, ms1.id, { device: "VAV box", count: 15, tagFrom: "VAV-N-001", description: "VAV box, north" });
  vN.unitLoad = 0.5;
  const ms2 = off(router, "COM B", "bus", "MS/TP 2", "BACnet MS/TP");
  const vS = addNetSet(p, ms2.id, { device: "VAV box", count: 20, tagFrom: "VAV-S-1-01", description: "VAV box, south" });
  // A set's tags by ranges (E671).
  setSetPattern(p, ms2.id, vS.id, "VAV-S-[1|2]-[01..10]");
  const ms3 = off(router, "COM C", "bus", "MS/TP 3", "BACnet MS/TP");
  const vavs = ["VAV-01", "VAV-02", "VAV-03"].map((t, i) => device(t, `VAV controller, zone ${i + 1}`, "BACnet MS/TP", ms3));
  for (const [i, t] of ["FCU-01", "FCU-02"].entries()) device(t, `Fan coil unit, zone ${i + 1}`, "BACnet MS/TP", ms3);
  // One device's unit load set on it (E668): half a unit load.
  vavs[2]!.unitLoad = 0.5;

  // Off the Modbus gateway: a pulse converter on Modbus RTU 1 by its RS-485 (E663), a drive and two meters; two boilers.
  const rtu1 = off(gwM, "COM A", "bus", "Modbus RTU 1", "Modbus RTU");
  const em1 = device("EM-01", "Energy meter, floor 1", "Modbus RTU", rtu1);
  const em2 = device("EM-02", "Energy meter, floor 2", "Modbus RTU", rtu1);
  const vsd1 = device("VSD-01", "Drive, supply fan", "Modbus RTU", rtu1);
  const pulse = equip("converter", "Pulse converter, four inputs", pulseDev);
  putOnNetwork(p, [pulse.id], rtu1.id);
  const rtu2 = off(gwM, "COM B", "bus", "Modbus RTU 2", "Modbus RTU");
  const blr1 = device("BLR-01", "Boiler 1", "Modbus RTU", rtu2);
  const blr2 = device("BLR-02", "Boiler 2", "Modbus RTU", rtu2);

  // M-Bus: a meter of two unit loads and a set of six heat meters, ten of the converter's twenty (E668).
  const mb = off(mbus, "MBUS1", "bus", "M-Bus", "M-Bus");
  const hm1 = device("HM-01", "Heat meter, plant room", "M-Bus", mb);
  const hm2 = device("HM-02", "Heat meter, kitchen", "M-Bus", mb);
  const wm1 = device("WM-01", "Water meter, incoming", "M-Bus", mb);
  hm1.unitLoad = 2;
  addNetSet(p, mb.id, { device: "Heat meter", count: 6, tagFrom: "HM-N-01", description: "Heat meter, north" });
  // DALI 1: twenty-four of sixty-four addresses; KNX 1, sixty-six of its segment's sixty-four, over by design.
  const daliLoop = off(dali, "DALI1", "bus", "DALI 1", "DALI");
  addNetSet(p, daliLoop.id, { device: "Luminaire driver", count: 24, tagFrom: "L-001", description: "Luminaire, DALI" });
  const knxLine = off(knx, "KNX1", "bus", "KNX 1", "KNX");
  addNetSet(p, knxLine.id, { device: "KNX switch actuator", count: 66, tagFrom: "KA-01", description: "Switch actuator, KNX" });

  // The energy gateway (E677 B): a display plugged into it, on its bridged ports; Meter LAN from its ETH1, alone.
  const md1 = device("MD-01", "Meter display, plant room", "BACnet/IP", site, ethPins(1));
  on(site, egw, md1);
  const meters = off(egw, "Ethernet", "lan", "Meter LAN", "Modbus TCP");
  const em20 = device("EM-20", "Energy meter, main incomer", "Modbus TCP", meters, ethPins(1));
  // Three room controllers chained off the floor switch, each into the next, the first's chain closed back into the
  // switch: an RSTP ring of four, of the switch's fifty (E677 B).
  const rcs = ["RC-01", "RC-02", "RC-03"].map((t, i) => device(t, `Room controller, level ${i + 1}`, "BACnet/IP", site, ethPins(2)));
  on(site, floor, rcs[0]!);
  on(site, rcs[0]!, rcs[1]!);
  on(site, rcs[1]!, rcs[2]!);
  rcs[0]!.ringBack = true;
  setDevices(p, rcs.map((r) => `plant:${r.id}`), rcDev.id);
  // A set of room controllers daisy-chained off the floor switch: one port of it, counted against their device's twenty.
  const rcSet = addNetSet(p, site.id, { device: "Room controller, IP, two Ethernet", count: 6, tagFrom: "RC-11", description: "Room controller, level 5" });
  rcSet.pluggedInto = floor.id;
  rcSet.wiredAs = "chain";

  // On no network yet: a switch and a patch point with no interfaces; a drive that speaks Modbus RTU (refused on a BACnet
  // bus, saying so); a chiller; a fourth room controller, to chain by a drop on RC-03.
  const swLoose = equip("switch", "Switch, LAN 1");
  const ppLoose = equip("patch", "Patch point, plant room");
  const vsd2 = device("VSD-02", "Drive, extract fan", "Modbus RTU");
  const ch2 = device("CH-02", "Chiller 2, plant room", "BACnet/IP");
  const rc4 = device("RC-04", "Room controller, level 4", "BACnet/IP", undefined, ethPins(2));
  setDevices(p, [`plant:${rc4.id}`], rcDev.id);

  Object.assign(out, {
    nsFloorSwitch: floor,
    nsPlantRoomSwitch: plantSw,
    nsMediaA: mcA,
    nsMediaB: mcB,
    nsRouter: router,
    nsModbusGateway: gwM,
    nsMbusConverter: mbus,
    nsDaliConverter: dali,
    nsKnxInterface: knx,
    nsEnergyGateway: egw,
    nsPulseConverter: pulse,
    nsChiller: ch1,
    nsMeter10: em10,
    nsDisplay1: dsp1,
    nsDisplay2: dsp2,
    nsLightingServer: lgt,
    nsAirQuality: aq,
    nsVav3: vavs[2]!,
    nsMeter1: em1,
    nsMeter2: em2,
    nsDrive1: vsd1,
    nsBoiler1: blr1,
    nsBoiler2: blr2,
    nsHeatMeter1: hm1,
    nsHeatMeter2: hm2,
    nsWaterMeter: wm1,
    nsMeterDisplay: md1,
    nsMeter20: em20,
    nsRc1: rcs[0]!,
    nsRc2: rcs[1]!,
    nsRc3: rcs[2]!,
    nsRc4: rc4,
    nsLooseSwitch: swLoose,
    nsLoosePatch: ppLoose,
    nsDrive2: vsd2,
    nsChiller2: ch2,
  });
  return out;
}
