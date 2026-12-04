/**
 * An index of a project's parts by id (v0.8 E84), while one is in force:
 * `withElementIndex` builds it for a piece of work that doesn't change the
 * project (Check, a sheet's texts), so lookups don't search every sheet for
 * each part. It's never kept on the project: outside that work, parts are
 * searched for as before, so an edit can't leave it stale.
 */
import type { Element, Page, Project } from "./model";

let indexed: { project: Project; byId: Map<string, { el: Element; page: Page }> } | null = null;

export function withElementIndex<T>(project: Project, fn: () => T): T {
  if (indexed?.project === project) return fn();
  const was = indexed;
  const byId = new Map<string, { el: Element; page: Page }>();
  for (const page of project.pages) for (const el of page.elements) byId.set(el.id, { el, page });
  indexed = { project, byId };
  try {
    return fn();
  } finally {
    indexed = was;
  }
}

/** A part and its sheet, by its id: from the index while one is in force, else by searching the sheets. */
export function locatedById(project: Project, id: string): { el: Element; page: Page } | null {
  if (indexed?.project === project) return indexed.byId.get(id) ?? null;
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
