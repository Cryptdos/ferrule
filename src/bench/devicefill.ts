/**
 * The fixtures' devices filled in to match what their parts set today (v0.8 E291): each setting a device can set on
 * its part (`drives.ts`) is given the value every part using the device is drawn with. Where its parts differ, the
 * device leaves it empty, so each part's own stands. Nothing is redrawn: every part already is as its device says.
 */
import type { ProjectDevice } from "../core/devices";
import { DRIVES, ownParam } from "../core/drives";
import { elementDevice } from "../core/ga";
import type { Project } from "../core/model";

export function fillDevicesFromParts(p: Project): void {
  const seen = new Map<string, Map<string, Set<string>>>();
  const note = (dev: ProjectDevice, field: string, v: unknown) => {
    const byField = seen.get(dev.id) ?? new Map<string, Set<string>>();
    seen.set(dev.id, byField);
    const vals = byField.get(field) ?? new Set<string>();
    byField.set(field, vals);
    vals.add(JSON.stringify(v));
  };
  for (const pg of p.pages) {
    for (const el of pg.ga ? [] : pg.elements) {
      if (el.symbol === "terminal") continue;
      const dev = elementDevice(p, el);
      if (!dev) continue;
      for (const d of DRIVES) {
        if (!d.symbols.includes(el.symbol) || (dev.kind && !d.kinds.includes(dev.kind))) continue;
        const own = ownParam(el, d.param);
        note(dev, d.field, d.field === "positions" ? Number(own) : own);
      }
    }
    for (const it of pg.gaItems ?? []) {
      if (it.kind !== "earthbar" || !it.device) continue;
      const dev = p.devices?.find((x) => x.id === it.device);
      if (!dev || (dev.kind && dev.kind !== "earthBar")) continue;
      note(dev, "thread", it.hole ?? "M5");
      note(dev, "ways", it.points ?? 10);
    }
  }
  for (const dev of p.devices ?? []) {
    for (const [field, vals] of seen.get(dev.id) ?? []) {
      const rec = dev as unknown as Record<string, unknown>;
      if (vals.size !== 1 || rec[field] !== undefined) continue;
      const v = JSON.parse([...vals][0]!) as unknown;
      if (v === "" ) continue;
      rec[field] = v;
    }
  }
}
