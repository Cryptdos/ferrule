import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";

// v0.9 E444: no Add cover button (ruled 16:54, on mock-up 05). A cover is set in the block's properties, on every block
// picked; *Make it the strip's default* stays. Found on 0.9.145: *Add cover ▾* at the foot of a block's page.
const win = readFileSync(new URL("./components/TerminalsWindow.svelte", import.meta.url), "utf8");
const ops = readFileSync(new URL("../core/ops.ts", import.meta.url), "utf8");

describe("v0.9 E444: no Add cover button", () => {
  test("the button, its menu and its op are gone; the block's page keeps its foot's other buttons", () => {
    expect(win).not.toContain("Add cover ▾");
    expect(win).not.toMatch(/>Add cover/);
    expect(win).not.toContain("coverOpen");
    expect(ops).not.toContain("export function addCovers(");
    expect(win).toContain("Make it the strip's default</button>");
    // The page's Cover row sets it, on every block picked.
    expect(win).toContain("else apply((p) => applyBlockRow(p, at().page, at().rail, strip, pickedBlocks.map((b) => b.id), id, value));");
  });
  test("a mains row's hint says where a cover is set", () => {
    // Its *Cover* cell since v0.9 E774, as well as the block's page.
    expect(readFileSync(new URL("./components/TermTable.svelte", import.meta.url), "utf8")).toContain("A cover's yours to add, in Cover");
  });
});
