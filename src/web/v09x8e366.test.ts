/** v0.9.x8 PR 2: *Import…* on Design's bar (E366). */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";

describe("v0.9 E366", () => {
  test("Import… is on Design's bar, after Check and Schedules, in each of Design's views; Equipment's heading hasn't it", () => {
    const ev = readFileSync("src/web/components/EditorView.svelte", "utf8");
    const bar = ev.slice(ev.indexOf('{#if bench === "design"}\n        <!-- Design\'s bar'));
    expect(bar.indexOf('label="Check"')).toBeLessThan(bar.indexOf('label="Schedules"'));
    expect(bar.indexOf('label="Schedules"')).toBeLessThan(bar.indexOf('label="Import…"'));
    expect(readFileSync("src/web/components/PlantList.svelte", "utf8")).not.toContain(">Import</button>");
  });
});
