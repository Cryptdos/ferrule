/** v0.9 E338: a fly-out takes the keyboard as it opens, and gives it back. */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";

const fly = readFileSync(new URL("./components/Flyout.svelte", import.meta.url), "utf8");
const focus = readFileSync(new URL("./flyfocus.ts", import.meta.url), "utf8");

describe("E338: the keyboard into a fly-out", () => {
  test("as it opens: its open step's first box, else the first step to set, else its name or description", () => {
    const at = focus.indexOf("export function flyoutFocus");
    const body = focus.slice(at);
    expect(body.indexOf('".step.open .sbody"')).toBeLessThan(body.indexOf('".step:not(.done):not(.open) button.line"'));
    expect(body.indexOf('".step:not(.done):not(.open) button.line"')).toBeLessThan(body.indexOf("label input"));
    expect(fly.includes("to?.focus({ preventScroll: true });")).toBe(true);
  });
  test("Esc, ✕ and Done close it and give the keyboard back to what opened it", () => {
    expect(fly.includes("const opener = typeof document === \"undefined\" ? null : (document.activeElement as HTMLElement | null);")).toBe(true);
    expect(fly.includes("opener.focus({ preventScroll: true })")).toBe(true);
    expect(fly.includes('<button class="x" title="Close (Esc)" onclick={close}>')).toBe(true);
    // Greyed, saying why, where its set-up can't be finished yet (v0.9 E290).
    expect(fly.includes('<button class="done" class:plain={ruleBusy.n > 0} disabled={!!doneOff} onclick={close}')).toBe(true);
    expect((fly.match(/\n      close\(\);\n/g) ?? []).length).toBe(1);
  });
  test("Tab off its last stop goes on to the page, not trapped", () => {
    expect(fly.includes("const page = aside.previousElementSibling as HTMLElement | null;")).toBe(true);
    expect(fly.includes('el.addEventListener("keydown", onkey);')).toBe(true);
    // Shift read through the one table of keys (R41).
    expect(fly.includes('held(e, "fly-back")')).toBe(true);
  });
});
