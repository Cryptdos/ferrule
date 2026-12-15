import { describe, expect, test } from "bun:test";
import { buildCp02 } from "../bench/cp02";
import { buildKs01 } from "../bench/ks01";
import { dimText, doorDevicePart, doorHoleCentre, railUnder, uprightRailUnder } from "./ga";
import type { GaItem, Page, Project } from "./model";
import { newProject } from "./model";
import { addGaItem, addGaPage, moveGaItems, updateGaItem } from "./ops";
import { surfacesOf } from "./panel";
import { cutList } from "./schedules";

const whole = (v: number) => Math.abs(v - Math.round(v)) < 1e-9;
/** What a builder measures to on an item (v0.9 E2), and whether it's on a whole millimetre. */
function measured(p: Project, pg: Page, it: GaItem): boolean | null {
  if (it.dim || it.kind === "dim" || it.kind === "detail" || it.kind === "frame") return null;
  if (it.kind === "device" && (railUnder(pg, it) || uprightRailUnder(pg, it))) return null;
  if (it.kind === "device" && doorDevicePart(p, it)) return doorHoleCentre(it).every(whole);
  const len = it.kind === "rail" || it.kind === "trunking" ? whole(it.upright ? it.h : it.w) : true;
  return whole(it.x) && whole(it.y) && len;
}

describe("v0.9 E2: a layout places in whole millimetres", () => {
  test("a rail and trunking: corner and length whole, however they're given or moved", () => {
    const p = newProject("t");
    const b = addGaPage(p, "Backplate", { scale: 5, enclosure: { w: 600, h: 800 }, view: "backplate" });
    const rail = addGaItem(p, b.id, { kind: "rail", x: 10.4, y: 100.6, w: 200.6, h: 35 });
    expect([rail.x, rail.y, rail.w]).toEqual([10, 101, 201]);
    moveGaItems(p, b.id, [rail.id], [0.5, 0.3]);
    expect([rail.x, rail.y]).toEqual([11, 101]);
    const run = addGaItem(p, b.id, { kind: "trunking", x: 300, y: 0.5, w: 40, h: 300.5, upright: true });
    expect([run.y, run.h]).toEqual([1, 301]);
    updateGaItem(p, b.id, run.id, { x: 320.5 });
    expect(run.x).toBe(321);
  });

  test("a part clipped to a rail keeps its real size and its place along it: a 22.5 mm relay's neighbour sits on a half", () => {
    const { project: p } = buildKs01(null);
    const plate = surfacesOf(p).find((s) => s.title === "Backplate: C1 R1")!;
    const onRails = plate.gaItems!.filter((it) => it.kind === "device" && railUnder(plate, it));
    expect(onRails.length).toBeGreaterThan(3);
    expect(onRails.some((it) => !whole(it.x) || !whole(it.w))).toBe(true);
  }, 60_000);

  test("a device through a door: its cut-out's centre whole, its own size kept (a 65 mm handle's corner on a half)", () => {
    const { project: p } = buildKs01(null);
    const door = surfacesOf(p).find((s) => s.title === "Door")!;
    const handle = door.gaItems!.find((it) => it.part === "handle")!;
    expect(handle.w).toBe(65);
    expect(doorHoleCentre(handle).every(whole)).toBe(true);
    expect(whole(handle.x)).toBe(false);
    const lamp = door.gaItems!.find((it) => it.kind === "device" && doorDevicePart(p, it)?.kind === "lamp")!;
    moveGaItems(p, door.id, [lamp.id], [0.3, 0.6]);
    expect(doorHoleCentre(lamp).every(whole)).toBe(true);
  }, 60_000);

  test("the examples: every measured position is whole; dimensions and cut lengths are whole millimetres", () => {
    for (const { project: p } of [buildKs01(null), buildCp02(null)]) {
      for (const pg of surfacesOf(p)) for (const it of pg.gaItems ?? []) expect(measured(p, pg, it) ?? true).toBe(true);
      for (const r of cutList(p).rows) expect(whole(r.length)).toBe(true);
    }
    expect([dimText(12.5), dimText(12.4), dimText(-7.6)]).toEqual(["13", "12", "8"]);
  }, 120_000);
});

describe("v0.9 E1, put right in step 2: the New surface window", () => {
  test("is drawn on the page's body, not inside the browser panel", () => {
    const tree = require("node:fs").readFileSync(new URL("../web/components/SheetTree.svelte", import.meta.url), "utf8");
    expect(tree).toContain("{#if newGa}<div use:portal><NewGaSheetDialog");
  });
});
