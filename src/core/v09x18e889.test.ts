/** v0.9 E889: a volt-free input's own loop is drawn out of its Input and into its Common, whatever else that Common's on. */
import { describe, expect, test } from "bun:test";
import { buildCp02 } from "../bench/cp02";
import { flowOnPage } from "./flow";
import { compile, currentFlow, initialState, toggle } from "./sim";

const p = buildCp02(null).project;
const c = compile(p);
const s0 = initialState(c);
const dry = c.loads.filter((l) => l.kind === "dry");
const pinOf = (node: string) => node.slice(node.lastIndexOf(":") + 1);

/** The wires at a terminal of a plant's or a module's views, each by whether what's in it runs out of the terminal. */
function at(plant: string, pins: readonly string[], s: typeof s0): boolean[] {
  return p.pages.filter((pg) => !pg.ga).flatMap((pg) => {
    const views = new Set(pg.elements.filter((e) => e.params.plant === plant).map((e) => e.id));
    const on = (end: [string, string]) => views.has(end[0]) && pins.includes(end[1]);
    return views.size ? [...flowOnPage(pg, c, s)].flatMap(([id, way]) => { const q = pg.segments.find((x) => x.id === id)!; return on(q.from) ? [way === 1] : on(q.to) ? [way === -1] : []; }) : [];
  });
}

describe("v0.9 E889: a volt-free input's loop", () => {
  /** Each input of a module made by one thing alone, with its module and its two terminals. */
  const made = c.inputs.flatMap((i) => {
    const s = toggle(c, s0, i.el);
    const l = dry.filter((x) => s.energised[x.el] && !s0.energised[x.el]);
    const m = l.length === 1 ? p.plant.find((x) => l[0]!.el.startsWith(`plant:${x.id}:`)) : undefined;
    return m?.module ? [{ s, m, sig: pinOf(l[0]!.a), com: m.module.commons?.[0] ?? [pinOf(l[0]!.b)] }] : [];
  });

  test("runs out of the Input and into the Common, each of them where they're joined inside", () => {
    expect(made.length).toBeGreaterThan(15);
    for (const x of made) {
      const [out, back] = [at(x.m.id, [x.sig], x.s), at(x.m.id, x.com, x.s)];
      expect(out.length).toBeGreaterThan(0);
      expect(back.length).toBeGreaterThan(0);
      expect(out.every((o) => o)).toBe(true);
      expect(back.some((o) => o)).toBe(false);
    }
  });

  test("the panel's own current is as it was, and is what's drawn where a wire has both", () => {
    const { s } = made[0]!;
    const own = currentFlow(c, s, true);
    expect(own.edges.length).toBeGreaterThan(0);
    expect(own.lines.length).toBe(dry.filter((l) => s.energised[l.el]).length);
    // None of the panel's supplies is in it, and nothing of it is in theirs.
    expect(own.edges.some((e) => e.load)).toBe(false);
    expect(currentFlow(c, s).lines.some((x) => own.lines.some((y) => y.el === x.el))).toBe(false);
  });
});
