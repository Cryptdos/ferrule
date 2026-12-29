import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { buildKs01 } from "../bench/ks01";
import { paramId, paramRows, paramSwatch } from "./partpage";
import { blockRows } from "./termpage";
import { placedStrips } from "./strips";
import { displayTag } from "./tags";
import { swatchCss } from "./wirecolours";

// v0.9 E435 (ruled 16:52, on mock-up 03): a colour picked from a list shows its swatch at rest and in its list, as a
// supply's does: a lamp's colour, and the Terminals window's block colour.
const grid = readFileSync(new URL("../web/components/PropGrid.svelte", import.meta.url), "utf8");
const { project } = buildKs01(null);
const all = project.pages.flatMap((pg) => pg.elements);
const byTag = (t: string) => all.find((e) => displayTag(e, project) === t)!;

describe("v0.9 E435: swatches on a lamp's colour and a terminal's", () => {
  test("a lamp's own colour is the grid's colour editor, each choice with its swatch", () => {
    const row = paramRows(project, byTag("P1-23"), "").find((r) => r.id === paramId("colour"))!;
    expect(row.editor.kind).toBe("colour");
    if (row.editor.kind === "colour") {
      // Least severe first since v0.9 E608.
      expect(row.editor.options.map((o) => o.value)).toEqual(["Wh", "Gn", "Bu", "Ye", "Rd"]);
      expect(row.editor.options.every((o) => !!o.swatch)).toBe(true);
    }
  });
  test("one its device sets shows the device's swatch at rest, read only", () => {
    const row = paramRows(project, byTag("P1-28"), "").find((r) => r.id === paramId("colour"))!;
    expect(row.editor.kind).toBe("read");
    expect(row.swatch).toBe(swatchCss(row.value));
  });
  test("a swatch is a core colour's, green-yellow its two halves; a highlight's as it's drawn; none for a setting that isn't a colour", () => {
    expect(swatchCss("GnYe")).toContain("linear-gradient");
    expect(paramSwatch({ symbol: "highlight" }, { key: "colour" }, "yellow")).toContain("rgba(");
    expect(paramSwatch({ symbol: "lamp" }, { key: "testPin" }, "Rd")).toBeUndefined();
  });
  test("the Terminals window's block colour lists its swatches, the grid drawing its own list with them", () => {
    const ps = placedStrips(project)[0]!;
    const block = ps.pieces.find((p) => p.kind === "block" && p.piece?.kind === "block")!.piece!;
    if (block.kind !== "block") throw new Error("no block");
    const colour = blockRows(project, ps, block, 1).find((r) => r.id === "colour")!;
    expect(colour.editor.kind).toBe("colour");
    if (colour.editor.kind === "colour") expect(colour.editor.options.every((o) => !!o.swatch)).toBe(true);
    expect(grid).toContain('<div class="swlist" role="listbox"');
    expect(grid).toContain('{#if o.swatch}<span class="swatch" style:background={o.swatch}></span>{:else}<span class="swatch none"></span>{/if}<span>{o.label}</span>');
    expect(grid).not.toContain('{#if e.kind === "colour" && !r.mixed}');
  });
});
