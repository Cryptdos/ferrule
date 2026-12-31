/** v0.9.x16: Ferrule's own page is the window's height, so a grid scrolls inside it and its foot stays on the screen. */
import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";

test("the editor is as tall as the window, never as tall as what's in it", () => {
  const css = /<style>([\s\S]*)<\/style>/.exec(readFileSync(join(import.meta.dir, "components/EditorView.svelte"), "utf8"))![1]!;
  const editor = /\.editor \{([^}]*)\}/.exec(css)![1]!;
  expect(editor).toContain("height: 100vh;");
  expect(editor).toContain("overflow: hidden;");
  expect(editor).toContain("grid-template-rows: auto 1fr auto;");
});
