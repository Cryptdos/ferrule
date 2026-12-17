import { describe, expect, test } from "bun:test";
import { newProject } from "./model";
import { addElement, addProjectDevice, setDevices, updateProjectDevice } from "./ops";
import { CONNECTIONS, connectionText, fieldText, kindColumns } from "./devices";
import { stripChecks } from "./checks";
import { parseProject } from "./validate";
import { buildKs01 } from "../bench/ks01";
import { billOfMaterials } from "./schedules";

describe("v0.9 E74: a terminal device says how it clamps", () => {
  test("Connection is Screw, Spring clamp or Push-in", () => {
    expect(CONNECTIONS.map((c) => c.label)).toEqual(["Screw", "Spring clamp", "Push-in"]);
    expect(connectionText({ connection: "pushin" })).toBe("Push-in");
    expect(fieldText("connection", { connection: "spring" })).toBe("Spring clamp");
  });
  test("set in Devices, kept in the file, and refused for anything else", () => {
    const p = newProject("x");
    const d = addProjectDevice(p, { name: "Feed-through", maker: "", part: "", kind: "terminal", w: 5, h: 50, d: 40 });
    updateProjectDevice(p, d.id, { connection: "pushin" });
    expect(p.devices!.find((x) => x.id === d.id)!.connection).toBe("pushin");
    expect(parseProject(JSON.parse(JSON.stringify(p))).devices!.find((x) => x.id === d.id)!.connection).toBe("pushin");
    expect(() => updateProjectDevice(p, d.id, { connection: "glue" as never })).toThrow();
    updateProjectDevice(p, d.id, { connection: undefined });
    expect(p.devices!.find((x) => x.id === d.id)!.connection).toBeUndefined();
  });
  test("a terminal device with none set: Check warns, once a device a strip, its terminals picked", () => {
    const p = newProject("x");
    const pg = p.pages[0]!.id;
    const a = addElement(p, pg, "terminal", [10, 10], { params: { strip: "X3" } });
    const b = addElement(p, pg, "terminal", [14, 10], { params: { strip: "X3" } });
    const d = addProjectDevice(p, { name: "Feed-through", maker: "", part: "", kind: "terminal", w: 5, h: 50, d: 40 });
    setDevices(p, [`el:${a.id}`, `el:${b.id}`], d.id);
    const warn = stripChecks(p).filter((f) => /doesn't say its connection/.test(f.message));
    expect(warn).toHaveLength(1);
    expect(warn[0]!.ids).toEqual([a.id, b.id]);
    updateProjectDevice(p, d.id, { connection: "screw" });
    expect(stripChecks(p).some((f) => /doesn't say its connection/.test(f.message))).toBe(false);
  });
  test("KS-01: the feed-through push-in and the earth screw on the bill; the double level warned", () => {
    const { project: p } = buildKs01(null);
    const bom = JSON.stringify(billOfMaterials(p));
    expect(bom).toContain("Feed-through 2.5 mm², push-in");
    expect(bom).toContain("Earth 2.5 mm², screw");
    expect(stripChecks(p).some((f) => f.message.includes("Double-level 2.5 mm² doesn't say its connection"))).toBe(true);
  });
  test("a terminal device's column in Devices", () => {
    expect(kindColumns("terminal", [])).toContain("connection");
    expect(kindColumns("fuseTerminal", []).length).toBeLessThanOrEqual(4);
  });
});
