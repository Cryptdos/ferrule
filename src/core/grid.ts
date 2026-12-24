/**
 * The property grid's rows (v0.9 E404, ruled 23 Dec 2026: built once, as a general component, here first): what a page
 * of settings is, as data. The grid knows nothing of what it's of: it takes rows, each a category, a label, a value, an
 * editor and a mark, and gives back what's changed. Its look is WPF's (18:17): values only, each in its own editor;
 * the why in a pane at its foot; one row height; bold categories that fold; *A↓* and a search at its head; ■ set here
 * and □ from elsewhere, small and faint at the right; several picked, *(mixed)* where they differ.
 */

/** One choice of a drop-down, a few buttons, a bar's steps or a swatch list. */
export interface GridOption {
  value: string;
  label: string;
  /** A swatch's colour, for a colour editor (any CSS colour). */
  swatch?: string;
  /** Why it can't be picked, where it can't: shown greyed, with this on hover. */
  off?: string;
}

/** What edits a value (18:17's set, built at once so N11 adds rows, not code). */
export type GridEditor =
  | { kind: "text"; placeholder?: string }
  | { kind: "select"; options: GridOption[] }
  | { kind: "number"; unit?: string; min?: number; max?: number; step?: number }
  | { kind: "tick" }
  /** A few choices as buttons (*Levels* 1 · 2 · 3). */
  | { kind: "choices"; options: GridOption[] }
  /** Steps along a bar (*Size*, 2.5 to 35 mm²). */
  | { kind: "steps"; options: GridOption[]; unit?: string }
  | { kind: "colour"; options: GridOption[] }
  | { kind: "read" }
  /** A link that goes to something (↗): `to` is the caller's to act on. */
  | { kind: "link"; to: string }
  /** A collection, opening in place, its rows indented under it. */
  | { kind: "collection"; rows: GridRow[] };

/** A mark beside a value or at a page's head: *suggested*, *exotic* (*usually to order*) or *discouraged*. */
export interface GridMark {
  /** *speculative*: no catalogued body makes it, so it's unlikely, though allowed (ruled 24 Dec 2026, 09:19, 09:25). */
  mark: "suggested" | "speculative" | "exotic" | "discouraged" | "impossible";
  why: string;
}

export interface GridRow {
  /** What a change to it is keyed by. */
  id: string;
  /** Its category, a bold heading that folds. */
  category: string;
  label: string;
  /** Its value as the editor holds it: a choice's value, a number's figure, *1* or *0* for a tick. */
  value: string;
  /** What a read-only or link row shows, where it isn't its value. */
  shown?: string;
  editor: GridEditor;
  /**
   * Where it's set: *here* (■, the thing's own), or where it comes from (□: *the strip's*, *a rule's*, *its device's*),
   * said on hover. Unset: neither mark.
   */
  from?: string;
  /** Several picked, and they differ on it. */
  mixed?: boolean;
  /** The why, in the pane at the grid's foot when it's picked. */
  why?: string;
  /** A hint where wanted (ⓘ), on hover. */
  hint?: string;
  /** A suggestion (V3: never applied, never checked): drawn dashed beside it, and picked only by hand. */
  suggested?: { value: string; why: string };
  marks?: GridMark[];
  /** Indented under the row before (a collection's rows, a stacked level's). */
  indent?: boolean;
  /** A value that's a fault (*over Q1-5 by 10.3 mm*, v0.9 E410): shown in the error colour. */
  alert?: boolean;
}

/** A category's heading: its name, and a note at its right (*the strip's*, *0V 4*). */
export interface GridCategory {
  name: string;
  note?: string;
}

/** The rows a search leaves: a label or a value with the words in it, any case. A category keeps only its matches. */
export function gridSearch(rows: GridRow[], words: string): GridRow[] {
  const w = words.trim().toLowerCase();
  if (!w) return rows;
  return rows.filter((r) => [r.label, r.shown ?? "", optionLabel(r)].some((t) => t.toLowerCase().includes(w)));
}

/** What a row's value reads as: its option's label, or the value. */
export function optionLabel(r: GridRow): string {
  if (r.mixed) return "(mixed)";
  const e = r.editor;
  if (e.kind === "select" || e.kind === "choices" || e.kind === "steps" || e.kind === "colour") return e.options.find((o) => o.value === r.value)?.label ?? r.value;
  if (e.kind === "tick") return r.value === "1" ? "Yes" : "No";
  if (e.kind === "number" && r.value && e.unit) return `${r.value} ${e.unit}`;
  return r.shown ?? r.value;
}

/** *A↓*: every row by its label, categories set aside (18:17). */
export function gridSorted(rows: GridRow[]): GridRow[] {
  return [...rows].filter((r) => !r.indent).sort((a, b) => a.label.localeCompare(b.label, undefined, { numeric: true }));
}

/** The categories in the order their rows come, each once. */
export function gridCategories(rows: GridRow[]): string[] {
  return [...new Set(rows.map((r) => r.category))];
}

/**
 * Several picked (18:17): one page of the rows they all have, *(mixed)* where they differ. A row one hasn't, or whose
 * editor differs, is left out; a change to it sets it on them all, as one undo (the caller's).
 */
export function gridMerged(pages: GridRow[][]): GridRow[] {
  if (pages.length <= 1) return pages[0] ?? [];
  const [first, ...rest] = pages;
  const byId = rest.map((pg) => new Map(pg.map((r) => [r.id, r])));
  const out: GridRow[] = [];
  for (const r of first!) {
    const others = byId.map((m) => m.get(r.id));
    if (others.some((o) => !o || o.editor.kind !== r.editor.kind || o.label !== r.label)) continue;
    // A collection, a link and a read-only row are one thing's: not shared.
    if (r.editor.kind === "collection" || r.editor.kind === "link") continue;
    const differs = others.some((o) => o!.value !== r.value || (o!.shown ?? "") !== (r.shown ?? ""));
    const from = others.every((o) => o!.from === r.from) ? r.from : others.some((o) => o!.from === "here") || r.from === "here" ? "here" : r.from;
    out.push({ ...r, ...(differs ? { mixed: true, value: "", shown: "" } : {}), ...(from ? { from } : {}), suggested: undefined, marks: undefined });
  }
  return out;
}
