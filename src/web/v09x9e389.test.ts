import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { newProject, type Project } from "../core/model";
import { addPlant } from "../core/ops";
import { makeDeviceFor } from "../core/devicefrom";

const src = (f: string) => readFileSync(new URL(`./components/${f}`, import.meta.url), "utf8");

// The heads they were on went with v0.9 E705: a device's made off the *Device* cell of the plant or the part it's for.
describe("v0.9 E389: a new device from what's picked", () => {
  test("made from the picked plant as it's set up and given to it; several, from the first, given to them all, off its *Device* cell (v0.9 E705)", () => {
    expect(src("PlantGrid.svelte")).toContain("newDeviceOf(editor, ids.map((id) => `plant:${id}`));");
  });
  test("a plant's device is made from it as it's set up: its terminals, and given to each picked", () => {
    const p: Project = newProject("t");
    const a = addPlant(p, "FCU-01", "Fan coil", ["1", "2", "3"]);
    const b = addPlant(p, "FCU-02", "Fan coil");
    const { id } = makeDeviceFor(p, [`plant:${a.id}`, `plant:${b.id}`]);
    const dev = p.devices!.find((d) => d.id === id)!;
    expect(dev.terminals?.length).toBe(3);
    expect(p.plant.find((x) => x.id === a.id)!.device).toBe(id);
    expect(p.plant.find((x) => x.id === b.id)!.device).toBe(id);
  });
});
