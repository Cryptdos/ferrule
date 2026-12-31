/** v0.9 E756: parts cut from one sheet and pasted on another. What's drawn where changes, never what's wired to what. */
import { describe, expect, test } from "bun:test";
import { buildBms01 } from "../bench/bms01";
import { buildCp01 } from "../bench/cp01";
import { buildCp02 } from "../bench/cp02";
import { buildDb01 } from "../bench/db01";
import { buildKs01 } from "../bench/ks01";
import { checkProject } from "./checks";
import { netJoins } from "./conductors";
import { movedText, moveParts } from "./copy";
import { clone, newProject, type Element, type Page, type Project } from "./model";
import { addElement, addPage, addSupply, connect, setBoundary } from "./ops";
import { renumber } from "./renumber";
import { terminalPoint } from "./symbols";
import { UnionFind } from "./unionfind";
import { parseProject } from "./validate";
import { routeOf } from "./wires";

/** Each wired terminal of each part: its wire's number, and every other it's joined to, by wire, rail, earth or arrow. */
function wiring(p: Project): Map<string, string> {
  const uf = new UnionFind();
  const key = (r: readonly [string, string]) => `${r[0]}|${r[1]}`;
  for (const c of p.conductors) for (const r of c.terminals) uf.union(key(c.terminals[0]!), key(r));
  for (const j of netJoins(p)) uf.union(key(j.a), key(j.b));
  const drawn = new Map(p.pages.flatMap((pg) => pg.elements.map((e) => [e.id, e.symbol] as const)));
  const number = new Map(p.conductors.flatMap((c) => c.terminals.map((r) => [key(r), c.number] as const)));
  const out = new Map<string, string>();
  for (const g of uf.groups()) {
    const parts = g.filter((k) => !["rail", "earth", "link", "junction"].includes(drawn.get(k.split("|")[0]!)!)).sort();
    for (const k of parts) out.set(k, `${number.get(k)} with ${Bun.hash(parts.join())}`);
  }
  return out;
}
const same = (a: Map<string, string>, b: Map<string, string>) => expect([...b].sort()).toEqual([...a].sort());
/** Every wire's ends are on parts of its own sheet, where its route starts and stops. */
function sound(p: Project): void {
  for (const pg of p.pages) {
    const at = new Map(pg.elements.map((e) => [e.id, e]));
    for (const s of pg.segments) {
      const pts = routeOf(pg, s);
      for (const [[id, t], end] of [[s.from, pts[0]], [s.to, pts.at(-1)]] as const) {
        expect(at.has(id)).toBe(true);
        expect(terminalPoint(at.get(id)!, t)).toEqual(end!);
      }
    }
  }
  expect(() => parseProject(JSON.parse(JSON.stringify(p)))).not.toThrow();
}

/** 24 V and 0 V rails with two lamps between them, each by a contact; the first contact feeds a terminal too. */
function sheet() {
  const p = newProject("t");
  const a = p.pages[0]!;
  const b = addPage(p, "Next");
  const s = addSupply(p, { name: "24 V", voltage: 24, system: "dc" });
  const [plus, minus] = p.distributions.filter((d) => d.supply === s.id);
  const add = (symbol: string, x: number, y: number, params: Element["params"] = {}) => addElement(p, a.id, symbol, [x, y], { params });
  const [top, foot] = [add("rail", 10, 10, { length: 80, dist: plus!.id }), add("rail", 10, 70, { length: 80, dist: minus!.id })];
  const lamps = [20, 40].map((x) => {
    const [k, l] = [add("contact", x, 30), add("lamp", x, 50)];
    const on = terminalPoint(k, "13")![0] - 10;
    connect(p, a.id, [top.id, String(on)], [k.id, "13"]);
    connect(p, a.id, [k.id, "14"], [l.id, "+V"]);
    connect(p, a.id, [l.id, "-V"], [foot.id, String(terminalPoint(l, "-V")![0] - 10)]);
    return { k, l };
  });
  const x = add("terminal", 60, 40);
  connect(p, a.id, [lamps[0]!.k.id, "14"], [x.id, "1"]);
  renumber(p);
  return { p, a, b, top, foot, one: lamps[0]!, two: lamps[1]!, x, plus: plus!, minus: minus! };
}

describe("v0.9 E756: cut on one sheet, pasted on another", () => {
  test("the same parts, where they stood, on the same rails drawn there too, the rest on linked arrows", () => {
    const { p, a, b, top, one, two, x, plus, minus } = sheet();
    const was = wiring(p);
    const at = clone([one.k.pos, one.l.pos]);
    const m = moveParts(p, a.id, b.id, [one.k.id, one.l.id]);
    expect(b.elements.filter((e) => [one.k.id, one.l.id].includes(e.id)).map((e) => e.pos)).toEqual(at);
    expect(a.elements.some((e) => e.id === one.k.id || e.id === one.l.id)).toBe(false);
    expect([m.ids.sort(), m.rails, m.earths, m.links]).toEqual([[one.k.id, one.l.id].sort(), 2, 0, 1]);
    // Both rails, where they were and as long, on the same supply; the old ones stay, the second lamp on them.
    expect(b.elements.filter((e) => e.symbol === "rail").map((e) => [e.params.dist, e.pos, e.params.length])).toEqual([[plus.id, [10, 10], 80], [minus.id, [10, 70], 80]]);
    expect(a.segments.filter((s) => [s.from[0], s.to[0]].includes(top.id)).length).toBe(1);
    expect(a.elements.some((e) => e.id === two.k.id)).toBe(true);
    // The wire to the terminal: an arrow it leaves by where the contact was, and one it comes in at.
    const [here, over] = [a, b].map((pg) => pg.elements.find((e) => e.symbol === "link")!);
    expect([here!.links, over!.links, here!.params.source, over!.params.source]).toEqual([[over!.id], [here!.id], true, false]);
    expect(here!.pos).toEqual(terminalPoint(b.elements.find((e) => e.id === one.k.id)!, "14")!);
    expect(over!.pos).toEqual(terminalPoint(x, "1")!);
    same(was, wiring(p));
    sound(p);
    expect(movedText(m, a)).toBe("2 parts moved here from sheet 1, 2 rails drawn on both and 1 wire linked back to it");
  });
  test("a rail of that supply there already is the one they land on, wherever it's drawn", () => {
    const { p, a, b, one, x, plus } = sheet();
    const rail = addElement(p, b.id, "rail", [5, 6], { params: { length: 90, dist: plus.id } });
    const was = wiring(p);
    const m = moveParts(p, a.id, b.id, [one.k.id, one.l.id, x.id]);
    expect([m.rails, m.links]).toEqual([1, 0]);
    expect(b.elements.filter((e) => e.symbol === "rail" && e.params.dist === plus.id)).toEqual([rail]);
    expect(b.segments.some((s) => [s.from[0], s.to[0]].includes(rail.id))).toBe(true);
    same(was, wiring(p));
    sound(p);
  });
  test("a rail picked with others still on it is on both sheets; with none on it, it goes", () => {
    const r = sheet();
    const m = moveParts(r.p, r.a.id, r.b.id, [r.top.id, r.one.k.id]);
    expect([m.rails, r.a.elements.includes(r.top), r.b.elements.filter((e) => e.symbol === "rail").length]).toEqual([1, true, 1]);
    const all = sheet();
    const was = wiring(all.p);
    const n = moveParts(all.p, all.a.id, all.b.id, all.a.elements.map((e) => e.id));
    expect([n.rails, n.links, all.a.elements.length, all.a.segments.length]).toEqual([0, 0, 0, 0]);
    expect(all.b.elements).toContain(all.top);
    same(was, wiring(all.p));
    sound(all.p);
  });
  test("the panel's boundary goes with what's on it or below it, on to an empty sheet", () => {
    const { p, a, b, one, x } = sheet();
    setBoundary(p, a.id, 45);
    moveParts(p, a.id, b.id, [x.id]);
    expect(b.boundaryY).toBeNull();
    expect(moveParts(p, a.id, addPage(p, "Third").id, [one.l.id]).ids).toEqual([one.l.id]);
    expect(p.pages[2]!.boundaryY).toBe(45);
    expect(p.pages[2]!.elements.find((e) => e.id === one.l.id)!.zone).toBe("external");
  });
  test("refused where it can't go: the sheet it's on, one gone, a layout, and parts deleted since", () => {
    const { p, a, b, one } = sheet();
    expect(() => moveParts(p, a.id, a.id, [one.k.id])).toThrow("It's on this sheet already: open the sheet it's to go to, then paste");
    expect(() => moveParts(p, a.id, "gone", [one.k.id])).toThrow("That sheet is gone");
    expect(() => moveParts(p, a.id, b.id, ["gone"])).toThrow("What was cut is gone: pick it again");
  });
  // The examples' sheets (every one when it was written; one in four of a long example since): nothing's joined, or parted, by moving it.
  for (const [name, build] of [["CP-01", buildCp01], ["DB-01", buildDb01], ["CP-02", buildCp02], ["BMS-01", buildBms01], ["KS-01", buildKs01]] as const)
    test(`${name}: half of each sheet moved on to a new one, every wire as it was`, () => {
      const first = build(null).project;
      const pages = first.pages.filter((pg) => !pg.ga && !pg.surface && pg.segments.length);
      for (const { id } of pages) {
        const p = clone(first);
        const pg = p.pages.find((x) => x.id === id) as Page;
        const to = addPage(p, "New");
        const xs = pg.elements.map((e) => e.pos[0]).sort((m, n) => m - n);
        const mid = xs[xs.length >> 1]!;
        const ids = pg.elements.filter((e) => e.pos[0] < mid && e.symbol !== "junction").map((e) => e.id);
        const was = wiring(p);
        const n = p.pages.reduce((k, x) => k + x.elements.filter((e) => !["link", "junction", "rail", "earth"].includes(e.symbol)).length, 0);
        if (!ids.length || (first.pages.length > 12 && pg.number % 4)) continue;
        moveParts(p, id, to.id, ids);
        expect(p.pages.reduce((k, x) => k + x.elements.filter((e) => !["link", "junction", "rail", "earth"].includes(e.symbol)).length, 0)).toBe(n);
        same(was, wiring(p));
        sound(p);
      }
    }, 120000);
  test("a module and its points moved: what Check finds is what it found before", () => {
    const p = buildCp02(null).project;
    const pg = p.pages.find((x) => x.elements.some((e) => e.symbol === "plant-view" && e.params.pmod))!;
    // Said of the same things; only where they're drawn (*(18-3)*) may be said differently.
    const found = () => checkProject(p).map((f) => f.message.replace(/ ?\(\d+-\d+\)/g, "")).sort();
    const was = found();
    const to = addPage(p, "New");
    moveParts(p, pg.id, to.id, pg.elements.filter((e) => e.symbol !== "rail").map((e) => e.id));
    expect(found()).toEqual(was);
  }, 30000);
});
