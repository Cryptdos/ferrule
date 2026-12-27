/**
 * v0.9.x14 PR 7: an end plate where the side profile changes, not the width alone (v0.9 E560, as drafted, to the
 * ruling of 25 Dec 2026, 18:38: one wherever the next block's profile differs). Found on 0.9.153: a 2.5 mm² screw block
 * beside a 4 mm² one took a plate between, though only their widths differ (5.1 and 6.1 mm), both 60 mm long and
 * standing as tall.
 */
import { describe, expect, test } from "bun:test";
import { buildKs01 } from "../bench/ks01";
import { newProject, type Project } from "./model";
import { addGaItem, addStripJumper, addStripPiece, ensurePanel, newStripOnRail, setBlockLevel, setBlocks } from "./ops";
import { panelPlates } from "./ga";
import { placedStrips, stripBlocks } from "./strips";

/** A strip X1 of blocks on a backplate's rail, each set up as given (its size, its levels, its functions). */
function strip(connection: "push" | "screw", blocks: { size?: number; fns?: ("feed" | "disconnect" | "fuse" | "earth")[] }[]): { p: Project; page: string; rail: string; ids: string[] } {
  const p = newProject("t");
  ensurePanel(p);
  const plate = panelPlates(p)[0]!;
  const rail = addGaItem(p, plate.id, { kind: "rail", x: 20, y: 100, w: 300, h: 35 });
  newStripOnRail(p, plate.id, rail.id, "X1", 0, { connection, size: 2.5 });
  const ids: string[] = [];
  for (const b of blocks) {
    const id = addStripPiece(p, plate.id, rail.id, "X1", "default", ids.at(-1) ?? null).id;
    ids.push(id);
    if (b.fns && b.fns.length > 1) setBlocks(p, plate.id, rail.id, "X1", [id], { levels: b.fns.length });
    (b.fns ?? []).forEach((fn, i) => fn !== "feed" && setBlockLevel(p, plate.id, rail.id, "X1", [id], i, { fn }));
    if (b.size) setBlocks(p, plate.id, rail.id, "X1", [id], { size: b.size });
  }
  return { p, page: plate.id, rail: rail.id, ids };
}
/** The strip as built: a letter a piece, B a bracket, b a block, p an end plate. */
const built = (p: Project) => placedStrips(p)[0]!.pieces.map((q) => (q.kind === "bracket" ? "B" : q.kind === "block" ? "b" : q.kind === "plate" ? "p" : "_")).join("");

describe("v0.9 E560: an end plate where the side profile changes, not the width alone", () => {
  test("2.5 to 4 mm² of one body: no plate between; the run's end has its plate", () => {
    expect(built(strip("screw", [{}, { size: 4 }, { size: 6 }]).p)).toBe("BbbbpB");
  });
  test("push-in sizes of different lengths (55, 59.5 and 66.5 mm in Ferrule's figures): their profiles differ, so their plates stay", () => {
    expect(built(strip("push", [{}, { size: 4 }, { size: 6 }]).p)).toBe("BbpbpbpB");
  });
  test("where the profile does change, its plate: a single to a two-level block, a push-in feed-through to its disconnect, a single fused block", () => {
    expect(built(strip("screw", [{}, { fns: ["feed", "feed"] }]).p)).toBe("BbpbpB");
    expect(built(strip("push", [{}, { fns: ["disconnect"] }]).p)).toBe("BbpbpB");
    expect(built(strip("push", [{}, { fns: ["fuse"] }]).p)).toBe("BbpbpB");
    expect(built(strip("screw", [{}, { fns: ["fuse"] }]).p)).toBe("BbpbpB");
  });
  test("a screw disconnect beside a screw feed-through: one outline, its handle on its top, so no plate", () => {
    expect(built(strip("screw", [{}, { fns: ["disconnect"] }]).p)).toBe("BbbpB");
  });
  test("an earth beside a feed-through of its body: no plate (its colour isn't its profile)", () => {
    expect(built(strip("push", [{}, { fns: ["earth"] }, {}]).p)).toBe("BbbbpB");
  });
  test("J3 still refuses a jumper across two sizes, saying one size along it", () => {
    const { p, page, rail, ids } = strip("screw", [{}, { size: 4 }]);
    expect(() => addStripJumper(p, page, rail, "X1", ids, 0)).toThrow("One size along it");
    const two = strip("screw", [{}, { fns: ["feed", "feed"] }]);
    expect(() => addStripJumper(two.p, two.page, two.rail, "X1", two.ids, 0)).toThrow();
  });
  // X30's push-in step keeps its plate (its 4 mm² block is longer); X32 is the screw strip the user's words had.
  test("KS-01's X32: no plate across its 2.5 and 4 mm² feed-throughs, its earth and its disconnect; one before its fused block", () => {
    const { project } = buildKs01(null);
    const ps = placedStrips(project).find((q) => q.rs.strip === "X32")!;
    const bs = stripBlocks(ps.rs);
    const after = (i: number) => ps.pieces[ps.pieces.findIndex((q) => q.piece?.id === bs[i]!.id) + 1]!.kind;
    expect([0, 1, 2, 3].map(after)).toEqual(["block", "block", "block", "block"]);
    expect(after(4)).toBe("plate");
  });
});
