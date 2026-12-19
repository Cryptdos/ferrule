/** v0.8.x11 step 2: Dark follows Dark+ (E288). */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";

const css = readFileSync(new URL("../web/palette.css", import.meta.url), "utf8");
const set = (theme: string) => {
  const i = css.indexOf(`html[data-theme="${theme}"] {`);
  return css.slice(i, css.indexOf("\n}", i));
};
const dark = set("dark");
const val = (body: string, n: string) => new RegExp(`--${n}:\\s*([^;]+);`).exec(body)?.[1]?.trim();

describe("E288: Dark's values are Dark+'s", () => {
  test("each name as ruled, read against the editor theme's own files and defaults", () => {
    const want: Record<string, string> = {
      desk: "#1e1e1e", panel: "#252526", raised: "#303031", line: "#3c3c3c", "line-strong": "#6b6b6b",
      text: "#cccccc", "text-2": "#bbbbbb", "text-3": "#a6a6a6", accent: "#3794ff", picked: "#04395e",
      button: "#3a3d41", field: "#3c3c3c", "error-bg": "#5a1d1d", warn: "#cca700", "warn-bg": "#352a05",
      good: "#73c991", lit: "#dcdcaa", violet: "#c586c0", tip: "#252526", "on-tip": "#cccccc",
    };
    for (const [n, v] of Object.entries(want)) expect(val(dark, n), n).toBe(v);
  });
  test("red for words is the editor's own (#f48771): its error squiggle's #f14c4c is 3.6:1 on its ground", () => {
    expect(val(dark, "error")).toBe("#f48771");
  });
  test("a filled button: its button blue with white text in Dark, the accent in the other three", () => {
    expect(val(dark, "fill")).toBe("#0e639c");
    expect(val(dark, "on-fill")).toBe("#ffffff");
    for (const t of ["light", "solarized-light", "solarized-dark"]) {
      expect(val(set(t), "fill"), t).toBe("var(--accent)");
      expect(val(set(t), "on-fill"), t).toBe("var(--on-accent)");
    }
  });
  test("good, lit and violet grounds are tinted from their colours on the panel", () => {
    for (const n of ["good", "lit", "violet", "cyan"]) expect(val(dark, `${n}-bg`)).toMatch(new RegExp(`^color-mix\\(in srgb, ${val(dark, n)} \\d+%, #252526\\)$`));
  });
  test("every filled button reads fill, not the accent", () => {
    // The Templates window went into New plant's Start from (v0.8 E348).
    for (const f of ["RenumberDialog", "ToDrawView", "DuplicateDialog", "EditorView", "SuggestDialog", "SimPanel", "PointTerminals"]) {
      const src = readFileSync(new URL(`../web/components/${f}.svelte`, import.meta.url), "utf8");
      expect(src, f).toContain("background: var(--fill);");
      expect(src, f).not.toMatch(/background: var\(--accent\);\s*(border-color: var\(--accent\);\s*)?color: var\(--on-accent\);/);
    }
  });
});
