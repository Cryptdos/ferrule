import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { buildKs01 } from "../bench/ks01";
import { deviceLabels, labelPlaces } from "./devicelabels";
import { inventory } from "./inventory";
import { oneLabel } from "./onelabel.testkit";
import { panel3d } from "./panel3d";
import { parseProject } from "./validate";

const p = oneLabel(buildKs01(null).project);

describe("v0.9 E345: a device's label, one, on the trunking above it", () => {
  test("one each; the inventory counts one each", () => {
    const labels = deviceLabels(p);
    expect(labels.every((l) => l.n === 1)).toBe(true);
    expect(inventory(p).fixings.find((f) => f.what.startsWith("device label"))).toMatchObject({ n: String(labels.length), what: "device label, 1 each" });
  });
  test("a door device's on the inside of the door, above its back, drawn there and in 3D", () => {
    const inside = p.pages.find((pg) => pg.ga?.view === "door-back")!;
    const placed = labelPlaces(p, inside);
    expect(placed.length).toBeGreaterThan(0);
    expect(placed.every((l) => !l.run)).toBe(true);
    const v = panel3d(p)!;
    const onDoor = v.blocks.filter((b) => b.id.endsWith("#tag2") && b.door);
    expect(onDoor.length).toBe(placed.length);
    expect(deviceLabels(p).filter((l) => l.back).every((l) => l.where.endsWith("inside the door, above it"))).toBe(true);
  });
  test("nothing on a door's front; no Second label in the Panel window or the file", () => {
    for (const pg of p.pages.filter((x) => x.ga?.view === "door-front")) expect(labelPlaces(p, pg)).toEqual([]);
    expect(readFileSync(new URL("../web/components/PanelWindow.svelte", import.meta.url), "utf8")).not.toContain("Second label");
    expect(parseProject(JSON.parse(JSON.stringify({ ...p, layoutRules: { secondLabel: "backplate", trunkingRoom: 30 } }))).layoutRules).toEqual({ trunkingRoom: 30 });
  });
});
