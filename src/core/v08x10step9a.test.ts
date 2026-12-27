/** v0.8.x10 step 9a: a plant device has terminals, and giving it to a plant brings them (E267); a lamp's device can set
 *  its colour (E264). */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { buildKs01 } from "../bench/ks01";
import { deviceDiff, parseDeviceTerminals, parseProjectDevices, projectCopy, type DeviceEntry } from "./devices";
import { lampColourOf } from "./ga";
import { newProject, type Element, type PlantItem, type Project } from "./model";
import { addPage, addPlant, addProjectDevice, connect, placePlantView, plantDiffersFromDevice, setDevices, takeDeviceTerminals, tookTerminalsText, updatePin, updateProjectDevice } from "./ops";
import { elementTexts } from "./tags";
import { localGeometry } from "./symbols";
import { checkProject } from "./checks";

const web = (p: string) => readFileSync(new URL(`../web/${p}`, import.meta.url), "utf8");

function sensor(terms = ["1", "2", "3"]) {
  const p = newProject("T");
  const page = addPage(p, "One");
  const item = addPlant(p, "", "Sensor", terms, { prefix: "B", points: [{ name: "Value", form: "analogue-out", pins: ["2", "3"] }] });
  const view = placePlantView(p, page.id, item.id, [40, 40]);
  return { p, page, item, view };
}
const plantOf = (p: Project, id: string) => p.plant.find((x) => x.id === id) as PlantItem;

describe("E267: a plant device has terminals, a row each", () => {
  test("read and kept: number, id, group, shown as; never one typed box", () => {
    expect(parseDeviceTerminals([{ n: "1", id: "L" }, { n: "x" }, { n: "", shownAs: "ethernet", id: "ETH" }, { n: "3", group: "IO1" }])).toEqual([{ n: "1", id: "L" }, { n: "", id: "ETH", shownAs: "ethernet" }, { n: "3", group: "IO1" }]);
    const [d] = parseProjectDevices([{ id: "d1", name: "Sensor", kind: "plant", w: 1, h: 1, terminals: [{ n: "1", id: "T1" }] }]);
    expect(d!.terminals).toEqual([{ n: "1", id: "T1" }]);
    const entry = { id: "x", serial: "AB12CD34", name: "S", maker: "", part: "", kind: "plant", w: 1, h: 1, d: 0, notes: "", files: [], terminals: [{ n: "1", id: "T1" }] } as DeviceEntry;
    expect(projectCopy(entry).terminals).toEqual([{ n: "1", id: "T1" }]);
  });
  test("the library's rundown shows them", () => {
    const lines = deviceDiff({ terminals: [{ n: "1", id: "T1" }] }, { terminals: [{ n: "1", id: "T1" }, { n: "2", id: "T2" }] });
    expect(lines).toEqual([{ field: "terminals", label: "Terminals", from: "1 terminal: 1 T1", to: "2 terminals: 1 T1, 2 T2" }]);
  });
  test("Properties: a table, a row a terminal, with New terminal", () => {
    const props = web("components/DeviceProps.svelte");
    // A row of its page's grid since v0.9 E415, held as its table.
    expect(props).toContain('if (d.kind === "plant") add({ id: "terminals"');
    expect(props).toContain("<button onclick={newTerm}>New terminal</button>");
    expect(props).toContain("<th title=\"A whole number, the maker's reference\">Number</th>");
  });
});

describe("E267: giving a plant its device overwrites its terminals in order", () => {
  test("fewer on the device: the plant's last ones go; wires and points stay on by place; a toast says so", () => {
    const { p, page, item, view } = sensor();
    const other = addPlant(p, "", "Other", ["1"], {});
    const ov = placePlantView(p, page.id, other.id, [80, 40]);
    connect(p, page.id, [view.id, "2"], [ov.id, "1"]);
    connect(p, page.id, [view.id, "3"], [ov.id, "1"]);
    const dev = addProjectDevice(p, { name: "Two-wire", maker: "", part: "", kind: "plant", w: 1, h: 1, d: 0, terminals: [{ n: "5", id: "T1" }, { n: "6", id: "T2", group: "A" }] });
    const took = setDevices(p, [`plant:${item.id}`], dev.id);
    const it = plantOf(p, item.id);
    expect(it.terminals).toEqual(["5", "6"]);
    expect(it.pins).toEqual({ "5": { id: "T1" }, "6": { id: "T2", group: "A" } });
    // The wire on the second terminal is on the device's second; the one on the third (removed) has lost its end.
    const ends = page.segments.map((s) => [s.from, s.to].find((e) => e[0] === view.id)?.[1]);
    expect(ends).toContain("6");
    expect(ends).not.toContain("3");
    // The point on 2 and 3 keeps its place on 2 (now 6); 3's place is gone.
    expect(it.points![0]!.pins).toEqual(["6"]);
    expect(took).toEqual([{ plant: it.tag || "B?", count: 2, added: 0, removed: 1 }]);
    expect(tookTerminalsText(took[0]!)).toBe(`${it.tag || "B?"} has its device's 2 terminals; 1 removed`);
  });
  test("more on the device: they're added; numbers that swap places don't clash", () => {
    const { p, item } = sensor(["1", "2"]);
    const dev = addProjectDevice(p, { name: "Three", maker: "", part: "", kind: "plant", w: 1, h: 1, d: 0, terminals: [{ n: "2" }, { n: "1" }, { n: "3", id: "PE" }] });
    setDevices(p, [`plant:${item.id}`], dev.id);
    const it = plantOf(p, item.id);
    expect(it.terminals).toEqual(["2", "1", "3"]);
    expect(it.points![0]!.pins).toEqual(["1"]);
  });
  test("a device with no terminals changes none; a module isn't touched", () => {
    const { p, item } = sensor(["1", "2"]);
    const dev = addProjectDevice(p, { name: "Bare", maker: "", part: "", kind: "plant", w: 1, h: 1, d: 0 });
    expect(setDevices(p, [`plant:${item.id}`], dev.id)).toEqual([]);
    expect(plantOf(p, item.id).terminals).toEqual(["1", "2"]);
  });
  test("changed on the plant afterwards: it differs, and Take the device's overwrites them again; the device is never changed", () => {
    const { p, item } = sensor(["1", "2"]);
    const dev = addProjectDevice(p, { name: "Two", maker: "", part: "", kind: "plant", w: 1, h: 1, d: 0, terminals: [{ n: "1", id: "T1" }, { n: "2", id: "T2" }] });
    setDevices(p, [`plant:${item.id}`], dev.id);
    expect(plantDiffersFromDevice(plantOf(p, item.id), dev)).toBe(false);
    updatePin(p, item.id, "2", { id: "SIG" });
    expect(plantDiffersFromDevice(plantOf(p, item.id), dev)).toBe(true);
    expect(dev.terminals).toEqual([{ n: "1", id: "T1" }, { n: "2", id: "T2" }]);
    takeDeviceTerminals(p, item.id);
    expect(plantOf(p, item.id).pins?.["2"]?.id).toBe("T2");
    // On its page's Device card since v0.9 E531 (its Set up's Device step since v0.8 E348 before).
    expect(web("components/PartDevice.svelte")).toContain(">Take the device's</button>");
  });
  test("KS-01's sensor takes T1 and T2", () => {
    const { project, plant } = buildKs01(null);
    const it = project.plant.find((x) => x.id === plant.temp!.id)!;
    expect(it.terminals).toEqual(["1", "2"]);
    expect([it.pins?.["1"]?.id, it.pins?.["2"]?.id]).toEqual(["T1", "T2"]);
    expect(checkProject(project).some((f) => /Temperature sensor|B3-36/.test(f.message) && f.level === "error")).toBe(false);
  });
});

describe("E264: a lamp's device can set its colour", () => {
  const lamp = (p: Project) => p.pages.flatMap((pg) => pg.elements).find((e) => e.symbol === "lamp" && e.label === "LAMP 2") as Element;
  test("set, it's the lamp's colour on the schematic, the door and in Simulate; its own kept under it", () => {
    const { project } = buildKs01(null);
    const el = lamp(project);
    expect(el.params.colour).toBe("Wh");
    expect(lampColourOf(project, el)).toBe("Rd");
    const t = elementTexts(el, project);
    expect(localGeometry(el, t).prims.some((x) => x.t === "text" && (x as { text: string }).text === "Rd")).toBe(true);
    // The door draws its lens by it (it's placed there, so not a candidate to place).
    expect(web("components/GaLayer.svelte")).toContain("{@const code = lampColourOf(project, dp.el)}");
  });
  test("cleared, the lamp's own is back", () => {
    const { project } = buildKs01(null);
    const el = lamp(project);
    updateProjectDevice(project, el.device!, { colour: undefined });
    expect(lampColourOf(project, el)).toBe("Wh");
  });
  test("Draft greys the lamp's own; Devices gives a lamp a Colour, empty to start", () => {
    // Its row read only, its device's (v0.9 E414, partpage.ts).
    expect(readFileSync(new URL("./partpage.ts", import.meta.url), "utf8")).toContain('if (el.symbol === "lamp" && p.key === "colour" && dev?.colour) {');
    // Swatches in its page's grid since v0.9 E415.
    expect(web("components/DeviceProps.svelte")).toContain('swatched(lampColours, "None: each lamp\'s own")');
    expect(web("components/Canvas.svelte")).toContain("lampColour(lampColourOf(editor.project, el))");
  });
});
