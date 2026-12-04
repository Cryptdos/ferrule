/**
 * v0.8.x step 2: a view's Properties. Terminals and channels on another view
 * are one line a view (E51), by the one piece of code for plant and modules.
 * E50's test of the Terminals window is in `src/web/terminalsopen.test.ts`.
 */
import { describe, expect, test } from "bun:test";
import { addController, addModule } from "./controllers";
import { newProject } from "./model";
import { elsewhereByView } from "./modules";
import { addPage, addPlant, placePlantView, setPlantViewTerminals } from "./ops";

describe("v0.8 E51: what's on another view is one line a view", () => {
  test("a module's channels: one line, a run written as a range, and those channels out of the tick list", () => {
    const p = newProject("t");
    const pg = p.pages[0]!.id;
    const c = addController(p);
    const m = addModule(p, c.id, { type: "di", channels: 16 });
    const pts = m.points!;
    const pinsOf = (from: number, to: number) => pts.slice(from, to).flatMap((q) => q.pins);
    const a = placePlantView(p, pg, m.id, [10, 30]);
    setPlantViewTerminals(p, pg, a.id, [...new Set(pinsOf(0, 8))]);
    const b = placePlantView(p, pg, m.id, [70, 30]);
    setPlantViewTerminals(p, pg, b.id, [...new Set(pinsOf(10, 16))].filter((t) => !pinsOf(0, 8).includes(t)));
    const r = elsewhereByView(p, b, pts);
    expect(r.lines.map((l) => [l.at.el.id, l.text])).toEqual([[a.id, `${pts[0]!.name}–${pts[7]!.name}`]]);
    expect([...r.away]).toEqual([0, 1, 2, 3, 4, 5, 6, 7]);
    // From the first view: the second, and only what's on it.
    const back = elsewhereByView(p, a, pts);
    expect(back.lines.map((l) => l.at.el.id)).toEqual([b.id]);
    expect(back.away.has(8)).toBe(false);
  });

  // On a module (plant is drawn once since v0.8.x4 E88); the one function serves both.
  const module8 = (p: ReturnType<typeof newProject>) => addModule(p, addController(p, "C").id, { type: "di", channels: 8, pattern: { ids: "DI", group: "DI#" } });
  test("a module on three views: two lines on each, in drawing order; a break in a run, and a pair, written with commas", () => {
    const p = newProject("t");
    const pg = p.pages[0]!.id;
    const pg2 = addPage(p, "Sheet 2").id;
    const fan = module8(p);
    const items = fan.terminals.map((t) => ({ name: t, pins: [t] }));
    const later = placePlantView(p, pg2, fan.id, [20, 30]);
    setPlantViewTerminals(p, pg2, later.id, ["7", "8"]);
    const first = placePlantView(p, pg, fan.id, [20, 30]);
    setPlantViewTerminals(p, pg, first.id, ["1", "2", "3", "5"]);
    const mid = placePlantView(p, pg, fan.id, [60, 30]);
    setPlantViewTerminals(p, pg, mid.id, ["4", "6"]);
    const fromMid = elsewhereByView(p, mid, items);
    expect(fromMid.lines.map((l) => [l.at.el.id, l.text])).toEqual([
      [first.id, "1–3, 5"],
      [later.id, "7, 8"],
    ]);
    expect(fromMid.lines.map((l) => l.at.address.split("-")[0])).toEqual(["1", "2"]);
    expect(elsewhereByView(p, first, items).lines.map((l) => l.text)).toEqual(["4, 6", "7, 8"]);
    expect(elsewhereByView(p, later, items).lines.map((l) => l.text)).toEqual(["1–3, 5", "4, 6"]);
  });

  test("a view with nothing of the module's on it isn't listed", () => {
    const p = newProject("t");
    const pg = p.pages[0]!.id;
    const fan = addModule(p, addController(p, "C").id, { type: "di", channels: 2, pattern: { ids: "DI", group: "DI#" } });
    const a = placePlantView(p, pg, fan.id, [20, 30]);
    setPlantViewTerminals(p, pg, a.id, ["1", "2"]);
    const empty = placePlantView(p, pg, fan.id, [60, 30]);
    setPlantViewTerminals(p, pg, empty.id, []);
    const items = fan.terminals.map((t) => ({ name: t, pins: [t] }));
    expect(elsewhereByView(p, a, items).lines).toEqual([]);
    expect(elsewhereByView(p, empty, items).lines.map((l) => l.text)).toEqual(["1, 2"]);
  });
});
