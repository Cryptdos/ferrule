/**
 * Renumbering (DESIGN.md §8). Run on demand, never on every move, so a
 * drawing doesn't change under you while you work. Locked tags and wire
 * numbers are kept.
 *
 * Position numbering:
 *  - component tags: letters + sheet-column of the component (v0.9 E288: Ferrule's own), e.g. R10-16;
 *  - terminals: sheet-column, e.g. 10-12 (the strip groups them);
 *  - wire numbers: a wire on a terminal takes the terminal's number (the
 *    first along the strip, by sheet then left to right, if it reaches
 *    more than one); any other, the sheet-column of the terminal it's fed
 *    from (v0.8 E34, `feed.ts`), else of the conductor's start (its
 *    highest point), e.g. 11-22 (v0.3 §2);
 *  - in each case the highest item in a column keeps the plain address and
 *    the rest, working down, get A, B, C…
 * Position numbering is the only scheme (v0.5 A50): it's part of the
 * design, and where it falls short it's fixed.
 *
 * A wire on a supply (a block or rail assigned one with a tag) carries the
 * supply's number, ahead of every other rule (v0.5 A23); the terminals it
 * passes through are numbered by where they are (E804). Contacts linked to a coil take its tag and get pole numbers 1, 2, 3… (13/14,
 * 21/22, 33/34…).
 */
import { fitBlock } from "./blocks";
import { feeds } from "./feed";
import { refreshConductors, markingSupply, numberingTerminal } from "./conductors";
import { keepsNumber, keepsPlantTag, keepsTag, numberingLocked } from "./locks";
import { columnOf, type Vec } from "./geometry";
import { supplyMark, type Element, type Page, type Project } from "./model";
import { assignAddresses, collisionSuffix, type Placed } from "./numbering";
import { requireSymbol, terminalPoint } from "./symbols";
import { tagPrefix } from "./tags";
import { lettered } from "./designations";
import { OpError, plantTag, syncPlantViews } from "./ops";
import { mapEntriesOf } from "./ctrlmap";
import { viewsOf } from "./modules";
import { controllerMapSlots } from "./symbols";
import { isMaster, masterOf, slavesOf, switchPoles } from "./xref";

interface RenumberResult {
  tags: number;
  terminals: number;
  wires: number;
  plant: number;
}


interface Item {
  id: string;
  page: number;
  column: number;
  y: number;
  x: number;
  group: string;
}

function order(a: Item, b: Item) {
  return a.page - b.page || a.column - b.column || a.y - b.y || a.x - b.x || a.id.localeCompare(b.id);
}

/** Addresses for items grouped by prefix/strip, avoiding `taken` values. */
function assign(
  items: Item[],
  taken: Set<string>,
  label: (it: Item, n: string) => string,
): Map<string, string> {
  const out = new Map<string, string>();
  const groups = new Map<string, Item[]>();
  for (const it of items) groups.set(it.group, [...(groups.get(it.group) ?? []), it]);
  for (const group of groups.values()) {
    const addr = assignAddresses(group.map((it): Placed => ({ id: it.id, page: it.page, column: it.column, y: it.y })));
    for (const it of group.sort(order)) {
      let v = label(it, addr.get(it.id)!);
      // Skip past anything locked (or already given out) that holds this address.
      for (let k = 1; taken.has(v); k++) v = label(it, `${it.page}-${it.column}${collisionSuffix(k)}`);
      taken.add(v);
      out.set(it.id, v);
    }
  }
  return out;
}

/**
 * Terminal strips follow on (v0.5 A51). A terminal is on the same strip as
 * the terminal before it, by sheet then left to right (then top down), until
 * a strip is typed on one; every terminal after that follows the new strip,
 * until the next one typed. With nothing typed, everything is X1.
 * A terminal Renumber gives its strip carries `stripAuto`; one typed (in
 * Properties, or by a strip line) doesn't, and starts a run. A locked
 * terminal keeps its strip.
 */
export function stripsFollowOn(project: Project): void {
  let strip = "X1";
  for (const el of terminalsInOrder(project)) {
    const typed = el.params.stripAuto !== true;
    if (typed) {
      strip = String(el.params.strip ?? "X1").trim() || "X1";
      continue;
    }
    if (keepsTag(project, el)) continue;
    el.params.strip = strip;
  }
}

/** Every terminal in the order strips follow on: by sheet, then left to right, then top down. */
function terminalsInOrder(project: Project): Element[] {
  const terms: { el: Element; page: number }[] = [];
  for (const page of project.pages) {
    if (page.ga) continue;
    for (const el of page.elements) if (el.symbol === "terminal") terms.push({ el, page: page.number });
  }
  return terms.sort((a, b) => a.page - b.page || a.el.pos[0] - b.el.pos[0] || a.el.pos[1] - b.el.pos[1]).map((x) => x.el);
}
const typedStrip = (el: Element) => el.params.stripAuto !== true;
const stripName = (el: Element) => String(el.params.strip ?? "X1").trim() || "X1";

/**
 * Terminals put on strips, those and no others (E806, ruled 30 Dec 2026, 21:07): from the Terminals schedule, or several
 * picked at once. One after them that would have followed them at the next Renumber (NU-12) is kept on the strip it's
 * shown on, so what's shown is what stays; one placed since, on none yet, goes on following the one it would have.
 */
export function putOnStrips(project: Project, sets: { id: string; strip: string }[]): void {
  const to = new Map(sets.map((s) => [s.id, s.strip.trim()]));
  if ([...to.values()].some((v) => !v)) throw new OpError("A terminal is always on a strip: type its name, X2");
  let was = "X1";
  let now = "X1";
  for (const el of terminalsInOrder(project)) {
    const typed = typedStrip(el);
    if (typed) was = stripName(el);
    const strip = to.get(el.id);
    if (strip !== undefined) {
      el.params.strip = strip;
      delete el.params.stripAuto;
      now = strip;
    } else if (typed) now = stripName(el);
    else if (!keepsTag(project, el)) {
      const its = el.tag ? stripName(el) : was;
      if (its === now) continue;
      el.params.strip = its;
      delete el.params.stripAuto;
      now = its;
    }
  }
}
/**
 * A strip typed on one terminal in Draft carries the ones after it at once (NU-12, E806: at the next Renumber before): up
 * to the next one given a strip of its own. Those it moved, by id.
 */
export function carryStrip(project: Project, id: string): string[] {
  const all = terminalsInOrder(project);
  const from = all.findIndex((el) => el.id === id);
  const moved: string[] = [];
  if (from < 0) return moved;
  for (const el of all.slice(from + 1)) {
    if (typedStrip(el)) break;
    if (keepsTag(project, el) || stripName(el) === stripName(all[from]!)) continue;
    el.params.strip = stripName(all[from]!);
    moved.push(el.id);
  }
  return moved;
}

export function renumber(project: Project): RenumberResult {
  const result: RenumberResult = { tags: 0, terminals: 0, wires: 0, plant: 0 };
  stripsFollowOn(project);

  // --- Component tags and terminals --------------------------------------
  // Every terminal by where it is, whatever supply it's on (E804, ruled 30 Dec 2026, 20:51: "it still needs a physical
  // location and mapping to a schematic location, so it should still keep its own tag", v0.9 E483 withdrawn).
  refreshConductors(project);
  const tagItems: Item[] = [];
  const termItems: Item[] = [];
  const takenTags = new Set<string>();
  const takenTerms = new Set<string>();
  const byId = new Map<string, Element>();
  for (const page of project.pages) {
    for (const el of page.elements) {
      byId.set(el.id, el);
      const def = requireSymbol(el.symbol);
      if (!def.kind(el) || masterOf(project, el)) continue;
      const it: Item = {
        id: el.id,
        page: page.number,
        column: columnOf(el.pos[0]),
        y: el.pos[1],
        x: el.pos[0],
        group: "",
      };
      if (el.symbol === "terminal") {
        it.group = String(el.params.strip ?? "X1");
        if (keepsTag(project, el)) takenTerms.add(`${it.group}:${el.tag}`);
        else termItems.push(it);
      } else {
        it.group = tagPrefix(el, project);
        if (keepsTag(project, el)) takenTags.add(el.tag);
        else tagItems.push(it);
      }
    }
  }
  // Letters and a sheet-column, a hyphen after more than one letter (v0.9 E288): R1-12, TX-12-2.
  for (const [id, tag] of assign(tagItems, takenTags, (it, n) => lettered(it.group, n))) {
    byId.get(id)!.tag = tag;
    result.tags++;
  }
  for (const [id, tag] of assign(termItems, takenTerms, (it, n) => `${it.group}:${n}`)) {
    byId.get(id)!.tag = tag.slice(tag.indexOf(":") + 1);
    result.terminals++;
  }

  // --- Plant: prefix + where its first view is -------------------------------
  // A controller's modules, when the project has a map of it, take their tags
  // from their place on the map instead (v0.4.x T9).
  const onMap = new Map<string, Item>();
  for (const page of project.pages) {
    for (const el of page.elements) {
      if (el.symbol !== "ctrlmap") continue;
      const ctrl = (project.controllers ?? []).find((c) => c.id === el.params.ctrl) ?? project.controllers?.[0];
      if (!ctrl) continue;
      const entries = mapEntriesOf(project, el);
      const slots = controllerMapSlots(entries, typeof el.params.width === "number" ? el.params.width : 120);
      ctrl.slots.forEach((sl, i) => {
        const item = sl.module ? project.plant.find((p) => p.id === sl.module) : undefined;
        const at = slots[i];
        if (!item || !at || onMap.has(item.id)) return;
        const x = el.pos[0] + at[0];
        const y = el.pos[1] + at[1];
        onMap.set(item.id, { id: item.id, page: page.number, column: columnOf(x), y, x, group: item.prefix || "A" });
      });
    }
  }
  const plantItems: Item[] = [];
  for (const item of project.plant) {
    if (keepsPlantTag(project, item)) {
      takenTags.add(item.tag);
      continue;
    }
    const mapped = onMap.get(item.id);
    // No class and no typed tag (v0.7 E28): nothing to tag it from, so it shows `?` (Check says so).
    if (!mapped && !item.prefix) {
      item.tag = "";
      continue;
    }
    if (mapped) {
      plantItems.push(mapped);
      continue;
    }
    let first: Item | null = null;
    for (const page of project.pages) {
      for (const el of page.elements) {
        if (el.symbol !== "plant-view" || el.params.plant !== item.id) continue;
        const it: Item = { id: item.id, page: page.number, column: columnOf(el.pos[0]), y: el.pos[1], x: el.pos[0], group: item.prefix ?? "" };
        if (!first || order(it, first) < 0) first = it;
      }
    }
    if (first) plantItems.push(first);
  }
  // Addresses are only taken within a prefix: SF-1-23 and A1-23 can share a column.
  for (const [id, keyed] of assign(plantItems, new Set(), (it, n) => `${it.group}:${n}`)) {
    const address = keyed.slice(keyed.indexOf(":") + 1);
    const item = project.plant.find((p) => p.id === id)!;
    let tag = plantTag(item.prefix ?? "", address);
    for (let k = 1; takenTags.has(tag); k++) tag = plantTag(item.prefix ?? "", `${address}${collisionSuffix(k)}`);
    takenTags.add(tag);
    item.tag = tag;
    result.plant++;
  }

  // --- Contact pole numbers ------------------------------------------------
  for (const page of project.pages) {
    for (const el of page.elements) {
      if (!isMaster(el)) continue;
      const slaves = slavesOf(project, el).filter((s) => s.el.symbol !== "isolator");
      // A switch's contacts apart are numbered on from the poles on it (v0.8 E363): S1-61/3 after its two.
      const from = switchPoles(el);
      // Under *Lock numbering* (v0.7 E27) a contact keeps the pole it has, as its terminal
      // numbers print from it; one added since takes the lowest pole free. A pole set by hand in
      // Properties is kept always (v0.8 E151: the panel found wired to another pole is one edit).
      const kept = (x: Element) =>
        typeof x.params.pole === "number" && (x.params.poleByHand === true || (numberingLocked(project) && x.params.released !== true));
      if (!slaves.some((x) => kept(x.el))) {
        slaves.forEach((x, i) => (x.el.params.pole = Math.min(9, from + i + 1)));
        continue;
      }
      const used = new Set(slaves.filter((x) => kept(x.el)).map((x) => x.el.params.pole as number));
      for (const x of slaves) {
        if (kept(x.el)) continue;
        let n = from + 1;
        while (used.has(n) && n < 9) n++;
        used.add(n);
        x.el.params.pole = n;
      }
    }
  }

  // --- Wire numbers ----------------------------------------------------------
  refreshConductors(project);
  const where = new Map<string, { el: Element; page: Page }>();
  for (const page of project.pages) for (const el of page.elements) where.set(el.id, { el, page });

  const condItems: Item[] = [];
  const takenWires = new Set<string>();
  for (const c of project.conductors) if (keepsNumber(project, c) && c.number) takenWires.add(c.number);
  // 1. A wire on a supply carries the supply's number (v0.5 A23), through plain terminals; its name where its conductor
  // is ticked *Mark with name* (v0.8 E232). One ticked *Number by terminal* leaves those on a terminal to rule 2 (v0.9 E162).
  const fromTerminal = new Set<string>();
  for (const c of project.conductors) {
    if (keepsNumber(project, c)) continue;
    const d = markingSupply(project, c);
    if (!d) continue;
    c.number = supplyMark(d);
    fromTerminal.add(c.id);
    result.wires++;
  }
  // 2. A wire on a terminal takes the terminal's number: the two always agree (v0.3 §2).
  for (const c of project.conductors) {
    if (keepsNumber(project, c) || fromTerminal.has(c.id)) continue;
    const t = numberingTerminal(project, c);
    if (!t) continue;
    c.number = t.el.tag;
    takenWires.add(c.number);
    fromTerminal.add(c.id);
    result.wires++;
  }
  // 3. Otherwise from where it's fed (v0.8 E34, E19's feed): the terminal current comes in by, with every
  // part closed; a wire with no feed (a signal, a volt-free loop, a return) by where it starts, as before.
  const fed = feeds(project);
  for (const c of project.conductors) {
    if (keepsNumber(project, c) || fromTerminal.has(c.id)) continue;
    const feed = fed.get(c.id);
    const feedAt = feed ? terminalPoint(feed.el, feed.terminal) : null;
    if (feed && feedAt) {
      condItems.push({ id: c.id, page: feed.page.number, column: columnOf(feedAt[0]), y: feedAt[1], x: feedAt[0], group: "" });
      continue;
    }
    // By where it starts (a wire off a block or rail on no supply, too): its end on the earliest sheet, then the highest.
    let start: { page: number; at: Vec } | null = null;
    for (const [id, term] of c.terminals) {
      const w = where.get(id);
      const at = w ? terminalPoint(w.el, term) : null;
      if (!w || !at) continue;
      const better =
        !start ||
        w.page.number < start.page ||
        (w.page.number === start.page && (at[1] < start.at[1] || (at[1] === start.at[1] && at[0] < start.at[0])));
      if (better) start = { page: w.page.number, at };
    }
    if (!start) continue;
    condItems.push({ id: c.id, page: start.page, column: columnOf(start.at[0]), y: start.at[1], x: start.at[0], group: "" });
  }
  const numbers = assign(condItems, takenWires, (_it, n) => n);
  for (const c of project.conductors) {
    const n = numbers.get(c.id);
    if (n !== undefined) {
      c.number = n;
      result.wires++;
    }
  }
  // Module labels follow the tags of the points on them (design-v0.4 §4).
  syncPlantViews(project);
  // Each sheet's terminal block fits its new numbers now, not at the next route (v0.4.x F8).
  for (const page of project.pages) fitBlock(page);
  return result;
}

export interface RenumberChange {
  /** A controller's module is said apart from the plant it's kept with (v0.9 E846). */
  kind: "Plant" | "Module" | "Tag" | "Pole" | "Terminal" | "Wire";
  /** Sheet-column of the thing, or its sheet for a wire. */
  where: string;
  from: string;
  to: string;
  /** What's gone to for it: the part, a plant's first view, a wire's first end. */
  at?: string;
}

/**
 * What Renumber would change, without changing anything: run it on a copy
 * and compare. Only real changes are listed.
 */
export function renumberPreview(project: Project): { changes: RenumberChange[]; result: Project } {
  const copy: Project = JSON.parse(JSON.stringify(project));
  renumber(copy);
  const changes: RenumberChange[] = [];
  const before = new Map<string, Element>();
  for (const page of project.pages) for (const el of page.elements) before.set(el.id, el);
  for (const page of copy.pages) {
    for (const el of page.elements) {
      const old = before.get(el.id);
      if (!old) continue;
      const where = `${page.number}-${columnOf(el.pos[0])}`;
      if ((old.tag ?? "") !== (el.tag ?? "")) {
        changes.push({ kind: el.symbol === "terminal" ? "Terminal" : "Tag", where, from: old.tag || "–", to: el.tag || "–", at: el.id });
      }
      if (old.params.pole !== el.params.pole && el.params.pole !== undefined) {
        changes.push({ kind: "Pole", where, from: String(old.params.pole ?? "–"), to: String(el.params.pole), at: el.id });
      }
    }
  }
  const oldPlant = new Map(project.plant.map((p) => [p.id, p]));
  for (const item of copy.plant) {
    const old = oldPlant.get(item.id);
    if (old && old.tag !== item.tag) changes.push({ kind: item.module ? "Module" : "Plant", where: item.description || "", from: old.tag || "–", to: item.tag, at: viewsOf(copy, item.id)[0]?.el.id });
  }
  const oldCond = new Map(project.conductors.map((c) => [c.id, c]));
  const sheetOf = new Map<string, number>();
  for (const page of copy.pages) for (const el of page.elements) sheetOf.set(el.id, page.number);
  for (const c of copy.conductors) {
    const old = oldCond.get(c.id);
    if ((old?.number ?? "") === c.number) continue;
    const sheets = [...new Set(c.terminals.map(([id]) => sheetOf.get(id)).filter((n): n is number => n !== undefined))].sort((a, b) => a - b);
    changes.push({ kind: "Wire", where: sheets.length ? `sheet ${sheets.join(", ")}` : "", from: old?.number || "–", to: c.number || "–", at: c.terminals.find(([id]) => sheetOf.has(id))?.[0] });
  }
  const rank = { Plant: 0, Module: 1, Tag: 2, Pole: 3, Terminal: 4, Wire: 5 };
  changes.sort((a, b) => rank[a.kind] - rank[b.kind] || a.where.localeCompare(b.where, undefined, { numeric: true }));
  return { changes, result: copy };
}
/** How many of each, in the list's order: *5 plant*, *3 modules*, *1 tag* (v0.9 E846). */
export function changeCounts(changes: readonly RenumberChange[]): string[] {
  const n = new Map<string, number>();
  for (const c of changes) n.set(c.kind, (n.get(c.kind) ?? 0) + 1);
  return [...n].map(([k, i]) => `${i} ${k.toLowerCase()}${i === 1 || k === "Plant" ? "" : "s"}`);
}
