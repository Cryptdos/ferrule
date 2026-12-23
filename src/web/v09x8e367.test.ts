/** v0.9.x8 PR 2: Parts gets Equipment's list; the controller's and Network's lists take some of it (E367). */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";

const read = (f: string) => readFileSync(`src/web/components/${f}`, "utf8");

describe("v0.9 E367", () => {
  test("Parts: Sort by (tag, what it is, device) and Compact, on to start and kept on the machine; its kinds its headings", () => {
    const s = read("DevicesView.svelte");
    expect(s).toContain('const PREFS = "ferrule.partsList";');
    expect(s).toContain("compact: v.compact !== false");
    // Its Sort by and Compact the parent list's since v0.9 E383.
    expect(s).toContain("sorts={SORTS}");
    expect(s).toContain("onsort={sortBy}");
    expect(read("DesignList.svelte")).toContain("<SortMenu options={sorts} sort={prefs.sort} desc={prefs.desc} onpick={onsort} />");
    expect(read("DesignList.svelte")).toContain('<div class="plist" class:compact={prefs.compact}');
    expect(s).toMatch(/rows: rows\.filter\(\(r\) => r\.group === g\.key\)\.sort\(order\)/);
  });
  test("the controller's and Network's lists take Compact and keep their headings that fold; no Sort by, as their order is the panel's", () => {
    for (const f of ["ControllerView.svelte", "NetworkView.svelte"]) {
      const s = read(f);
      expect(s).toContain("<CompactSwitch checked={compact} onchange={setCompact} />");
      expect(s).toContain('<div class="scroll" class:compact');
      expect(s).not.toContain("<SortMenu");
    }
  });
});
