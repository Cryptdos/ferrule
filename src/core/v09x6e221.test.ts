import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { checkProject } from "./checks";
import { addSystem, notDrawn, setPlantDesign, toDraw } from "./design";
import { newProject } from "./model";
import { otherSection } from "./modules";
import { addPage, addPlant, deleteElements, duplicateElements, placePlantView, setPlantViewShows, updatePlant } from "./ops";

/** v0.9 E221: a plant's controls placed apart from its power: *To draw*, Design and Check go by the half that isn't drawn. */
const web = (n: string) => readFileSync(new URL(`../web/components/${n}.svelte`, import.meta.url), "utf8");
const made = (more: Parameters<typeof addPlant>[4] = {}) => {
  const p = newProject("E221");
  addPage(p);
  const ahu = addPlant(p, "AHU-01", "Air handling unit", ["L", "N", "PE", "1", "2", "3", "4"], {
    points: [
      { name: "Power", form: "supply-in", pins: ["L", "N", "PE"], roles: { L: "line", N: "neutral", PE: "earth" } },
      { name: "Enable", form: "dry-in", pins: ["1", "2"] },
      { name: "Fault", form: "contact", pins: ["3", "4"] },
    ],
    ...more,
  });
  updatePlant(p, ahu.id, { power: "panel", powerPoints: ["Power"] });
  setPlantDesign(p, ahu.id, { system: addSystem(p, "AHU-01") });
  return { p, ahu };
};
/** One line for them all since v0.9 E929, *Show* opening To draw. */
const line = (p: ReturnType<typeof newProject>) => checkProject(p).filter((f) => f.opens === "todraw").map((f) => [f.level, f.message]);

describe("v0.9 E221: a plant with one section drawn isn't drawn", () => {
  for (const inPanel of [false, true])
    test(`${inPanel ? "panel" : "field"} plant: on To draw's list until both its sections are on a sheet`, () => {
      const { p, ahu } = made();
      if (inPanel) setPlantDesign(p, ahu.id, { inPanel: true });
      const one = () => toDraw(p)[inPanel ? "panel" : "plant"].find((x) => x.item.id === ahu.id)!;
      expect(one()).toMatchObject({ sheets: [], left: "not drawn" });
      expect(line(p)).toEqual([["warning", "1 of 1 plant isn't drawn yet (AHU-01)"]]);

      const a = placePlantView(p, p.pages[0]!.id, ahu.id, [10, 20]);
      expect(one()).toMatchObject({ sheets: [1], left: "" });
      expect(line(p)).toEqual([]);

      setPlantViewShows(p, p.pages[0]!.id, a.id, "power");
      expect(one()).toMatchObject({ sheets: [1], left: "Controls not drawn" });
      expect(line(p)).toEqual([["warning", "1 of 1 plant isn't all drawn yet (AHU-01's Controls)"]]);
      // Said once, as a plant on no sheet is: not its terminals again as a warning.
      expect(checkProject(p).filter((f) => /not shown on any sheet/.test(f.message))).toEqual([]);

      // Placed from the list, on another sheet: the half that's left, each view saying where the other is.
      const b = placePlantView(p, p.pages[1]!.id, ahu.id, [10, 20]);
      expect(b.params.shows).toBe("controls");
      expect(otherSection(p, a)!.at!.page.number).toBe(2);
      expect(otherSection(p, b)!.at!.page.number).toBe(1);
      expect(one()).toMatchObject({ sheets: [1, 2], left: "" });
      expect(line(p)).toEqual([]);

      deleteElements(p, p.pages[0]!.id, [a.id]);
      expect(one().left).toBe("Power not drawn");
      expect(line(p)).toEqual([["warning", "1 of 1 plant isn't all drawn yet (AHU-01's Power)"]]);
    });

  test("one whose terminals are all its power has nothing left to draw", () => {
    const p = newProject("t");
    const fan = addPlant(p, "EF-01", "Extract fan", ["L", "N", "PE"], { points: [{ name: "Power", form: "supply-in", pins: ["L", "N", "PE"] }] });
    updatePlant(p, fan.id, { power: "panel", powerPoints: ["Power"] });
    const v = placePlantView(p, p.pages[0]!.id, fan.id, [10, 20]);
    setPlantViewShows(p, p.pages[0]!.id, v.id, "power");
    expect(notDrawn(p, fan)).toBe("");
    expect(line(p)).toEqual([]);
  });

  test("Ctrl+D on a Power view draws what its Shows says", () => {
    const { p, ahu } = made();
    const pg = p.pages[0]!.id;
    const a = placePlantView(p, pg, ahu.id, [10, 20]);
    setPlantViewShows(p, pg, a.id, "power");
    const [id] = duplicateElements(p, pg, [a.id], [30, 0]);
    const b = p.pages[0]!.elements.find((e) => e.id === id)!;
    expect(b.params.shows).toBe("controls");
    expect(String(b.params.show).split(",")).toEqual(ahu.terminals.slice(3));
    expect(String(a.params.show).split(",")).toEqual(ahu.terminals.slice(0, 3));
  });

  test("one reading for To draw and Equipment's grid, and what's picked in it; Place… beside what isn't drawn", () => {
    expect(web("PlantSheet")).toContain("notDrawn(editor.project, p");
    // Several picked count those on a sheet, and all of each: `allDrawn` reads `notDrawn`.
    expect(web("RowsProps")).toContain("allDrawn(editor.project, p");
    expect(web("ToDrawView")).toContain("lists.plant.filter((x) => x.left)");
    // A row of the grid (v0.9 E414): its section *not drawn yet: Place…*, an action in place.
    expect(web("Props")).toContain('value: "not drawn yet: Place…", editor: { kind: "link", to: "placeOther", act: true }');
    expect(web("Props")).toContain("if (plantItem && !editor.simulating) startPlacing(editor, plantItem);");
  });
});
