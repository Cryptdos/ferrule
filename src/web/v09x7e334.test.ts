/** v0.9 E334: a part's set-up, its steps and Edit in Devices →. */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";

const s = readFileSync(new URL("./components/PartPage.svelte", import.meta.url), "utf8");

describe("E334: a part's set-up has its steps only", () => {
  test("no tab bar, no device edited in the fly-out", () => {
    expect(s).not.toContain("{#snippet tabs()}");
    expect(s).not.toContain("<DeviceProps");
    // For the part it was opened on since v0.9 E384, over whichever page is under it.
    expect(s).toContain("{#key fly.key}<DeviceSetUp {editor} keys={[fly.key]} />{/key}");
  });
  test("with a device picked, Edit in Devices → opens the Devices window on it", () => {
    expect(s).toContain('{#if fly.device}{@const fd = fly.device}<p class="note">');
    expect(s).toContain('<button class="link" onclick={() => editor.goToDevice(fd.id)}');
    expect(s).toContain(">Edit in Devices →</button>");
  });
});
