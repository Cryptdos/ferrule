/** v0.8.x11 step 7b: Design edited in place (E292), on a grid or a page with the picked thing's panel beside it since v0.9 E705. */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";

const rules = readFileSync(new URL("../../docs/rules.md", import.meta.url), "utf8");

describe("E292: Design is edited in place", () => {
  test("R49 is written in, under G, its old words struck and kept", () => {
    const i = rules.indexOf("- **R49. Design is edited in place, on a grid or a page, with the picked thing's panel at its right**");
    expect(i).toBeGreaterThan(rules.indexOf("## G. The interface"));
    expect(i).toBeLessThan(rules.indexOf("## H. Files"));
    expect(rules).toContain("- ~~**R49. Design is edited in place and has no Properties column**");
  });
});
