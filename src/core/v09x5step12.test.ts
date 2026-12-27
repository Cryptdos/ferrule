/** v0.9.x5 step 12: the doors' locks (E191, and by its height since E262, and the key it takes). */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { panelData, type PanelSet } from "./annotations";
import { LOCK_KEYS, lockKey, lockModel, lockSaid } from "./doorlock";
import { DOOR_FRAME, panelFront } from "./ga";
import { newProject, type Project } from "./model";
import { doorFrameModel, doorFurniture, locksAt } from "./models3d";
import { buildKs01 } from "../bench/ks01";
import { ensurePanel, setPanelData, setPanelSize, splitDoor } from "./ops";
import { panel3d } from "./panel3d";
import { billOfMaterials } from "./schedules";
import { bounds, type Solid } from "./solids";

const read = (f: string) => readFileSync(new URL(`../${f}`, import.meta.url), "utf8");
const rods = (s: readonly Solid[]) => s.flatMap((x) => (x.t === "turned" && x.axis === "y" && x.m === "steel" && Math.max(...x.prof.map((p) => p[0])) === 4.5 && Math.max(...x.prof.map((p) => p[1])) - Math.min(...x.prof.map((p) => p[1])) > 80 ? [x] : []));
const guides = (s: readonly Solid[]) => s.flatMap((x) => (x.t === "box" && x.x[1] - x.x[0] === 18 && x.y[1] - x.y[0] === 14 ? [x] : []));
const latch = (s: readonly Solid[]) => s.flatMap((x) => (x.t === "box" && x.x[1] - x.x[0] === 30 ? [x] : []));
const door = (w: number, h: number, hinge: "left" | "right" = "left") => doorFurniture({ w, h, t: 2, hinge }, true);
// The *Lock* row's one value (v0.9 E537), ticked for the table named.
const say = (p: Project, value: string, set: PanelSet = "panel") => setPanelData(p, panelData(p).map((r) => (r.key === "lock" ? { ...r, [set]: true, value } : r)));

describe("v0.9 E191, E262: a door's locks go by its height", () => {
  const cases = (f: (w: number, h: number, hinge: "left" | "right") => void) => {
    for (const [w, h] of [[300, 400], [500, 500], [600, 800], [800, 1000], [800, 2000]] as const) for (const hinge of ["left", "right"] as const) f(w, h, hinge);
  };
  test("one halfway down under 600; two, 150 in from its top and its foot, to 1000; one halfway from there", () => {
    expect([400, 599, 600, 800, 999, 1000, 1200].map(locksAt)).toEqual([[200], [299.5], [150, 450], [150, 650], [150, 849], [500], [600]]);
    cases((w, h, hinge) => {
      const at: [number, number][] = [];
      doorFurniture({ w, h, t: 2, hinge }, true, (x, y) => (at.push([x, y]), []));
      expect(at.map((q) => q[1])).toEqual(locksAt(h));
      // At the edge away from its hinges, each with its tongue behind the enclosure's rim there.
      const s = door(w, h, hinge);
      expect(latch(s).map((l) => (l.y[0] + l.y[1]) / 2)).toEqual(locksAt(h));
      for (const l of latch(s)) {
        expect(hinge === "left" ? l.x[1] > w - 14 && l.x[1] <= w : l.x[0] < 14 && l.x[0] >= 0).toBe(true);
        expect(l.z[1]).toBeLessThan(-2 - 2);
      }
    });
  });
  test("only one 1000 high and over works rods, to its top and its foot, each in its guides", () => {
    cases((w, h, hinge) => {
      const s = door(w, h, hinge);
      const r = rods(s);
      expect([r.length, guides(s).length > 0]).toEqual(h >= 1000 ? [2, true] : [0, false]);
      if (!r.length) return;
      const [up, down] = r.map((x) => [Math.min(...x.prof.map((p) => p[1])), Math.max(...x.prof.map((p) => p[1]))]);
      expect([up![0], down![1]]).toEqual([8, h - 8]);
      for (const x of r) expect(hinge === "left" ? x.at[0] > w * 0.9 : x.at[0] < w * 0.1).toBe(true);
      for (const g of guides(s)) {
        expect(g.z).toEqual([-19, -2]);
        expect(r.some((x) => x.at[0] > g.x[0] && x.at[0] < g.x[1])).toBe(true);
      }
    });
  });
  test("where the door has a frame, its rods are between the door's edge and the frame", () => {
    const frame = doorFrameModel(800, 1200, 2, DOOR_FRAME).flatMap((s) => (s.t === "box" && s.m === "metal" ? [s] : []));
    const right = Math.max(...frame.map((b) => b.x[1]));
    for (const r of rods(door(800, 1200))) expect(r.at[0] - 4.5).toBeGreaterThan(right);
  });
  test("each door its own; nothing of it is a part, so it's never picked, drilled for or on the bill", () => {
    const p = newProject("t");
    ensurePanel(p);
    setPanelSize(p, { w: 1000, h: 1200, d: 300 });
    splitDoor(p, panelFront(p)!.id, 0, 0, "down");
    const v = panel3d(p)!;
    // Since v0.9 E280 the leaf of a two-leaf door that shuts first has no lock, its rods worked by its lever.
    expect(v.leaves.map((l) => [latch(l.furniture).length, rods(l.furniture).length])).toEqual([[0, 2], [1, 2]]);
    expect(v.blocks).toEqual([]);
    expect(billOfMaterials(buildKs01(null).project).some((r) => /\b(lock|latch|rods?)\b/i.test(r.item))).toBe(false);
  });
});

describe("v0.9 E191: the key a lock takes", () => {
  test("seventeen to pick from, each drawn its own way; read however it's typed; no maker's", () => {
    expect(LOCK_KEYS.length).toBe(17);
    expect(new Set(LOCK_KEYS.map((k) => k.name)).size).toBe(17);
    const drawn = LOCK_KEYS.map((k) => JSON.stringify(lockModel(0, 0, k.shape)));
    expect(new Set(drawn).size).toBe(17);
    expect(lockKey("  slot 2 x 4 coin proof ")).toEqual({ k: "slot", proof: true });
    expect(lockKey("double bit 3mm")).toBeUndefined();
    expect([lockKey(""), lockKey("Padlock hasp")]).toEqual([undefined, undefined]);
    // All on the lock's own face.
    for (const k of LOCK_KEYS) expect(bounds(lockModel(50, 50, k.shape))).toMatchObject({ x: [36, 64], y: [36, 64] });
  });
  // Moved on by v0.9 E537: one *Lock* row, its one value whichever table shows it.
  test("picked in the *Lock* row, ticked for either table or neither; typed off the list or none, a plain round lock", () => {
    const p = newProject("t");
    ensurePanel(p);
    const on = () => panel3d(p)!.leaves[0]!.furniture;
    const has = (v: string) => {
      const l = panel3d(p)!.leaves[0]!;
      const x = l.w - 28;
      const want = locksAt(l.h).flatMap((y) => lockModel(x, y, lockKey(v)));
      return want.every((w) => on().some((s) => JSON.stringify(s) === JSON.stringify(w)));
    };
    expect([lockSaid(p), has("")]).toEqual(["", true]);
    say(p, "Triangle 8 mm", "build");
    expect([lockSaid(p), has("Triangle 8 mm")]).toEqual(["Triangle 8 mm", true]);
    say(p, "Double bit 5 mm");
    expect([lockSaid(p), has("Double bit 5 mm")]).toEqual(["Double bit 5 mm", true]);
    say(p, "Key type, padlockable");
    expect(JSON.stringify(on())).toContain(JSON.stringify(lockModel(panel3d(p)!.leaves[0]!.w - 28, locksAt(panel3d(p)!.leaves[0]!.h)[0]!, undefined)).slice(1, -1));
  });
  // In the grid since v0.9 E537: its value's drop-down the list, what's typed kept.
  test("its box offers the list and takes what's typed", () => {
    const w = read("web/components/PanelDataGrid.svelte");
    expect(w).toContain('if (r.key === "lock") return { head: "The keys on the list, or type your own", list: LOCK_KEYS.map((k) => ({ text: k.name })) };');
    const p = newProject("t");
    ensurePanel(p);
    say(p, "Own key 9");
    expect(lockSaid(p)).toBe("Own key 9");
    setPanelData(p, panelData(p).map((r) => (r.key === "lock" ? { ...r, panel: false } : r)));
    expect(lockSaid(p)).toBe("Own key 9");
  });
});
