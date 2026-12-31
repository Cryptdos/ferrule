/** v0.9 E818 (ruled 30 Dec 2026, 21:18; the build's third PR): To draw's list and its page on the grid. */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { allDrawn, notDrawn } from "./design";
import { newProject } from "./model";
import { addPlant, placePlantView } from "./ops";

const web = (f: string) => readFileSync(new URL(`../web/components/${f}`, import.meta.url), "utf8");

describe("v0.9 E818: To draw", () => {
  const td = web("ToDrawView.svelte");
  test("its list the grid, by its groupings, Place a cell's own; by IO module the channel first", () => {
    expect(td).toContain("groups={listGroups}");
    expect(td).toContain('...(grouping === "module" ? [{ key: "lead", label: "Channel", w: 74 }] : []),');
    expect(td).toContain("place: { text: \"\", ...(act ? { act } : {}) },");
    // One after another goes by the rows as they stand, sorted or filtered.
    expect(td).toContain("const seen = listGrid?.inOrder() ?? [];");
    expect(web("DataGrid.svelte")).toContain('export const inOrder = () => nav.flatMap((l) => (l.kind === "row" ? [l.r.id] : []));');
  });
  test("its page's points, channels and sets short grids", () => {
    for (const s of ["groups={pointRows}", "groups={channelRows}", "groups={setRows}"]) expect(td).toContain(`<ShortGrid readonly ${s}`);
  });
  test("a heading going by never lies over the columns' names, in any grid", () => {
    const css = web("DataGrid.svelte").split("<style>")[1]!;
    const z = (sel: string) => Number(new RegExp(`\\n  ${sel.replace(/[.*+?^$()|[\]\\]/g, "\\$&")} \\{[^}]*z-index: (\\d+)`).exec(css)?.[1]);
    expect(z("thead th")).toBeGreaterThan(z(".ghead td"));
    // It stays under a group's heading (E715), which has a ground of its own under a tint the line would show through.
    expect(css).toMatch(/\.ghead td \{[^}]*z-index: 9;\s*background: linear-gradient\(var\(--hover\), var\(--hover\)\) var\(--panel\);/);
    // The frozen columns' line runs in the heads too, which are over it now.
    expect(css).toContain("thead th.fzend {");
  });
});

describe("a row picked from outside a grid", () => {
  const grid = web("DataGrid.svelte");
  test("is found among the lines as they are now, its group just opened or a filter let go", () => {
    // Found again from where the lines were, the pick landed on the empty row, or on none: a device gone to in a folded kind.
    for (const fn of ["pickRow(id: string, sameCol = false)", "pickRows(ids: string[])"]) {
      const body = grid.split(`export function ${fn} {`)[1]!.split("\n  }\n")[0]!;
      expect(body).toContain("ofLinesNow();");
      expect(body.indexOf("openOver(")).toBeLessThan(body.indexOf("ofLinesNow();"));
      expect(body.indexOf("ofLinesNow();")).toBeLessThan(body.search(/pick\(i,|more = rs;/));
    }
    expect(grid).toContain("const ofLinesNow = () => void (lastIds = nav.map(lineId));");
  });
});

describe("several plant picked: how many are drawn", () => {
  test("those all on a sheet; one with a point still to place isn't, nor one only on a network", () => {
    const p = newProject("T");
    const whole = addPlant(p, "SF-1", "Fan", ["1", "2"], { points: [{ name: "Fault", form: "contact", pins: ["1", "2"] }] });
    const none = addPlant(p, "SF-2", "Fan", ["1", "2"], { points: [{ name: "Fault", form: "contact", pins: ["1", "2"] }] });
    const talks = addPlant(p, "VSD-1", "Drive", [], { points: [{ name: "Bus", form: "comms", pins: [], signal: "Modbus RTU" }] });
    talks.connects = "comms";
    placePlantView(p, p.pages[0]!.id, whole.id, [40, 30]);
    expect([whole, none, talks].map((it) => allDrawn(p, it))).toEqual([true, false, false]);
    // To draw has nothing to ask of it, all the same.
    expect(notDrawn(p, talks)).toBe("");
    expect(web("RowsProps.svelte")).toContain("many.filter((p) => allDrawn(editor.project, p))");
  });
});
