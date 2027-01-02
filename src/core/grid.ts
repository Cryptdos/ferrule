/**
 * The property grid's rows (v0.9 E404, ruled 23 Dec 2026: built once, as a general component, here first): what a page
 * of settings is, as data. The grid knows nothing of what it's of: it takes rows, each a category, a label, a value, an
 * editor and a mark, and gives back what's changed. Its look is WPF's (18:17): values only, each in its own editor;
 * the why in a pane at its foot; one row height; bold categories that fold; *A↓* and a search at its head; ■ set here
 * and □ from elsewhere, small and faint at the right; several picked, *(mixed)* where they differ.
 */

import type { HeldFields, ValueFields } from "./valuefields";

/** One choice of a drop-down, a few buttons, a bar's steps or a swatch list. */
export interface GridOption {
  value: string;
  label: string;
  /** A swatch's colour, for a colour editor (any CSS background: a colour, or green-yellow's two halves, v0.9 E435). */
  swatch?: string;
  /** Why it can't be picked, where it can't: shown greyed, with this on hover. */
  off?: string;
  /** The heading it's listed under in a drop-down (a plate symbol's *Warning*, *Do this*…, v0.9 E414). */
  group?: string;
  /** What it's for, faint after its words in a colour's list (a lamp's colours, v0.9 E608). */
  says?: string;
  /** An IO type's colour, by its name (*di*, *ao*), as its chip has it (ruled 30 Dec 2026, 12:57). */
  tone?: string;
}

/**
 * A list's choices, the first of any that read alike. What's picked is read by its words, so a second would do no more;
 * and a list is drawn by them, so two the same stopped the grid it was opened in.
 */
export function onceEach<T>(list: readonly T[], words: (x: T) => string): T[] {
  const had = new Set<string>();
  return list.filter((x) => !had.has(words(x)) && !!had.add(words(x)));
}

/** A drop-down's options under their headings, in order: each run of one heading together; those with none, bare. */
export function optionGroups(options: GridOption[]): { name: string; options: GridOption[] }[] {
  const out: { name: string; options: GridOption[] }[] = [];
  for (const o of onceEach(options, (x) => x.value)) {
    const name = o.group ?? "";
    const last = out[out.length - 1];
    if (last && last.name === name) last.options.push(o);
    else out.push({ name, options: [o] });
  }
  return out;
}

/** What edits a value (18:17's set, built at once so N11 adds rows, not code). */
export type GridEditor =
  /**
   * Words; `tag`, a tag's box, its capitals and hyphens shown as it's typed (v0.9 E301), as every tag box does; `codes`, its
   * words take short codes, so a `{` typed in it offers them (v0.9 E954).
   */
  | { kind: "text"; placeholder?: string; tag?: boolean; codes?: true }
  | { kind: "select"; options: GridOption[] }
  /**
   * A free figure; `placeholder`, what stands while it's empty (*the panel's 30*, v0.9 E415); `live`, set as it's typed or
   * scrolled as well as when it's left (a part's figures, v0.9 E223, E414), each step said by the grid's `onlive`.
   */
  | { kind: "number"; unit?: string; min?: number; max?: number; step?: number; placeholder?: string; live?: boolean }
  | { kind: "tick" }
  /** A few choices as buttons (*Levels* 1 · 2 · 3). */
  | { kind: "choices"; options: GridOption[] }
  /** Steps along a bar (*Size*, 2.5 to 35 mm²). */
  | { kind: "steps"; options: GridOption[]; unit?: string }
  /** A colour picked from a list, its swatch at rest and beside each in its list (v0.9 E435, as a supply's), under headings. */
  | { kind: "colour"; options: GridOption[] }
  /**
   * A combo (v0.9 E414, E415, ruled 25 Dec 2026, 06:26): typed as any figure or words, or picked from its list, a list
   * made ready (a standard series: ratings, voltages, cut-outs) or one grown from the project (makers, part numbers),
   * opened by its ▾ under the row; typing narrows it. `unit` after it, as a number's.
   */
  | { kind: "combo"; options: GridOption[]; unit?: string; placeholder?: string }
  | { kind: "read" }
  /**
   * One of many, by name (a channel's point): its words at rest, its ▾ (Enter, or typing) opening a list with a box to find
   * it in. The list's worked out as it's opened, so a page of these costs nothing till one is.
   */
  | { kind: "pick"; from: () => GridOption[]; placeholder?: string; find?: string }
  /**
   * Several of a list (what an input reads): their words at rest; its ▾ a list ticked, which stays open as they are. Its value
   * is those ticked, joined by *, *. `other`, a box at its foot to type one it hasn't got.
   */
  | { kind: "many"; options: GridOption[]; placeholder?: string; other?: string }
  /**
   * A link that goes to something (↗): `to` is the caller's to act on. `act`, something done here and not a place
   * (*Back to the usual*, *Size from its parts*, v0.9 E415): drawn without ↗.
   */
  | { kind: "link"; to: string; act?: boolean }
  /** A collection, opening in place, its rows indented under it. */
  | { kind: "collection"; rows: GridRow[] }
  /** Words over several lines (a device's notes, v0.9 E415, ruled 25 Dec 2026, 05:58): kept as typed when it's left. */
  | { kind: "notes"; placeholder?: string }
  /** Pictures, each shown small, added from a file and taken off (a device's pictures, v0.9 E415). `one`, there's only ever the one: another takes its place (a project's logo, v0.9 E855). */
  | { kind: "pictures"; items: GridPicture[]; one?: boolean }
  /**
   * A window's own editor, held in the row where no simple one can (a selector's positions table, a part's device
   * picker, v0.9 E414, E415): the grid draws the caller's, in the value's place or, `wide`, across the row under its label.
   */
  | { kind: "held"; wide?: boolean }
  /**
   * A value made of several (v0.9 E568, E570): its words shown, set in the grid's *Values* window, opened by a click,
   * Enter or a key typed (that key in its first box); cells pasted on it fill its fields in order. Saved by its own
   * `save` where it has one, else as its words joined, the row's change as any row's (so several picked take it). A
   * device's cut-out.
   */
  | { kind: "fields"; fields: ValueFields & { save?: HeldFields["save"] }; placeholder?: string };

/** More choices than this and a list opens with a box to narrow it in (v0.9 E879): any longer and it's looked through, not looked at. */
export const LONG_LIST = 12;
/** Whether a row's list of choices is a long one. */
export const isLongList = (e: GridEditor): boolean => (e.kind === "select" || e.kind === "colour") && e.options.length > LONG_LIST;

/** A picture in a pictures editor: what it's called, and what draws it. */
export interface GridPicture {
  id: string;
  name: string;
  src: string;
}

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
   * Where it's set: *here* (the thing's own: the pane says so, with *Reset*), or where it comes from (*the strip's*, *a
   * rule's*, *its device's*: it reads faint, and the pane says where from), v0.9 E437. Unset: neither.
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
  /** More of it: a ▸ at its left opens these under it and shuts them again. Picking the row never does. */
  sub?: GridRow[];
  /**
   * An action done in place beside its value (v0.9 E441: *Fit to sheet* beside a plant view's *Width*, one row not two):
   * its `to` said back as a link's is.
   */
  after?: { label: string; to: string; title?: string; /** Red, as an action that throws work away is (v0.9 E304; *Reset route*, v0.9 E439). */ danger?: boolean };
  /** A small icon at the end of its label, said on hover (a channel's point goes by a relay, E793). */
  icon?: { name: string; says: string };
  /** A swatch before a read value (a lamp's colour its device sets, v0.9 E435): any CSS background. */
  swatch?: string;
  /** A value that's a fault (*over Q1-5 by 10.3 mm*, v0.9 E410): shown in the error colour. */
  alert?: boolean;
  /** A value still to set before it's checked (*AC, DC or Either*, v0.9 E415): its label and hint in amber. */
  warn?: boolean;
  /**
   * A row that doesn't apply as the thing's set (v0.9 E606, ruled 29 Dec 2026, 01:08): greyed, its label and value
   * faint, its hover and the pane saying why (a wire's *Stripe* on green-yellow; an earth wire's number rows, E609). It
   * takes no edit. A read-only row that does apply (a part's *Tag* from Renumber) isn't one.
   */
  off?: string;
  /**
   * Another's to change (a plant's, by its device, ruled 30 Dec 2026, 12:37): read here, whose it is said in the pane with
   * the ways on beside it.
   */
  lock?: { says: string; acts: { label: string; title?: string; run: () => void }[] };
  /**
   * What Check says of it (v0.9 E468, ruled 16:56 and 16:59): a small dot by its name, amber for a warning, red for an
   * error, its why in the pane when the row's picked.
   */
  check?: { level: "warning" | "error"; why: string };
}

/**
 * Check's findings marked on the rows they're about (v0.9 E468): a finding on one of `ids` that names a setting (`field`)
 * marks that row, an error over a warning; information marks nothing.
 */
export function withChecks(rows: GridRow[], findings: readonly { level: "error" | "warning" | "info"; message: string; ids: string[]; field?: string }[], ids: readonly string[]): GridRow[] {
  const on = findings.filter((f) => f.field && f.level !== "info" && f.ids.some((i) => ids.includes(i)));
  if (!on.length) return rows;
  const mark = (r: GridRow): GridRow => {
    const fs = on.filter((f) => f.field === r.id);
    const rows2 = r.editor.kind === "collection" ? { editor: { kind: "collection" as const, rows: r.editor.rows.map(mark) } } : {};
    if (!fs.length) return { ...r, ...rows2 };
    const worst = fs.some((f) => f.level === "error") ? "error" : "warning";
    return { ...r, ...rows2, check: { level: worst, why: fs.filter((f) => f.level === worst).map((f) => f.message).join(" · ") } };
  };
  return rows.map(mark);
}

/**
 * What Check has about what's picked (v0.9 E495): each error and warning on one of `ids`, the errors first; information
 * isn't counted, as E468's marks don't count it. Properties' head shows it as a dot with how many.
 */
export function findingsAbout<F extends { level: "error" | "warning" | "info"; ids: string[] }>(findings: readonly F[], ids: readonly string[]): F[] {
  const on = findings.filter((f) => f.level !== "info" && f.ids.some((i) => ids.includes(i)));
  return [...on.filter((f) => f.level === "error"), ...on.filter((f) => f.level !== "error")];
}

/**
 * The most the help under a grid takes, px (v0.9 E496): a third of the grid's height, its words scrolling inside it, never
 * under 48 px; 110 px, as before, until the grid's height is known.
 */
export const helpMost = (gridH: number): number => (gridH > 0 ? Math.max(48, Math.floor(gridH / 3)) : 110);

/** Whether a cell's words hold what's being found (v0.9 E509): any case unless *Match case*. */
export function findsIn(text: string, find: string, matchCase = false): boolean {
  if (!find) return false;
  return matchCase ? text.includes(find) : text.toLowerCase().includes(find.toLowerCase());
}
/** A cell's words with every find replaced (v0.9 E509): any case unless *Match case*, the rest of its words as they are. */
export function replacedIn(text: string, find: string, replace: string, matchCase = false): string {
  if (!find) return text;
  if (matchCase) return text.split(find).join(replace);
  const re = new RegExp(find.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "gi");
  return text.replace(re, () => replace);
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
  if (e.kind === "combo") return r.value && e.unit ? `${r.value} ${e.unit}` : r.value;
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
  // A row one of them takes from its device, read there (v0.9 E493).
  const byDevice = (o: GridRow) => o.editor.kind === "read" && o.from === "its device";
  for (const r of first!) {
    const others = byId.map((m) => m.get(r.id));
    if (others.some((o) => !o || o.label !== r.label)) continue;
    const all = [r, ...(others as GridRow[])];
    // Kept where one of them takes it from its device and the rest have it as their own (v0.9 E493: it was dropped for
    // them all): *(mixed)* where their values differ, the editor theirs, and the pane says how many a change reaches.
    const own = all.filter((o) => !byDevice(o));
    const lead = own[0] ?? r;
    if (own.some((o) => o.editor.kind !== lead.editor.kind)) continue;
    // A collection, a link, a held editor and pictures are one thing's: not shared.
    if (lead.editor.kind === "collection" || lead.editor.kind === "link" || lead.editor.kind === "held" || lead.editor.kind === "pictures") continue;
    const split = own.length > 0 && own.length < all.length;
    const differs = split ? all.some((o) => o.value !== lead.value) : others.some((o) => o!.value !== r.value || (o!.shown ?? "") !== (r.shown ?? ""));
    const from = all.every((o) => o.from === lead.from) ? lead.from : all.some((o) => o.from === "here") ? "here" : lead.from;
    const why = split ? sentences(lead.why, keptByDevices(own.length, all.length)) : lead.why;
    out.push({ ...lead, ...(differs ? { mixed: true, value: "", shown: "" } : {}), ...(from ? { from } : {}), ...(why ? { why } : {}), suggested: undefined, marks: undefined });
  }
  return out;
}

/** What a row's for and what's said of it as it is, a sentence each (v0.9 E821). */
export const sentences = (...parts: (string | undefined)[]): string => parts.filter((x): x is string => !!x).map((x, i, all) => (i < all.length - 1 && !/[.:!?]$/.test(x) ? `${x}.` : x)).join(" ");

/** How a change on several reaches them (v0.9 E493): *Set on 2 of 3: 1 keeps its device's*; nothing where all take it. */
export function keptByDevices(set: number, of: number): string {
  const kept = of - set;
  if (!kept || !set) return "";
  return `Set on ${set} of ${of}: ${kept} ${kept === 1 ? "keeps its device's" : "keep their devices'"}.`;
}

/**
 * A pick's two corners, the cursor's on a line that takes what's typed (v0.9 E467, E505): a column picked by its heading ends
 * on the empty row, where a word typed made another row and set none of the column, and can start on one that's only read
 * (the Earth). The first line picked that takes it is the cursor's then; what's left out of the pick over it takes nothing.
 */
export function ontoTaking<T extends { i: number; c: number }>(at: T | null, anchor: T | null, takes: (i: number) => boolean): { at: T | null; anchor: T | null } {
  if (!at || !anchor || takes(at.i)) return { at, anchor };
  const [from, to] = [Math.min(at.i, anchor.i), Math.max(at.i, anchor.i)];
  for (let i = from; i <= to; i++) if (takes(i)) return { at: { ...at, i }, anchor: { ...anchor, i: to } };
  return { at, anchor };
}

/**
 * The first value down the rest, or, where it ends in a figure, a series (*FAN 1* to *FAN 12*, *FAN 09* to *FAN 10* its
 * width kept): v0.9 E477's *Fill down*, now the grid's *Fill series* on its right-click menu (v0.9 E504, ruled 21:55).
 */
export function fillDown(first: string, n: number, series: boolean): string[] {
  const m = series ? /^(.*?)(\d+)$/.exec(first) : null;
  if (!m) return Array.from({ length: n }, () => first);
  const [, head, digits] = m;
  const start = Number(digits);
  return Array.from({ length: n }, (_, i) => `${head}${String(start + i).padStart(digits!.length, "0")}`);
}

/** What a property's *Copy* copies (v0.9 E557): its value in full, as read; nothing where several differ or it's empty. */
export function copiedValue(r: GridRow): string {
  if (r.mixed) return "";
  return optionLabel(r);
}

/**
 * What a property takes from a *Paste* (v0.9 E557): words where it's typed (the first cell of what's pasted, a note's whole
 * text), a figure where it's a figure (its unit, where it's pasted with it, taken off), a choice where the words are one
 * of its choices, *Yes* or *No* for a tick; `null` where it takes nothing pasted, or the words don't fit (with why).
 */
export function pastedValue(r: GridRow, text: string): { value: string } | { why: string } | null {
  // A row that doesn't apply as it's set takes nothing pasted (v0.9 E606).
  if (r.off) return null;
  const e = r.editor;
  const whole = text.replace(/\r/g, "").replace(/\n+$/, "");
  const first = (whole.split("\n")[0] ?? "").split("\t")[0]!.trim();
  const unitOff = (t: string, unit?: string) => (unit && t.toLowerCase().endsWith(` ${unit.toLowerCase()}`) ? t.slice(0, -unit.length - 1).trim() : t);
  switch (e.kind) {
    case "text":
      return { value: first };
    case "notes":
      return { value: whole };
    case "combo":
      return { value: unitOff(first, e.unit) };
    case "number": {
      const t = unitOff(first, e.unit);
      const n = Number(t);
      if (!t || !Number.isFinite(n)) return { why: `“${first}” isn't a figure` };
      if ((e.min !== undefined && n < e.min) || (e.max !== undefined && n > e.max)) return { why: `${t} is out of its range (${e.min ?? "…"} to ${e.max ?? "…"})` };
      return { value: t };
    }
    case "select":
    case "choices":
    case "steps":
    case "colour": {
      const w = first.toLowerCase();
      const o = e.options.find((x) => x.label.toLowerCase() === w) ?? e.options.find((x) => x.value.toLowerCase() === w);
      if (!o) return { why: `“${first}” isn't one of its choices` };
      return o.off ? { why: o.off } : { value: o.value };
    }
    case "tick": {
      const w = first.toLowerCase();
      if (["yes", "1", "true", "ticked", "on"].includes(w)) return { value: "1" };
      if (["no", "0", "false", "unticked", "off"].includes(w)) return { value: "0" };
      return { why: `“${first}” isn't Yes or No` };
    }
    default:
      return null;
  }
}

/**
 * The room left shared between the columns that give (v0.9 E871), in their order: each down to its least, one that's read and
 * never typed in to no more than its words want (E868), and what it doesn't need to the others.
 */
export function shareOut(room: number, mine: readonly { least: number; want: number }[]): number[] {
  const out = mine.map(() => 0);
  let left = room;
  mine
    .map((c, i) => ({ ...c, i }))
    .sort((a, b) => a.want - b.want)
    .forEach((c, n) => (left -= out[c.i] = Math.max(c.least, Math.min(c.want, Math.floor(left / (mine.length - n))))));
  return out;
}
/**
 * How many of a grid's columns are kept in sight as it's scrolled: those asked for, `width` px of them, or none in a grid so
 * narrow (a tile, a small screen) that the rest would never be seen past them (v0.9 E877).
 */
export const keptIn = (asked: number, width: number, room: number): number => (!room || width + 90 <= room ? asked : 0);
