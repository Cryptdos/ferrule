import { describe, expect, test } from "bun:test";
import { AvoidLib } from "libavoid-js";
import { buildBms01 } from "../bench/bms01";
import { buildCp01 } from "../bench/cp01";
import { buildCp02 } from "../bench/cp02";
import { buildDb01 } from "../bench/db01";
import { buildKs01 } from "../bench/ks01";
import type { Vec } from "./geometry";
import { newProject, type Element, type Page, type Segment } from "./model";
import { addElement, connect, linkContact, updateElement } from "./ops";
import { routePage } from "./routing";
import { localGeometry } from "./symbols";
import { contactTableAt } from "./xref";

/**
 * v0.9 E902: a wire never goes through a part it's wired to, and one just inside a coil's box is over clear of it. Both by
 * the router, on the wires it's routing, and no other wire moves.
 */
await AvoidLib.load();
const avoid = AvoidLib.getInstance();

const wire = (pg: Page, s: { id: string } | undefined) => pg.segments.find((x) => x.id === s!.id)!;
/** The terminals of a part that one straight run of a wire goes through. */
function through(pg: Page, seg: Segment): string[] {
  return [seg.from[0], seg.to[0]].flatMap((id) => {
    const el = pg.elements.find((e) => e.id === id)!;
    if (["rail", "busbar", "junction", "terminal", "plant-view", "link", "supply"].includes(el.symbol)) return [];
    const ts = localGeometry(el, "").terminals.map((t) => [el.pos[0] + t.at[0], el.pos[1] + t.at[1]] as Vec);
    return seg.points.slice(1).flatMap((q, i) => {
      const p = seg.points[i]!;
      const [k, o] = p[0] === q[0] ? ([0, 1] as const) : ([1, 0] as const);
      const on = ts.filter((t) => t[k] === p[k] && t[o] >= Math.min(p[o], q[o]) && t[o] <= Math.max(p[o], q[o]));
      return on.length > 1 ? [`${el.symbol} ${el.tag}`] : [];
    });
  });
}

describe("v0.9 E902: a contact fed from the far side is wired round, not through", () => {
  /** A contact over a rail, its top terminal wired to the rail; a part either side of it, or none. */
  const rig = (beside: number[] = []) => {
    const p = newProject("t");
    const pg = p.pages[0]!;
    const rail = addElement(p, pg.id, "rail", [6, 46], { params: { length: 40 } });
    const k = addElement(p, pg.id, "contact", [20, 36]);
    const s = connect(p, pg.id, [rail.id, "14"], [k.id, "13"]);
    for (const x of beside) addElement(p, pg.id, "contact", [20 + x, 36]);
    return { p, pg, s };
  };
  test("by itself, and with a part on one side or both", () => {
    for (const beside of [[], [-3], [3], [-3, 3]]) {
      const { pg, s } = rig(beside);
      routePage(avoid, pg);
      const pts = wire(pg, s).points;
      expect([beside, through(pg, wire(pg, s))]).toEqual([beside, []]);
      expect([pts[0], pts.at(-1)]).toEqual([[20, 46], [20, 34]]);
      // Square, and the same the next time.
      expect(pts.slice(1).every((q, i) => q[0] === pts[i]![0] || q[1] === pts[i]![1])).toBe(true);
      routePage(avoid, pg);
      expect(wire(pg, s).points).toEqual(pts);
    }
  });
  test("where it has no way by itself, what's wired to the part goes with it", () => {
    // Its foot wired to a lamp along and lower: the router took that wire round the other, on the contact's own line.
    const { p, pg, s } = rig();
    const lamp = addElement(p, pg.id, "lamp", [32, 52]);
    const k = pg.elements.find((e) => e.symbol === "contact")!;
    const foot = connect(p, pg.id, [k.id, "14"], [lamp.id, "+V"]);
    routePage(avoid, pg);
    for (const x of [s, foot]) expect(through(pg, wire(pg, x))).toEqual([]);
    expect(wire(pg, foot).points.at(-1)).toEqual([32, 50]);
  });
  test("no example has one: every wire of all five", () => {
    for (const p of [buildCp01(avoid).project, buildDb01(avoid).project, buildCp02(avoid).project, buildBms01(avoid).project, buildKs01(avoid).project])
      for (const pg of p.pages) for (const s of pg.segments) expect([pg.title, ...through(pg, s)]).toEqual([pg.title]);
  });
  test("one set by hand stays as it was set", () => {
    const { pg, s } = rig();
    const seg = wire(pg, s);
    seg.route = "manual";
    seg.points = [[20, 46], [20, 34]];
    routePage(avoid, pg);
    expect(seg.points).toEqual([[20, 46], [20, 34]]);
  });
});

describe("v0.9 E902: a wire just inside a coil's box is over clear of it, its contact table with it", () => {
  /** A coil under a 0 V rail, its foot wired back up to it; a contact of its, and a wire straight down `at` units right of it. */
  const rig = (o: { table?: boolean; at?: number } = {}) => {
    const p = newProject("t");
    const pg = p.pages[0]!;
    const zero = addElement(p, pg.id, "rail", [6, 40], { params: { length: 60 } });
    const coil = addElement(p, pg.id, "coil", [30, 48]);
    const s = connect(p, pg.id, [coil.id, "A2"], [zero.id, "24"]);
    if (o.table !== false) linkContact(p, addElement(p, pg.id, "contact", [54, 20]).id, coil.id);
    if (o.at) connect(p, pg.id, [zero.id, String(24 + o.at)], [addElement(p, pg.id, "contact", [30 + o.at, 56]).id, "13"]);
    routePage(avoid, pg);
    return { p, pg, coil, s, pts: wire(pg, s).points };
  };
  const tableX = (el: Element) => contactTableAt(el, localGeometry(el, "").body, 1)[0];
  test("straight, on the first grid line clear of the box; its table 0.3 past the wire", () => {
    const r = rig();
    expect(r.pts).toEqual([[30, 50], [30, 51], [33, 51], [33, 44], [30, 44], [30, 40]]);
    expect(tableX(r.coil)).toBeCloseTo(3.3, 6);
    // The same each time it's routed, and the table's own, not a place it was dragged to.
    routePage(avoid, r.pg);
    expect(wire(r.pg, r.s).points).toEqual(r.pts);
    expect(r.coil.params.xrefDx).toBeUndefined();
  });
  test("a coil with no contact has no table to move", () => {
    const r = rig({ table: false });
    expect(r.pts[2]).toEqual([33, 51]);
    expect(r.coil.params.xrefOver).toBeUndefined();
  });
  test("no room, a wire where it would go: it stays as it was routed, and the table where it was", () => {
    const r = rig({ at: 3 });
    expect(r.pts[2]![0]).toBe(32);
    expect(r.coil.params.xrefOver).toBeUndefined();
  });
  test("its table dragged there by hand isn't moved, so the wire isn't either", () => {
    const r = rig();
    updateElement(r.p, r.pg.id, r.coil.id, { params: { xrefDx: 2.7 } });
    routePage(avoid, r.pg);
    expect(wire(r.pg, r.s).points[2]![0]).toBe(32);
    expect(r.coil.params).toMatchObject({ xrefDx: 2.7 });
    expect(r.coil.params.xrefOver).toBeUndefined();
    // Dragged well clear, there's room.
    updateElement(r.p, r.pg.id, r.coil.id, { params: { xrefDx: 6 } });
    routePage(avoid, r.pg);
    expect(wire(r.pg, r.s).points[2]![0]).toBe(33);
  });
  test("the wire gone, the table's back beside the coil", () => {
    const r = rig();
    expect(r.coil.params.xrefOver).toBe(true);
    r.pg.segments = [];
    connect(r.p, r.pg.id, [r.coil.id, "A1"], [r.pg.elements.find((e) => e.symbol === "rail")!.id, "24"]);
    routePage(avoid, r.pg);
    expect(r.coil.params.xrefOver).toBeUndefined();
  });
  test("one set by hand stays just where it was set", () => {
    const r = rig();
    const seg = wire(r.pg, r.s);
    seg.route = "manual";
    seg.points = [[30, 50], [30, 51], [32, 51], [32, 44], [30, 44], [30, 40]];
    routePage(avoid, r.pg);
    expect(seg.points[2]).toEqual([32, 51]);
  });
  test("CP-02's sheet 29, its four relays and its one contact; nothing else on it", () => {
    const { project: p } = buildCp02(avoid);
    const pg = p.pages[28]!;
    const coils = pg.elements.filter((e) => e.symbol === "coil");
    expect(coils.filter((e) => e.params.xrefOver === true)).toHaveLength(4);
    for (const c of coils) {
      const b = localGeometry(c, "").body;
      for (const s of pg.segments)
        for (let i = 1; i < s.points.length; i++) {
          const [a, q] = [s.points[i - 1]!, s.points[i]!];
          const inside = a[0] === q[0] && a[0] !== c.pos[0] && a[0] > c.pos[0] + b.x && a[0] < c.pos[0] + b.x + b.w && Math.min(a[1], q[1]) < c.pos[1] + b.y + b.h && Math.max(a[1], q[1]) > c.pos[1] + b.y;
          expect([c.tag, inside]).toEqual([c.tag, false]);
        }
    }
  });
});

describe("v0.9 E902 on KS-01's sheet 50", () => {
  const own = (pg: Page, el: Element, t: string) => pg.segments.find((s) => (s.from[0] === el.id && s.from[1] === t) || (s.to[0] === el.id && s.to[1] === t))!;
  test("CLEAR's wire is clear of its box, its table over; TIGHT's has no room; the contact's fed round", () => {
    const { sheets, parts } = buildKs01(avoid);
    const pg = sheets.wires;
    expect(pg.title).toBe("Wires");
    const [clear, tight, round] = [parts.wireClear!, parts.wireTight!, parts.wireRound!];
    expect(Math.max(...own(pg, clear, "A2").points.map((x) => x[0]))).toBe(clear.pos[0] + 3);
    expect(clear.params.xrefOver).toBe(true);
    expect(Math.max(...own(pg, tight, "A2").points.map((x) => x[0]))).toBe(tight.pos[0] + 2);
    expect(through(pg, own(pg, round, "13"))).toEqual([]);
  });
});
