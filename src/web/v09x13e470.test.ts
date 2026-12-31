import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";

// v0.9 E470 (ruled 25 Dec 2026, 15:43 and 16:58, on mock-up 08): Devices' Sort by goes (it sorted within each folded kind
// alone; narrowing P17), its kinds alphabetical; With a warning in one row with All, Used and Not used; Something not set
// and Differs from the library stay, for now, to assess (shortened to Warning, Not set and Differs by v0.9 E592).
const win = readFileSync(new URL("./components/DevicesWindow.svelte", import.meta.url), "utf8");

const rules = readFileSync(new URL("../../docs/rules.md", import.meta.url), "utf8");

describe("v0.9 E470: Devices' sort and filters", () => {
  test("no Sort by: each kind's devices by name, the kinds alphabetical", () => {
    expect(win).not.toContain("SORTS");
    expect(win).not.toContain("sortBy");
    expect(rules).toContain("Devices has no *Sort by*");
  });
});
