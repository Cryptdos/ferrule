/** v0.9 E331: the Devices window's New device plain. */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";

const w = readFileSync(new URL("components/DevicesWindow.svelte", import.meta.url), "utf8");

describe("E331: New device plain", () => {
  test("no fill: a plain button beside the tabs, as New plant and + Network are", () => {
    expect(w).toContain('<button disabled={busy} onclick={addDevice}');
    expect(w).not.toContain('<button class="primary" disabled={busy} onclick={addDevice}');
    expect(w).not.toMatch(/\.tabrow \.primary \{/);
  });
});
