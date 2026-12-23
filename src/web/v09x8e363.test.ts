/** v0.9.x8 PR 2: the equipment list starts compact (E363). */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";

describe("v0.9 E363", () => {
  test("*Compact* is on where nothing's kept on the machine; turned off, it's kept off", () => {
    const s = readFileSync("src/web/components/PlantList.svelte", "utf8");
    expect(s).toContain("compact: v.compact !== false");
    expect(s).toContain('return { sort: "tag", desc: false, compact: true };');
    // On CompactSwitch, with this list's own words, since v0.9 E382.
    expect(s).toContain("<CompactSwitch checked={prefs.compact} onchange={(on) => ((prefs = { ...prefs, compact: on }), savePrefs())}");
  });
});
