/** v0.9.x8 PR 2: E304's ruling of 22 Dec 2026, on 0.9.123: which buttons are coloured. */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";

const read = (f: string) => readFileSync(`src/web/components/${f}`, "utf8");

describe("v0.9 E304 (ruled on 0.9.123)", () => {
  test("blue: the start screen's Create project; red: Draft's Reset route and Reset routes", () => {
    expect(read("Picker.svelte")).toContain('<button type="submit" class="primary" disabled={!name.trim()}>Create project');
    // Beside a wire's Route in its grid since v0.9 E439 (mock-up 04), still red: *Reset route*, and several's *Reset routes*.
    const page = readFileSync("src/core/wirepage.ts", "utf8");
    expect(page).toContain('after: { label: "Reset route", to: "resetRoute", title: "Throw away the route drawn by hand: it\'s routed again by itself", danger: true }');
    expect(page).toContain('after: { label: "Reset routes", to: "resetRoute", title: "Throw away the routes drawn by hand: they\'re routed again by themselves", danger: true }');
    expect(read("PropGrid.svelte")).toContain(".link.after.danger {\n    color: var(--error);");
  });
  test("the rest plain: actions on a row or on what's ticked, in a window with no one way on, or changing nothing", () => {
    for (const [f, label] of [["TemplatesDialog.svelte", "Save this sheet"], ["Panel3dWindow.svelte", "Reset view"]] as const) {
      const s = read(f).match(new RegExp(`<button[^>]*>${label}`))?.[0] ?? "";
      expect(s).not.toMatch(/class="(primary|danger)"/);
    }
  });
  test("while a point's rule is built, its Done is the blue one, the fly-out's plain until then", () => {
    expect(read("RuleBuilder.svelte")).toContain('<button class="primary" disabled={!ready} onclick={save}>Done</button>');
    expect(read("RuleSection.svelte")).toMatch(/if \(!building\) return;\s*ruleBusy\.n\+\+;\s*return \(\) => void ruleBusy\.n--;/);
    expect(read("Flyout.svelte")).toContain('class="done" class:plain={ruleBusy.n > 0}');
  });
});
