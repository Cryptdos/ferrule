/** v0.9 E307: a click anywhere on a header folds it. */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { foldOnClick, onHead } from "./listkeys";

const src = (f: string) => readFileSync(new URL(`./components/${f}`, import.meta.url), "utf8");
/** A click whose target is inside a button (or not), as the browser would hand it. */
const clickOn = (inside: string | null) => ({ target: { closest: (sel: string) => (inside && sel.split(", ").includes(inside) ? {} : null) } }) as unknown as MouseEvent;

describe("E307: the whole header folds; what's in it does its own job", () => {
  test("a click on the header folds it; on a button, a box or a menu inside it, not", () => {
    let n = 0;
    const run = onHead(() => n++);
    run(clickOn(null));
    expect(n).toBe(1);
    for (const inside of ["button", "input", "select", "[role=menu]"]) run(clickOn(inside));
    expect(n).toBe(1);
    expect(typeof foldOnClick).toBe("function");
  });
  test("a grid's heading folds on a click anywhere on it, its arrow a mark (v0.9 E705: Design's lists' before)", () => {
    const s = src("DataGrid.svelte");
    expect(s).toContain('<tr class="ghead" title={l.g.head!.title} onclick={() => foldHead(l.g.key)}>');
    expect(s).toContain('<span class="fold">{l.g.folded ? "▸" : "▾"}</span>');
    expect(src("NetworkView.svelte").includes('<tr class="group"')).toBe(false);
    expect(readFileSync(new URL("./style.css", import.meta.url), "utf8").includes(".foldrow:hover > td {")).toBe(true);
  });
  test("To add's headings fold (v0.9 E648: Network's list's two went with it), each the whole button, its arrow a mark, lit on hover", () => {
    const s = src("NetAddWindow.svelte");
    expect(s).toContain('<button class="cat" aria-expanded={!isShut(g.key)} onclick={() => toggle(g.key)}>');
    expect(s).toContain('<span class="tw">{isShut(g.key) ? "▸" : "▾"}</span>');
    expect(/\.cat:hover \{/.test(s)).toBe(true);
    // Folded as they first appear (P24), a search opening them.
    expect(s).toContain("const isShut = (k: string) => shut.has(k) && !q;");
  });
});
