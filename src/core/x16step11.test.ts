import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { buildKs01 } from "../bench/ks01";
import { checkProject as runChecks } from "./checks";
import { gaCandidates } from "./ga";
import { newProject } from "./model";
import { addElement, addProjectDevice, hasWires, linkContact, newPoles, updateElement } from "./ops";
import * as sim from "./sim";
import { localGeometry, mainPoles, type Prim } from "./symbols";
import { elementTexts, mainContactsCoilLabel } from "./tags";

const src = (f: string) => readFileSync(new URL(`../web/${f}`, import.meta.url), "utf8");
const labels = (prims: Prim[]) => (prims.filter((q) => q.t === "text") as Extract<Prim, { t: "text" }>[]).filter((q) => q.role === "label").map((q) => q.text);

describe("E369: four main poles; a contactor's normally closed main poles; a new one's poles", () => {
  test("a four pole contactor draws four poles, 1-2 to 7-8, none a neutral", () => {
    const p = newProject("t");
    const k = addElement(p, p.pages[0]!.id, "isolator", [40, 40], { params: { function: "contactor", poles: 4 } });
    const g = localGeometry(k, elementTexts(k, p));
    expect(g.terminals.map((t) => t.name)).toEqual(["1", "2", "3", "4", "5", "6", "7", "8"]);
  });
  test("its last *Normally closed main poles* are R1-R2, R3-R4; only a contactor has them", () => {
    const k = { params: { function: "contactor", poles: 4, mainNc: 2 } };
    expect(mainPoles(k)).toEqual([
      { a: "1", b: "2", nc: false },
      { a: "3", b: "4", nc: false },
      { a: "R1", b: "R2", nc: true },
      { a: "R3", b: "R4", nc: true },
    ]);
    expect(mainPoles({ params: { function: "breaker", poles: 2, mainNc: 2 } }).some((m) => m.nc)).toBe(false);
    // Never more than it has.
    expect(mainPoles({ params: { function: "contactor", poles: 2, mainNc: 4 } }).map((m) => m.a)).toEqual(["R1", "R3"]);
  });
  test("Simulate: made with the coil off, open as the others close", () => {
    const { project: p, parts } = buildKs01(null);
    const c = sim.compile(p);
    const own = parts.mainOwnLabel!;
    const links = c.links.filter((l) => l.el === own.id);
    expect(links).toHaveLength(4);
    const on = sim.settle(c, sim.initialState(c));
    expect(on.energised[parts.contactor!.id]).toBe(true);
    expect(links.map((l) => l.closed(on))).toEqual([true, true, false, false]);
    const coilOff = { ...on, energised: { ...on.energised, [parts.contactor!.id]: false } };
    expect(links.map((l) => l.closed(coilOff))).toEqual([false, false, true, true]);
  });
  test("its device holds the same, and Check compares them", () => {
    const { project: p, parts } = buildKs01(null);
    const dev = addProjectDevice(p, { name: "Contactor 4P 2NC", kind: "contactor", w: 45, h: 85, poles: 12, mainNc: 2 } as never);
    parts.contactor!.device = dev.id;
    const say = (id: string) => runChecks(p).filter((f) => f.ids?.includes(id) && /Normally closed main poles/.test(f.message)).map((f) => f.message);
    expect(say(parts.mainOwnLabel!.id)).toEqual([]);
    expect(say(parts.mainFromCoil!.id)).toEqual([expect.stringMatching(/Normally closed main poles drawn 0, its device, Contactor 4P 2NC, has 2$/)]);
  });
  test("a four pole contactor passes Check against a four pole device", () => {
    const p = newProject("t");
    const pg = p.pages[0]!.id;
    const coil = addElement(p, pg, "coil", [20, 40], { params: { type: "contactor" } });
    const k = addElement(p, pg, "isolator", [60, 40], { params: { function: "contactor", poles: 4 } });
    linkContact(p, k.id, coil.id);
    const dev = addProjectDevice(p, { name: "Contactor 4P", kind: "contactor", w: 45, h: 85, poles: 4 } as never);
    coil.device = dev.id;
    expect(runChecks(p).filter((f) => /uses \d+ poles/.test(f.message))).toEqual([]);
  });
  test("a four pole contactor is offered to place on a layout", () => {
    const { project: p, parts } = buildKs01(null);
    const all = gaCandidates(p, (el) => el.tag);
    expect(all.some((c) => c.refs.includes(parts.contactor!.id) || c.refs.includes(parts.mainOwnLabel!.id))).toBe(true);
  });
  test("a new one takes the poles last set for its function, 2 the first time", () => {
    const p = newProject("t");
    const pg = p.pages[0]!.id;
    expect(newPoles(p, "contactor")).toBe(2);
    addElement(p, pg, "isolator", [20, 20], { params: { function: "contactor", poles: 4 } });
    addElement(p, pg, "isolator", [40, 20], { params: { function: "breaker", poles: 1 } });
    expect(newPoles(p, "contactor")).toBe(4);
    expect(newPoles(p, "breaker")).toBe(1);
    expect(newPoles(p, "isolator")).toBe(2);
    const k = addElement(p, pg, "isolator", [60, 20], { params: { function: "contactor", poles: 3 } });
    expect(newPoles(p, "contactor")).toBe(3);
    // The last set or placed, kept with the project (v0.9 E602): no part is left out to read the one before.
    expect(hasWires(p, k.id)).toBe(false);
  });
  test("placing and a function's change use it", () => {
    // Placed with the settings its preview is made from (v0.9 E602).
    expect(src("components/Canvas.svelte")).toContain('if (symbol === "isolator" && params.poles === undefined) params.poles = placingParams(p, symbol, params).poles!;');
    expect(src("components/Props.svelte")).toContain('if (one.symbol === "isolator" && key === "function" && !hasWires(editor.project, id))');
  });
});

describe("E362: a contactor's main contacts show their coil's label", () => {
  test("empty, they print the coil's; typed, their own; they follow the coil's", () => {
    const { project: p, parts } = buildKs01(null);
    const from = parts.mainFromCoil!;
    expect(labels(localGeometry(from, elementTexts(from, p)).prims)).toEqual(["CONTACTOR"]);
    expect(elementTexts(from, p).label).toBe("CONTACTOR");
    expect(elementTexts(parts.mainOwnLabel!, p).label).toBe("OWN LABEL");
    const page = p.pages.find((pg) => pg.elements.includes(parts.contactor!))!;
    updateElement(p, page.id, parts.contactor!.id, { label: "PUMP RUN" });
    expect(elementTexts(from, p).label).toBe("PUMP RUN");
    expect(mainContactsCoilLabel(p, from)).toBe("PUMP RUN");
  });
  test("an auxiliary contact takes its coil's tag and no label", () => {
    const { project: p, parts } = buildKs01(null);
    const aux = parts.contactorNo!;
    expect(mainContactsCoilLabel(p, aux)).toBe("");
    expect(labels(localGeometry(aux, elementTexts(aux, p)).prims)).toEqual([]);
  });
  test("the empty Label box shows the coil's as its hint", () => {
    // Beside a link arrow's, from its source or its wire (v0.9 E860).
    expect(src("components/Props.svelte")).toContain("coil ? `from its coil: ${coil}` : \"\"");
    expect(src("components/Props.svelte")).toContain("placeholder={labelFrom(one)}");
  });
});
