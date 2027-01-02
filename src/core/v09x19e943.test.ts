import { describe, expect, test } from "bun:test";
import { buildCp01 } from "../bench/cp01";
import { buildKs01 } from "../bench/ks01";
import { panelData } from "./annotations";
import { buildPack } from "./buildpack";
import { inventory } from "./inventory";
import type { Project } from "./model";
import { setPanelData } from "./ops";
import { setPanelCell } from "./panelgrid";
import { panelRows, spareFuses, sparesSaid } from "./panelrows";
import { billOfMaterials } from "./schedules";
import { parseProject } from "./validate";

/**
 * v0.9 E943 (ruled 2 Jan 2027, 06:22: "Can we get a row in the panel data table for 'spare fuses' and whatever is put in, %
 * or Count, gets used into the build pack as a spare count of fuses to provide ontop of the required amount").
 */
const withSpares = (p: Project, value: string) => (setPanelData(p, setPanelCell(p, panelRows(p), "spareFuses", "value", value)), p);
const fuses = (p: Project) => billOfMaterials(p).filter((r) => r.item.startsWith("Fuse, "));
const needed = (p: Project) => fuses(p).filter((r) => !/, spare$/.test(r.item)).reduce((m, r) => m.set(r.item, (m.get(r.item) ?? 0) + r.quantity), new Map<string, number>());

describe("v0.9 E943: spare fuses", () => {
  test("a percentage or a count, as they're typed; nothing else", () => {
    expect(["20%", " 12.5 % ", "12,5%", "20% of each", "5", "5 of each", "5 each"].map(sparesSaid)).toEqual([{ percent: 20 }, { percent: 12.5 }, { percent: 12.5 }, { percent: 20 }, { each: 5 }, { each: 5 }, { each: 5 }]);
    expect(["", "a few", "20% or 5", "-1", "1.5"].map(sparesSaid)).toEqual([undefined, undefined, undefined, undefined, undefined]);
    const p = buildCp01(null).project;
    expect(() => withSpares(p, "a few")).toThrow("Spare fuses takes a percentage of each rating, like 20%, or how many of each, like 5");
    expect(panelRows(withSpares(p, " 20% ")).find((r) => r.key === "spareFuses")).toMatchObject({ name: "Spare fuses", value: "20%", panel: false, build: false });
  });
  test("a percentage rounds up, so each rating has one at the least; a count is of each", () => {
    const p = buildCp01(null).project;
    expect([1, 5, 6, 12].map((n) => spareFuses(withSpares(p, "20%"), n))).toEqual([1, 1, 2, 3]);
    // Not a fuse more for what the sum's last digit leaves.
    expect(spareFuses(withSpares(p, "7%"), 100)).toBe(7);
    expect([0, 1, 12].map((n) => spareFuses(withSpares(p, "5"), n))).toEqual([0, 5, 5]);
    expect(spareFuses(withSpares(p, ""), 12)).toBe(0);
  });
  test("on the bill, the inventory and where the panel's put together, each rating's on a line under the ones it takes; empty, nothing's changed", () => {
    const p = buildKs01(null).project;
    expect(panelData(p).find((r) => r.key === "spareFuses")!.value).toBe("20%");
    const takes = needed(p);
    expect(takes.size).toBeGreaterThan(1);
    const spare = [...takes].map(([item, n]) => [`${item}, spare`, Math.ceil(n * 0.2 - 1e-9)] as const);
    expect(new Map(fuses(p).filter((r) => /, spare$/.test(r.item)).map((r) => [r.item, r.quantity]))).toEqual(new Map(spare));
    const strips = inventory(p).strips.map((r) => r.what);
    for (const [item] of takes) expect(strips[strips.indexOf(item) + 1]).toBe(`${item}, spare`);
    const into = buildPack(p).flatMap((q) => q.together?.lines ?? []).flatMap((l) => (l.t === "row" ? [[l.what, ...(l.more ?? [])].join(" ")] : []));
    expect(into.filter((w) => /^Spare fuses in: /.test(w))).toHaveLength(1);
    for (const [item, n] of spare) expect(into.find((w) => /^Spare fuses/.test(w))).toContain(`${n} × ${item.replace(/^.* mm, |, spare$/g, "")}`);
    withSpares(p, "");
    expect([...needed(p)]).toEqual([...takes]);
    expect(fuses(p).some((r) => /, spare$/.test(r.item))).toBe(false);
    expect(JSON.stringify(buildPack(p))).not.toContain("Spare fuses");
  });
  test("kept in the file with the rest of Panel data", () => {
    const p = withSpares(buildCp01(null).project, "5 of each");
    expect(panelRows(parseProject(JSON.parse(JSON.stringify(p)))).find((r) => r.key === "spareFuses")!.value).toBe("5 of each");
  });
});
