import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { deviceRows } from "../core/devicerows";
import { makeDeviceFor } from "../core/devicefrom";
import { newProject } from "../core/model";
import { addPlant, addProjectDevice, setDevices } from "../core/ops";

const web = (f: string) => readFileSync(join(import.meta.dir, "components", f), "utf8");

const card = web("PartDevice.svelte");

// A plant's is its *Device* line in Equipment's panel (v0.9 E705, E719).
describe("v0.9 E531: a part's device, on Parts", () => {
  test("folded once it has a device: what fits behind ▸ Change device, open in full with none or where several differ", () => {
    expect(card).toContain("const folded = $derived(!!current && !mixed && !changing);");
    expect(card).toContain("▸ Change device</button>");
    expect(card).toContain("{#if kind && !folded}");
    expect(card).toContain("{#if kinds.length > 1 && !folded}");
    // Folded afresh for each new pick.
    expect(card).toMatch(/void keys\.join\(","\);\s*kindPick = "";\s*changing = false;/);
  });
  test("Used by: each a link to its row", () => {
    expect(card).toContain("onclick={() => (editor.designPick = { plant: [], row: r.key })}");
  });
  test("what Used by reads: every plant that has the device; New from plant… makes one from the plant and gives it", () => {
    const p = newProject("t");
    const a = addPlant(p, "FCU-01", "Fan coil 1");
    const b = addPlant(p, "FCU-02", "Fan coil 2");
    const c = addPlant(p, "FCU-03", "Fan coil 3");
    const dev = addProjectDevice(p, { name: "Fan coil", maker: "", part: "", kind: "plant", w: 1, h: 1, d: 0 });
    setDevices(p, [`plant:${a.id}`, `plant:${b.id}`], dev.id);
    const usedBy = deviceRows(p).filter((r) => r.device?.id === dev.id).map((r) => r.key);
    expect(usedBy).toEqual([`plant:${a.id}`, `plant:${b.id}`]);
    const { id } = makeDeviceFor(p, [`plant:${c.id}`]);
    expect(p.plant.find((x) => x.id === c.id)?.device).toBe(id);
    expect(p.devices?.find((d) => d.id === id)?.kind).toBe("plant");
  });
});
