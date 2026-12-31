import { describe, expect, test } from "bun:test";
import { addController, addModule } from "./controllers";
import { addDesignPlant, addDesignPoint, allocate } from "./design";
import { applyDrop, dropPlan } from "./dropplan";
import { newProject, type PointForm } from "./model";
import { addPlant, updatePlant } from "./ops";

/** A controller with a universal module of 4 and a digital output module of 4, and plant to put on them. */
const made = () => {
  const p = newProject("t");
  const c = addController(p, "Panel controller");
  const u = addModule(p, c.id, { type: "uio", channels: 4 } as never);
  const d = addModule(p, c.id, { type: "do", channels: 4 } as never);
  const add = (tag: string, form: PointForm) => {
    const it = addDesignPlant(p, "");
    updatePlant(p, it.id, { tag });
    addDesignPoint(p, it.id, { name: "P", form });
    return { plant: it.id, point: "P" };
  };
  const on = (x: { plant: string }) => p.plant.find((y) => y.id === x.plant)!.points![0]!.channel;
  return { p, c, u, d, add, on };
};
describe("v0.9 E730: points dropped in Controller", () => {
  test("the modules made for it have their channels", () => {
    const { u, d } = made();
    expect([u.points?.length, d.points?.length]).toEqual([4, 4]);
  });
  test("one on a free channel, refused with why where it can't be", () => {
    const { p, u, d, add, on } = made();
    const t = add("TT-01", "analogue-out");
    const [u1, d1] = [u.points![0]!.name, d.points![0]!.name];
    expect(dropPlan(p, [t], { kind: "channel", module: d.id, point: d1 }).ok).toBe(false);
    expect(dropPlan(p, [t], { kind: "channel", module: d.id, point: d1 }).says).toBe(`${d1} takes a DO, not an AI`);
    const plan = dropPlan(p, [t], { kind: "channel", module: u.id, point: u1 });
    expect(plan.ok).toBe(true);
    applyDrop(p, plan);
    expect(on(t)).toEqual({ module: u.id, point: u1 });
  });
  test("two on channels change places; from Unallocated, what's there comes off", () => {
    const { p, u, add, on } = made();
    const [a, b, c] = [add("TT-01", "analogue-out"), add("TT-02", "analogue-out"), add("TT-03", "analogue-out")];
    const [u1, u2] = u.points!.map((q) => q.name);
    allocate(p, a.plant, "P", { module: u.id, point: u1! });
    allocate(p, b.plant, "P", { module: u.id, point: u2! });
    const swap = dropPlan(p, [a], { kind: "channel", module: u.id, point: u2! });
    expect(swap.says).toBe("TT-01 P and TT-02 P change places");
    applyDrop(p, swap);
    expect([on(a)?.point, on(b)?.point]).toEqual([u2!, u1!]);
    const over = dropPlan(p, [c], { kind: "channel", module: u.id, point: u1! });
    expect(over.says).toEndWith("TT-02 P comes off it");
    applyDrop(p, over);
    expect([on(c)?.point, on(b)]).toEqual([u1!, undefined]);
  });
  test("several fill on from there, taken ones passed over; what nothing after it takes stays", () => {
    const { p, u, add, on } = made();
    const four = ["TT-01", "TT-02", "TT-03", "TT-04"].map((t) => add(t, "analogue-out"));
    const names = u.points!.map((q) => q.name);
    allocate(p, four[0]!.plant, "P", { module: u.id, point: names[2]! });
    const plan = dropPlan(p, four.slice(1), { kind: "channel", module: u.id, point: names[1]! });
    expect(plan.lands.map((l) => l.to!.point)).toEqual([names[1]!, names[3]!]);
    expect(plan.left.length).toBe(1);
    applyDrop(p, plan);
    expect(on(four[3]!)).toBeUndefined();
    // A block moved down one: the channels it leaves are its own to land on.
    const down = dropPlan(p, [four[1]!, four[0]!], { kind: "channel", module: u.id, point: names[2]! });
    expect(down.lands.map((l) => l.to!.point)).toEqual([names[2]!]);
  });
  test("what's over goes on to the next module that takes it, each kind to its own", () => {
    const { p, c, u, d, add, on } = made();
    const u2 = addModule(p, c.id, { type: "uio", channels: 4 } as never);
    const [un, u2n, dn] = [u, u2, d].map((m) => m.points!.map((q) => q.name)) as [string[], string[], string[]];
    const five = ["TT-01", "TT-02", "TT-03", "TT-04", "TT-05"].map((t) => add(t, "analogue-out"));
    const plan = dropPlan(p, five, { kind: "channel", module: u.id, point: un[1]! });
    expect(plan.lands.map((l) => [l.to!.module, l.to!.point])).toEqual([[u.id, un[1]!], [u.id, un[2]!], [u.id, un[3]!], [u2.id, u2n[0]!], [u2.id, u2n[1]!]]);
    expect(plan.left).toEqual([]);
    expect(plan.says).toBe(`3 on slot 1, ${un[1]} to ${un[3]}, then 2 on slot 3, ${u2n[0]} to ${u2n[1]}`);
    applyDrop(p, plan);
    // An enable among sensors goes on past to the first that takes one; the sensor after it stays with the sensors.
    applyDrop(p, dropPlan(p, five, { kind: "off" }));
    const [e, t] = [add("EF-01", "dry-in"), add("TT-06", "analogue-out")];
    for (const n of un.slice(0, 3)) allocate(p, add(`X-${n}`, "analogue-out").plant, "P", { module: u.id, point: n });
    const mixed = dropPlan(p, [five[0]!, e, t], { kind: "module", module: u.id });
    expect(mixed.lands.map((l) => [l.to!.module, l.to!.point])).toEqual([[u.id, un[3]!], [d.id, dn[0]!], [u2.id, u2n[0]!]]);
    // Dropped where none of them can be, it's refused.
    expect(dropPlan(p, [five[0]!, t], { kind: "module", module: d.id }).ok).toBe(false);
    expect(on(five[0]!)).toBeUndefined();
  });
  test("on a module, each the first that takes it; on the controller, as Suggest; off", () => {
    const { p, c, u, d, add, on } = made();
    const [t, e] = [add("TT-01", "analogue-out"), add("EF-01", "dry-in")];
    const plan = dropPlan(p, [t, e], { kind: "module", module: d.id });
    expect([plan.lands.length, plan.left.length]).toEqual([1, 1]);
    const all = dropPlan(p, [t, e], { kind: "controller", controller: c.id });
    applyDrop(p, all);
    expect([on(t)?.module, on(e)?.module]).toEqual([u.id, d.id]);
    applyDrop(p, dropPlan(p, [t, e], { kind: "off" }));
    expect([on(t), on(e)]).toEqual([undefined, undefined]);
  });
});

describe("E730: put in between, the rest moving down (30 Dec 2026, 14:05)", () => {
  test("two in at the top, the two there move down past them; nothing past the gap moves", () => {
    const p = newProject("t");
    const c = addController(p, "x");
    const a = addModule(p, c.id, { type: "uio", channels: 8 });
    const b = addModule(p, c.id, { type: "uio", channels: 8 });
    const pts = ["A", "B", "C", "X", "Y"].map((tag) => { const it = addPlant(p, tag, ""); addDesignPoint(p, it.id, { name: "T", form: "analogue-out" }); return it; });
    const on = (i: number, m: string, ch: string) => allocate(p, pts[i]!.id, "T", { module: m, point: ch });
    on(0, a.id, "IO1"); on(1, a.id, "IO2"); on(2, a.id, "IO5");
    const lot = [pts[3]!, pts[4]!].map((x) => ({ plant: x.id, point: "T" }));
    const plan = dropPlan(p, lot, { kind: "insert", module: a.id, point: "IO1" });
    expect(plan.ok).toBe(true);
    expect(plan.says).toBe("2 points in at slot 1, IO1 to IO2, 2 below move down");
    applyDrop(p, plan);
    expect(pts.map((x) => x.points![0]!.channel!.point)).toEqual(["IO3", "IO4", "IO5", "IO1", "IO2"]);
    // One already on it, moved up: those between close up behind it.
    applyDrop(p, dropPlan(p, [{ plant: pts[2]!.id, point: "T" }], { kind: "insert", module: a.id, point: "IO1" }));
    expect(pts.map((x) => x.points![0]!.channel!.point)).toEqual(["IO4", "IO5", "IO1", "IO2", "IO3"]);
    // Full from there, the last goes on to the next module.
    for (let i = 6; i <= 8; i++) { const it = addPlant(p, `Z${i}`, ""); addDesignPoint(p, it.id, { name: "T", form: "analogue-out" }); allocate(p, it.id, "T", { module: a.id, point: `IO${i}` }); }
    const n = addPlant(p, "N", ""); addDesignPoint(p, n.id, { name: "T", form: "analogue-out" });
    applyDrop(p, dropPlan(p, [{ plant: n.id, point: "T" }], { kind: "insert", module: a.id, point: "IO7" }));
    expect(p.plant.find((x) => x.tag === "Z8")!.points![0]!.channel).toEqual({ module: b.id, point: "IO1" });
  });
});
