import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { buildCp02 } from "../bench/cp02";
import { buildKs01 } from "../bench/ks01";
import { doorSheetParts } from "./ga";
import { surfacesOf } from "./panel";

const src = (f: string) => readFileSync(new URL(`../${f}`, import.meta.url), "utf8");

describe("v0.9 E11: the panel live in Simulate", () => {
  test("a backplate's parts are Simulate's *This sheet* on it, each its schematic part", () => {
    const { project: cp } = buildCp02(null);
    const plate = surfacesOf(cp).find((s) => s.title === "Backplate")!;
    const parts = doorSheetParts(cp, plate)!;
    const els = new Map(cp.pages.flatMap((p) => p.elements).map((e) => [e.id, e]));
    const kinds = new Set([...parts].map((id) => els.get(id)?.symbol));
    expect(kinds.has("isolator")).toBe(true);
    expect(kinds.has("coil")).toBe(true);
    // A door isolator's handle is the door's; its body on the plate is the same part.
    const { project: ks } = buildKs01(null);
    const side = surfacesOf(ks).find((s) => s.title === "Right side")!;
    expect(doorSheetParts(ks, side)!.size).toBe(0);
  }, 60_000);

  test("drawn live on a backplate or a side: a coil energised lit, a flag, a breaker's, fuse's or isolator's state", () => {
    const layer = src("web/components/GaLayer.svelte");
    expect(layer).toContain('{#if on}<rect class="sim-energised"');
    expect(layer).toContain('{flag === "now" ? "N" : "F"}');
    expect(layer).toContain('{st ? "I" : "0"}');
    // Round the surface worked on too (E8), and through a frame.
    expect(src("web/components/Sheet.svelte")).toContain("{ops} {positions} live={simParts} names={gaNames} screen={gaScreen} />");
  });

  test("a click on one is a click on its part, as a door's is: the panel has no logic of its own", () => {
    const cv = src("web/components/Canvas.svelte");
    expect(cv).toContain("// On a backplate, inside the door or on a wall (v0.9 E11): a breaker, a fuse, an isolator, a coil's flag, clicked as");
    expect(cv).toContain("sim!.isInput(el.id) || sim!.isFlaggable(el.id) || sim!.pushCoil(el.id)");
    // The panel's views on Simulate's bar went with v0.9 E12: Simulate runs on the panel's canvas, as Layout does.
    expect(src("web/components/Canvas.svelte")).toContain('shown.surface && shown.ga && editor.mode !== "annotate"');
  });
});
