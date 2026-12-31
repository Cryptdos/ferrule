import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { withChecks, type GridRow } from "./grid";

// v0.9 E468 (ruled 16:56 and 16:59, on mock-ups 08 and 09): a little warning dot by the name of the row Check warns of
// (Draw, not set, in Devices), red for an error, its why in the pane when picked; in Devices, Properties and the
// Terminals window alike. (Parts' grid's dot comes with E473.)
const web = (f: string) => readFileSync(new URL(`../web/components/${f}`, import.meta.url), "utf8");
const row = (id: string): GridRow => ({ id, category: "", label: id, value: "", editor: { kind: "read" } });

describe("v0.9 E468: the row Check warns of is marked", () => {
  test("a finding naming a setting marks that row, an error over a warning; information, or another part's, marks nothing", () => {
    const rows = [row("panWay"), row("device"), row("label")];
    const marked = withChecks(rows, [
      { level: "warning", message: "no Pan way", ids: ["a"], field: "panWay" },
      { level: "error", message: "bad device", ids: ["a"], field: "device" },
      { level: "warning", message: "device too", ids: ["a"], field: "device" },
      { level: "info", message: "on no supply", ids: ["a"], field: "label" },
      { level: "warning", message: "another's", ids: ["b"], field: "label" },
    ], ["a"]);
    expect(marked[0]!.check).toEqual({ level: "warning", why: "no Pan way" });
    expect(marked[1]!.check).toEqual({ level: "error", why: "bad device" });
    expect(marked[2]!.check).toBeUndefined();
  });
  test("Check names the setting a finding is about: a Pan way, a device, a pole, an item's cut-out", () => {
    const checks = readFileSync(new URL("./checks.ts", import.meta.url), "utf8");
    expect(checks.match(/field: "panWay"/g)?.length).toBe(3);
    for (const f of ['field: "device"', 'field: "pole"', 'field: isGeneric(it) ? "genCutout"']) expect(checks).toContain(f);
  });
  test("the grid draws the dot by its name and says its why in the pane; Draft, Panel and Devices give it", () => {
    const grid = web("PropGrid.svelte");
    expect(grid).toContain('{#if r.check}<span class="cdot" class:err={r.check.level === "error"}');
    expect(grid).toContain('{#if pickedRow.check}<p class="cwhy" class:err={pickedRow.check.level === "error"}>');
    expect(web("Props.svelte")).toContain("rows={withChecks(rows, editor.findings, [one.id])}");
    expect(web("GaProps.svelte")).toContain("rows={withChecks(gaRows, editor.findings, [one.id])}");
    expect(web("DeviceProps.svelte")).toContain('const unset = new Map(deviceChips(has ? { ...d, has } : d, d.kind).filter((c) => c.unset).map((c) => [c.key, c.label]));');
  });
});
