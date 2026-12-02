/**
 * The Terminals window, opened in Design, stays open when the workbench
 * changes (v0.8 E50, point 101): it's drawn on `open.terminals` alone, at the
 * top level of the editor's view, and nothing that changes the workbench
 * closes it. The editor's runes can't be run under `bun test`, so this reads
 * the source the window's life depends on.
 */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const view = readFileSync(join(import.meta.dir, "components/EditorView.svelte"), "utf8");
const editor = readFileSync(join(import.meta.dir, "editor.svelte.ts"), "utf8");

describe("v0.8 E50: the Terminals window stays open across workbenches", () => {
  test("it's drawn on open.terminals alone, inside no other block of the view's markup", () => {
    const markup = view.slice(view.lastIndexOf("</script>"));
    const at = markup.indexOf("{#if open.terminals}");
    expect(at).toBeGreaterThan(-1);
    // Count the blocks open where it is: none.
    let depth = 0;
    for (const m of markup.slice(0, at).matchAll(/\{#(if|each|key|await|snippet)\b|\{\/(if|each|key|await|snippet)\}/g)) depth += m[0].startsWith("{#") ? 1 : -1;
    expect(depth).toBe(0);
  });

  test("nothing in the editor closes it by name; changing the workbench sets the mode only", () => {
    expect(editor).not.toMatch(/open\.terminals\s*=\s*false/);
    expect(view).not.toMatch(/open\.terminals\s*=\s*false/);
    // Where a workbench is changed, no window is closed with it.
    for (const m of editor.matchAll(/this\.mode = [^;]+;/g)) {
      const line = editor.slice(editor.lastIndexOf("\n", m.index!) + 1, editor.indexOf("\n", m.index!));
      expect(line).not.toMatch(/open/);
    }
  });
});
