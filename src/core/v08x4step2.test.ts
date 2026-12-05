/**
 * v0.8.x4 step 2, second PR: a module view shows a number of channels, in
 * sequence after those already drawn (E94); a shared common on runs (E85).
 */
import { describe, expect, test } from "bun:test";
import { checkProject } from "./checks";
import { addController, addModule, generateModule } from "./controllers";
import { newProject, type Element } from "./model";
import { channelItems, channelsFree, elsewhereByView, moduleTitle, undrawnChannels, channelRuns, type ModulePattern } from "./modules";
import { addElement, addPage, connect, deleteElements, deletePage, duplicateElements, placePlantView, setPlantViewTerminals, setViewChannels } from "./ops";
import { parseProject } from "./validate";
import { terminalLabel } from "./terminals";
import { FORMAT_VERSION } from "./model";

const shownOf = (el: Element) => String(el.params.show ?? "").split(",").filter(Boolean);
const heading = (el: Element, pin: string) => (JSON.parse(String(el.params.ppins)) as string[][]).find((r) => r[0] === pin)?.[3];

function sixteen() {
  const p = newProject("t");
  const pg = p.pages[0]!.id;
  const m = addModule(p, addController(p, "C").id, { type: "uio", channels: 16, pattern: { ids: "IO", group: "IO#" } });
  return { p, pg, m };
}

/** A UIO-8 whose channels share a common in pairs: C (3) is IO1's and IO2's, C (5) IO3's and IO4's. */
function uio() {
  const p = newProject("t");
  const pg = p.pages[0]!.id;
  const pattern: Partial<ModulePattern> = { ids: "IO C", group: "IO#", roles: { IO: "input", C: "common" } };
  const m = addModule(p, addController(p, "C").id, { type: "uio", channels: 8, pattern });
  return { p, pg, m };
}
const lines = (p: ReturnType<typeof newProject>, view: Element, item: ReturnType<typeof sixteen>["m"]) =>
  elsewhereByView(p, view, channelItems(item, view, (t) => terminalLabel(item, t))).lines.map((l) => `${l.at.address}: ${l.text}`);

describe("v0.8 E94: a module view's run of channels", () => {
  test("placed from the interface: blank; Channels 6, IO1–IO6; the next view 6, IO7–IO12; one more 4, IO13–IO16", () => {
    const { p, pg, m } = sixteen();
    const a = placePlantView(p, pg, m.id, [10, 20], 0);
    expect(shownOf(a)).toEqual([]);
    expect(undrawnChannels(p, m)).toHaveLength(16);
    setViewChannels(p, pg, a.id, 6);
    expect(shownOf(a)).toEqual(["1", "2", "3", "4", "5", "6"]);
    expect(channelRuns(m, undrawnChannels(p, m))).toBe("IO7–IO16");
    const b = placePlantView(p, pg, m.id, [60, 20], 0);
    setViewChannels(p, pg, b.id, 6);
    expect(shownOf(b)).toEqual(["7", "8", "9", "10", "11", "12"]);
    const c = placePlantView(p, pg, m.id, [110, 20], 0);
    expect(channelsFree(p, m, c)).toEqual({ first: 12, max: 4 });
    setViewChannels(p, pg, c.id, 9);
    expect(shownOf(c)).toEqual(["13", "14", "15", "16"]);
    expect(undrawnChannels(p, m)).toEqual([]);
  });

  test("the list offers no more than are free; a view keeps its first channel when its number changes, so the next never moves", () => {
    const { p, pg, m } = sixteen();
    const a = placePlantView(p, pg, m.id, [10, 20], 6);
    const b = placePlantView(p, pg, m.id, [60, 20], 6);
    expect(channelsFree(p, m, a)).toEqual({ first: 0, max: 6 });
    setViewChannels(p, pg, a.id, 4);
    expect(shownOf(a)).toEqual(["1", "2", "3", "4"]);
    expect(shownOf(b)).toEqual(["7", "8", "9", "10", "11", "12"]);
    expect(channelRuns(m, undrawnChannels(p, m))).toBe("IO5, IO6, IO13–IO16");
    // Set to nought, blank: picked again, it takes the first channel free.
    setViewChannels(p, pg, a.id, 0);
    expect(shownOf(a)).toEqual([]);
    setViewChannels(p, pg, a.id, 2);
    expect(shownOf(a)).toEqual(["1", "2"]);
  });

  test("the title's run and the other views' lines read as runs", () => {
    const { p, pg, m } = sixteen();
    const a = placePlantView(p, pg, m.id, [10, 20], 6);
    const b = placePlantView(p, pg, m.id, [60, 20], 6);
    expect(moduleTitle(p, b)).toContain("IO7–12");
    expect(lines(p, b, m)).toEqual(["1-6: IO1–IO6"]);
    expect(lines(p, a, m)).toEqual(["1-31: IO7–IO12"]);
  });

  test("a copy, or a view placed by a script after the first, starts blank; Check's line says to set its Channels", () => {
    const { p, pg, m } = sixteen();
    const a = placePlantView(p, pg, m.id, [10, 20]);
    expect(shownOf(a)).toHaveLength(16);
    const [copy] = duplicateElements(p, pg, [a.id], [0, 30]);
    const el = p.pages[0]!.elements.find((e) => e.id === copy)!;
    expect(shownOf(el)).toEqual([]);
    expect(checkProject(p).filter((f) => /shows no channels/.test(f.message)).map((f) => f.message)).toEqual([`Sheet 1: ${m.tag || "A?"}'s view shows no channels: set its Channels, or delete it`]);
    expect(() => setViewChannels(p, pg, copy!, 2)).toThrow(/No channels are free/);
  });

  test("a script's terminals named make a run from the first named to the last; one inside another's run is refused", () => {
    const { p, pg, m } = sixteen();
    const a = placePlantView(p, pg, m.id, [10, 20], 0);
    setPlantViewTerminals(p, pg, a.id, ["3", "5"]);
    expect(shownOf(a)).toEqual(["3", "4", "5"]);
    const b = placePlantView(p, pg, m.id, [60, 20], 0);
    expect(() => setPlantViewTerminals(p, pg, b.id, ["4"])).toThrow(/No channels are free/);
  });

  test("the module's channels changed: a run that was every channel follows; a run past the new end is shortened", () => {
    const { p, pg, m } = sixteen();
    const a = placePlantView(p, pg, m.id, [10, 20], 8);
    const b = placePlantView(p, pg, m.id, [60, 20], 8);
    generateModule(p, m.id, { channels: 12, ids: "IO", first: 1, group: "IO#", form: "dry-in" });
    expect(shownOf(a)).toHaveLength(8);
    expect(shownOf(b)).toEqual(["9", "10", "11", "12"]);
    const one = sixteen();
    const all = placePlantView(one.p, one.pg, one.m.id, [10, 20]);
    generateModule(one.p, one.m.id, { channels: 20, ids: "IO", first: 1, group: "IO#", form: "dry-in" });
    expect(shownOf(all)).toHaveLength(20);
  });

  test("saved and read back: the run kept; the file format at least 36", () => {
    const { p, pg, m } = sixteen();
    const a = placePlantView(p, pg, m.id, [10, 20], 6);
    const back = parseProject(JSON.parse(JSON.stringify(p)));
    const el = back.pages[0]!.elements.find((e) => e.id === a.id)!;
    expect([el.params.first, el.params.count]).toEqual([0, 6]);
    expect(shownOf(el)).toHaveLength(6);
    expect(FORMAT_VERSION).toBeGreaterThanOrEqual(36);
  });
});

describe("v0.8 E85 on runs (E94): a common shared by channels either side of a split is drawn once", () => {
  test("IO1–IO3 and IO4–IO8: C (5), IO3's and IO4's, on the left with IO3, under its heading; named on the right's line", () => {
    const { p, pg, m } = uio();
    const left = placePlantView(p, pg, m.id, [10, 26], 3);
    const right = placePlantView(p, pg, m.id, [60, 26], 5);
    expect(shownOf(left)).toEqual(["1", "2", "3", "4", "5"]);
    expect(shownOf(right)).toEqual(["6", "7", "8", "9", "10", "11", "12"]);
    expect(heading(left, "5")).toBe("IO3");
    expect(lines(p, right, m)).toEqual(["1-6: IO1–IO3, C (5)"]);
    expect(checkProject(p).some((f) => /more than one sheet/.test(f.message))).toBe(false);
  });

  test("its home stops showing a channel on it: it moves to the view that does, and its wires at the old home go", () => {
    const { p, pg, m } = uio();
    const left = placePlantView(p, pg, m.id, [10, 26], 3);
    const right = placePlantView(p, pg, m.id, [60, 26], 5);
    const lamp = addElement(p, pg, "lamp", [20, 60]);
    connect(p, pg, [left.id, "5"], [lamp.id, "+V"]);
    setViewChannels(p, pg, left.id, 2);
    expect(shownOf(left)).toEqual(["1", "2", "3"]);
    expect(shownOf(right)).toContain("5");
    expect(heading(right, "5")).toBe("IO4");
    expect(p.pages[0]!.segments.some((s) => s.from[0] === left.id || s.to[0] === left.id)).toBe(false);
  });

  test("its home deleted, or its sheet: it moves to a view showing a channel on it", () => {
    const a = uio();
    const left = placePlantView(a.p, a.pg, a.m.id, [10, 26], 3);
    const right = placePlantView(a.p, a.pg, a.m.id, [60, 26], 5);
    deleteElements(a.p, a.pg, [left.id]);
    expect(shownOf(right)).toContain("5");
    const b = uio();
    placePlantView(b.p, b.pg, b.m.id, [10, 26], 3);
    const sheet = addPage(b.p, "Two");
    const far = placePlantView(b.p, sheet.id, b.m.id, [10, 26], 5);
    addPage(b.p, "Three");
    deletePage(b.p, b.p.pages[0]!.id);
    expect(shownOf(far)).toContain("5");
  });
});
