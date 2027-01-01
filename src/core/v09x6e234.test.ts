import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { buildCp02 } from "../bench/cp02";
import { buildKs01 } from "../bench/ks01";
import { buildPack } from "./buildpack";
import { packLegend } from "./packpages";

/** v0.9 E234: *What the marks mean* is the *Legend*, its lists *Marks* and *Abbreviations*, and each page's *Key* is *Legend* too. */
const svelte = readFileSync(new URL("../web/components/PackPrint.svelte", import.meta.url), "utf8");
describe("v0.9 E234: the build pack's legend", () => {
  const project = buildCp02(null).project;
  test("one word for it: the pack's first page, and the small one on each page", () => {
    expect(buildPack(project)[0]).toMatchObject({ title: "Legend", legend: true });
    expect(buildPack(project)[0]!.step).toBeUndefined();
    expect(svelte).not.toContain(">Key<");
    // A piece's page has the one (v0.9 E932), a rail's its own down its side.
    expect(svelte.split(">Legend</text>")).toHaveLength(3);
    for (const t of [">Marks</text>", ">Abbreviations</text>"]) expect(svelte).toContain(t);
    expect(svelte).not.toContain("Short forms");
  });
  // A rail's number is the layout's (v0.9 E390), not its piece's in *Cut to length*, as it said till v0.9 E912.
  test("what it names is there to be found: a rail by its number on the layout, its cut piece beside it where that's another", () => {
    expect(packLegend(project).forms.find((f) => f.short === "Rail 3")!.says).toBe("a rail, by its number on the layout, from the top; its cut piece is said beside it where that's another number");
    expect(buildPack(buildKs01(null).project).some((q) => /^On rail 3, cut piece \d+/.test(q.head ?? ""))).toBe(true);
  });
});
