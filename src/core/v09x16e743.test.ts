/** E743: a plant drawn in pieces, each point on the view ticked for it, each view saying where the others are. */
import { describe, expect, test } from "bun:test";
import { newProject } from "./model";
import { addController, addModule } from "./controllers";
import { addSystem, notDrawn } from "./design";
import { addPage, addPlant, placePlantView, setPlantViewShows, setQuickEntry, deleteElements } from "./ops";
import { goesWith, inPieces, otherPieces, pointsDrawn, pointsLeft, viewPoints, viewsOf } from "./modules";
import { designChecks } from "./checks";
import { elementTexts } from "./tags";
import { parseProject } from "./validate";

/** A fan: its Enable on a DO, its Fault on a DI, its Temperature on a UIO, two terminals each. */
function fan() {
  const p = newProject("t");
  const [a, b] = [p.pages[0]!, addPage(p)];
  const f = addPlant(p, "EF-01", "Extract fan");
  setQuickEntry(p, f.id, "enable: 1 2 | fault: 3 4 | temp: 5 6");
  return { p, a, b, f };
}
const shown = (el: { params: Record<string, unknown> }) => String(el.params.show).split(",");

describe("E743: a plant in pieces", () => {
  test("a point placed by itself: the rest is still to draw, and each says where the other is", () => {
    const { p, a, b, f } = fan();
    const names = f.points!.map((q) => q.name);
    const one = placePlantView(p, a.id, f.id, [20, 40], undefined, [names[1]!]);
    expect(shown(one)).toEqual(["3", "4"]);
    expect(inPieces(p, f)).toBe(true);
    expect(notDrawn(p, f)).toBe(`${names[0]}, ${names[2]} not drawn`);
    expect(otherPieces(p, one)).toEqual([{ points: [names[0]!, names[2]!] }]);
    // The rest lands with what's left, on whichever sheet, first or after.
    const rest = placePlantView(p, b.id, f.id, [40, 40]);
    expect(shown(rest)).toEqual(["1", "2", "5", "6"]);
    expect(pointsLeft(p, f)).toEqual([]);
    expect(elementTexts(one, p).pieces).toEqual([["OTHERS", `ON 2-${viewsOf(p, f.id)[1]!.address.split("-")[1]}`]]);
    expect(() => placePlantView(p, a.id, f.id, [60, 40])).toThrow("EF-01 is all drawn");
  });
  test("a view placed on an earlier sheet than a piece takes nothing from it", () => {
    const { p, a, b, f } = fan();
    const names = f.points!.map((q) => q.name);
    const piece = placePlantView(p, b.id, f.id, [20, 40], undefined, [names[1]!]);
    const rest = placePlantView(p, a.id, f.id, [20, 40]);
    expect(shown(piece)).toEqual(["3", "4"]);
    expect(viewPoints(rest)).toEqual([names[0]!, names[2]!]);
  });
  test("unticked on the whole view, it's off it; ticked back, it's whole again", () => {
    const { p, a, f } = fan();
    addSystem(p, "Extract");
    const names = f.points!.map((q) => q.name);
    const el = placePlantView(p, a.id, f.id, [20, 40]);
    expect(el.params.shows).toBeUndefined();
    setPlantViewShows(p, a.id, el.id, [names[0]!, names[2]!]);
    expect(shown(el)).toEqual(["1", "2", "5", "6"]);
    expect(designChecks(p).some((x) => x.message === `1 of 1 plant isn't all drawn yet (EF-01's ${names[1]})`)).toBe(true);
    setPlantViewShows(p, a.id, el.id, names);
    expect(el.params.shows).toBeUndefined();
    expect(shown(el)).toEqual(["1", "2", "3", "4", "5", "6"]);
    expect(() => setPlantViewShows(p, a.id, el.id, [])).toThrow("at least one point");
  });
  test("one on another view is refused, saying where; that view deleted, it's to draw again", () => {
    const { p, a, b, f } = fan();
    const names = f.points!.map((q) => q.name);
    const one = placePlantView(p, a.id, f.id, [20, 40], undefined, [names[1]!]);
    const rest = placePlantView(p, b.id, f.id, [20, 40]);
    expect(() => setPlantViewShows(p, b.id, rest.id, names)).toThrow(`EF-01's ${names[1]} is on 1-`);
    deleteElements(p, a.id, [one.id]);
    expect(pointsLeft(p, f).map((q) => q.name)).toEqual([names[1]!]);
    setPlantViewShows(p, b.id, rest.id, names);
    expect(inPieces(p, f)).toBe(false);
  });
  test("points that share a terminal go together; To draw's page has each where it's drawn", () => {
    const p = newProject("t");
    const v = addPlant(p, "MB-01", "Valve");
    setQuickEntry(p, v.id, "position: 2 3 | feedback: 4 2 | other: 7 8");
    const [pos, fb, other] = v.points!;
    expect(goesWith(v, pos!)).toEqual([pos!, fb!]);
    expect(goesWith(v, other!)).toEqual([other!]);
    const el = placePlantView(p, p.pages[0]!.id, v.id, [20, 40], undefined, [pos!.name, fb!.name]);
    expect(shown(el)).toEqual(["2", "3", "4"]);
    expect(pointsDrawn(p, v).map((d) => !!d.at)).toEqual([true, true, false]);
  });
  test("a point's new name goes to the view ticked for it, and the file keeps it", () => {
    const { p, a, f } = fan();
    const names = f.points!.map((q) => q.name);
    placePlantView(p, a.id, f.id, [20, 40], undefined, [names[1]!]);
    const q = parseProject(JSON.parse(JSON.stringify(p)));
    const el = viewsOf(q, f.id)[0]!.el;
    expect(viewPoints(el)).toEqual([names[1]!]);
    expect(shown(el)).toEqual(["3", "4"]);
  });
});
