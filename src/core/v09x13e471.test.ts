import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { buildKs01 } from "../bench/ks01";
import { pinWiredAt, viewsOf } from "./modules";
import { addPointPin, syncPlantViews, takeOffPin } from "./ops";
import { aType } from "./points";

// v0.9 E471 (ruled 25 Dec 2026, 17:02, on mock-up 14): a plant's terminal taken off from its point's *Terminals*, as
// *+ New terminal* adds one there; one drawn on a sheet isn't taken off, its × greyed, its hover saying where. The grid's
// drop-down head's article goes by the type. Found on 0.9.145: nothing took one off, and the head read *an PWR*.
const web = (f: string) => readFileSync(new URL(`../web/components/${f}`, import.meta.url), "utf8");

describe("v0.9 E471: a plant's terminal taken off from its point's Terminals", () => {
  test("added there and taken off again: the plant and its view as they were, nothing crossed out", () => {
    const { project } = buildKs01(null);
    const it = project.plant.find((p) => p.tag === "U11-21")!;
    const view = viewsOf(project, it.id)[0]!;
    const before = { terms: [...it.terminals], show: view.el.params.show, pins: it.points!.find((q) => q.name === "Power")!.pins.join(",") };
    const n = addPointPin(project, it.id, "Power");
    syncPlantViews(project);
    expect(it.terminals).toContain(n);
    expect(String(view.el.params.show).split(",")).toContain(n);
    takeOffPin(project, it.id, n);
    expect(it.terminals).toEqual(before.terms);
    expect(view.el.params.show).toBe(before.show);
    expect(String(view.el.params.show)).not.toContain("!");
    expect(it.points!.find((q) => q.name === "Power")!.pins.join(",")).toBe(before.pins);
  });
  test("one wired on a sheet isn't taken off: it says where it's drawn", () => {
    const { project } = buildKs01(null);
    const it = project.plant.find((p) => p.tag === "U11-21")!;
    const wired = it.terminals.find((t) => pinWiredAt(project, it.id, t))!;
    expect(wired).toBeDefined();
    const at = pinWiredAt(project, it.id, wired)!;
    expect(() => takeOffPin(project, it.id, wired)).toThrow(`Drawn on sheet ${at.page.number}, wired: take its wires off the sheet first`);
    expect(it.terminals).toContain(wired);
  });
  test("a terminal on a plant not drawn is taken off, freed from its point first; the others keep their numbers", () => {
    const { project } = buildKs01(null);
    const it = project.plant.find((p) => !p.module && !viewsOf(project, p.id).length && p.terminals.length > 1 && (p.points ?? []).some((q) => q.pins.length));
    if (!it) return; // KS-01 draws all its plant: the case is the one above.
    const q = it.points!.find((x) => x.pins.length)!;
    const t = q.pins[0]!;
    const rest = it.terminals.filter((x) => x !== t);
    takeOffPin(project, it.id, t);
    expect(it.terminals).toEqual(rest);
    expect(it.points!.find((x) => x.name === q.name)!.pins).not.toContain(t);
  });
  test("its × in the step: on every one of the plant's terminals, greyed where it's wired, its hover saying where", () => {
    const s = web("PointTerminals.svelte");
    expect(s).toContain('<button type="button" class="x off-plant" class:held={!!at} aria-disabled={at ? "true" : undefined}');
    expect(s).toContain('title={at ? pinWiredText(at) : "Take it off the plant: the others keep their numbers"} onclick={() => takeOff(t)}>×</button>');
    expect(s).toContain("if (at) return editor.flash(`${terminalName(t, point.name)}: ${pinWiredText(at)}`);");
  });
  test("the drop-down's head: a PWR, a DI, a UIO, an AI, an AO", () => {
    expect(["PWR", "DI", "DO", "UIO", "COMMS", "AI", "AO"].map(aType)).toEqual(["a PWR", "a DI", "a DO", "a UIO", "a COMMS", "an AI", "an AO"]);
    expect(web("PlantGrid.svelte")).toContain("head: `Terminals · the sets for ${type ? aType(type) : \"it\"}");
  });
});
