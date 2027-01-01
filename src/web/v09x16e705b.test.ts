import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { MANY, SPARE, lineTops, linesDrawn } from "./gridsight";
import { plantById, settleProject, withElementIndex } from "../core/elementindex";
import { newProject } from "../core/model";
import { addPlant } from "../core/ops";
import { cellOf, plantRows } from "../core/plantgrid";

// E705 over E735: with a lot of rows, a grid draws those in sight and no more. Found timing it for the as-is review (31 Dec
// 2026): on the FCU test set, 4,065 plant, every word typed held the page for twelve seconds.

let seed = 0x5eed;
const rnd = (n: number) => Math.floor(((seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff) * n);

describe("which lines of a long grid are drawn", () => {
  test("each line starts where the one before it ends, a heading's own height and a row's", () => {
    expect([...lineTops(["head", "row", "row", "empty"], (l) => (l === "head" ? 30 : 26))]).toEqual([0, 30, 56, 82, 108]);
    expect([...lineTops([], () => 26)]).toEqual([0]);
  });

  test("those in sight and a few each side of them, never the whole of it", () => {
    const tops = lineTops(Array.from({ length: 4065 }), () => 26);
    const [[from, to]] = linesDrawn(tops, 26_000, 26_600) as [[number, number]];
    // In sight, 1000 to 1023: they're in it, with the spare either side.
    expect(from).toBe(Math.floor((26_000 - SPARE) / 26));
    expect(to).toBe(Math.floor((26_600 + SPARE) / 26));
    expect(to - from).toBeLessThan(MANY);
  });

  test("scrolled anywhere, nothing in sight is left out, and the cursor's line is always there", () => {
    for (let k = 0; k < 400; k++) {
      const n = 2 + rnd(3000);
      const tall = Array.from({ length: n }, () => (rnd(9) ? 26 : 31));
      const tops = lineTops(tall, (h) => h);
      const [top, high, here] = [rnd(tops[n]! + 900) - 200, rnd(900), rnd(3) ? rnd(n) : -1];
      const runs = linesDrawn(tops, top, top + high, here);
      const drawn = runs.flatMap(([a, b]) => Array.from({ length: b - a + 1 }, (_, i) => a + i));
      // In the grid's order, each once.
      expect(drawn).toEqual([...new Set(drawn)].sort((a, b) => a - b));
      expect(drawn[0]).toBeGreaterThanOrEqual(0);
      expect(drawn[drawn.length - 1]).toBeLessThan(n);
      for (let i = 0; i < n; i++) if (tops[i + 1]! > top && tops[i]! < top + high) expect(drawn).toContain(i);
      // Scrolled by less than they're drawn afresh at, what's come into sight is there already.
      const on = top + SPARE / 2;
      for (let i = 0; i < n; i++) if (tops[i + 1]! > on && tops[i]! < on + high) expect(drawn).toContain(i);
      if (here >= 0) expect(drawn).toContain(here);
    }
  });

  test("a box not measured yet, or a cursor on a line that's gone, still draws the start of it", () => {
    const tops = lineTops(Array.from({ length: 500 }), () => 26);
    expect(linesDrawn(tops, 0, 0)[0]![0]).toBe(0);
    expect(linesDrawn(tops, 0, 600, 500)).toEqual(linesDrawn(tops, 0, 600));
  });

  test("the grid draws by it, the rest a bare line as tall as they'd be; a short one whole", () => {
    const src = readFileSync(new URL("./components/DataGrid.svelte", import.meta.url), "utf8");
    expect(src).toContain("const tops = $derived(lines.length > MANY ? lineTops(lines, (l) => (l.kind === \"row\" && high.get(l.r.id)) || tall[l.kind]) : null);");
    expect(src).toContain("{#each drawn as l (");
    expect(src).not.toContain("{#each lines as l (");
    // Nothing else looks for a row on the page: a row out of sight isn't there to be found.
    expect(src.match(/querySelector(All)?(<[^>]*>)?\([^)]*(tr\.row|data-row|data-line)/g) ?? []).toEqual([]);
  });
});

describe("a plant found by its id", () => {
  const p = newProject("ids");
  for (let i = 0; i < 40; i++) addPlant(p, `FCU-${i}`);

  test("the same plant as looking for it, kept or not", () => {
    for (const x of p.plant) expect(plantById(p, x.id)).toBe(x);
    expect(plantById(p, "none")).toBeUndefined();
    withElementIndex(p, () => p.plant.forEach((x) => expect(plantById(p, x.id)).toBe(x)));
    // Out of that work, one put in is found at once: nothing's kept of a project that can change.
    const late = addPlant(p, "FCU-LATE");
    expect(plantById(p, late.id)).toBe(late);
  });

  test("a project the editor holds is gone through once, however many cells ask", () => {
    let gone = 0;
    const held = { ...p, plant: new Proxy(p.plant, { get: (t, k) => (k === "find" && gone++, Reflect.get(t, k)) }) };
    settleProject(held);
    for (const r of plantRows(held)) for (const c of ["system", "tag", "power", "point", "type"] as const) cellOf(held, r, c);
    expect(gone).toBe(0);
  });
});
