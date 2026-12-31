/**
 * A plant device's points (E719): what the product has, as its data sheet lists them, each with its IO type, its signal and
 * what each of its terminals does, as a controller module's device has had. A plant given the device takes them. What's the
 * job's (the channel, where it goes, what it follows, its label) is never a device's.
 */
import { heldSignal } from "./iotype";
import { protocolOf } from "./design";
import type { DeviceTerminal, ProjectDevice } from "./devices";
import { POINT_FORMS, POINT_ROLES, VOLTAGE_FORMS, type IoPoint, type PinRole, type PlantItem, type PointForm, type Project } from "./model";

/** What a plant keeps each of a device's terminals under: its number, or a port's name after a `~`. */
export function terminalKeys(list: readonly DeviceTerminal[]): string[] {
  const out: string[] = [];
  for (const t of list) {
    const base = t.n || `~${(t.id ?? "").replace(/\s+/g, "") || "port"}`;
    let k = base;
    for (let i = 2; !t.n && out.includes(k); i++) k = `${base}-${i}`;
    out.push(k);
  }
  return out;
}

/** What a point is to the controller: DI, DO, AI, AO, PWR or COMMS; none where it isn't set. */
export function ioWord(f: PointForm): string {
  if (f === "comms") return "COMMS";
  if (f === "none") return "";
  return POINT_FORMS.find((x) => x.value === f)?.side ?? "PWR";
}
/** Two points of one kind: the same IO type, a power input never an output. */
const kindOf = (f: PointForm) => (ioWord(f) === "PWR" ? f : ioWord(f));

/** A point as its device holds it. A power point's voltage is its device's *Voltage* or *Gives*, said once there. */
export function productPoint(q: IoPoint): IoPoint {
  const roles = Object.fromEntries(Object.entries(q.roles ?? {}).filter(([t]) => q.pins.includes(t))) as Record<string, PinRole>;
  return {
    name: q.name,
    form: q.form,
    pins: [...q.pins],
    ...(Object.keys(roles).length ? { roles } : {}),
    ...(q.signal && !VOLTAGE_FORMS.has(q.form) ? { signal: q.signal } : {}),
    ...(q.sensor ? { sensor: q.sensor } : {}),
    ...(q.typed && Object.keys(q.typed).length ? { typed: { ...q.typed } } : {}),
  };
}

/** A device's points as read from a file or the library: each name once, its terminals and roles those it can have. */
export function parseDevicePoints(v: unknown, terminals: readonly DeviceTerminal[] = []): IoPoint[] | undefined {
  if (!Array.isArray(v)) return undefined;
  const keys = new Set(terminalKeys(terminals));
  const forms = new Set<string>([...POINT_FORMS.map((f) => f.value), "none"]);
  const str = (x: unknown) => (typeof x === "string" && x.trim() ? x.trim() : undefined);
  const out: IoPoint[] = [];
  for (const x of v) {
    if (typeof x !== "object" || x === null) continue;
    const o = x as Record<string, unknown>;
    const name = str(o.name);
    if (!name || out.some((q) => q.name === name)) continue;
    const form = (forms.has(o.form as string) ? o.form : "none") as PointForm;
    const pins = (Array.isArray(o.pins) ? o.pins : []).filter((t): t is string => typeof t === "string" && keys.has(t));
    const can = new Set<string>(POINT_ROLES[form].map((r) => r.role));
    const roles = Object.fromEntries(Object.entries((o.roles ?? {}) as Record<string, unknown>).filter(([t, r]) => pins.includes(t) && can.has(r as string))) as Record<string, PinRole>;
    const typed = Object.fromEntries(Object.entries((o.typed ?? {}) as Record<string, unknown>).filter(([, t]) => typeof t === "string")) as Record<string, string>;
    out.push(productPoint({ name, form, pins, roles, signal: heldSignal(form, str(o.signal) ?? ""), ...(str(o.sensor) ? { sensor: str(o.sensor) as never } : {}), typed }));
  }
  return out.length ? out : undefined;
}

/** A point nothing's been set on: only a name. */
export const isBlankPoint = (q: IoPoint): boolean => q.form === "none" && !q.pins.length && !q.signal && !q.channel && !q.follows?.length && !q.label;
const low = (s: string) => s.trim().toLowerCase();
/** A name given by itself (*Point 1*), so it says nothing of what the point is. */
export const byItself = (s: string) => /^point \d+$/i.test(s.trim());

/**
 * Which of its device's points each of a plant's is, by the plant's point's name: by the name (or the one it was matched to
 * before, `of`); else, of one IO type, where one of the two names says nothing (*Point 1*), or each has only the one point.
 * Two that both have names of their own are never paired by guess: a *Fault* isn't a *Running* because both are a DI.
 */
export function matchPoints(mine: readonly IoPoint[], theirs: readonly IoPoint[]): Map<string, IoPoint> {
  const out = new Map<string, IoPoint>();
  const used = new Set<IoPoint>();
  const pair = (m: IoPoint, d: IoPoint | undefined) => {
    if (!d || out.has(m.name) || used.has(d)) return;
    out.set(m.name, d);
    used.add(d);
  };
  const left = (d: IoPoint) => !used.has(d);
  for (const m of mine) if (m.of) pair(m, theirs.find((d) => left(d) && low(d.name) === low(m.of!)));
  for (const m of mine) if (!out.has(m.name)) pair(m, theirs.find((d) => left(d) && low(d.name) === low(m.name)));
  for (const m of mine) {
    if (out.has(m.name) || m.form === "none") continue;
    const a = mine.filter((x) => !out.has(x.name) && kindOf(x.form) === kindOf(m.form));
    const b = theirs.filter((x) => left(x) && kindOf(x.form) === kindOf(m.form));
    if (a.length !== 1 || b.length !== 1) continue;
    if (byItself(m.name) || byItself(b[0]!.name) || (mine.length === 1 && theirs.length === 1)) pair(m, b[0]);
  }
  return out;
}

const roleText = (q: IoPoint) => JSON.stringify(Object.entries(q.roles ?? {}).filter(([t]) => q.pins.includes(t)).sort(([a], [b]) => a.localeCompare(b)));
/** A plant's point with what it speaks as its signal, as a device's own says it: the plant holds it for the one it's on its network by. */
export const withSpoken = (it: Pick<PlantItem, "points" | "protocol">, q: IoPoint): IoPoint => {
  const v = q.form === "comms" ? protocolOf(it, q) : "";
  return v && v !== q.signal ? { ...q, signal: v } : q;
};
/** A plant's point as its device has it: its IO type, signal, terminals and their roles. */
export const samePoint = (m: IoPoint, d: IoPoint) => m.form === d.form && (VOLTAGE_FORMS.has(d.form) || (d.form === "comms" && !d.signal) || (m.signal ?? "") === (d.signal ?? "")) && m.pins.join() === d.pins.join() && roleText(m) === roleText(d);

/** How a plant's points stand with its device's: those that differ, those it hasn't got, and its own the plant doesn't use. */
export function pointsStand(item: Pick<PlantItem, "points" | "protocol">, dev: Pick<ProjectDevice, "points"> | undefined): { differ: string[]; astray: string[]; unused: IoPoint[] } {
  const theirs = dev?.points ?? [];
  if (!theirs.length) return { differ: [], astray: [], unused: [] };
  const mine = (item.points ?? []).filter((q) => !isBlankPoint(q));
  const m = matchPoints(mine, theirs);
  const on = new Set(m.values());
  return {
    differ: mine.filter((q) => m.has(q.name) && !samePoint(withSpoken(item, q), m.get(q.name)!)).map((q) => q.name),
    astray: mine.filter((q) => !m.has(q.name)).map((q) => q.name),
    unused: theirs.filter((d) => !on.has(d)),
  };
}

/** A plant's point made its device's: what the product says of it; its name, and what's the job's, its own. */
export function takePoint(p: IoPoint, d: IoPoint): void {
  if (ioWord(p.form) !== ioWord(d.form)) {
    delete p.channel;
    delete p.confirmed;
  }
  p.form = d.form;
  p.pins = [...d.pins];
  if (d.roles) p.roles = { ...d.roles };
  else delete p.roles;
  for (const k of ["signal", "sensor"] as const) {
    // A voltage is the device's own; what a comms point speaks is the plant's, where its device doesn't say.
    if (k === "signal" && (VOLTAGE_FORMS.has(d.form) || (d.form === "comms" && !d.signal))) continue;
    if (d[k]) (p as unknown as Record<string, unknown>)[k] = d[k];
    else delete p[k];
  }
  if (low(p.name) !== low(d.name)) p.of = d.name;
  else delete p.of;
  if (p.typed) {
    for (const k of ["type", "signal", "terminals"]) delete p.typed[k];
    if (!Object.keys(p.typed).length) delete p.typed;
  }
}

/**
 * Where each of a plant's terminals goes on its device, by the device's keys: a matched point's by what it does (its Input
 * to the device's Input), then those on no point by place, onto the device's on none. One on a point the device hasn't got
 * goes nowhere: an enable is never put on whatever's left, a line and neutral among it.
 */
export function placeTerminals(item: Pick<PlantItem, "terminals" | "points">, dev: Pick<ProjectDevice, "terminals" | "points">): Map<string, string> {
  const keys = terminalKeys(dev.terminals ?? []);
  const theirs = dev.points ?? [];
  const at = new Map<string, string>();
  if (!theirs.length) {
    item.terminals.slice(0, keys.length).forEach((t, i) => at.set(t, keys[i]!));
    return at;
  }
  const taken = new Set<string>();
  const put = (t: string, k: string | undefined) => {
    if (!k || at.has(t) || taken.has(k)) return;
    at.set(t, k);
    taken.add(k);
  };
  const mine = (item.points ?? []).filter((q) => !isBlankPoint(q));
  const pairs = matchPoints(mine, theirs);
  for (const q of mine) {
    const d = pairs.get(q.name);
    if (!d) continue;
    for (const t of q.pins) if (q.roles?.[t]) put(t, d.pins.find((k) => !taken.has(k) && d.roles?.[k] === q.roles![t]));
    for (const t of q.pins) if (!q.roles?.[t]) put(t, d.pins.find((k) => !taken.has(k)));
  }
  const onMine = new Set((item.points ?? []).flatMap((q) => q.pins));
  const onTheirs = new Set(theirs.flatMap((q) => q.pins));
  const spare = keys.filter((k) => !onTheirs.has(k));
  for (const t of item.terminals) if (!onMine.has(t)) put(t, spare.find((k) => !taken.has(k)));
  // A plant with no points set up yet has only its places to go by.
  if (!mine.length) for (const t of item.terminals) put(t, keys.find((k) => !taken.has(k)));
  return at;
}

/** A device's points in few words: *Enable DO, Fault DI*. */
export const pointsSaid = (points: readonly IoPoint[]): string => points.map((q) => [q.name, ioWord(q.form)].filter(Boolean).join(" ")).join(", ");
