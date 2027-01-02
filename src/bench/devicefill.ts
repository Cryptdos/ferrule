/** The examples' devices: a generic one for each part that has none, and each filled in from what's drawn. */
import { deviceRows, newDeviceFor } from "../core/devicerows";
import type { ProjectDevice } from "../core/devices";
import { DRIVES, ownParam } from "../core/drives";
import { elementDevice, partSays } from "../core/ga";
import type { Element, Project } from "../core/model";
import { addProjectDevice, setDevices } from "../core/ops";

/** A typed rating as its device gives it: *6 A type D*; a transformer's *230/24 V 300 VA*. */
function rated(el: Element): Partial<ProjectDevice> {
  const typed = String(el.params.rating ?? "").trim();
  const t = /^(\d+)\/(\d+) V (\d+) VA$/.exec(typed);
  if (el.symbol === "transformer" && t) return { takes: { v: Number(t[1]), kind: "ac" }, gives: { v: Number(t[2]), ac: true }, ratingVa: Number(t[3]) };
  const a = /^([\d.]+) A(?: (.+))?$/.exec(typed);
  return a ? { ratedA: Number(a[1]), ...(a[2] ? { prints: a[2] } : {}) } : {};
}
/**
 * A generic device for each part, and each plant, that has none (v0.9 E913): a part's by what it is as it's drawn, never by what
 * it's for, so eight selectors alike are one device, *Selector, 3 position*. A rating typed on a part goes to its device, which
 * it prints from then on. `own`: an example's own for a kind of part, or one of them: its name, and what more it's given; a name
 * left empty is by what it is, as the rest.
 */
export function giveDevices(p: Project, own: (kind: string, el: Element | undefined) => [string, Partial<ProjectDevice>] | undefined): void {
  const els = new Map(p.pages.flatMap((pg) => pg.elements.map((e): [string, Element] => [`el:${e.id}`, e])));
  const made = new Map<string, string>();
  for (const r of deviceRows(p)) {
    if (r.device) continue;
    const kind = r.suits[0] ?? "";
    const el = els.get(r.key);
    const plant = p.plant.find((x) => `plant:${x.id}` === r.key);
    const [called, more] = own(kind, el) ?? ["", {}];
    const name = called || (el ? partSays(p, el) : plant ? plant.description : r.what.replace(/ · /g, ", "));
    const has = el ? rated(el) : {};
    const id = made.get(`${kind}:${name}`) ?? addProjectDevice(p, { name, maker: "Generic", part: "", d: 0, ...newDeviceFor(p, r.key), ...has, ...more }).id;
    made.set(`${kind}:${name}`, id);
    setDevices(p, [r.key], id);
    if (el && Object.keys(has).length) el.params.rating = "";
  }
}

/**
 * The fixtures' devices filled in to match what their parts set today (v0.8 E291): each setting a device can set on
 * its part (`drives.ts`) is given the value every part using the device is drawn with. Where its parts differ, the
 * device leaves it empty, so each part's own stands. Nothing is redrawn: every part already is as its device says.
 */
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
