/** v0.8 x2 step 3: E60 (a channel by its own terminals), E61 (a further view starts empty), E59. */
import { describe, expect, test } from "bun:test";
/** Building CP-02 takes longer than bun\'s 5 s default on a slow machine (v0.8.x3 step 0). */
const CP02_TIMEOUT = 30_000;
import { buildCp02 } from "../bench/cp02";
import { checkProject } from "./checks";
import { newProject } from "./model";
import { channelShown, ownPins, tickChannel, viewsOf } from "./modules";
import { addPage, addPlant, duplicateElements, placePlantView, setPlantViewTerminals } from "./ops";

const shownOf = (el: { params: Record<string, unknown> }) => new Set(String(el.params.show ?? "").split(",").filter(Boolean));

describe("v0.8 E60: a channel is shown by its own terminals; a shared common goes with the last of its channels", () => {
  test("CP-02's UIO on sheet 16: its channels unticked one by one, the view shrinking each time to nothing; a pair ticked back with its C", () => {
    const p = buildCp02(null).project;
    const page = p.pages.find((x) => x.number === 16)!;
    const view = page.elements.find((e) => {
      if (e.symbol !== "plant-view") return false;
      const it = p.plant.find((q) => q.id === e.params.plant);
      return !!it?.module && (it.points ?? []).some((a) => (it.points ?? []).some((b) => a !== b && a.pins.some((t) => b.pins.includes(t))));
    })!;
    const item = p.plant.find((q) => q.id === view.params.plant)!;
    const on = () => (item.points ?? []).filter((q) => channelShown(item, q, shownOf(view)));
    // Shared commons: some pin is in two channels, and isn't either's own.
    const shared = (item.points ?? []).flatMap((q) => q.pins.filter((t) => !ownPins(item, q).includes(t)));
    expect(shared.length).toBeGreaterThan(0);
    let count = on().length;
    expect(count).toBeGreaterThan(1);
    let size = shownOf(view).size;
    for (const pt of [...on()]) {
      setPlantViewTerminals(p, page.id, view.id, tickChannel(item, shownOf(view), pt, false));
      expect(channelShown(item, pt, shownOf(view))).toBe(false);
      expect(on().length).toBe(--count);
      expect(shownOf(view).size).toBeLessThan(size);
      size = shownOf(view).size;
    }
    expect(shownOf(view).size).toBe(0);
    // Ticked back: a channel with its common.
    const pt = (item.points ?? []).find((q) => q.pins.some((t) => shared.includes(t)))!;
    setPlantViewTerminals(p, page.id, view.id, tickChannel(item, shownOf(view), pt, true));
    expect([...shownOf(view)].sort()).toEqual([...pt.pins].sort());
  }, CP02_TIMEOUT);
});

describe("v0.8 E61: a further view of a module starts with nothing ticked (plant has one view, v0.8.x4 E88)", () => {
  function fan() {
    const p = newProject("t");
    const pg = p.pages[0]!.id;
    const sf = addPlant(p, "SF-01", "Supply fan", ["U", "V", "W", "PE", "1", "2"]);
    return { p, pg, sf };
  }
  test("plant (v0.8.x4 E88): its one view shows every terminal; a second, placed or duplicated, isn't", () => {
    const { p, pg, sf } = fan();
    const first = placePlantView(p, pg, sf.id, [20, 70], ["1"]);
    expect(String(first.params.show)).toBe(sf.terminals.join(","));
    const pg2 = addPage(p, "Controls").id;
    expect(() => placePlantView(p, pg2, sf.id, [20, 70])).toThrow(/Plant is drawn once/);
    expect(duplicateElements(p, pg, [first.id], [20, 0])).toEqual([]);
    expect(viewsOf(p, sf.id)).toHaveLength(1);
    expect(checkProject(p).some((f) => /shown on more than one sheet/.test(f.message))).toBe(false);
  });
  test("CP-02: a module view duplicated starts empty", () => {
    const p = buildCp02(null).project;
    const page = p.pages.find((x) => x.number === 17)!;
    const view = page.elements.find((e) => e.symbol === "plant-view" && p.plant.find((q) => q.id === e.params.plant)?.module)!;
    const [copy] = duplicateElements(p, page.id, [view.id], [0, 30]);
    expect(page.elements.find((e) => e.id === copy)!.params.show).toBe("");
    expect(checkProject(p).some((f) => /shown on more than one sheet|untick it there/.test(f.message))).toBe(false);
  }, CP02_TIMEOUT);
});
