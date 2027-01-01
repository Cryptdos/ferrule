/** v0.9.x13 PR 7: a note for the builder on a terminal (v0.9 E484). */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { buildKs01 } from "../bench/ks01";
import { stripSteps } from "./buildpack";
import { FORMAT_VERSION, clone, type Project } from "./model";
import { renumber } from "./renumber";
import { blockNumbers, placedStrips, stripBlocks, type PlacedStrip } from "./strips";
import { getSymbol } from "./symbols";
import { blockRows } from "./termpage";
import { tableRows } from "./termtable";
import { parseProject } from "./validate";
import { pushIn } from "./pushin.testkit";

const ks = pushIn(buildKs01(null).project);
const strip = (p: Project, n: string): PlacedStrip => placedStrips(p).find((q) => q.rs.strip === n)!;
// A note a ring since v0.9 E584, on X25's two blocks of three connections (one on all six of X21's terminals before).
const NOTE = "Door ring, both legs";

describe("v0.9 E484: a note for the builder on a terminal", () => {
  test("a line of text in a terminal's Properties, empty to start; a file holding one is of format 130", () => {
    const p = getSymbol("terminal")!.params.find((x) => x.key === "builderNote")!;
    expect(p).toMatchObject({ label: "Note for the builder", type: "text", default: "" });
    expect(FORMAT_VERSION).toBeGreaterThanOrEqual(130);
  });
  test("the pack shows it on its block's line after what to do, once however many of its terminals carry it", () => {
    // The last line under its part since v0.9 E576.
    expect(stripSteps(ks, strip(ks, "X25"))[0]!.lines.find((l) => l.marker)!.do.at(-1)).toBe(`Note: ${NOTE}`);
    // A block of two levels, both its terminals carrying the same one: said once.
    const p = clone(ks);
    const on = blockNumbers(stripBlocks(strip(p, "X7").rs)[0]!);
    for (const e of p.pages.flatMap((pg) => pg.elements)) if (on.includes(e.id)) e.params.builderNote = NOTE;
    const line = stripSteps(p, strip(p, "X7"))[0]!.lines.find((l) => l.part.startsWith("Push-in"))!;
    expect([on.length, line.do.at(-1), line.what.split(NOTE).length - 1]).toEqual([2, `Note: ${NOTE}`, 1]);
  });
  // Typed in the block's page too since v0.9 E553, one value with Draft's (read only before).
  test("the Terminals window says it on its block's row and on its page, from Draft", () => {
    const x25 = strip(ks, "X25");
    expect(tableRows(ks, x25).find((r) => r.kind === "block")!.forBuilder).toBe(NOTE);
    expect(blockRows(ks, x25, stripBlocks(x25.rs)[0]!, 11).find((r) => r.id === "builderNote")).toMatchObject({ value: NOTE, editor: { kind: "text" }, from: "its terminals in Draft" });
    // Its own column of the table since v0.9 E774, typed there.
    const table = readFileSync(new URL("../web/components/TermTable.svelte", import.meta.url), "utf8");
    expect(table).toContain('{ key: "builderNote", label: "Note for the builder", w: 230 }');
    expect(table).toContain('const note = r.forBuilder ?? "";');
  });
  test("kept through Renumber and a file; not drawn", () => {
    const p = clone(ks);
    renumber(p);
    const back = parseProject(JSON.parse(JSON.stringify(p)));
    expect(back.pages.flatMap((pg) => pg.elements).filter((e) => e.params.builderNote === NOTE)).toHaveLength(1);
    const t = ks.pages.flatMap((pg) => pg.elements).find((e) => e.params.builderNote === NOTE)!;
    const prims = getSymbol("terminal")!.draw(t);
    expect(JSON.stringify(prims)).not.toContain("both legs");
  });
});
