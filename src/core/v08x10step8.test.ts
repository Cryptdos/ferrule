/** v0.8.x10 step 8: a toast is a card at the bottom right and goes by itself (E240); only a new error toasts (E241);
 *  Check's *New* is since the window was last open, each finding listed once (E242). */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";

const read = (p: string) => readFileSync(new URL(`../web/${p}`, import.meta.url), "utf8");
const editor = read("editor.svelte.ts");
const view = read("components/EditorView.svelte");
const checks = read("components/ChecksDialog.svelte");
const got = editor.slice(editor.indexOf("  private gotFindings("), editor.indexOf("  checksClosed(): void"));

describe("E240: Check's toast goes by itself; a toast is a card", () => {
  test("Check's toast is timed, Show on it or not; Close up and the rest with a button stay to the next edit", () => {
    expect(got).toContain("timed: true");
    const flash = editor.slice(editor.indexOf("  flash(msg: string"), editor.indexOf("  closeMessage(): void"));
    expect(flash).toContain("this.messageTimed = opts.timed ?? !action;");
    expect(flash).toContain("}, TOAST_MS);");
  });
  test("a card at the bottom right, just above the bottom bar (v0.8 E289): a heading by its tone, the message, its sheet, its button, a ✕, a time bar", () => {
    const style = view.slice(view.indexOf("  .toast {"));
    expect(style).toMatch(/\.toast \{[^}]*right: 12px;[^}]*bottom: 12px;/);
    // Over every window since v0.9 E763.
    expect(style).toMatch(/\.toast \{[^}]*z-index: var\(--z-popup\);/);
    for (const c of ["toast-head", "toast-msg", "toast-sheet", "toast-act", "toast-x", "toast-bar"]) expect(view).toContain(`class="${c}"`);
    expect(view).toContain('{#if editor.messageTimed}<div class="toast-bar" style:animation-duration="{TOAST_MS}ms"></div>{/if}');
    expect(got).toContain('const heading = fresh.length === 1 ? "New error" : `${fresh.length} new errors`;');
    // What the same edit said stays, Check's after it (v0.9 E815).
    expect(got).toContain("told ? `${told} ${heading}: ${said}` : said,");
  });
  test("in its tone's colour (R36): red for an error, amber for a warning", () => {
    expect(view).toContain(".toast.tone-error {\n    border-left-color: var(--error);");
    expect(view).toContain(".toast.tone-warning {\n    border-left-color: var(--warn);");
  });
});

describe("E241: only a new error toasts", () => {
  test("a new warning moves the count and sits under New; nothing pops up", () => {
    expect(got).toContain('const fresh = list.filter((f) => f.level === "error" && !before.has(findingKey(f)) && !was.has(findingKey(f)));');
    expect(got).not.toContain('"warning"');
  });
});

describe("E242: New is since the Check window was last open; each finding listed once", () => {
  test("New is what's not among the findings there when it last closed (or the project's first check)", () => {
    expect(got).toContain("if (!this.seenFindings) this.seenFindings = new Set(list.map(findingKey));");
    expect(got).toContain('this.newFindings = new Set(list.filter((f) => f.level !== "info" && !seen.has(findingKey(f))).map(findingKey));');
    expect(editor).toContain("  checksClosed(): void {\n    this.seenFindings = new Set(this.findings.map(findingKey));\n    this.newFindings = new Set();");
  });
  test("closing the window is the acknowledgement", () => {
    expect(checks).toContain("onDestroy(() => editor.checksClosed());");
  });
  test("a finding under New isn't listed again in its group, and its group counts what it lists", () => {
    // Under its level since v0.9 E518, its level's count counting it.
    expect(checks).toContain("const listed = every.filter((f) => !editor.newFindings.has(findingKey(f)));");
    // A level's count is what's listed under it (v0.9 E726, turning that round).
    expect(checks).toContain("{l.name} <span class=\"gn\">· {l.listed.length}</span>");
  });
});
