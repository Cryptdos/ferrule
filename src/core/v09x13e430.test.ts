import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { buildKs01 } from "../bench/ks01";
import { letterKey, paramKeyOf, paramRows } from "./partpage";
import { displayTag } from "./tags";

// v0.9 E430 (ruled 25 Dec 2026, 16:49, on mock-up 01): Properties' head says what the part is, then where it is and its
// zone under it; no *Part* group, so nothing is said twice.
const web = (f: string) => readFileSync(new URL(`../web/components/${f}`, import.meta.url), "utf8");
const props = web("Props.svelte");
const ga = web("GaProps.svelte");
const grid = web("PropGrid.svelte");
const { project } = buildKs01(null);
const all = project.pages.flatMap((pg) => pg.elements);
const byTag = (t: string) => all.find((e) => displayTag(e, project) === t)!;

describe("v0.9 E430: the head holds what it is; no Part group", () => {
  test("Draft's head: what it is, and under it where it is and its zone, each whole on hover", () => {
    // Delete beside it since v0.9 E432.
    expect(props).toContain('<div class="phead">\n      <h3 title={partName(one)}>{partName(one)}</h3>');
    expect(props).toContain('<p class="psub" title={at.long}>{at.short}</p>');
    expect(props).toContain('const zone = page.boundaryY !== null ? (el.zone === "external" ? "Field (below boundary)" : "In panel") : "";');
    // The rows that said it again are gone.
    for (const id of ['id: "kind"', 'id: "where"', 'id: "zone"']) expect(props).not.toContain(id);
    expect(props).not.toContain('let c = "Part";');
  });
  test("its kind's settings come first (under General since v0.9 E594), the one deciding its letters first among them (v0.9 E603: it headed Tag and text)", () => {
    expect(letterKey({ symbol: "coil" })).toBe("type");
    expect(letterKey({ symbol: "pushbutton" })).toBe("head");
    expect(letterKey({ symbol: "isolator" })).toBe("function");
    expect(letterKey({ symbol: "lamp" })).toBeUndefined();
    expect(props).toContain("out.push(...(lr ? [lr, ...own.filter((r) => r !== lr)] : own));");
    const lamp = byTag("P1-23");
    const rows = paramRows(project, lamp, "");
    expect(rows.map((r) => paramKeyOf(r.id))).toContain("colour");
    expect(rows.every((r) => r.category === "")).toBe(true);
  });
  test("the grid draws rows of no category under no heading, never folded, and names no category for them", () => {
    expect(grid).toContain("{#if c}");
    expect(grid).toContain("{#if !c || !folded[c]}");
    expect(grid).toContain("{#if pickedRow.category}<p class=\"cat-of\">Category: {pickedRow.category}</p>{/if}");
  });
  test("Panel's head the same: what it is, a part's name after its kind, and where it's edited under it", () => {
    expect(ga).toContain('<div class="phead">\n      <h3 title={title}>{title}</h3>');
    expect(ga).toContain("return name && name !== \"A device\" ? `${kind}: ${name}` : kind;");
    expect(ga).not.toContain('id: "editedOn"');
    expect(ga).not.toContain('let c = "Part";');
  });
});
