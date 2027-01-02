/** v0.9.x7 PR 6: the panel's views in colour, lamps, push buttons and handles (v0.9 E270). */
import { describe, expect, test } from "bun:test";
import { readdirSync, readFileSync } from "node:fs";
import { CAP, inkFor, LAYOUT_COLOURS, LENS, TONE } from "./models3d";

const layer = readFileSync("src/web/components/GaLayer.svelte", "utf8");

describe("v0.9 E270: colour for what has a colour to set, on a layout", () => {
  test("the colours, as made: a lamp's lens unlit, a cap by its device, a stop's head red, a handle by its Handle colours", () => {
    expect(LAYOUT_COLOURS.lens("Gn")).toBe(LENS.Gn![0]);
    expect(LAYOUT_COLOURS.lens(undefined)).toBe(LENS.Wh![0]);
    expect(LAYOUT_COLOURS.cap("Rd")).toBe(CAP.Rd!);
    expect(LAYOUT_COLOURS.cap(undefined)).toBe(CAP.Bk!);
    expect(LAYOUT_COLOURS.estop).toBe(TONE.red);
    expect(LAYOUT_COLOURS.handle(false)).toEqual({ collar: TONE.yellow, grip: TONE.red, ink: TONE.black });
    expect(LAYOUT_COLOURS.handle(true).collar).toBe(TONE.dark);
  });
  test("the codes stay, black or white by what reads best on the colour", () => {
    expect(inkFor(TONE.yellow)).toBe("#000000");
    expect(inkFor(LENS.Wh![0])).toBe("#000000");
    for (const c of [TONE.red, LENS.Gn![0], LENS.Bu![0], CAP.Bk!]) expect(inkFor(c)).toBe("#ffffff");
  });
  test("drawn so on a layout: the lens filled, its hatch gone; the cap, the stop's head and the handle's collar and grip", () => {
    expect(layer).toContain('<circle class="lens" class:off={!!lit} {cx} {cy} r={r * 0.72} style:fill={lc} />');
    expect(layer).not.toContain("lens-hatch");
    expect(layer).toContain("{@const capc = lens ? LAYOUT_COLOURS.lens(pc) : LAYOUT_COLOURS.cap(pc)}");
    expect(layer).toContain('pathLength="100" style:fill={LAYOUT_COLOURS.estop} />');
    expect(layer).toContain('<circle class="collar" {cx} {cy} r={m / 2} style:fill={hc.collar} />');
    expect(layer).toContain("style:fill={inkFor(lc)}");
  });
  test("the schematic stays black and white: nothing drawing a sheet's parts reads the layout's colours", () => {
    // The build pack draws the panel, and a lamp on it in its colour (v0.9 E905).
    for (const f of readdirSync("src/web/components").filter((x) => x.endsWith(".svelte") && !["GaLayer.svelte", "PackPrint.svelte", "PackPiece.svelte", "PackTable.svelte"].includes(x))) expect([f, readFileSync(`src/web/components/${f}`, "utf8").includes("LAYOUT_COLOURS")]).toEqual([f, false]);
  });
  test("R22 reworded: the schematic's black and white, colour for what's made with one", () => {
    const rules = readFileSync("docs/rules.md", "utf8");
    expect(rules).toContain("The schematic is black and white; colour is only for what's physically made with a colour to set");
    expect(rules).not.toContain("No Streamlined view, no colour print");
  });
});
