import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { buildKs01 } from "../bench/ks01";
import { toDraw } from "./design";
import { newProject, type PointForm } from "./model";
import { addPlant, updatePlant } from "./ops";
import { DRAWS_WITH, drawsWith, IO_BADGES, ioTypesOf, mainIoType, POWER_FIRST, powerFirstKey } from "./todraworder";

// v0.9 E533 (as drafted; not a rule, the user's word): To draw sorted and filtered for laying out a schematic. The list
// only: nothing is placed differently.
const view = readFileSync(new URL("../web/components/ToDrawView.svelte", import.meta.url), "utf8");

function plantWith(forms: PointForm[], panel = false) {
  const p = newProject("t");
  const it = addPlant(p, "X-1", "Test");
  updatePlant(p, it.id, { points: forms.map((form, i) => ({ name: `P${i + 1}`, form, pins: [] })), ...(panel ? { inPanel: true } : {}) });
  return p.plant.find((x) => x.id === it.id)!;
}

describe("v0.9 E533: To draw sorted and filtered for laying out a schematic", () => {
  test("what a plant has: supply points only, IO points only, or both; neither has none", () => {
    expect(drawsWith(plantWith(["supply-in", "supply-out"]))).toBe("power");
    expect(drawsWith(plantWith(["contact", "analogue-out"]))).toBe("controls");
    expect(drawsWith(plantWith(["supply-in", "powered-in"]))).toBe("both");
    expect(drawsWith(plantWith(["comms"]))).toBeUndefined();
    expect(drawsWith(plantWith([]))).toBeUndefined();
    expect(DRAWS_WITH.map((d) => d.label)).toEqual(["Power", "Controls", "Power and controls"]);
  });
  test("its IO types: a plant by the points it has, a module by the channels it gives (UIO where a channel takes any)", () => {
    expect(ioTypesOf(plantWith(["analogue-out", "contact", "contact"]))).toEqual(["DI", "AI"]);
    expect(mainIoType(plantWith(["analogue-out", "contact", "contact"]))).toBe("DI");
    expect(mainIoType(plantWith(["analogue-out", "contact"]))).toBe("DI");
    const { project } = buildKs01(null);
    const uio = toDraw(project).modules.find((t) => ioTypesOf(t.item).includes("UIO"));
    expect(uio).toBeDefined();
    expect(IO_BADGES).toEqual(["DI", "DO", "AI", "AO", "UI", "UIO"]);
  });
  test("Power first: power, power and controls, controls, the controller, then plant by IO type", () => {
    expect(POWER_FIRST.map((g) => g.name)).toEqual(["Power", "Power and controls", "Controls", "Controller", "Plant · DI", "Plant · DO", "Plant · AI", "Plant · AO", "Other plant"]);
    expect(powerFirstKey(plantWith(["supply-in"]), "field")).toBe("pf-power");
    expect(powerFirstKey(plantWith(["supply-in", "contact"]), "panel")).toBe("pf-both");
    expect(powerFirstKey(plantWith(["contact"], true), "panel")).toBe("pf-controls");
    expect(powerFirstKey(plantWith(["analogue-out", "analogue-out", "contact"]), "field")).toBe("pf-AI");
    expect(powerFirstKey(plantWith([]), "field")).toBe("pf-other");
  });
  test("KS-01 by Power first: every plant and module in one group, none lost", () => {
    const { project } = buildKs01(null);
    const l = toDraw(project);
    const keys = [...l.plant.map((t) => powerFirstKey(t.item, "field")), ...l.panel.map((t) => powerFirstKey(t.item, "panel")), ...l.modules.map((t) => powerFirstKey(t.item, "modules"))];
    expect(keys.length).toBe(l.plant.length + l.panel.length + l.modules.length);
    for (const k of keys) expect(POWER_FIRST.some((g) => g.key === k)).toBe(true);
    expect(keys.filter((k) => k === "pf-controller").length).toBe(l.modules.length);
    expect(keys.filter((k) => k === "pf-power").length).toBeGreaterThan(0);
    expect(keys.filter((k) => k === "pf-DI").length).toBeGreaterThan(0);
  });
  test("its chips under All, Left and Drawn, picked again to let go; Power first among Group by's groupings (v0.9 E567)", () => {
    expect(view).toContain('onclick={() => (has = has === d.value ? "" : d.value)}>{d.label} {n}</button>');
    expect(view).toContain('<button class="pt-chip io {t.toLowerCase()}" class:on={io === t}');
    expect(view).toContain('onclick={() => (io = io === t ? "" : t)}>{t} {n}</button>');
    expect(view).toContain("(!has || r.has === has) && (!io || r.io.includes(io))");
    // *Sort by* became *Group by* with v0.9 E567, *As listed* its *Type*.
    expect(view).toContain('<SortMenu word="Group by" tip="How the list is grouped" options={GROUPINGS} sort={grouping} desc={false} reverses={false}');
    expect(view).toContain('if (grouping === "power") return [...POWER_FIRST.map(');
    // The list only: placing is as it was.
    expect(view).not.toMatch(/startPlacing\([^)]*(sort|grouping)/);
  });
});
