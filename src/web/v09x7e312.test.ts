/** v0.9 E312: one way into the controller. */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";

const src = (f: string) => readFileSync(new URL(`./components/${f}`, import.meta.url), "utf8");

describe("E312: the controller's header folds; one row opens its page", () => {
  const c = src("ControllerView.svelte");
  test("its header folds and unfolds its rows, a click anywhere on it, and opens nothing", () => {
    // Opened by hand since v0.9 E469 (P24): folded till it's opened, kept so while the view's open.
    expect(c).toContain('<div class="crow ghead" role="button" tabindex="-1" aria-expanded={!ctrlOpen.folded(c.id)}');
    expect(c).toContain("onclick={onHead(() => foldCtrl(c.id))}");
    expect(c).toContain("{#if !ctrlOpen.folded(c.id)}");
    expect(c).not.toContain('<button class="crow"');
  });
  test("Controller: set-up and channels is the one way to its page, which shows with nothing picked too", () => {
    expect(c).toContain("<strong>Controller: set-up and channels</strong>");
    // Its settings on its head's line since v0.9 E394 (a card under the head before).
    expect(c).toContain('<span class="pt-sub hline"><ControllerProps {editor} part="head" id={c.id} /></span>');
    expect(src("ControllerProps.svelte")).toContain('{:else if part === "head" && ctrl}');
  });
  test("a module picked from outside the list unfolds its controller", () => {
    expect(c).toContain("if (c) ctrlOpen.open(c.id);");
  });
});
