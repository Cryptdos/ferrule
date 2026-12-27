/**
 * What narrows the devices offered for a part (v0.9 E526, as drafted): every setting a kind's devices have that tells them
 * apart, a row of chips each, the list's columns first (*Voltage*, *Draw*, *Poles* for a relay) and the rest under *More*
 * (its current flow, what its kind sets on its part, its maker, its mounting). A row is offered only where the devices
 * differ in it. Its values are words, as a chip reads them; nothing here sets anything on a part (v0.9 E524).
 */
import { DEVICE_COL_LABELS, MOUNTING_NAMES, deviceCell, deviceSays, kindColumns, type ProjectDevice } from "./devices";
import { deviceChips } from "./drives";

export interface Narrowing {
  key: string;
  label: string;
  /** What a device says for it, as its chip reads; "" where it says nothing. */
  of: (d: Partial<ProjectDevice>) => string;
  /** Under *More*, folded: not one of the list's columns. */
  more: boolean;
}

const FLOW: Record<string, string> = { ac: "AC", dc: "DC", both: "AC or DC" };

/** Every narrowing a kind's devices could be told apart by, in order: its columns, then the rest. */
export function allNarrowings(kind: string, devices: readonly Partial<ProjectDevice>[]): Narrowing[] {
  const cols = kindColumns(kind, devices);
  const out: Narrowing[] = cols.map((c) => ({
    key: c,
    label: DEVICE_COL_LABELS[c],
    of: (d) => {
      const t = deviceCell(d, c, kind);
      return t.unset ? "" : t.text === "–" ? "" : t.text;
    },
    more: false,
  }));
  if (deviceSays(kind).takes) out.push({ key: "flow", label: "Current flow", of: (d) => FLOW[d.takes?.kind ?? ""] ?? "", more: true });
  // What its kind sets on its part, and its look, as its chips say them (a relay's aux, a timer's timing, a lamp's colour).
  const chipKeys = [...new Set(devices.flatMap((d) => deviceChips(d, kind).map((c) => c.key)))].filter((k) => !cols.includes(k as never));
  for (const k of chipKeys) {
    const label = devices.map((d) => deviceChips(d, kind).find((c) => c.key === k)?.label).find(Boolean) ?? k;
    out.push({ key: `chip:${k}`, label, of: (d) => deviceChips(d, kind).find((c) => c.key === k)?.text ?? "", more: true });
  }
  out.push({ key: "maker", label: "Maker", of: (d) => d.maker ?? "", more: true });
  out.push({ key: "mounting", label: "Mounting", of: (d) => (d.mounting?.length ? d.mounting.map((m) => MOUNTING_NAMES[m]).join(", ") : ""), more: true });
  return out;
}

/** The narrowings that tell the devices offered apart: where two or more of them say different things. */
export function narrowings(kind: string, devices: readonly Partial<ProjectDevice>[]): Narrowing[] {
  return allNarrowings(kind, devices).filter((n) => new Set(devices.map(n.of).filter(Boolean)).size > 1);
}

/**
 * Several parts' narrowing as their chips show it (v0.9 E524): the value they agree on, or *mixed* where they don't;
 * a part with none set reads as *Any*.
 */
export function sharedNarrowing(each: readonly Readonly<Record<string, string>>[], key: string): { value: string; mixed: boolean } {
  const vals = new Set(each.map((x) => x[key] ?? ""));
  return vals.size <= 1 ? { value: [...vals][0] ?? "", mixed: false } : { value: "", mixed: true };
}
