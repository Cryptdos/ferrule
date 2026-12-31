import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { buildKs01 } from "../bench/ks01";
import { toDraw } from "./design";
import type { PlantItem, Project } from "./model";
import { drawsWith, GROUPINGS, mainIoType, plantGroups } from "./todraworder";

// v0.9 E567 (ruled 27 Dec 2026, 06:50): To draw's *Sort by* becomes *Group by*, its choices each a grouping: Type (As
// listed renamed), System, Prefix, Device, IO type and Power first; in each but Type and Power first, the modules, runs,
// network and equipment after the plant as Type has them. *Expand all* at the list's head, *Collapse all* once every
// group's open. The filters stay as they are.
const fresh = () => buildKs01(null).project as Project;
const plantOf = (p: Project) => {
  const l = toDraw(p);
  return [...l.plant, ...l.panel].map((t) => t.item);
};
const members = (p: Project, by: "system" | "prefix" | "device" | "io") => {
  const plant = plantOf(p);
  const g = plantGroups(p, by, plant);
  return { g, plant, of: (key: string) => plant.filter((q) => g.keyOf(q) === key) };
};

describe("v0.9 E567: To draw's Group by", () => {
  // *IO module* first since v0.9 E744, what a designer places by.
  test("its groupings, in the ruled order", () => {
    expect(GROUPINGS.map((g) => g.label)).toEqual(["IO module", "Type", "System", "Prefix", "Device", "IO type", "Power first"]);
  });

  test("System: as Design's Equipment lists them, the panel's plant under Panel first, each system in order, No system after", () => {
    const p = fresh();
    p.systems = ["Supply air", "Heating"];
    const field = plantOf(p).filter((q) => !q.inPanel);
    field[0]!.system = "Heating";
    field[1]!.system = "Supply air";
    const { g, plant, of } = members(p, "system");
    expect(g.groups.map((x) => x.name)).toEqual(["Panel", "Supply air", "Heating", "No system"]);
    expect(of("sys:Heating").map((q) => q.id)).toEqual([field[0]!.id]);
    expect(of("sys:Supply air").map((q) => q.id)).toEqual([field[1]!.id]);
    expect(of("sys|panel").every((q) => q.inPanel)).toBe(true);
    expect(of("sys|panel").length).toBe(plant.filter((q) => q.inPanel).length);
    // Every plant in one group.
    expect(g.groups.reduce((a, x) => a + of(x.key).length, 0)).toBe(plant.length);
  });

  test("Prefix: a group a tag prefix as typed, in its letters' order, No prefix after", () => {
    const p = fresh();
    const { g, plant, of } = members(p, "prefix");
    const names = g.groups.map((x) => x.name);
    expect(names.at(-1)).toBe("No prefix");
    expect(names.slice(0, -1)).toEqual([...new Set(plant.map((q) => (q.prefix ?? "").trim()).filter(Boolean))].sort());
    for (const x of g.groups.slice(0, -1)) expect(of(x.key).every((q) => q.prefix?.trim() === x.name)).toBe(true);
  });

  test("Device: a group a device given, by its name, so the same kit is together; No device after", () => {
    const p = fresh();
    const { g, plant, of } = members(p, "device");
    expect(g.groups.at(-1)!.name).toBe("No device");
    const named = g.groups.slice(0, -1);
    expect(named.length).toBeGreaterThan(3);
    expect(named.map((x) => x.name)).toEqual([...named.map((x) => x.name)].sort((a, b) => a.localeCompare(b, "en", { numeric: true })));
    for (const x of named) {
      const ids = new Set(of(x.key).map((q) => q.device));
      expect(ids.size).toBe(1);
      expect(p.devices!.find((d) => d.id === [...ids][0])!.name).toBe(x.name);
    }
    expect(of("dev|none").every((q) => !q.device || !p.devices!.some((d) => d.id === q.device))).toBe(true);
    expect(g.groups.reduce((a, x) => a + of(x.key).length, 0)).toBe(plant.length);
  });

  test("IO type: DI to UIO, a plant under the one most of its points have; Power for supply points alone; Other plant with neither", () => {
    const p = fresh();
    const { g, plant, of } = members(p, "io");
    expect(g.groups.map((x) => x.name)).toEqual(["DI", "DO", "AI", "AO", "UI", "UIO", "Power", "Other plant"]);
    for (const q of of("io|power")) expect(drawsWith(q)).toBe("power");
    for (const t of ["DI", "DO", "AI", "AO"] as const) for (const q of of(`io:${t}`)) expect(mainIoType(q)).toBe(t);
    for (const q of of("io|other")) expect(drawsWith(q) === undefined || (drawsWith(q) !== "power" && !mainIoType(q))).toBe(true);
    // A plant with supply and IO points goes under its IO type, not Power.
    const both = plant.find((q) => drawsWith(q) === "both")!;
    expect(g.keyOf(both)).toBe(`io:${mainIoType(both)}`);
    expect(of("io:DI").length + of("io:AI").length).toBeGreaterThan(0);
  });

  test("the view: Group by its groupings, the plant grouped and the rest after as Type has them; Expand all, Collapse all; the filters as they were", () => {
    const view = readFileSync(new URL("../web/components/ToDrawView.svelte", import.meta.url), "utf8");
    expect(view).toContain('<SortMenu word="Group by" tip="How the list is grouped" options={GROUPINGS} sort={grouping}');
    expect(view).toContain('const by = plantGroups(editor.project, grouping, plant.map((r) => r.t!.item));');
    expect(view).toContain('...GROUPS.filter((g) => g.key !== "field" && g.key !== "panel").map(');
    // The fold button since v0.9 E582 and E583, its name on hover: *Collapse all* once every group's open.
    expect(view).toContain("<FoldAllButton expands={!allOpen} disabled={!visibleGroups.length} onclick={foldAll} />");
    expect(view).toContain("const allOpen = $derived(visibleGroups.length > 0 && visibleGroups.every((g) => !folded.has(g.key)));");
    // The filters: All, Left and Drawn, and E533's chips, unchanged.
    expect(view).toContain('<button class="pt-chip" class:on={chip === "left"} onclick={() => (chip = "left")}>Left');
    expect(view).toContain("(!has || r.has === has) && (!io || r.io.includes(io))");
    const menu = readFileSync(new URL("../web/components/SortMenu.svelte", import.meta.url), "utf8");
    expect(menu).toContain('<span class="k">{word}</span>');
  });
});
