/** v0.9 E719 and E817, found 31 Dec 2026: a library device's grids have no undo of the project's. Ctrl+Z in one took back the drawing's last change, unseen. */
import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";

const src = (f: string) => readFileSync(new URL(`./components/${f}`, import.meta.url), "utf8");

test("a device's points, terminals and interfaces: undone in the project where it's the project's, and nowhere else", () => {
  const points = src("DevicePoints.svelte");
  expect(points).toContain('const mine = $derived("id" in dev && !!editor.project.devices?.some((d) => d.id === dev.id));');
  expect(points).toContain("undo={mine ? () => editor.undo() : undefined}");
  expect(points).toContain('store="device.terminals" undoes={mine} />');
  expect(src("TermsGrid.svelte")).toContain("undo={undoes ? () => editor.undo() : undefined}");
  expect(src("DeviceProps.svelte")).toContain("undo={lib ? undefined : () => editor.undo()} redo={lib ? undefined : () => editor.redo()} />");
  // Its interfaces' grid had none at all.
  expect(src("DeviceInterfaces.svelte")).toContain("    {undo}\n    {redo}\n");
});
