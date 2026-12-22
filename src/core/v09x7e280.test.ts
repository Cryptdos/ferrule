/** v0.9.x7 PR 7: the lock on a two-leaf door's other leaf (E280). */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { buildCp01 } from "../bench/cp01";
import { leafPairs, panelFront, passiveLeaves } from "./ga";
import { doorFurniture } from "./models3d";
import { parseProject } from "./validate";
import { setLockLeaf } from "./ops";
import { panel3d } from "./panel3d";
import type { Solid } from "./solids";

const flat = (ss: Solid[]): Solid[] => ss.flatMap((s) => (s.t === "group" ? [s, ...flat(s.parts)] : [s]));
const lock = (): Solid[] => [{ t: "box", x: [0, 1], y: [0, 1], z: [0, 1], c: "#abcdef" }];
const leaf = { w: 500, h: 1200, t: 2, hinge: "left" as const };

describe("v0.9 E280: a two-leaf door's other leaf", () => {
  test("two doors meeting between, hinged on their outer edges, are a pair; the left shuts first, unless the lock's said to be on it", () => {
    expect(leafPairs([{ x: 0, y: 0, w: 500, h: 1200, hinge: "left" }, { x: 500, y: 0, w: 500, h: 1200, hinge: "right" }])).toEqual([[0, 1]]);
    expect(leafPairs([{ x: 0, y: 0, w: 500, h: 1200, hinge: "left" }, { x: 500, y: 0, w: 500, h: 1200, hinge: "left" }])).toEqual([]);
    const { project: p } = buildCp01(null);
    const front = panelFront(p)!;
    expect([...passiveLeaves(front)]).toEqual([0]);
    setLockLeaf(p, front.id, "left");
    expect([...passiveLeaves(front)]).toEqual([1]);
    // Kept in the file; the right, the start, isn't.
    expect(parseProject(JSON.parse(JSON.stringify(p))).pages.find((pg) => pg.id === front.id)!.ga!.lockLeaf).toBe("left");
    setLockLeaf(p, front.id, "right");
    expect(front.ga!.lockLeaf).toBeUndefined();
  });
  test("the leaf that shuts first: nothing on its front, a black lever inside by its free edge, a rod up and a rod down past its ends", () => {
    const active = doorFurniture(leaf, true, lock);
    const passive = doorFurniture(leaf, true, lock, true);
    expect(flat(active).some((s) => "c" in s && s.c === "#abcdef")).toBe(true);
    expect(flat(passive).some((s) => "c" in s && s.c === "#abcdef")).toBe(false);
    expect(flat(passive).some((s) => s.t === "box" && s.c === "#16181a")).toBe(true);
    // By its free edge, away from its hinges' pins.
    const rods = flat(passive).filter((s) => s.t === "turned" && s.axis === "y" && s.at[0] > leaf.w / 2);
    expect(rods.length).toBe(2);
    const ys = rods.flatMap((r) => (r.t === "turned" ? r.prof.map(([, y]) => y) : []));
    expect([Math.min(...ys) < 0, Math.max(...ys) > leaf.h]).toEqual([true, true]);
  });
  test("CP-01's door in 3D: its left leaf with no lock, its right with one", () => {
    const { project: p } = buildCp01(null);
    const m = panel3d(p)!;
    const [l, r] = m.leaves;
    const levers = (ss: Solid[]) => flat(ss).filter((s) => s.t === "box" && s.c === "#16181a").length;
    expect([levers(l!.furniture), levers(r!.furniture)]).toEqual([1, 0]);
  });
  test("the Panel window says which leaf has the lock, for a door with two", () => {
    const pe = readFileSync(new URL("../web/components/PanelEnclosure.svelte", import.meta.url), "utf8");
    expect(pe).toContain('<option value="right">Lock: right leaf</option>');
    expect(pe).toContain('<option value="left">Lock: left leaf</option>');
  });
});
