/** v0.8.x9 step 4, first PR: toasts when something moves by itself (E209); a toast with a button stays (E210). */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const read = (...p: string[]) => readFileSync(join(import.meta.dir, "..", "web", ...p), "utf8");

describe("E210: a toast with a button stays until the next edit", () => {
  const editor = read("editor.svelte.ts");
  // v0.8 E240 turns E210 round for Check's toast: it goes after its time, *Show* on it or not (v08x10step8.test.ts).
  test("a toast with a button has no timer; one that only tells fades", () => {
    const flash = editor.slice(editor.indexOf("  flash(msg: string"), editor.indexOf("  closeMessage(): void"));
    expect(flash).toContain("this.messageTimed = opts.timed ?? !action;");
    expect(flash).toContain("setTimeout(");
  });
  test("an edit, an undo and a redo each close a toast with a button", () => {
    expect(editor.match(/this\.edited\(\);/g)?.length).toBe(3);
    const edited = editor.slice(editor.indexOf("  private edited(): void"), editor.indexOf("  private edited(): void") + 400);
    expect(edited).toContain("this.messageAction && !this.messageTimed && this.edits > this.messageAt");
  });
  test("it can be closed with its ✕", () => {
    expect(read("components", "EditorView.svelte")).toContain('class="toast-x"');
  });
});

describe("E209: a toast when something moves by itself", () => {
  const canvas = read("components", "Canvas.svelte");
  test("parts pushed along a rail by a drop or a placing are counted and said, with Ctrl+Z", () => {
    expect(canvas).toContain("pushed along ${far} mm: Ctrl+Z puts them back");
    expect(canvas.match(/pushedLine\(/g)!.length).toBeGreaterThanOrEqual(3);
  });
  test("a rail held midway says the gap each side, drawn or dragged", () => {
    expect(canvas).toContain("Rail held midway: ${gap} mm each side");
    expect(canvas.match(/midwayLine\(/g)!.length).toBeGreaterThanOrEqual(2);
  });
});
