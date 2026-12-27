/** v0.9 E316: one device, or one network, for everything picked in Design. */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { newProject } from "../core/model";
import { addPlant, setDevices } from "../core/ops";
import { addNetwork, putOnNetwork } from "../core/network";

const src = (f: string) => readFileSync(new URL(`./components/${f}`, import.meta.url), "utf8");

describe("E316: what several picked share, set on them all", () => {
  test("their page shows it: Device (only what suits them all), Put on network, Connects by, Mark, Power; (mixed) where they differ", () => {
    const s = src("ManyPlantProps.svelte");
    expect(s).toContain("editor.apply((p) => putOnNetwork(p, ids, v))");
    // Drawn by the one card of what several share since v0.9 E383, its fields named here; their device the Device card's
    // since v0.9 E531, one device given to them all.
    for (const k of ["Put on network", "Connects by", "Mark", "Power"]) expect(s).toContain(`label: "${k}"`);
    expect(s).not.toContain('label: "Device"');
    expect(src("PlantPage.svelte")).toContain("<PartDevice {editor} keys={many.map((p) => `plant:${p.id}`)} onuser={pickPlant} />");
    expect(src("SharedCard.svelte")).toContain('<span class="k">{f.label}</span>');
    expect(src("SharedCard.svelte")).toContain("(mixed)</option>");
    expect(src("PlantPage.svelte")).toContain("<ManyPlantProps {editor} {many} />");
  });
  test("one network for them all, as one change", () => {
    const p = newProject("t");
    const a = addPlant(p, "CV-1", "Converter 1");
    const b = addPlant(p, "CV-2", "Converter 2");
    const n = addNetwork(p, "lan", "BACnet/IP");
    putOnNetwork(p, [a.id, b.id], n.id);
    expect(p.plant.every((x) => x.network === n.id && x.connects === "comms")).toBe(true);
    setDevices(p, [`plant:${a.id}`, `plant:${b.id}`], null);
    expect(p.plant.every((x) => !x.device)).toBe(true);
  });
});
