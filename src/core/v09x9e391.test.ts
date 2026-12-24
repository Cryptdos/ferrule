import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { notesLayout } from "./annotations";
import { TEXT_MM } from "./geometry";
import type { Prim } from "./symbols";

const texts = (prims: Prim[]) => prims.filter((p): p is Extract<Prim, { t: "text" }> => p.t === "text");

describe("v0.9 E391: ### stays a heading; small text is -#", () => {
  const size = 2.5;
  test("### is a heading, as Markdown has it: bold, at the body's size", () => {
    const [t] = texts(notesLayout("### Subheading", size, 60).prims);
    expect(t!.text).toBe("Subheading");
    expect(t!.size).toBe(size);
    expect(t!.bold).toBe(true);
  });
  test("a line that starts -# is small text, at the labels' size (tag, 2.3 mm), not Markdown", () => {
    const n = notesLayout("Body\n-# Small print", size, 60);
    const [body, small] = texts(n.prims);
    expect(body!.size).toBe(size);
    expect(small!.text).toBe("Small print");
    expect(small!.size).toBeCloseTo((size * TEXT_MM.tag) / TEXT_MM.note, 6);
    expect(small!.bold).toBeFalsy();
    // Not a bullet, not a heading: no mark drawn beside it.
    expect(n.prims.some((p) => p.t === "circle")).toBe(false);
  });
  test("a -# line wraps as body text does, at its own size", () => {
    const n = notesLayout("-# " + "word ".repeat(30), size, 30);
    const smalls = texts(n.prims);
    expect(smalls.length).toBeGreaterThan(1);
    for (const s of smalls) expect(s.size).toBeCloseTo((size * TEXT_MM.tag) / TEXT_MM.note, 6);
  });
  test("the editor's hint says ### Subheading, and lists -# apart, as not Markdown", () => {
    const ed = readFileSync(new URL("../web/components/MarkdownEditor.svelte", import.meta.url), "utf8");
    expect(ed).toContain("<code>### Subheading</code>");
    expect(ed).not.toContain("<code>### Small</code>");
    expect(ed).toMatch(/Not Markdown: <code>-# small<\/code>/);
  });
});
