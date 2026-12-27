/**
 * v0.9.x14 PR 5: Panel's 3D opens on the whole panel (v0.9 E539, as drafted). Found on 0.9.153: once the Terminals
 * window's *3D…* had framed a rail (`editor.view3dFocus`, v0.9 E403), Panel's *3D…* opened on that rail every time after.
 */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";

const view = readFileSync(new URL("./components/EditorView.svelte", import.meta.url), "utf8");
const terms = readFileSync(new URL("./components/TerminalsWindow.svelte", import.meta.url), "utf8");
const win = readFileSync(new URL("./components/Panel3dWindow.svelte", import.meta.url), "utf8");

describe("v0.9 E539: Panel's 3D… opens on the whole panel", () => {
  test("Panel's 3D… lets a rail's framing go before it opens, as Reset view does", () => {
    const button = view.slice(view.indexOf("{#snippet button3d()}"), view.indexOf("{/snippet}", view.indexOf("{#snippet button3d()}")));
    expect(button).toContain("onclick={toggle3d}");
    expect(button).not.toContain('onclick={() => toggle("view3d")}');
    const fn = view.slice(view.indexOf("function toggle3d()"), view.indexOf("}", view.indexOf("function toggle3d()")) + 1);
    expect(fn).toContain('if (!open.view3d && !editor.windowTile("view3d")) editor.view3dFocus = null;');
    expect(fn).toContain('toggle("view3d");');
  });
  test("the Terminals window's 3D… still frames its rail; the window frames what it's given, Reset view letting it go", () => {
    expect(terms).toContain('editor.view3dFocus = { page: page.id, rail: rail.id, strip, piece: picked[0] ?? "" };');
    expect(win).toContain("const f = editor.view3dFocus;");
    expect(win).toContain("<button onclick={() => ((editor.view3dFocus = null), scene?.reset())}");
  });
});
