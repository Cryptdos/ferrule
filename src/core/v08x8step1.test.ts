/** v0.8.x8 step 1: no Streamlined view and no colour print (E140, E152); a drop onto a rail prints no number on any drawing. */
import { describe, expect, test } from "bun:test";
import { AvoidLib } from "libavoid-js";
import { buildKs01 } from "../bench/ks01";
import { buildCp02 } from "../bench/cp02";
import * as symbols from "./symbols";
import { isBar } from "./symbols";
import { legLabels } from "./wires";
import { barColour } from "./wirecolours";
import type { Page, Project, Segment } from "./model";
import { refreshConductors } from "./conductors";
import { renumber } from "./renumber";

await AvoidLib.load();
const { project: p } = buildKs01(AvoidLib.getInstance());

const onBar = (pg: Page, s: Segment) => [s.from[0], s.to[0]].some((id) => isBar(pg.elements.find((e) => e.id === id)));
// A rail or block on a supply: one on none leaves a wire its own number (E152), as KS-01 sheet 30's local rails do.
const onSupplyBar = (pg: Page, s: Segment) => [s.from[0], s.to[0]].some((id) => {
  const el = pg.elements.find((e) => e.id === id);
  return isBar(el) && !!el?.params.dist;
});
const drops = p.pages.flatMap((pg) => pg.segments.filter((s) => onSupplyBar(pg, s)).map((s) => ({ pg, s })));

describe("E152: a drop onto a rail or block prints no number, on every drawing", () => {
  test("KS-01 has drops to try it on", () => {
    expect(drops.length).toBeGreaterThan(5);
  });
  test("no drop prints a number", () => {
    for (const { pg, s } of drops) expect(legLabels(p, pg).get(s.id)?.number).toBeUndefined();
  });
  test("a drop onto a rail with no number of its own keeps the wire's: CP-02's UPS output rails, made local again", () => {
    const { project: q } = buildCp02(null);
    // Since v0.8 E232 they're a supply of their own, marked UL and UN: taken off it, they're the case again.
    const ups = q.distributions.filter((d) => d.name === "UL" || d.name === "UN").map((d) => d.id);
    for (const pg of q.pages) for (const e of pg.elements) if (isBar(e) && ups.includes(String(e.params.dist))) delete e.params.dist;
    refreshConductors(q);
    renumber(q);
    // Each sheet's labels once (v0.8.x10: a wire's feed colour, E268, is worked out once a sheet).
    const kept = q.pages.flatMap((pg) => {
      const labels = legLabels(q, pg);
      return pg.segments.filter((s) => onBar(pg, s)).map((s) => ({ s, l: labels.get(s.id) })).filter(({ l }) => l?.number);
    });
    expect(kept.length).toBeGreaterThan(0);
    for (const { l } of kept) expect(l!.number).toMatch(/^\d+-\d+$/);
  }, 30_000);
  test("a wire that isn't a drop still prints its number where the rules say", () => {
    const numbered = p.pages.flatMap((pg) => [...legLabels(p, pg)].filter(([id, l]) => l.number && !onBar(pg, pg.segments.find((s) => s.id === id)!)));
    expect(numbered.length).toBeGreaterThan(20);
  });
  test("a drop's colour isn't printed, unless set by hand to differ from the rail's", () => {
    const { pg, s } = drops.find(({ pg, s }) => {
      const bar = pg.elements.find((e) => e.id === s.from[0] || e.id === s.to[0])!;
      return !!barColour(p, bar);
    })!;
    const bar = pg.elements.find((e) => isBar(e) && (e.id === s.from[0] || e.id === s.to[0]))!;
    const railColour = barColour(p, bar);
    const withLeg = (patch: Partial<Segment>): Project => ({
      ...p,
      pages: p.pages.map((x) => (x.id === pg.id ? { ...x, segments: x.segments.map((y) => (y.id === s.id ? { ...y, ...patch, showColour: true } : y)) } : x)),
    });
    const colourOf = (q: Project) => legLabels(q, q.pages.find((x) => x.id === pg.id)!).get(s.id)?.colour;
    // Its own colour, the rail's, followed by itself: not printed.
    expect(colourOf(withLeg({ colour: railColour, colourSet: false }))).toBeUndefined();
    // Set by hand to the rail's own colour: still not printed.
    expect(colourOf(withLeg({ colour: railColour, colourSet: true }))).toBeUndefined();
    // Set by hand to another: printed, so it says what it is.
    const other = railColour === "Vi" ? "Pk" : "Vi";
    expect(colourOf(withLeg({ colour: other, colourSet: true }))).toBe(other);
  });
});

describe("E140, E152: the view and the colour print are gone", () => {
  test("no rule that hides text", () => {
    expect("streamlinedHides" in symbols).toBe(false);
    expect("streamlinedHidesWire" in symbols).toBe(false);
  });
});
