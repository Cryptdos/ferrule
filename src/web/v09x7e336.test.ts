/** v0.9 E336: Show scrolls the list to what it picks. */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";

const src = (f: string) => readFileSync(new URL(`./components/${f}`, import.meta.url), "utf8");

describe("E336: the pick brought into sight", () => {
  test("a grid's row picked from outside it is brought into view (v0.9 E473, E705), and a card on Network's concept", () => {
    expect(src("DevicesView.svelte")).toContain("void settled().then(() => gridOf?.pickRow(key));");
    expect(src("PlantGrid.svelte")).toContain("pickRow(");
    expect(src("NetTopo.svelte").includes('void tick().then(() => root?.querySelector(".on")?.scrollIntoView({ block: "nearest", inline: "nearest" }));')).toBe(true);
  });
});
