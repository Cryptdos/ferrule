/** v0.9.x4 step 19: an illuminated push button, a button and a lamp with one device and one tag (E156). */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { buildKs01 } from "../bench/ks01";
import { checkProject } from "./checks";
import { deviceSays, parseProjectDevices } from "./devices";
import { deviceRows } from "./devicerows";
import { deviceChips, kindSection } from "./drives";
import { buttonColourOf, gaCandidates, isLitButton, lampColourOf, sizeKey, syncButtonLamps } from "./ga";
import { newProject } from "./model";
import { addElement, addGaItem, addProjectDevice, deleteElements, ensurePanel, setDevices, tieLamp, updateProjectDevice } from "./ops";
import { surfacesOf } from "./panel";
import { renumber } from "./renumber";
import { compile, initialState, hold } from "./sim";
import { billOfMaterials } from "./schedules";
import { displayTag } from "./tags";
import { parseProject } from "./validate";
import { buttonOf, contactRows, lampIn, masterOf, printedTerminal, slavesOf } from "./xref";

const src = (f: string) => readFileSync(new URL(`../web/components/${f}`, import.meta.url), "utf8");
function made() {
  const p = newProject("t");
  ensurePanel(p, { w: 600, h: 800, d: 250 });
  const pg = p.pages[0]!;
  const b = addElement(p, pg.id, "pushbutton", [20, 24], { label: "START" });
  const l = addElement(p, pg.id, "lamp", [60, 40], { label: "RUNNING", params: { colour: "Ye" } });
  const dev = addProjectDevice(p, { name: "Lit button", maker: "", part: "", kind: "pushbutton", w: 22, h: 22, d: 60, illuminated: true, colour: "Gn", takes: { v: 24, kind: "dc" }, va: 2 });
  return { p, pg, b, l, dev };
}

describe("E156: an illuminated push button", () => {
  test("its lamp tied: one tag, one device, terminals X1 and X2; where it is under the button", () => {
    const { p, b, l, dev } = made();
    setDevices(p, [`el:${b.id}`], dev.id);
    tieLamp(p, l.id, b.id);
    renumber(p);
    expect(b.tag).not.toBe("");
    expect([l.tag, displayTag(l, p), l.device]).toEqual(["", b.tag, dev.id]);
    expect([buttonOf(p, l)!.el.id, lampIn(p, b)!.el.id, masterOf(p, l)!.el.id]).toEqual([b.id, l.id, b.id]);
    expect([printedTerminal(p, l, "+V"), printedTerminal(p, l, "-V")]).toEqual(["X1", "X2"]);
    expect(contactRows(p, b).map((r) => [r.row[1], r.id])).toEqual([["Lamp", l.id]]);
    // A contact's poles are counted without it.
    expect(slavesOf(p, b)).toEqual([]);
    expect(lampColourOf(p, l)).toBe("Gn");
    // The tie is in the file.
    const q = parseProject(JSON.parse(JSON.stringify(p)));
    expect(buttonOf(q, q.pages[0]!.elements.find((e) => e.id === l.id)!)!.el.id).toBe(b.id);
  });
  test("one part: one row in Devices, one to place, one on the bill; a lamp placed already comes off the door", () => {
    const { p, b, l, dev } = made();
    const door = surfacesOf(p).find((s) => s.title === "Door")!;
    addGaItem(p, door.id, { kind: "device", x: 200, y: 200, w: 22, h: 22, refs: [l.id] });
    tieLamp(p, l.id, b.id);
    expect(door.gaItems!.length).toBe(0);
    setDevices(p, [`el:${b.id}`], dev.id);
    expect(l.device).toBeUndefined(); // as an op; kept up after each edit
    syncButtonLamps(p);
    expect(l.device).toBe(dev.id);
    expect(sizeKey(p, l)).toBeNull();
    expect(deviceRows(p).map((r) => r.key)).toEqual([`el:${b.id}`]);
    expect(gaCandidates(p, () => "").map((c) => c.refs)).toEqual([[b.id]]);
    addGaItem(p, door.id, { kind: "device", x: 100, y: 100, w: 22, h: 22, refs: [b.id] });
    expect(billOfMaterials(p).length).toBe(1);
  });
  test("one lamp a button; none on a device that isn't Illuminated; untied or its button deleted, it's a lamp of its own", () => {
    const { p, pg, b, l, dev } = made();
    const other = addElement(p, pg.id, "lamp", [90, 40]);
    const plain = addProjectDevice(p, { name: "Plain", maker: "", part: "", kind: "pushbutton", w: 22, h: 22, d: 0 });
    setDevices(p, [`el:${b.id}`], plain.id);
    expect(() => tieLamp(p, l.id, b.id)).toThrow(/isn't Illuminated/);
    setDevices(p, [`el:${b.id}`], dev.id);
    tieLamp(p, l.id, b.id);
    expect(() => tieLamp(p, other.id, b.id)).toThrow(/has a lamp already/);
    tieLamp(p, l.id, null);
    expect([buttonOf(p, l), l.device, b.links]).toEqual([null, undefined, []]);
    tieLamp(p, l.id, b.id);
    deleteElements(p, pg.id, [b.id]);
    syncButtonLamps(p);
    expect([l.links, l.device]).toEqual([[], undefined]);
  });
  test("Check says one that's missing, and one its device hasn't got", () => {
    const { p, b, l, dev } = made();
    setDevices(p, [`el:${b.id}`], dev.id);
    const said = () => checkProject(p).filter((f) => /llumin/.test(f.message)).map((f) => f.level);
    expect(said()).toEqual(["warning"]);
    tieLamp(p, l.id, b.id);
    expect(said()).toEqual([]);
    updateProjectDevice(p, dev.id, { illuminated: undefined });
    expect(checkProject(p).filter((f) => /has a lamp and its device/.test(f.message)).length).toBe(1);
    expect([dev.takes, dev.va]).toEqual([undefined, undefined]);
  });
  test("its device: Illuminated with its lamp's colour, voltage and draw; only a push button's", () => {
    const read = (kind: string) => parseProjectDevices([{ id: "d", name: "D", kind, w: 1, h: 1, d: 0, illuminated: true }])[0]!.illuminated;
    expect([read("pushbutton"), read("lamp")]).toEqual([true, undefined]);
    expect([deviceSays("pushbutton").takes, deviceSays("pushbutton", true).takes]).toEqual([false, true]);
    expect(kindSection({ kind: "pushbutton" })).toContain("Illuminated");
    expect(deviceChips({ illuminated: true, takes: { v: 24, kind: "dc" } } as never, "pushbutton").map((c) => c.key)).toContain("illuminated");
  });
  test("its colour on the door is its lamp's: its device's, else as drawn", () => {
    const { p, b, l, dev } = made();
    expect([isLitButton(p, b), buttonColourOf(p, b)]).toEqual([false, "Bk"]);
    tieLamp(p, l.id, b.id);
    expect([isLitButton(p, b), buttonColourOf(p, b)]).toEqual([true, "Ye"]);
    setDevices(p, [`el:${b.id}`], dev.id);
    expect(buttonColourOf(p, b)).toBe("Gn");
  });
});

test("KS-01's START: lit while FANS ON is in, pressed or not; on the door hatched, PB over Gn", () => {
  const { project: p, parts } = buildKs01(null);
  const [s, l] = [parts.start!, parts.startLamp!];
  expect([displayTag(l, p), l.device]).toEqual([displayTag(s, p), s.device]);
  const c = compile(p);
  const rest = initialState(c);
  expect(!!rest.lamps[l.id]).toBe(false);
  expect(hold(c, rest, s.id, true).lamps[l.id]).toBe(true);
  const g = src("GaLayer.svelte");
  // Its lens in its colour since v0.9 E270, where it was hatched.
  expect(g).toContain("{@const capc = lens ? LAYOUT_COLOURS.lens(pc) : LAYOUT_COLOURS.cap(pc)}");
  expect(g).toContain("{@const on = lens && !!lit?.has(lampIn(project, dp.el)?.el.id ?? \"\")}");
  expect(checkProject(p).filter((f) => /llumin/.test(f.message))).toEqual([]);
}, 60_000);
