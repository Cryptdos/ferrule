import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";

// v0.9 E513: the Devices window stays shut once closed (as drafted). Found at last by driving it: E1-53's *Go to device ↗*
// in Properties opened Devices with the duct heater picked but kept the keyboard, so Esc closed the window and Enter
// pressed the link again, opening it on the device still picked (closed with ×, the keyboard went with the window).
const src = (f: string) => readFileSync(new URL(`./components/${f}`, import.meta.url), "utf8");

describe("v0.9 E513: closed, it stays closed", () => {
  test("opened, the Devices window takes the keyboard from the button that asked", () => {
    const w = src("DevicesWindow.svelte");
    expect(w).toContain("if (!inline && win) void settle().then(() => win?.focusIt());");
    expect(w).toContain("let win: { fold: () => void; focusIt: () => void } | undefined = $state();");
  });
  test("a window takes it only where nothing in it has it already (a device's name, ready to type over), and not in a tile", () => {
    expect(src("Modal.svelte")).toContain("if (win && !docked && !win.contains(document.activeElement)) win.focus({ preventScroll: true });");
  });
});
