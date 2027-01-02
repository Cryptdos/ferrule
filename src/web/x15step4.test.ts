/** v0.8.x15 step 4: *Characters and fields*, a window of its own, a click to copy (E334). */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const src = (f: string) => readFileSync(join(import.meta.dir, f), "utf8");
const comp = (f: string) => src(join("components", f));

describe("E334: Characters and fields", () => {
  test("a window on the window handler, which tiles as the others do", () => {
    const d = src("docking.svelte.ts");
    expect(d).toMatch(/export const DOCKABLE = \[[^\]]*"chars"[^\]]*\] as const;/);
    expect(d).toContain('chars: "Characters and fields"');
    const w = comp("CharsWindow.svelte");
    expect(w).toContain('<Modal title="Characters and fields" store="chars"');
  });
  test("two tabs, Characters and Fields, and a search over them; plant fields folded by item", () => {
    const w = comp("CharsWindow.svelte");
    expect(w).toContain(">Characters</button>");
    expect(w).toContain(">Fields</button>");
    expect(w).toContain('type="search"');
    expect(w).toContain("<details");
  });
  test("a left click copies, and a toast says what; where the page has no clipboard, the box it's built in is picked for Ctrl+C (v0.9 E840)", () => {
    const w = comp("CharsWindow.svelte");
    expect(w).toContain("navigator.clipboard.writeText(text)");
    expect(w).toContain("editor.flash(`Copied ${text}`");
    expect(w).toContain("window.isSecureContext");
    expect(w).toContain("onclick={() => put(c.char)}");
    expect(w).toContain("onclick={() => put(caps ? inCapitals(c.code) : c.code)}");
    expect(w).toContain("if (!canCopy) return pickAll();");
  });
  test("its button on the top bar: after Fit, Split and Colour check; in Design after Undo and Redo", () => {
    const e = comp("EditorView.svelte");
    const colour = e.indexOf('<Icon name="colours" />');
    const after = e.indexOf("{@render charsButton()}", colour);
    expect(after).toBeGreaterThan(colour);
    const redo = e.indexOf('<Icon name="redo" />');
    expect(e.slice(redo, redo + 200)).toContain('{#if bench === "design"}{@render charsButton()}{/if}');
  });
  test("the box's button opens the window; the pop-up is gone", () => {
    const f = comp("FieldInput.svelte");
    expect(f).toContain("editor.open.chars = true");
    expect(f).not.toContain('class="menu"');
    expect(f).not.toContain("DRAFTING_CHARACTERS");
  });
});
