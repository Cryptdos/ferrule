import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { deviceRows } from "../core/devicerows";
import { makeDeviceFor } from "../core/devicefrom";
import { newProject } from "../core/model";
import { addPlant, addProjectDevice, setDevices } from "../core/ops";

const web = (f: string) => readFileSync(join(import.meta.dir, "components", f), "utf8");
const page = web("PlantPage.svelte");
const card = web("PartDevice.svelte");

describe("v0.9 E531: a plant's page shows its device, as Parts' does", () => {
  test("Parts' Device card between its page's head and its Points card, a plant's key as Parts' rows have it", () => {
    const at = page.indexOf("<PartDevice {editor} keys={[`plant:${plant.id}`]} onuser={pickPlant} />");
    expect(at).toBeGreaterThan(page.indexOf('<div class="phead">'));
    expect(at).toBeLessThan(page.indexOf('<div class="card points">'));
  });
  test("its head's line names its device, or says it has none", () => {
    expect(page).toContain('[plant.description, devName ?? "no device yet", plant.system,');
    // Its Set up no longer says it sets its device.
    expect(page).toContain("title=\"Set up: its tag, description, system and the rest (its device is the Device card's)\"");
  });
  test("the one place a plant's device is set: the Set up's Device step went, and What they share's Device row", () => {
    const setup = web("PlantSetUp.svelte");
    expect(setup).not.toContain('label: "Device"');
    expect(setup).not.toContain("giveDevice(");
    expect(web("ManyPlantProps.svelte")).not.toContain('label: "Device"');
  });
  test("several plant picked: the same card above What they share, one device for them all", () => {
    const many = page.indexOf("<PartDevice {editor} keys={many.map((p) => `plant:${p.id}`)} onuser={pickPlant} />");
    expect(many).toBeGreaterThan(0);
    expect(many).toBeLessThan(page.indexOf("<ManyPlantProps {editor} {many} />"));
    expect(card).toContain('{ofPlant ? "Several plant picked" : "Several picked in the grid"}: one device given to them all here.');
  });
  test("folded once it has a device: what fits behind ▸ Change device, open in full with none or where several differ", () => {
    expect(card).toContain("const folded = $derived(!!current && !mixed && !changing);");
    expect(card).toContain("▸ Change device</button>");
    expect(card).toContain("{#if kind && !folded}");
    expect(card).toContain("{#if kinds.length > 1 && !folded}");
    // Folded afresh for each new pick.
    expect(card).toMatch(/void keys\.join\(","\);\s*kindPick = "";\s*changing = false;/);
  });
  test("its words a plant's: New from plant…, as New from part… is a part's", () => {
    expect(card).toContain('{ofPlant ? "New from plant…" : "New from part…"}</button>');
    expect(card).toContain("None fits: New from plant… makes one from the plant as it's set up.");
  });
  test("Used by: each a link, a plant picking that plant; Take the device's where its terminals differ", () => {
    expect(card).toContain("onclick={() => (onuser ? onuser(r.key) : (editor.designPick = { plant: [], row: r.key }))}");
    expect(page).toContain('const pickPlant = (key: string) => (editor.designPick = { plant: [key.replace(/^plant:/, "")] });');
    expect(card).toContain(">Take the device's</button>");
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
