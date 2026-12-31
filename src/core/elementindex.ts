/**
 * An index of a project's parts by id (v0.8 E84), while one is in force:
 * `withElementIndex` builds it for a piece of work that doesn't change the
 * project (Check, a sheet's texts), so lookups don't search every sheet for
 * each part. It's never kept on the project: outside that work, parts are
 * searched for as before, so an edit can't leave it stale.
 *
 * Work done from a project (a sheet's labels, the project's earth wires) is
 * kept beside it (v0.8 E234): while an index is in force, or for a project the
 * editor has settled. The editor holds its project plain and replaces it whole
 * with every change, so a settled project is never changed in place and what
 * was worked out from it stays true; an operation runs on a copy, never settled.
 */
import type { Element, Page, PlantItem, Project } from "./model";

type Memo = Map<unknown, Map<string, unknown>>;
let indexed: { project: Project; byId: Map<string, { el: Element; page: Page }>; memo: Memo } | null = null;

/** Projects the editor holds and replaces whole (v0.8 E234), each with what's been worked out from it. */
const settled = new WeakMap<Project, { byId?: Map<string, { el: Element; page: Page }>; memo: Memo }>();

/** The editor's project: never changed in place from here on, so work from it can be kept. */
export function settleProject(project: Project): void {
  if (!settled.has(project)) settled.set(project, { memo: new Map() });
}

/**
 * Work from a project kept while it can't change (v0.8 E234): once a redraw for a settled project, or once while an
 * index is in force; otherwise done each time. Keyed by a thing (the project, a sheet, a part) and a name.
 */
export function projectMemo<T>(project: Project, key: unknown, name: string, fn: () => T): T {
  const memo = settled.get(project)?.memo ?? (indexed?.project === project ? indexed.memo : undefined);
  if (!memo) return fn();
  let m = memo.get(key);
  if (!m) memo.set(key, (m = new Map()));
  if (m.has(name)) return m.get(name) as T;
  const v = fn();
  m.set(name, v);
  return v;
}

/** Whether what's worked out from a project is kept just now: the editor's own, or one an index is in force for. */
export const worksKept = (project: Project): boolean => settled.has(project) || indexed?.project === project;

/**
 * A thing in one of a project's lists by its id: from a map kept while the project can't change, as above; in the middle of
 * an operation, looked for. A grid of some thousands of plant asks for each many times over (v0.9 E705).
 */
export function plantById(project: Project, id: string | undefined): PlantItem | undefined {
  if (!id) return undefined;
  if (!worksKept(project)) return project.plant.find((p) => p.id === id);
  return projectMemo(project, project, "plantById", () => new Map(project.plant.map((p) => [p.id, p]))).get(id);
}

/** Every part and its sheet, by its id; an id on two, the first's, as a search finds it. */
function indexOf(project: Project): Map<string, { el: Element; page: Page }> {
  const byId = new Map<string, { el: Element; page: Page }>();
  for (const page of project.pages) for (const el of page.elements) if (!byId.has(el.id)) byId.set(el.id, { el, page });
  return byId;
}

export function withElementIndex<T>(project: Project, fn: () => T): T {
  if (indexed?.project === project) return fn();
  const was = indexed;
  const kept = settled.get(project);
  const byId = kept?.byId ?? indexOf(project);
  if (kept) kept.byId = byId;
  indexed = { project, byId, memo: kept?.memo ?? new Map() };
  try {
    return fn();
  } finally {
    indexed = was;
  }
}

/** A part and its sheet, by its id: from the index while one is in force or for the editor's own, else by searching the sheets. */
export function locatedById(project: Project, id: string): { el: Element; page: Page } | null {
  if (indexed?.project === project) return indexed.byId.get(id) ?? null;
  const kept = settled.get(project);
  if (kept) return (kept.byId ??= indexOf(project)).get(id) ?? null;
  for (const page of project.pages) {
    const el = page.elements.find((e) => e.id === id);
    if (el) return { el, page };
  }
  return null;
}

/** A part by its id. */
export function elementById(project: Project, id: string): Element | undefined {
  return locatedById(project, id)?.el;
}
