/** v0.8.x5 step 1a: the linkage on operated blades (E96), a coil's double-click (E97). E99 and E105 are on KS-01. */
import { describe, expect, test } from "bun:test";
import { newProject, type Element, type ParamValue } from "./model";
import type { Vec } from "./geometry";
import { addElement, linkContact } from "./ops";
import { localGeometry, type Prim } from "./symbols";
import { linkedTarget } from "./xref";

function sheet() {
  const p = newProject("t");
  const pg = p.pages[0]!.id;
  const add = (s: string, x: number, y: number, params: Record<string, ParamValue> = {}) => addElement(p, pg, s, [x, y], { params });
  return { p, add };
}

type Line = Extract<Prim, { t: "line" }>;
/** A blade: a slanted line from its pivot at height 1 up to its free end. */
const blades = (prims: Prim[]) =>
  prims.filter((x): x is Line => x.t === "line" && !x.dash && x.pts.length === 2 && Math.abs(x.pts[0]![1] - 1) < 1e-9 && x.pts[1]![1] < -0.7 && x.pts[0]![0] !== x.pts[1]![0]);
const xAt = (b: Line, y: number) => {
  const [[x0, y0], [x1, y1]] = b.pts as [Vec, Vec];
  return x0 + ((x1 - x0) * (y - y0)) / (y1 - y0);
};
/** The linkage: the dashed line that runs along mid-height to the last blade. */
const linkage = (prims: Prim[]) =>
  prims.filter((x): x is Line => x.t === "line" && !!x.dash && x.pts.every((q) => Math.abs(q[1]) < 0.2)).sort((a, b) => Math.max(...b.pts.map((q) => q[0])) - Math.max(...a.pts.map((q) => q[0])))[0]!;

function meets(el: Element) {
  const prims = localGeometry(el, "").prims;
  const bs = blades(prims).sort((a, b) => a.pts[0]![0] - b.pts[0]![0]);
  const dash = linkage(prims);
  const end = dash.pts[dash.pts.length - 1]!;
  const start = dash.pts[0]!;
  return {
    last: Math.abs(xAt(bs[bs.length - 1]!, end[1]) - end[0]),
    first: Math.abs(xAt(bs[0]!, start[1]) - start[0]),
    // Every blade between crosses the line's span.
    across: bs.every((b) => xAt(b, end[1]) >= Math.min(start[0], end[0]) - 0.12 && xAt(b, end[1]) <= Math.max(start[0], end[0]) + 0.12),
  };
}

describe("v0.8 E96: the dashed linkage meets every blade, at rest or operated", () => {
  const cases: [string, string, Record<string, ParamValue>, boolean][] = [
    ["a three-pole breaker", "isolator", { function: "breaker", poles: 3 }, true],
    ["contactor main contacts with a NO and an NC auxiliary", "isolator", { function: "contactor", poles: 3, aux: 1, auxNc: 1 }, true],
    ["a rotary isolator with auxiliaries", "isolator", { function: "isolator", poles: 3, aux: 1, auxNc: 1 }, false],
    ["an RCD", "isolator", { function: "rcd", poles: 2 }, true],
    ["a two-pole push button, NO then NC", "pushbutton", { poles: 2, pole1: "no", pole2: "nc" }, false],
    ["a three-pole push button ending NO", "pushbutton", { poles: 3, pole1: "no", pole2: "nc", pole3: "no" }, false],
  ];
  for (const [what, symbol, params, fromFirst] of cases) {
    test(`${what}: from ${fromFirst ? "the first blade" : "the operator"} to the last, in both states`, () => {
      const { add } = sheet();
      const rest = add(symbol, 20, 20, params);
      const op = add(symbol, 40, 20, { ...params, __op: true });
      for (const el of [rest, op]) {
        const m = meets(el);
        expect(m.last).toBeLessThan(0.12);
        expect(m.across).toBe(true);
        if (fromFirst) expect(m.first).toBeLessThan(0.12);
      }
    });
  }

  test("a selector's poles, in each of its positions", () => {
    const { add } = sheet();
    const params = { positions: "2", poles: 3, pole1: "I", pole2: "nc-I", pole3: "I" };
    for (const pos of [null, 0, 1]) {
      const el = add("selector", 20, 20, pos === null ? params : { ...params, __pos: pos });
      const m = meets(el);
      expect(m.last).toBeLessThan(0.12);
      expect(m.across).toBe(true);
    }
  });

  test("at rest nothing moves: the linkage ends where it did", () => {
    const { add } = sheet();
    const b = add("isolator", 20, 20, { function: "breaker", poles: 3 });
    const d = linkage(localGeometry(b, "").prims);
    expect(d.pts.map((q) => q.map((v) => +v.toFixed(3)))).toEqual([
      [-0.55, 0],
      [5.45, 0],
    ]);
  });
});

describe("v0.8 E97: a coil's double-click goes nowhere; a contact's still goes to its coil", () => {
  test("coil, timer, contact and link ends", () => {
    const { p, add } = sheet();
    const coil = add("coil", 20, 20);
    const timer = add("coil", 40, 20, { type: "timer" });
    const k = add("contact", 60, 20);
    const t = add("contact", 70, 20);
    linkContact(p, k.id, coil.id);
    linkContact(p, t.id, timer.id);
    expect(linkedTarget(p, coil)).toBeNull();
    expect(linkedTarget(p, timer)).toBeNull();
    expect(linkedTarget(p, k)).toBe(coil.id);
    expect(linkedTarget(p, t)).toBe(timer.id);
  });
});

describe("v0.8 E98: what each terminal is missing, for its cross in Simulate", () => {
  test("a contact without its NO: both crossed, as the point can't simulate; Earth never; a terminal with no role says so", async () => {
    const { addPlant } = await import("./ops");
    const { p } = sheet();
    const it = addPlant(p, "", "Pump", ["1", "2", "E", "3", "4"], {
      prefix: "U",
      points: [
        { name: "Fault", form: "contact", pins: ["1", "2", "E"], roles: { "1": "common", "2": "common", E: "earth" } },
        { name: "Run", form: "contact", pins: ["3", "4"], roles: { "3": "common", "4": "line" } },
      ],
    });
    const { deadPins } = await import("./points");
    const dead = deadPins(it);
    expect(dead.get("1")).toMatch(/needs a Common, and a Normally open or a Normally closed/);
    expect(dead.get("2")).toMatch(/needs a Common/);
    expect(dead.has("E")).toBe(false);
    // A role the form hasn't is dropped when the point is made: 4 has none, and says so.
    expect(dead.get("4")).toMatch(/^4 has no role/);
    expect(dead.get("3")).toMatch(/needs a Common/);
  });
});
