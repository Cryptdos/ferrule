import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { buildCp02 } from "../bench/cp02";
import { buildPack } from "./buildpack";
import { inventory, inventoryPages } from "./inventory";
import { packLegend } from "./packpages";

/** v0.9 E234: *What the marks mean* is the *Legend*, its lists *Marks* and *Abbreviations*, and each page's *Key* is *Legend* too. */
const svelte = readFileSync(new URL("../web/components/PackPrint.svelte", import.meta.url), "utf8");
describe("v0.9 E234: the build pack's legend", () => {
  const project = buildCp02(null).project;
  test("one word for it: the pack's first page, and the small one on each page", () => {
    expect(buildPack(project)[0]).toMatchObject({ title: "Legend", legend: true });
    expect(buildPack(project)[0]!.step).toBeUndefined();
    expect(svelte).not.toContain(">Key<");
    // The front page's, a page's at its foot, down its side, and a fitted piece's (v0.9 E905).
    expect(svelte.split(">Legend</text>")).toHaveLength(4);
    for (const t of [">Marks</text>", ">Abbreviations</text>"]) expect(svelte).toContain(t);
    expect(svelte).not.toContain("Short forms");
  });
  test("what it names is there to be found: a rail's number is in the list it says", () => {
    const rail = packLegend(project).forms.find((f) => f.short === "Rail 3")!;
    const heading = /\*(.+)\*/.exec(rail.says)![1]!;
    expect(JSON.stringify(inventoryPages(inventory(project)))).toContain(`"${heading}`);
  });
});
