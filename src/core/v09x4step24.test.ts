/** v0.9.x4 step 24: E161, a switched neutral; E162, a conductor's *Number by terminal*. */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { buildKs01 } from "../bench/ks01";
import { checkProject } from "./checks";
import { refreshConductors } from "./conductors";
import { newProject, type Element, type Project, type SupplySystem } from "./model";
import { addElement, addSupply, addSwitchedLine, conductorLabel, conductorsOf, connect, nextSwitchedFrom, setSwitchedFrom, switchableFrom, updateDistribution, updateSupply } from "./ops";
import { renumber } from "./renumber";
import { wireMarkers } from "./schedules";
import * as sim from "./sim";
import { switchings } from "./supplies";
import { parseProject } from "./validate";

const ks = buildKs01(null);

/** A board: the mains to its rails, an isolator of `poles` onto the pan's, a breaker and a lamp, its neutral through a terminal. */
function board(poles: 3 | 4) {
  const p = newProject("board");
  const pg = p.pages[0]!;
  const s = addSupply(p, { name: "Mains", voltage: 400, system: "3ph-n", conductors: [{ colour: "Bn" }, { colour: "Bk" }, { colour: "Gy" }, { colour: "Bu" }] });
  const own = conductorsOf(p, s.id);
  const pan = own.map((d) => addSwitchedLine(p, d.id, { name: `PAN_${d.name}` }));
  const add = (sym: string, x: number, y: number, params = {}) => addElement(p, pg.id, sym, [x, y], { params });
  const w = (a: Element, at: string, b: Element, bt: string) => connect(p, pg.id, [a.id, at], [b.id, bt]);
  const src = add("supply", 4, 2, { supply: s.id });
  const top = own.map((d, i) => add("rail", 6, 14 + 2 * i, { dist: d.id, length: 22 }));
  const bot = pan.map((d, i) => add("rail", 6, 36 + 2 * i, { dist: d.id, length: 60 }));
  ["L1", "L2", "L3", "N"].forEach((t, i) => w(src, t, top[i]!, String(1 + 3 * i)));
  const sw = add("isolator", 13, 25, { poles });
  for (let i = 0; i < poles; i++) {
    w(top[i]!, String(7 + 3 * i), sw, String(2 * i + 1));
    w(sw, String(2 * i + 2), bot[i]!, String(7 + 3 * i));
  }
  const feed = poles === 3 ? w(top[3]!, "20", bot[3]!, "20") : null;
  const q = add("isolator", 50, 50, { poles: 1, function: "breaker" });
  const lamp = add("lamp", 50, 60);
  const n = add("terminal", 58, 60, { strip: "X1" });
  w(bot[0]!, "44", q, "1");
  w(q, "2", lamp, "+V");
  w(lamp, "-V", n, "2");
  const drop = w(bot[3]!, "52", n, "1");
  renumber(p);
  refreshConductors(p);
  return { p, s, own, pan, sw, lamp, n, drop, feed };
}
const numberOf = (p: Project, seg: { conductor: string }) => p.conductors.find((c) => c.id === seg.conductor)!.number;
const says = (p: Project) => checkProject(p).map((f) => f.message);

describe("E161: a switched neutral", () => {
  test("a four-pole isolator's four, under the one supply, each from its own", () => {
    const { p, s, own, pan, sw } = board(4);
    expect(pan.map((d) => [d.name, d.role, d.from, d.supply])).toEqual(own.map((d) => [`PAN_${d.name}`, d.role, d.id, s.id]));
    expect(conductorLabel(p, pan[3]!)).toBe("Mains: PAN_N (switched from N)");
    expect(switchings(p).get(pan[3]!.id)).toMatchObject({ reached: true, straight: false, switches: [sw.id] });
    expect(says(p).filter((m) => /PAN_|joined to|fed from|returns to/.test(m))).toEqual([]);
  });
  test("opened, what's on it goes dead", () => {
    const { p, sw, lamp } = board(4);
    const c = sim.compile(p);
    const rest = sim.initialState(c);
    expect([!!rest.lamps[lamp.id], !!sim.toggle(c, rest, sw.id).lamps[lamp.id]].sort()).toEqual([false, true]);
  });
  test("fed straight from the supply's, by a three-pole isolator's board: nothing said; joined to nothing: said", () => {
    const { p, pan } = board(3);
    expect(switchings(p).get(pan[3]!.id)).toMatchObject({ reached: true, straight: true });
    expect(says(p).filter((m) => m.includes("PAN_N"))).toEqual([]);
    const pg = p.pages[0]!;
    const { feed } = { feed: pg.segments.find((s) => [s.from, s.to].every((r) => pg.elements.find((e) => e.id === r[0])?.symbol === "rail"))! };
    pg.segments = pg.segments.filter((s) => s.id !== feed.id);
    refreshConductors(p);
    expect(says(p)).toContain("Mains PAN_N comes from N, but nothing on the drawing joins them");
  });
  test("a neutral can be, and no other return; each new one on three phase starts from the next, on controls from its line", () => {
    const p = newProject("p");
    const of = (name: string, system: SupplySystem) => addSupply(p, { name, voltage: 24, system });
    const dc = of("DC", "dc");
    expect(switchableFrom(p, dc.id).map((d) => d.role)).toEqual(["dc+"]);
    expect(() => addSwitchedLine(p, conductorsOf(p, dc.id)[1]!.id)).toThrow("only a line or a neutral");
    const three = of("Three", "3ph-n");
    const roles = Array.from({ length: 5 }, () => {
      const from = nextSwitchedFrom(p, three.id)!;
      addSwitchedLine(p, from.id);
      return from.role;
    });
    expect(roles).toEqual(["l1", "l2", "l3", "neutral", "l1"]);
    const ctl = of("Controls", "1ph");
    addSwitchedLine(p, nextSwitchedFrom(p, ctl.id)!.id);
    expect(nextSwitchedFrom(p, ctl.id)!.role).toBe("line");
    // Switched from a line or the neutral, its role is that one's.
    const x = addSwitchedLine(p, conductorsOf(p, ctl.id)[0]!.id);
    expect(setSwitchedFrom(p, x.id, conductorsOf(p, ctl.id)[1]!.id).role).toBe("neutral");
  });
  test("it goes with the neutral when the system changes to one with none, and it's kept by a save", () => {
    const { p, s, pan } = board(4);
    const back = parseProject(JSON.parse(JSON.stringify(p)));
    expect(back.distributions.find((d) => d.id === pan[3]!.id)).toMatchObject({ role: "neutral", from: pan[3]!.from });
    updateSupply(p, s.id, { system: "3ph" });
    expect(p.distributions.some((d) => d.id === pan[3]!.id)).toBe(false);
    expect(p.distributions.some((d) => d.id === pan[2]!.id)).toBe(true);
  });
});

describe("E162: Number by terminal", () => {
  test("off to start: the supply's number. Ticked: a wire to a terminal is the terminal's, the feed still its own", () => {
    const { p, pan, n, drop } = board(4);
    const pg = p.pages[0]!;
    const feed = pg.segments.find((s) => s.from[1] === "8")!;
    const tag = String(pan[3]!.tag);
    expect([numberOf(p, drop), numberOf(p, feed)]).toEqual([tag, tag]);
    // Its plain terminal numbered by its supply too, off (v0.9 E483).
    expect(n.tag).toBe(tag);
    updateDistribution(p, pan[3]!.id, { numberByTerminal: true });
    // Nothing renumbers by itself: the terminal and its wire keep the supply's number till Renumber gives the terminal
    // its own and the wire takes it (the terminal still saying the supply's, Check has nothing to say: v0.9 E483 ruled
    // no Check for it).
    expect(numberOf(p, drop)).toBe(tag);
    renumber(p);
    expect(n.tag).not.toBe(tag);
    expect([numberOf(p, drop), numberOf(p, feed)]).toEqual([n.tag, tag]);
    expect(says(p).some((m) => m.includes("Renumber to match"))).toBe(false);
    // Its markers agree, both ends, and its colour and size are still the supply's.
    const marks = wireMarkers(p).filter((m) => m.what === "wire" && m.text === n.tag);
    expect(marks.length).toBeGreaterThanOrEqual(2);
    expect(drop.colour).toBe("Bu");
    updateDistribution(p, pan[3]!.id, { numberByTerminal: false });
    renumber(p);
    expect(numberOf(p, drop)).toBe(tag);
    expect(pan[3]!.numberByTerminal).toBeUndefined();
  });
  test("still the one neutral to Simulate, and kept by a save", () => {
    const { p, pan, sw, lamp } = board(4);
    updateDistribution(p, pan[3]!.id, { numberByTerminal: true });
    renumber(p);
    const back = parseProject(JSON.parse(JSON.stringify(p)));
    expect(back.distributions.find((d) => d.id === pan[3]!.id)?.numberByTerminal).toBe(true);
    const c = sim.compile(back);
    const rest = sim.initialState(c);
    expect([!!rest.lamps[lamp.id], !!sim.toggle(c, rest, sw.id).lamps[lamp.id]].sort()).toEqual([false, true]);
  });
  test("KS-01 sheets 36 and 37: each neutral off PAN_N is its boundary terminal's, in the panel and the field", () => {
    const { project: p, parts } = ks;
    for (const t of [parts.panN1!, parts.panN2!]) {
      const on = p.pages.flatMap((pg) => pg.segments).filter((s) => [s.from[0], s.to[0]].includes(t.id));
      expect(on.length).toBe(2);
      expect(on.map((s) => numberOf(p, s))).toEqual([t.tag, t.tag]);
    }
    expect(p.distributions.filter((d) => d.numberByTerminal).map((d) => d.name)).toEqual(["PAN_N"]);
  });
});

test("the Supplies window has both", () => {
  const s = readFileSync("src/web/components/SuppliesDialog.svelte", "utf8");
  expect(s).toContain("Number by terminal</th>");
  expect(s).toContain("nextSwitchedFrom(editor.project, s.id)");
  expect(s).toContain("Fed straight from");
});
