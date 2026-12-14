/** v0.8.x16 step 3: a device's Takes, its kind kept (E351), and a range (E370). */
import { describe, expect, test } from "bun:test";
import { checkProject } from "./checks";
import { editGives, editTakes, formatTakes, parseProjectDevices, takesList } from "./devices";
import { newProject, type Project } from "./model";
import { addElement, addProjectDevice, addSupply, conductorsOf, connect, updateDistribution, updateProjectDevice } from "./ops";

describe("E351: AC or DC picked before the voltage is kept", () => {
  test("Takes: the kind, then the voltage; the voltage, then the kind: the same", () => {
    const kindFirst = editTakes(editTakes({}, { kind: "ac" }), { v: 230 });
    const vFirst = editTakes(editTakes({}, { v: 230 }), { kind: "ac" });
    expect(kindFirst).toEqual({ held: { v: 230, kind: "ac" } });
    expect(vFirst).toEqual(kindFirst);
  });
  test("Takes: the voltage cleared clears the kind with it, so the box goes back to V –", () => {
    expect(editTakes({ held: { v: 230, kind: "ac" } }, { v: 0 })).toEqual({});
    expect(editTakes({ first: "dc" }, { v: Number.NaN })).toEqual({});
  });
  test("Gives: the same, both orders, and cleared", () => {
    const acFirst = editGives(editGives({}, { ac: false }), { v: 24 });
    expect(acFirst).toEqual({ held: { v: 24, ac: false } });
    expect(editGives(editGives({}, { v: 24 }), { ac: false })).toEqual(acFirst);
    expect(editGives(acFirst, { v: 0 })).toEqual({});
  });
  test("a kind away from Either drops Separate AC and DC", () => {
    expect(editTakes({ held: { v: 24, to: 240, kind: "both", dc: { v: 24, to: 48 } } }, { kind: "ac" })).toEqual({ held: { v: 24, to: 240, kind: "ac" } });
  });
});

/** Mains 230 V and Controls 24 V AC on rails, and a 110 V DC supply: a coil on each, all one device. */
function panel() {
  const p = newProject("t");
  const pg = p.pages[0]!.id;
  const rails: Record<string, { a: string; b: string }> = {};
  let y = 4;
  for (const [name, voltage, system] of [["Mains", 230, "1ph"], ["Controls", 24, "1ph"], ["Battery", 110, "dc"]] as const) {
    const s = addSupply(p, { name, voltage, system });
    const [a, b] = conductorsOf(p, s.id);
    updateDistribution(p, a!.id, { name: `${name} +` });
    updateDistribution(p, b!.id, { name: `${name} -` });
    rails[name] = { a: addElement(p, pg, "rail", [0, y], { params: { dist: a!.id, length: 140 } }).id, b: addElement(p, pg, "rail", [0, y + 4], { params: { dist: b!.id, length: 140 } }).id };
    y += 12;
  }
  const dev = addProjectDevice(p, { name: "Timer", maker: "", part: "", kind: "", w: 10, h: 10, d: 10 });
  let x = 20;
  for (const name of ["Mains", "Controls", "Battery"]) {
    const k = addElement(p, pg, "coil", [x, 60]);
    connect(p, pg, [rails[name]!.a, String(x)], [k.id, "A1"]);
    connect(p, pg, [k.id, "A2"], [rails[name]!.b, String(x)]);
    k.device = dev.id;
    x += 30;
  }
  return { p, dev };
}
const takesFindings = (p: Project) => checkProject(p).filter((f) => / takes /.test(f.message)).map((f) => f.message.replace(/^.*? takes /, "takes "));

describe("E370: a device that takes a range", () => {
  test("12 to 240 V Either: no finding on 24 V AC, 230 V AC or 110 V DC", () => {
    const { p, dev } = panel();
    updateProjectDevice(p, dev.id, { takes: { v: 12, to: 240, kind: "both" } });
    expect(takesFindings(p)).toEqual([]);
  });
  test("24 to 240 V AC and 24 to 48 V DC: 110 V DC is a finding, the AC ones aren't", () => {
    const { p, dev } = panel();
    updateProjectDevice(p, dev.id, { takes: { v: 24, to: 240, kind: "both", dc: { v: 24, to: 48 } } });
    expect(takesFindings(p)).toEqual(["takes 24–240 V AC, 24–48 V DC; it's fed from Battery, 110 V DC"]);
  });
  test("a plain 24 V AC device, as before: the mains and the battery are findings", () => {
    const { p, dev } = panel();
    updateProjectDevice(p, dev.id, { takes: { v: 24, kind: "ac" } });
    expect(takesFindings(p)).toEqual(["takes 24 V AC; it's fed from Mains, 230 V AC", "takes 24 V AC; it's fed from Battery, 110 V DC"]);
  });
  test("its line reads as a range; one voltage reads as it did", () => {
    expect(formatTakes({ v: 12, to: 240, kind: "both" })).toBe("12–240 V AC/DC");
    expect(formatTakes({ v: 24, to: 240, kind: "both", dc: { v: 24, to: 48 } })).toBe("24–240 V AC · 24–48 V DC");
    expect(formatTakes({ v: 24, kind: "both" })).toBe("24 V AC or DC");
    expect(formatTakes({ v: 24, kind: "ac" })).toBe("24 V AC");
    expect(takesList({ v: 24, kind: "dc" })).toEqual([{ v: 24, ac: false }]);
  });
  test("held as typed, and anything that isn't a range dropped: a top under the bottom, DC apart without Either", () => {
    const parse = (takes: unknown) => parseProjectDevices([{ id: "d", name: "T", maker: "", part: "", kind: "", w: 1, h: 1, d: 1, takes }])[0]!.takes;
    expect(parse({ v: 12, to: 240, kind: "both", dc: { v: 12, to: 48 } })).toEqual({ v: 12, to: 240, kind: "both", dc: { v: 12, to: 48 } });
    expect(parse({ v: 240, to: 12, kind: "ac" })).toEqual({ v: 240, kind: "ac" });
    expect(parse({ v: 24, kind: "ac", dc: { v: 24 } })).toEqual({ v: 24, kind: "ac" });
  });
});
