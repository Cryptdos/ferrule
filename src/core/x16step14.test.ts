import { sheetCount, sheetsOf, surfacesOf } from "./panel";
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { buildKs01 } from "../bench/ks01";
import { checkProject } from "./checks";
import { doorLegendBox, gaCandidates, placeOnRail, selectorPlate } from "./ga";
import { addGaItem, dropGaDevice, placeGaDevice, updateProjectDevice } from "./ops";
import { platesToMake } from "./platemake";
import { parseProject } from "./validate";

const src = (f: string) => readFileSync(new URL(`../web/${f}`, import.meta.url), "utf8");
const ks = () => {
  const { project: p, parts } = buildKs01(null);
  const door = surfacesOf(p).find((pg) => pg.title === "Plates door")!;
  const plate = surfacesOf(p).find((pg) => pg.title === "Backplate: C1 R1")!;
  return { p, parts, door, plate, on: (pg: typeof door, id: string) => pg.gaItems!.find((it) => it.refs?.[0] === id)! };
};

describe("E377: a device with its own face plate", () => {
  test("SOURCE: a 64 mm face, a 30 mm knob, its words round the knob on its face, nothing round it", () => {
    const { p, parts, door, on } = ks();
    const it = on(door, parts.switch3!.id);
    expect([it.w, it.h]).toEqual([64, 64]);
    const sp = selectorPlate(p, door, it)!;
    // Its words sit round the 30 mm knob, inside the 64 mm face.
    for (const w of sp.words) {
      expect(w.at[0]).toBeGreaterThan(it.x);
      expect(w.at[0]).toBeLessThan(it.x + it.w);
      expect(w.at[1]).toBeGreaterThan(it.y);
    }
    expect(doorLegendBox(p, it, door.ga!.scale, door)).toBeNull();
  });
  test("no plate is made for it in the export", () => {
    const { p, parts, door, on } = ks();
    const it = on(door, parts.switch3!.id);
    expect(platesToMake(p).some((x) => x.item === it.id)).toBe(false);
  });
  test("drawn by its face and its cut-out; ticked in Devices", () => {
    expect(src("components/GaLayer.svelte")).toContain("{@const r = (Math.min(w, h, u(cutD)) / 2) * 0.95}");
    expect(src("components/DeviceProps.svelte")).toContain("Has its own legend plate");
  });
});

describe("E378: how a device is mounted", () => {
  test("KS-01: the relay and the timer on an upright rail, turned, their sizes changed over", () => {
    const { parts, plate, on } = ks();
    const k = on(plate, parts.relay!.id);
    const t = on(plate, parts.timer!.id);
    expect(k.upright).toBe(true);
    expect(t.upright).toBe(true);
    expect(k.w).toBeGreaterThan(k.h);
    const rail = plate.gaItems!.find((it) => it.kind === "rail" && it.upright && it.x === 205)!;
    for (const d of [k, t]) expect(d.x + d.w / 2).toBeCloseTo(rail.x + rail.w / 2, 5);
  });
  test("moved off its upright rail onto bare plate, it's turned back", () => {
    const { p, parts, plate, on } = ks();
    const k = on(plate, parts.relay!.id);
    const [w, h] = [k.w, k.h];
    dropGaDevice(p, plate.id, k.id, { x: 150, y: 250 }, { free: true });
    expect(k.upright).toBeUndefined();
    expect([k.w, k.h]).toEqual([h, w]);
  });
  test("a backplate device goes where it's put; the transformer screwed down", () => {
    const { p, parts, plate } = ks();
    const at = placeOnRail(plate, { x: 20, y: 250, w: 20, h: 20 }, { backplate: true });
    expect(at).toMatchObject({ x: 20, y: 250, turned: false });
    // Placed, the transformer (its device: Backplate) stays where it's put, though a rail is near.
    const c = gaCandidates(p, () => "").find((x) => x.refs[0] === parts.fromBelow!.id)!;
    const tr = placeGaDevice(p, plate.id, { kind: "device", x: 12, y: 60, w: c.w, h: c.h, refs: c.refs });
    expect([tr.x, tr.y]).toEqual([12, 60]);
  });
  test("Check: a DIN rail device on no rail; a backplate device over a rail", () => {
    const { p, parts, plate, on } = ks();
    const k = on(plate, parts.relay!.id);
    updateProjectDevice(p, p.devices!.find((d) => d.kind === "transformer")!.id, { mounting: "backplate" });
    const dev = p.devices!.find((d) => d.id === parts.fromBelow!.device)!;
    expect(dev.mounting).toBe("backplate");
    expect(checkProject(p).filter((f) => /screwed to the backplate and sits over a rail|DIN rail mounted and on no rail/.test(f.message))).toEqual([]);
    const c = gaCandidates(p, () => "").find((x) => x.refs[0] === parts.fromBelow!.id)!;
    const tr = placeGaDevice(p, plate.id, { kind: "device", x: 12, y: 60, w: c.w, h: c.h, refs: c.refs });
    expect(checkProject(p).some((f) => f.ids?.includes(tr.id) && /screwed to the backplate and sits over a rail/.test(f.message))).toBe(true);
    void k;
  });
  test("its mounting and its own plate are kept in the file; a device's turn too", () => {
    const { p, parts, plate, on } = ks();
    const back = parseProject(JSON.parse(JSON.stringify(p)));
    expect(back.devices!.find((d) => d.id === parts.fromBelow!.device)!.mounting).toBe("backplate");
    expect(back.devices!.find((d) => d.ownPlate)!.part).toBe("CAM-64");
    expect(back.pages.find((pg) => pg.id === plate.id)!.gaItems!.find((it) => it.refs?.[0] === parts.relay!.id)!.upright).toBe(true);
    void on;
  });
  test("each device's arrow, on screen and not in a layout's print; *Mounting* in Devices", () => {
    const layer = src("components/GaLayer.svelte");
    expect(layer).toContain('<polygon class="uparrow"');
    expect(layer).toContain(":global(body.printing) .ga .uparrow");
    expect(src("components/DeviceProps.svelte")).toContain('<option value="backplate">Backplate</option>');
  });
});
