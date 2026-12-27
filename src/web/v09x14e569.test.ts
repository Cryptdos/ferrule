import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";

// v0.9 E569 (ruled 27 Dec 2026, 07:27): a category's action drawn as the grid's links are (its words in the link colour,
// no box), at its heading's right as now; the heading still folds on a click anywhere else on it. Found on 0.9.158: New
// from part… a boxed button in Properties' Device heading.
const grid = readFileSync(new URL("./components/PropGrid.svelte", import.meta.url), "utf8");
const css = (sel: string) => new RegExp(`\\n  ${sel.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")} \\{([^}]*)\\}`).exec(grid)?.[1] ?? "";

describe("v0.9 E569: a category's action as a link, not a boxed button", () => {
  test("drawn as the grid's links: the link colour, no border, no background", () => {
    const a = css(".cact");
    expect(a).toContain("color: var(--accent);");
    expect(a).toContain("border: 0;");
    expect(a).toContain("background: none;");
    expect(a).not.toContain("border-radius");
    expect(css(".link,\n  .coll")).toContain("color: var(--accent);");
    expect(css(".cact:hover:not(:disabled)")).toContain("text-decoration: underline;");
  });
  test("at its heading's right as before; a click on it doesn't fold the heading", () => {
    expect(grid).toContain('{#if act}<button type="button" class="cact" title={act.title} disabled={act.off} onclick={(e) => (e.stopPropagation(), act.run())}>{act.label}</button>{/if}');
  });
  test("Properties' Device heading's is New from part…", () => {
    const props = readFileSync(new URL("./components/Props.svelte", import.meta.url), "utf8");
    expect(props).toContain('return { Device: { label: "New from part…",');
  });
});
