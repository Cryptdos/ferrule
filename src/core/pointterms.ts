/** A point's terminals, written as one line (*T1=Signal T2=Return*), put on its plant. */
import { getPlant, updatePin, updatePlant } from "./ops";
import type { PinRole, Project } from "./model";
import { commonNamed, commonRole, placeInList, portNamed, withRoles } from "./points";
import { isWholeNumber } from "./terminals";

/**
 * A point's terminals set from the file (v0.9 E340): each written is a terminal's id (never its number: *1* is the
 * terminal labelled 1), the point's own taken again by its id, then a terminal of the plant's on no point, else a new
 * one, numbered on in order, as now. Its roles as written, a terminal with no `=` none; with none written, it keeps the
 * roles it had. Its terminals not written, and on no other point, go.
 */
export function setPointTerms(project: Project, plantId: string, point: string, terms: { id: string; role?: PinRole }[], /** Typed over in a cell, not read from a file. */ typedOver = false): void {
  const it = getPlant(project, plantId);
  const p = it.points?.find((x) => x.name === point);
  if (!p) return;
  const idOf = (t: string) => it.pins?.[t]?.id?.trim() || t;
  const others = new Set((it.points ?? []).filter((x) => x !== p).flatMap((x) => x.pins));
  const pins = { ...(it.pins ?? {}) };
  const terminals = [...it.terminals];
  let next = Math.max(0, ...terminals.filter(isWholeNumber).map(Number)) + 1;
  const mine: string[] = [];
  const roles: Record<string, PinRole> = {};
  // Typed over in a cell, a name in the place of one that isn't written any more is that terminal's new one (E719): it keeps
  // its number and its wires.
  const still = new Set(p.pins.filter((k) => terms.some((t) => t.id === idOf(k))));
  for (const [i, t] of terms.entries()) {
    let key = p.pins.find((k) => !mine.includes(k) && idOf(k) === t.id) ?? terminals.find((k) => !mine.includes(k) && !others.has(k) && !p.pins.includes(k) && idOf(k) === t.id);
    const was = p.pins[i];
    if (typedOver && !key && was && terms.length === p.pins.length && !still.has(was) && !others.has(was) && !mine.includes(was) && !was.startsWith("~")) {
      key = was;
      pins[key] = { ...(pins[key] ?? {}), id: t.id };
    }
    // One another of its points has as its common is that one, shared (30 Dec 2026, 12:18).
    const share = !key && typedOver ? commonNamed(project, it, p, t.id, t.role) : undefined;
    if (share && !mine.includes(share)) key = share;
    if (!key) {
      key = String(next++);
      terminals.splice(mine.length && !others.has(mine[mine.length - 1]!) ? terminals.indexOf(mine[mine.length - 1]!) + 1 : placeInList(it, point, terminals), 0, key);
      pins[key] = { id: t.id };
    }
    mine.push(key);
    const role = t.role ?? (key === share ? commonRole(p.form, it.points?.find((x) => x !== p && x.pins.includes(share))?.roles?.[share]) : undefined);
    if (role) roles[key] = role;
  }
  // Its terminals not written go, where no other point has them.
  const gone = new Set(p.pins.filter((k) => !mine.includes(k) && !others.has(k)));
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
