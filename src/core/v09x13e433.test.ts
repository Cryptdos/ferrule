import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { buildKs01 } from "../bench/ks01";
import { chooserFor } from "./partpage";
import { blockRows, stripRows } from "./termpage";
import { placedStrips } from "./strips";

// v0.9 E433 (ruled 16:51, on mock-up 02): *Terminals on* a drop-down, as 08:24's rule has it (four names don't fit one
// line); every choices row written by hand checked against the same rule.
const web = (f: string) => readFileSync(new URL(`../web/components/${f}`, import.meta.url), "utf8");
const props = web("Props.svelte");
const opts = (...ls: string[]) => ls.map((l) => ({ value: l.toLowerCase(), label: l }));

describe("v0.9 E433: Terminals on a drop-down; every hand-written choices row by the rule", () => {
  test("Terminals on goes by chooserFor, so its four names are a drop-down", () => {
    expect(props).toMatch(/id: "termsOn"[^\n]*editor: chooserFor\(/);
    expect(chooserFor(opts("Top", "Bottom", "Left", "Right")).kind).toBe("select");
  });
  test("no choices row is written by hand in Draft's, Panel's or the Terminals window's grid: each goes by the rule", () => {
    for (const f of ["Props.svelte", "GaProps.svelte"]) expect(web(f)).not.toContain('kind: "choices"');
    expect(readFileSync(new URL("./termpage.ts", import.meta.url), "utf8")).not.toContain('kind: "choices"');
    // What fits stays a selection row (Under · Down, Chain · Baseline, 1 · 2 · 3); what doesn't is a drop-down.
    expect(chooserFor(opts("Under", "Down")).kind).toBe("choices");
    expect(chooserFor(opts("Chain", "Baseline")).kind).toBe("choices");
    expect(chooserFor(opts("A picture", "The project's logo")).kind).toBe("select");
    expect(chooserFor(opts("Field side", "Panel side")).kind).toBe("select");
  });
  test("the Terminals window's strip: Markers' Field side and Panel side a drop-down; a block's Levels still a selection row", () => {
    const { project } = buildKs01(null);
    const ps = placedStrips(project)[0]!;
    const markers = stripRows(project, ps.rs.strip).find((r) => r.id === "s.markers")!;
    expect(markers.editor.kind).toBe("select");
    const block = ps.pieces.find((p) => p.kind === "block" && p.piece?.kind === "block")!.piece!;
    if (block.kind === "block") expect(blockRows(project, ps, block, 1).find((r) => r.id === "levels")!.editor.kind).toBe("choices");
  });
  test("the Devices window's boxed rows stay boxed, as 07:20 ruled", () => {
    expect(web("DeviceProps.svelte")).toContain('editor: { kind: "choices", options: [opt("", "–"), ...listOf("poles")] }');
  });
});
