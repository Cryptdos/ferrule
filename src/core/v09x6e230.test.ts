/** v0.9 E230: one way of copying, for Ctrl+C and Ctrl+V, Ctrl+D, a sheet duplicated and a template. */
import { describe, expect, test } from "bun:test";
import { buildCp02 } from "../bench/cp02";
import { checkProject } from "./checks";
import { clipOf, leftOutText, pasteClip } from "./copy";
import { newProject, type Element, type Page, type PlantItem } from "./model";
import { viewsOf } from "./modules";
import { addElement, addLayoutSheet, addJumper, setTagLocks, addPage, addPlant, addProjectDevice, connect, deleteElements, duplicateElements, duplicatePage, linkContact, linkFromSource, pasteGaItems, placePlantView, setConductorCable, setConductorSize, tieLamp, wire } from "./ops";
import { renumber } from "./renumber";
import { saveSheetTemplate, stampTemplate } from "./templates";
import { buttonOf, lampIn, masterOf } from "./xref";
import { keysFor } from "../web/keys";
import { parseProject } from "./validate";

/** A start and stop circuit: a button with its lamp, a coil and its own contact, two terminals jumpered, a wire teed. */
function circuit() {
  const p = newProject("t");
  const pg = p.pages[0]!;
  const add = (symbol: string, x: number, y: number, params: Record<string, string | number | boolean> = {}) => addElement(p, pg.id, symbol, [x, y], { params });
  const [pb, k, hold, lamp, x1, x2, out] = [add("pushbutton", 20, 30), add("coil", 20, 60), add("contact", 30, 30), add("lamp", 50, 60), add("terminal", 70, 30), add("terminal", 73, 30), add("terminal", 100, 30)];
  linkContact(p, hold.id, k.id);
  tieLamp(p, lamp.id, pb.id);
  const a = connect(p, pg.id, [pb.id, "14"], [k.id, "A1"]);
  wire(p, pg.id, { terminal: [hold.id, "14"] }, { wire: a.id, at: [20, 44] });
  const b = connect(p, pg.id, [x1.id, "2"], [lamp.id, "+V"]);
  const away = connect(p, pg.id, [x2.id, "2"], [out.id, "2"]);
  setConductorSize(p, b.conductor, "2.5");
  setConductorCable(p, b.conductor, "Cat6");
  renumber(p);
  addJumper(p, [x1.id, x2.id]);
  const parts = [pb, k, hold, lamp, x1, x2];
  return { p, pg, pb, k, hold, lamp, x1, x2, out, b, away, parts };
}
type Rig = ReturnType<typeof circuit>;
/** Each way of copying the circuit's parts: the page they're on now, and the new ones. */
const ways: [string, (r: Rig) => { page: Page; made: Element[] }][] = [
  ["Ctrl+D", (r) => {
    const ids = duplicateElements(r.p, r.pg.id, r.parts.map((e) => e.id), [4, 0]);
    return { page: r.pg, made: r.pg.elements.filter((e) => ids.includes(e.id)) };
  }],
  ["Ctrl+C and Ctrl+V on another sheet", (r) => {
    const two = addPage(r.p, "Two");
    const clip = clipOf(r.p, r.pg, r.parts.map((e) => e.id));
    const { ids } = pasteClip(r.p, two.id, clip, [0, 0]);
    return { page: two, made: two.elements.filter((e) => ids.includes(e.id)) };
  }],
  ["a sheet duplicated", (r) => {
    const page = duplicatePage(r.p, r.pg.id);
    return { page, made: page.elements.filter((e) => e.symbol !== "junction") };
  }],
  ["a template", (r) => {
    const t = saveSheetTemplate(r.p, r.pg.id, "Start");
    const { page } = stampTemplate(r.p, t.id);
    return { page, made: page.elements.filter((e) => e.symbol !== "junction") };
  }],
];

describe("v0.9 E230: the same parts copied, whichever way", () => {
  for (const [how, copy] of ways)
    test(`${how}: wired, worked by its own coil, its lamp in its own button, its wire's size and cable, and its jumper`, () => {
      const r = circuit();
      const before = { segments: r.pg.segments.length, jumpers: r.p.jumpers!.length };
      (r.k.tag = "KX", setTagLocks(r.p, [r.k.id], true));
      const { page, made } = copy(r);
      const of = (s: string) => made.filter((e) => e.symbol === s);
      const [pb, k, hold, lamp] = [of("pushbutton")[0]!, of("coil")[0]!, of("contact")[0]!, of("lamp")[0]!];
      expect(masterOf(r.p, hold)?.el.id).toBe(k.id);
      expect([buttonOf(r.p, lamp)?.el.id, lampIn(r.p, pb)?.el.id]).toEqual([pb.id, lamp.id]);
      expect(k.links).toEqual([hold.id]);
      expect(lampIn(r.p, r.pb)?.el.id).toBe(r.lamp.id);
      expect([r.k.links, r.pb.links]).toEqual([[r.hold.id], [r.lamp.id]]);
      // Its wires, the tee's three among them; the one to the terminal that wasn't picked only where the whole sheet is.
      const ids = new Set(made.map((e) => e.id));
      const mine = page.segments.filter((s) => ids.has(s.from[0]) || ids.has(s.to[0]));
      const whole = /sheet|template/.test(how) && !/another/.test(how);
      expect(mine.length).toBe(whole ? 5 : 4);
      expect(page.elements.filter((e) => e.symbol === "junction").length).toBe(page === r.pg ? 2 : 1);
      expect(r.pg.segments.length - before.segments).toBe(page === r.pg ? 4 : 0);
      const b = mine.find((s) => [s.from[0], s.to[0]].includes(lamp.id))!;
      const c = r.p.conductors.find((x) => x.id === b.conductor)!;
      expect([c.size, c.cable, c.number]).toEqual(["2.5", "Cat6", ""]);
      expect(r.p.jumpers!.length).toBe(before.jumpers + 1);
      expect(r.p.jumpers!.at(-1)!.terminals.every((t) => ids.has(t))).toBe(true);
      // A tag fixed by hand isn't the copy's: Renumber gives it one.
      expect(made.every((e) => !e.tag && !e.params.locked)).toBe(true);
      renumber(r.p);
      expect([r.k.tag, /^R\d+-\d+/.test(k.tag)]).toEqual(["KX", true]);
      expect(checkProject(r.p).filter((f) => /isn't driven|two lamps|same tag/.test(f.message))).toEqual([]);
    });

  test("a contact copied without its coil is blank, R?, and Check says it isn't driven; a contactor's main contacts are said too", () => {
    const { p, pg, hold, k } = circuit();
    const [id] = duplicateElements(p, pg.id, [hold.id], [4, 0]);
    const c = pg.elements.find((e) => e.id === id)!;
    expect([c.links, c.tag, k.links]).toEqual([[], "", [hold.id]]);
    expect(checkProject(p).filter((f) => /isn't driven by a coil/.test(f.message)).map((f) => [f.level, f.message])).toEqual([["warning", "Sheet 1: contact R? isn't driven by a coil"]]);
    const km = addElement(p, pg.id, "isolator", [110, 30], { params: { function: "contactor" } });
    renumber(p);
    expect(checkProject(p).filter((f) => /main contacts/.test(f.message)).map((f) => [f.level, f.message])).toEqual([["info", `Sheet 1: ${km.tag}'s main contacts aren't worked by a coil`]]);
    linkContact(p, km.id, k.id);
    expect(checkProject(p).some((f) => /main contacts/.test(f.message))).toBe(false);
  });

  test("a template keeps a contact on a coil that isn't in it, and lists it; a link end's partner goes in all of them", () => {
    const { p, pg, k } = circuit();
    const two = addPage(p, "Two");
    const c = addElement(p, two.id, "contact", [30, 30]);
    linkContact(p, c.id, k.id);
    const x = addElement(p, two.id, "terminal", [30, 50]);
    const gone = wire(p, two.id, { terminal: [x.id, "1"] }, { free: [40, 40] });
    const back = wire(p, pg.id, { free: [120, 20] }, { terminal: [addElement(p, pg.id, "terminal", [120, 40]).id, "1"] });
    linkFromSource(p, gone.to[0], back.from[0]);
    const dup = duplicatePage(p, two.id);
    expect(dup.elements.find((e) => e.symbol === "contact")!.links).toEqual([]);
    expect(dup.elements.find((e) => e.symbol === "link")!.links).toEqual([]);
    expect(dup.segments.length).toBe(1);
    const r = stampTemplate(p, saveSheetTemplate(p, two.id, "T").id);
    expect([r.kept.length, r.relink.length]).toEqual([1, 1]);
    expect(masterOf(p, r.page.elements.find((e) => e.symbol === "contact")!)?.el.id).toBe(k.id);
    expect(pg.elements.find((e) => e.id === back.from[0])!.links).toEqual([gone.to[0]]);
  });

  test("a template's sizes, cables and jumpers are kept in the file", () => {
    const { p, pg } = circuit();
    saveSheetTemplate(p, pg.id, "Start");
    const back = parseProject(JSON.parse(JSON.stringify(p))).templates[0]!;
    // Each leg of the wire it's on: the jumper joins the two terminals' wires.
    expect([new Set(Object.values(back.sizes ?? {}).map((x) => `${x.size} ${x.cable}`)), back.jumpers?.length]).toEqual([new Set(["2.5 Cat6"]), 1]);
  });

  test("a device stays the copy's, and a rail its supply's; on the same sheet the copies keep together at its edge", () => {
    const p = newProject("t");
    const pg = p.pages[0]!;
    const dev = addProjectDevice(p, { name: "Relay", maker: "", part: "", kind: "relay", w: 20, h: 80, d: 60 } as Parameters<typeof addProjectDevice>[1]);
    const a = addElement(p, pg.id, "coil", [140, 40]);
    const b = addElement(p, pg.id, "coil", [148, 40]);
    a.device = dev.id;
    connect(p, pg.id, [a.id, "A1"], [b.id, "A1"]);
    const ids = duplicateElements(p, pg.id, [a.id, b.id], [4, 0]);
    const at = ids.map((id) => pg.elements.find((e) => e.id === id)!);
    expect([at[0]!.device, at[1]!.pos[0] - at[0]!.pos[0]]).toEqual([dev.id, 8]);
    expect(Math.max(...at.map((e) => e.pos[0]))).toBeLessThanOrEqual(150);
    expect(pg.segments.length).toBe(2);
  });
});

describe("v0.9 E230: what's drawn once isn't drawn again", () => {
  test("CP-02's sheet 16 duplicated: its controller and eight plant left out with their wires, and it says which", () => {
    const p = buildCp02(null).project;
    const src = p.pages.find((x) => x.number === 16)!;
    const left: PlantItem[] = [];
    const page = duplicatePage(p, src.id, left);
    expect(page.elements.some((e) => e.symbol === "plant-view")).toBe(false);
    expect(leftOutText(p, left, true)).toBe("A16-7 and 8 plant are drawn already: left out of the copy");
    expect(page.segments.every((s) => [s.from, s.to].every(([id]) => page.elements.some((e) => e.id === id)))).toBe(true);
    expect(checkProject(p).some((f) => /more than one sheet/.test(f.message))).toBe(false);
  }, 60_000);

  test("plant copied, its view deleted and pasted: the same section, its wires with it", () => {
    const p = newProject("t");
    const pg = p.pages[0]!;
    const it = addPlant(p, "SF-01", "Supply fan", ["1", "2"]);
    const v = placePlantView(p, pg.id, it.id, [40, 60]);
    const x = addElement(p, pg.id, "terminal", [40, 30]);
    connect(p, pg.id, [x.id, "2"], [v.id, "1"]);
    const clip = clipOf(p, pg, [v.id, x.id]);
    expect(pasteClip(p, pg.id, clip, [4, 0]).left).toEqual([it]);
    expect(leftOutText(p, [it], false)).toMatch(/^Plant is drawn once: SF-01 is on 1-\d+/);
    deleteElements(p, pg.id, [v.id]);
    const r = pasteClip(p, addPage(p, "Two").id, clip, [0, 0]);
    expect([r.left, viewsOf(p, it.id).length, p.pages[1]!.segments.length]).toEqual([[], 1, 1]);
  });
});

describe("v0.9 E230: where it goes", () => {
  test("parts aren't put on a layout sheet or a surface; the panel's items aren't put on a sheet", () => {
    const { p, pg, parts } = circuit();
    const clip = clipOf(p, pg, parts.map((e) => e.id));
    const front = addLayoutSheet(p);
    expect(() => pasteClip(p, front.id, clip, [0, 0])).toThrow(/goes on a sheet|takes annotations/);
    expect(() => pasteGaItems(p, pg.id, [], [0, 0])).toThrow(/goes on the panel/);
  });
  test("the bar says it (R41)", () => {
    for (const [bench, on] of [["draft", "part"], ["annotate", "text"], ["layout", "layout-item"]] as const) expect(keysFor(bench, [on]).map((r) => r.id)).toContain("copy-paste");
  });
});
