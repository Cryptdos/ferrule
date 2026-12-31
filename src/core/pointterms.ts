/** A point's terminals, written as one line (*T1=Signal T2=Return*), put on its plant. */
import { OpError, addPin, freeBlankKey, getPlant, movePin, renamePin, updatePin, updatePlant } from "./ops";
import type { IoPoint, PinRole, PlantItem, Project } from "./model";
import { COMMON_ROLES, ROLE_WORDS, commonNamed, commonRole, placeInList, portNamed, roleOfWord, withRoles } from "./points";
import { isWholeNumber } from "./terminals";

type Term = { id: string; role?: PinRole };
/** The line read: each terminal, with what it does where that's said. */
export const readTerms = (line: string): Term[] =>
  line.split(/[\s,]+/).filter(Boolean).map((tok) => {
    const eq = tok.indexOf("=");
    const role = eq < 0 ? undefined : roleOfWord(tok.slice(eq + 1));
    return { id: eq < 0 ? tok : tok.slice(0, eq), ...(role ? { role } : {}) };
  });

const idOf = (it: PlantItem, t: string) => it.pins?.[t]?.id?.trim() || t;
/** A terminal marked with a number that isn't its own: what an older file has, whose numbers were names under a box Ferrule had numbered. */
const marked = (it: PlantItem, k: string) => isWholeNumber(idOf(it, k)) && idOf(it, k) !== k;
/** Is this terminal in what a point's line says, kept there till it can be taken? */
const awaits = (q: IoPoint, t: string) => q.typed?.terminals !== undefined && readTerms(q.typed.terminals).some((x) => x.id === t);

/**
 * A number typed that's another point's own terminal (v0.9 E843), so the two can't both have it: *2 is Running's NO*. One
 * it has as a common is shared, as a name's is; one it's letting go, its line typed over with others, is free.
 */
export function numberTaken(it: PlantItem, point: string, terms: readonly Term[]): string | undefined {
  for (const t of terms) {
    if (!isWholeNumber(t.id) || marked(it, t.id)) continue;
    const at = (it.points ?? []).find((q) => q.name !== point && q.pins.includes(t.id) && q.roles?.[t.id] && !(q.typed?.terminals !== undefined && !awaits(q, t.id)));
    const role = at?.roles?.[t.id];
    if (at && role && (!COMMON_ROLES.has(role) || (t.role && !COMMON_ROLES.has(t.role)))) return `${t.id} is ${at.name}'s ${ROLE_WORDS[role]}`;
  }
  return undefined;
}

/**
 * A whole number typed is the terminal's own number (v0.9 E843, ruled 31 Dec 2026, 15:19, turning round E340 for numbers).
 * Where there's no such terminal yet, one the point had is given it, its wires and its views with it: the one it had marked
 * so, else, typed over, the one in its place. What's in the way, and is itself marked with another number, goes to that one,
 * or the next free.
 */
function takeNumbers(project: Project, plantId: string, point: string, terms: readonly Term[], typedOver: boolean): void {
  const it = getPlant(project, plantId);
  const p = it.points!.find((x) => x.name === point)!;
  const others = new Set(it.points!.filter((x) => x !== p).flatMap((x) => x.pins));
  const wanted = new Set(terms.map((t) => t.id).filter(isWholeNumber));
  /** The point's own that's free to be another number: on no other point, and no port. */
  const own = (k: string | undefined): k is string => !!k && p.pins.includes(k) && !others.has(k) && !k.startsWith("~");
  const still = (k: string) => terms.some((t) => t.id === idOf(it, k));
  const to = new Map<string, string>();
  terms.forEach((t, i) => {
    if (!isWholeNumber(t.id) || (it.terminals.includes(t.id) && !marked(it, t.id)) || [...to.values()].includes(t.id)) return;
    const was = p.pins[i];
    const mine = p.pins.find((k) => own(k) && idOf(it, k) === t.id && !to.has(k)) ?? (typedOver && terms.length === p.pins.length && own(was) && !still(was) && !to.has(was) ? was : undefined);
    if (mine) to.set(mine, t.id);
  });
  const aside = [...wanted].filter((n) => it.terminals.includes(n) && marked(it, n) && !to.has(n));
  if (!to.size && !aside.length) return;
  const taken = new Set([...it.terminals.filter((k) => !to.has(k) && !aside.includes(k)), ...wanted]);
  let next = Math.max(0, ...[...taken, ...aside.map((k) => idOf(it, k))].filter(isWholeNumber).map(Number)) + 1;
  for (const k of aside) {
    const n = taken.has(idOf(it, k)) ? String(next++) : idOf(it, k);
    to.set(k, n);
    taken.add(n);
  }
  // By way of keys of their own, so two that change places don't meet.
  const moves = [...to].map(([k, n]) => {
    const by = freeBlankKey(it);
    renamePin(project, it, k, by);
    return { by, n, wanted: wanted.has(n) };
  });
  for (const m of moves) {
    renamePin(project, it, m.by, m.n);
    // Its number's its own now: nothing under it says it again, nor the name it had.
    const info = it.pins?.[m.n];
    if (info?.id && (m.wanted || info.id.trim() === m.n)) delete info.id;
    if (info && !Object.keys(info).length) delete it.pins![m.n];
  }
  updatePlant(project, plantId, {});
}

/**
 * What's typed as a terminal's *Name*, kept (v0.9 E843): a whole number is its number, changing places with one that has it,
 * as its *No.* does; anything else, and a port's or a module's, is its name. Returns the key it's then kept under.
 */
export function nameOrNumber(project: Project, plantId: string, key: string, typed: string): string {
  const it = getPlant(project, plantId);
  const v = typed.trim();
  const number = isWholeNumber(v) && !it.module && !it.pins?.[key]?.shownAs;
  updatePin(project, plantId, key, number ? { number: v, id: "" } : { id: v });
  return number ? v : key;
}

/**
 * Terminal *n* made ready to go on a point, added to its list by its number (v0.9 E843): the plant's own on no point, one
 * another point has, which it says it is, or a new one.
 */
export function numberOnPoint(project: Project, plantId: string, point: string, n: string): "shared" | "own" {
  const was = getPlant(project, plantId);
  if (was.points?.find((x) => x.name === point)?.pins.some((k) => idOf(was, k) === n)) throw new OpError(`${n} is on ${point} already`);
  const bad = numberTaken(was, point, [{ id: n }]);
  if (bad) throw new OpError(bad);
  takeNumbers(project, plantId, point, [{ id: n }], false);
  const it = getPlant(project, plantId);
  if (it.terminals.includes(n)) return it.points?.some((x) => x.pins.includes(n)) ? "shared" : "own";
  addPin(project, plantId, n);
  movePin(project, plantId, n, placeInList(it, point, it.terminals.filter((t) => t !== n)));
  return "own";
}

/**
 * A point's terminals set from the file (v0.9 E340): each written is a terminal's id, the point's own taken again by its
 * id, then a terminal of the plant's on no point, else a new one, numbered on in order, as now. **A whole number is the
 * terminal's own number** (v0.9 E843). Its roles as written, a terminal with no `=` none; with none written, it keeps the
 * roles it had. Its terminals not written, and on no other point, go.
 */
export function setPointTerms(project: Project, plantId: string, point: string, terms: readonly Term[], /** Typed over in a cell, not read from a file. */ typedOver = false): void {
  if (!getPlant(project, plantId).points?.some((x) => x.name === point)) return;
  if (terms.some((t) => isWholeNumber(t.id))) takeNumbers(project, plantId, point, terms, typedOver);
  const it = getPlant(project, plantId);
  const p = it.points!.find((x) => x.name === point)!;
  const idOf = (t: string) => it.pins?.[t]?.id?.trim() || t;
  const others = new Set((it.points ?? []).filter((x) => x !== p).flatMap((x) => x.pins));
  const pins = { ...(it.pins ?? {}) };
  const terminals = [...it.terminals];
  // A name's number is the next past them all, those written here among them.
  let next = Math.max(0, ...[...terminals, ...terms.map((t) => t.id)].filter(isWholeNumber).map(Number)) + 1;
  const mine: string[] = [];
  const roles: Record<string, PinRole> = {};
  // Typed over in a cell, a name in the place of one that isn't written any more is that terminal's new one (E719): it keeps
  // its number and its wires.
  const still = new Set(p.pins.filter((k) => terms.some((t) => t.id === idOf(k))));
  for (const [i, t] of terms.entries()) {
    const number = isWholeNumber(t.id);
    let key = number ? (terminals.includes(t.id) ? t.id : undefined) : p.pins.find((k) => !mine.includes(k) && idOf(k) === t.id) ?? terminals.find((k) => !mine.includes(k) && !others.has(k) && !p.pins.includes(k) && idOf(k) === t.id);
    const was = p.pins[i];
    if (typedOver && !number && !key && was && terms.length === p.pins.length && !still.has(was) && !others.has(was) && !mine.includes(was) && !was.startsWith("~")) {
      key = was;
      pins[key] = { ...(pins[key] ?? {}), id: t.id };
    }
    // One another of its points has as its common is that one, shared (30 Dec 2026, 12:18).
    const share = number ? (key && others.has(key) && !p.pins.includes(key) ? key : undefined) : !key && typedOver ? commonNamed(project, it, p, t.id, t.role) : undefined;
    if (share && !mine.includes(share)) key = share;
    if (!key) {
      key = number ? t.id : String(next++);
      terminals.splice(mine.length && !others.has(mine[mine.length - 1]!) ? terminals.indexOf(mine[mine.length - 1]!) + 1 : placeInList(it, point, terminals), 0, key);
      if (!number) pins[key] = { id: t.id };
    }
    if (mine.includes(key)) continue;
    mine.push(key);
    // Written by its number, it's known by it: a name it had goes, but where another point has it by that name.
    if (number && !others.has(key) && pins[key]?.id) {
      const { id: _was, ...rest } = pins[key]!;
      pins[key] = rest;
      if (!Object.keys(rest).length) delete pins[key];
    }
    const there = share ? it.points?.find((x) => x !== p && x.pins.includes(share))?.roles?.[share] : undefined;
    const role = t.role ?? (key === share && (!number || there) ? commonRole(p.form, there) : undefined);
    if (role) roles[key] = role;
  }
  // Its terminals not written go, where no other point has them, or is about to: two that change places keep their wires.
  const gone = new Set(p.pins.filter((k) => !mine.includes(k) && !others.has(k) && !it.points!.some((x) => x !== p && awaits(x, k))));
  for (const k of gone) delete pins[k];
  const written = terms.some((t) => t.role) || Object.keys(roles).length > 0;
  const points = (it.points ?? []).map((x) => (x === p ? (written ? withRoles({ ...x, pins: mine }, roles, terms.find((t) => t.role)?.role) : { ...x, pins: mine }) : x));
  updatePlant(project, plantId, { terminals: terminals.filter((k) => !gone.has(k)), pins, points });
  // A comms point's port by its name (30 Dec 2026, 12:44): an Ethernet or a USB one is drawn as one, with no number.
  if (p.form !== "comms") return;
  const now = () => getPlant(project, plantId);
  for (const k of [...(now().points?.find((x) => x.name === point)?.pins ?? [])]) {
    const port = now().pins?.[k]?.shownAs ? undefined : portNamed(now().pins?.[k]?.id ?? "");
    if (port) updatePin(project, plantId, k, { shownAs: port });
  }
}
