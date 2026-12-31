/** v0.9 E428: no *Compact* toggle; a list laid out by its width (ruled 25 Dec 2026, 08:51, turning round P21). */
import { describe, expect, test } from "bun:test";
import { existsSync, readFileSync } from "node:fs";

const src = (f: string) => readFileSync(new URL(`./components/${f}`, import.meta.url), "utf8");

describe("v0.9 E428: a list is one line a row, with no toggle", () => {
  test("the switch is gone from every list, and the switch itself", () => {
    expect(existsSync(new URL("./components/CompactSwitch.svelte", import.meta.url))).toBe(false);
    for (const f of ["GroupedList.svelte", "PlantSheet.svelte", "DevicesView.svelte", "DevicesWindow.svelte", "ControllerSheet.svelte", "NetworkView.svelte"]) {
      expect(src(f)).not.toContain("CompactSwitch");
      expect(src(f)).not.toContain("oncompact");
    }
  });
  test("Network has no list since v0.9 E648 (the board's): its networks and equipment are cards on the concept", () => {
    const n = src("NetworkView.svelte");
    expect(n).not.toContain("@container (min-width: 320px) {");
    expect(n).not.toContain("ferrule.netList.compact");
  });
  test("P21 turned round in the rules", () => {
    const rules = readFileSync(new URL("../../docs/rules.md", import.meta.url), "utf8");
    expect(rules).toContain("  - **P21.** A long list or grid is one line a row;");
  });
});
