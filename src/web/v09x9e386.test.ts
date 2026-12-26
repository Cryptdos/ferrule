import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";

const src = (f: string) => readFileSync(new URL(`./components/${f}`, import.meta.url), "utf8");

describe("v0.9 E386: a plain click in Parts' list replaced the pick (a grid since v0.9 E473)", () => {
  const view = src("DevicesView.svelte");
  const pick = view.slice(view.indexOf("function onpick("), view.indexOf("/** The pick in sight"));
  test("a row picked in the grid opens that part at the right, it alone picked", () => {
    expect(pick).toContain("if (editor.designPick.row !== k || editor.designPick.plant.length) editor.designPick = { plant: [], row: k };");
    expect(pick).toContain("if (!same(editor.deviceTicks, t)) editor.deviceTicks = t;");
  });
  test("several picked, by a drag, Shift or Ctrl as the grid picks: one device for them all at the right", () => {
    expect(pick).toContain("if (parts.length > 1) {\n      gridTicks = parts;\n      if (!same(editor.deviceTicks, parts)) editor.deviceTicks = parts;");
  });
});
