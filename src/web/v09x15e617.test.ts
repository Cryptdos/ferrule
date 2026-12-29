import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";

// v0.9 E617 (ruled 28 Dec 2026, 23:58, as on the board): one click on a linked description's words gives its box,
// focused, the caret at its end, ready to type; Enter on them the same; Esc in the box goes back to its linked words,
// what was typed left unset. Before it's clicked it shows it's to type over: a pencil at its right.
// Failed first in a browser (puppeteer, a scratch project of FCUs, FCU-04-N-002-SA-TT's step): at the build before it a
// click on its words showed the box with the focus left on the page's body; with it, the box has the focus, its caret at
// its end (47 of 47). Esc then went back to its linked words with the fly-out still open, the file's words unchanged.
const src = (f: string) => readFileSync(join(import.meta.dir, "components", f), "utf8");
const step = src("DescFromTag.svelte");

describe("v0.9 E617: one click to type over a linked description", () => {
  test("a click on its words, not a link, or Enter on them, gives the box", () => {
    expect(step).toContain('onclick={typeOver} onkeydown={typeOver}');
    expect(step).toContain('if ((e.target as HTMLElement).closest(".lk, .pop")) return;');
    expect(step).toContain('if (e instanceof KeyboardEvent && e.key !== "Enter") return;');
  });
  test("the box is focused as it's shown, its caret at its end", () => {
    expect(step).toContain("onchange={typed} autofocus={typing} onkey={boxKey} />");
    const box = src("FieldInput.svelte");
    expect(box).toContain("box.setSelectionRange(box.value.length, box.value.length);");
    expect(box).toContain("use:ready={autofocus} onkeydown={(e) => onkey?.(e)}");
  });
  test("Esc goes back, what was typed left unset, the fly-out left open", () => {
    expect(step).toMatch(/function boxKey\(e: KeyboardEvent\) \{\s*if \(e\.key !== "Escape" \|\| !typing\) return;\s*e\.preventDefault\(\);\s*skip = true;/);
    expect(step).toContain("if (skip || v.trim() === plant.description) return;");
    expect(step).toContain('data-own-esc={typing ? "" : undefined}><FieldInput');
    expect(src("Flyout.svelte")).toContain('if (t && (t.tagName === "SELECT" || t.isContentEditable || t.closest("[data-own-esc]"))) return;');
  });
  test("a pencil at its right, in the accent on hover, and its hover saying so", () => {
    expect(step).toContain('title="Click to type over it: typed, it\'s yours (Esc goes back)"');
    expect(step).toContain('<span class="typehint" aria-hidden="true"><Icon name="edit" size={15} /></span>');
    expect(step).toMatch(/\.desc:hover \.typehint \{\s*color: var\(--accent\);/);
  });
});
