/** v0.9.x8 PR 2: Parts gets Equipment's list; the controller's and Network's lists take some of it (E367). */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";

const read = (f: string) => readFileSync(`src/web/components/${f}`, "utf8");

describe("v0.9 E367", () => {
  test("Parts: Sort by (tag, what it is, device), kept on the machine; laid out by its width, no Compact (v0.9 E428); its kinds its headings", () => {
    const s = read("DevicesView.svelte");
    expect(s).toContain('const PREFS = "ferrule.partsList";');
    expect(s).not.toContain("compact");
    // Its Sort by the parent list's since v0.9 E383; its rows laid out by the list's width since v0.9 E428.
    expect(s).toContain("sorts={SORTS}");
    expect(s).toContain("onsort={sortBy}");
    // A list with a Sort by keeps it; Devices has none since v0.9 E470.
    expect(read("DesignList.svelte")).toContain("{#if sorts?.length && prefs && onsort}<SortMenu options={sorts} sort={prefs.sort} desc={prefs.desc} onpick={onsort} />{/if}");
    expect(read("DesignList.svelte")).toContain('<div class="plist compact" class:shrink3={thirdShrinks}');
    expect(s).toMatch(/rows: rows\.filter\(\(r\) => r\.group === g\.key\)\.sort\(order\)/);
  });
  test("the controller's list always compact (Network has none since v0.9 E648); its headings fold; no Sort by, as its order is the panel's", () => {
    for (const f of ["ControllerView.svelte", "NetworkView.svelte"]) {
      const s = read(f);
      expect(s).not.toContain("CompactSwitch");
      expect(s).not.toContain("<SortMenu");
    }
    expect(read("ControllerView.svelte")).toContain('<div class="scroll compact" use:listKeys={{ editor, name: "Modules" }}');
    expect(read("NetworkView.svelte")).not.toContain("use:listKeys");
  });
});
