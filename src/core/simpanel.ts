/**
 * Simulate's panel (v0.8 E113, docs/design-simulate-panel.md): what each tab lists, and where each row is.
 *
 * - **Operate**: what's clicked: switches, buttons, selectors, breakers, fuses and terminals to open, plant
 *   outputs, and coils and timers to flag.
 * - **Watch**: what responds: coils, timers, lamps, plant inputs, and points not set up (E98).
 * - **Power**: each supply with what it feeds under it (`supplyLoads`'s tree), worked out off the drawing's thread.
 * - **Expectations**: as they are.
 *
 * Every row knows its sheet, for *This sheet / All sheets*, and its place on it, for *As drawn*. Plant and
 * modules are read by one piece of code: a point lives on its device's first view that shows one of its pins.
 */
import type { Circuit } from "./sim";
import type { Element, Project } from "./model";
import { TURNS, plantLabel } from "./model";
import { displayTag } from "./tags";
import { resolveFields } from "./fields";
import { masterOf, isMaster } from "./xref";
import { deadPins, describeExpectation, formLabel, isInputForm, parsePointRef, pointRef, things } from "./points";
import type { FeedNode } from "./supplyload";

export type PanelTab = "pinned" | "operate" | "watch" | "power" | "expect";

/** One row of a tab: what it is, where it's drawn, and the part a click goes to. */
export interface PanelRow {
  /** Unique across the panel: the tab and its ref, so a coil is a row in Operate (to flag) and in Watch. */
  key: string;
  tab: Exclude<PanelTab, "pinned">;
  /** What it is in the simulator: an element's id, a point's ref (`plant:<id>:<point>`), an expectation's id. */
  ref: string;
  /** What a click shows on the drawing: an element's id (a point's view). */
  at?: string;
  /** Its sheet's number; undefined where it isn't drawn. */
  sheet?: number;
  /** Its place for *As drawn*: sheet, then left to right, then down. */
  order: number;
  tag: string;
  label: string;
  /** What kind of row: how its control or its state reads. */
  kind: "toggle" | "press" | "select" | "flag" | "coil" | "timer" | "lamp" | "input" | "backup" | "unset" | "expect";
  /** A motor's, fan's or pump's power input (v0.9 E216): it reads *Running* or *Off*, not *Sees on*. */
  runs?: true;
  /** A line under it: *Coil: click to flag*, *Plant output*, what a point not set up is missing. */
  sub?: string;
}

const placeOf = (pageIndex: number, el: Element) => pageIndex * 1e6 + Math.round(el.pos[0]) * 1e3 + Math.round(el.pos[1]);

/** A part's tag and its label (its master's where it has none), apart. */
export function tagAndLabel(project: Project, el: Element): { tag: string; label: string } {
  const raw = el.label || masterOf(project, el)?.el.label || "";
  return { tag: displayTag(el, project) || el.symbol, label: raw ? resolveFields(raw, project).replace(/\s+/g, " ").trim() : "" };
}

/** The element a point is shown by: its device's first view that shows one of its pins. */
export function pointView(project: Project, ref: string): { el: Element; page: number; index: number } | undefined {
  const m = parsePointRef(ref);
  if (!m) return undefined;
  const item = project.plant.find((p) => p.id === m.plant);
  const pins = item?.points?.find((p) => p.name === m.point)?.pins ?? [];
  let first: { el: Element; page: number; index: number } | undefined;
  for (const [index, pg] of project.pages.entries()) {
    for (const el of pg.elements) {
      if (el.symbol !== "plant-view" || el.params.plant !== m.plant) continue;
      const at = { el, page: pg.number, index };
      if (String(el.params.show ?? "").split(",").some((t) => pins.includes(t))) return at;
      first ??= at;
    }
  }
  return first;
}

/** Every row of Operate, Watch and Expectations, as drawn (Power is the feed tree's, `powerRows`). */
export function panelRows(project: Project, c: Circuit): PanelRow[] {
  const els = new Map<string, { el: Element; page: number; index: number }>();
  for (const [index, pg] of project.pages.entries()) for (const el of pg.elements) els.set(el.id, { el, page: pg.number, index });
  const out: PanelRow[] = [];
  const pointRow = (ref: string) => {
    const m = parsePointRef(ref);
    const item = m ? project.plant.find((p) => p.id === m.plant) : undefined;
    const v = pointView(project, ref);
    const who = item ? (item.description.trim() || plantLabel(item)) : "";
    return { tag: item ? plantLabel(item) : ref, label: `${who} · ${m?.point ?? ""}`, sheet: v?.page, at: v?.el.id, order: v ? placeOf(v.index, v.el) : 9e9 };
  };
  // Operate: what the circuit lets you click.
  for (const i of c.inputs) {
    const e = els.get(i.el);
    if (e) {
      const { tag, label: own } = tagAndLabel(project, e.el);
      // A terminal opened in Simulate (E80) says what it is where it has no label.
      const fn = e.el.symbol === "terminal" ? String(e.el.params.function ?? "") : "";
      const label = own || (fn === "fuse" ? "Fused terminal" : fn === "disconnect" ? "Knife terminal" : "");
      const sub = i.kind === "select" ? i.positions?.join(" · ") : undefined;
      out.push({ key: `operate:${i.el}`, tab: "operate", ref: i.el, at: i.el, sheet: e.page, order: placeOf(e.index, e.el), tag, label, kind: i.kind, ...(sub ? { sub } : {}) });
    } else if (parsePointRef(i.el)) {
      out.push({ key: `operate:${i.el}`, tab: "operate", ref: i.el, ...pointRow(i.el), kind: i.kind, sub: "Plant output" });
    }
  }
  for (const id of c.flaggable) {
    const e = els.get(id);
    if (!e) continue;
    const { tag, label } = tagAndLabel(project, e.el);
    out.push({ key: `operate:flag:${id}`, tab: "operate", ref: id, at: id, sheet: e.page, order: placeOf(e.index, e.el), tag, label, kind: "flag", sub: `${c.timers.has(id) ? "Timer" : "Coil"}: click to flag` });
  }
  // Watch: what responds.
  const kinds = new Map(c.loads.map((l) => [l.el, l.kind] as const));
  for (const [id, e] of els) {
    const k = kinds.get(id);
    const timer = c.timers.has(id);
    const kind = e.el.symbol === "lamp" ? "lamp" : isMaster(e.el) && (k === "coil" || k === "timer" || timer) ? (timer ? "timer" : "coil") : undefined;
    if (!kind) continue;
    const { tag, label } = tagAndLabel(project, e.el);
    out.push({ key: `watch:${id}`, tab: "watch", ref: id, at: id, sheet: e.page, order: placeOf(e.index, e.el), tag, label, kind });
  }
  for (const item of project.plant) {
    const dead = deadPins(item);
    for (const pt of item.points ?? []) {
      const ref = pointRef(item.id, pt.name);
      const missing = pt.pins.map((t) => dead.get(t)).find((x) => x);
      if (missing) {
        out.push({ key: `watch:${ref}`, tab: "watch", ref, ...pointRow(ref), kind: "unset", sub: missing });
        continue;
      }
      // A power in/out (v0.8 E174): *Taking*, *Giving* or *Off*, as it changes over by itself.
      if (pt.form === "supply-io" && c.points.has(ref)) out.push({ key: `watch:${ref}`, tab: "watch", ref, ...pointRow(ref), kind: "backup", sub: formLabel(pt.form) });
      if (!isInputForm(pt.form) || !c.points.has(ref)) continue;
      out.push({ key: `watch:${ref}`, tab: "watch", ref, ...pointRow(ref), kind: "input", ...(pt.form === "supply-in" && item.mark && TURNS.includes(item.mark) ? { runs: true as const } : {}), sub: formLabel(pt.form) });
    }
  }
  // Expectations, each where its point (or its first condition) is.
  const list = things(project);
  for (const x of project.expectations) {
    const ref = x.point ?? x.when[0]?.ref ?? "";
    const e = els.get(ref);
    const where = e ? { at: ref, sheet: e.page, order: placeOf(e.index, e.el) } : parsePointRef(ref) ? (({ at, sheet, order }) => ({ at, sheet, order }))(pointRow(ref)) : { order: 9e9 };
    const tag = e ? tagAndLabel(project, e.el).tag : parsePointRef(ref) ? pointRow(ref).tag : "";
    out.push({ key: `expect:${x.id}`, tab: "expect", ref: x.id, ...where, tag, label: describeExpectation(project, x, list), kind: "expect" });
  }
  return out;
}

/** A row of the Power tab: a node of the feed tree, with its depth and where it's drawn. */
export interface PowerRow {
  key: string;
  ref: string;
  kind: FeedNode["kind"];
  parent?: string;
  depth: number;
  at?: string;
  sheet?: number;
  tag: string;
  label: string;
  /** How many rows are under it, all the way down. */
  under: number;
}

/**
 * The feed tree as rows (v0.8 E113): each supply, and under it what it feeds, in the order it's drawn (sheet,
 * then left to right, then down). A supply nothing in the panel feeds is a root.
 */
export function powerRows(project: Project, c: Circuit, tree: FeedNode[]): PowerRow[] {
  const els = new Map<string, { el: Element; page: number; index: number }>();
  for (const [index, pg] of project.pages.entries()) for (const el of pg.elements) els.set(el.id, { el, page: pg.number, index });
  const where = (id: string) => {
    const e = els.get(id);
    if (e) {
      const t = tagAndLabel(project, e.el);
      // A supply with no tag of its own reads its name (*230V 1PH 50Hz*).
      const tag = t.tag === e.el.symbol ? (c.names.get(id) ?? t.tag) : t.tag;
      return { at: id, sheet: e.page, order: placeOf(e.index, e.el), tag, label: t.label === tag ? "" : t.label };
    }
    const v = pointView(project, id);
    const m = parsePointRef(id);
    const item = m ? project.plant.find((p) => p.id === m.plant) : undefined;
    return { ...(v ? { at: v.el.id, sheet: v.page } : {}), order: v ? placeOf(v.index, v.el) : 9e9, tag: item ? plantLabel(item) : (c.names.get(id) ?? id), label: item ? `${item.description.trim() || plantLabel(item)} · ${m!.point}` : "" };
  };
  const known = new Set(tree.map((n) => n.id));
  const kids = new Map<string, FeedNode[]>();
  for (const n of tree) {
    const p = n.parent && known.has(n.parent) ? n.parent : "";
    kids.set(p, [...(kids.get(p) ?? []), n]);
  }
  const info = new Map(tree.map((n) => [n.id, where(n.id)] as const));
  // What current reaches first: devices and supplies before the loads under the same one, each as drawn.
  const rank = (n: FeedNode) => (n.kind === "load" ? 1 : 0);
  for (const list of kids.values()) list.sort((a, b) => rank(a) - rank(b) || info.get(a.id)!.order - info.get(b.id)!.order);
  const out: PowerRow[] = [];
  const seen = new Set<string>();
  const walk = (n: FeedNode, depth: number): number => {
    if (seen.has(n.id)) return 0;
    seen.add(n.id);
    const i = info.get(n.id)!;
    const row: PowerRow = { key: `power:${n.id}`, ref: n.id, kind: n.kind, ...(n.parent ? { parent: n.parent } : {}), depth, ...(i.at ? { at: i.at } : {}), ...(i.sheet !== undefined ? { sheet: i.sheet } : {}), tag: i.tag, label: i.label, under: 0 };
    out.push(row);
    for (const k of kids.get(n.id) ?? []) row.under += 1 + walk(k, depth + 1);
    return row.under;
  };
  for (const r of kids.get("") ?? []) walk(r, 0);
  return out;
}
