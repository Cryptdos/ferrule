/** v0.9.x10 PR 4: jumpers made in the *Terminals* window, as lanes (v0.9 E402, ruled 17:23 with 12:54, 14:58 and 16:16). */
import { describe, expect, test } from "bun:test";
import { buildKs01 } from "../bench/ks01";
import { jumperChannels, jumperLabel, jumperProblem, jumperSideOf, jumperSlots, jumpersOn } from "./jumpers";
import { newProject, type TermBlock } from "./model";
import { addElement, addGaItem, addGaPage, addStripJumper, layStrip, removeStripJumper, setJumperSlot, setJumperSpan, toggleJumperTooth } from "./ops";
import { jumperName, placedStrips, stripBlocks, stripBom } from "./strips";
import { tableLanes, tableRows } from "./termtable";
import { blockRows } from "./termpage";
import { stripSteps } from "./buildpack";
import { pushIn } from "./pushin.testkit";

/** Strip X1 of `n` terminals laid on a rail, a block each or `levels` a block; its blocks. */
function rig(n: number, opts: { levels?: number[]; fns?: string[]; connection?: "push" | "screw" } = {}) {
  const p = newProject("t");
  const pg = p.pages[0]!.id;
  const ts = Array.from({ length: n }, (_, i) => addElement(p, pg, "terminal", [20 + 4 * i, 40], { params: { strip: "X1", ...(opts.fns?.[i] ? { function: opts.fns[i]! } : {}) } }));
  const plate = addGaPage(p, "Backplate", { view: "backplate", scale: 5, enclosure: { w: 600, h: 800 } }).id;
  const rail = addGaItem(p, plate, { kind: "rail", x: 50, y: 100, w: 400, h: 35 });
  const blocks = layStrip(p, plate, rail.id, "X1", ts.map((t) => t.id), opts.levels ? { levels: opts.levels } : {}) as TermBlock[];
  pushIn(p);
  if (opts.connection) blocks.forEach((b) => (b.connection = opts.connection));
  const rs = rail.strips![0]!;
  return { p, plate, rail, rs, blocks, ids: blocks.map((b) => b.id) };
}

const ks = pushIn(buildKs01(null).project);
const x22 = placedStrips(ks).find((q) => q.rs.strip === "X22")!;
const x22b = stripBlocks(x22.rs);

describe("v0.9 E402: made in the window, J on picked rows, where the blocks can take it (J1 to J5 the editor's physics)", () => {
  test("its first channel, or its second where the first is taken there and the blocks have two; a third refused, with why", () => {
    const { p, plate, rail, rs, ids } = rig(4);
    const j1 = addStripJumper(p, plate, rail.id, "X1", [ids[0]!, ids[1]!], 0);
    const j2 = addStripJumper(p, plate, rail.id, "X1", [ids[1]!, ids[2]!], 0);
    expect([j1.channel, j2.channel]).toEqual([undefined, 2]);
    expect(jumperChannels(p, rs, j1)).toBe(2);
    expect(() => addStripJumper(p, plate, rail.id, "X1", [ids[0]!, ids[2]!], 0)).toThrow(/J1 is in channel 1 on block 1 already/);
    expect(rs.jumpers!.length).toBe(2);
    // Spans that don't meet share a channel.
    expect(addStripJumper(p, plate, rail.id, "X1", [ids[2]!, ids[3]!], 0).channel).toBeUndefined();
  });
  test("J3: none across a partition plate (v0.9 E406): mains and extra-low voltage aren't jumpered", () => {
    const x0 = placedStrips(ks).find((q) => q.rs.strip === "X0")!;
    const bs = stripBlocks(x0.rs);
    expect(jumperProblem(ks, x0.rs, [bs[26]!.id, bs[27]!.id], 0)).toMatch(/partition plate stands between them/);
    expect(jumperProblem(ks, x0.rs, [bs[25]!.id, bs[26]!.id], 0)).toBeNull();
  });
  test("J5 (V13, 16:16): before a fuse and after a knife; the other side only where every block has a slot there (E399's plug points)", () => {
    const fused = rig(4, { levels: [2, 2], fns: ["fuse", "", "fuse", ""] });
    const j = addStripJumper(fused.p, fused.plate, fused.rail.id, "X1", fused.ids, 0);
    expect(jumperSideOf(fused.rs, j)).toBe("panel");
    expect(jumperLabel(fused.p, fused.rs, j)).toBe("J1 · ch 1 · before the fuse");
    // Push-in: two before its fuse, one after; its lower level two in its middle.
    expect([0, 1].map((n) => jumperSlots(fused.p, fused.rs, fused.blocks[0]!, n, n === 0 ? "panel" : undefined))).toEqual([2, 2]);
    setJumperSlot(fused.p, fused.plate, fused.rail.id, "X1", j.id, { side: "field" });
    expect([j.side, jumperLabel(fused.p, fused.rs, j)]).toEqual(["field", "J1 · after the fuse"]);
    expect(() => setJumperSlot(fused.p, fused.plate, fused.rail.id, "X1", j.id, { channel: 2 })).toThrow(/One channel there on every block/);
    setJumperSlot(fused.p, fused.plate, fused.rail.id, "X1", j.id, { side: "panel" });
    expect(j.side).toBeUndefined();
    // A screw fuse and feed-through: one before its fuse, none after.
    const screw = rig(4, { levels: [2, 2], fns: ["fuse", "", "fuse", ""], connection: "screw" });
    screw.blocks.forEach((b) => (b.size = 4));
    const s = addStripJumper(screw.p, screw.plate, screw.rail.id, "X1", screw.ids, 0);
    expect(jumperLabel(screw.p, screw.rs, s)).toBe("J1 · before the fuse");
    expect(() => setJumperSlot(screw.p, screw.plate, screw.rail.id, "X1", s.id, { side: "field" })).toThrow(/No slot after the fuse on every block/);
    // A knife: after it by itself, so opening it switches off everything bridged from it; before it where there's a slot.
    const knife = rig(2, { fns: ["disconnect", "disconnect"] });
    const k = addStripJumper(knife.p, knife.plate, knife.rail.id, "X1", knife.ids, 0);
    expect(jumperLabel(knife.p, knife.rs, k)).toBe("J1 · after the knife");
    setJumperSlot(knife.p, knife.plate, knife.rail.id, "X1", k.id, { side: "panel" });
    expect(jumperLabel(knife.p, knife.rs, k)).toMatch(/before the knife$/);
    // A plain level has no sides.
    const plain = rig(2);
    const pj = addStripJumper(plain.p, plain.plate, plain.rail.id, "X1", plain.ids, 0);
    expect(() => setJumperSlot(plain.p, plain.plate, plain.rail.id, "X1", pj.id, { side: "field" })).toThrow(/A side is a switchable level's/);
  });
  test("a block can carry several (16:48), on its levels and channels: X22's fused blocks carry J2 and J3", () => {
    expect(jumpersOn(x22.rs, x22b[3]!.id).map((j) => jumperLabel(ks, x22.rs, j))).toEqual(["J2 · ch 1 · before the fuse", "J3 · ch 1"]);
    expect(jumpersOn(x22.rs, x22b[1]!.id).map((j) => jumperLabel(ks, x22.rs, j))).toEqual(["J1 · ch 1"]);
  });
});

describe("v0.9 E402: edited on its lane: an end dragged, a dot clicked, Del", () => {
  test("an end dragged stretches or shortens it, as far as J1 to J5 allow, refused with why where it stops", () => {
    const { p, plate, rail, rs, blocks, ids } = rig(5);
    const j = addStripJumper(p, plate, rail.id, "X1", [ids[0]!, ids[1]!], 0);
    setJumperSpan(p, plate, rail.id, "X1", j.id, ids[0]!, ids[3]!);
    expect([j.from, j.to]).toEqual([ids[0], ids[3]]);
    blocks[4]!.size = 4;
    expect(() => setJumperSpan(p, plate, rail.id, "X1", j.id, ids[0]!, ids[4]!)).toThrow(/One body/);
    expect(j.to).toBe(ids[3]);
    expect(() => setJumperSpan(p, plate, rail.id, "X1", j.id, ids[2]!, ids[2]!)).toThrow(/two blocks or more/);
    // Shortened past a tooth that's out, the tooth goes with it.
    toggleJumperTooth(p, plate, rail.id, "X1", j.id, ids[2]!);
    expect(j.out).toEqual([ids[2]]);
    setJumperSpan(p, plate, rail.id, "X1", j.id, ids[0]!, ids[1]!);
    expect(j.out).toBeUndefined();
    void rs;
  });
  test("a dot clicked takes its tooth out or puts it back; its ends keep theirs; Del takes it off", () => {
    const { p, plate, rail, rs, ids } = rig(4);
    // Made across its two ends alone, the blocks between have their teeth out (E398).
    const j = addStripJumper(p, plate, rail.id, "X1", [ids[0]!, ids[3]!], 0);
    expect(j.out).toEqual([ids[1], ids[2]]);
    toggleJumperTooth(p, plate, rail.id, "X1", j.id, ids[1]!);
    expect(j.out).toEqual([ids[2]]);
    toggleJumperTooth(p, plate, rail.id, "X1", j.id, ids[2]!);
    expect(j.out).toBeUndefined();
    toggleJumperTooth(p, plate, rail.id, "X1", j.id, ids[1]!);
    expect(j.out).toEqual([ids[1]]);
    expect(() => toggleJumperTooth(p, plate, rail.id, "X1", j.id, ids[0]!)).toThrow(/ends keep their teeth/);
    removeStripJumper(p, plate, rail.id, "X1", j.id);
    expect(rs.jumpers).toBeUndefined();
  });
});

describe("v0.9 E402: drawn as a lane beside the rows it spans, as a branch graph is", () => {
  const rows = tableRows(ks, x22);
  const lanes = tableLanes(ks, x22, rows);
  const at = (no: string) => lanes.rows[rows.find((r) => r.no === no)!.key] ?? [];
  test("a dot where it bridges, a ring where its tooth is out, its ends marked; each named at its head", () => {
    expect(["1", "2", "3"].map((n) => at(n).map((c) => [c.lane, c.mark, c.end ?? "", c.up, c.down]))).toEqual([
      [[0, "dot", "first", false, true]],
      [[0, "ring", "", true, true]],
      [[0, "dot", "last", true, false]],
    ]);
    expect(lanes.jumpers.map((j) => j.label)).toEqual(["J1 · ch 1", "J2 · ch 1 · before the fuse", "J3 · ch 1"]);
  });
  test("a plain line past a row on another level; a lane reused down the strip where spans don't meet", () => {
    // J3 on the lower levels (4.1 to 5.1) takes lane 0, J1's, free again; J2, on the upper levels and meeting J3, lane 1.
    expect(lanes.lanes).toBe(2);
    expect(Object.fromEntries(lanes.jumpers.map((j) => [j.label.split(" ")[0], j.lane]))).toEqual({ J1: 0, J2: 1, J3: 0 });
    expect(at("4.2").map((c) => [c.lane, c.mark ?? "line"])).toEqual([[0, "line"], [1, "dot"]]);
    expect(at("5").map((c) => [c.lane, c.mark ?? "line"])).toEqual([[0, "line"], [1, "line"]]);
    // Nothing past the partition plate between the N blocks and the fused ones.
    expect(lanes.rows[rows.find((r) => r.what === "Partition plate")!.key]).toBeUndefined();
  });
  test("drawn from a span given while an end's dragged, a row at a time", () => {
    const j1 = x22.rs.jumpers![0]!;
    const dragged = tableLanes(ks, x22, rows, { [j1.id]: { from: x22b[0]!.id, to: x22b[1]!.id } });
    expect(dragged.rows[rows.find((r) => r.no === "3")!.key]).toBeUndefined();
    expect(dragged.rows[rows.find((r) => r.no === "2")!.key]![0]!.end).toBe("last");
  });
});

describe("v0.9 E402: on the bill by ways, each one's positions named; its channel in the pack; the block's page", () => {
  test("a tooth out named by its position, or a ready-made bridge by its ways alone", () => {
    const { p, plate, rail, rs, ids } = rig(5);
    const j = addStripJumper(p, plate, rail.id, "X1", [ids[0]!, ids[3]!], 0);
    expect(jumperName(rs, j)).toBe("Jumper, 4 way, teeth out at 2 and 3");
    toggleJumperTooth(p, plate, rail.id, "X1", j.id, ids[1]!);
    expect(jumperName(rs, j)).toBe("Jumper, 4 way, tooth out at 3");
    toggleJumperTooth(p, plate, rail.id, "X1", j.id, ids[2]!);
    expect(jumperName(rs, j)).toBe("Jumper, 4 way");
    expect(stripBom(ks, x22.rs, x22.pieces).filter((l) => l.what.startsWith("Jumper")).map((l) => `${l.n} × ${l.what}`)).toEqual(["1 × Jumper, 3 way, tooth out at 2", "2 × Jumper, 2 way"]);
  });
  test("the pack says its side and its channel where its side has two (V13)", () => {
    const lines = stripSteps(ks, x22).flatMap((s) => s.lines).filter((l) => l.jumper).map((l) => l.what);
    // Each terminal its own number, whatever it's on, since v0.9 E804.
    // Its part, then what to do under it, since v0.9 E576.
    expect(lines).toEqual(["Jumper, 3 way, tooth out at 2: Into 41-10, 41-16, channel 1", "Jumper, 2 way: Into 41-25, 41-28, before the fuse, channel 1", "Jumper, 2 way: Into 41-25A, 41-28A, channel 1"]);
  });
  test("a block's page names its level's jumpers as their lanes do, or says how one's made", () => {
    const row = (b: TermBlock, n: number) => blockRows(ks, x22, b, 10).find((r) => r.id === `L${n}.jumpers`)!.shown;
    expect(row(x22b[3]!, 0)).toBe("J2 · ch 1 · before the fuse");
    expect(row(x22b[1]!, 0)).toBe("J1 · ch 1, its tooth out here");
    const x21 = placedStrips(ks).find((q) => q.rs.strip === "X21")!;
    // Jumpered to the next since v0.9 E577 (its two blocks of three connections), so its row names it.
    expect(blockRows(ks, x21, stripBlocks(x21.rs)[0]!, 9).find((r) => r.id === "L0.jumpers")!.shown).toBe("J1 · ch 1");
    // A block with none says how one's made: X23's.
    const x23 = placedStrips(ks).find((q) => q.rs.strip === "X23")!;
    expect(blockRows(ks, x23, stripBlocks(x23.rs)[0]!, 9).find((r) => r.id === "L0.jumpers")!.shown).toBe("none · J on picked rows");
  });
});
