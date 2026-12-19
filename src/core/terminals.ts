/**
 * A plant's or module's terminals (v0.7 E4): each has a **number**, a whole
 * number and its own on the device, the maker's reference and what Ferrule
 * tells it apart by; and may have an **id** (L, N, +, COM, Y1), what's read,
 * which several terminals of a device can share. A port needs no number and
 * is kept under its name (`~ETHERNET1`, v0.6 E48).
 */
import type { IoPoint, PinInfo, PinRole, PlantItem } from "./model";

/** A terminal number: a whole number. */
export const isWholeNumber = (s: string): boolean => /^\d+$/.test(s);
/**
 * A key with no number: a port's (`~ETHERNET1`, v0.6 E48), or a terminal's
 * that has none yet (`~#1`, v0.8 E31). Neither prints a number.
 */
export const isPortKey = (key: string): boolean => key.startsWith("~");
/** A terminal with no number yet (v0.8 E31), between *Clear all numbers* and *Auto number*: kept under `~#1`, `~#2`… */
export const isBlankKey = (key: string): boolean => key.startsWith("~#");

/**
 * A terminal no longer on its plant or module, kept where it's drawn (v0.9 E232): `!` before the key it had, a key of
 * the view's alone, so a terminal given its number since isn't it.
 */
export const isGone = (key: string): boolean => key.startsWith("!");
export const goneWas = (key: string): string => key.replace(/^!+/, "");

/** What a key that isn't a number was printing: a port's name, a name kept apart by its point (R2.C → C); nothing for a blank one. */
function nameOfKey(key: string): string {
  if (isGone(key)) return nameOfKey(goneWas(key));
  if (isBlankKey(key)) return "";
  if (isPortKey(key)) return key.slice(1);
  const dot = key.lastIndexOf(".");
  return dot > 0 ? key.slice(dot + 1) : key;
}

/**
 * Names given where numbers go (`L`, `N`, `BAT+`) made ids, each on a number
 * of its own, numbered on from the highest number given (v0.7 E4). A name
 * kept apart by its point (`R2.C`) is the id `C`. Its points, roles and
 * terminal settings follow. Numbers and ports are left as they are.
 */
export function numberTerminals(
  terminals: string[],
  pins: Record<string, PinInfo> | undefined,
  points: IoPoint[] | undefined,
): { terminals: string[]; pins: Record<string, PinInfo> | undefined; points: IoPoint[] | undefined; map: Map<string, string> } {
  const map = new Map<string, string>();
  if (terminals.every((t) => isWholeNumber(t) || isPortKey(t))) return { terminals, pins, points, map };
  let next = Math.max(0, ...terminals.filter(isWholeNumber).map(Number)) + 1;
  for (const t of terminals) if (!isWholeNumber(t) && !isPortKey(t)) map.set(t, String(next++));
  const to = (t: string) => map.get(t) ?? t;
  const outPins: Record<string, PinInfo> = {};
  for (const t of terminals) {
    const info = pins?.[t];
    if (map.has(t)) outPins[to(t)] = { ...info, id: info?.id || nameOfKey(t) };
    else if (info) outPins[t] = info;
  }
  const outPoints = points?.map((p) => {
    const roles = p.roles ? (Object.fromEntries(Object.entries(p.roles).map(([k, r]) => [to(k), r])) as Record<string, PinRole>) : undefined;
    return { ...p, pins: p.pins.map(to), ...(roles ? { roles } : {}) };
  });
  return { terminals: terminals.map(to), pins: Object.keys(outPins).length ? outPins : undefined, points: outPoints, map };
}

/** A terminal's id, if it has one. */
export const terminalId = (item: Pick<PlantItem, "pins">, key: string): string => item.pins?.[key]?.id?.trim() ?? "";

/** A plant's terminals with no id (v0.8 E384): with any, its numbers can't be hidden. */
export const terminalsWithoutId = (item: Pick<PlantItem, "pins" | "terminals">): string[] => item.terminals.filter((t) => !terminalId(item, t));

/**
 * Whether a plant's terminal numbers are hidden on its views (v0.8 E384): *Hide terminal numbers* ticked and every
 * terminal with an id. One with none (from a file, or an id cleared after) keeps every number drawn, in its box, so a
 * box and a bare id are never side by side; Check says why.
 */
export const numbersHidden = (item: Pick<PlantItem, "pins" | "terminals" | "hideNumbers">): boolean => item.hideNumbers === true && terminalsWithoutId(item).length === 0;

/** A terminal's number as printed: none for a port kept under its name. */
export const terminalNumber = (key: string): string => (isPortKey(goneWas(key)) ? "" : goneWas(key));

/**
 * What a terminal is called (v0.7 E4): by its id, else by its number (a
 * port without one by its name). This is what a wire marker carries: what's
 * printed at the terminal, nothing more.
 */
export function terminalName(item: Pick<PlantItem, "pins">, key: string): string {
  return terminalId(item, key) || nameOfKey(key);
}

/**
 * What a terminal is called in Check and the schedules (v0.7 E4): by its id,
 * with what tells it apart in brackets where the id is on more than one of
 * the device's terminals: its number where numbers are shown (`RET (62)`), its
 * group where they're hidden (`L (MAINS IN)`).
 */
export function terminalLabel(item: Pick<PlantItem, "pins" | "terminals" | "points" | "hideNumbers">, key: string): string {
  const id = terminalId(item, key);
  // A terminal with no number and no id is a dash, as its Number shows (v0.8 E31).
  if (!id) return nameOfKey(key) || "–";
  const shared = item.terminals.filter((t) => terminalId(item, t) === id).length > 1;
  if (!shared) return id;
  const group = item.pins?.[key]?.group || item.points?.find((p) => p.pins.includes(key))?.name || "";
  const apart = numbersHidden(item) ? group || terminalNumber(key) : terminalNumber(key) || group;
  return apart ? `${id} (${apart})` : id;
}

/**
 * A terminal named by its id where that's what's given (`L` for its number),
 * when the id is on one shown terminal only. Wiring by id is a convenience for
 * drawing in code and for Claude; a number always works.
 */
export function terminalById(item: Pick<PlantItem, "pins" | "terminals">, name: string, among?: string[]): string | null {
  const keys = (among ?? item.terminals).filter((t) => terminalId(item, t) === name);
  return keys.length === 1 ? keys[0]! : null;
}

/** An item's ports, in order (v0.9 E247): its terminals that are sockets, not those with no number yet. */
export const portKeys = (terminals: readonly string[]): string[] => terminals.filter((t) => isPortKey(t) && !isBlankKey(t));
