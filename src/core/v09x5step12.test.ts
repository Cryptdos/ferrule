/** v0.9.x5 step 12: the doors' locks (E191 a rod lock on every door, a centre latch from 600 mm high, and the key it takes). */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { panelSet, type PanelSet } from "./annotations";
import { LOCK_KEYS, lockKey, lockModel, lockSaid } from "./doorlock";
import { DOOR_FRAME, panelFront } from "./ga";
import { newProject, type Project } from "./model";
import { LATCH_FROM, doorFrameModel, doorFurniture } from "./models3d";
import { buildKs01 } from "../bench/ks01";
import { ensurePanel, setPanelSet, setPanelSize, splitDoor } from "./ops";
import { panel3d } from "./panel3d";
import { billOfMaterials } from "./schedules";
import { bounds, type Solid } from "./solids";

const read = (f: string) => readFileSync(new URL(`../${f}`, import.meta.url), "utf8");
const rods = (s: readonly Solid[]) => s.flatMap((x) => (x.t === "turned" && x.axis === "y" && x.m === "steel" && Math.max(...x.prof.map((p) => p[0])) === 4.5 && Math.max(...x.prof.map((p) => p[1])) - Math.min(...x.prof.map((p) => p[1])) > 80 ? [x] : []));
const guides = (s: readonly Solid[]) => s.flatMap((x) => (x.t === "box" && x.x[1] - x.x[0] === 18 && x.y[1] - x.y[0] === 14 ? [x] : []));
const latch = (s: readonly Solid[]) => s.flatMap((x) => (x.t === "box" && x.x[1] - x.x[0] === 30 ? [x] : []));
const door = (w: number, h: number, hinge: "left" | "right" = "left") => doorFurniture({ w, h, t: 2, hinge }, true);
const say = (p: Project, value: string, set: PanelSet = "panel") => setPanelSet(p, set, panelSet(p, set).map((r) => (r.key === "lock" ? { ...r, on: true, value } : r)));

describe("v0.9 E191: every door has a rod lock", () => {
  test("a rod to its top and one to its bottom down the lock's edge, each in its guides, inside the door, small doors too", () => {
    for (const [w, h] of [[300, 400], [600, 800], [800, 2000]] as const)
      for (const hinge of ["left", "right"] as const) {
        const s = door(w, h, hinge);
        const r = rods(s);
        expect(r.length).toBe(2);
        const [up, down] = r.map((x) => [Math.min(...x.prof.map((p) => p[1])), Math.max(...x.prof.map((p) => p[1]))]);
        expect([up![0], down![1]]).toEqual([8, h - 8]);
        // At the edge away from its hinges.
        for (const x of r) expect(hinge === "left" ? x.at[0] > w * 0.9 : x.at[0] < w * 0.1).toBe(true);
        expect(guides(s).length).toBeGreaterThanOrEqual(2);
        for (const g of guides(s)) {
          expect(g.z).toEqual([-19, -2]);
          expect(r.some((x) => x.at[0] > g.x[0] && x.at[0] < g.x[1])).toBe(true);
        }
      }
  });
  test("a centre latch by the lock from 600 mm high, and none under it", () => {
    expect(LATCH_FROM).toBe(600);
    expect([599, 600, 1200].map((h) => latch(door(600, h)).length)).toEqual([0, 1, 1]);
    const [l] = latch(door(600, 1200));
    expect((l!.y[0] + l!.y[1]) / 2).toBe(600);
    expect(l!.x[1]).toBeGreaterThan(600 - 28);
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
    expect(v.leaves.map((l) => rods(l.furniture).length)).toEqual([2, 2]);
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
  test("picked in Panel data's *Lock* row, or Build notes' where Panel data says nothing; typed off the list or none, a plain round lock", () => {
    const p = newProject("t");
    ensurePanel(p);
    const on = () => panel3d(p)!.leaves[0]!.furniture;
    const has = (v: string) => {
      const l = panel3d(p)!.leaves[0]!;
      const x = l.w - 28;
      const want = lockModel(x, l.h / 2, lockKey(v));
      return want.every((w) => on().some((s) => JSON.stringify(s) === JSON.stringify(w)));
    };
    expect([lockSaid(p), has("")]).toEqual(["", true]);
    say(p, "Triangle 8 mm", "build");
    expect([lockSaid(p), has("Triangle 8 mm")]).toEqual(["Triangle 8 mm", true]);
    say(p, "Double bit 5 mm");
    expect([lockSaid(p), has("Double bit 5 mm")]).toEqual(["Double bit 5 mm", true]);
    say(p, "Key type, padlockable");
    expect(JSON.stringify(on())).toContain(JSON.stringify(lockModel(panel3d(p)!.leaves[0]!.w - 28, panel3d(p)!.leaves[0]!.h / 2, undefined)).slice(1, -1));
  });
  test("its box offers the list and takes what's typed", () => {
    const w = read("web/components/PanelWindow.svelte");
    expect(w).toContain('<datalist id="ferrule-lock-keys">{#each LOCK_KEYS as k (k.name)}<option value={k.name}></option>{/each}</datalist>');
    expect(w).toContain('list={r.key === "lock" ? "ferrule-lock-keys" : undefined}');
  });
});
