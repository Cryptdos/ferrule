/**
 * v0.8.x13 step 1: four small faults (E303, E304, E318, E322). The workbench rule is pure and run here; the other
 * three live in components that can't be run under `bun test`, so this reads their source, as terminalsopen.test.ts does.
 */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { benchOnArrival, sheetKind, type Bench, type SheetKind } from "./benches";
import { dismiss } from "./dismiss";

const src = (f: string) => readFileSync(join(import.meta.dir, f), "utf8");

describe("E322: the workbench changes only when the sheet's kind does", () => {
  /** Walk a route of sheets, using `pick` to choose a workbench by hand on arriving where given. */
  function walk(route: { kind: SheetKind; pick?: Bench }[], start: Bench): Bench[] {
    let bench = start;
    let from: SheetKind | null = null;
    const last: Partial<Record<SheetKind, Bench>> = {};
    const seen: Bench[] = [];
    for (const step of route) {
      const to = benchOnArrival(step.kind, from, bench, last);
      if (to) bench = to;
      if (step.pick) bench = step.pick;
      if (bench !== "design") last[step.kind] = bench;
      from = step.kind;
      seen.push(bench);
    }
    return seen;
  }
  test("schematic to a layout sheet and back: Annotate, then Draft again", () => {
    expect(walk([{ kind: "schematic" }, { kind: "layout" }, { kind: "schematic" }], "draft")).toEqual(["draft", "annotate", "draft"]);
  });
  test("schematic to schematic leaves Annotate alone", () => {
    expect(walk([{ kind: "schematic", pick: "annotate" }, { kind: "schematic" }], "draft")).toEqual(["annotate", "annotate"]);
  });
  test("coming back to a kind returns to the workbench last used on it", () => {
    expect(walk([{ kind: "schematic", pick: "annotate" }, { kind: "surface" }, { kind: "schematic" }], "draft")).toEqual(["annotate", "ga", "annotate"]);
  });
  test("schematic to the panel and back: Panel, then Draft", () => {
    expect(walk([{ kind: "schematic" }, { kind: "surface" }, { kind: "schematic" }], "draft")).toEqual(["draft", "ga", "draft"]);
  });
  test("with Simulate on (v0.9 E204), each kind of sheet is in the workbench it opens in, Annotate never on a schematic", () => {
    const last = { schematic: "annotate" } as const;
    expect(benchOnArrival("schematic", "surface", "ga", last, true)).toBe("draft");
    expect(benchOnArrival("schematic", "schematic", "annotate", last, true)).toBe("draft");
    expect(benchOnArrival("surface", "schematic", "draft", last, true)).toBe("ga");
    expect(benchOnArrival("surface", "surface", "ga", last, true)).toBeNull();
    // Design is left alone, Simulate on or off.
    expect(benchOnArrival("surface", "schematic", "design", last, true)).toBeNull();
  });
  test("a sheet's kind", () => {
    expect(sheetKind({ ga: {} })).toBe("layout");
    expect(sheetKind({ ga: {}, surface: true })).toBe("surface");
    expect(sheetKind({})).toBe("schematic");
  });
});

describe("E304: a menu closes on a press away from it, Escape, or a pick", () => {
  test("the helper closes on a press outside and on Escape, only while open", () => {
    const handlers: Record<string, ((e: unknown) => void)[]> = {};
    const g = globalThis as unknown as { window?: unknown };
    const had = g.window;
    g.window = { addEventListener: (t: string, f: (e: unknown) => void) => (handlers[t] ??= []).push(f), removeEventListener: () => {} };
    try {
      let open = true;
      let closed = 0;
      const inside = {};
      const node = { contains: (n: unknown) => n === inside } as unknown as HTMLElement;
      dismiss(node, { isOpen: () => open, close: () => ((open = false), closed++) });
      handlers.pointerdown![0]!({ target: inside });
      expect(closed).toBe(0);
      handlers.pointerdown![0]!({ target: {} });
      expect(closed).toBe(1);
      open = true;
      // Esc is the menu's alone while it's open (v0.9 E225), and everyone else's once it's shut.
      let kept = 0;
      const esc = { key: "Escape", stopPropagation: () => kept++ };
      handlers.keydown![0]!(esc);
      expect([closed, kept]).toEqual([2, 1]);
      handlers.keydown![0]!(esc);
      expect([closed, kept]).toEqual([2, 1]);
    } finally {
      g.window = had;
    }
  });
  test("every menu Ferrule draws uses it, or closes on a press as the project row's does", () => {
    for (const f of ["MenuButton.svelte", "AddModuleMenu.svelte", "SheetTree.svelte", "ControllerSheet.svelte"]) expect(src(`components/${f}`)).toContain("use:dismiss=");
    // `+ Network ▾` went with the Network view's list (v0.9 E648): a network's added off its box by the concept's `+`,
    // whose menu, and a card's device menu, close as every menu does; `+ Equipment ▾` on *To add* is a MenuButton.
    expect(src("components/NetTopo.svelte").match(/use:dismiss=/g)?.length).toBe(2);
    expect(src("components/NetAddWindow.svelte")).toContain("<MenuButton");
    expect(src("components/Picker.svelte")).toMatch(/<svelte:window\s+onpointerdown=/);
  });
});

describe("E303: a set's box moves only by its handle", () => {
  test("a set is dragged whole on the concept (v0.9 E648, the board's), its chip to plug it in elsewhere; no row nor handle (v0.9 E650)", () => {
    const v = src("components/NetworkView.svelte");
    expect(v).not.toMatch(/<(div|li|tr)[^>]*draggable/);
    expect(v).not.toContain("dragRow = skey");
    expect(src("components/NetTopo.svelte")).toMatch(/<button class="bkm set [^\n]* class:on=\{picked === st\.id\}/);
    // An interface moves up or down from its row's menu in its Interfaces window (v0.9 E653), with no handle.
    expect(src("components/IfaceGrid.svelte")).toContain('label: "Move up"');
    expect(src("components/IfaceGrid.svelte")).not.toContain('class="grip"');
  });
});

describe("E318: a group's heading sticks whole", () => {
  test("each group holds its heading and rows, so the next pushes it off", () => {
    // In Place parts' list; the Devices window's on the parent list since v0.9 E415.
    const v = src("components/GroupedList.svelte");
    expect(v).toMatch(/<section class="grp">\s*<div class="ghead">/);
    expect(src("components/PlacePartsDialog.svelte")).toContain("<GroupedList ");
  });
});
