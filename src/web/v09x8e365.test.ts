/** v0.9.x8 PR 2: Duplicate: each range its own *Put in* (E365). */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";

describe("v0.9 E365", () => {
  test("each range has its own Put in, a new system made there, so two ranges go into two new systems as one undo", () => {
    const s = readFileSync("src/web/components/DuplicateDialog.svelte", "utf8");
    expect(s).toContain('onpick={(name) => (r.into = name)} onnew={(name) => ((r.newSystem = name), (r.into = name))}');
    expect(s).toContain("for (const s of madeHere) if (!(p.systems ?? []).includes(s)) addSystem(p, s);");
    expect(s).toContain("const c = toMake[Math.floor(i / rows.length)];");
    // One *Put copies in* only for blank copies, which have no ranges.
    expect(s).toMatch(/\{#if blank\}\s*<div class="k">Put copies in<\/div>/);
  });
});
