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
    for (const f of ["DesignList.svelte", "NetworkView.svelte"]) {
      const s = src(f);
      expect(s.includes('class="ghead"') && /role="button"\s+tabindex="-1"\s+aria-expanded=/.test(s)).toBe(true);
      expect(s.includes("onclick={onHead(() => fold") || s.includes("onclick={onHead(() => onfold(g.key))}")).toBe(true);
      expect(s.includes('<span class="fold" aria-hidden="true">')).toBe(true);
      expect(/\.ghead:hover \{/.test(s)).toBe(true);
    }
  });
  test("a header that's a table's row folds on a click anywhere too: a system's in the points table, a set's on a network's page", () => {
    expect(src("DesignTable.svelte").includes('<tr class="system" class:picked={editor.designPick.system === g.name && !!g.name && !g.panel} use:foldOnClick={() => fold(gk)}>')).toBe(true);
    // Its handle dragging it since v0.9 E321, and doing only that.
    const row = src("NetworkView.svelte").split("\n").find((l) => l.includes('<tr class="group"')) ?? "";
    expect(row.includes("use:foldOnClick={")).toBe(true);
    expect(readFileSync(new URL("./style.css", import.meta.url), "utf8").includes(".foldrow:hover > td {")).toBe(true);
  });
  test("Network's two headings fold", () => {
    const s = src("NetworkView.svelte");
    expect(s.includes('onclick={onHead(() => foldList("nets"))}')).toBe(true);
    expect(s.includes('onclick={onHead(() => foldList("equipment"))}')).toBe(true);
    // Folded as it opens since v0.9 E469 (P24): the headings opened are kept.
    expect(s.includes('{#each listOpen.folded("nets") ? [] :')).toBe(true);
  });
});
