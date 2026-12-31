/**
 * v0.9 E783: feed-throughs and disconnects of one strip are jumpered together. A plain level has no sides, and its slots
 * are in line with the disconnect's after its knife; and what's off one drawn rail is one potential, supply or none.
 */
import { describe, expect, test } from "bun:test";
import { jumperLabel, jumperProblem, jumperSideOf } from "./jumpers";
import { newProject, type TermBlock } from "./model";
import { addElement, addGaItem, addGaPage, addStripJumper, connect, layStrip, setJumperSpan } from "./ops";
import { stripBlocks } from "./strips";
import { potentials } from "./termtable";

/** Eight terminals as a BMS panel has them: a disconnect for each signal, a feed-through for its common, off one bare rail. */
function rig(connection: "push" | "screw" = "screw") {
  const p = newProject("t");
  const pg = p.pages[0]!.id;
  const fns = ["disconnect", "plain", "disconnect", "plain", "disconnect", "plain", "disconnect", "plain"];
  const ts = fns.map((f, i) => addElement(p, pg, "terminal", [20 + 6 * i, 50], { params: { strip: "X1", function: f } }));
  const rail = addElement(p, pg, "rail", [10, 40], { params: { length: 100 } });
  ts.forEach((t, i) => void (fns[i] === "plain" && connect(p, pg, [rail.id, String(10 + 6 * i)], [t.id, "1"])));
  p.conductors.forEach((c, i) => (c.number = `1-${47 + 6 * i}`));
  const plate = addGaPage(p, "Backplate", { view: "backplate", scale: 5, enclosure: { w: 600, h: 800 } }).id;
  const din = addGaItem(p, plate, { kind: "rail", x: 50, y: 100, w: 400, h: 35 });
  const blocks = layStrip(p, plate, din.id, "X1", ts.map((t) => t.id)) as TermBlock[];
  blocks.forEach((b) => (b.connection = connection));
  return { p, plate, din, ts, rs: din.strips![0]!, ids: blocks.map((b) => b.id) };
}

describe("v0.9 E783: a jumper over feed-throughs and disconnects", () => {
  test("two commons with a disconnect between, its tooth out there", () => {
    const { p, plate, din, rs, ids } = rig();
    const j = addStripJumper(p, plate, din.id, "X1", [ids[1]!, ids[3]!], 0);
    expect([j.from, j.to, j.out]).toEqual([ids[1]!, ids[3]!, [ids[2]!]]);
    expect(jumperSideOf(rs, j)).toBe("field");
    expect(jumperLabel(p, rs, j)).toMatch(/after the knife$/);
  });
  test("push-in ones have bodies of two lengths: still refused, saying so", () => {
    const { p, rs, ids } = rig("push");
    expect(jumperProblem(p, rs, [ids[1]!, ids[3]!], 0)).toMatch(/an end plate stands between/);
  });
  test("every common of the strip: all off one bare rail, so none's tooth is out but the disconnects'", () => {
    const { p, plate, din, ids, ts } = rig();
    const pot = potentials(p);
    expect([1, 3, 5, 7].map((i) => pot(ts[i]!.id)?.name)).toEqual(["1-47", "1-47", "1-47", "1-47"]);
    const j = addStripJumper(p, plate, din.id, "X1", [1, 3, 5, 7].map((i) => ids[i]!), 0);
    expect(j.out).toEqual([ids[2]!, ids[4]!, ids[6]!]);
  });
  test("disconnects together, over the commons; the slot's then taken, whichever side it's named by", () => {
    const { p, plate, din, rs, ids } = rig();
    addStripJumper(p, plate, din.id, "X1", [ids[0]!, ids[2]!], 0);
    expect(jumperProblem(p, rs, [ids[1]!, ids[3]!], 0)).toMatch(/J1 is in channel 1 after the knife on block 2 already/);
  });
  test("shortened to feed-throughs alone, it has no side to keep", () => {
    const { p, plate, din, rs } = rig();
    const bs = stripBlocks(rs);
    for (const i of [3, 5]) bs[i]!.levels[0]!.fn = "feed";
    bs[2]!.levels[0]!.fn = "feed";
    const j = addStripJumper(p, plate, din.id, "X1", [bs[1]!.id, bs[4]!.id], 0);
    expect(j.side).toBe("field");
    setJumperSpan(p, plate, din.id, "X1", j.id, bs[1]!.id, bs[3]!.id);
    expect([j.side, jumperSideOf(rs, j)]).toEqual([undefined, undefined]);
  });
});
