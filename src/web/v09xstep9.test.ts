import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const src = (f: string) => readFileSync(join(import.meta.dir, "components", f), "utf8");

describe("v0.9 E41: Check is a window, everywhere", () => {
  test("one window in every workbench, Design too; Design draws no Check side bar", () => {
    const bar = src("EditorView.svelte");
    expect(bar).toContain('{:else if name === "checks"}\n');
    expect(bar).not.toContain('name === "checks" && editor.mode !== "design"');
    const design = src("DesignView.svelte");
    expect(design).not.toContain("checkfly");
    expect(design).not.toContain("<ChecksDialog");
  });
  test("with the side bar's look: its chips with counts and Hide info, at its width, where it was last", () => {
    const c = src("ChecksDialog.svelte");
    expect(c).toContain('<Modal bind:this={win} title="Check" store="checks" width={960} vh={85} {onclose}><div class="inline">');
    expect(c).toContain("Hide info");
    expect(c).not.toContain("inline = false");
  });
  test("a fly-out isn't hidden while Check is open (both usable)", () => {
    expect(src("Flyout.svelte")).not.toContain("flyoutHidden");
  });
  test("Show in Design and ← Back to Check stay", () => {
    expect(src("ChecksDialog.svelte")).toContain("editor.checkBack = { message: f.message, level: f.level };");
    expect(src("DesignView.svelte")).toContain("← Back to Check");
  });
});
