/** v0.8.x5 step 7: a plant's power is a section of its own, drawn with its controls or apart (E112). */
import { describe, expect, test } from "bun:test";
import { checkProject } from "./checks";
import { FORMAT_VERSION, newProject } from "./model";
import { freeSections, powerTerminals, viewsOf } from "./modules";
import { addPlant, duplicateElements, placePlantView, setPlantViewShows, updatePlant } from "./ops";
import { parseProject } from "./validate";

const fanProject = () => {
  const p = newProject("E112");
  const pg = p.pages[0]!;
  const fan = addPlant(p, "G1", "Supply fan", ["L1", "L2", "L3", "PE", "1", "2", "3", "4"], {
    points: [
      { name: "Power", form: "supply-in", pins: ["L1", "L2", "L3", "PE"], roles: { L1: "line", L2: "line", L3: "line", PE: "earth" } },
      { name: "Run", form: "powered-in", pins: ["1", "2"] },
      { name: "Fault", form: "contact", pins: ["3", "4"], roles: { "3": "common", "4": "no" } },
    ],
  });
  return { p, pg, fan };
};
const shows = (el: { params: Record<string, unknown> }) => String(el.params.show ?? "").split(",").filter(Boolean);

describe("v0.8 E112: Power, a choice of three", () => {
  test("None, By others (POWER BY OTHERS on its view) or From the panel; By others or None lets ticks go", () => {
    const { p, pg, fan } = fanProject();
    const v = placePlantView(p, pg.id, fan.id, [10, 70]);
    expect(v.params.pbo).toBe(false);
    updatePlant(p, fan.id, { power: "others" });
    expect(fan.power).toBe("others");
    expect(viewsOf(p, fan.id)[0]!.el.params.pbo).toBe(true);
    updatePlant(p, fan.id, { power: "panel", powerPoints: ["Power"] });
    expect(fan.powerPoints).toEqual(["Power"]);
    expect(viewsOf(p, fan.id)[0]!.el.params.pbo).toBe(false);
    updatePlant(p, fan.id, { power: "others" });
    expect(fan.powerPoints).toBeUndefined();
    updatePlant(p, fan.id, { power: "none" });
    expect(fan.power).toBeUndefined();
  });
  test("only Power input, Power output and Through points tick; more than one can", () => {
    const { p, fan } = fanProject();
    updatePlant(p, fan.id, { power: "panel", powerPoints: ["Power", "Run", "Nowhere"] });
    expect(fan.powerPoints).toEqual(["Power"]);
    expect([...powerTerminals(fan)!]).toEqual(["L1", "L2", "L3", "PE"].map((id) => fan.terminals.find((t) => (fan.pins?.[t]?.id ?? t) === id)!));
    // A renamed point stays ticked.
    updatePlant(p, fan.id, { points: fan.points!.map((x) => (x.name === "Power" ? { ...x, name: "Mains" } : x)) });
    expect(fan.powerPoints).toEqual(["Mains"]);
    // With nothing ticked it has no Power section.
    updatePlant(p, fan.id, { powerPoints: [] });
    expect(powerTerminals(fan)).toBeNull();
  });
});

describe("v0.8 E112: each section drawn once, on a view showing both or one", () => {
  test("a further view shows the section not yet drawn; a third is refused, saying where each is", () => {
    const { p, pg, fan } = fanProject();
    updatePlant(p, fan.id, { power: "panel", powerPoints: ["Power"] });
    const a = placePlantView(p, pg.id, fan.id, [10, 70]);
    expect(shows(a)).toEqual(fan.terminals);
    expect(() => placePlantView(p, pg.id, fan.id, [60, 70])).toThrow(/Plant is drawn once: G1 is on 1-\d+, with all its terminals/);
    setPlantViewShows(p, pg.id, a.id, "controls");
    expect(shows(a)).toHaveLength(4);
    const b = placePlantView(p, pg.id, fan.id, [60, 70]);
    expect(b.params.shows).toBe("power");
    expect(shows(b)).toEqual([...powerTerminals(fan)!]);
    expect(freeSections(p, fan)).toEqual([]);
    expect(() => placePlantView(p, pg.id, fan.id, [100, 70])).toThrow(/a section at a time: G1's Power is on 1-\d+ and its Controls on 1-\d+/);
    expect(() => setPlantViewShows(p, pg.id, a.id, "both")).toThrow(/Power is already on/);
    expect(() => setPlantViewShows(p, pg.id, b.id, "controls")).toThrow(/Controls is already on/);
    // Ctrl+D: no copy while both are drawn.
    expect(duplicateElements(p, pg.id, [a.id], [4, 0])).toEqual([]);
  });
  test("Ctrl+D on one section's view, the other not yet drawn, makes a view of the other", () => {
    const { p, pg, fan } = fanProject();
    updatePlant(p, fan.id, { power: "panel", powerPoints: ["Power"] });
    const a = placePlantView(p, pg.id, fan.id, [10, 70]);
    setPlantViewShows(p, pg.id, a.id, "power");
    const [copy] = duplicateElements(p, pg.id, [a.id], [20, 0]);
    const el = pg.elements.find((e) => e.id === copy)!;
    expect(el.params.shows).toBe("controls");
  });
  test("with no Power section a view shows the whole plant, and a second view drawing nothing is said in Check", () => {
    const { p, pg, fan } = fanProject();
    updatePlant(p, fan.id, { power: "panel", powerPoints: ["Power"] });
    const a = placePlantView(p, pg.id, fan.id, [10, 70]);
    setPlantViewShows(p, pg.id, a.id, "controls");
    const b = placePlantView(p, pg.id, fan.id, [60, 70]);
    expect(() => setPlantViewShows(p, pg.id, a.id, "power")).toThrow();
    updatePlant(p, fan.id, { power: "others" });
    expect(a.params.shows).toBeUndefined();
    expect(shows(a)).toEqual(fan.terminals);
    expect(shows(b)).toEqual([]);
    expect(checkProject(p).some((f) => /view shows nothing \(.*\): plant is drawn once, a section at a time/.test(f.message))).toBe(true);
    expect(() => setPlantViewShows(p, pg.id, a.id, "power")).toThrow(/has no Power section/);
  });
});

describe("v0.8 E112: in the file", () => {
  test("power and its ticks are read back, kept to its power points; the format moved on", () => {
    const { p, fan } = fanProject();
    updatePlant(p, fan.id, { power: "panel", powerPoints: ["Power"] });
    const json = JSON.parse(JSON.stringify(p));
    json.plant[0].powerPoints = ["Power", "Run"];
    const back = parseProject(json);
    expect(back.plant[0]!.power).toBe("panel");
    expect(back.plant[0]!.powerPoints).toEqual(["Power"]);
    expect(FORMAT_VERSION).toBeGreaterThanOrEqual(41);
  });
});
