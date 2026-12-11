/** v0.8.x12 step 1: a run on its network, in the Network view and the address table (E295). */
import { describe, expect, test } from "bun:test";
import { addressChecks, fillDown, networkSchedule } from "./addresses";
import { FORMAT_VERSION, newProject, type Project } from "./model";
import { addNetwork } from "./network";
import { addProjectDevice, removeProjectDevice } from "./ops";
import { addRun, addSet, addressAt, deleteRun, moveSet, runCount, runDevices, setAddresses, setRunAddress, setTags, tagAt, updateRun, updateSet } from "./runs";
import { parseProject } from "./validate";

const vav = (p: Project) => addProjectDevice(p, { name: "VAV controller", maker: "Maker A", part: "VAV-1", kind: "plant", w: 100, h: 80, d: 50 });
function bus(protocol = "Modbus RTU") {
  const p = newProject("t");
  const dev = vav(p);
  const net = addNetwork(p, "bus", protocol);
  const run = addRun(p, net.id);
  return { p, dev, net, run };
}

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

describe("E295: a run on a network", () => {
  test("Add run names on; a set counts its tags and addresses; nothing made in Equipment", () => {
    const { p, dev, net, run } = bus();
    expect(run.name).toBe("Run 1");
    const set = addSet(p, net.id, run.id, { device: dev.id, count: 17, tagFrom: "VAV-S-001", firstAddress: "10", description: "South zone" });
    const ds = runDevices(net);
    expect(ds.length).toBe(17);
    expect(ds[16]!.tag).toBe("VAV-S-017");
    expect(ds[16]!.address.unit).toBe("26");
    expect(setTags(set)).toBe("VAV-S-001 to VAV-S-017");
    expect(setAddresses(net, set)).toBe("unit 10 to 26");
    expect(p.plant.length).toBe(0);
    // A second set goes on from the first.
    const s2 = addSet(p, net.id, run.id, { count: 15 });
    expect(s2.tagFrom).toBe("VAV-S-018");
    expect(s2.firstAddress).toBe("27");
    expect(runCount(run)).toBe(32);
  });
  test("a step; an IP counted in its last part on a LAN", () => {
    const p = newProject("t");
    const dev = vav(p);
    const net = addNetwork(p, "lan", "BACnet/IP");
    const run = addRun(p, net.id);
    addSet(p, net.id, run.id, { device: dev.id, count: 3, tagFrom: "FCU-01", firstAddress: "192.168.10.21", step: 2 });
    expect(runDevices(net).map((d) => d.address.ip)).toEqual(["192.168.10.21", "192.168.10.23", "192.168.10.25"]);
  });
  test("typed over one device; typed back to its count, not typed over", () => {
    const { p, dev, net, run } = bus();
    const set = addSet(p, net.id, run.id, { device: dev.id, count: 3, tagFrom: "V-1", firstAddress: "5" });
    setRunAddress(p, net.id, `${set.id}#1`, "unit", "40");
    expect(runDevices(net).map((d) => d.address.unit)).toEqual(["5", "40", "7"]);
    expect(runDevices(net)[1]!.typed).toEqual(["unit"]);
    setRunAddress(p, net.id, `${set.id}#1`, "unit", "6");
    expect(set.over).toBeUndefined();
  });
  test("sets reordered keep what's typed on them", () => {
    const { p, dev, net, run } = bus();
    const a = addSet(p, net.id, run.id, { device: dev.id, count: 2, tagFrom: "A-1", firstAddress: "1" });
    const b = addSet(p, net.id, run.id, { device: dev.id, count: 2, tagFrom: "B-1", firstAddress: "11" });
    setRunAddress(p, net.id, `${a.id}#0`, "unit", "99");
    moveSet(p, net.id, run.id, b.id, 0);
    expect(run.sets.map((s) => s.id)).toEqual([b.id, a.id]);
    expect(runDevices(net).map((d) => d.address.unit)).toEqual(["11", "12", "99", "2"]);
  });
  test("a count cut drops what was typed past it", () => {
    const { p, dev, net, run } = bus();
    const a = addSet(p, net.id, run.id, { device: dev.id, count: 4, tagFrom: "A-1", firstAddress: "1" });
    setRunAddress(p, net.id, `${a.id}#3`, "unit", "50");
    updateSet(p, net.id, run.id, a.id, { count: 2 });
    expect(a.over).toBeUndefined();
  });
  test("Fill down counts on through a run's picked rows", () => {
    const { p, dev, net, run } = bus();
    const a = addSet(p, net.id, run.id, { device: dev.id, count: 3, tagFrom: "A-1" });
    setRunAddress(p, net.id, `${a.id}#0`, "unit", "20");
    fillDown(p, net.id, [`${a.id}#0`, `${a.id}#1`, `${a.id}#2`], "unit");
    expect(runDevices(net).map((d) => d.address.unit)).toEqual(["20", "21", "22"]);
  });
  test("Delete run: its devices go; a device a set uses can't be deleted", () => {
    const { p, dev, net, run } = bus();
    addSet(p, net.id, run.id, { device: dev.id, count: 2, tagFrom: "A-1" });
    expect(() => removeProjectDevice(p, dev.id)).toThrow(/used by Run 1 on/);
    deleteRun(p, net.id, run.id);
    expect(net.runs).toBeUndefined();
    removeProjectDevice(p, dev.id);
  });
});

describe("E295: Check and the schedule", () => {
  test("a clash with another set, one out of range, and none yet", () => {
    const { p, dev, net, run } = bus();
    addSet(p, net.id, run.id, { device: dev.id, count: 3, tagFrom: "A-1", firstAddress: "246" });
    addSet(p, net.id, run.id, { device: dev.id, count: 2, tagFrom: "B-1", firstAddress: "247" });
    addSet(p, net.id, run.id, { device: dev.id, count: 2, tagFrom: "C-1", firstAddress: "" });
    const said = addressChecks(p, () => undefined).map((f) => f.message);
    expect(said.some((m) => /A-2 and B-1 have the same unit id on .*, 247/.test(m))).toBe(true);
    expect(said.some((m) => /A-3 on .*: Unit id 248 is outside 1 to 247/.test(m))).toBe(true);
    expect(said.some((m) => /^2 devices have no address yet/.test(m))).toBe(true);
  });
  test("used elsewhere on the job", () => {
    const { p, dev, net, run } = bus();
    net.usedElsewhere = "1 to 10";
    addSet(p, net.id, run.id, { device: dev.id, count: 2, tagFrom: "A-1", firstAddress: "9" });
    expect(addressChecks(p, () => undefined).some((f) => /A-1's unit id 9 is used elsewhere/.test(f.message))).toBe(true);
  });
  test("the network schedule has a line a set", () => {
    const { p, dev, net, run } = bus();
    addSet(p, net.id, run.id, { device: dev.id, count: 17, tagFrom: "VAV-S-001", firstAddress: "10", description: "South" });
    const rows = networkSchedule(p).rows;
    expect(rows.length).toBe(1);
    expect(rows[0]!.device).toBe("VAV-S-001 to VAV-S-017");
    expect(rows[0]!.description).toBe("Run 1: 17 × VAV controller · South");
    expect(rows[0]!.fields["Unit id"]).toBe("unit 10 to 26");
  });
});

describe("E295: in the file", () => {
  test("read and written; a bad set dropped", () => {
    const { p, dev, net, run } = bus();
    updateRun(p, net.id, run.id, { returnInPanel: true });
    const a = addSet(p, net.id, run.id, { device: dev.id, count: 2, tagFrom: "A-1", firstAddress: "3", step: 2 });
    setRunAddress(p, net.id, `${a.id}#1`, "unit", "9");
    const raw = JSON.parse(JSON.stringify(p));
    raw.networks[0].runs[0].sets.push({ id: "bad", device: dev.id, count: 0, tagFrom: "X" });
    const back = parseProject(raw);
    expect(back.networks![0]!.runs).toEqual(net.runs!.map((r) => ({ ...r })));
    expect(FORMAT_VERSION).toBeGreaterThanOrEqual(60);
  });
});
