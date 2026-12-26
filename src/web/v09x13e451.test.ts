import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";

// v0.9 E451: Ctrl+Z undoes what the window's keys did. Found on 0.9.145: D pressed in the Terminals window added a row,
// and Ctrl+Z didn't undo it, the editor's keys stopping at a window. Tried in the app: a jumper made from the bar, and
// Ctrl+Z in the window took it off.
const win = readFileSync(new URL("./components/TerminalsWindow.svelte", import.meta.url), "utf8");
const editor = readFileSync(new URL("./components/EditorView.svelte", import.meta.url), "utf8");

describe("v0.9 E451: Ctrl+Z in the Terminals window", () => {
  test("with the window focused, Ctrl+Z undoes and Ctrl+Y or Ctrl+Shift+Z redoes; a box being typed in keeps its own", () => {
    expect(win).toContain("<svelte:window onkeydown={undoKeys} />");
    expect(win).toContain('if (!twEl?.contains(e.target as Node) || (e.target as HTMLElement).closest("input, select, textarea") || !ctrlHeld(e)) return;');
    expect(win).toContain('if (held(e, "redo")) editor.redo();\n      else editor.undo();');
    expect(win).toContain('} else if (k === "y") {\n      e.preventDefault();\n      editor.redo();');
    // Why: the editor's own keys stop at a window.
    expect(editor).toContain("if (isTyping(e.target) || inWindow(e.target)) return;");
  });
});
