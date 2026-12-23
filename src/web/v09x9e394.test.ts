import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";

const src = (f: string) => readFileSync(new URL(`./components/${f}`, import.meta.url), "utf8");

describe("v0.9 E394: the controller's settings in its head", () => {
  const view = src("ControllerView.svelte");
  const props = src("ControllerProps.svelte");
  test("one head: its tile and tag, and on the line under the tag its settings; ··· at the right", () => {
    const head = view.slice(view.indexOf("{#if ctrlPage}"), view.indexOf("{/if}", view.indexOf('title="More: Delete"')));
    expect(head).toContain('<span class="pt-tile"><Icon name="controllers" size={18} /></span>');
    expect(head).toContain('<span class="pt-sub hline"><ControllerProps {editor} part="head" id={c.id} /></span>');
    expect(head).toContain('title="More: Delete"');
  });
  test("its description edited where it's shown, the panel's controller dimmed in its place; its count, Spare IO wanted and Module views", () => {
    const line = props.slice(props.indexOf('{:else if part === "head" && ctrl}'), props.indexOf("{/if}", props.indexOf('{:else if part === "head" && ctrl}')));
    expect(line).toContain('placeholder="the panel\'s controller"');
    expect(line).toContain("updateController(p, ctrl.id, { description: e.currentTarget.value })");
    expect(line).toContain("{ctrl.slots.length} module{ctrl.slots.length === 1 ? \"\" : \"s\"}");
    expect(line).toContain(">Spare IO wanted");
    expect(line).toContain(">Module views");
    const at = (t: string) => line.indexOf(t);
    expect(at('aria-label="Description"')).toBeLessThan(at("} module{"));
    expect(at("} module{")).toBeLessThan(at(">Spare IO wanted"));
    expect(at(">Spare IO wanted")).toBeLessThan(at(">Module views"));
  });
  test("the card under the head goes: only a spare slot's line is drawn there", () => {
    expect(view).not.toContain("{#if ctrlPage || (editor.designPick.controller === c.id && !editor.designPick.plant.length)}");
    expect(view).toContain("{#if !ctrlPage && editor.designPick.controller === c.id && editor.designPick.slot !== undefined}");
  });
  test("P4 widened: a page whose settings are few and short holds them in its head", () => {
    const rules = readFileSync(new URL("../../docs/rules.md", import.meta.url), "utf8");
    expect(rules).toContain("a page whose settings are few and short holds them in its head");
  });
});
