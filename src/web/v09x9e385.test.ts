import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";

const src = (f: string) => readFileSync(new URL(`./components/${f}`, import.meta.url), "utf8");

// The Picked page and its buttons went with v0.9 E705: what's done to what's picked is on the grid's right-click.
describe("v0.9 E385: what a picked plant's for", () => {
  test("*Duplicate ×n* copies the one it was opened on, else the pick", () => {
    const dup = src("DuplicateDialog.svelte");
    expect(dup).toContain("const from = $derived(editor.duplicateOf.length ? editor.duplicateOf : editor.designPick.plant);");
    // A set's tags as well since v0.9 E671 (*Ranges…*): cleared with it.
    expect(src("EditorView.svelte")).toContain("onclose={() => ((editor.open.designDuplicate = false), (editor.duplicateOf = []), (editor.duplicateSet = null))}");
  });
});
