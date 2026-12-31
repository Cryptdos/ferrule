/** v0.9 E719: a plant device's points. */
import { describe, expect, test } from "bun:test";
import { buildFloor } from "../bench/floor";
import { buildKs01 } from "../bench/ks01";
import type { Project } from "./model";
import { parseProject } from "./validate";
import { addProjectDevice, plantDiffersFromDevice, setDevices, takeDeviceTerminals, tookTerminalsText, updateProjectDevice } from "./ops";
import { addDesignPlant } from "./design";
import { matchPoints, pointsStand } from "./devicepoints";
import { deviceFrom, hasOf } from "./devicefrom";
import { STAND, deleteTerms, editOnDevice, moveTerms, newTerm, pointsFromPlant, setTerm, spareTerms, standItem, standProject, termOptions, termText } from "./devicestand";
import { cellOf, rowsOfPlant, setCell } from "./plantgrid";
import { nextTagFree } from "./tagnext";

const at = (p: Project, tag: string) => p.plant.find((x) => x.tag === tag)!;
/** A fan's device as its data sheet has it: mains first, then its enable, its fault relay and a speed input nobody's asked for. */
function fan(p: Project) {
  return addProjectDevice(p, {
    name: "Extract fan", maker: "", part: "", kind: "plant", w: 50, h: 90, d: 0,
    terminals: [{ n: "1", id: "L" }, { n: "2", id: "N" }, { n: "3", id: "EN" }, { n: "4", id: "24V" }, { n: "5", id: "C" }, { n: "6", id: "NO" }, { n: "7", id: "S1" }, { n: "8", id: "S2" }, { n: "9", id: "X" }],
    points: [
      { name: "Power", form: "supply-in", pins: ["1", "2"], roles: { "1": "line", "2": "neutral" } },
      { name: "Enable", form: "dry-in", pins: ["3", "4"], roles: { "3": "input", "4": "common" } },
      { name: "Fault", form: "contact", pins: ["5", "6"], roles: { "5": "common", "6": "no" } },
      { name: "Speed", form: "analogue-in", signal: "Voltage", pins: ["7", "8"], roles: { "7": "signal", "8": "return" } },
    ],
  } as never);
}

describe("a plant device's points (E719)", () => {
  test("given to plant with nothing set up, it fills the row: points, terminals and mark", () => {
    const p = buildFloor();
    const d = fan(p);
    updateProjectDevice(p, d.id, { mark: "fan" });
    const it = addDesignPlant(p, "");
    const [took] = setDevices(p, [`plant:${it.id}`], d.id);
    expect(it.terminals).toEqual(["1", "2", "3", "4", "5", "6", "7", "8", "9"]);
    expect(it.points!.map((q) => [q.name, q.form])).toEqual([["Power", "supply-in"], ["Enable", "dry-in"], ["Fault", "contact"], ["Speed", "analogue-in"]]);
    expect(it.mark).toBe("fan");
    expect(tookTerminalsText(took!)).toContain("9 terminals and 4 points");
    expect(plantDiffersFromDevice(it, d)).toBe(false);
  });
  test("given to plant with points of its own, each takes its own from the device, and nothing's added", () => {
    const p = buildFloor();
    const d = fan(p);
    const it = p.plant.find((x) => x.points?.some((q) => q.name === "Enable") && x.points.some((q) => q.name === "Fault")) ?? p.plant.find((x) => (x.points?.length ?? 0) > 1 && !x.module)!;
    const n = it.points!.length;
    setDevices(p, [`plant:${it.id}`], d.id);
    expect(it.points!.map((q) => q.name)).toEqual(["Enable", "Fault"]);
    expect(n).toBe(2);
    expect(it.points!.map((q) => q.pins)).toEqual([["3", "4"], ["5", "6"]]);
    expect(pointsStand(it, d).unused.map((q) => q.name)).toContain("Speed");
  });
  test("a name nobody typed gives way to the device's, one that was stays", () => {
    const p = buildFloor();
    const d = fan(p);
    const it = addDesignPlant(p, "");
    it.points = [{ name: "Point 1", form: "dry-in", pins: [] }, { name: "Trip", form: "contact", pins: [] }];
    setDevices(p, [`plant:${it.id}`], d.id);
    expect(it.points!.map((q) => q.name)).toEqual(["Enable", "Trip"]);
    expect(it.points![0]!.pins).toEqual(["3", "4"]);
  });
  test("two points that both have names of their own are never paired by guess", () => {
    const di = (name: string) => ({ name, form: "contact" as const, pins: [] });
    expect(matchPoints([di("Fault"), di("Trip")], [di("Running")]).size).toBe(0);
    expect(matchPoints([di("Fault"), { name: "Enable", form: "dry-in", pins: [] }], [di("Running")]).size).toBe(0);
    expect(matchPoints([di("Point 1"), { name: "Enable", form: "dry-in", pins: [] }], [di("Running")]).get("Point 1")?.name).toBe("Running");
    expect(matchPoints([di("Filter dirty")], [di("Contact")]).get("Filter dirty")?.name).toBe("Contact");
  });
  test("a point it's matched to under another name keeps the match when the device's is renamed", () => {
    const p = buildFloor();
    const d = addProjectDevice(p, { name: "DP switch", maker: "", part: "", kind: "plant", w: 1, h: 1, d: 0, terminals: [{ n: "1", id: "C" }, { n: "2", id: "NO" }], points: [{ name: "Contact", form: "contact", signal: "Volt-free", pins: ["1", "2"], roles: { "1": "common", "2": "no" } }] } as never);
    const it = addDesignPlant(p, "");
    it.points = [{ name: "Filter dirty", form: "contact", pins: [] }];
    setDevices(p, [`plant:${it.id}`], d.id);
    expect(it.points![0]).toMatchObject({ name: "Filter dirty", of: "Contact", pins: ["1", "2"], roles: { "1": "common", "2": "no" } });
    updateProjectDevice(p, d.id, { points: d.points!.map((q) => ({ ...q, name: "Switch" })) }, { from: "Contact", to: "Switch" });
    expect(it.points![0]!.of).toBe("Switch");
  });
  test("drawn and wired, its wires follow what each terminal does, not its place", () => {
    const p = buildKs01(null).project;
    // A plant on a sheet with a wire on a terminal of a point with roles.
    const found = p.plant.flatMap((x) => {
      if (x.module || x.equipment || x.device) return [];
      const v = p.pages.flatMap((pg) => pg.elements.filter((e) => e.symbol === "plant-view" && e.params.plant === x.id).map((e) => ({ pg, e })))[0];
      const q = (x.points ?? []).find((q) => q.form === "dry-in" && q.pins.length === 2 && q.pins.every((t) => q.roles?.[t]));
      if (!v || !q) return [];
      const wires = v.pg.segments.filter((s) => [s.from, s.to].some((r) => r[0] === v.e.id && q.pins.includes(r[1] as string)));
      return wires.length ? [{ x, v, q: { ...q, roles: { ...q.roles! } }, wires }] : [];
    })[0];
    expect(found).toBeDefined();
    const { x, v, q, wires } = found!;
    const role = (s: (typeof wires)[number]) => { const end = [s.from, s.to].find((r) => r[0] === v.e.id)!; return end[1] as string; };
    const before = wires.map((s) => q.roles![role(s)]);
    const d = fan(p);
    updateProjectDevice(p, d.id, { points: d.points!.map((y) => (y.name === "Enable" ? { ...y, name: q.name } : y)) });
    setDevices(p, [`plant:${x.id}`], d.id);
    const now = x.points!.find((y) => y.name === q.name)!;
    expect(now.pins).toEqual(["3", "4"]);
    expect(wires.map((s) => now.roles![role(s)])).toEqual(before);
  });
  test("with terminals alone it goes by place: an enable lands on whatever the device has first, its mains", () => {
    const p = buildFloor();
    const d = fan(p);
    updateProjectDevice(p, d.id, { points: undefined });
    const it = addDesignPlant(p, "");
    it.terminals = ["1", "2"];
    it.points = [{ name: "Enable", form: "dry-in", pins: ["1", "2"], roles: { "1": "input", "2": "common" } }];
    setDevices(p, [`plant:${it.id}`], d.id);
    expect(it.points![0]!.pins.map((t) => it.pins![t]!.id)).toEqual(["L", "N"]);
  });
  test("a device with terminals and no points gives them by place, as before", () => {
    const p = buildFloor();
    const d = addProjectDevice(p, { name: "TT", maker: "", part: "", kind: "plant", w: 1, h: 1, d: 0, terminals: [{ n: "1", id: "A" }, { n: "2", id: "B" }] } as never);
    const it = at(p, "AHU-SA-TT");
    const was = it.points!.map((q) => ({ ...q, pins: [...q.pins] }));
    setDevices(p, [`plant:${it.id}`], d.id);
    expect(it.points!.map((q) => q.pins)).toEqual(was.map((q) => q.pins));
    expect(it.pins!["1"]!.id).toBe("A");
  });
  test("a new device from plant starts with its points", () => {
    const p = buildFloor();
    const it = at(p, "AHU-SA-TT");
    const d = deviceFrom(p, `plant:${it.id}`);
    expect(d.points!.map((q) => q.name)).toEqual(it.points!.map((q) => q.name));
    expect(d.points![0]).not.toHaveProperty("channel");
  });
  test("one made before takes its plant's, those most of them have", () => {
    const p = buildFloor();
    const it = at(p, "AHU-SA-TT");
    const d = addProjectDevice(p, { ...deviceFrom(p, `plant:${it.id}`), points: undefined } as never);
    setDevices(p, [`plant:${it.id}`], d.id);
    const got = pointsFromPlant(p, d)!;
    expect(got.plant.id).toBe(it.id);
    expect(got.points[0]!.pins).toEqual(it.points![0]!.pins);
  });
  test("its points are set on the plant grid's own rules, wrong values kept as typed", () => {
    const p = buildFloor();
    const d = fan(p);
    const row = { id: "", plant: STAND, point: "Speed", first: false };
    const bad = editOnDevice(p, d, (x) => setCell(x, row, "signal", "banana"));
    expect(bad.points.find((q) => q.name === "Speed")!.typed).toEqual({ signal: "banana" });
    const good = editOnDevice(p, d, (x) => setCell(x, row, "signal", "4-20mA"));
    expect(good.points.find((q) => q.name === "Speed")!.signal).toBe("Current");
    // A terminal typed over keeps its number.
    const named = editOnDevice(p, d, (x) => setCell(x, { ...row, point: "Enable" }, "terminals", "ENA=Input 24V=Common"));
    expect(named.terminals.find((t) => t.n === "3")!.id).toBe("ENA");
    expect(named.terminals).toHaveLength(9);
    // Nothing done to the stand-in reaches the project.
    expect(p.plant.some((x) => x.id === STAND)).toBe(false);
    expect(d.points!.find((q) => q.name === "Speed")!.signal).toBe("Voltage");
  });
  test("its terminals: put on a point, what it does there, a new point by its name, moved and taken off", () => {
    const p = buildFloor();
    const d = fan(p);
    expect(spareTerms(d)).toEqual(["9"]);
    const s = standProject(p, d);
    expect(termText(standItem(s), "3", "point")).toBe("Enable");
    expect(termText(standItem(s), "3", "role")).toBe("Input");
    expect(termOptions(standItem(s), "5", "role")).toEqual(["", "Common", "NO", "NC", "FE"]);
    const a = editOnDevice(p, d, (x) => void setTerm(x, "9", "point", "Alarm"));
    expect(a.points.find((q) => q.name === "Alarm")!.pins).toEqual(["9"]);
    // A common shared by two points is on both.
    const b = editOnDevice(p, d, (x) => void setTerm(x, "2", "point", "Power, Speed"));
    expect(b.points.filter((q) => q.pins.includes("2")).map((q) => q.name)).toEqual(["Power", "Speed"]);
    expect(() => editOnDevice(p, d, (x) => void setTerm(x, "3", "role", "Line"))).toThrow(/doesn't suit/);
    const c = editOnDevice(p, d, (x) => void setTerm(x, "3", "n", "30"));
    expect(c.points.find((q) => q.name === "Enable")!.pins).toEqual(["30", "4"]);
    const n = editOnDevice(p, d, (x) => { const k = newTerm(x); setTerm(x, k, "name", "E"); });
    expect(n.terminals.at(-1)).toEqual({ n: "10", id: "E" });
    expect(editOnDevice(p, d, (x) => deleteTerms(x, ["3"])).points.find((q) => q.name === "Enable")!.pins).toEqual(["4"]);
    expect(editOnDevice(p, d, (x) => moveTerms(x, ["3"], -1)).terminals.map((t) => t.n).slice(0, 3)).toEqual(["1", "3", "2"]);
  });
  test("the grid offers a plant's device's other points, one picked coming set up", () => {
    const p = buildFloor();
    const d = fan(p);
    const it = addDesignPlant(p, "");
    it.points = [{ name: "Enable", form: "dry-in", pins: [] }];
    setDevices(p, [`plant:${it.id}`], d.id);
    it.points!.push({ name: "Point 2", form: "none", pins: [] });
    setCell(p, { id: "", plant: it.id, point: "Point 2", first: false }, "point", "Fault");
    expect(it.points![1]).toMatchObject({ name: "Fault", form: "contact", pins: ["5", "6"] });
  });
  test("a tag that's taken is kept as typed, the next one free offered", () => {
    const p = buildFloor();
    const it = addDesignPlant(p, "");
    const r = rowsOfPlant(it)[0]!;
    setCell(p, r, "tag", "FCU-02-N-01-TT");
    const c = cellOf(p, r, "tag");
    expect(c.wrong!.says).toBe("FCU-02-N-01-TT is taken");
    expect(c.wrong!.meant).toMatch(/^FCU-02-N-\d+-TT$/);
    expect(it.tag).toBe("");
  });
  test("its points say it's powered, and are kept in the file", () => {
    const p = buildFloor();
    const d = fan(p);
    expect(hasOf(p, d).power).toBe("takes");
    const back = parseProject(JSON.parse(JSON.stringify(p)));
    expect(back.devices!.find((x) => x.id === d.id)!.points).toEqual(d.points!);
  });
  test("a point its device hasn't got loses its terminals, never put on whatever's left", () => {
    const p = buildFloor();
    const d = fan(p);
    const it = addDesignPlant(p, "");
    it.terminals = ["1", "2", "3", "4"];
    it.points = [{ name: "Alarm", form: "contact", pins: ["1", "2"], roles: { "1": "common", "2": "no" } }, { name: "Enable", form: "dry-in", pins: ["3", "4"], roles: { "3": "input", "4": "common" } }];
    const [took] = setDevices(p, [`plant:${it.id}`], d.id);
    expect(it.points!.find((q) => q.name === "Enable")!.pins).toEqual(["3", "4"]);
    expect(it.points!.find((q) => q.name === "Alarm")!.pins).toEqual([]);
    expect(took!.astray).toEqual(["Alarm"]);
    expect(tookTerminalsText(took!)).toContain("Alarm isn't one of its points");
    takeDeviceTerminals(p, it.id);
    expect(it.points!.find((q) => q.name === "Enable")!.pins).toEqual(["3", "4"]);
  });
  test("the next tag free passes a number split by a letter, and counts a split one's letters on", () => {
    const used = new Set(["FCU-02-N-03-TT", "FCU-02-N-04-TT", "FCU-02-N-05A-TT", "FCU-02-N-05B-TT", "FCU-02-N-06-TT"]);
    expect(nextTagFree(used, "FCU-02-N-03-TT")).toBe("FCU-02-N-07-TT");
    expect(nextTagFree(used, "FCU-02-N-05A-TT")).toBe("FCU-02-N-05C-TT");
    expect(nextTagFree(new Set(["DSP-01"]), "DSP-01")).toBe("DSP-02");
  });
});
