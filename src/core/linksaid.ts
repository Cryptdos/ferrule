/**
 * What a link arrow says when nothing's typed for it (v0.9 E860, ruled 31 Dec 2026, 17:04 to 17:19): what its wire lands
 * on at its other end, in the words it's printed with there. The place in brackets after it says where.
 *
 * - a module by its number and the channel, `Module 9 DO2`; with more than one controller, the controller's name first;
 * - plant by its tag and its point, `PEF-01 FAN FAIL`, read through a boundary terminal to the plant it serves; a bus's
 *   point, a supply's, or one of more than two cores, by its core too, `AHU-01-SF MODBUS D+`, `PSU-01 24V OUT -`;
 * - a part by its tag and terminal, `R8-16 A1`; a terminal by its strip and number, `X2 16-29`;
 * - a rail by its supply, an earth as *Earth*.
 */
import { projectMemo } from "./elementindex";
import { resolveFields } from "./fields";
import { VOLTAGE_FORMS, type Element, type Page, type PlantItem, type Project } from "./model";
import { controllerName, controllerOfModule, moduleOnRail } from "./modules";
import { endName } from "./schedules";
import { terminalLabel } from "./terminals";
import { partnerOf } from "./xref";

type End = { el: Element; term: string };

const next = (page: Page, id: string): [string, string][] => page.segments.flatMap((s) => (s.from[0] === id ? [s.to as [string, string]] : s.to[0] === id ? [s.from as [string, string]] : []));
const plantOf = (project: Project, el: Element): PlantItem | undefined => (el.symbol === "plant-view" ? project.plant.find((p) => p.id === el.params.plant) : undefined);

/** The field plant past a boundary terminal, where there's the one: the wire's the same wire through it. */
function servedBy(project: Project, page: Page, terminal: Element, cameFrom: string): End | undefined {
  const by = new Map(page.elements.map((e) => [e.id, e]));
  const seen = new Set([cameFrom]);
  const found: End[] = [];
  const todo = [terminal.id];
  while (todo.length) {
    const id = todo.shift()!;
    if (seen.has(id)) continue;
    seen.add(id);
    for (const [to, term] of next(page, id)) {
      const el = by.get(to);
      if (!el || seen.has(to)) continue;
      if (el.symbol === "junction" || el.symbol === "terminal") todo.push(to);
      else if (plantOf(project, el) && !plantOf(project, el)!.module) found.push({ el, term });
    }
  }
  return found.length === 1 ? found[0] : undefined;
}

/** Every end an arrow's wire has on its own side, the nearest first: through tees, and on through another pair of arrows. */
function endsOf(project: Project, page: Page, arrow: Element): End[] {
  const ends: End[] = [];
  const seen = new Set(arrow.links);
  const todo: [Page, string][] = [[page, arrow.id]];
  while (todo.length) {
    const [on, id] = todo.shift()!;
    if (seen.has(id)) continue;
    seen.add(id);
    for (const [to, term] of next(on, id)) {
      const at = on.elements.find((e) => e.id === to);
      if (!at || seen.has(to)) continue;
      if (at.symbol === "junction") todo.push([on, to]);
      else if (at.symbol === "link") {
        const far = partnerOf(project, at);
        if (far) (seen.add(to), todo.push([far.page, far.el.id]));
      } else ends.push((at.symbol === "terminal" && servedBy(project, on, at, id)) || { el: at, term });
    }
  }
  return ends;
}

/** An end as it's printed there: a module as its heading says it, a plant's point in capitals. */
function said(project: Project, { el, term }: End): string {
  const it = plantOf(project, el);
  if (!it) return endName(project, el, term).replace(":", " ");
  const on = (it.points ?? []).filter((q) => q.pins.includes(term));
  const pin = terminalLabel(it, term).replace(/ \(\d+\)$/, "");
  const q = on.length === 1 ? on[0]! : undefined;
  // Plant's point; a bus's, a supply's, or one of more than two cores, says which of them it is, as each has an arrow of its own.
  if (!it.module) return [it.tag, q?.name, !q || q.form === "comms" || VOLTAGE_FORMS.has(q.form) || q.pins.length > 2 ? pin : ""].filter(Boolean).join(" ").toUpperCase();
  // A common several channels share is its own name.
  const what = q?.name ?? pin;
  const ctrl = controllerOfModule(project, it);
  return [ctrl && (project.controllers?.length ?? 0) > 1 ? controllerName(project, ctrl) : "", moduleOnRail(project, it) || it.tag, what].filter(Boolean).join(" ");
}

/** What an arrow's own wire comes to on its own side: more than one, the nearest, and how many more. */
export function wiredTo(project: Project, arrow: { page: Page; el: Element }): string {
  const names = [...new Set(endsOf(project, arrow.page, arrow.el).map((e) => said(project, e)))];
  return names.length > 1 ? `${names[0]} +${names.length - 1}` : (names[0] ?? "");
}

/** What an arrow's wire lands on at its other end, or "" while it's linked to none, or its partner has no wire. */
const landsOn = (project: Project, el: Element): string =>
  projectMemo(project, el.id, "landsOn", () => {
    const partner = partnerOf(project, el);
    return partner ? wiredTo(project, partner) : "";
  });

/**
 * What an arrow says that isn't typed on it: its source's label, as a linked destination has it unless told not to (70);
 * with nothing typed, what its wire lands on. Null where it says its own, or has nothing to say.
 */
export function arrowSaid(project: Project, el: Element): { text: string; from: "source" | "wire" } | null {
  if (el.symbol !== "link") return null;
  if (el.params.source === false && el.params.sameLabel !== false) {
    const src = partnerOf(project, el)?.el.label.trim();
    if (src) return { text: resolveFields(src, project, { el: el.id }), from: "source" };
  }
  const wire = el.label.trim() ? "" : landsOn(project, el);
  return wire ? { text: wire, from: "wire" } : null;
}
