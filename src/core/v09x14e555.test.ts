/** v0.9.x14 PR 6: a block's setup without numbered categories (v0.9 E555, as drafted). */
import { describe, expect, test } from "bun:test";
import { readdirSync, readFileSync } from "node:fs";
import { buildKs01 } from "../bench/ks01";
import { gridCategories } from "./grid";
import { placedStrips, stripBlocks } from "./strips";
import { blockNotes, blockRows, levelCategory } from "./termpage";

describe("v0.9 E555: a block's setup without numbered categories", () => {
  test("Family, Size, Levels, Level, Finish, no numbers; a stacked block's levels by their place", () => {
    const { project } = buildKs01(null);
    const ps = placedStrips(project).find((q) => q.rs.strip === "X30")!;
    expect(gridCategories(blockRows(project, ps, stripBlocks(ps.rs)[0]!, 1))).toEqual(["Family", "Size", "Levels", "Level", "Finish", "The block it comes to", "Place"]);
    expect([levelCategory(1, 0), levelCategory(3, 2), levelCategory(3, 1), levelCategory(3, 0)]).toEqual(["Level", "Lower level", "Middle level", "Upper level"]);
    expect(Object.keys(blockNotes(project, stripBlocks(ps.rs)[0]!))).toContain("Family");
  });
  test("every other numbered category looked over the same way: none left in the code", () => {
    const dir = new URL("./", import.meta.url);
    for (const f of readdirSync(dir).filter((x) => x.endsWith(".ts") && !x.endsWith(".test.ts"))) expect(readFileSync(new URL(f, dir), "utf8")).not.toMatch(/category: "[0-9] · /);
  });
});
