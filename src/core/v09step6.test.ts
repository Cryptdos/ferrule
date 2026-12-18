import { describe, expect, setDefaultTimeout, test } from "bun:test";
import { readFileSync } from "node:fs";
import { buildKs01 } from "../bench/ks01";
import { checkProject } from "./checks";
import { leverFouls, leverOf, leverSwing, swingMeets } from "./ga";
import type { Project } from "./model";
import { updateGaItem, updateProjectDevice } from "./ops";
import { surfacesOf } from "./panel";
import { parseProject } from "./validate";

// KS-01 is built afresh in several of these.
setDefaultTimeout(20_000);
const src = (f: string) => readFileSync(new URL(`../${f}`, import.meta.url), "utf8");
const ks = () => {
  const k = buildKs01(null);
  const p = k.project;
  const door = surfacesOf(p).find((s) => s.title === "Door")!;
  const handle = door.gaItems!.find((it) => it.part === "handle")!;
  const iso = p.devices!.find((d) => d.part === "ISO-20")!;
  return { ...k, p, door, handle, iso };
};
const swings = (p: Project) => checkProject(p).filter((f) => /'s lever swings over /.test(f.message)).map((f) => f.message);

describe("v0.9 E7: a door isolator's handle, rotary or lever", () => {
  test("a device's Handle: Rotary unless set, a lever with its Length; kept in the file", () => {
    const { p, iso, handle } = ks();
    expect(iso).toMatchObject({ handle: "lever", leverLength: 80 });
    expect(leverOf(p, handle)).toEqual({ length: 80 });
    const back = parseProject(JSON.parse(JSON.stringify(p)));
    expect(back.devices!.find((d) => d.id === iso.id)).toMatchObject({ handle: "lever", leverLength: 80 });
    updateProjectDevice(p, iso.id, { handle: undefined });
    expect(iso.handle).toBeUndefined();
    expect(iso.leverLength).toBeUndefined();
    expect(leverOf(p, handle)).toBeNull();
    expect(() => updateProjectDevice(p, iso.id, { handle: "lever", leverLength: -5 })).toThrow(/more than 0/);
  });

  test("its swing: a quarter turn up to the right about its shaft, to its length", () => {
    const s = leverSwing({ x: 0, y: 100, w: 40, h: 40 }, 80);
    expect(s).toEqual({ cx: 20, cy: 120, r: 80 });
    expect(swingMeets(s, { x: 30, y: 60, w: 10, h: 10 })).toBe(true); // up and to the right, near
    expect(swingMeets(s, { x: -40, y: 60, w: 10, h: 10 })).toBe(false); // to the left of off
    expect(swingMeets(s, { x: 30, y: 130, w: 10, h: 10 })).toBe(false); // below on
    expect(swingMeets(s, { x: 85, y: 45, w: 10, h: 10 })).toBe(false); // in the corner past its reach
  });

  test("KS-01: clear of the meter as placed; a lamp moved into its swing, Check warns naming both", { timeout: 20_000 }, () => {
    const { p, door, handle } = ks();
    expect(swings(p)).toEqual([]);
    const lamp = door.gaItems!.find((it) => it.kind === "device" && it.x === 690 && it.y === 175)!;
    updateGaItem(p, door.id, lamp.id, { y: 100 });
    expect(leverFouls(p, door).map((f) => f.over.map((o) => o.id))).toEqual([[lamp.id]]);
    expect(swings(p)).toEqual(["Door: Q10-16's lever swings over P1-23"]);
    // A rotary grip has no swing to cross.
    updateProjectDevice(p, p.devices!.find((d) => d.part === "ISO-20")!.id, { handle: undefined });
    expect(swings(p)).toEqual([]);
    void handle;
  });

  test("drawn as an outlined taper at its length, its swing a dashed arc (v0.9 E94); turned in Simulate as the grip is; Handle on the device's page", () => {
    const layer = src("web/components/GaLayer.svelte");
    expect(layer).toContain("{@const lv = leverOf(project, it)}");
    expect(layer).toContain('<polygon class="lever"');
    expect(layer).toContain('<path class="lever-swing"');
    // At its angles since v0.9 E26: 0 up and I at 3 unless its device sets them.
    expect(layer).toContain("{@const ax = dir(on ? a1 : a0)}");
    const dp = src("web/components/DeviceProps.svelte");
    expect(dp).toContain('<option value="lever">Lever</option>');
    expect(dp).toContain("Length (mm)");
  });
});
