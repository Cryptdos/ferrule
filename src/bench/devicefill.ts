/**
 * The fixtures' devices filled in to match what their parts set today (v0.8 E291): each setting a device can set on
 * its part (`drives.ts`) is given the value every part using the device is drawn with. Where its parts differ, the
 * device leaves it empty, so each part's own stands. Nothing is redrawn: every part already is as its device says.
 */
import type { ProjectDevice } from "../core/devices";
import { DRIVES, ownParam } from "../core/drives";
import { SUITS, bareTerminalSize, elementDevice } from "../core/ga";
import { addProjectDevice, setDevices } from "../core/ops";
import { stripTerminals, terminalSuits } from "../core/strips";
import { TERMINAL_KINDS } from "../core/devices";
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

/**
 * A strip's terminals that its plain terminal device doesn't suit (v0.8 E316: a device a terminal, one that suits what
 * it is): each given a generic device of its own kind, at the size it has with none, so the strip is as long as it was.
 */
export function fillStripKinds(p: Project, strip: string): void {
  const made = new Map<string, string>();
  for (const el of stripTerminals(p, strip)) {
    if (el.device) continue;
    const kind = terminalSuits(el);
    const size = bareTerminalSize(p, el);
    const name = `${SUITS.find((s) => s.key === kind)!.label}, generic`;
    const key = `${kind}:${size.w}x${size.h}`;
    let id = made.get(key) ?? p.devices?.find((d) => d.kind === kind && d.name === name && d.w === size.w && d.h === size.h)?.id;
    if (!id) id = addProjectDevice(p, { name, maker: "Generic", part: "", d: 0, kind, ...size }).id;
    made.set(key, id);
    setDevices(p, [`el:${el.id}`], id);
  }
  // Each says how it clamps (v0.9 E74): screw, for a generic terminal, so Check's CK-119 is quiet on the examples.
  for (const el of stripTerminals(p, strip)) {
    const d = p.devices?.find((x) => x.id === el.device);
    if (d && TERMINAL_KINDS.includes(d.kind ?? "") && !d.connection) d.connection = "screw";
  }
}
