import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";

// v0.9 E596 (ruled 29 Dec 2026, 01:10, as drafted, tried on the board first): a box edited where it's shown looks
// editable without a hover. Found on 0.9.160: the controller's description on its head's line had a transparent border
// till it was hovered, so nothing said it could be typed in. The sweep: the controller's head's settings, several
// plants picked's tags and descriptions, and a terminal's name typed over in place in a point's card (E530). The property
// grid's values keep their own look, plain until hovered (ruled 06:46); To add's names take it with the network side.
const src = (f: string) => readFileSync(new URL(`./components/${f}`, import.meta.url), "utf8");

describe("v0.9 E596: editable where it's shown, and looking it", () => {
  test("the controller's description and the rest of its head's line: a faint dashed line at rest, the accent on hover and focus", () => {
    const c = src("ControllerProps.svelte");
    expect(c).toContain("input.said {\n    border: 1px solid transparent;\n    border-bottom: 1px dashed var(--text-3);");
    expect(c).toContain("input.said:hover,\n  input.said:focus {\n    border-color: var(--accent);\n    border-style: solid;");
  });
  test("several plants picked: their tags and descriptions the same", () => {
    const p = src("PickedCard.svelte");
    expect(p).toContain("input.tag,\n  input.desc {\n    border: 1px solid transparent;\n    border-bottom: 1px dashed var(--text-3);");
    expect(p).toContain("input.desc:focus {\n    border-color: var(--accent);\n    border-style: solid;");
  });
  test("a terminal's name typed over in a point's card the same", () => {
    expect(src("PointTerminals.svelte")).toContain(".trow button.tick {\n    border: 1px solid transparent;\n    border-bottom: 1px dashed var(--text-3);");
  });
  test("the property grid's values keep their own look", () => {
    expect(src("PropGrid.svelte")).not.toContain("dashed var(--text-3)");
  });
});
