/** v0.9.x10 PR 1: jumpers leave Draft (v0.9 E398), turning round v0.9 E75, E102, E104, E152 and E175 to E177. */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { buildKs01 } from "../bench/ks01";
import { checkProject } from "./checks";
import { refreshConductors } from "./conductors";
import { jumperProblem, jumperSide, jumpersOn } from "./jumpers";
import { newProject, type TermBlock } from "./model";
import { addElement, addGaItem, addGaPage, addStripJumper, layStrip } from "./ops";
import { compile, initialState, settle } from "./sim";
import { jumperName, jumperSpan, placedStrips } from "./strips";
import { parseProject } from "./validate";
import { pushIn } from "./pushin.testkit";

const read = (f: string) => readFileSync(new URL(`../${f}`, import.meta.url), "utf8");

/** Strip X1 of `n` terminals, each on a conductor of its own, laid on a rail; its blocks, push-in. */
function rig(n: number, opts: { levels?: number[]; fns?: string[] } = {}) {
  const p = newProject("t");
  const pg = p.pages[0]!.id;
  const ts = Array.from({ length: n }, (_, i) => addElement(p, pg, "terminal", [20 + 4 * i, 40], { params: { strip: "X1", ...(opts.fns?.[i] ? { function: opts.fns[i]! } : {}) } }));
  const plate = addGaPage(p, "Backplate", { view: "backplate", scale: 5, enclosure: { w: 600, h: 800 } }).id;
  const rail = addGaItem(p, plate, { kind: "rail", x: 50, y: 100, w: 400, h: 35 });
  const blocks = layStrip(p, plate, rail.id, "X1", ts.map((t) => t.id), opts.levels ? { levels: opts.levels } : {});
  pushIn(p);
  return { p, pg, ts, plate, rail, blocks };
}

describe("v0.9 E398: a jumper is the strip's, never the drawing's", () => {
  test("a project holds none of its own, and a sheet draws none: Draft has no Add jumper, Take off jumper or jumper marks", () => {
    const { p } = rig(2);
    expect("jumpers" in p).toBe(false);
    expect(read("web/components/Props.svelte")).not.toMatch(/Add jumper|Take off jumper/);
    expect(read("web/components/Sheet.svelte")).not.toContain("jumperMarks");
    expect(read("web/components/Sheet.svelte")).not.toContain('class="jumpers"');
  });
  test("it joins nothing on the drawing: the terminals' conductors stay their own (Simulate reads the same), and Check says nothing of it", () => {
    const { p, pg, ts, plate, rail, blocks } = rig(2);
    const lamps = ts.map((t, i) => addElement(p, pg, "lamp", [20 + 4 * i, 70]));
    void lamps;
    addStripJumper(p, plate, rail.id, "X1", blocks.map((b) => b.id), 0);
    refreshConductors(p);
    const of = (id: string) => p.conductors.filter((c) => c.terminals.some(([e]) => e === id)).map((c) => c.id);
    expect(of(ts[0]!.id).some((c) => of(ts[1]!.id).includes(c))).toBe(false);
    expect(read("core/sim.ts")).not.toMatch(/jumper/i);
    expect(read("core/conductors.ts")).not.toMatch(/\.jumpers\b/);
    expect(checkProject(p).some((f) => /jumper/i.test(f.message))).toBe(false);
  });
  test("KS-01's links are drawn as wires (X6, X7); its jumpers are their strips' (X5, X6, X7), and Simulate lights X6's three lamps", () => {
    const { project: ks } = buildKs01(null);
    const js = placedStrips(ks).flatMap((q) => (q.rs.jumpers ?? []).map((j) => `${q.rs.strip}: ${jumperName(q.rs, j)}`));
    // X22's three since v0.9 E402: J1 with its tooth out over the switched line, J2 and J3 across the fused blocks.
    // X30's and X32's since v0.9 E453, on backplate C1; X34's since v0.9 E552, over its earth, its tooth out there; X21's
    // four blocks' and X25's two's since v0.9 E584.
    expect(js).toEqual(["X30: Jumper, 2 way", "X32: Jumper, 2 way", "X5: Jumper, 3 way", "X6: Jumper, 4 way", "X7: Jumper, 2 way", "X21: Jumper, 4 way", "X22: Jumper, 3 way, tooth out at 2", "X22: Jumper, 2 way", "X22: Jumper, 2 way", "X25: Jumper, 2 way", "X34: Jumper, 3 way, tooth out at 2"]);
    const c = compile(ks);
    const s = settle(c, initialState(c));
    const lamps = ks.pages.flatMap((pg) => pg.elements).filter((e) => e.symbol === "lamp" && ["SECOND", "THIRD", "FOURTH"].includes(e.label ?? ""));
    expect(lamps.length).toBe(3);
    expect(lamps.map((l) => s.lamps[l.id])).toEqual([true, true, true]);
  });
  test("a file's old jumpers aren't read: the format moved on (R42, R43)", () => {
    const { p } = rig(2);
    const raw = JSON.parse(JSON.stringify(p));
    raw.jumpers = [{ id: "j1", terminals: ["a", "b"] }];
    expect("jumpers" in parseProject(raw)).toBe(false);
  });
});

describe("v0.9 E398: a strip's jumper, J1 to J5", () => {
  test("across two or more blocks of one strip on a level; those between come too, a tooth out where they aren't picked", () => {
    const { p, plate, rail, blocks } = rig(4);
    const j = addStripJumper(p, plate, rail.id, "X1", [blocks[0]!.id, blocks[2]!.id], 0);
    expect([j.from, j.to, j.out]).toEqual([blocks[0]!.id, blocks[2]!.id, [blocks[1]!.id]]);
    expect(jumperSpan(rail.strips![0]!, j).blocks.map((b) => b.id)).toEqual(blocks.slice(0, 3).map((b) => b.id));
    expect(jumpersOn(rail.strips![0]!, blocks[1]!.id)).toEqual([j]);
    expect(jumpersOn(rail.strips![0]!, blocks[3]!.id)).toEqual([]);
    // Its positions named since v0.9 E402: where its tooth is out.
    expect(jumperName(rail.strips![0]!, j)).toBe("Jumper, 3 way, tooth out at 2");
  });
  test("J2: blocks of one form factor; J1: the level on every one; J4: no earth level; refused with why, nothing changed", () => {
    const mixed = rig(3, { levels: [1, 2] });
    expect(jumperProblem(mixed.p, mixed.rail.strips![0]!, mixed.blocks.map((b) => b.id), 0)).toMatch(/same number of levels/);
    const two = rig(4, { levels: [2, 2] });
    expect(jumperProblem(two.p, two.rail.strips![0]!, two.blocks.map((b) => b.id), 2)).toMatch(/haven't that level/);
    expect(jumperProblem(two.p, two.rail.strips![0]!, two.blocks.map((b) => b.id), 1)).toBeNull();
    const earth = rig(2, { fns: ["earth", "earth"] });
    expect(() => addStripJumper(earth.p, earth.plate, earth.rail.id, "X1", earth.blocks.map((b) => b.id), 0)).toThrow(/earth/);
    expect(earth.rail.strips![0]!.jumpers).toBeUndefined();
  });
  test("J3: one body, size and connection, no end plate between; and none across a gap", () => {
    const { p, plate, rail, blocks } = rig(3);
    (blocks[1] as TermBlock).size = 4;
    expect(jumperProblem(p, rail.strips![0]!, blocks.map((b) => b.id), 0)).toMatch(/One body/);
    (blocks[1] as TermBlock).size = undefined;
    rail.strips![0]!.pieces.splice(1, 0, { id: "g1", kind: "gap", len: 20 });
    expect(jumperProblem(p, rail.strips![0]!, blocks.map((b) => b.id), 0)).toMatch(/gap/);
    void plate;
  });
  test("J5: on a switchable level, before a fuse (its panel side) and after a knife (its field side)", () => {
    const fuse = rig(2, { fns: ["fuse", "fuse"] });
    expect(jumperSide(fuse.blocks[0]!, 0)).toBe("panel");
    expect(addStripJumper(fuse.p, fuse.plate, fuse.rail.id, "X1", fuse.blocks.map((b) => b.id), 0).side).toBeUndefined();
    const knife = rig(2, { fns: ["disconnect", "disconnect"] });
    expect(addStripJumper(knife.p, knife.plate, knife.rail.id, "X1", knife.blocks.map((b) => b.id), 0).side).toBe("field");
    expect(jumperSide(rig(1).blocks[0]!, 0)).toBeUndefined();
  });
  test("kept in the file with its strip", () => {
    const { p, plate, rail, blocks } = rig(3);
    addStripJumper(p, plate, rail.id, "X1", [blocks[0]!.id, blocks[2]!.id], 0);
    const back = parseProject(JSON.parse(JSON.stringify(p)));
    expect(back.pages.find((x) => x.id === plate)!.gaItems!.find((x) => x.id === rail.id)!.strips![0]!.jumpers).toEqual(rail.strips![0]!.jumpers);
  });
});
