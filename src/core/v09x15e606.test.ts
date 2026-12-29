import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { buildKs01 } from "../bench/ks01";
import { pastedValue } from "./grid";
import { clone } from "./model";
import { setWireColour } from "./ops";
import { wireRows } from "./wirepage";

// v0.9 E606 (ruled 29 Dec 2026, 01:08, as drafted): a setting that doesn't apply as the thing's set shows greyed, its
// label and value faint, its hover and the pane saying why. Its first case: a wire's Stripe on green-yellow, or with no
// core colour picked by hand. A read-only row that does apply stays as it was.
const grid = readFileSync(new URL("../web/components/PropGrid.svelte", import.meta.url), "utf8");
const { project, wires } = buildKs01(null);
const pageOf = (p: typeof project, id: string) => p.pages.find((pg) => pg.segments.some((s) => s.id === id))!;
const stripeOf = (p: typeof project, id: string) => {
  const pg = pageOf(p, id);
  return wireRows(p, pg, pg.segments.find((s) => s.id === id)!).find((r) => r.id === "stripe")!;
};

describe("v0.9 E606: a setting that doesn't apply shows greyed", () => {
  test("a wire set to green-yellow: Stripe greyed, its why said; set to blue, Stripe offered again", () => {
    const p = clone(project);
    const id = wires.s1!.id;
    setWireColour(p, pageOf(p, id).id, [id], "GnYe");
    const gy = stripeOf(p, id);
    expect(gy.off).toBe("Green-yellow is one pick, and takes no stripe");
    expect(gy.editor.kind).toBe("read");
    setWireColour(p, pageOf(p, id).id, [id], "Bu");
    const bu = stripeOf(p, id);
    expect(bu.off).toBeUndefined();
    expect(bu.editor.kind).toBe("colour");
  });
  test("with no core colour picked by hand, Stripe is greyed too, saying a colour's to be picked first", () => {
    const s = stripeOf(project, wires.s1!.id);
    expect(wires.s1!.colourSet).toBeUndefined();
    expect(s.off).toBe("Auto takes no stripe: pick a core colour by hand first");
    // What a stripe is stays the row's why, under it in the pane.
    expect(s.why).toBe("Blue with a white stripe is Bu and Wh, printed Bu/Wh");
  });
  test("a greyed row takes nothing pasted", () => {
    expect(pastedValue(stripeOf(project, wires.s1!.id), "Wh")).toBeNull();
  });
  test("the grid draws it: the row's class, its label's and value's hover, faint, and its why in the pane", () => {
    expect(grid).toContain("class:off={!!r.off}");
    expect(grid).toContain("title={r.off ? `${r.label}: ${r.off}`");
    expect(grid).toContain('<span class="value" role="gridcell" title={r.off ?? undefined}>');
    expect(grid).toMatch(/\.row\.off \.label,\s*\.row\.off \.value \{\s*opacity: 0\.42;/);
    expect(grid).toContain('{#if pickedRow.off && pickedRow.off !== pickedRow.why}<p class="off">{pickedRow.off}</p>{/if}');
  });
  test("a read-only row that applies (a part's tag from Renumber) isn't greyed", () => {
    const rows = wireRows(project, pageOf(project, wires.s1!.id), wires.s1!);
    expect(rows.find((r) => r.id === "route")!.off).toBeUndefined();
  });
});
