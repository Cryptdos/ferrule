/** v0.9 E232: a terminal no longer on its module or plant is crossed out where it's drawn, and its wires stay. */
import { describe, expect, test } from "bun:test";
import { buildCp02 } from "../bench/cp02";
import { checkProject, findingKey } from "./checks";
import { generateModule } from "./controllers";
import { FORMAT_VERSION, newProject, type Element, type PlantItem, type Project } from "./model";
import { defaultPattern, goneOn, goneText, undrawnChannels, viewsOf, wiresOnGone } from "./modules";
import { addElement, addPage, addPlant, addProjectDevice, connect, deletePin, duplicateElements, moveWireEnd, placePlantView, setDevices, setQuickEntry, setViewChannels, takeDeviceTerminals, takeGoneOff, updatePin, updatePlant } from "./ops";
import { localGeometry, spareChannels, terminalPoint } from "./symbols";
import { parseProject } from "./validate";

const CP02_TIMEOUT = 60_000;
const wiresOn = (p: Project, el: Element) => p.pages.flatMap((pg) => pg.segments).filter((s) => s.from[0] === el.id || s.to[0] === el.id);
/** A view's wires, each by its terminal and what's at its other end. */
const ends = (p: Project, el: Element) => wiresOn(p, el).map((s) => (s.from[0] === el.id ? `${s.from[1]} ${s.to[0]}` : `${s.to[1]} ${s.from[0]}`)).sort();
/** The red crosses a view draws, each by its middle. */
const crosses = (el: Element) => localGeometry(el, "").prims.filter((x) => x.t === "line" && x.red).length / 2;
const said = (p: Project, re: RegExp) => checkProject(p).filter((f) => re.test(f.message)).map((f) => `${f.level}: ${f.message}`);

describe("v0.9 E232: a module made smaller, and made as it was", () => {
  // A16-7's own form, analogue in: Generate gives its channels the form picked (v0.9 E294), where it kept theirs before.
  const pattern = (channels: number) => ({ ...defaultPattern("uio", channels), form: "analogue-in" as const, ids: "IO C", group: "IO#", roles: { IO: "input", C: "common" } as const });

  test("CP-02's A16-7 from a 16 to an 8: sheet 17 has 12 crossed terminals and its 9 wires, where they were; made a 16 again, as it was", () => {
    const p = buildCp02(null).project;
    const it = p.plant.find((q) => q.tag === "A16-7")!;
    const [first, second] = viewsOf(p, it.id);
    const before = JSON.parse(JSON.stringify(p.pages));
    const channels = () => p.plant.filter((x) => !x.module).flatMap((x) => (x.points ?? []).map((q) => [x.tag, q.name, q.channel, q.channelWas]));
    const points = JSON.stringify(channels());
    const was = new Set(checkProject(p).map(findingKey));
    const at = new Map([first!, second!].flatMap((v) => String(v.el.params.show).split(",").map((t) => [t, terminalPoint(v.el, t)] as const)));
    generateModule(p, it.id, pattern(8));
    expect([second!.page.number, goneOn(second!.el).length, wiresOn(p, second!.el).length, goneOn(first!.el)]).toEqual([17, 12, 9, []]);
    expect(crosses(second!.el)).toBe(12);
    for (const t of String(second!.el.params.show).split(",")) expect(terminalPoint(second!.el, t)).toEqual(at.get(t.slice(1))!);
    // One line in Check for the view, and none of its terminals a channel.
    const now = checkProject(p).filter((f) => !was.has(findingKey(f)));
    expect(now.filter((f) => /A16-7/.test(f.message)).map((f) => `${f.level}: ${f.message}`)).toEqual(["warning: Sheet 17: 12 terminals of A16-7 aren't on it any more, 9 wires still on them"]);
    expect(undrawnChannels(p, it)).toEqual([]);
    expect(goneText(p, second!.el, "!13")).toBe("13 isn't on A16-7 any more");
    generateModule(p, it.id, pattern(16));
    expect(JSON.parse(JSON.stringify(p.pages))).toEqual(before);
    expect(JSON.stringify(channels())).toBe(points);
    expect(checkProject(p).filter((f) => !was.has(findingKey(f))).map((f) => f.message)).toEqual([]);
  }, CP02_TIMEOUT);

  test("kept in a file, and read back the same", () => {
    const p = buildCp02(null).project;
    const it = p.plant.find((q) => q.tag === "A16-7")!;
    generateModule(p, it.id, pattern(8));
    const back = parseProject(JSON.parse(JSON.stringify(p)));
    const v = viewsOf(back, it.id)[1]!;
    expect([FORMAT_VERSION >= 115, goneOn(v.el).length, wiresOnGone(v.page, v.el).length]).toEqual([true, 12, 9]);
    generateModule(back, it.id, pattern(16));
    expect(goneOn(v.el)).toEqual([]);
    expect(back.plant.flatMap((x) => x.points ?? []).filter((q) => q.channel).length).toBe(buildCp02(null).project.plant.flatMap((x) => x.points ?? []).filter((q) => q.channel).length);
  }, CP02_TIMEOUT);

  test("a view with some of its channels left keeps them and crosses the rest; its *Channels* dialled back still takes its own wires", () => {
    const p = buildCp02(null).project;
    const it = p.plant.find((q) => q.tag === "A16-7")!;
    const v = viewsOf(p, it.id)[1]!;
    generateModule(p, it.id, pattern(10));
    expect([v.el.params.first, v.el.params.count, goneOn(v.el).length]).toEqual([8, 2, 9]);
    const on = wiresOnGone(v.page, v.el).length;
    expect(on).toBeGreaterThan(0);
    expect(spareChannels(v.el, new Set())).not.toContain("IO16");
    setViewChannels(p, v.page.id, v.el.id, 1);
    expect([v.el.params.count, goneOn(v.el).length, wiresOnGone(v.page, v.el).length]).toEqual([1, 9, on]);
    generateModule(p, it.id, pattern(16));
    expect([v.el.params.first, v.el.params.count, goneOn(v.el)]).toEqual([8, 8, []]);
  }, CP02_TIMEOUT);
});

/** A plant of eight terminals, each wired to a terminal block's. */
function ahu(n = 8) {
  const p = newProject("t");
  const pg = addPage(p, "One");
  const it = addPlant(p, "AHU-01", "Air handling unit", Array.from({ length: n }, (_, i) => String(i + 1)));
  const v = placePlantView(p, pg.id, it.id, [40, 60]);
  const t = Array.from({ length: n }, (_, i) => addElement(p, pg.id, "terminal", [40 + 3 * i, 30]));
  t.forEach((x, i) => connect(p, pg.id, [v.id, String(i + 1)], [x.id, "2"]));
  return { p, pg, it, v, t };
}
const generic = (p: Project, ...n: number[]) => addProjectDevice(p, { name: "AHU generic", maker: "", part: "", kind: "plant", w: 50, h: 50, d: 50, terminals: n.map((x) => ({ n: String(x) })) } as Parameters<typeof addProjectDevice>[1]);

describe("v0.9 E232: plant, by every way it loses a terminal", () => {
  const ways: [string, (p: Project, it: PlantItem) => void][] = [
    ["its list set", (p, it) => updatePlant(p, it.id, { terminals: ["1", "2"] })],
    ["its terminals' table", (p, it) => [3, 4, 5, 6, 7, 8].forEach((n) => deletePin(p, it.id, String(n)))],
    ["the one-line entry", (p, it) => setQuickEntry(p, it.id, "1 2")],
    ["a device given", (p, it) => setDevices(p, [`plant:${it.id}`], generic(p, 1, 2).id)],
    ["*Take the device's*", (p, it) => {
      it.device = generic(p, 1, 2).id;
      takeDeviceTerminals(p, it.id);
    }],
  ];
  for (const [how, cut] of ways)
    test(`cut from 8 terminals to 2 by ${how}: six crossed, their six wires on them`, () => {
      const { p, pg, it, v, t } = ahu();
      const was = ends(p, v);
      cut(p, it);
      expect(it.terminals).toEqual(["1", "2"]);
      expect(goneOn(v)).toEqual(["!3", "!4", "!5", "!6", "!7", "!8"]);
      expect(ends(p, v).map((x) => x.replace("!", "")).sort()).toEqual(was);
      expect([crosses(v), wiresOnGone(pg, v).length]).toEqual([6, 6]);
      expect(said(p, /any more/)).toEqual(["warning: Sheet 2: 6 terminals of AHU-01 aren't on it any more, 6 wires still on them"]);
      updatePlant(p, it.id, { terminals: ["1", "2", "3", "4", "5", "6", "7", "8"] });
      expect([goneOn(v), ends(p, v)]).toEqual([[], was]);
      expect(t.length).toBe(8);
    });

  test("a terminal given the number of one that's gone isn't it: their wires stay apart", () => {
    const { p, it, v, t } = ahu(4);
    // The device's two are 3 and 4, which the plant's first two become; its own 3 and 4 have gone.
    it.device = generic(p, 3, 4).id;
    takeDeviceTerminals(p, it.id);
    expect(it.terminals).toEqual(["3", "4"]);
    expect(ends(p, v)).toEqual([`!3 ${t[2]!.id}`, `!4 ${t[3]!.id}`, `3 ${t[0]!.id}`, `4 ${t[1]!.id}`].sort());
    updatePin(p, it.id, "3", { pin: "7" } as Parameters<typeof updatePin>[3]);
    expect(goneOn(v).length).toBe(2);
  });

  test("no new wire starts or ends on one, its own is dragged off it, and *Take them off* takes the rest", () => {
    const { p, pg, it, v, t } = ahu(4);
    updatePlant(p, it.id, { terminals: ["1", "2"] });
    const spare = addElement(p, pg.id, "terminal", [80, 30]);
    const before = JSON.stringify(p);
    expect(() => connect(p, pg.id, [v.id, "!3"], [spare.id, "1"])).toThrow("3 isn't on AHU-01 any more");
    const on = wiresOnGone(pg, v);
    const other = wiresOn(p, v).find((s) => !on.includes(s))!;
    expect(() => moveWireEnd(p, pg.id, other.id, other.from[0] === v.id ? "to" : "from", { terminal: [v.id, "!3"] })).toThrow(/isn't on AHU-01 any more/);
    expect(JSON.stringify(p)).toBe(before);
    const one = on[0]!;
    moveWireEnd(p, pg.id, one.id, one.from[0] === v.id ? "from" : "to", { terminal: [spare.id, "1"] });
    expect([goneOn(v).length, wiresOnGone(pg, v).length]).toEqual([2, 1]);
    takeGoneOff(p, pg.id, v.id);
    expect([goneOn(v), v.params.show, pg.segments.length, said(p, /any more/)]).toEqual([[], "1,2", 3, []]);
    expect(() => takeGoneOff(p, pg.id, v.id)).toThrow();
    expect(t.length).toBe(4);
  });

  test("with none wired it's said without them; one of each reads as one", () => {
    const { p, pg, it, v } = ahu(3);
    updatePlant(p, it.id, { terminals: ["1", "2"] });
    expect(said(p, /any more/)).toEqual(["warning: Sheet 2: 1 terminal of AHU-01 isn't on it any more, 1 wire still on it"]);
    pg.segments = pg.segments.filter((s) => !wiresOnGone(pg, v).includes(s));
    expect(said(p, /any more/)).toEqual(["warning: Sheet 2: 1 terminal of AHU-01 isn't on it any more"]);
  });
});

describe("v0.9 E232: plant whose terminals aren't its device's", () => {
  const lines = (its: number[], devs: number[]) => {
    const { p, it } = ahu(1);
    updatePlant(p, it.id, { terminals: its.map(String) });
    it.device = generic(p, ...devs).id;
    return said(p, /its device/);
  };
  test("one line a plant, as information, by their numbers alone", () => {
    expect(lines([1, 2, 3, 4, 5, 6], [1, 2, 3, 4])).toEqual(["info: AHU-01: 5 and 6 aren't on its device, AHU generic"]);
    expect(lines([1, 2], [1, 2, 3, 4])).toEqual(["info: AHU-01: its device, AHU generic, has 3 and 4 as well"]);
    expect(lines([1, 2, 9], [1, 2, 3, 4, 5, 6])).toEqual(["info: AHU-01: 9 isn't on its device, AHU generic, which has 3–6 as well"]);
    expect(lines([2, 1], [1, 2])).toEqual([]);
  });
  test("an id reading otherwise isn't said here", () => {
    const { p, it } = ahu(2);
    it.device = addProjectDevice(p, { name: "AHU generic", maker: "", part: "", kind: "plant", w: 50, h: 50, d: 50, terminals: [{ n: "1", id: "L" }, { n: "2", id: "N" }] } as Parameters<typeof addProjectDevice>[1]).id;
    expect(said(p, /its device/)).toEqual([]);
  });
});

describe("v0.9 E232: a module's view left with nothing", () => {
  test("*Take them off* takes the view too, as none is blank (E227); a copy of one crossed isn't crossed", () => {
    const p = buildCp02(null).project;
    const it = p.plant.find((q) => q.tag === "A16-7")!;
    const v = viewsOf(p, it.id)[1]!;
    generateModule(p, it.id, { ...defaultPattern("uio", 8), ids: "IO C", group: "IO#" });
    expect(duplicateElements(p, v.page.id, [v.el.id], [0, 30])).toEqual([]);
    const wires = v.page.segments.length;
    takeGoneOff(p, v.page.id, v.el.id);
    expect([viewsOf(p, it.id).length, wires - v.page.segments.length]).toEqual([1, 9]);
  }, CP02_TIMEOUT);
});
