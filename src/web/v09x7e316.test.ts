/** v0.9 E316: one device, or one network, for everything picked in Design. */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { newProject } from "../core/model";
import { addPlant, setDevices } from "../core/ops";
import { addNetwork, putOnNetwork } from "../core/network";

const src = (f: string) => readFileSync(new URL(`./components/${f}`, import.meta.url), "utf8");

describe("E316: what several picked share, set on them all", () => {
  // Their page's card till v0.9 E705: their panel's lines, as one row's are, *Connects by* worked out (E724).
  test("their panel shows it: System, Device (only what they can all have), their points' lines; (mixed) where they differ", () => {
    const s = src("RowsProps.svelte");
    for (const k of ["System", "Device", "Channel", "Drawn", "Hide terminal numbers"]) expect(s).toContain(k);
    expect(s).toContain('...shared(plants.map((r) => actualOf(editor.project, r, "device")))');
    expect(s).toContain("editor: { kind: \"select\", options: common(pla");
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
