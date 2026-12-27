/**
 * v0.9.x14 PR 6: a jumper over an earth block between its own, a tooth out (v0.9 E552, as drafted). Found on 0.9.153: two
 * 24 V feed-throughs with an earth between, jumpered, were refused (*No jumper on an earth level: the rail joins earths*):
 * J4 read every block in the span, the earth between among them, though a block between takes a tooth out.
 */
import { describe, expect, test } from "bun:test";
import { buildKs01 } from "../bench/ks01";
import { newProject, type Project } from "./model";
import { addGaItem, addStripJumper, addStripPiece, ensurePanel, newStripOnRail, setBlockLevel, setJumperSpan, toggleJumperTooth } from "./ops";
import { panelPlates } from "./ga";
import { placedStrips, stripBlocks } from "./strips";

/** A push-in strip of 2.5 mm² feed-throughs, the ones listed earths. */
function strip(earths: number[], n = 4): { p: Project; page: string; rail: string; ids: string[] } {
  const p = newProject("t");
  ensurePanel(p);
  const plate = panelPlates(p)[0]!;
  const rail = addGaItem(p, plate.id, { kind: "rail", x: 20, y: 100, w: 200, h: 35 });
  newStripOnRail(p, plate.id, rail.id, "X1", 0, { connection: "push", size: 2.5 });
  const ids: string[] = [];
  for (let i = 0; i < n; i++) ids.push(addStripPiece(p, plate.id, rail.id, "X1", "default", ids.at(-1) ?? null).id);
  for (const i of earths) setBlockLevel(p, plate.id, rail.id, "X1", [ids[i]!], 0, { fn: "earth" });
  return { p, page: plate.id, rail: rail.id, ids };
}

describe("v0.9 E552: a jumper over an earth between its own blocks", () => {
  test("two feed-throughs with an earth between, jumpered: made, the earth's tooth out", () => {
    const { p, page, rail, ids } = strip([1]);
    const j = addStripJumper(p, page, rail, "X1", [ids[0]!, ids[2]!], 0);
    expect([j.from, j.to, j.out]).toEqual([ids[0], ids[2], [ids[1]]]);
  });
  test("an earth picked is still refused (J4: the rail joins earths), at either end or among them", () => {
    const { p, page, rail, ids } = strip([1]);
    expect(() => addStripJumper(p, page, rail, "X1", [ids[0]!, ids[1]!], 0)).toThrow("No jumper on an earth level: the rail joins earths");
    expect(() => addStripJumper(p, page, rail, "X1", [ids[0]!, ids[1]!, ids[2]!], 0)).toThrow("No jumper on an earth level: the rail joins earths");
  });
  test("its tooth stays out: put back on the earth, refused", () => {
    const { p, page, rail, ids } = strip([1]);
    const j = addStripJumper(p, page, rail, "X1", [ids[0]!, ids[2]!], 0);
    expect(() => toggleJumperTooth(p, page, rail, "X1", j.id, ids[1]!)).toThrow("An earth level takes no tooth: the rail joins earths");
    expect(j.out).toEqual([ids[1]]);
  });
  test("stretched over an earth, its tooth comes out there; stretched onto one, refused", () => {
    const { p, page, rail, ids } = strip([2], 5);
    const j = addStripJumper(p, page, rail, "X1", [ids[0]!, ids[1]!], 0);
    setJumperSpan(p, page, rail, "X1", j.id, ids[0]!, ids[3]!);
    expect([j.to, j.out]).toEqual([ids[3], [ids[2]]]);
    expect(() => setJumperSpan(p, page, rail, "X1", j.id, ids[0]!, ids[2]!)).toThrow("No jumper on an earth level: the rail joins earths");
  });
  test("KS-01's case: X34 on the wall's rail after X24, two feed-throughs and an earth between, jumpered, its tooth out", () => {
    const { project } = buildKs01(null);
    const ps = placedStrips(project).find((q) => q.rs.strip === "X34")!;
    expect(ps.page.ga?.wall?.face).toBe("left");
    const bs = stripBlocks(ps.rs);
    expect(bs.map((b) => b.levels.map((l) => l.fn).join("/"))).toEqual(["feed", "earth", "feed"]);
    expect(ps.rs.jumpers).toEqual([expect.objectContaining({ from: bs[0]!.id, to: bs[2]!.id, level: 0, out: [bs[1]!.id] })]);
  });
});
