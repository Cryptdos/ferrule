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
  test("every Design list's header: role button, folds on a click anywhere, its arrow a mark, lit on hover", () => {
    // Equipment's and Parts' headings the parent list's since v0.9 E383.
    // Network's list went with v0.9 E648: *To add*'s headings are below.
    for (const f of ["DesignList.svelte"]) {
      const s = src(f);
      expect(s.includes('class="ghead"') && /role="button"\s+tabindex="-1"\s+aria-expanded=/.test(s)).toBe(true);
      expect(s.includes("onclick={onHead(() => fold") || s.includes("onclick={onHead(() => onfold(g.key))}")).toBe(true);
      expect(s.includes('<span class="fold" aria-hidden="true">')).toBe(true);
      expect(/\.ghead:hover \{/.test(s)).toBe(true);
    }
  });
  test("a header that's a table's row folds on a click anywhere too: a system's in the points table (a set's went with Devices on it, v0.9 E650)", () => {
    expect(src("DesignTable.svelte").includes('<tr class="system" class:picked={editor.designPick.system === g.name && !!g.name && !g.panel} use:foldOnClick={() => fold(gk)}>')).toBe(true);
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
