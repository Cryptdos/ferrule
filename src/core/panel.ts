/**
 * A panel's surfaces apart from its sheets (v0.9 E1). A surface is a page with a layout (`ga`) marked `surface`: a
 * backplate, a door or a door's inside. Surfaces are kept after every sheet in `project.pages`, so a sheet's number
 * is still its place + 1, and code that walks the pages for layouts still finds them. These name the two groups.
 */
import type { Page, Project } from "./model";

/** A panel's surface (v0.9 E1), not a sheet. */
export const isSurface = (page: Pick<Page, "surface">): boolean => page.surface === true;

/** The drawing set's sheets, in order: what's numbered, counted and printed. */
export const sheetsOf = (project: Pick<Project, "pages">): Page[] => project.pages.filter((p) => !p.surface);

/** The panel's surfaces, in order, under *Panel*. */
export const surfacesOf = (project: Pick<Project, "pages">): Page[] => project.pages.filter((p) => p.surface);

/** How many sheets the set has (*Sheet 3 of 15*); surfaces aren't counted. */
export const sheetCount = (project: Pick<Project, "pages">): number => project.pages.reduce((n, p) => n + (p.surface ? 0 : 1), 0);

/** What a page is called in a message (v0.9 E1): *Sheet 3*, or a surface by its name (*Backplate*). */
export const sheetName = (page: Pick<Page, "number" | "title" | "surface">): string => (page.surface ? page.title.trim() || "Surface" : `Sheet ${page.number}`);

/** A surface's name as it's made from its view, where it isn't given one (v0.9 E1). */
export const SURFACE_TITLES = { backplate: "Backplate", "door-front": "Door", "door-back": "Door: inside", "side-left": "Left side", "side-right": "Right side", top: "Top", bottom: "Bottom", wall: "Internal wall" } as const;

/** The panel's surfaces in their order (v0.9 E85): the door, its inside, the left side, the backplates, the right side, the top, the bottom, then the internal walls. */
export const SURFACE_ORDER = ["door-front", "door-back", "side-left", "backplate", "side-right", "top", "bottom", "wall"] as const;
/** The order they're made in: the build pack's pieces and the cut list's numbers. */
export const BUILD_ORDER = ["backplate", "door-front", "door-back", "side-left", "side-right", "top", "bottom", "wall"] as const;
