/** v0.9.x7 PR 6: a breaker's way on a pan assembly, set in Draft (v0.9 E277). */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { buildKs01 } from "../bench/ks01";
import { checkProject } from "./checks";
import { panelPlates, syncDoorDevices } from "./ga";
import { FORMAT_VERSION, newProject, type Element, type Project } from "./model";
import { refreshConductors } from "./conductors";
import { addAssembly, addElement, addPage, addProjectDevice, addSupply, addSwitchedLine, conductorsOf, connect, deleteGaItems, dropGaDevice, ensurePanel, moveGaItems, setPanIncomer, setPanWay, setPanelSize } from "./ops";
import { PAN_START, panFeeders, panFeeding, panLines, panOf, panSeats, panSize, panWayChoices, panWayFit, panWays, parsePanWay } from "./pan";

/**
 * The case the entry asks to look at: a three-phase supply, its lines switched onto PAN_L1 to PAN_N by a four-pole
 * switch disconnector, a pan of eight three-pole ways, and breakers drawn off its lines on a sheet. A second supply,
 * BACKUP, for one drawn off another supply.
 */
function board() {
  const p: Project = newProject("t");
  ensurePanel(p);
  setPanelSize(p, { w: 900, h: 1100, d: 300 });
  const sheet = addPage(p, "Board");
  const s = addSupply(p, { name: "Mains", voltage: 400, system: "3ph-n", conductors: [{ name: "L1" }, { name: "L2" }, { name: "L3" }, { name: "N" }] });
  const own = conductorsOf(p, s.id);
  const pan = own.map((d) => addSwitchedLine(p, d.id, { name: `PAN_${d.name}` }));
  const rail = (dist: string, y: number, x = 4, length = 130) => addElement(p, sheet.id, "rail", [x, y], { params: { dist, length } });
  const mains = own.map((d, i) => rail(d.id, 1 + 2 * i, 4, 130));
  const rails = pan.map((d, i) => rail(d.id, 12 + 3 * i));
  const sw = addElement(p, sheet.id, "isolator", [8, 7], { params: { poles: 4 } });
  mains.forEach((r, i) => connect(p, sheet.id, [r.id, String(10 + i)], [sw.id, String(2 * i + 1)]));
  rails.forEach((r, i) => connect(p, sheet.id, [sw.id, String(2 * i + 2)], [r.id, String(6 + i)]));
  addProjectDevice(p, { name: "Pan", maker: "", part: "", kind: "assembly", ...panSize(PAN_START), pan: PAN_START });
  const c1 = panelPlates(p)[0]!;
  const asm = addAssembly(p, c1.id, [400, 400]);
  let x = 20;
  /** A breaker wired off the pan's rails (0 to 2 its lines, 3 its neutral), each pole in turn. */
  const breaker = (on: (number | null)[], fn = "breaker") => {
    const el = addElement(p, sheet.id, "isolator", [(x += 12), 40], { params: { function: fn, poles: on.length } });
    on.forEach((r, i) => r !== null && connect(p, sheet.id, [rails[r]!.id, String(x + 3 * i - 4)], [el.id, String(2 * i + 1)]));
    return el;
  };
  const give = (el: Element, way: number, line: number) => (setPanWay(p, el.id, `${asm.id}:${way}:${line}`), syncDoorDevices(p));
  const itemOf = (el: Element) => c1.gaItems!.find((q) => q.refs?.includes(el.id));
  const offered = (el: Element) => panWayChoices(p, el).map((c) => c.name.replace(/^PAN1 /, ""));
  const says = () => checkProject(p).map((f) => f.message);
  return { p, sheet, own, pan, rails, mains, sw, asm, c1, breaker, give, itemOf, offered, says, rail };
}

describe("v0.9 E277: a breaker's way on a pan assembly, set in Draft", () => {
  test("its incomer is marked in Draft: the pan's lines are what it switches onto, Panel puts it in the slot, and Check says till then", () => {
    const { p, sw, asm, itemOf, says, pan } = board();
    expect(says()).toContain("Backplate: nothing feeds PAN1's lines: in Draft, give the device that switches its supply onto them Pan incomer PAN1");
    expect(panLines(p, asm).size).toBe(0);
    setPanIncomer(p, sw.id, asm.id);
    expect([...panLines(p, asm)].sort((a, b) => a[1] - b[1])).toEqual([[pan[3]!.id, -1], [pan[0]!.id, 0], [pan[1]!.id, 1], [pan[2]!.id, 2]]);
    expect(says().some((m) => m.includes("nothing feeds"))).toBe(false);
    const it = itemOf(sw)!;
    expect(it.upright).toBeFalsy();
    expect(panSeats(p).find((s) => s.it.id === it.id)!.seat.slot).toBe(true);
    // None takes it out again, back to Place parts.
    setPanIncomer(p, sw.id, null);
    expect(itemOf(sw)).toBeUndefined();
  });
  test("a pan has one incomer: a second's refused, and two in a file are an error; a strip's terminals marked together are one", () => {
    const { p, sheet, sw, asm, mains, says } = board();
    setPanIncomer(p, sw.id, asm.id);
    const other = addElement(p, sheet.id, "isolator", [60, 7], { params: { poles: 3 } });
    other.tag = "Q9";
    sw.tag = "Q1";
    expect(() => setPanIncomer(p, other.id, asm.id)).toThrow("PAN1's incomer is Q1 already");
    other.params.panIncomer = asm.id;
    expect(says()).toContain("Backplate: PAN1's lines are fed by 2 incomers, Q1 and Q9: one feeds them");
    delete other.params.panIncomer;
    setPanIncomer(p, sw.id, null);
    const ts = [0, 1, 2].map((i) => addElement(p, sheet.id, "terminal", [80 + 3 * i, 7], { params: { strip: "X9" } }));
    ts.forEach((t, i) => connect(p, sheet.id, [mains[i]!.id, String(30 + i)], [t.id, "1"]));
    for (const t of ts) setPanIncomer(p, t.id, asm.id);
    expect(panFeeders(p, asm)).toHaveLength(1);
    expect(panOf(p, asm).incomer).toBe("terminals");
    expect(says().some((m) => m.includes("incomers"))).toBe(false);
  });
  test("only what could switch a supply onto its lines is its incomer: a switch disconnector, a moulded-case breaker or terminals; the slot follows its device", () => {
    const { p, sheet, sw, asm, breaker } = board();
    const mcb = breaker([0]);
    expect(() => setPanIncomer(p, mcb.id, asm.id)).toThrow("can't be a pan's incomer");
    sw.device = addProjectDevice(p, { name: "Block", maker: "", part: "", kind: "isolator", style: "block", w: 140, h: 136, d: 96, poles: 4 }).id;
    setPanIncomer(p, sw.id, asm.id);
    expect(panOf(p, asm)).toMatchObject({ incomer: "block", incomerPoles: 4, incomerW: 140, incomerH: 136 });
    setPanIncomer(p, sw.id, null);
    const mccb = addElement(p, sheet.id, "isolator", [70, 7], { params: { poles: 3, function: "breaker" } });
    mccb.device = addProjectDevice(p, { name: "MCCB", maker: "", part: "", kind: "mcb", style: "mccb", w: 76, h: 130, d: 70, poles: 3 }).id;
    setPanIncomer(p, mccb.id, asm.id);
    expect(panOf(p, asm)).toMatchObject({ incomer: "block", incomerPoles: 3, incomerW: 76, incomerH: 130 });
  });
  test("Pan way offers only that pan's free ways on the lines it's wired from; Panel puts it there by itself, and Not set takes it off", () => {
    const { p, sw, asm, breaker, give, itemOf, offered } = board();
    const one = breaker([1]);
    // No incomer, no lines: nothing's offered.
    expect(offered(one)).toEqual([]);
    setPanIncomer(p, sw.id, asm.id);
    expect(offered(one)).toEqual(["1L2", "2L2", "3L2", "4L2", "5L2", "6L2", "7L2", "8L2"]);
    const tp = breaker([0, 1, 2]);
    expect(offered(tp)).toEqual(["1TP", "2TP", "3TP", "4TP", "5TP", "6TP", "7TP", "8TP"]);
    give(one, 1, 1);
    expect(itemOf(one)!.upright).toBe(true);
    expect(panWays(p).get(one.id)).toMatchObject({ name: "1L2", hole: 2 });
    // Its way's poles taken, a three-pole one isn't offered way 1.
    expect(offered(tp)[0]).toBe("2TP");
    expect(() => setPanWay(p, tp.id, `${asm.id}:1:0`)).toThrow("only a free way on the lines it's wired from");
    setPanWay(p, one.id, null);
    expect(itemOf(one)).toBeUndefined();
    expect(one.params.panWay).toBeUndefined();
  });
  test("only what's wired straight to the pan's lines: an MCB on a rail fed from a pan's breaker is downstream, not on it", () => {
    const { p, sheet, sw, asm, own, rails, breaker, rail, offered, says } = board();
    setPanIncomer(p, sw.id, asm.id);
    const feeder = breaker([0]);
    feeder.tag = "F1";
    const sub = addSwitchedLine(p, own[0]!.id, { name: "SUB_L1" });
    const r = rail(sub.id, 60, 4, 60);
    connect(p, sheet.id, [feeder.id, "2"], [r.id, "10"]);
    const down = addElement(p, sheet.id, "isolator", [30, 70], { params: { poles: 1, function: "breaker" } });
    connect(p, sheet.id, [r.id, "30"], [down.id, "1"]);
    expect(panFeeding(p, down)).toBeNull();
    expect(offered(down)).toEqual([]);
    // Through a terminal is straight; through a fuse isn't.
    const t = addElement(p, sheet.id, "terminal", [50, 20]);
    const via = addElement(p, sheet.id, "isolator", [54, 30], { params: { poles: 1, function: "breaker" } });
    connect(p, sheet.id, [rails[2]!.id, "50"], [t.id, "1"]);
    connect(p, sheet.id, [t.id, "2"], [via.id, "1"]);
    expect(offered(via)[0]).toBe("1L3");
    expect(says().filter((m) => m.includes("has no Pan way")).length).toBe(2);
  });
  test("one no way takes is offered none and its Properties and Check say why: four poles, a moulded-case breaker, or its neutral's pole on a line", () => {
    const { p, sw, asm, breaker, offered, says } = board();
    setPanIncomer(p, sw.id, asm.id);
    const four = breaker([0, 1, 2, 3], "rcd");
    four.tag = "F4";
    expect(offered(four)).toEqual([]);
    expect(panWayFit(p, four)).toMatchObject({ why: "it has 4 poles, and a way is three poles" });
    expect(says()).toContain("Sheet 2: F4 is wired straight to PAN1's lines, and no way takes it: it has 4 poles, and a way is three poles");
    const mccb = breaker([0, 1, 2]);
    mccb.device = addProjectDevice(p, { name: "MCCB", maker: "", part: "", kind: "mcb", style: "mccb", w: 76, h: 130, d: 70, poles: 3 }).id;
    expect(panWayFit(p, mccb)).toMatchObject({ why: "it's a moulded-case breaker, and a pan's ways take modular ones" });
    const wide = breaker([1, 3], "rcd");
    wide.device = addProjectDevice(p, { name: "RCBO 2M", maker: "", part: "", kind: "mcb", w: 36, h: 90, d: 70, poles: 2 }).id;
    expect(panWayFit(p, wide)).toMatchObject({ why: "it's wired from L2 and the neutral, and 2 modules wide, so its neutral's pole would be on a line" });
    // One module, its neutral through it: its line's poles.
    const rcbo = breaker([1, 3], "rcd");
    expect(offered(rcbo)[0]).toBe("1L2");
    // Said in amber on its *Pan way* row (v0.9 E414: the grid's), its ⓘ the why.
    expect(readFileSync("src/web/components/Props.svelte", "utf8")).toContain("...(fit && \"why\" in fit && !mine ? { hint: `No way of ${panName(fit.asm)} takes it: ${fit.why}.`, warn: true }");
  });
  test("Panel only follows: on a pan, it's neither dragged off, nor deleted by itself, nor put down there by hand", () => {
    const { p, c1, sw, asm, breaker, give, itemOf } = board();
    setPanIncomer(p, sw.id, asm.id);
    const one = breaker([0]);
    give(one, 3, 0);
    const it = itemOf(one)!;
    expect(() => dropGaDevice(p, c1.id, it.id, { x: it.x, y: it.y + 72 })).toThrow("way is set in Draft (Pan way in its Properties): Panel follows it");
    expect(() => moveGaItems(p, c1.id, [it.id], [0, 18])).toThrow("set in Draft");
    expect(() => deleteGaItems(p, c1.id, [it.id])).toThrow("Not set takes it off the pan");
    expect(() => deleteGaItems(p, c1.id, [itemOf(sw)!.id])).toThrow("None takes it off");
    // Moved with its pan, it stays on its way.
    moveGaItems(p, c1.id, [asm.id, it.id, itemOf(sw)!.id], [-50, 40]);
    syncDoorDevices(p);
    expect(panWays(p).get(one.id)!.name).toBe("3L1");
    expect(panSeats(p).find((s) => s.it.id === it.id)!.seat.pole).toMatchObject({ way: 3, line: 0 });
  });
  test("the entry's case: six drawn off it and set; one rewired from L1 to L2 is said, and one drawn off another supply but given a way", () => {
    const { p, sheet, sw, asm, rails, breaker, give, says, mains } = board();
    setPanIncomer(p, sw.id, asm.id);
    const six = [breaker([0]), breaker([1]), breaker([2]), breaker([0, 1, 2]), breaker([0]), breaker([0, 1, 2])];
    six.forEach((el, i) => (el.tag = `F${i + 1}`));
    for (const [el, way, line] of [[six[0]!, 1, 0], [six[1]!, 1, 1], [six[2]!, 1, 2], [six[3]!, 2, 0], [six[4]!, 3, 0], [six[5]!, 4, 0]] as const) give(el, way, line);
    expect([...panWays(p).values()].map((w) => w.name).sort()).toEqual(["1L1", "1L2", "1L3", "2TP", "3L1", "4TP"]);
    expect(says().filter((m) => m.includes("PAN1"))).toEqual([]);
    // F5 rewired from PAN_L1 to PAN_L2: its way's line isn't its own any more (CK-128).
    const f5 = six[4]!;
    const page = p.pages.find((x) => x.id === sheet.id)!;
    page.segments = page.segments.filter((w) => w.from[0] !== f5.id && w.to[0] !== f5.id);
    refreshConductors(p);
    connect(p, sheet.id, [rails[1]!.id, "70"], [f5.id, "1"]);
    expect(says()).toContain("Backplate: F5 is drawn on L2, and on PAN1 it's on 3L1");
    // F7 drawn off the supply's own L1, not the pan's, and given a way as a file could have it (CK-139).
    const f7 = addElement(p, sheet.id, "isolator", [120, 40], { params: { poles: 1, function: "breaker" } });
    f7.tag = "F7";
    connect(p, sheet.id, [mains[0]!.id, "18"], [f7.id, "1"]);
    expect(panWayChoices(p, f7)).toEqual([]);
    setPanWay(p, f7.id, `${asm.id}:5:0`, { force: true });
    expect(says()).toContain("Sheet 2: F7 is given PAN1 5L1, and isn't wired straight to its lines: set its Pan way again, or Not set");
    // A breaker wired straight to it with none (CK-140).
    const f8 = breaker([2]);
    f8.tag = "F8";
    expect(says()).toContain("Sheet 2: F8 is wired straight to PAN1's lines and has no Pan way: set it in its Properties, in Draft");
  });
  test("one thing on a pan at a time: given a way, it's no incomer; marked its incomer, it's on no way", () => {
    const { p, sheet, asm, mains } = board();
    const q = addElement(p, sheet.id, "isolator", [90, 7], { params: { poles: 3 } });
    mains.slice(0, 3).forEach((r, i) => connect(p, sheet.id, [r.id, String(40 + i)], [q.id, String(2 * i + 1)]));
    setPanIncomer(p, q.id, asm.id);
    q.params.panWay = `${asm.id}:1:0`;
    setPanIncomer(p, q.id, asm.id);
    expect(q.params.panWay).toBeUndefined();
    expect(parsePanWay(`${asm.id}:2:1`)).toEqual({ asm: asm.id, way: 2, line: 1 });
  });
  test("KS-01: its switch is PAN1's incomer and its breakers' ways are set, as they stood; OFF SUPPLY is said; the format moves on", () => {
    const { project: p, parts } = buildKs01(null);
    const ways = panWays(p);
    expect([parts.panLights, parts.panHeater, parts.panSocket2, parts.panFanWay, parts.panPumpWay, parts.wrongLine, parts.offPan].map((el) => ways.get(el!.id)?.name)).toEqual(["1L1", "1L2", "1L3", "2TP", "5TP", "3L2", "4L1"]);
    expect(checkProject(p).filter((f) => f.message.includes("isn't wired straight")).map((f) => f.message.replace(/F\d+-\d+/, "F#"))).toEqual(["Sheet 37: F# is given PAN1 4L1, and isn't wired straight to its lines: set its Pan way again, or Not set"]);
    // 121 in PR 6, and on since.
    expect(FORMAT_VERSION).toBeGreaterThanOrEqual(121);
  });
});
