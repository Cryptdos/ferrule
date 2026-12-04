/** v0.8.x3 step 7, second PR: a shared common drawn once, on its home view (E85); Check's line for a view showing no terminals (E86). */
import { describe, expect, test } from "bun:test";
import { buildKs01 } from "../bench/ks01";
import { checkProject } from "./checks";
import { addController, addModule } from "./controllers";
import { newProject, type Element, type Project } from "./model";
import { channelItems, elsewhereByView, tickChannel, type ModulePattern } from "./modules";
import { addElement, addPlant, connect, deleteElements, deletePage, addPage, placePlantView, setPlantViewTerminals } from "./ops";
import { terminalLabel } from "./terminals";

const shownOf = (el: Element) => String(el.params.show ?? "").split(",").filter(Boolean);
const heading = (el: Element, pin: string) => (JSON.parse(String(el.params.ppins)) as string[][]).find((r) => r[0] === pin)![3];

/** A UIO over two views of one sheet, IO1–IO4 on the left and IO5–IO8 on the right; C (5) is IO3's and IO4's. */
function uioOnTwo() {
  const p = newProject("t");
  const pg = p.pages[0]!.id;
  const ctrl = addController(p, "C");
  const pattern: Partial<ModulePattern> = { ids: "IO C", group: "IO#", roles: { IO: "input", C: "common" } };
  const uio = addModule(p, ctrl.id, { type: "uio", channels: 8, pattern });
  const pins = (a: number, b: number) => [...new Set((uio.points ?? []).slice(a, b).flatMap((q) => q.pins))];
  const left = placePlantView(p, pg, uio.id, [10, 26], pins(0, 4));
  const right = placePlantView(p, pg, uio.id, [60, 26], pins(4, 8).filter((t) => !pins(0, 4).includes(t)));
  const ch = (name: string) => uio.points!.find((q) => q.name === name)!;
  const tick = (view: Element, name: string, on: boolean) => setPlantViewTerminals(p, pg, view.id, tickChannel(uio, new Set(shownOf(view)), ch(name), on));
  return { p, pg, uio, left, right, tick };
}
const lines = (p: Project, view: Element, item = p.plant[0]!) => elsewhereByView(p, view, channelItems(item, view, (t) => terminalLabel(item, t))).lines.map((l) => `${l.at.address}: ${l.text}`);
const onTwoSheets = (p: Project) => checkProject(p).filter((f) => /more than one sheet/.test(f.message));

describe("E85: a common shared by channels on different views is drawn once", () => {
  test("IO3 ticked on the other view: its own terminal goes there, C (5) stays with IO4", () => {
    const { p, left, right, tick } = uioOnTwo();
    tick(left, "IO3", false);
    expect(shownOf(left)).toEqual(["1", "2", "3", "5", "6"]);
    tick(right, "IO3", true); // no refusal
    expect(shownOf(right)).toEqual(["4", "7", "8", "9", "10", "11", "12"]);
    expect(shownOf(left)).toContain("5");
    expect(onTwoSheets(p)).toEqual([]);
  });

  test("the common goes under the heading of the channel shown", () => {
    const { left, right, tick } = uioOnTwo();
    expect(heading(left, "5")).toBe("IO3");
    tick(left, "IO3", false);
    tick(right, "IO3", true);
    expect(heading(left, "5")).toBe("IO4");
    expect(heading(right, "4")).toBe("IO3");
  });

  test("the elsewhere line names the common with the channels, on the view whose channel relies on it", () => {
    const { p, left, right, tick } = uioOnTwo();
    tick(left, "IO3", false);
    tick(right, "IO3", true);
    expect(lines(p, right)).toEqual(["1-6: IO1, IO2, IO4, C (5)"]);
    expect(lines(p, left)).toEqual(["1-31: IO3, IO5–IO8"]);
  });

  test("its home stops showing a channel on it: it moves to the next view that does, and its wires there go", () => {
    const { p, pg, left, right, tick } = uioOnTwo();
    tick(left, "IO3", false);
    tick(right, "IO3", true);
    const lamp = addElement(p, pg, "lamp", [20, 60]);
    connect(p, pg, [left.id, "5"], [lamp.id, "+V"]);
    expect(p.pages[0]!.segments.some((s) => s.from[0] === left.id || s.to[0] === left.id)).toBe(true);
    tick(left, "IO4", false);
    expect(shownOf(left)).toEqual(["1", "2", "3"]);
    expect(shownOf(right)).toContain("5");
    expect(heading(right, "5")).toBe("IO3");
    expect(p.pages[0]!.segments.some((s) => s.from[0] === left.id || s.to[0] === left.id)).toBe(false);
    // Ticked again on the left, IO4 takes its own terminal: C (5) stays where it now is.
    tick(left, "IO4", true);
    expect(shownOf(left)).toEqual(["1", "2", "3", "6"]);
    expect(shownOf(right)).toContain("5");
    expect(onTwoSheets(p)).toEqual([]);
  });

  test("its home deleted, or its sheet: it moves to a view showing a channel on it", () => {
    const a = uioOnTwo();
    a.tick(a.left, "IO3", false);
    a.tick(a.right, "IO3", true);
    deleteElements(a.p, a.pg, [a.left.id]);
    expect(shownOf(a.right)).toContain("5");

    const b = uioOnTwo();
    const sheet = addPage(b.p, "Two");
    const far = placePlantView(b.p, sheet.id, b.uio.id, [10, 26]);
    b.tick(b.left, "IO3", false);
    setPlantViewTerminals(b.p, sheet.id, far.id, tickChannel(b.uio, new Set(shownOf(far)), b.uio.points!.find((q) => q.name === "IO3")!, true));
    expect(shownOf(far)).toEqual(["4"]);
    // The left view's sheet goes: C (5) moves on to the view on sheet two.
    addPage(b.p, "Three");
    deletePage(b.p, b.p.pages[0]!.id);
    expect(shownOf(far)).toEqual(["4", "5"]);
  });

  test("a terminal of one channel only is still refused on a second view (E24, CK-9 unchanged)", () => {
    const { p, pg, uio, right } = uioOnTwo();
    expect(() => setPlantViewTerminals(p, pg, right.id, [...shownOf(right), "4"])).toThrow(/^Terminal IO \(4\) is shown on 1-6: untick it there first$|untick it there first/);
    expect(uio.terminals).toContain("4");
  });

  test("plant by the same code: a view deleted hands its common on to a view showing a point on it", () => {
    const p = newProject("t");
    const pg = p.pages[0]!.id;
    const fan = addPlant(p, "", "Fan", ["1", "2", "3"], {
      prefix: "U",
      points: [
        { name: "Run", form: "contact", pins: ["1", "2"], roles: { "1": "common", "2": "no" } },
        { name: "Fault", form: "contact", pins: ["1", "3"], roles: { "1": "common", "3": "nc" } },
      ],
    });
    const one = placePlantView(p, pg, fan.id, [10, 30], ["1", "2"]);
    const two = placePlantView(p, pg, fan.id, [60, 30], ["3"]);
    expect(shownOf(two)).toEqual(["3"]);
    deleteElements(p, pg, [one.id]);
    expect(shownOf(two)).toEqual(["1", "3"]);
    expect(heading(two, "1")).toBe("Fault");
  });

  test("KS-01 sheet 5: IO3 on the right view, its C (5) on the left under IO4's heading, CK-9 quiet", () => {
    const k = buildKs01(null);
    expect(shownOf(k.parts.uioB)).toContain("4");
    expect(shownOf(k.parts.uioB)).not.toContain("5");
    expect(shownOf(k.parts.uioA)).toContain("5");
    expect(heading(k.parts.uioA, "5")).toBe("IO4");
    expect(lines(k.project, k.parts.uioB, k.plant.uio)).toEqual(["5-6: IO1, IO2, IO4, C (5)"]);
    expect(onTwoSheets(k.project)).toEqual([]);
  });
});

describe("E86: Check says when a view shows no terminals", () => {
  test("KS-01: an info line for sheet 5's empty DI view, with Show", () => {
    const k = buildKs01(null);
    const f = checkProject(k.project).filter((x) => /shows no terminals/.test(x.message));
    expect(f).toEqual([
      { level: "info", message: "Sheet 5: A5-6A's view shows no terminals: tick its channels, or delete it", pageId: k.sheets.views.id, ids: [k.parts.diEmpty.id] },
    ]);
  });

  test("plant views alike, by their terminals; a view showing anything has no line", () => {
    const p = newProject("t");
    const pg = p.pages[0]!.id;
    const fan = addPlant(p, "", "Fan", ["1", "2"], { prefix: "U" });
    placePlantView(p, pg, fan.id, [10, 30]);
    const empty = placePlantView(p, pg, fan.id, [60, 30]);
    const f = checkProject(p).filter((x) => /shows no terminals/.test(x.message));
    expect(f.map((x) => [x.level, x.message, x.ids])).toEqual([["info", "Sheet 1: U?'s view shows no terminals: tick its terminals, or delete it", [empty.id]]]);
    setPlantViewTerminals(p, pg, empty.id, []);
    expect(checkProject(p).filter((x) => /shows no terminals/.test(x.message))).toHaveLength(1);
    // The first view shows both: give one to the empty view and neither has a line.
    setPlantViewTerminals(p, pg, p.pages[0]!.elements.find((e) => e.symbol === "plant-view" && e.id !== empty.id)!.id, ["1"]);
    setPlantViewTerminals(p, pg, empty.id, ["2"]);
    expect(checkProject(p).filter((x) => /shows no terminals/.test(x.message))).toEqual([]);
  });
});
