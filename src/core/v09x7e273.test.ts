/** v0.9.x7 PR 7: a terminal's colour (E273), a block's own since v0.9 E397 (C7: beige the standard). */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { buildKs01 } from "../bench/ks01";
import { buildPack, stripBuildRows } from "./buildpack";
import { TERMINAL_COLOURS, terminalColourName } from "./devices";
import { CONDUCTOR_CSS, LAYOUT_COLOURS, TERMINAL_CSS } from "./models3d";
import { panel3d } from "./panel3d";
import type { Solid } from "./solids";
import { placedStrips, stripItem } from "./strips";
import { EARTH_GREEN } from "./termmodels3d";
import { pushIn } from "./pushin.testkit";

const src = (f: string) => readFileSync(new URL(f, import.meta.url), "utf8");
const flat = (ss: Solid[]): Solid[] => ss.flatMap((s) => (s.t === "group" ? [s, ...flat(s.parts)] : [s]));
const { project: ks } = buildKs01(null);
pushIn(ks);

describe("v0.9 E273: a terminal's colour, its block's since v0.9 E397", () => {
  test("from its own list, beige to start; an earth block green and yellow by its function", () => {
    expect(TERMINAL_COLOURS.map((c) => c.label)).toEqual(["Beige", "Light grey", "Grey", "Blue", "Brown", "Black", "Yellow", "Orange", "Red", "White", "Green"]);
    expect(terminalColourName("GnYe")).toBe("Green and yellow");
    // Beige as its mock-up has it, more a mocha than a grey.
    expect(TERMINAL_CSS.Be).toBe("#d3c7ad");
  });
  // Its earths' green the anatomy's since v0.9 E453.
  test("in 3D: KS-01's X5 grey and blue by its blocks, its earths green; X0's beige, its fused block black (v0.9 E481)", () => {
    const m = panel3d(ks)!;
    const colours = (strip: string) => {
      const id = stripItem(placedStrips(ks).find((q) => q.rs.strip === strip)!).id;
      return new Set(flat(m.blocks.find((b) => b.id === id)!.model!).flatMap((s) => (s.t === "prism" ? [s.c] : [])));
    };
    const x5 = colours("X5");
    expect([TERMINAL_CSS.Gy, TERMINAL_CSS.Bu, EARTH_GREEN].every((c) => x5.has(c!))).toBe(true);
    expect(x5.has(TERMINAL_CSS.Be!)).toBe(false);
    const x0 = colours("X0");
    // Its fused block black by its function since v0.9 E481, where it took the strip's beige.
    expect([TERMINAL_CSS.Be, TERMINAL_CSS.Bk, EARTH_GREEN].every((c) => x0.has(c!))).toBe(true);
  });
  test("on a layout: each block filled in its colour, its numbers inked to read on it; a distribution block in what it carries", () => {
    const ga = src("../web/components/GaLayer.svelte");
    expect(ga).toContain('q.kind === "block" ? LAYOUT_COLOURS.terminal(q.colour)');
    expect(ga).toContain("style:fill={tc ? inkFor(tc) : undefined} style:stroke={tc}");
    expect(ga).toContain('one?.symbol === "busbar" ? LAYOUT_COLOURS.conductor(barColour(project, one))');
    expect(LAYOUT_COLOURS.terminal("Bu")).toBe(TERMINAL_CSS.Bu!);
    expect(LAYOUT_COLOURS.conductor("Bn")).toBe(CONDUCTOR_CSS.Bn!);
    // Orange as a wire's code is written (Og), so a block on an orange conductor is orange in 3D too.
    expect(CONDUCTOR_CSS.Og).toBeTruthy();
  });
  test("in the build pack: the colour in each pick list line's words (v0.9 E413: a column before), on each block's line and in the strip's build-out", () => {
    const x5 = buildPack(ks).find((pg) => pg.strip?.name === "X5")!.strip!;
    expect(x5.pick!.some((r) => "colour" in r)).toBe(false);
    // Its end plates under the blocks they close since v0.9 E575, said by them (*End plate, for it*).
    expect(x5.pick!.map((r) => r.what.match(/, (grey|blue|green and yellow)$/)?.[1]).filter(Boolean)).toEqual(["grey", "blue", "blue", "green and yellow"]);
    expect(x5.lines.filter((l) => /^(Push-in|Screw), .* (grey|blue|green and yellow)$/.test(l.part)).length).toBe(9);
    const ps = placedStrips(ks).find((q) => q.rs.strip === "X5")!;
    expect(stripBuildRows(ks, ps).map((r) => r.what)).toEqual(expect.arrayContaining(["3 × Feed-through, 2.5 mm², push-in, grey", "2 × Feed-through, 2.5 mm², push-in, blue", "Feed-through / Feed-through, 2.5 mm², push-in, blue", "2 × Earth, 2.5 mm², screw, green and yellow"]));
    const pp = src("../web/components/PackPrint.svelte");
    expect(pp).not.toContain(">Colour</text>");
  });
});
