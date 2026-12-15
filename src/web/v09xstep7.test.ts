import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { canSplit, DIVIDER, leastSize, ratioBounds, setRatio, sheetLeaf, splitLeaf, TILE_LEAST, type TileNode, type TileSplit } from "./tiles";

const tiles = readFileSync(join(import.meta.dir, "components/Tiles.svelte"), "utf8");

/** Four tiles across: each split right of the last. */
function fourAcross(): TileNode {
  let root: TileNode = sheetLeaf("p1");
  for (let i = 0; i < 3; i++) {
    const last = root.kind === "leaf" ? root : (function right(n: TileNode): TileNode { return n.kind === "leaf" ? n : right(n.b); })(root);
    root = splitLeaf(root, last.id, "row", sheetLeaf("p1"));
  }
  return root;
}

describe("v0.9 E59: a tile can't be made too small to close", () => {
  test("a tile's least is 100 px; four across need 4 × 100 and three dividers", () => {
    const root = fourAcross();
    expect(leastSize(sheetLeaf("p"), "row")).toBe(TILE_LEAST);
    expect(leastSize(root, "row")).toBe(4 * TILE_LEAST + 3 * DIVIDER);
    expect(leastSize(root, "col")).toBe(TILE_LEAST);
  });
  test("a divider dragged to the edge stops with 100 px left on that side (it went to 10%)", () => {
    const root = fourAcross() as TileSplit;
    const [lo, hi] = ratioBounds(root, 600);
    expect(lo * 600).toBeCloseTo(TILE_LEAST);
    expect((1 - hi) * 600).toBeCloseTo(3 * TILE_LEAST + 3 * DIVIDER);
    const pushed = setRatio(root, root.id, 0.01, [lo, hi]) as TileSplit;
    expect(pushed.ratio * 600).toBeGreaterThanOrEqual(TILE_LEAST - 1e-9);
  });
  test("a tile narrower than two least tiles and a divider can't be split", () => {
    expect(canSplit(2 * TILE_LEAST + DIVIDER)).toBe(true);
    expect(canSplit(2 * TILE_LEAST + DIVIDER - 1)).toBe(false);
  });
  test("its controls are a ··· menu that stays in sight, the name cut first", () => {
    expect(tiles).toContain('class="icon more"');
    expect(tiles).not.toContain('title="Split right: the new tile shows the same sheet" onclick');
    expect(tiles).toMatch(/\.more \{\s*flex: none;/);
    expect(tiles).toMatch(/\.name \{\s*flex: 1;\s*min-width: 0;/);
  });
});
