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
  test("a grid's row picked from outside it is brought into view (v0.9 E473, E705), and a card on Network's concept", () => {
    expect(src("DevicesView.svelte")).toContain("void settled().then(() => gridOf?.pickRow(key));");
    expect(src("PlantGrid.svelte")).toContain("pickRow(");
    expect(src("NetTopo.svelte").includes('void tick().then(() => root?.querySelector(".on")?.scrollIntoView({ block: "nearest", inline: "nearest" }));')).toBe(true);
  });
});
