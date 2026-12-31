/**
 * A device's points set up on the same code as a plant's (E719, R8): the device stands in as a plant item in a small project
 * of its own, what's done to it is a plant's own operation, and its terminals and points are read back. So a cell takes the
 * same words, offers the same choices and flags the same mistakes in a device's grid as in Equipment's.
 */
import type { DeviceEntry, DeviceTerminal, ProjectDevice } from "./devices";
import { isBlankPoint, ioWord, pointsStand, productPoint, terminalKeys, withSpoken } from "./devicepoints";
import { terminalsOf } from "./devicefrom";
import { DRAWN_ONLY, POINT_ROLES, PORT_KINDS, clone, type IoPoint, type PinInfo, type PinRole, type PlantItem, type PortKind, type Project } from "./model";
import { OpError, addPin, deletePin, movePin, takeOffPin, updatePin, updatePlant } from "./ops";
import { deleteTerminals, nameTerminal, showAs } from "./moduleports";
import { takeKept } from "./plantgrid";
import { nameOrNumber, numberOnPoint } from "./pointterms";
import { isWholeNumber } from "./terminals";
import { ROLE_WORDS, commonNamed, commonRole, placeInList, roleMisfit, roleOfWord, withRoles } from "./points";

/** The stand-in's id. */
export const STAND = "stand-in";
type Dev = Pick<ProjectDevice, "id" | "name"> & Partial<ProjectDevice & DeviceEntry>;

/** A small project holding one plant item: the device, with its terminals and points. */
export function standProject(project: Project, dev: Dev): Project {
  const list = dev.terminals ?? [];
  const keys = terminalKeys(list);
  const pins: Record<string, PinInfo> = {};
  list.forEach((t, i) => {
    const p: PinInfo = { ...(t.id ? { id: t.id } : {}), ...(t.group ? { group: t.group } : {}), ...(t.shownAs ? { shownAs: t.shownAs } : {}) };
    if (Object.keys(p).length) pins[keys[i]!] = p;
  });
  const item: PlantItem = { id: STAND, tag: dev.name || "The device", description: "", terminals: keys, pins, points: (dev.points ?? []).map(productPoint), device: dev.id };
  const { files: _f, notes: _n, points: _p, ...own } = dev;
  return clone({
    ...project,
    plant: [item],
    devices: [own as ProjectDevice],
    pages: [],
    conductors: [],
    controllers: [],
    systems: [],
    networks: [],
    supplies: [],
    distributions: [],
    revisions: [],
    templates: [],
    expectations: [],
    assets: {},
    strips: {},
    tagPatterns: {},
    tagReview: {},
  } as Project);
}
export const standItem = (p: Project, id = STAND): PlantItem => p.plant.find((x) => x.id === id)!;

/** A change made to a device's points or terminals: what it then holds. */
export function editOnDevice(project: Project, dev: Dev, fn: (p: Project) => void): { terminals: DeviceTerminal[]; points: IoPoint[] } {
  const p = standProject(project, dev);
  fn(p);
  takeKept(p);
  const it = standItem(p);
  return { terminals: terminalsOf(it), points: (it.points ?? []).map((q) => productPoint(withSpoken(it, q))) };
}

export type TermCol = "n" | "name" | "point" | "role" | "shown" | "group";
export const TERM_COLS: { key: TermCol; label: string; w: number }[] = [
  { key: "n", label: "No.", w: 56 },
  { key: "name", label: "Name", w: 110 },
  { key: "point", label: "Point", w: 140 },
  { key: "role", label: "Does", w: 120 },
  { key: "shown", label: "Shown as", w: 100 },
  { key: "group", label: "Group", w: 90 },
];
const onIt = (it: PlantItem, key: string) => (it.points ?? []).filter((q) => q.pins.includes(key));

/** A terminal's cell: a common on two points names both, and what it does on each. */
export function termText(it: PlantItem, key: string, c: TermCol): string {
  const pin = it.pins?.[key];
  switch (c) {
    case "n":
      return key.startsWith("~") ? "" : key;
    case "name":
      return pin?.id ?? "";
    case "point":
      return onIt(it, key).map((q) => q.name).join(", ");
    case "role":
      return onIt(it, key).map((q) => (q.roles?.[key] ? ROLE_WORDS[q.roles[key]!] : "–")).join(", ").replace(/^–$/, "");
    case "shown":
      return pin?.shownAs ? (PORT_KINDS.find((k) => k.value === pin.shownAs)?.label ?? "") : "Terminal";
    case "group":
      return pin?.group ?? "";
  }
}
/** What a terminal's cell can be set to: its points, and the roles its point offers. */
export function termOptions(it: PlantItem, key: string, c: TermCol): string[] {
  if (c === "point") return ["", ...(it.points ?? []).map((q) => q.name)];
  if (c === "shown") return ["Terminal", ...PORT_KINDS.map((k) => k.label)];
  if (c === "role") {
    const on = onIt(it, key);
    return on.length === 1 ? ["", ...POINT_ROLES[on[0]!.form].map((r) => ROLE_WORDS[r.role])] : [];
  }
  return [];
}
const words = (v: string) => v.split(",").map((x) => x.trim()).filter(Boolean);

/** How many terminals of a point can have a role (v0.9 E611): *Line* three, *Earth* and *FE* any number, every other one. */
export const capOf = (r: PinRole): number => (DRAWN_ONLY.has(r) ? Infinity : r === "line" ? 3 : 1);
/** A point's roles with one given to a terminal: at its most already, it's moved here, off the last that has it. */
function givenRole(q: IoPoint, key: string, r: PinRole | undefined, order: string[]): Record<string, PinRole> {
  const { [key]: _was, ...rest } = q.roles ?? {};
  if (!r) return rest;
  const have = Object.keys(rest).filter((t) => rest[t] === r).sort((a, b) => order.indexOf(a) - order.indexOf(b));
  if (have.length >= capOf(r)) delete rest[have[have.length - 1]!];
  return { ...rest, [key]: r };
}
/** What a terminal does on one of its points, set by its word; nothing, none. */
export function setPointRole(p: Project, id: string, point: string, key: string, word: string): void {
  const it = standItem(p, id);
  const q = it.points?.find((x) => x.name === point);
  if (!q) return;
  const r = word.trim() ? roleOfWord(word.trim()) : undefined;
  if (word.trim() && !r) throw new OpError(`${word.trim()} isn't something a terminal does here: ${POINT_ROLES[q.form].map((x) => ROLE_WORDS[x.role]).join(", ") || "pick its IO type first"}`);
  const bad = r && roleMisfit(r, q.form);
  if (bad) throw new OpError(bad);
  updatePlant(p, id, { points: (it.points ?? []).map((x) => (x === q ? withRoles(x, givenRole(x, key, r, it.terminals), r) : x)) });
}
/** Another point's terminal as a point's list offers it, where it's never taken by its name alone: *C (Run's)*. */
export const theirs = (name: string, point: string) => `${name} (${point}'s)`;
/**
 * A terminal on a point, by its name: the plant's own on no point yet, or one another point has as its common, shared
 * (`commonNamed`, or picked as *C (Run's)*); else a new one, named so, by the point's others. Returns its key.
 */
export function pointTerm(p: Project, id: string, point: string, name = ""): string {
  const it = standItem(p, id);
  const n = name.trim();
  const q = it.points?.find((x) => x.name === point);
  const number = q && !it.module && isWholeNumber(n) ? numberOnPoint(p, id, point, n) : undefined;
  const idOf = (t: string) => it.pins?.[t]?.id?.trim() || t;
  const picked = n ? (it.points ?? []).flatMap((x) => (x === q ? [] : x.pins.filter((t) => theirs(idOf(t), x.name) === n)))[0] : undefined;
  const free = n ? it.terminals.find((t) => !(it.points ?? []).some((x) => x.pins.includes(t)) && idOf(t).toLowerCase() === n.toLowerCase()) : undefined;
  const share = number ? (number === "shared" ? n : undefined) : (picked ?? (n && q && !free ? commonNamed(p, it, q, n) : undefined));
  let key = number ? n : (free ?? share);
  if (!key) {
    key = newTerm(p, id);
    if (n) updatePin(p, id, key, { id: n });
    const now = standItem(p, id);
    const to = placeInList(now, point, now.terminals.filter((t) => t !== key));
    if (to < now.terminals.length - 1) movePin(p, id, key, to);
  }
  const now = standItem(p, id);
  const role = share && q ? commonRole(q.form, now.points?.find((x) => x.name !== point && x.pins.includes(share))?.roles?.[share]) : undefined;
  const k = key;
  updatePlant(p, id, { points: (now.points ?? []).map((x) => (x.name === point ? { ...x, pins: [...x.pins, k], ...(role ? { roles: givenRole(x, k, role, now.terminals) } : {}) } : x)) });
  return key;
}
/** Every point's terminals together, in the points' order, those on none after them: one shared with the first that has it. */
export function byPoint(p: Project, id: string): void {
  const it = standItem(p, id);
  const on = [...new Set((it.points ?? []).flatMap((q) => q.pins))].filter((t) => it.terminals.includes(t));
  updatePlant(p, id, { terminals: [...on, ...it.terminals.filter((t) => !on.includes(t))] });
}
/** A terminal taken off a point; off the plant with it, where no other point has it. */
export function offPoint(p: Project, id: string, point: string, key: string): void {
  const it = standItem(p, id);
  if ((it.points ?? []).some((q) => q.name !== point && q.pins.includes(key))) {
    updatePlant(p, id, {
      points: (it.points ?? []).map((q) => {
        if (q.name !== point) return q;
        const { [key]: _gone, ...roles } = q.roles ?? {};
        return { ...q, pins: q.pins.filter((t) => t !== key), roles };
      }),
    });
  } else if (id === STAND) deletePin(p, id, key);
  else takeOffPin(p, id, key);
}

/** A terminal's cell set. Returns the key it's then kept under. */
export function setTerm(p: Project, key: string, c: TermCol, value: string, id = STAND): string {
  const it = standItem(p, id);
  const v = value.trim();
  switch (c) {
    case "n": {
      if (!v) throw new OpError("A terminal needs a number. A port has none: set Shown as");
      updatePin(p, id, key, { number: v });
      return v;
    }
    case "name": {
      if (it.module) return nameTerminal(p, id, key, v);
      const now = nameOrNumber(p, id, key, v);
      if (now !== key) return now;
      break;
    }
    case "group":
      updatePin(p, id, key, { group: v });
      break;
    case "shown": {
      const k = PORT_KINDS.find((x) => x.label.toLowerCase() === v.toLowerCase())?.value as PortKind | undefined;
      if (v && !k && v.toLowerCase() !== "terminal") throw new OpError(`${v} isn't a kind of port: ${PORT_KINDS.map((x) => x.label).join(", ")}`);
      if (it.module) return showAs(p, id, key, k ?? null);
      updatePin(p, id, key, { shownAs: k ?? null });
      break;
    }
    case "point": {
      // Named, it's on them and no other; a name the device hasn't got is a new point.
      const want = words(v);
      const points = [...(it.points ?? [])];
      for (const n of want) if (!points.some((q) => q.name.toLowerCase() === n.toLowerCase())) points.push({ name: n, form: "none", pins: [] });
      const next = points.map((q) => {
        const on = want.some((n) => n.toLowerCase() === q.name.toLowerCase());
        if (on === q.pins.includes(key)) return q;
        const { [key]: _gone, ...roles } = q.roles ?? {};
        return on ? { ...q, pins: it.terminals.filter((t) => t === key || q.pins.includes(t)) } : { ...q, pins: q.pins.filter((t) => t !== key), roles };
      });
      updatePlant(p, id, { points: next });
      break;
    }
    case "role": {
      const on = onIt(it, key);
      if (!on.length) throw new OpError("Put it on a point first: what it does is what it does there");
      const each = words(v);
      const roles = on.map((q, i): PinRole | undefined => {
        const w = each[i] ?? (on.length === 1 ? v : "");
        if (!w || w === "–") return undefined;
        const r = roleOfWord(w);
        if (!r) throw new OpError(`${w} isn't something a terminal does: ${POINT_ROLES[q.form].map((x) => ROLE_WORDS[x.role]).join(", ") || "pick its point's IO type first"}`);
        const bad = roleMisfit(r, q.form);
        if (bad) throw new OpError(bad);
        return r;
      });
      updatePlant(p, id, { points: (it.points ?? []).map((q) => (on.includes(q) ? withRoles(q, givenRole(q, key, roles[on.indexOf(q)], it.terminals), roles[on.indexOf(q)]) : q)) });
      break;
    }
  }
  // A port is kept under its name, so its key may have moved.
  const now = standItem(p, id);
  return now.terminals.includes(key) ? key : (now.terminals.find((t) => !it.terminals.includes(t)) ?? now.terminals.find((t) => (now.pins?.[t]?.id ?? "") === (c === "name" ? v : (it.pins?.[key]?.id ?? ""))) ?? key);
}
/** A terminal more, the next number. */
export function newTerm(p: Project, id = STAND): string {
  const it = standItem(p, id);
  const n = String(Math.max(0, ...it.terminals.filter((t) => /^\d+$/.test(t)).map(Number)) + 1);
  addPin(p, id, n);
  return n;
}
export const deleteTerms = (p: Project, keys: string[], id = STAND): void => (p.plant.find((x) => x.id === id)?.module ? deleteTerminals(p, id, keys) : keys.forEach((k) => (id === STAND ? deletePin(p, id, k) : takeOffPin(p, id, k))));
/** The terminals picked moved past the next one, up or down. */
export function moveTerms(p: Project, keys: string[], dir: -1 | 1, id = STAND): void {
  const list = standItem(p, id).terminals;
  const at = keys.map((k) => list.indexOf(k)).filter((i) => i >= 0).sort((a, b) => a - b);
  const [first, last] = [at[0], at[at.length - 1]];
  if (first === undefined || last === undefined) return;
  const next = dir < 0 ? list[first - 1] : list[last + 1];
  if (next === undefined) return;
  movePin(p, id, next, dir < 0 ? last : first);
}
/** The points picked moved past the next one. */
export function movePoints(p: Project, names: string[], dir: -1 | 1): void {
  const it = standItem(p);
  const list = [...(it.points ?? [])];
  const at = names.map((n) => list.findIndex((q) => q.name === n)).filter((i) => i >= 0).sort((a, b) => a - b);
  const [first, last] = [at[0], at[at.length - 1]];
  if (first === undefined || last === undefined) return;
  const from = dir < 0 ? first - 1 : last + 1;
  if (from < 0 || from >= list.length) return;
  const [q] = list.splice(from, 1);
  list.splice(dir < 0 ? last : first, 0, q!);
  it.points = list;
}

/**
 * A device's points from the plant that's it, where it has none of its own yet: those most of its plant have, on terminals
 * the device has. The plant they're read from is named, so it can be said.
 */
export function pointsFromPlant(project: Project, dev: Pick<ProjectDevice, "id" | "kind" | "terminals" | "points">): { plant: PlantItem; points: IoPoint[]; alike: number; of: number } | undefined {
  if (dev.points?.length || (dev.kind && dev.kind !== "plant")) return undefined;
  const keys = new Set(terminalKeys(dev.terminals ?? []));
  const sets = new Map<string, { plant: PlantItem; points: IoPoint[]; n: number }>();
  let of = 0;
  for (const p of project.plant) {
    if (p.device !== dev.id || p.module || p.equipment) continue;
    const points = (p.points ?? []).filter((q) => !isBlankPoint(q)).map((q) => {
      const { typed: _t, ...rest } = productPoint(withSpoken(p, q));
      return rest as IoPoint;
    });
    if (!points.length || !points.every((q) => q.pins.every((t) => keys.has(t)))) continue;
    of++;
    const k = JSON.stringify(points);
    const was = sets.get(k);
    if (was) was.n++;
    else sets.set(k, { plant: p, points, n: 1 });
  }
  const best = [...sets.values()].sort((a, b) => b.n - a.n)[0];
  return best ? { plant: best.plant, points: best.points, alike: best.n, of } : undefined;
}

/** How many of a device's terminals are on none of its points. */
export function spareTerms(dev: Pick<ProjectDevice, "terminals" | "points">): string[] {
  const on = new Set((dev.points ?? []).flatMap((q) => q.pins));
  return terminalKeys(dev.terminals ?? []).filter((k) => !on.has(k));
}
export { ioWord, pointsStand };
