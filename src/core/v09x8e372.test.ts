/** v0.9.x8 PR 1: the 3D view's controls in the footer, and a part's name in a balloon (E372). */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { buildKs01 } from "../bench/ks01";
import { balloonOf, panel3d } from "./panel3d";

describe("v0.9 E372", () => {
  test("a block's balloon: its tag and its name, its device's else what it is, and a stand-in depth said", () => {
    const { project } = buildKs01(null);
    const m = panel3d(project)!;
    const rail = m.blocks.find((b) => b.kind === "rail")!;
    expect(balloonOf(project, m, rail.id)).toEqual({ tag: "", name: "DIN rail", guessed: !!rail.guessed });
    const dev = m.blocks.find((b) => b.kind === "device" && !b.id.includes("#") && project.pages.some((p) => p.gaItems?.some((g) => g.id === b.id && g.refs?.length)))!;
    const bl = balloonOf(project, m, dev.id)!;
    expect(bl.tag).toBe(dev.name);
    expect(bl.name.length).toBeGreaterThan(0);
    expect(balloonOf(project, m, "nothing")).toBeNull();
  });

  test("the footer holds the view's controls while the pointer's over it; the line under the view is gone", () => {
    const w = readFileSync("src/web/components/Panel3dWindow.svelte", "utf8");
    expect(w).toContain('{ key: "Drag", does: "turn" }');
    expect(w).toContain('{ key: "Right-drag or Shift-drag", does: "move" }');
    expect(w).toContain('{ key: "Scroll", does: "zoom" }');
    expect(w).toContain("onpointerenter={() => (editor.over3d = true)}");
    expect(w).not.toContain("Drag to turn it");
    expect(w).toContain('<div class="balloon"');
    const ev = readFileSync("src/web/components/EditorView.svelte", "utf8");
    expect(ev).toMatch(/\{#if editor\.over3d\}[\s\S]*?Nothing is edited here/);
  });
});
