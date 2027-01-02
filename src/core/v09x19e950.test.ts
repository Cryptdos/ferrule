import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { buildBms01 } from "../bench/bms01";
import { buildCp01 } from "../bench/cp01";
import { buildCp02 } from "../bench/cp02";
import { buildKs01 } from "../bench/ks01";
import { buildPack } from "./buildpack";
import { deviceLabels, labelPlaces } from "./devicelabels";
import { inventory } from "./inventory";
import type { Project } from "./model";
import { setPanelData } from "./ops";
import { PACK_NO_R, railDrawn } from "./packpages";
import { panel3d } from "./panel3d";
import { setPanelCell } from "./panelgrid";
import { panelRows } from "./panelrows";
import { PANEL_CHOICES } from "./panelsays";
import { SHELF, isShelf } from "./stands";

/**
 * v0.9 E950 (ruled 2 Jan 2027, 06:57): "yes I remember we said no to the labels on the equipment. Can we make this optional".
 * E345 had taken it away (19:55, 22 Dec 2026): one a device, on the trunking above it.
 */
const say = (p: Project, way: 0 | 1) => (setPanelData(p, setPanelCell(p, panelRows(p), "deviceLabels", "value", PANEL_CHOICES.deviceLabels[way])), p);
const two = (p: Project) => say(p, 1);
const plates = (p: Project) => p.pages.filter((x) => x.surface && x.ga!.view !== "door-front" && x.ga!.view !== "detail");

describe("v0.9 E950: a second label, on the equipment", () => {
  test("off to start: one each, above it, and the row says so, unticked; KS-01 has both, printed on its build notes", () => {
    for (const p of [buildCp01(null).project, buildCp02(null).project, buildBms01(null).project]) {
      expect(panelRows(p).find((r) => r.key === "deviceLabels")).toMatchObject({ name: "Device labels", value: "Above each device", panel: false, build: false });
      expect(deviceLabels(p).every((l) => l.n === 1)).toBe(true);
      expect(plates(p).flatMap((pg) => labelPlaces(p, pg)).some((l) => l.on)).toBe(false);
    }
    expect(panelRows(buildKs01(null).project).find((r) => r.key === "deviceLabels")).toMatchObject({ value: "Above each device and on it", panel: false, build: true });
  });
  test("on, two each but a door device's, which has its one inside the door: on the schedule, the inventory and the layouts", () => {
    for (const build of [buildCp02, buildKs01]) {
      const [p, was] = [two(build(null).project), deviceLabels(say(build(null).project, 0))];
      const now = deviceLabels(p);
      expect(now.map((l) => [l.id, l.tag])).toEqual(was.map((l) => [l.id, l.tag]));
      for (const l of now) expect([l.tag, l.n, l.where.endsWith("; and one on it")]).toEqual([l.tag, l.back ? 1 : 2, !l.back]);
      const said = inventory(p).fixings.filter((f) => f.what.startsWith("device label")).map((f) => [f.n, f.what]);
      expect(said).toEqual([[String(now.filter((l) => l.back).length), "device label, 1 each"], [String(2 * now.filter((l) => !l.back).length), "device label, 2 each"]]);
      for (const pg of plates(p)) {
        const all = labelPlaces(p, pg);
        const on = all.filter((l) => l.on);
        if (pg.ga!.view !== "door-back") expect(on.map((l) => l.id).sort()).toEqual(all.filter((l) => !l.on).map((l) => l.id).sort());
        else expect(on).toEqual([]);
        // On its device, inside its edges, past its middle, and reading the way the device stands.
        for (const l of on) {
          const it = pg.gaItems!.find((x) => x.id === l.id)!;
          expect([l.tag, l.x >= it.x && l.y >= it.y && l.x + l.w <= it.x + it.w && l.y + l.h <= it.y + it.h]).toEqual([l.tag, true]);
          // A pan assembly's over its ways, and a shelf's on its lip: what's on them hides the rest.
          if (it.kind === "assembly") expect(l.y + l.h).toBeLessThan(Math.min(...pg.gaItems!.filter((x) => x.kind === "device" && x.x > it.x && x.x < it.x + it.w && x.y > it.y && x.y < it.y + it.h).map((x) => x.y)));
          else expect([l.tag, it.upright ? l.x > it.x + it.w / 2 : l.y > it.y + it.h / 2, l.up]).toEqual([l.tag, true, !!it.upright]);
          if (isShelf(it)) expect(l.y).toBeGreaterThan(it.y + it.h - SHELF.lip);
        }
      }
    }
  });
  test("the build pack says both go on, with what's screwed down and once a rail's done, and draws both on the rail", () => {
    const pack = buildPack(two(buildCp02(null).project));
    const rails = pack.flatMap((q) => [q.then, ...(q.strip?.lines ?? []).filter((l) => l.labels).map((l) => l.part)]).filter(Boolean);
    expect(rails.length).toBeGreaterThan(3);
    for (const r of rails) expect(r).toMatch(/^Then label the rail: (\d+ devices, (above|beside) each|1 device, (above|beside) it) and on it$/);
    expect(pack.find((q) => q.fitRuns)!.rows.find((r) => r.group!.startsWith("Screwed down"))!.group).toEndWith("each device with its labels, above it and on it");
    const drawn = pack.flatMap((q) => (q.rail ? [railDrawn(q.rail).parts] : []));
    expect(drawn.length).toBeGreaterThan(3);
    for (const parts of drawn) for (const q of parts) {
      expect([q.part.tag, !!q.own]).toEqual([q.part.tag, !!q.label]);
      if (!q.own) continue;
      // Inside its part, and clear of every number's ring.
      expect([q.part.tag, q.own.y >= q.box.y && q.own.y + q.own.h <= q.box.y + q.box.h]).toEqual([q.part.tag, true]);
      for (const o of parts) expect([q.part.tag, o.part.no, Math.abs(o.no.x - q.own.x) >= PACK_NO_R + q.own.w / 2 || q.own.y >= o.no.y + PACK_NO_R || q.own.y + q.own.h <= o.no.y - PACK_NO_R]).toEqual([q.part.tag, o.part.no, true]);
    }
    expect(buildPack(say(buildCp02(null).project, 0)).flatMap((q) => (q.rail ? railDrawn(q.rail).parts : [])).some((q) => q.own)).toBe(false);
  });
  test("on a layout its tag goes in what it leaves of the face; no room for both at the scale, and the tag's there alone (KS-01's sheets 22 and 24)", () => {
    const layer = readFileSync(new URL("../web/components/GaLayer.svelte", import.meta.url), "utf8");
    expect(layer).toContain("{@const fit = tagIn(it, onFace.get(it.id))}");
    expect(layer).toContain('.filter((l) => !l.on || itemAt.get(l.id)?.kind !== "device" || !tagIn(itemAt.get(l.id)!, l).halo)');
  });
  test("and it's on the face of its device in 3D", () => {
    const p = two(buildCp02(null).project);
    const v = panel3d(p)!;
    const on = v.blocks.filter((b) => b.id.endsWith("#tag3"));
    expect(on.length).toBe(deviceLabels(p).filter((l) => l.n === 2).length);
    for (const b of on) {
      const its = v.blocks.find((x) => x.id === b.id.replace("#tag3", ""))!;
      // Off its surface and no further out than the device is, as a relay's base stands back from the relay in it.
      expect([b.name, b.z[0] > its.z[0] + 5 && b.z[0] <= its.z[1] + 1]).toEqual([b.name, true]);
    }
    const [relay, drive] = ["R3-11", "TX-2-14"].map((t) => on.find((b) => b.name.startsWith(`${t}:`))!);
    expect(relay!.z[0]).toBeLessThan(drive!.z[0]);
  });
});
