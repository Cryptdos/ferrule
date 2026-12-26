/** v0.9 E428: no *Compact* toggle; a list laid out by its width (ruled 25 Dec 2026, 08:51, turning round P21). */
import { describe, expect, test } from "bun:test";
import { existsSync, readFileSync } from "node:fs";

const src = (f: string) => readFileSync(new URL(`./components/${f}`, import.meta.url), "utf8");

describe("v0.9 E428: a list is one line where it's wide enough, wrapping where it isn't, with no toggle", () => {
  test("the switch is gone from every list, and the switch itself", () => {
    expect(existsSync(new URL("./components/CompactSwitch.svelte", import.meta.url))).toBe(false);
    for (const f of ["DesignList.svelte", "PlantList.svelte", "DevicesView.svelte", "DevicesWindow.svelte", "ControllerView.svelte", "NetworkView.svelte"]) {
      expect(src(f)).not.toContain("CompactSwitch");
      expect(src(f)).not.toContain("oncompact");
    }
  });
  test("Equipment, Parts and Devices: their parent list always laid out compact, two lines narrow and one in named columns wide", () => {
    const list = src("DesignList.svelte");
    expect(list).toContain('<div class="plist compact" class:shrink3={thirdShrinks}');
    expect(list).toContain("@container (min-width: 560px)");
    // Its headings stay while its groups are folded since v0.9 E475.
    expect(list).toContain("{#if groups.length}");
    expect(list).not.toContain("prefs.compact");
  });
  test("the controller's list compact always: compact is the only good display there", () => {
    expect(src("ControllerView.svelte")).toContain('<div class="scroll compact" use:listKeys={{ editor, name: "Modules" }}');
    expect(src("ControllerView.svelte")).not.toContain("ferrule.ctrlList.compact");
  });
  test("Network's as Equipment's: one line where it's 320 px and more, its name and count over what it is where it's narrower", () => {
    const n = src("NetworkView.svelte");
    expect(n).toContain("container-type: inline-size;");
    expect(n).toContain("@container (min-width: 320px) {");
    expect(n).not.toContain("ferrule.netList.compact");
  });
  test("P21 turned round in the rules", () => {
    const rules = readFileSync(new URL("../../docs/rules.md", import.meta.url), "utf8");
    expect(rules).toContain("- **P21.** A long list is one line a row wherever it's wide enough, and wraps down to fit where it's narrow, with no toggle");
  });
});
