/** v0.9 E334: a part's set-up, its steps and Edit in Devices →. */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";

const s = readFileSync(new URL("./components/PartPage.svelte", import.meta.url), "utf8");

describe("E334: a part's set-up has its steps only", () => {
  test("no tab bar, no device edited in the fly-out", () => {
    expect(s).not.toContain("{#snippet tabs()}");
    expect(s).not.toContain("<DeviceProps");
    expect(s).toContain("{#key row.key}<DeviceSetUp {editor} keys={[row.key]} />{/key}");
  });
  test("with a device picked, Edit in Devices → opens the Devices window on it", () => {
    expect(s).toContain('{#if dev}<p class="note">');
    expect(s).toContain('<button class="link" onclick={() => editor.goToDevice(dev.id)}');
    expect(s).toContain(">Edit in Devices →</button>");
  });
});
