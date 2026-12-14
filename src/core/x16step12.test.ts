import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { buildKs01 } from "../bench/ks01";
import { checkProject } from "./checks";
import { partDiffers } from "./drives";
import { FORMAT_VERSION, newProject } from "./model";
import { addElement, addProjectDevice, linkContact, setContactMade, setSelectorPole, updateElement } from "./ops";
import { renumber } from "./renumber";
import * as sim from "./sim";
import { localGeometry, madeCode, parseMade, selectorPoles, type Prim } from "./symbols";
import { elementTexts, partTag } from "./tags";
import { contactMade, contactRows, isMaster, positionTablePrims, slavesOf, switchPoles } from "./xref";

const src = (f: string) => readFileSync(new URL(`../web/${f}`, import.meta.url), "utf8");
const texts = (prims: Prim[]) => (prims.filter((q) => q.t === "text") as Extract<Prim, { t: "text" }>[]).map((q) => q.text);

const switchProject = () => {
  const p = newProject("t");
  const pg = p.pages[0]!.id;
  const s = addElement(p, pg, "selector", [30, 30], { params: { positions: "3", poles: 2, made: "1;2", pos1: "MAINS", pos0: "OFF", pos2: "GEN" } });
  const a = addElement(p, pg, "contact", [60, 30], { params: { contact: "no" } });
  const b = addElement(p, pg, "contact", [70, 30], { params: { contact: "no" } });
  linkContact(p, a.id, s.id);
  linkContact(p, b.id, s.id);
  renumber(p);
  return { p, pg, s, a, b };
};

describe("E363 (12a): a contact driven by a switch", () => {
  test("a selector and a push button drive contacts, as a coil does; a contactor's main contacts are its coil's alone", () => {
    const { p, s, a } = switchProject();
    expect(isMaster(s)).toBe(true);
    expect(slavesOf(p, s).map((x) => x.el.id)).toContain(a.id);
    const pb = addElement(p, p.pages[0]!.id, "pushbutton", [90, 30]);
    const k = addElement(p, p.pages[0]!.id, "isolator", [110, 30], { params: { function: "contactor" } });
    expect(() => linkContact(p, k.id, pb.id)).toThrow("Only a Contact is driven by a switch");
  });
  test("it takes the switch's tag and its next pole, after the poles on the switch", () => {
    const { p, s, a, b } = switchProject();
    expect(switchPoles(s)).toBe(2);
    expect(partTag(a, p)).toBe(`${partTag(s, p)}/3`);
    expect(partTag(b, p)).toBe(`${partTag(s, p)}/4`);
  });
  test("a contact apart is made in I to start; its positions set it NO or NC, and print beside it", () => {
    const { p, a } = switchProject();
    expect(contactMade(p, a)).toEqual([1]);
    setContactMade(p, a.id, [0, 2]);
    expect(a.params.made).toBe("0,2");
    expect(a.params.contact).toBe("nc");
    expect(elementTexts(a, p).code).toBe("0 + II");
    expect(texts(localGeometry(a, elementTexts(a, p)).prims)).toContain("0 + II");
    expect(() => setContactMade(p, a.id, [])).toThrow();
  });
  test("Simulate: the switch turned, its contacts everywhere follow", () => {
    const { p, s, a, b } = switchProject();
    setContactMade(p, b.id, [0, 2]);
    const c = sim.compile(p);
    const at = (pos: number) => ({ ...sim.initialState(c), inputs: { [s.id]: pos } });
    const closed = (id: string, pos: number) => c.links.filter((l) => l.el === id).every((l) => l.closed(at(pos)));
    expect([0, 1, 2].map((i) => closed(a.id, i))).toEqual([false, true, false]);
    expect([0, 1, 2].map((i) => closed(b.id, i))).toEqual([true, false, true]);
  });
  test("a push button's contact apart is made while it's pressed", () => {
    const p = newProject("t");
    const pb = addElement(p, p.pages[0]!.id, "pushbutton", [30, 30]);
    const c = addElement(p, p.pages[0]!.id, "contact", [60, 30], { params: { contact: "no" } });
    linkContact(p, c.id, pb.id);
    const circ = sim.compile(p);
    const link = circ.links.find((l) => l.el === c.id)!;
    expect(link.closed({ ...sim.initialState(circ), inputs: { [pb.id]: 0 } })).toBe(false);
    expect(link.closed({ ...sim.initialState(circ), inputs: { [pb.id]: 1 } })).toBe(true);
  });
  test("Check: more contacts than its device has; a pole its device hasn't got; a pole used twice", () => {
    const { p, s, a, b } = switchProject();
    const dev = addProjectDevice(p, { name: "Selector 3P", kind: "selector", w: 30, h: 30, poles: 3 } as never);
    s.device = dev.id;
    const say = () => checkProject(p).map((f) => f.message).filter((m) => /contacts and its device|has no pole|is used/.test(m));
    expect(say()).toEqual([expect.stringMatching(/has no pole 4$/), expect.stringMatching(/has 4 contacts and its device, Selector 3P, has 3$/)]);
    updateElement(p, p.pages[0]!.id, b.id, { params: { pole: 3, poleByHand: true } });
    expect(say().some((m) => /pole \/3 is used 2 times/.test(m))).toBe(true);
    void a;
  });
  test("a contactor's auxiliaries on its symbol and the Contacts driven by its coil are counted together", () => {
    const p = newProject("t");
    const pg = p.pages[0]!.id;
    const coil = addElement(p, pg, "coil", [20, 40], { params: { type: "contactor" } });
    const k = addElement(p, pg, "isolator", [40, 40], { params: { function: "contactor", poles: 3, aux: 1, auxNc: 1 } });
    const c = addElement(p, pg, "contact", [60, 40]);
    linkContact(p, k.id, coil.id);
    linkContact(p, c.id, coil.id);
    coil.device = addProjectDevice(p, { name: "Contactor", kind: "contactor", w: 45, h: 85, poles: 5 } as never).id;
    expect(checkProject(p).map((f) => f.message).filter((m) => /uses \d+ poles/.test(m))).toEqual([expect.stringMatching(/uses 6 poles and its device, Contactor, has 5$/)]);
  });
  test("the file's format moves on", () => {
    expect(FORMAT_VERSION).toBeGreaterThanOrEqual(74);
  });
});

describe("E363 (12b): positions, the table and the cross-references", () => {
  test("a pole is made in the positions its table says; made in its rest position, it's drawn closed", () => {
    const { p, s } = switchProject();
    expect(selectorPoles(s).map((x) => [x.kind, x.closed])).toEqual([["no", [1]], ["no", [2]]]);
    setSelectorPole(p, s.id, 1, [0, 2]);
    expect(s.params.made).toBe("0,2;2");
    expect(selectorPoles(s)[0]).toEqual({ kind: "nc", closed: [0, 2] });
    expect(madeCode("3", [0, 2])).toBe("0 + II");
    expect(parseMade("9,1,1", "2", [0])).toEqual([1]);
    expect(parseMade("", "4", [3])).toEqual([3]);
  });
  test("each pole prints its code; the legend says what the codes are", () => {
    const { p, s } = switchProject();
    const t = texts(localGeometry(s, elementTexts(s, p)).prims);
    expect(t).toEqual(expect.arrayContaining(["I", "II", "I MAINS", "0 OFF", "II GEN"]));
  });
  test("no changeover any more, on the part or its device", () => {
    const sel = readFileSync(new URL("./symbols.ts", import.meta.url), "utf8");
    expect(sel).not.toContain('key: "changeover"');
    expect(src("components/Props.svelte")).not.toContain("Pole 1");
  });
  test("its positions table: a row a pole, on it and apart with where; a dot where it's made", () => {
    const { p, s } = switchProject();
    expect(s.params.table).toBe(true);
    const rows = contactRows(p, s).map((r) => r.row);
    expect(rows[0]).toEqual(["", "I 0 II", ""]);
    expect(rows.slice(1).map((r) => [r[0], r[1], r[2] !== ""])).toEqual([
      ["/1", "100", false],
      ["/2", "001", false],
      ["/3", "100", true],
      ["/4", "100", true],
    ]);
    const prims = positionTablePrims(rows, [0, 0], "S1", 20);
    expect(prims.filter((q) => q.t === "circle")).toHaveLength(4);
    // A two position selector starts without it.
    const two = addElement(p, p.pages[0]!.id, "selector", [100, 60]);
    expect(two.params.table).toBe(false);
    expect(contactRows(p, two)).toEqual([]);
  });
  test("its device holds a table: where it differs, Check and *Take the device's* say so", () => {
    const { p, s } = switchProject();
    s.device = addProjectDevice(p, { name: "Selector", kind: "selector", w: 30, h: 30, made: "1;0,2" } as never).id;
    expect(partDiffers(p, s).map((x) => [x.drive.field, x.own, x.value])).toEqual([["made", "1;2", "1;0,2"]]);
  });
  test("KS-01: Contacts of a switch, sheet 31; its two contacts apart on sheet 30", () => {
    const { project: p, parts } = buildKs01(null);
    const s = parts.switch3!;
    const where = (id: string) => p.pages.find((pg) => pg.elements.some((e) => e.id === id))!.number;
    expect(where(s.id)).toBe(31);
    expect(where(parts.apartOff!.id)).toBe(30);
    expect(slavesOf(p, s).map((x) => elementTexts(x.el, p).code)).toEqual(["0 + II", "I"]);
    expect(contactRows(p, s).slice(1).filter((r) => r.row[2]).map((r) => r.row[2]!.split("-")[0])).toEqual(["30", "30"]);
  });

});
