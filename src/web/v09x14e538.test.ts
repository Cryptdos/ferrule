/** v0.9.x14 PR 5: the door's Name box says what it's for (v0.9 E538, as drafted). Found on 0.9.153: *Name* alone. */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { buildKs01 } from "../bench/ks01";
import { doorPanes, paneName } from "../core/ga";
import { splitDoor, updateDoor } from "../core/ops";

const enc = readFileSync(new URL("./components/PanelEnclosure.svelte", import.meta.url), "utf8");
const layer = readFileSync(new URL("./components/GaLayer.svelte", import.meta.url), "utf8");

describe("v0.9 E538: Name on the drawing", () => {
  test("kept, labelled Name on the drawing, its hover saying where it's printed and what it is when empty", () => {
    expect(enc).not.toContain('<span class="k">Name</span>');
    expect(enc).toContain('<span class="k" title={nameHint}>Name on the drawing</span>');
    expect(enc).toContain("{@const nameHint = `Printed small at the door's top left, on Panel's canvas and on its layouts; its sheet's title and the build pack call the door by it. Empty, it's ${pane.label}, its place, and nothing's printed at its corner`}");
    expect(enc).toContain('aria-label="Name on the drawing"');
  });
  test("what the hover says holds: a door of several named prints small at its top left; empty, it's called by its place", () => {
    // Printed at the top left of a door of several, where it's named (Panel's canvas and its layouts draw the same layer).
    expect(layer).toContain("{#if modular && l.name}");
    expect(layer).toContain('<text class="panename" x={X(Math.max(l.x, frame.x0)) + 0.8} y={Y(top) + ns * 1.6} font-size={ns}>{l.name}</text>');
    const { project } = buildKs01(null);
    const front = project.pages.find((p) => p.ga?.view === "door-front" && p.surface)!;
    if (!front.ga!.doors?.length) splitDoor(project, front.id, 0, 0, "down");
    const pane = doorPanes(front)[0]!;
    expect(paneName(pane)).toBe(pane.label);
    updateDoor(project, front.id, pane.col, pane.row, { name: "MAIN" });
    expect(paneName(doorPanes(front)[0]!)).toBe("MAIN");
  });
});
