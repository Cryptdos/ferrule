import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";

const src = (f: string) => readFileSync(new URL(`./components/${f}`, import.meta.url), "utf8");

describe("v0.9 E35: the Mounting list closes on a click beside it", () => {
  const ga = src("GaProps.svelte");
  const grid = src("PropGrid.svelte");
  // Since v0.9 E414 a row of the property grid: its word in the row's label cell, the list in its value's, apart.
  test("its label is its word alone, apart from the list, so a click beside it in Properties doesn't reach the list", () => {
    expect(ga).toContain('add({ id: "mount", category: c, label: "Mounting", value: it.mount ?? "", editor: { kind: "select"');
    // No label holds a grid's list: a label round it sent a click beside the word, off the list, to the list, opening it again.
    const labels = [...grid.matchAll(/<label\b[^>]*>([\s\S]*?)<\/label>/g)].map((m) => m[1]!);
    expect(labels.some((b) => b.includes("<select"))).toBe(false);
    // Its whole value its hover (v0.9 E431).
    expect(grid).toContain('<select class="in" value={r.mixed ? "\\u0000" : r.value} title={whole(r)} aria-label={r.label}');
  });
  test("laid out as the rows around it: its word in the label column, the list across the value column", () => {
    // A colour list (v0.9 E435) is Ferrule's own, its branch apart; a drop-down's the browser's, in the value's cell.
    expect(grid).toContain('{:else if e.kind === "select"}');
    expect(ga).toContain('<div class="gagrid"><PropGrid rows={withChecks(gaRows, editor.findings, [one.id])}');
  });
});
