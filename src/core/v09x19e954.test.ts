import { describe, expect, test } from "bun:test";
import { buildCp02 } from "../bench/cp02";
import { buildKs01 } from "../bench/ks01";
import { codeAt, codeOffers, OFFERED } from "./codeoffers";
import { clipOf, pasteClip } from "./copy";
import { withElementIndex } from "./elementindex";
import { codeGroups, resolveFields } from "./fields";
import { clone, newProject, type Project } from "./model";
import { addElement, addPage, addProjectDevice, addSection, duplicatePage, movePage, updateElement } from "./ops";
import { renumber } from "./renumber";
import { importTemplate, saveSheetTemplate, stampTemplate } from "./templates";
import { masterOf } from "./xref";

/**
 * v0.9 E954 (2 Jan 2027, 07:11): "these short codes are amazingly useful and should probably be expanded to contain a lot more -
 * along with an update to their UI"; (07:15), on what's in it: "anything unneccessary causes no pain being there, and anything
 * missing, is minor."
 */
const cp02 = buildCp02(null).project;
const ks = buildKs01(null).project;
/** Two sheets, a fuse on the first labelled and rated, and a relay. */
const job = () => {
  const p = newProject("t");
  const one = p.pages[0]!;
  one.title = "Power";
  const two = addPage(p, "Controls");
  const f = addElement(p, one.id, "fuse", [30, 20], { label: "CONTROL\nSUPPLY", params: { rating: "500mA" } });
  const k = addElement(p, two.id, "coil", [40, 30], { label: "FAULT" });
  renumber(p);
  const at = (id: string) => p.pages.flatMap((pg) => pg.elements).find((e) => e.id === id)!;
  return { p, one, two, f, k, at, say: (t: string, el?: string) => resolveFields(t, p, el ? { el } : undefined) };
};

describe("v0.9 E954: what codes can say", () => {
  test("a part: its tag, its label on one line, its rating, its device, where it's drawn and where it's fitted", () => {
    const { p, f, at, say } = job();
    const d = addProjectDevice(p, { name: "Fuse holder", maker: "Maker A", part: "FH-1", kind: "fuse", w: 18, h: 90, d: 60 });
    expect([`{part:${f.id}.tag}`, `{part:${f.id}.label}`, `{part:${f.id}.rating}`, `{part:${f.id}.place}`].map((t) => say(t))).toEqual([at(f.id).tag, "CONTROL SUPPLY", "500 mA", "1-16"]);
    f.device = d.id;
    expect([say(`{part:${f.id}.device}`), say(`{part:${f.id}.panel}`)]).toEqual(["Maker A FH-1", ""]);
    // By its tag, typed by hand; and where one's fitted, as Properties has it.
    expect(say(`{part:${at(f.id).tag}.label}`)).toBe("CONTROL SUPPLY");
    const lamp = cp02.pages.flatMap((pg) => pg.elements).find((e) => e.symbol === "lamp" && e.tag === "P5-19")!;
    expect(["tag", "label", "place", "panel"].map((k) => resolveFields(`{part:${lamp.id}.${k}}`, cp02))).toEqual(["P5-19", "LIFT 4 NON-CRITICAL FAULT", "5-19", "Door"]);
  });
  test("any sheet, so a note that sends someone to one follows it when the sheets move", () => {
    const { p, two, say } = job();
    const note = `SEE SHEET {sheet:${two.id}.number}, {sheet:${two.id}.TITLE}`;
    expect(say(note)).toBe("SEE SHEET 2, CONTROLS");
    movePage(p, two.id, 0);
    expect(say(note)).toBe("SEE SHEET 1, CONTROLS");
  });
  test("the panel's data, a device's maker and part, a network's name and what it speaks, a plant's system", () => {
    expect(resolveFields("{panel:enclosure} {panel:Degree of protection}", ks)).toBe("900 × 1040 × 250 mm ");
    const d = cp02.devices!.find((x) => x.part)!;
    expect(resolveFields(`{device:${d.id}.maker} {device:${d.id}.part}, {device:${d.id}.name}`, cp02)).toBe(`${d.maker} ${d.part}, ${d.name}`);
    const n = ks.networks!.find((x) => x.name === "Bus with sets")!;
    expect(resolveFields(`{network:${n.id}.name} {network:${n.id}.protocol} {network:${n.id}}`, ks)).toBe("Bus with sets Modbus RTU Bus with sets · Modbus RTU");
    const it = cp02.plant.find((x) => x.system)!;
    expect(resolveFields(`{plant:${it.id}.system}`, cp02)).toBe(it.system!);
  });
  test("a label in itself, and two that say each other, stop as typed; one's own tag is fine", () => {
    const { p, one, two, f, k, at } = job();
    updateElement(p, one.id, f.id, { label: `A {part:${k.id}.label}` });
    updateElement(p, two.id, k.id, { label: `B {part:${f.id}.label}` });
    const said = (id: string) => resolveFields(at(id).label, p, { el: id });
    expect([said(f.id), said(k.id)]).toEqual([`A B {part:${f.id}.label}`, `B A {part:${k.id}.label}`]);
    updateElement(p, one.id, f.id, { label: `{part:${f.id}.tag} {part:${f.id}.label}` });
    expect(said(f.id)).toBe(`${at(f.id).tag} {part:${f.id}.label}`);
    p.pages[0]!.title = `Power {sheet:${p.pages[0]!.id}.title}`;
    expect(resolveFields(`{sheet:${p.pages[0]!.id}.title}`, p)).toBe(`Power {sheet:${p.pages[0]!.id}.title}`);
  });
  test("parts copied together say their copies; one that wasn't copied is still said", () => {
    const { p, one, two, f, k, at } = job();
    const lamp = addElement(p, one.id, "lamp", [60, 30], { label: `{part:${f.id}.tag} {part:${k.id}.tag}` });
    const [a] = pasteClip(p, two.id, clipOf(p, one, [f.id, lamp.id]), [0, 20]).ids;
    const copy = two.elements.find((e) => e.symbol === "lamp")!;
    renumber(p);
    expect(resolveFields(copy.label, p)).toBe(`${at(a!).tag} ${at(k.id).tag}`);
    expect(at(a!).tag).not.toBe(at(f.id).tag);
    // A whole sheet copied, its title and its sections' words as well; and one stamped from a template.
    one.title = `{part:${f.id}.tag}`;
    addSection(p, one.id, `SECTION {part:${f.id}.tag}`, [2, 2, 40, 40]);
    const made = [duplicatePage(p, one.id), stampTemplate(p, importTemplate(p, saveSheetTemplate(p, one.id, "T")).id).page];
    renumber(p);
    for (const pg of made) {
      const its = pg.elements.find((e) => e.symbol === "fuse")!;
      expect([pg.elements.find((e) => e.symbol === "lamp")!.label, pg.sections[0]!.label].map((t) => resolveFields(t, p))).toEqual([`${its.tag} ${at(k.id).tag}`, `SECTION ${its.tag}`]);
    }
    expect(resolveFields(made[0]!.title, p)).toBe(`${made[0]!.elements.find((e) => e.symbol === "fuse")!.tag} (copy)`);
  });
  test("every one that's listed says something, on both panels; the lists are names alone, in a moment", () => {
    for (const p of [cp02, ks]) {
      const gs = codeGroups(p);
      withElementIndex(p, () => {
        for (const g of gs) for (const t of g.things) for (const c of t.codes) if (c.name !== "Network") expect([c.code, resolveFields(c.code, p, { page: p.pages[0]! }).startsWith("{")]).toEqual([c.code, false]);
      });
      // A contact's its coil's, plant has its own, and a terminal's number is its strip's.
      const parts = new Set(gs.find((g) => g.kind === "part")!.things.map((t) => t.ref));
      const its = p.pages.flatMap((pg) => pg.elements).filter((e) => parts.has(e.id));
      expect(its.filter((e) => ["terminal", "plant-view", "junction", "text"].includes(e.symbol) || masterOf(p, e)).map((e) => e.tag)).toEqual([]);
    }
  });
});

describe("v0.9 E954: offered as they're typed", () => {
  const names = (p: Project, typed: string, past: string[] = []) => codeOffers(p, typed, past).map((o) => o.name);
  test("from a { to where the cursor is, closed by nothing", () => {
    expect(codeAt("FED {ups", 8)).toEqual({ from: 4, typed: "ups" });
    expect(codeAt("{sheet} {", 9)).toEqual({ from: 8, typed: "" });
    for (const [t, c] of [["{sheet}", 7], ["FED", 3], ["{a}b", 4], ["{one\ntwo", 8]] as const) expect(codeAt(t, c)).toBeUndefined();
  });
  test("nothing typed: the last few used, then the kinds; a kind, its things; one of them, what can be asked of it, and it's whole", () => {
    const ul = cp02.distributions.find((d) => d.name === "UL")!;
    const code = `{supply:${ul.id}.COLOUR}`;
    const first = codeOffers(cp02, "", [code, "{part:gone.tag}"]);
    expect(first[0]).toEqual({ text: code, whole: true, name: "UPS UL · colour" });
    expect(first.slice(1).map((o) => [o.name, o.text, o.whole])).toEqual([["Project", "{project:", false], ["Sheet", "{sheet:", false], ["Revision", "{rev:", false], ["Panel data", "{panel:", false], ["Plant", "{plant:", false], ["Parts", "{part:", false], ["Supplies", "{supply:", false], ["Networks", "{network:", false], ["Devices", "{device:", false]]);
    const its = codeOffers(cp02, "supply:");
    expect(its.find((o) => o.name === "UPS UL")).toMatchObject({ text: `{supply:${ul.id}.`, whole: false, colour: "Og" });
    expect(names(cp02, "supply:ups")).toEqual(["UPS UL", "UPS UN"]);
    for (const at of [`supply:${ul.id}.`, "supply:UPS UL."]) expect(names(cp02, at)).toEqual(["All of it", "Colour", "Size", "Voltage", "Wire number", "Name", "Supply"]);
    expect(codeOffers(cp02, `supply:${ul.id}.col`)).toEqual([{ text: `{supply:${ul.id}.colour}`, whole: true, name: "Colour", colour: "Og" }]);
    // A project's detail is whole as it is.
    expect(codeOffers(cp02, "project:panel")).toEqual([{ text: "{project:panelName}", whole: true, name: "Panel name" }]);
  });
  test("any words of it, in any order, find it in one go: the thing, or what's asked of it", () => {
    expect(names(cp02, "ups colour")).toEqual(["UPS UL · colour", "UPS UN · colour"]);
    expect(names(cp02, "col ups ul")).toEqual(["UPS UL · colour"]);
    expect(codeOffers(cp02, "p5-19")[0]).toMatchObject({ name: "P5-19", says: "LIFT 4 NON-CRITICAL FAULT", whole: false });
    expect(names(cp02, "lift 4 non-critical label")[0]).toBe("P5-19 · label");
    // By its word in the code as well as its name in the list, as far as it's typed.
    expect(names(cp02, "p5-19 pl")).toEqual(["P5-19 · sheet and column"]);
    expect(names(cp02, "this sheet")).toEqual(["This sheet"]);
    expect(names(cp02, "zzz")).toEqual([]);
    // As many as can be read: a word more finds the rest.
    expect(codeOffers(cp02, "part:").length).toBe(OFFERED);
  });
  test("each that's put in says what its row said, and a whole one's taken for a code", () => {
    const p = clone(cp02);
    for (const o of codeOffers(p, "ups").filter((x) => x.whole)) expect([o.text, resolveFields(o.text, p).startsWith("{")]).toEqual([o.text, false]);
    for (const o of codeOffers(p, "").filter((x) => !x.whole)) expect(codeOffers(p, codeAt(o.text, o.text.length)!.typed).length).toBeGreaterThan(0);
  });
});
