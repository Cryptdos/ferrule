/** v0.5 step 6: wire numbers by supply (design-wire-numbering.md). */
import { describe, expect, test } from "bun:test";
import { newProject, voltageBand } from "./model";
import { addElement, addSupply, conductorsOf, addGaItem, addGaPage, addPlant, addProjectDevice, connect, placePlantView, setDevices, updateDistribution, updatePoint, updateProjectDevice } from "./ops";
import { compile, initialState, toggle } from "./sim";
import { pointRef } from "./points";
import { renumber } from "./renumber";
import { checkProject } from "./checks";
import { billOfMaterials, wireMarkers } from "./schedules";
import { displayTag, elementTexts } from "./tags";
import { localGeometry, requireSymbol } from "./symbols";
import { UNIT_MM } from "./geometry";
import { blockWays } from "./wires";
import { controlBusbars, conductor, rolesAsGuessed } from "./testing";

const sheet = () => {
  const p = newProject("t");
  return { p, pg: p.pages[0]!.id };
};
const numberAt = (p: ReturnType<typeof newProject>, id: string, t: string) => p.conductors.find((c) => c.terminals.some(([e, n]) => e === id && n === t))!.number;

describe("step 6a: a supply's tag", () => {
  test("tags are given from 1 in the order conductors are made; they can be changed, 0 included; Check reports two alike (v0.6 E29)", () => {
    const { p } = sheet();
    const mains = addSupply(p, { name: "Mains", voltage: 230, system: "1ph", conductors: [{ name: "L" }, { name: "N" }] });
    const ctl = addSupply(p, { name: "Controls", voltage: 24, system: "dc" });
    const [l, n] = conductorsOf(p, mains.id);
    const [, ov] = conductorsOf(p, ctl.id);
    expect(p.distributions.filter((d) => d.supply).map((d) => d.tag)).toEqual([1, 2, 3, 4]);
    updateDistribution(p, ov!.id, { tag: 0 });
    const more = addSupply(p, { name: "Other", system: "dc" });
    expect(conductorsOf(p, more.id).map((d) => d.tag)).toEqual([4, 5]);
    expect(() => updateDistribution(p, l!.id, { tag: -1 })).toThrow("whole number");
    updateDistribution(p, n!.id, { tag: 1 });
    expect(checkProject(p).filter((f) => /same wire number/.test(f.message)).map((f) => [f.level, f.message])).toEqual([
      ["error", "Supplies L and N have the same wire number, 1: every wire on either would be numbered 1"],
    ]);
  });

  test("every wire on a supply carries its number, from a rail, a block or looped device to device; a wire past a part is numbered by position", () => {
    const { p, pg } = sheet();
    const { cct, ov } = controlBusbars(p, pg, 10, 60);
    const blk = addElement(p, pg, "busbar", [80, 10], { params: { dist: cct.params.dist as string, length: 20 } });
    const s1 = addElement(p, pg, "pushbutton", [30, 25]);
    const s2 = addElement(p, pg, "pushbutton", [40, 25]);
    const s3 = addElement(p, pg, "pushbutton", [90, 25]);
    const k1 = addElement(p, pg, "coil", [30, 45]);
    connect(p, pg, [cct.id, "30"], [s1.id, "13"]);
    // Looped from s1 to s2, not off the rail: the same supply, the same number.
    connect(p, pg, [s1.id, "13"], [s2.id, "13"]);
    connect(p, pg, [blk.id, "10"], [s3.id, "13"]);
    connect(p, pg, [s1.id, "14"], [k1.id, "A1"]);
    connect(p, pg, [k1.id, "A2"], [ov.id, "30"]);
    renumber(p);
    const cctTag = String(p.distributions.find((d) => d.name === "CCT")!.tag);
    const ovTag = String(p.distributions.find((d) => d.name === "0V")!.tag);
    expect([numberAt(p, s1.id, "13"), numberAt(p, s2.id, "13"), numberAt(p, s3.id, "13")]).toEqual([cctTag, cctTag, cctTag]);
    expect(numberAt(p, s1.id, "14")).toBe("1-16");
    expect(numberAt(p, k1.id, "A2")).toBe(ovTag);
    // The rail reads its supply's name and tag.
    expect(elementTexts(cct, p).name).toBe(`CCT ${cctTag}`);
  });

  // The terminal takes the supply's number too since v0.9 E483 (turning round "the terminal keeps its own").
  test("a supply wire landing on a plain terminal keeps the supply's number, and its markers say it; the terminal keeps its own (v0.9 E804)", () => {
    const { p, pg } = sheet();
    // Not simulated: the rails alone, so the markers are the one wire's.
    const { cct } = controlBusbars(p, pg, 10, 60, 140, true);
    const t = addElement(p, pg, "terminal", [30, 30]);
    connect(p, pg, [cct.id, "30"], [t.id, "1"]);
    renumber(p);
    const tag = String(p.distributions.find((d) => d.name === "CCT")!.tag);
    expect(numberAt(p, t.id, "1")).toBe(tag);
    expect(t.tag).toBe("1-16");
    expect(wireMarkers(p).map((m) => m.text)).toEqual([tag, tag]);
    // Not reported as a wire whose number disagrees with its terminal, nor as one number on many wires.
    expect(checkProject(p).some((f) => /lands on terminal|is on \d+ wires/.test(f.message))).toBe(false);
  });

  test("a block or rail on no supply gives no number, and Check says so; a link arrow can't be set to a supply or carry a typed reference", () => {
    const { p, pg } = sheet();
    const local = addElement(p, pg, "rail", [0, 10], { params: { length: 60 } });
    const s1 = addElement(p, pg, "pushbutton", [30, 25]);
    connect(p, pg, [local.id, "30"], [s1.id, "13"]);
    renumber(p);
    expect(numberAt(p, s1.id, "13")).toBe("1-16");
    expect(checkProject(p).filter((f) => /on no supply/.test(f.message)).map((f) => f.level)).toEqual(["info"]);
    expect(requireSymbol("link").params.map((x) => x.key)).not.toContain("dist");
    expect(requireSymbol("link").params.map((x) => x.key)).not.toContain("ref");
  });
});

describe("step 6b: blocks and rails", () => {
  const weight = (p: ReturnType<typeof newProject>, el: Parameters<typeof elementTexts>[0]) => {
    const prim = localGeometry(el, elementTexts(el, p)).prims.find((x) => x.t === "line");
    return prim && prim.t === "line" ? Math.round((prim.w ?? 0) * UNIT_MM * 100) / 100 : 0;
  };

  test("a supply's voltage band: extra-low up to 50 V AC or 120 V DC, low above, from its voltage and system (v0.6 E29)", () => {
    expect(voltageBand({ voltage: 24, system: "1ph" })).toBe("elv");
    expect(voltageBand({ voltage: 50, system: "1ph" })).toBe("elv");
    expect(voltageBand({ voltage: 110, system: "1ph" })).toBe("lv");
    expect(voltageBand({ voltage: 110, system: "dc" })).toBe("elv");
    expect(voltageBand({ voltage: 230, system: "1ph" })).toBe("lv");
    expect(voltageBand({ voltage: 400, system: "3ph-n" })).toBe("lv");
    // A DC split supply by +V to -V: ±60 V is 120 V.
    expect(voltageBand({ voltage: 60, system: "dc-split" })).toBe("elv");
    expect(voltageBand({ voltage: 61, system: "dc-split" })).toBe("lv");
    expect(voltageBand({ voltage: 0, system: "1ph" })).toBeUndefined();
  });

  test("a power rail is drawn by its supply's voltage, a distribution block at 0.7 mm whatever it carries", () => {
    const { p, pg } = sheet();
    const lv = conductor(p, "L", "line", { voltage: 230 });
    const elv = conductor(p, "CCT", "line", { voltage: 24 });
    const unset = conductor(p, "N", "neutral", { voltage: 0 });
    // A return at its supply's weight: N on a 230 V supply is heavy.
    const mainsN = conductor(p, "Mains N", "neutral", { voltage: 230 });
    const rail = (d: string) => addElement(p, pg, "rail", [10, 10], { params: { dist: d, length: 20 } });
    expect(weight(p, rail(mainsN.id))).toBe(0.5);
    expect(requireSymbol("rail").name).toBe("Power rail");
    expect(weight(p, rail(lv.id))).toBe(0.5);
    expect(weight(p, rail(elv.id))).toBe(0.35);
    expect(weight(p, rail(unset.id))).toBe(0.35);
    expect(weight(p, rail(""))).toBe(0.35);
    expect(weight(p, addElement(p, pg, "busbar", [10, 40], { params: { dist: elv.id, length: 20 } }))).toBe(0.7);
    expect(requireSymbol("rail").params.map((x) => x.key)).not.toContain("weight");
  });

  test("a block's ways are counted from the wires drawn onto it; the bill of materials says so, and Check warns when its device has fewer", () => {
    const { p, pg } = sheet();
    const l = conductor(p, "L", "line", { voltage: 230 });
    const blk = addElement(p, pg, "busbar", [10, 10], { params: { dist: l.id, length: 40 } });
    const loads = [20, 30, 40].map((x) => addElement(p, pg, "isolator", [x, 25], { params: { function: "breaker", poles: 1 } }));
    for (const q of loads) connect(p, pg, [blk.id, String(q.pos[0] - 10)], [q.id, "1"]);
    renumber(p);
    expect(blockWays(p, blk)).toBe(3);
    const ga = addGaPage(p, "", { scale: 5, enclosure: { w: 600, h: 800 }, view: "backplate" });
    const it = addGaItem(p, ga.id, { kind: "device", x: 100, y: 100, w: 60, h: 50, refs: [blk.id] });
    const tag = displayTag(blk, p);
    expect(billOfMaterials(p).find((r) => r.tags === tag)?.item).toBe("Distribution block, needs at least 3 ways (no device picked)");
    const dev = addProjectDevice(p, { name: "2-way block", maker: "", part: "", kind: "block", w: 40, h: 40, d: 0, ways: 2 });
    setDevices(p, [`el:${blk.id}`], dev.id);
    // Its device's ways are what's picked up (v0.9 E914): that it's short of one is Check's to say.
    expect(billOfMaterials(p).find((r) => r.tags === tag)?.item).toBe("2-way block");
    expect(checkProject(p).filter((f) => /ways$/.test(f.message)).map((f) => [f.level, f.message])).toEqual([
      ["warning", `Sheet ${p.pages.find((x) => x.id === pg)!.number}: distribution block ${tag} has 3 wires and its device, 2-way block, has 2 ways`],
    ]);
    updateProjectDevice(p, dev.id, { ways: 6 });
    expect(checkProject(p).some((f) => /ways$/.test(f.message))).toBe(false);
    // Two alike are one line, counted (v0.9 E914; a line each before, by the ways each needed).
    const blk2 = addElement(p, pg, "busbar", [10, 50], { params: { dist: l.id, length: 20 } });
    addGaItem(p, ga.id, { kind: "device", x: 200, y: 100, w: 60, h: 50, refs: [blk2.id] });
    setDevices(p, [`el:${blk2.id}`], dev.id);
    renumber(p);
    expect(billOfMaterials(p).filter((r) => r.item.startsWith("2-way block")).map((r) => [r.item, r.quantity])).toEqual([["2-way block", 2]]);
  });

  test("Check reports a wire joining blocks or rails on different supplies, straight or through a terminal", () => {
    const { p, pg } = sheet();
    const l = conductor(p, "L", "line", { voltage: 230 });
    const n = conductor(p, "N", "neutral", { voltage: 230 });
    const e = conductor(p, "0V", "dc0", { voltage: 24 });
    const bl = addElement(p, pg, "busbar", [10, 10], { params: { dist: l.id, length: 20 } });
    const bn = addElement(p, pg, "busbar", [10, 20], { params: { dist: n.id, length: 20 } });
    const bl2 = addElement(p, pg, "busbar", [40, 10], { params: { dist: l.id, length: 20 } });
    connect(p, pg, [bl.id, "20"], [bl2.id, "0"]);
    renumber(p);
    const joins = () => checkProject(p).filter((f) => /is joined to/.test(f.message));
    expect(joins()).toEqual([]);
    // A feed joined to another supply's conductor (v0.6 E30): an error.
    const s = connect(p, pg, [bl.id, "5"], [bn.id, "5"]);
    renumber(p);
    expect(joins().map((f) => [f.level, f.message, f.ids])).toEqual([["error", "Sheet 1: L supply L is joined to N supply N", [s.id]]]);
    // Two returns joined through a terminal: bonding, which says nothing more.
    const be = addElement(p, pg, "busbar", [10, 70], { params: { dist: e.id, length: 20 } });
    const t = addElement(p, pg, "terminal", [50, 40]);
    connect(p, pg, [bn.id, "15"], [t.id, "1"]);
    connect(p, pg, [t.id, "2"], [be.id, "10"]);
    renumber(p);
    expect(joins().length).toBe(1);
  });

  test("returns bonded say nothing; a feed joined through a fuse is a join; through a contact it's Simulate's", () => {
    const { p, pg } = sheet();
    const n = conductor(p, "N", "neutral", { voltage: 230 });
    const ov = conductor(p, "0V", "dc0", { voltage: 24 });
    const v24 = conductor(p, "24DC", "dc+", { voltage: 24 });
    const l = conductor(p, "L", "line", { voltage: 230 });
    const bn = addElement(p, pg, "busbar", [10, 20], { params: { dist: n.id, length: 20 } });
    const bo = addElement(p, pg, "busbar", [10, 70], { params: { dist: ov.id, length: 20 } });
    const bv = addElement(p, pg, "busbar", [60, 70], { params: { dist: v24.id, length: 20 } });
    const bl = addElement(p, pg, "busbar", [60, 10], { params: { dist: l.id, length: 20 } });
    connect(p, pg, [bn.id, "5"], [bo.id, "5"]);
    renumber(p);
    const joins = () => checkProject(p).filter((f) => /is joined to/.test(f.message)).map((f) => f.message);
    expect(joins()).toEqual([]);
    const k = addElement(p, pg, "contact", [40, 40]);
    connect(p, pg, [bl.id, "5"], [k.id, "13"]);
    connect(p, pg, [k.id, "14"], [bv.id, "5"]);
    renumber(p);
    expect(joins()).toEqual([]);
    const f = addElement(p, pg, "fuse", [80, 40]);
    connect(p, pg, [bl.id, "15"], [f.id, "1"]);
    connect(p, pg, [f.id, "2"], [bv.id, "15"]);
    renumber(p);
    expect(joins()).toEqual(["Sheet 1: L supply L is joined to 24DC supply 24DC"]);
  });
});

describe("step 6c: a supply is joined only by its wires (A57)", () => {
  test("a distribution a plant's supply out reaches by wire is that plant's", () => {
    const { p, pg } = sheet();
    const mains = addSupply(p, { name: "Mains", voltage: 230, system: "1ph", conductors: [{ name: "L" }, { name: "N" }] });
    const [L, N] = conductorsOf(p, mains.id) as [ReturnType<typeof conductor>, ReturnType<typeof conductor>];
    const V24 = conductor(p, "24DC", "dc+", { voltage: 24 });
    const V0 = conductor(p, "0V", "dc0", { voltage: 0 });
    const psu = addPlant(p, "", "Power supply", ["L", "N", "+", "-"], {
      prefix: "G",
      points: [
        { name: "Mains", form: "supply-in", pins: ["L", "N"] },
        { name: "Output", form: "supply-out", pins: ["+", "-"] },
      ],
    });
    updatePoint(p, psu.id, "Output", { follows: [{ ref: pointRef(psu.id, "Mains"), on: true }] });
    const bL = addElement(p, pg, "busbar", [4, 6], { params: { dist: L.id, length: 60 } });
    const bN = addElement(p, pg, "busbar", [4, 9], { params: { dist: N.id, length: 60 } });
    const q = addElement(p, pg, "isolator", [20, 16], { params: { function: "breaker", poles: 2 } });
    connect(p, pg, [bL.id, "16"], [q.id, "1"]);
    connect(p, pg, [bN.id, "19"], [q.id, "3"]);
    // Mains drawn coming in (v0.8 E55: only a drawn source feeds anything).
    const inc = addElement(p, pg, "supply", [4, 2], { params: { supply: mains.id } });
    connect(p, pg, [inc.id, "L"], [bL.id, "2"]);
    connect(p, pg, [inc.id, "N"], [bN.id, "5"]);
    const v = placePlantView(p, pg, psu.id, [20, 30]);
    connect(p, pg, [q.id, "2"], [v.id, "L"]);
    connect(p, pg, [q.id, "4"], [v.id, "N"]);
    const r24 = addElement(p, pg, "rail", [4, 60], { params: { dist: V24.id, length: 100 } });
    const r0 = addElement(p, pg, "rail", [4, 80], { params: { dist: V0.id, length: 100 } });
    // Through a fuse on the +: still reached by wire.
    const f = addElement(p, pg, "fuse", [60, 50]);
    connect(p, pg, [v.id, "+"], [f.id, "1"]);
    connect(p, pg, [f.id, "2"], [r24.id, "56"]);
    connect(p, pg, [v.id, "-"], [r0.id, "40"]);
    const h = addElement(p, pg, "lamp", [90, 70]);
    connect(p, pg, [r24.id, "86"], [h.id, "+V"]);
    connect(p, pg, [h.id, "-V"], [r0.id, "86"]);
    expect(requireSymbol("supply").params.some((x) => x.key.startsWith("dist"))).toBe(false);
    const c = compile(rolesAsGuessed(p));
    expect(c.supplies.find((x) => x.el === pointRef(psu.id, "Output"))?.dist).toBe(V24.id);
    let s = initialState(c);
    expect(s.lamps[h.id]).toBe(true);
    // Switch the power supply's mains off: its rails go down with it.
    s = toggle(c, s, q.id);
    expect(s.lamps[h.id]).toBe(false);
  });

  test("a point has no distributions to pick, and Check's bypass warning has gone", async () => {
    const checks = await import("./checks");
    expect("supplyBypasses" in checks).toBe(false);
    const { p } = sheet();
    const psu = addPlant(p, "", "Power supply", ["+", "-"], { points: [{ name: "Output", form: "supply-out", pins: ["+", "-"] }] });
    expect(Object.keys(psu.points![0]!)).not.toContain("dists");
  });
});
