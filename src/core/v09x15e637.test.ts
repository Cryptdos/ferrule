// v0.9 E637 (ruled 28 Dec 2026, 23:58, as on the board): a network asks only what the panel needs, and marks nothing it
// doesn't. Its port is optional, never counted; its row's mark is Check's alone (its settings went with E678).
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const view = readFileSync(join(import.meta.dir, "../web/components/NetworkView.svelte"), "utf8");

describe("v0.9 E637: nothing marked as left to set", () => {
  test("its port a step that's optional: never counted, never marked", () => {
    expect(view).toMatch(/\{ key: "port", label: "[^"]+", hint: "[^"]+", answer: [^}]*, optional: true \}/);
  });
  test("its row's mark is Check's alone", () => {
    expect(view).toContain("return markOf(0, [], f ? { level: f.level, said: f.said } : undefined);");
    expect(view).not.toContain("leftSaid(");
  });
});
