/** v0.9.x14 PR 6: the common stacks in groups that fold, each with its face (v0.9 E542, as drafted). */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { blockShapes } from "../core/termdraw";
import { TERM_STACKS, fnColour, stackSizes } from "../core/termrules";

const w = readFileSync(new URL("./components/PanelWindow.svelte", import.meta.url), "utf8");
const face = readFileSync(new URL("./components/TermFace.svelte", import.meta.url), "utf8");

describe("v0.9 E542: the common stacks in groups that fold", () => {
  test("Push-in and Screw, and One, Two and Three levels in each, each a head that folds, folded to start, its count beside it", () => {
    expect(w).toContain("let openStacks = $state(new Set<string>());");
    expect(w).toContain('<button class="shead fold" aria-expanded={!shut} onclick={() => flipStacks(c)}');
    expect(w).toContain('{@const key = `${c}:${n}`}');
    expect(w).toContain('<button class="sgroup fold" aria-expanded={openStacks.has(key)} onclick={() => flipStacks(key)}');
    expect(w).toContain('{n === 1 ? "One level" : n === 2 ? "Two levels" : "Three levels"} · {these.length}</button>');
    expect(w).toContain("{#if openStacks.has(key)}");
  });
  test("each tile with its face at its left, from the one geometry, at its smallest size, in its colour by its function, upright", () => {
    expect(w).toContain('<TermFace shapes={stackFace(st, c)} w={body[0]} h={body[1]} label="{name}, its face at {sizes[0]} mm²" />');
    expect(w).toContain('return blockShapes({ w, h, colour: fnColour(levels) ?? "Be" }, levels, c, size, [], "field", { text: false });');
    expect(face).toContain('viewBox="-0.6 -1.6 {w + 1.2} {h + 2.2}"');
    // Its marks drawn too (an earth's symbol), never a number: none is given it.
    expect(face).toContain("<text x={s.x} y={s.y} font-size={s.size}");
    // Every stack has a face to draw at its first size, for each connection it comes in; a fused one black, an earth green and yellow.
    for (const st of TERM_STACKS)
      for (const c of ["push", "screw"] as const) {
        if (!st[c]) continue;
        const z = stackSizes(st, c)[0]!;
        const [bw, bh] = st[c]![String(z)]!;
        const levels = st.levels.map((fn) => ({ fn }));
        const shapes = blockShapes({ w: bw, h: bh, colour: fnColour(levels) ?? "Be" }, levels, c, z, [], "field", { text: false });
        expect(shapes.length).toBeGreaterThan(0);
        expect(shapes.filter((s) => s.t === "text").every((s) => s.t === "text" && s.text === "⏚")).toBe(true);
      }
    expect(fnColour([{ fn: "fuse" }])).toBe("Bk");
    expect(fnColour([{ fn: "earth" }])).toBe("GnYe");
  });
});
