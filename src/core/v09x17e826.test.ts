import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { addController, addModule } from "./controllers";
import { addDesignPlant, addDesignPoint, addSystem, setPlantDesign } from "./design";
import { newProject, type PlantItem, type Project } from "./model";
import { addNetwork } from "./network";
import { addProjectDevice, deletePlant, updatePlant } from "./ops";
import { actualOf, cellOf, keptCount, setCell, takeKept, type PCol, type PRow } from "./plantgrid";

// E826: what was typed in Equipment and kept, as nothing was right for it yet, stayed flagged for good, *kept as typed* and
// no reason given, once it was (found 31 Dec 2026 pasting a project's plant, then its devices: 72 devices, 39 channels and a
// network, each to be typed again).

const plant = (p: Project, tag: string, ...points: string[]): PlantItem => {
  const it = addDesignPlant(p);
  updatePlant(p, it.id, { tag });
  for (const name of points) addDesignPoint(p, it.id, { name });
  return p.plant.find((x) => x.id === it.id)!;
};
const row = (it: PlantItem, point?: string): PRow => ({ id: "", plant: it.id, ...(point ? { point } : {}), first: true });
/** A cell typed, kept and flagged; then something done, and what's kept looked at as every change does. */
const typed = (p: Project, it: PlantItem, c: PCol, v: string, point?: string) => {
  setCell(p, row(it, point), c, v);
  expect(cellOf(p, row(it, point), c)).toMatchObject({ text: v, wrong: {} });
  expect(actualOf(p, row(it, point), c)).not.toBe(v);
};
const right = (p: Project, it: PlantItem, c: PCol, v: string, point?: string) => {
  takeKept(p);
  expect(cellOf(p, row(p.plant.find((x) => x.id === it.id)!, point), c)).toMatchObject({ text: v });
  expect(cellOf(p, row(it, point), c).wrong).toBeUndefined();
  expect(actualOf(p, row(it, point), c)).toBe(v);
};

describe("what's kept as typed is taken once it's right", () => {
  test("a device's name, once the project has it", () => {
    const p = newProject("T");
    const a = plant(p, "AHU-01-TT", "Temperature"), b = plant(p, "AHU-02-TT", "Temperature");
    typed(p, a, "device", "Duct sensor");
    typed(p, b, "device", "duct-sensor");
    takeKept(p);
    expect(keptCount(p)).toBe(2);
    addProjectDevice(p, { name: "Duct sensor", maker: "", part: "", kind: "plant", w: 30, h: 30, d: 0 });
    right(p, a, "device", "Duct sensor");
    // Typed in other capitals, or a dash for a space: that device, as it would be typed now.
    expect(actualOf(p, row(b), "device")).toBe("Duct sensor");
    expect(keptCount(p)).toBe(0);
  });
  test("a network's, once it's made", () => {
    const p = newProject("T");
    const a = plant(p, "MTR-01", "Comms");
    setCell(p, row(a, "Comms"), "type", "COMMS");
    typed(p, a, "network", "Field bus", "Comms");
    const n = addNetwork(p, "bus");
    n.name = "Field bus";
    right(p, a, "network", "Field bus", "Comms");
  });
  test("a channel, once its module's there, and once another's off it", () => {
    const p = newProject("T");
    const a = plant(p, "FCU-01", "Fault"), b = plant(p, "FCU-02", "Fault");
    for (const it of [a, b]) setCell(p, row(it, "Fault"), "type", "DI");
    typed(p, a, "channel", "A1-1 DI1", "Fault");
    typed(p, b, "channel", "A1-1 DI1", "Fault");
    const c = addController(p);
    const m = addModule(p, c.id, { type: "di", channels: 4 });
    updatePlant(p, m.id, { tag: "A1-1" });
    takeKept(p);
    // The first of them has it; the other says who has.
    expect(actualOf(p, row(a, "Fault"), "channel")).toBe("A1-1 DI1");
    expect(cellOf(p, row(b, "Fault"), "channel").wrong!.says).toContain("FCU-01 Fault on it");
    deletePlant(p, a.id);
    right(p, b, "channel", "A1-1 DI1", "Fault");
  });
  test("a tag, once it's free, and one that comes free by it", () => {
    const p = newProject("T");
    const a = plant(p, "EF-01"), b = plant(p, "EF-02"), c = plant(p, "EF-03");
    typed(p, c, "tag", "EF-02");
    typed(p, b, "tag", "EF-01");
    deletePlant(p, a.id);
    takeKept(p);
    expect([b, c].map((x) => p.plant.find((y) => y.id === x.id)!.tag)).toEqual(["EF-01", "EF-02"]);
    expect(keptCount(p)).toBe(0);
  });
  test("a signal and terminals typed before the type they suit", () => {
    const p = newProject("T");
    const a = plant(p, "AHU-01-TT", "Temperature");
    typed(p, a, "signal", "0–10 V", "Temperature");
    setCell(p, row(a, "Temperature"), "type", "AI");
    right(p, a, "signal", "Voltage", "Temperature");
  });
  test("what's still wrong stays as typed and says why, and nothing's refused for it", () => {
    const p = newProject("T");
    addSystem(p, "AHU 1");
    const a = plant(p, "AHU-01-TT", "Temperature");
    setPlantDesign(p, a.id, { system: "AHU 1" });
    setCell(p, row(a, "Temperature"), "type", "nonsense");
    setCell(p, row(a), "power", "mains");
    const before = JSON.stringify(p);
    takeKept(p);
    expect(JSON.stringify(p)).toBe(before);
    expect(cellOf(p, row(a), "power").wrong!.says).toContain("None, From the panel or By others");
  });
  test("a project with nothing kept isn't touched", () => {
    const p = newProject("T");
    plant(p, "AHU-01-TT", "Temperature");
    const before = JSON.stringify(p);
    takeKept(p);
    expect(JSON.stringify(p)).toBe(before);
  });
  test("done after every change: the editor's, a tool's, and one to a device's own points", () => {
    const src = (f: string) => readFileSync(new URL(f, import.meta.url), "utf8");
    expect(src("../web/editor.svelte.ts")).toContain("takeKept(draft);");
    expect(src("../server/mcp-tools.ts")).toContain("takeKept(p);");
    expect(src("./devicestand.ts")).toContain("takeKept(p);");
  });
});
