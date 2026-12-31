/** v0.9.x13 PR 7: a note for the builder on a terminal (v0.9 E484). */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { buildKs01 } from "../bench/ks01";
import { stripSteps } from "./buildpack";
import { FORMAT_VERSION, clone, type Project } from "./model";
import { renumber } from "./renumber";
import { placedStrips, stripBlocks, type PlacedStrip } from "./strips";
import { getSymbol } from "./symbols";
import { blockRows } from "./termpage";
import { tableRows } from "./termtable";
import { parseProject } from "./validate";

const ks = buildKs01(null).project;
const strip = (p: Project, n: string): PlacedStrip => placedStrips(p).find((q) => q.rs.strip === n)!;
// On two blocks of three connections since v0.9 E577 (*… from these four*, on one block of four, before).
const NOTE = "Door and panel 24 V rings: run them from these two blocks";

describe("v0.9 E484: a note for the builder on a terminal", () => {
  test("a line of text in a terminal's Properties, empty to start; a file holding one is of format 130", () => {
    const p = getSymbol("terminal")!.params.find((x) => x.key === "builderNote")!;
    expect(p).toMatchObject({ label: "Note for the builder", type: "text", default: "" });
    expect(FORMAT_VERSION).toBeGreaterThanOrEqual(130);
  });
  test("the pack shows it on its block's line after what to do, once however many of its terminals carry it", () => {
    const x21 = strip(ks, "X21");
    // Its first block's three terminals each carry it (v0.9 E577: two blocks of three connections, six terminals).
    const ids = stripBlocks(x21.rs)[0]!.levels.flatMap((l) => Object.values(l.on ?? {}));
    expect(ks.pages.flatMap((pg) => pg.elements).filter((e) => ids.includes(e.id) && e.params.builderNote === NOTE)).toHaveLength(3);
    const line = stripSteps(ks, x21)[0]!.lines.find((l) => l.marker)!;
    // The last line under its part since v0.9 E576.
    expect(line.do.at(-1)).toBe(`Note: ${NOTE}`);
    expect(line.what.split(NOTE).length - 1).toBe(1);
  });
  // Typed in the block's page too since v0.9 E553, one value with Draft's (read only before).
  test("the Terminals window says it on its block's row and on its page, from Draft", () => {
    const x21 = strip(ks, "X21");
    expect(tableRows(ks, x21).find((r) => r.kind === "block")!.forBuilder).toBe(NOTE);
    expect(blockRows(ks, x21, stripBlocks(x21.rs)[0]!, 9).find((r) => r.id === "builderNote")).toMatchObject({ value: NOTE, editor: { kind: "text" }, from: "its terminals in Draft" });
    // Its own column of the table since v0.9 E774, typed there.
    const table = readFileSync(new URL("../web/components/TermTable.svelte", import.meta.url), "utf8");
    expect(table).toContain('{ key: "builderNote", label: "Note for the builder", w: 230 }');
    expect(table).toContain('const note = r.forBuilder ?? "";');
  });
  test("kept through Renumber and a file; not drawn", () => {
    const p = clone(ks);
    renumber(p);
    const back = parseProject(JSON.parse(JSON.stringify(p)));
    expect(back.pages.flatMap((pg) => pg.elements).filter((e) => e.params.builderNote === NOTE)).toHaveLength(6);
    const t = ks.pages.flatMap((pg) => pg.elements).find((e) => e.params.builderNote === NOTE)!;
    const prims = getSymbol("terminal")!.draw(t);
    expect(JSON.stringify(prims)).not.toContain("run them");
  });
});
