/** v0.9 E312: one way into the controller. */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";

const src = (f: string) => readFileSync(new URL(`./components/${f}`, import.meta.url), "utf8");

describe("E312: the controller's header folds; one row opens its page", () => {
  const c = src("ControllerView.svelte");
  test("its header folds and unfolds its rows, a click anywhere on it, and opens nothing", () => {
    expect(c).toContain('<div class="crow ghead" role="button" tabindex="-1" aria-expanded={!ctrlFolded.includes(c.id)}');
    expect(c).toContain("onclick={onHead(() => foldCtrl(c.id))}");
    expect(c).toContain("{#if !ctrlFolded.includes(c.id)}");
    expect(c).not.toContain('<button class="crow"');
  });
  test("Controller: set-up and channels is the one way to its page, which shows with nothing picked too", () => {
    expect(c).toContain("<strong>Controller: set-up and channels</strong>");
    expect(c).toContain("{#if ctrlPage || (editor.designPick.controller === c.id && !editor.designPick.plant.length)}");
    expect(src("ControllerProps.svelte")).toContain('{:else if part === "strip" && ctrl && (pick.controller || (!pick.plant.length && pick.slot === undefined))}');
  });
  test("a module picked from outside the list unfolds its controller", () => {
    expect(c).toContain("if (c && ctrlFolded.includes(c.id)) foldCtrl(c.id);");
  });
});
