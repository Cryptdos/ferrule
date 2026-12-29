/** v0.9 E336: Show scrolls the list to what it picks. */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { revealPicked } from "./listkeys";

const src = (f: string) => readFileSync(new URL(`./components/${f}`, import.meta.url), "utf8");
/** A list 100 high and its picked row at `top`, as the browser would hand them. */
function list(top: number) {
  const said: { block?: string }[] = [];
  const row = { getBoundingClientRect: () => ({ top, bottom: top + 20 }), scrollIntoView: (o: { block?: string }) => said.push(o) };
  const box = { querySelector: () => row, getBoundingClientRect: () => ({ top: 0, bottom: 100 }) };
  return { box: box as unknown as HTMLElement, said };
}

describe("E336: the pick brought into sight", () => {
  test("a row out of sight is scrolled to the middle; one in sight is left where it is", () => {
    const below = list(400);
    revealPicked(below.box);
    expect(below.said).toEqual([{ block: "center" }]);
    const above = list(-60);
    revealPicked(above.box);
    expect(above.said).toEqual([{ block: "center" }]);
    const seen = list(40);
    revealPicked(seen.box);
    expect(seen.said).toEqual([]);
    expect(() => revealPicked(undefined)).not.toThrow();
  });
  test("every Design list: the pick, not the folds, sets it off; its group unfolded first", () => {
    // Equipment's and Parts' scroll box is their parent list's since v0.9 E383, bound through it.
    expect(src("DesignList.svelte").includes("bind:this={scrollBox}")).toBe(true);
    // Parts is a grid since v0.9 E473: its row picked there, the grid bringing it into view.
    expect(src("DevicesView.svelte").includes("void settled().then(() => grid?.pickRow(key));")).toBe(true);
    // Network has no list since v0.9 E648: its concept brings the picked card into sight (below).
    for (const f of ["PlantList.svelte", "ControllerView.svelte"]) {
      const s = src(f);
      expect(s.includes("bind:this={scrollBox}") || s.includes("bind:scrollBox")).toBe(true);
      expect(s.includes("void settled().then(() => revealPicked(scrollBox))")).toBe(true);
      expect(s.includes("untrack(")).toBe(true);
    }
    expect(src("PlantList.svelte").includes("if (g && one && folded(gk)) fold(gk);")).toBe(true);
    // Every group folded to start since v0.9 E469 (P24): the pick opens its group.
    expect(src("DevicesView.svelte").includes("if (g) open.open(g);")).toBe(true);
    expect(src("NetTopo.svelte").includes('void tick().then(() => root?.querySelector(".on")?.scrollIntoView({ block: "nearest", inline: "nearest" }));')).toBe(true);
  });
});
