import { describe, expect, test } from "bun:test";
import { buildBms01 } from "../bench/bms01";
import { buildCp01 } from "../bench/cp01";
import { buildCp02 } from "../bench/cp02";
import { buildKs01 } from "../bench/ks01";
import { checkProject } from "./checks";
import { addController, addModule } from "./controllers";
import { addSystem, allocate, setPlantDesign } from "./design";
import { newProject, type Element, type IoPoint, type PinRole, type PlantItem, type PointForm, type Project, type Segment } from "./model";
import { addElement, addPlant, addSupply, connect, deleteSegments, linkContact, placePlantView } from "./ops";
import { terminalNames } from "./symbols";
import { wiringOf } from "./wiring";

/** v0.9 E249: both wires of a digital point are checked. */
const half = (p: Project) => checkProject(p).filter((f) => f.level === "warning" && /doesn't reach|isn't on (a|its|that)/.test(f.message)).map((f) => f.message);

/** A controller on a 24 V supply: a module of four channels, its commons on 0 V or not. */
function made(type: "di" | "do", o: { linked?: boolean } = {}) {
  const p = newProject("E249");
  const pg = p.pages[0]!;
  const sys = addSystem(p, "AHU-01");
  const sup = addSupply(p, { name: "Controls", voltage: 24, system: "dc", conductors: [{ name: "24V" }, { name: "0V" }] });
  const [d24, d0] = p.distributions.filter((d) => d.supply === sup.id);
  const inc = addElement(p, pg.id, "supply", [140, 4], { params: { supply: sup.id, system: "dc" } });
  const b24 = addElement(p, pg.id, "rail", [4, 40], { params: { dist: d24!.id, length: 130 } });
  const b0 = addElement(p, pg.id, "rail", [4, 42], { params: { dist: d0!.id, length: 130 } });
  const [pos, neg] = terminalNames(inc);
  connect(p, pg.id, [inc.id, pos!], [b24.id, "130"]);
  connect(p, pg.id, [inc.id, neg!], [b0.id, "130"]);
  const pattern = type === "di" ? { ids: "DI C", group: "DI#", roles: { DI: "input", C: "common" } as Record<string, PinRole> } : { ids: "C NO", group: "DO#", form: "contact" as const, roles: { C: "common", NO: "no" } as Record<string, PinRole> };
  const m = addModule(p, addController(p, "C").id, { type, channels: 4, pattern });
  m.tag = "A4-8";
  if (o.linked === false) delete m.module!.commons;
  const v = placePlantView(p, pg.id, m.id, [10, 16]);
  let at = 0;
  const w = (a: [Element, string], b: [Element, string]): Segment => connect(p, pg.id, [a[0].id, a[1]], [b[0].id, b[1]]);
  const on = (r: Element): [Element, string] => [r, String(++at)];
  const pins = (ch: string) => m.points!.find((q) => q.name === ch)!.pins;
  const plant = (tag: string, point: string, form: PointForm, roles: IoPoint["roles"], ch: string) => {
    const it = addPlant(p, tag, "Plant", ["1", "2"], { points: [{ name: point, form, pins: ["1", "2"], ...(roles ? { roles } : {}) }] });
    setPlantDesign(p, it.id, { system: sys });
    allocate(p, it.id, point, { module: m.id, point: ch });
    return { it, v: placePlantView(p, pg.id, it.id, [10 + 14 * p.plant.length, 60]) };
  };
  const off = (s: Segment) => deleteSegments(p, pg.id, [s.id]);
  return { p, pg, m, v, w, on, b24, b0, pins, plant, off };
}
const NO = { "1": "common", "2": "no" } as const;
const kind = (p: Project, it: PlantItem) => wiringOf(p, it, it.points![0]!).kind;

describe("v0.9 E249: an input's return reaches its channel's common", () => {
  test("several returns on one rail with the common: right; the common off, each says so; on again, quiet", () => {
    const { p, v, w, on, b0, pins, plant, off } = made("di");
    const common = w([v, pins("DI1")[1]!], on(b0));
    const all = ["DI1", "DI2", "DI3"].map((ch, i) => {
      const x = plant(`AHU-0${i + 1}`, "Fault", "contact", NO, ch);
      w([v, pins(ch)[0]!], [x.v, "2"]);
      w([x.v, "1"], on(b0));
      return x;
    });
    expect(half(p)).toEqual([]);
    expect(all.map((x) => kind(p, x.it))).toEqual(["direct", "direct", "direct"]);
    off(common);
    expect(half(p)).toEqual([1, 2, 3].map((n) => `AHU-0${n} Fault's return doesn't reach A4-8:DI${n}'s common`));
    expect(all.map((x) => kind(p, x.it))).toEqual(["half", "half", "half"]);
    // Another of the module's commons does as well, as they're linked inside it.
    w([v, pins("DI3")[1]!], on(b0));
    expect(half(p)).toEqual([]);
  });

  test("with the commons not linked, each channel's own has to be there", () => {
    const { p, v, w, on, b0, pins, plant } = made("di", { linked: false });
    const x = plant("AHU-01", "Fault", "contact", NO, "DI1");
    w([v, pins("DI1")[0]!], [x.v, "2"]);
    w([x.v, "1"], on(b0));
    w([v, pins("DI3")[1]!], on(b0));
    expect(pins("DI3")[1]).not.toBe(pins("DI1")[1]);
    expect(half(p)).toEqual(["AHU-01 Fault's return doesn't reach A4-8:DI1's common"]);
    w([v, pins("DI1")[1]!], on(b0));
    expect(half(p)).toEqual([]);
  });

  test("its return off, or its signal: only the signal's was said before", () => {
    const { p, pg, v, w, pins, plant, off } = made("di");
    const x = plant("AHU-01", "Fault", "contact", NO, "DI1");
    const sig = w([v, pins("DI1")[0]!], [x.v, "2"]);
    // Through a terminal of the strip, straight to the common.
    const t = addElement(p, pg.id, "terminal", [80, 50], { params: { strip: "X1" } });
    const ret = w([x.v, "1"], [t, "2"]);
    w([t, "1"], [v, pins("DI1")[1]!]);
    expect(half(p)).toEqual([]);
    off(ret);
    expect(half(p)).toEqual(["AHU-01 Fault's return doesn't reach A4-8:DI1's common"]);
    off(sig);
    // On neither: wired to nothing, said once (v0.9 E808).
    expect(kind(p, x.it)).toBe("unwired");
    // The contact's other way round, its Common on the signal, is as good.
    w([v, pins("DI1")[0]!], [x.v, "1"]);
    w([x.v, "2"], [t, "2"]);
    expect(kind(p, x.it)).toBe("direct");
  });

  test("through a relay, by the contact it lands on", () => {
    const { p, pg, v, w, on, b24, b0, pins, plant } = made("di");
    w([v, pins("DI1")[1]!], on(b0));
    const x = plant("AHU-01", "Fault", "contact", NO, "DI1");
    const k = addElement(p, pg.id, "coil", [100, 50], {});
    k.tag = "K1-2";
    const c = addElement(p, pg.id, "contact", [110, 50], { params: { contact: "no" } });
    linkContact(p, c.id, k.id);
    w([x.v, "1"], on(b24));
    w([x.v, "2"], [k, "A1"]);
    w([k, "A2"], on(b0));
    w([v, pins("DI1")[0]!], [c, "13"]);
    // Its contact's other side has nothing on it, which is said of the contact (v0.9 E929).
    expect(half(p)).toEqual([]);
    expect(checkProject(p).filter((f) => /K1-2 terminal/.test(f.message)).map((f) => f.message)).toEqual(["Sheet 1: K1-2 terminal 14 not connected"]);
    w([c, "14"], on(b0));
    expect(half(p)).toEqual([]);
    expect(kind(p, x.it)).toBe("via");
  });
});

describe("v0.9 E249: an output's contact is wired both sides", () => {
  test("a dry input: one side on its input, the other on its common; each side off in turn", () => {
    const { p, v, w, pins, plant, off } = made("do");
    const x = plant("AHU-01", "Enable", "dry-in", { "1": "input", "2": "common" }, "DO1");
    const [c, no] = pins("DO1");
    const a = w([v, no!], [x.v, "1"]);
    const b = w([v, c!], [x.v, "2"]);
    expect(half(p)).toEqual([]);
    off(b);
    expect(half(p)).toEqual(["AHU-01 Enable's common doesn't reach the other side of A4-8:DO1's contact"]);
    w([v, c!], [x.v, "2"]);
    off(a);
    expect(half(p)).toEqual(["AHU-01 Enable's signal doesn't reach A4-8:DO1's contact: only its common does"]);
    expect(kind(p, x.it)).toBe("half");
  });

  test("a powered input: one side on its signal, the other on a supply, its common on that supply's return", () => {
    const { p, v, w, on, b24, b0, pins, plant, off } = made("do");
    const x = plant("CHW-01", "Valve", "powered-in", { "1": "signal", "2": "return" }, "DO1");
    const [c, no] = pins("DO1");
    w([v, no!], [x.v, "1"]);
    const feed = w([v, c!], on(b24));
    const back = w([x.v, "2"], on(b0));
    expect(half(p)).toEqual([]);
    expect(kind(p, x.it)).toBe("direct");
    off(feed);
    expect(half(p)).toEqual(["CHW-01 Valve's signal is on one side of A4-8:DO1's contact, and the other side isn't on a supply"]);
    w([v, c!], on(b24));
    off(back);
    expect(half(p)).toEqual(["CHW-01 Valve's common isn't on its supply's return"]);
    // Both sides landing on the plant is wrong here: its return isn't on the supply's.
    w([x.v, "2"], on(b24));
    expect(half(p)).toEqual(["CHW-01 Valve's common isn't on its supply's return"]);
  });

  test("through a relay: its contact's other side", () => {
    const { p, pg, v, w, on, b24, b0, pins, plant } = made("do");
    const x = plant("AHU-01", "Enable", "dry-in", { "1": "input", "2": "common" }, "DO1");
    const k = addElement(p, pg.id, "coil", [100, 50], {});
    k.tag = "K1-2";
    const c = addElement(p, pg.id, "contact", [110, 50], { params: { contact: "no" } });
    linkContact(p, c.id, k.id);
    w([v, pins("DO1")[0]!], on(b24));
    w([v, pins("DO1")[1]!], [k, "A1"]);
    w([k, "A2"], on(b0));
    w([c, "13"], [x.v, "1"]);
    expect(half(p)).toEqual(["AHU-01 Enable's common doesn't reach the other side of K1-2's contact"]);
    w([c, "14"], [x.v, "2"]);
    expect(half(p)).toEqual([]);
  });
});

describe("v0.9 E249: on the examples", () => {
  test("nothing new said of CP-01, BMS-01 or CP-02, whose UPS fault has its second wire", () => {
    const { project: p } = buildCp02(null);
    for (const q of [buildCp01(null).project, p, buildBms01(null).project]) expect(half(q).filter((m) => !/has no reference/.test(m))).toEqual([]);
    const ups = p.plant.find((x) => x.tag === "UPS-01")!;
    expect(wiringOf(p, ups, ups.points!.find((q) => q.name === "Fault")!).kind).toBe("direct");
  });

  test("KS-01's sheet 40: three warned of, three quiet", () => {
    const { project: p, plant } = buildKs01(null);
    const said = checkProject(p).filter((f) => f.level === "warning" && f.confirm && /A40-/.test(f.message));
    expect(said.map((f) => f.design?.plant)).toEqual([plant.returnOff!.id, plant.commonOff!.id, plant.supplyOff!.id]);
  });
});
