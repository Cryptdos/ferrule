/**
 * Bun's version in one place (v0.9 E211).
 */
import { describe, expect, test } from "bun:test";
import { readdirSync, readFileSync } from "node:fs";
import { bunReport, fixedBun, newer, otherBun } from "./bun-check";

const read = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");
const flows = readdirSync(new URL("../.github/workflows", import.meta.url)).map((f) => [f, read(`.github/workflows/${f}`)] as const);

describe("v0.9 E211: Bun's version in one place", () => {
  const fixed = fixedBun(read("package.json"));

  test("package.json fixes it, to the patch", () => {
    expect(fixed).toMatch(/^\d+\.\d+\.\d+$/);
    expect(() => fixedBun("{}")).toThrow();
    expect(() => fixedBun('{"packageManager":"bun@latest"}')).toThrow();
  });

  test("every workflow sets it up by the one action, which reads package.json", () => {
    for (const [, text] of flows) {
      expect(text).not.toContain("oven-sh/setup-bun");
      expect(text).toContain("uses: ./.github/actions/bun");
    }
    const action = read(".github/actions/bun/action.yml");
    const sets = action.match(/uses: oven-sh\/setup-bun/g) ?? [];
    expect(sets.length).toBe(1);
    expect(action.match(/bun-version-file: package\.json/g)?.length).toBe(sets.length);
  });

  test("and nothing else says a number: not the workflows, the README or BUILDING.md", () => {
    for (const text of [...flows.map(([, t]) => t), read(".github/actions/bun/action.yml"), read("README.md"), read("docs/BUILDING.md")]) expect(text).not.toMatch(/\bbun(?:@|-v| v| )?\d+\.\d+/i);
  });

  test("another Bun is said, the fixed one isn't", () => {
    expect(otherBun("1.5.0", "1.5.0")).toBeNull();
    expect(otherBun("1.5.0", "1.4.4")).toContain("This is Bun 1.4.4, and Ferrule is built and tested with 1.5.0");
  });

  test("the check says which is fixed, which is newest, when it came out and where its notes are", () => {
    const up = bunReport("1.5.0", "1.5.0", { version: "1.5.2", on: "4 Jan 2027" });
    expect(up).toContain("Fixed at Bun 1.5.0");
    expect(up).toContain("The newest is 1.5.2, out 4 Jan 2027: https://github.com/oven-sh/bun/releases/tag/bun-v1.5.2");
    expect(bunReport("1.5.0", "1.5.0", { version: "1.5.0" })).toContain("That's the newest");
    expect(bunReport("1.5.0", "1.5.0")).toContain("couldn't be looked up");
    expect([newer("1.10.0", "1.9.9"), newer("1.5.0", "1.5.0"), newer("1.4.9", "1.5.0")]).toEqual([true, false, false]);
  });
});
