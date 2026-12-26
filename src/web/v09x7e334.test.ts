/** v0.9 E334: a part's set-up, its steps and Edit in Devices →. */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";

const s = readFileSync(new URL("./components/PartPage.svelte", import.meta.url), "utf8");

describe("E334: a part's set-up had its steps only (no fly-out since v0.9 E473)", () => {
  test("no tab bar, no device edited at Parts' right: its device's card alone", () => {
    expect(s).not.toContain("{#snippet tabs()}");
    expect(s).not.toContain("<DeviceProps");
    expect(s).not.toContain("<DeviceSetUp");
    expect(s).toContain("<PartDevice {editor}");
  });
  test("with a device picked, Edit in Devices → opens the Devices window on it", () => {
    const dev = readFileSync(new URL("./components/PartDevice.svelte", import.meta.url), "utf8");
    expect(dev).toContain('<button class="link" onclick={() => editor.goToDevice(current.id)}');
    expect(dev).toContain(">Edit in Devices →</button>");
  });
});
