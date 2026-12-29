/** v0.8.x12 step 1: sets on a network, in the Network view and the address table (E295; sets on the network itself since v0.8.x13, E299, E302). */
import { describe, expect, test } from "bun:test";
import { addressChecks, fillDown, networkSchedule } from "./addresses";
import { FORMAT_VERSION, newProject, type Project } from "./model";
import { addNetwork, updateNetwork } from "./network";
import { addNetSet, addressAt, moveNetSet, netSetDevices, removeNetSet, setNetSetAddress, setTags, setsCount, tagAt, updateNetSet } from "./runs";
import { parseProject } from "./validate";

function bus(protocol = "Modbus RTU") {
  const p: Project = newProject("t");
  const net = addNetwork(p, "bus", protocol);
  return { p, net };
}
const dev = { device: "VAV controller" };

describe("E295: counting on", () => {
  test("a tag in its last group of digits, keeping its width", () => {
    expect(tagAt("VAV-S-001", 0)).toBe("VAV-S-001");
    expect(tagAt("VAV-S-009", 1)).toBe("VAV-S-010");
    expect(tagAt("VAV-S-001", 16)).toBe("VAV-S-017");
    expect(tagAt("FCU7A", 2)).toBe("FCU9A");
  });
  test("an IP in its last part, a number by its step", () => {
    expect(addressAt("192.168.10.21", 3)).toBe("192.168.10.24");
    expect(addressAt("10", 16)).toBe("26");
  });
});

describe("E295: sets on a network", () => {
  test("a set counts its tags and addresses; nothing made in Equipment", () => {
    const { p, net } = bus();
    const set = addNetSet(p, net.id, { ...dev, count: 17, tagFrom: "VAV-S-001", firstAddress: "10", description: "South zone" });
    const ds = netSetDevices(p, net);
    expect(ds.length).toBe(17);
    expect(ds[16]!.tag).toBe("VAV-S-017");
    expect(ds[16]!.address.unit).toBe("26");
    expect(setTags(set)).toBe("VAV-S-001 to VAV-S-017");
    // Its addresses as a line (*unit 10 to 26*) till v0.9 E678 (R58): held in the file, shown nowhere.
    expect(p.plant.length).toBe(0);
    // A second set goes on from the first.
    const s2 = addNetSet(p, net.id, { count: 15 });
    expect(s2.tagFrom).toBe("VAV-S-018");
    expect(s2.firstAddress).toBe("27");
    // What it is, as the last set's (v0.8 E302).
    expect(s2.device).toBe("VAV controller");
    expect(setsCount(net.sets!)).toBe(32);
  });
  test("a step; an IP counted in its last part on a LAN", () => {
    const p = newProject("t");
    const net = addNetwork(p, "lan", "BACnet/IP");
    addNetSet(p, net.id, { ...dev, count: 3, tagFrom: "FCU-01", firstAddress: "192.168.10.21", step: 2 });
    expect(netSetDevices(p, net).map((d) => d.address.ip)).toEqual(["192.168.10.21", "192.168.10.23", "192.168.10.25"]);
  });
  test("typed over one device; typed back to its count, not typed over", () => {
    const { p, net } = bus();
    const set = addNetSet(p, net.id, { ...dev, count: 3, tagFrom: "V-1", firstAddress: "5" });
    setNetSetAddress(p, net.id, `${set.id}#1`, "unit", "40");
    expect(netSetDevices(p, net).map((d) => d.address.unit)).toEqual(["5", "40", "7"]);
    expect(netSetDevices(p, net)[1]!.typed).toEqual(["unit"]);
    setNetSetAddress(p, net.id, `${set.id}#1`, "unit", "6");
    expect(set.over).toBeUndefined();
  });
  test("sets reordered keep what's typed on them", () => {
    const { p, net } = bus();
    const a = addNetSet(p, net.id, { ...dev, count: 2, tagFrom: "A-1", firstAddress: "1" });
    const b = addNetSet(p, net.id, { ...dev, count: 2, tagFrom: "B-1", firstAddress: "11" });
    setNetSetAddress(p, net.id, `${a.id}#0`, "unit", "99");
    moveNetSet(p, net.id, b.id, -1);
    expect(net.sets!.map((s) => s.id)).toEqual([b.id, a.id]);
    expect(netSetDevices(p, net).map((d) => d.address.unit)).toEqual(["11", "12", "99", "2"]);
  });
  test("a count cut drops what was typed past it", () => {
    const { p, net } = bus();
    const a = addNetSet(p, net.id, { ...dev, count: 4, tagFrom: "A-1", firstAddress: "1" });
    setNetSetAddress(p, net.id, `${a.id}#3`, "unit", "50");
    updateNetSet(p, net.id, a.id, { count: 2 });
    expect(a.over).toBeUndefined();
  });
  test("Fill down counts on through a run's picked rows", () => {
    const { p, net } = bus();
    const a = addNetSet(p, net.id, { ...dev, count: 3, tagFrom: "A-1" });
    setNetSetAddress(p, net.id, `${a.id}#0`, "unit", "20");
    fillDown(p, net.id, [`${a.id}#0`, `${a.id}#1`, `${a.id}#2`], "unit");
    expect(netSetDevices(p, net).map((d) => d.address.unit)).toEqual(["20", "21", "22"]);
  });
  test("a set removed: its devices go; the last gone, the network has none", () => {
    const { p, net } = bus();
    const a = addNetSet(p, net.id, { ...dev, count: 2, tagFrom: "A-1" });
    removeNetSet(p, net.id, a.id);
    expect(net.sets).toBeUndefined();
    expect(netSetDevices(p, net)).toEqual([]);
  });
});

describe("E295: Check and the schedule", () => {
  test("a clash with another set, one out of range, and none yet", () => {
    const { p, net } = bus();
    addNetSet(p, net.id, { ...dev, count: 3, tagFrom: "A-1", firstAddress: "246" });
    addNetSet(p, net.id, { ...dev, count: 2, tagFrom: "B-1", firstAddress: "247" });
    addNetSet(p, net.id, { ...dev, count: 2, tagFrom: "C-1", firstAddress: "" });
    const said = addressChecks(p, () => undefined).map((f) => f.message);
    expect(said.some((m) => /A-2 and B-1 have the same unit id on .*, 247/.test(m))).toBe(true);
    expect(said.some((m) => /A-3 on .*: Unit id 248 is outside 1 to 247/.test(m))).toBe(true);
    expect(said.some((m) => /^2 devices have no address yet/.test(m))).toBe(true);
  });
  test("used elsewhere on the job", () => {
    const { p, net } = bus();
    net.usedElsewhere = "1 to 10";
    addNetSet(p, net.id, { ...dev, count: 2, tagFrom: "A-1", firstAddress: "9" });
    expect(addressChecks(p, () => undefined).some((f) => /A-1's unit id 9 is used elsewhere/.test(f.message))).toBe(true);
  });
  test("the network schedule has a line a set", () => {
    const { p, net } = bus();
    addNetSet(p, net.id, { ...dev, count: 17, tagFrom: "VAV-S-001", firstAddress: "10", description: "South" });
    const rows = networkSchedule(p).rows;
    expect(rows.length).toBe(1);
    expect(rows[0]!.device).toBe("VAV-S-001 to VAV-S-017");
    expect(rows[0]!.description).toBe("17 × VAV controller · South");
    // Its *Unit id* column, *unit 10 to 26*, till v0.9 E678 (R58).
    expect(rows[0]).not.toHaveProperty("fields");
  });
});

describe("E295: in the file", () => {
  test("read and written; a bad set dropped", () => {
    const { p, net } = bus();
    updateNetwork(p, net.id, { returnInPanel: true });
    const a = addNetSet(p, net.id, { ...dev, count: 2, tagFrom: "A-1", firstAddress: "3", step: 2 });
    setNetSetAddress(p, net.id, `${a.id}#1`, "unit", "9");
    const raw = JSON.parse(JSON.stringify(p));
    raw.networks[0].sets.push({ id: "bad", device: "x", count: 0, tagFrom: "X" });
    const back = parseProject(raw);
    expect(back.networks![0]!.sets).toEqual(net.sets);
    expect(back.networks![0]!.returnInPanel).toBe(true);
    expect(FORMAT_VERSION).toBeGreaterThanOrEqual(60);
  });
});
