/** v0.8.x9 step 9: the Devices window tiles (E222). */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";

const src = (f: string) => readFileSync(new URL(`../web/${f}`, import.meta.url), "utf8");

describe("E222: the Devices window docks into a tile and comes out again", () => {
  test("it's one of the windows that tile, titled on its tile's bar", () => {
    const docking = src("docking.svelte.ts");
    expect(docking).toMatch(/export const DOCKABLE = \[[^\]]*"devices"[^\]]*\] as const;/);
    expect(docking).toContain('  devices: "Devices",');
  });
  test("opened as the other windows are, in a tile or floating, and closed from either", () => {
    const view = src("components/EditorView.svelte");
    expect(view).toContain('{:else if name === "devices"}\n    <DevicesWindow {editor} onclose={() => toggle("devices")} />');
    expect(view).not.toContain("{#if open.devices}");
  });
  test("its sync rundown stays a pop-up over it: inside its window, which makes what it opens float", () => {
    const win = src("components/DevicesWindow.svelte");
    // Inside the window's content, drawn in its Modal (or, in Design, in Parts' Devices, v0.8 E348).
    expect(win).toContain("<Modal bind:this={win} title=\"Devices\" store=\"devices\" width={1440} vh={94} pad=\"8px 10px 10px\" onclose={() => ((editor.devicesFirst = []), onclose())}>{@render content()}</Modal>");
    expect(win.indexOf("<RundownDialog")).toBeGreaterThan(win.indexOf("{#snippet content()}"));
    expect(src("components/Modal.svelte")).toContain('setContext("ferrule.window", undefined);');
  });
});
