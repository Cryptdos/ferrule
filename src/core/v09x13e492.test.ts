/** v0.9.x13 PR 8: a block's connection numbers at the strip's edges in the pack's picture (v0.9 E492, ruled 26 Dec 2026, 12:07). */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { buildKs01 } from "../bench/ks01";
import { stripSteps } from "./buildpack";
import type { Project } from "./model";
import { renumber } from "./renumber";
import { placedStrips, type PlacedStrip } from "./strips";

const ks = buildKs01(null).project;
const strip = (p: Project, n: string): PlacedStrip => placedStrips(p).find((q) => q.rs.strip === n)!;
const pic = (p: Project, n: string) => stripSteps(p, strip(p, n))[0]!.pic;

describe("v0.9 E492: a block of three or four connections, each connection's number at its end", () => {
  test("KS-01's X21: field 1 and 2 over the strip, panel 1 and 2 under it, its marker one number (v0.9 E483), no one callout", () => {
    const b = pic(ks, "X21").find((q) => q.kinds.length)!;
    expect(b.ends).toEqual({ field: ["3", "3"], panel: ["3", "3"] });
    expect(b.tags).toEqual(["3"]);
    expect(b.callout).toBeUndefined();
  });
  test("numbered by terminal, the ring's own numbers at their ends, as its connections hold them", () => {
    const p: Project = JSON.parse(JSON.stringify(ks));
    p.distributions.find((d) => d.tag === 3)!.numberByTerminal = true;
    renumber(p);
    const b = pic(p, "X21").find((q) => q.kinds.length)!;
    expect(b.ends!.field).toHaveLength(2);
    expect(b.ends!.panel).toHaveLength(2);
    expect(new Set([...b.ends!.field, ...b.ends!.panel]).size).toBe(4);
  });
  test("a block of two connections keeps its one callout over the strip; a block with no numbers has none (X31)", () => {
    expect(pic(ks, "X24").filter((q) => q.kinds.length).every((q) => q.ends === undefined && !!q.callout)).toBe(true);
    expect(pic(ks, "X31").filter((q) => q.ends).every((q) => q.ends!.field.length + q.ends!.panel.length === 0)).toBe(true);
  });
  test("drawn: the panel side's under the strip and its rail, down a dashed leader from the block's foot; fanned out from across it", () => {
    const src = readFileSync(new URL("../web/components/PackPrint.svelte", import.meta.url), "utf8");
    // Laid out in the core since v0.9 E571, which pages the list over the picture's band.
    const core = readFileSync(new URL("./strippic.ts", import.meta.url), "utf8");
    expect(core).toContain("const ends = q.ends ? ((turned ? !under : under) ? q.ends.panel : q.ends.field) : [];");
    expect(core).toContain("const cu = picCallouts(st.pic, !!st.turned, xs, k, true);");
    expect(src).toContain("{@const cu = lay.cu}");
    expect(src).toContain(`<line class="sp-leader" x1={c.from} y1={py + band.h / 2 + (q.h * sp.k) / 2} x2={c.x} y2={ty - 0.3} />`);
    expect(core).toContain("const x = mid + (n - (texts.length - 1) / 2) * pitch;");
  });
});
