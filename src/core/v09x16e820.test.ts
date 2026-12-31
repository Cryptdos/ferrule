/** v0.9 E820 (ruled 30 Dec 2026, 21:18; the build's third PR): Panel's size tables on the grid. */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { GA_SIZES, gaSizes } from "./ga";
import { newProject } from "./model";
import { setGaSize } from "./ops";
import { parseProject } from "./validate";

const web = (f: string) => readFileSync(new URL(`../web/components/${f}`, import.meta.url), "utf8");

describe("v0.9 E820: Panel's size tables", () => {
  test("a generic size of the project's own; emptied, or typed as Ferrule has it, Ferrule's again", () => {
    const p = newProject("t");
    const start = GA_SIZES.relay!;
    setGaSize(p, "relay", { w: 20 });
    expect([p.gaSizes, gaSizes(p).relay!.w, gaSizes(p).relay!.h]).toEqual([{ relay: { w: 20 } }, 20, start.h]);
    setGaSize(p, "relay", { h: 77 });
    setGaSize(p, "relay", { w: null });
    expect(p.gaSizes).toEqual({ relay: { h: 77 } });
    // A file made with one reads it back.
    expect(parseProject(JSON.parse(JSON.stringify(p))).gaSizes).toEqual({ relay: { h: 77 } });
    setGaSize(p, "relay", { h: start.h });
    expect(p.gaSizes).toBeUndefined();
    setGaSize(p, "mcb", { w: 17.5, h: 88 });
    setGaSize(p, "mcb", null);
    expect(p.gaSizes).toBeUndefined();
  });
  test("a figure that isn't one is refused: emptied, it was drawn 0 mm wide", () => {
    const p = newProject("t");
    for (const w of [0, -4, Number.NaN]) expect(() => setGaSize(p, "relay", { w })).toThrow("more than 0");
    expect(() => setGaSize(p, "nothing", { w: 4 })).toThrow("No kind of part");
    expect(p.gaSizes).toBeUndefined();
  });
  test("the window's three, bold where the project's own", () => {
    const w = web("PanelWindow.svelte");
    for (const s of ["groups={sizeRows}", "groups={widthRows}", "groups={heightRows}"]) expect(w).toContain(s);
    expect(w).toContain("strong: own !== undefined");
  });
});
