<script lang="ts" module>
  export type { GCell, GChoices, GCol, GGroup, GPick, GRow } from "../gridtypes";
</script>

<script lang="ts">
  /**
   * The grid (v0.9 E419, the plant's; taken up by the network's, E420, Schedules', E424, and the Table's, E425): cells in
   * columns under named heads, grouped under headings that fold, with each group's empty row at its foot. A cell is
   * picked with a click or the arrows; Shift with a click or the arrows, or a drag, picks a range, and Ctrl with a click
   * another (as a spreadsheet's). A drag picks every cell it passes over, from a cell being edited too, and never drags
   * its words (v0.9 E467). *Enter* (a double click, or typing) edits a cell that takes it, its drop-down filtered by its
   * row (its owner's choices); with several of its column picked, what's set goes to them all (`oncommitmany`, v0.9
   * E467). A wrong value is kept as typed and flagged, with what's meant to *Use*. Ctrl+C
   * copies what's picked as a spreadsheet's lines (`copy`); Ctrl+V reads a spreadsheet's (`onpaste`); Ctrl+D hands the
   * picked rows to `onduplicate`. Read only (`readonly`, E424), it picks and copies, and edits nothing. What each cell
   * says, takes and does is its owner's: the plant grid's, the network's.
   */
  import { tick, untrack, type Snippet } from "svelte";
  import { held, ctrlHeld, gridFootKeys, type KeyRow } from "../keys";
  import { landing, linesOf, readPaste, type Named, type PasteAt } from "../pastecells";
  import { MANY, SPARE, lineTops, linesDrawn } from "../gridsight";
  import { kinOf, type GCell, type GChoices, type GCol, type GGroup, type GPick, type GRow } from "../gridtypes";
  import { asCell } from "../../core/plantgrid";
  import type { HeldFields } from "../../core/valuefields";
  import DatePick from "./DatePick.svelte";
  import TypeBadge from "./TypeBadge.svelte";
  import Icon from "./Icon.svelte";
  import { natural } from "../../core/plantsort";
  import { fillDown, findsIn, keptIn, shareOut, onceEach, ontoTaking, replacedIn } from "../../core/grid";
  import { dotSays } from "../dottip.svelte";
  import { portal } from "../portal";
  import Swatch from "./Swatch.svelte";
  import ContextMenu, { type MenuItem } from "./ContextMenu.svelte";
  import { cellsCopied, clipboardText, holdCells, holdCopy, withoutHeads } from "../heldcopy";
  import { putCells } from "../cellsclip";
  import ValuesWindow from "./ValuesWindow.svelte";
  import Modal, { floatNextAt } from "./Modal.svelte";
  import { placeOf } from "../places";
  import { readCells, splitCells } from "../../core/valuefields";

  let {
    groups,
    cols: given,
    readonly = false,
    store,
    fitted = false,
    freeze,
    series,
    oninsert,
    onmove,
    onhide,
    ondetails,
    onplus,
    onpill,
    onact,
    onadd,
    emptyChoices,
    rank,
    colItems,
    label = "The grid",
    editable: editableOwn = () => false,
    choices,
    onset,
    onpast,
    together = (fn) => fn(),
    every,
    cutrows = false,
    oncommit: commitOwn,
    oncommitmany: commitManyOwn,
    onempty,
    onuse,
    onfold,
    groupBy,
    bucket,
    bucketName,
    onrowfold,
    copy,
    onpaste: pasteOwn,
    onduplicate,
    footKeys: footOwn,
    count = "",
    outOf = 0,
    aside,
    flash,
    onpick,
    ongo,
    onopen,
    copied,
    markHead = "",
    undo,
    redo,
    onsetmany: setManyOwn,
    replaceable,
    menuItems,
    emptyItems,
    ondeleterows,
    custom,
    ordered = false,
    onmoverows,
    lit,
    oncellover,
    oncellleave,
    oncelldrop,
  }: {
    groups: GGroup[];
    cols: GCol[];
    readonly?: boolean;
    /** Its columns' widths and order kept on this machine under this name. */
    store?: string;
    /** A few rows in another's list: its columns keep to what's in them as it changes, squeezed into its room. */
    fitted?: boolean;
    /** The last of the columns kept in sight as it's scrolled sideways, by key. */
    freeze?: string;
    /** What a fill puts in the next `n` cells after these; none, the grid's own rule (a figure at the end counted on). */
    series?: (from: GRow[], col: string, texts: string[], n: number) => string[] | undefined;
    /** Rows put in above or below one. */
    oninsert?: (row: GRow, below: boolean, n: number) => void;
    onplus?: (row: GRow, col: string) => void;
    onpill?: (row: GRow, col: string) => void;
    onact?: (row: GRow, col: string) => void;
    /** The (+) at the empty row's number: a row put in at the foot. */
    onadd?: () => void;
    /** The empty row's drop-downs. */
    emptyChoices?: (col: string) => GChoices | undefined;
    /** A value's place where a column has an order of its own (the systems'); none, by its words. */
    rank?: (col: string, text: string) => number | undefined;
    /** Its owner's own items on a column head's menu. */
    colItems?: (col: string) => MenuItem[];
    /** A column taken out of sight, from its head's menu. */
    onhide?: (col: string) => void;
    /** The picked row's panel, opened or shut: F4, or the right-click's *Details*. */
    ondetails?: () => void;
    /** The rows picked moved up or down one. */
    onmove?: (rows: GRow[], dir: -1 | 1) => void;
    label?: string;
    editable?: (row: GRow, col: string) => boolean;
    choices?: (row: GRow, col: string) => GChoices | undefined;
    /**
     * **The one way to set cells** (E815, ruled 30 Dec 2026, 21:18): given it, all of a grid comes with it, a cell typed in,
     * several of a column, a fill, a replace, a clear, a cut and a paste, each as one change. The row to pick after, where a
     * change moved it. The rest below are for an owner that must tell them apart.
     */
    onset?: (sets: { row: GRow; col: string; value: string }[]) => string | void;
    /**
     * Lines pasted that are more rows, each its cells by column, where its owner makes them: past the last row, on the empty
     * one, or whole rows of a grid of its kind, wherever they're pasted. `own`: copied from this grid.
     */
    onpast?: (lines: Record<string, string>[], own: boolean) => void;
    /** A paste that sets cells and adds rows too is one undo: its owner's way of making its two changes one. */
    together?: (fn: () => void) => void;
    /** Every column it can have, those hidden too: what a paste's headings are found among. Unset, those it's given. */
    every?: Named[];
    /** Its owner moves whole rows cut and pasted on one itself (Equipment: a plant with its points). */
    cutrows?: boolean;
    /** A cell committed: the id of the row to pick after (a rename moves it), or none. */
    oncommit?: (row: GRow, col: string, value: string) => string | void;
    /**
     * A value set in one of several picked cells of a column, for every picked row that column takes it in (v0.9 E467,
     * ruled 17:00, on mock-up 12): one change, one undo. Without it a value goes to its own cell alone.
     */
    oncommitmany?: (rows: GRow[], col: string, value: string) => void;
    /** The empty row typed in: the id of the row it made, to pick. */
    onempty?: (group: GGroup, col: string, value: string) => string | void;
    onuse?: (row: GRow, col: string, meant: string) => void;
    onfold?: (key: string) => void;
    /** The column its rows are under headings by till another's picked; what a row's grouped as there, where it isn't its cell's words (*Drawn* by its sheet), and what that's called. */
    groupBy?: string;
    bucket?: (row: GRow, col: string) => string | undefined;
    bucketName?: (col: string) => string | undefined;
    onrowfold?: (row: GRow) => void;
    /** A copy's text: the owner's; by default the cells' words, a line a row, a tab between. */
    copy?: (pick: GPick) => string;
    /** A paste its owner takes itself: where, and what, read as every grid's is (`read`). */
    onpaste?: (text: string, at: PasteAt) => void;
    onduplicate?: (rows: GRow[]) => void;
    /** Delete with whole rows picked: its owner takes them away; without it, their cells are emptied. */
    ondeleterows?: (rows: GRow[]) => void;
    /** Its keys along its foot (R41: `keys.ts`'s rows): unset, those of what it can do. */
    footKeys?: KeyRow[];
    /** What it holds, at its foot's right. */
    count?: string;
    /** How many rows there are before its owner's own filters: with fewer shown, its foot says so. */
    outOf?: number;
    /** Beside it, its owner's panel. */
    aside?: Snippet;
    flash?: (said: string) => void;
    /** What's picked, said whenever it changes (the Table's bulk changes act on its rows, v0.9 E425). */
    onpick?: (pick: GPick) => void;
    /** A cell's ↗ pressed (v0.9 E477): its row's thing gone to. Picking a row goes nowhere. */
    ongo?: (row: GRow, col: string) => void;
    /** A row opens what it's of (v0.9 E919), in a grid that's read: by a press on any cell of it, or Enter. */
    onopen?: (row: GRow) => void;
    /** What a copy says it copied, where the owner says it (the Table's, v0.9 E477); else a spreadsheet's lines. */
    copied?: (rows: number, cells: number) => string;
    /** Its mark's column named (Parts' *Check*, v0.9 E473); else unnamed. */
    markHead?: string;
    /**
     * Ctrl+Z and Ctrl+Y (or Ctrl+Shift+Z) in the grid (v0.9 E501): what was last done, undone or redone, made once here as
     * the Terminals window's keys are (E451); the editor's keys stop at a window. A box being typed in keeps its own.
     */
    undo?: () => void;
    redo?: () => void;
    /**
     * Several cells set at once, each its own value, as one undo (v0.9 E509's *Replace all*; E504's *Fill series*; E528's
     * *Clear*): without it, a grid finds and doesn't replace.
     */
    onsetmany?: (sets: { row: GRow; col: string; value: string }[]) => void;
    /**
     * Which cells a replace changes (v0.9 E509): the Table's labels alone (a tag is Renumber's, R53); else a cell typed in
     * that has no drop-down. A find in another cell is lit faint, found but not changed.
     */
    replaceable?: (row: GRow, col: string) => boolean;
    /** Draws the cells of a column marked `custom`. */
    custom?: Snippet<[GRow, string]>;
    /** Its rows have an order that means something, as a strip's along its rail: filtered, but never sorted or grouped. */
    ordered?: boolean;
    /** Whole rows picked, dragged by their numbers and let go before another row, or after the last (null) (E774). */
    onmoverows?: (rows: GRow[], before: GRow | null) => void;
    /** Something dragged in from outside it: the cells that take it lit, and what each does as it's over it and let go. */
    lit?: (row: GRow, col: string) => boolean | undefined;
    oncellover?: (row: GRow, col: string, e: DragEvent) => void;
    oncellleave?: () => void;
    oncelldrop?: (row: GRow, col: string, e: DragEvent) => void;
    /** Its owner's items on its right-click menu (v0.9 E528: the Table's and Parts' *Fix tag* and *Unfix*), for what's picked. */
    menuItems?: (pick: GPick) => MenuItem[];
    /** The empty row's right-click (v0.9 E823): what else can be put in there. */
    emptyItems?: () => MenuItem[];
  } = $props();

  /** What doesn't apply to its row is never set, whatever its owner says of its column. */
  const editable = (row: GRow, col: string) => !row.cells[col]?.dead && editableOwn(row, col);
  const oncommit = $derived(commitOwn ?? (onset ? (row: GRow, col: string, value: string) => onset([{ row, col, value }]) ?? row.id : undefined));
  const oncommitmany = $derived(commitManyOwn ?? (onset ? (rows: GRow[], col: string, value: string) => void onset(rows.map((row) => ({ row, col, value }))) : undefined));
  const onsetmany = $derived(setManyOwn ?? (onset ? (sets: { row: GRow; col: string; value: string }[]) => void onset(sets) : undefined));
  const onpaste = $derived(pasteOwn ?? (onset ? pasted : undefined));
  /**
   * A paste, where its owner has the one way to set cells: rows of its own copied whole are a copy of each, where it
   * duplicates; whole rows from anywhere, and lines on the empty one, are more rows, never written over what's there (E714);
   * the rest land as cells do (`landing`), what's cut emptied, what runs past the last row more rows.
   */
  function pasted(_text: string, at: PasteAt) {
    if (at.whole && !at.cut && onduplicate) return onduplicate(at.whole);
    const { sets, same, past, keys } = landing(at);
    const mine = sets.filter((s) => editable(s.row, s.col));
    const lines = onpast ? (linesOf(past, keys) as Record<string, string>[]) : [];
    together(() => {
      if (mine.length) onset!([...(at.cut ?? []).filter((s) => editable(s.row, s.col)), ...mine]);
      if (lines.length) onpast!(lines, !!at.own);
    });
    if (!mine.length && !lines.length && !same) flash?.(`Nothing pasted: ${given.find((c) => c.key === at.col)?.label || "that column"} isn't set here`);
  }
  const footKeys = $derived(footOwn ?? (fitted ? [] : gridFootKeys({ readonly, opens: !!onopen, duplicate: !!onduplicate, ticks: groups.some((g) => Object.values(g.rows[0]?.cells ?? {}).some((c) => c.tick !== undefined)) })));

  /** Its columns as they've been put: dragged into another order, and wider or narrower. */
  /** `2`: widths kept from when a fit was kept as one set by hand are let go (30 Dec 2026, 12:53). */
  const KEEP = $derived(store ? `ferrule.grid2.${store}` : "");
  /** What it's a grid of, for a copy pasted in another of its kind, in any project. */
  const KIND = $derived(store || label);
  let order: string[] = $state([]);
  let widths: Record<string, number> = $state({});
  /** The last column kept in sight, picked by hand; "" for none; unset, its owner's. */
  let keepTo: string | undefined = $state();
  /**
   * Its rows under headings by what's in a column (E761, ruled 30 Dec 2026, 15:55: "parts needs a group by section"), in any
   * grid: picked on a head's menu, or a page's own *Group by*. "" for none picked by hand; unset, its owner's.
   */
  let byKey: string | undefined = $state();
  let shut = $state(new Set<string>());
  function readCols() {
    let v: { order?: unknown; widths?: unknown; keepTo?: unknown; by?: unknown } = {};
    try {
      v = KEEP ? (JSON.parse(localStorage.getItem(KEEP) ?? "{}") ?? {}) : {};
    } catch {
      /* storage may be unavailable */
    }
    order = Array.isArray(v.order) ? v.order : [];
    widths = v.widths && typeof v.widths === "object" ? (v.widths as Record<string, number>) : {};
    keepTo = typeof v.keepTo === "string" ? v.keepTo : undefined;
    byKey = typeof v.by === "string" ? v.by : undefined;
  }
  let readFor = untrack(() => (readCols(), KEEP));
  // One grid showing another table: that one's own.
  $effect.pre(() => {
    if (KEEP === readFor) return;
    readFor = KEEP;
    untrack(readCols);
  });
  function keepCols() {
    if (!KEEP) return;
    try {
      localStorage.setItem(KEEP, JSON.stringify({ order, widths, ...(keepTo !== undefined ? { keepTo } : {}), ...(byKey !== undefined ? { by: byKey } : {}) }));
    } catch {
      /* storage may be unavailable */
    }
  }
  const cols = $derived.by(() => {
    if (!order.length) return given;
    const at = (k: string) => (order.includes(k) ? order.indexOf(k) : 1000);
    return given.map((c, i) => ({ c, i })).sort((a, b) => at(a.c.key) - at(b.c.key) || a.i - b.i).map((x) => x.c);
  });

  /**
   * Sort and filter from a column's head (v0.9 E506, ruled 21:36: both, in every grid): a head's ▲▼ sorts its column up,
   * then down, then back to the grid's own order; its ▾ filters it to the values ticked, as a spreadsheet's filter. Grouped
   * grids keep their groups, sorted and filtered within them; a set's rows (`indent`) stay with the row over them. Kept
   * while the grid is open, never in the project.
   */
  let sortCol: { key: string; dir: 1 | -1 } | null = $state(null);
  let filters: Record<string, string[]> = $state({});
  /** E711: a column's typed filter: every word in it, a !word not. */
  let part: Record<string, string> = $state({});
  const partSays = (q: string, v: string) => q.toLowerCase().split(/\s+/).filter(Boolean).every((w) => (w.startsWith("!") ? w.length === 1 || !v.toLowerCase().includes(w.slice(1)) : v.toLowerCase().includes(w)));
  const cellText = (r: GRow, k: string) => r.cells[k]?.text ?? "";
  /** It holds more than one thing, in a column that can (E917): they wrap. */
  const several = (c: GCol, x: GCell | undefined) => !!c.several && (x?.several?.length ?? 0) > 1;
  const passes = (r: GRow) => Object.entries(filters).every(([k, allowed]) => allowed.includes(cellText(r, k))) && Object.entries(part).every(([k, q]) => partSays(q, cellText(r, k)));
  /** The sorts before this one: rows alike in this column keep the order the last gave them, as a spreadsheet's do. */
  let sortPast: { key: string; dir: 1 | -1 }[] = $state([]);
  /** A sort or a filter asked for again, though it's the one there is: applied afresh. */
  let asked = $state(0);
  /**
   * What each sort or filter came to, as a spreadsheet's (30 Dec 2026, 21:07): a value changed after doesn't move its row
   * or hide it, till it's asked for again. A row put in since is under the one it follows; many at once, all afresh.
   */
  const applied = new Map<string, { of: string; ids: string[]; all: Set<string> }>();
  function shaped(g: GGroup): GRow[] {
    const of = JSON.stringify([asked, sortCol, sortPast, filters, part]);
    const was = applied.get(g.key);
    const now = new Map(g.rows.map((r) => [r.id, r]));
    const fresh = was ? g.rows.filter((r) => !was.all.has(r.id)) : g.rows;
    const ids = was?.ids.filter((id) => now.has(id)) ?? [];
    if (was?.of === of && fresh.length < 6 && ids.length) {
      for (const r of fresh) {
        const before = g.rows.slice(0, g.rows.indexOf(r)).reverse().find((x) => ids.includes(x.id));
        ids.splice(before ? ids.indexOf(before.id) + 1 : 0, 0, r.id);
      }
      applied.set(g.key, { of, ids, all: new Set(now.keys()) });
      return ids.map((id) => now.get(id)!);
    }
    const out = shapedNow(g.rows);
    applied.set(g.key, { of, ids: out.map((r) => r.id), all: new Set(now.keys()) });
    return out;
  }
  function shapedNow(rows: GRow[]): GRow[] {
    const units: GRow[][] = [];
    for (const r of rows) {
      if (r.indent && units.length) units[units.length - 1]!.push(r);
      else units.push([r]);
    }
    let us = filtering ? units.filter((u) => u.some(passes)) : units;
    if (sortCol) {
      const { key, dir } = sortCol;
      const by = [{ key, dir }, ...sortPast];
      us = [...us].sort((a, b) => {
        for (const x of by) {
          const [p, q] = [cellText(a[0]!, x.key), cellText(b[0]!, x.key)];
          const [ra, rb] = [rank?.(x.key, p), rank?.(x.key, q)];
          const n = x.dir * (ra !== undefined && rb !== undefined ? ra - rb : natural(p, q));
          if (n) return n;
        }
        return 0;
      });
    }
    return us.flat();
  }
  const filtering = $derived(Object.keys(filters).length > 0 || Object.values(part).some((q) => q.trim()));
  const view = $derived(sortCol || filtering ? groups.map((g) => ({ ...g, rows: shaped(g) })) : groups);
  /** The column it's grouped by, where it's one of its own. */
  const by = $derived.by(() => { const k = byKey ?? groupBy ?? ""; return given.some((c) => c.key === k) ? k : ""; });
  /** What a row's grouped as: its owner's word for it (a sheet, for where it's drawn), else what its cell says. */
  const sortAs = (r: GRow) => (bucket?.(r, by) ?? cellText(r, by)).trim();
  /** Its rows by that column's values, in their order (the systems' own, else A to Z), those with none last. */
  const sorts = $derived.by(() => {
    if (!by) return null;
    const m = new Map<string, { g: GGroup; r: GRow }[]>();
    let last = "";
    for (const g of view)
      for (const r of g.rows) {
        if (!r.indent) last = sortAs(r);
        const list = m.get(last);
        if (list) list.push({ g, r });
        else m.set(last, [{ g, r }]);
      }
    const dir = sortCol?.key === by ? sortCol.dir : 1;
    return [...m].sort(([a], [b]) => {
      if (!a || !b) return a ? -1 : b ? 1 : 0;
      const [ra, rb] = [rank?.(by, a), rank?.(by, b)];
      return dir * (ra !== undefined && rb !== undefined ? ra - rb : natural(a, b));
    });
  });
  export const groupedBy = () => by;
  export function groupOn(key: string) {
    byKey = key;
    // Shut to start, as every grouped list is (25 Dec 2026): one opened at a time.
    foldEvery(false);
    keepCols();
  }
  /** Every heading open, or every one shut. */
  export const anyShut = () => !!sorts?.some(([v]) => shut.has(v));
  export function foldEvery(open: boolean) {
    shut = new Set(open ? [] : sorts?.map(([v]) => v));
  }
  // One grouped as it was last time opens shut too.
  let begun = false;
  $effect(() => {
    if (begun || !sorts?.length) return;
    begun = true;
    untrack(() => foldEvery(false));
  });
  function foldHead(key: string) {
    if (!key.startsWith("by:")) return onfold?.(key);
    const v = key.slice(3);
    shut = new Set(shut.has(v) ? [...shut].filter((x) => x !== v) : [...shut, v]);
  }
  /** Rows picked from outside: a heading shut over one is opened. */
  /** What's asked for from outside is always shown (v0.9 E336): a column's filter hiding it is cleared, saying so. */
  function unhide(ids: string[]) {
    if (!filtering || !ids.length || view.some((g) => g.rows.some((r) => ids.includes(r.id))) || !groups.some((g) => g.rows.some((r) => ids.includes(r.id)))) return;
    filters = {};
    part = {};
    flash?.(`Filter cleared to show ${ids.length === 1 ? "it" : "them"}`);
  }
  function openOver(ids: string[]) {
    const over = sorts?.filter(([v, rows]) => shut.has(v) && rows.some((x) => ids.includes(x.r.id))).map(([v]) => v) ?? [];
    if (over.length) shut = new Set([...shut].filter((v) => !over.includes(v)));
  }
  const rowsAll = $derived(groups.reduce((n, g) => n + g.rows.length, 0));
  const rowsShown = $derived(view.reduce((n, g) => n + g.rows.length, 0));
  /** A head's ▲▼: up, down, then its own order. */
  function cycleSort(key: string) {
    if (sortCol && sortCol.key !== key) sortPast = [sortCol, ...sortPast.filter((x) => x.key !== key && x.key !== sortCol!.key)].slice(0, 3);
    sortCol = sortCol?.key !== key ? { key, dir: 1 } : sortCol.dir === 1 ? { key, dir: -1 } : null;
    if (!sortCol) sortPast = [];
  }
  /** Sorted one way by a column (its menu's *Sort A to Z*, *Z to A*, v0.9 E528). */
  export function sortBy(key: string, dir: 1 | -1) {
    sortCol = { key, dir };
    asked++;
  }
  /** A column's values, each once, as its filter lists them: every row's, whatever's filtered. */
  const valuesOf = (key: string) => [...new Set(groups.flatMap((g) => g.rows.map((r) => cellText(r, key))))].sort(natural);
  /** A column filtered to these values; all of them, or none given, lets it go. */
  export function filterTo(key: string, allowed: string[] | null) {
    const next = { ...filters };
    if (!allowed || allowed.length >= valuesOf(key).length) delete next[key];
    else next[key] = allowed;
    filters = next;
  }
  /** Its ▾'s list open, under its head. */
  let filterAt: { key: string; x: number; y: number } | null = $state(null);
  let filterQ = $state("");
  function openFilter(key: string, e: MouseEvent) {
    const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
    filterQ = part[key] ?? "";
    filterAt = filterAt?.key === key ? null : { key, x: Math.max(4, Math.min(r.right - 220, window.innerWidth - 228)), y: r.bottom + 2 };
  }
  const isOn = (key: string, v: string) => !filters[key] || filters[key]!.includes(v);
  function toggleValue(key: string, v: string) {
    const now = filters[key] ?? valuesOf(key);
    filterTo(key, now.includes(v) ? now.filter((x) => x !== v) : [...now, v]);
  }

  /**
   * Find and replace over the whole grid (v0.9 E509, E510, as drafted): Ctrl+F opens **a small window of its own** (v0.9
   * E587, ruled 19:50: a bar over the grid's top right before, hiding what was under it), centred on the window it's
   * opened from, moved by its title bar and kept where it's put: *Find*, *Replace with*, ***Only the cells picked*** (v0.9
   * E589: *Only the rows picked* before, every cell of the rows picked), *Match case*, *Find next* (Enter), *Replace*,
   * *Replace all*; Esc or its ✕ closes it. What's typed in *Find* is lit in every cell it's in as it's typed, *n found*
   * beside it; a cell a replace can't change is lit faint, found but not changed. A replace is one undo.
   */
  let finding = $state(false);
  let findQ = $state("");
  let replQ = $state("");
  let onlyPicked = $state(false);
  let matchCase = $state(false);
  let findBox: HTMLInputElement | undefined = $state();
  const canReplace = (r: GRow, k: string) => (replaceable ? replaceable(r, k) : editable(r, k) && !choices?.(r, k));
  /**
   * The cells picked as it opened, or as *Only the cells picked* was ticked (v0.9 E589): what Find next and Replace all
   * keep to, by row and column, so a find picked on the way doesn't narrow them.
   */
  let scope = $state(new Set<string>());
  const scopeKey = (r: GRow, k: string) => `${r.id}\u0000${k}`;
  function pickedCells(): Set<string> {
    const out = new Set<string>();
    for (const r of ranges)
      for (let i = r.i0; i <= r.i1; i++) {
        const l = nav[i];
        if (l?.kind !== "row") continue;
        for (let c = r.c0; c <= r.c1; c++) if (cols[c]) out.add(scopeKey(l.r, cols[c]!.key));
      }
    return out;
  }
  function keepToPicked(on: boolean) {
    onlyPicked = on;
    if (on) scope = pickedCells();
  }
  /** Every cell found, in the order they're shown: every one, or those in the cells picked alone (v0.9 E589). */
  const found = $derived.by(() => {
    if (!finding || !findQ) return [] as { i: number; c: number }[];
    const out: { i: number; c: number }[] = [];
    nav.forEach((l, i) => {
      if (l.kind !== "row") return;
      cols.forEach((c, ci) => (!onlyPicked || scope.has(scopeKey(l.r, c.key))) && findsIn(cellText(l.r, c.key), findQ, matchCase) && out.push({ i, c: ci }));
    });
    return out;
  });
  const foundSet = $derived(new Set(found.map((f) => `${f.i}:${f.c}`)));
  /** Opened from a key or an owner's *Find…* button, its box ready to type in. */
  export function openFind() {
    if (!finding) {
      // Centred on the window it's opened from (ruled 19:50), till it's been moved: then where it was put.
      if (!placeOf("win.find2")) {
        const host = (box?.closest(".window") as HTMLElement | null) ?? box;
        const r = host?.getBoundingClientRect();
        if (r) floatNextAt(Math.max(8, Math.round(r.left + r.width / 2 - 220)), Math.max(8, Math.round(r.top + r.height / 2 - 100)));
      }
      // Ticked by itself where more than one cell is picked as it opens (v0.9 E589).
      keepToPicked(pickedCells().size > 1);
    }
    finding = true;
    void tick().then(() => (findBox?.focus(), findBox?.select()));
  }
  function closeFind() {
    finding = false;
    focusGrid();
  }
  /** The next find after the cell picked, or the one before it, picked and brought into view. */
  function findNext(back = false) {
    if (!found.length) return;
    const now = at ? at.i * 10000 + at.c : -1;
    const place = (f: { i: number; c: number }) => f.i * 10000 + f.c;
    const next = back ? ([...found].reverse().find((f) => place(f) < now) ?? found[found.length - 1]!) : (found.find((f) => place(f) > now) ?? found[0]!);
    pick(next.i, next.c);
  }
  /** Every cell found picked at once, to copy, clear or set together. */
  function pickFound() {
    const rs = found.map((f) => ({ i0: f.i, i1: f.i, c0: f.c, c1: f.c }));
    const end = rs.pop();
    if (!end) return;
    more = rs;
    anchor = null;
    at = { i: end.i0, c: end.c0 };
    focusGrid();
  }
  /** What a row's found by in the list: its tag, or its first words. */
  const nameKey = $derived(freeze ?? cols[0]?.key ?? "");
  const FOUND_MOST = 300;
  /** A found cell's words in three: before what's found, it, and after, cut to fit a line. */
  function around(text: string): [string, string, string] {
    const i = (matchCase ? text : text.toLowerCase()).indexOf(matchCase ? findQ : findQ.toLowerCase());
    if (i < 0) return [text, "", ""];
    return [i > 16 ? `…${text.slice(i - 12, i)}` : text.slice(0, i), text.slice(i, i + findQ.length), text.slice(i + findQ.length)];
  }
  let findList: HTMLElement | undefined = $state();
  // The one picked kept in view in the list as Find next goes along it.
  $effect(() => {
    void at;
    if (finding && findList) void tick().then(() => findList?.querySelector(".fitem.on")?.scrollIntoView({ block: "nearest" }));
  });
  /** The rows a replace reaches: every row shown. */
  function replaceRows(): GRow[] {
    return nav.filter((l): l is Extract<Line, { kind: "row" }> => l.kind === "row").map((l) => l.r);
  }
  /** Each cell a replace changes: every one it's in, or those in the cells picked alone (v0.9 E589). */
  function replaceSets(rows: GRow[]) {
    return rows.flatMap((r) => cols.filter((c) => (!onlyPicked || scope.has(scopeKey(r, c.key))) && canReplace(r, c.key) && findsIn(cellText(r, c.key), findQ, matchCase)).map((c) => ({ row: r, col: c.key, value: replacedIn(cellText(r, c.key), findQ, replQ, matchCase) })));
  }
  /** *Replace*: the find picked, where it can be changed; then the next. */
  function replaceOne() {
    const l = at ? nav[at.i] : undefined;
    const c = at ? cols[at.c] : undefined;
    if (!onsetmany || !l || l.kind !== "row" || !c || !foundSet.has(`${at!.i}:${at!.c}`)) return findNext();
    if (!canReplace(l.r, c.key)) return flash?.(`${c.label} isn't changed by a replace: it's found, not changed`);
    clearCopied();
    onsetmany([{ row: l.r, col: c.key, value: replacedIn(cellText(l.r, c.key), findQ, replQ, matchCase) }]);
    void tick().then(() => findNext());
  }
  /** *Replace all*: over every row shown, or the cells picked alone; one undo, the toast saying how many. */
  function replaceAll() {
    if (!onsetmany || !findQ) return;
    const sets = replaceSets(replaceRows());
    if (!sets.length) return flash?.(found.length ? "Found, but nothing a replace changes" : "Nothing found");
    clearCopied();
    const kept = found.length - sets.length;
    onsetmany(sets);
    flash?.(`Replaced in ${sets.length} cell${sets.length === 1 ? "" : "s"}${kept ? `. ${kept} can't be typed in, so ${kept === 1 ? "it's" : "they're"} as ${kept === 1 ? "it was" : "they were"}` : ""}`);
  }
  function onFindKey(e: KeyboardEvent) {
    if (e.key === "Enter" || e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      findNext(e.key === "ArrowUp" || (e.key === "Enter" && held(e, "grid-up")));
    } else if (e.key === "Escape") {
      e.preventDefault();
      e.stopPropagation();
      closeFind();
    }
  }

  /** A row line's `num` is its row number as it's shown (v0.9 E505), counted down the grid. */
  type Line = { kind: "head"; g: GGroup } | { kind: "row"; g: GGroup; r: GRow; i: number; num: number } | { kind: "empty"; g: GGroup; i: number };
  const lines = $derived.by(() => {
    const out: Line[] = [];
    let i = 0;
    let num = 1;
    if (sorts) {
      const name = (bucketName?.(by) ?? given.find((c) => c.key === by)?.label ?? "").toLowerCase();
      for (const [v, rows] of sorts) {
        const folded = shut.has(v);
        out.push({ kind: "head", g: { key: `by:${v}`, head: { label: v || `No ${name}`, sub: String(rows.length) }, folded, rows: [] } });
        if (!folded) for (const x of rows) out.push({ kind: "row", ...x, i: i++, num: num++ });
      }
      const foot = [...view].reverse().find((g) => g.empty);
      if (foot && !readonly) out.push({ kind: "empty", g: foot, i: i++ });
      return out;
    }
    for (const g of view) {
      if (g.head) out.push({ kind: "head", g });
      if (g.head && g.folded) continue;
      for (const r of g.rows) out.push({ kind: "row", g, r, i: i++, num: num++ });
      if (g.empty && !readonly) out.push({ kind: "empty", g, i: i++ });
    }
    return out;
  });
  /** The lines a cell can be picked on: rows and the empty rows, top to bottom. */
  const nav = $derived(lines.filter((l): l is Exclude<Line, { kind: "head" }> => l.kind !== "head"));
  /** The row numbers' column, as wide as its longest number and no more (ruled 30 Dec 2026, 13:58): 26 px for a few rows, 46 for thousands. */
  const numW = $derived(18 + 7 * Math.max(1, String(groups.reduce((a, g) => a + g.rows.length, 0) + 1).length));
  /**
   * Wider than its columns, the grid runs on to its box's edge (ruled 24 Dec 2026, 21:39; 30 Dec, 12:53): its columns stay
   * as wide as what's in them, and its heads and its lines go on past the last. Narrower, it scrolls sideways.
   */
  let boxW = $state(0);
  let boxH = $state(0);
  /**
   * With a lot of lines, only those in sight are drawn (`gridsight.ts`): what's above them and below is one bare line, as
   * tall as they'd be. The one the cursor's on always is, so a word being typed stays as it's scrolled out of sight.
   */
  let seenTop = $state(0);
  /** How tall a line of each kind is, off those drawn. */
  let tall = $state.raw({ head: 27, row: 27, empty: 27 });
  /** The rows more than a line high (E917), by id, as they were when last drawn: those scrolled past keep their places. */
  let high = $state.raw(new Map<string, number>());
  type Drawn = Line | { kind: "gap"; key: string; h: number };
  const tops = $derived(lines.length > MANY ? lineTops(lines, (l) => (l.kind === "row" && high.get(l.r.id)) || tall[l.kind]) : null);
  const drawn = $derived.by((): Drawn[] => {
    if (!tops) return lines;
    const out: Drawn[] = [];
    let past = 0;
    const gap = (to: number, key: string) => void (to > past && out.push({ kind: "gap", key, h: tops[to]! - tops[past]! }));
    linesDrawn(tops, seenTop, seenTop + boxH, at ? lines.indexOf(nav[at.i]!) : -1).forEach(([a, b], k) => {
      gap(a, `gap:${k}`);
      out.push(...lines.slice(a, b + 1));
      past = b + 1;
    });
    gap(lines.length, "gap:end");
    return out;
  });
  /** Scrolled, or its lines changed under it: those now in sight are drawn before it's painted. */
  function seen() {
    if (box && Math.abs(box.scrollTop - seenTop) > SPARE / 2) seenTop = box.scrollTop;
  }
  $effect(() => {
    if (!tops || !box) return;
    void drawn;
    untrack(seen);
    const of = (kind: string) => {
      const them = [...box!.querySelectorAll<HTMLElement>(`tr.${kind}`)].slice(0, 12);
      return them.length ? them.reduce((n, x) => n + x.getBoundingClientRect().height, 0) / them.length : undefined;
    };
    const was = untrack(() => tall);
    const now = { head: of("ghead") ?? was.head, row: of("row") ?? was.row, empty: of("empty") ?? was.empty };
    // Where a cell can wrap, a row's as tall as what's in it: the least of them is a line's, the rest kept each by its own.
    if (cols.some((c) => c.several)) {
      const its = [...box.querySelectorAll<HTMLElement>("tr")].flatMap((x) => (x.dataset.row === undefined ? [] : [[x.dataset.row, x.getBoundingClientRect().height] as const]));
      now.row = its.length ? Math.min(...its.map(([, h]) => h)) : was.row;
      const old = untrack(() => high);
      const seen = new Map(old);
      for (const [id, h] of its) h > now.row + 1 ? seen.set(id, h) : seen.delete(id);
      if (its.some(([id]) => Math.abs((seen.get(id) ?? 0) - (old.get(id) ?? 0)) > 0.05)) high = seen;
    }
    if (Math.max(Math.abs(now.head - was.head), Math.abs(now.row - was.row), Math.abs(now.empty - was.empty)) > 0.05) tall = now;
  });
  /** The mark's column: wider where it's named (v0.9 E473). */
  const markW = $derived(markHead ? 44 : 28);
  /** Each column as wide as what's in it (below). */
  let fits: Record<string, number> = $state({});
  /**
   * Every grid's columns start as wide as what's in them (ruled 30 Dec 2026, 12:39), and again where many rows come at once
   * (a paste, another table), never as they're typed one at a time, so nothing moves under the hand. A few rows in another's
   * list (`fitted`) keep to what's in them as it changes, and are squeezed into the room there is. One set by hand stays.
   */
  let fitFor = { rows: -1, of: "" };
  $effect(() => {
    if (!box) return;
    const n = groups.reduce((a, g) => a + g.rows.length, 0);
    const of = `${KEEP}|${given.map((c) => c.key).join()}`;
    if (fitted) void groups;
    const room = boxW - numW - markW;
    untrack(() => {
      const was = fitFor;
      fitFor = { rows: n, of };
      if (fitted) fits = squeezed(room);
      else if (of !== was.of || Math.abs(n - was.rows) > 3) fits = Object.fromEntries(given.map((c) => { const w = Math.max(c.least ?? 0, Math.min(340, fitOf(c, 40, groups))); return [c.key, n < 4 ? Math.max(w, c.w) : w]; }));
    });
  });
  /** More than there's room for: the widest give way, down to what still reads, before it has to scroll. */
  function squeezed(room: number): Record<string, number> {
    const want = cols.map((c) => fitOf(c, 34));
    for (let over = want.reduce((a, w) => a + w, 0) - room; room > 0 && over > 0; ) {
      const top = Math.max(...want);
      if (top <= 96) break;
      const at = want.flatMap((w, k) => (w === top ? [k] : []));
      const next = Math.max(96, ...want.filter((w) => w < top));
      const cut = Math.min(top - next, Math.ceil(over / at.length)) || 1;
      for (const k of at) want[k]! -= cut;
      over -= cut * at.length;
    }
    return Object.fromEntries(cols.map((c, k) => [c.key, want[k]!]));
  }
  const ownWidth = (c: GCol) => widths[c.key] ?? Math.max(c.least ?? 0, fits[c.key] ?? c.w);
  /** The columns that give (E871) have what the others leave of the room, shared where there's more than one. */
  const gave = $derived.by((): Record<string, number> => {
    const mine = cols.filter((c) => c.gives && widths[c.key] === undefined);
    if (!mine.length || !boxW) return {};
    const room = boxW - numW - markW - cols.reduce((a, c) => a + (mine.includes(c) ? 0 : ownWidth(c)), 0);
    const w = shareOut(room, mine.map((c) => ({ least: c.least ?? 120, want: c.gives === "words" ? ownWidth(c) : Infinity })));
    return Object.fromEntries(mine.map((c, i) => [c.key, w[i]!]));
  });
  const widthOf = (c: GCol): number => gave[c.key] ?? ownWidth(c);
  /** The columns to keep in sight, as asked; then how many are, where there's room past them, and how far in each one stands. */
  const keptTo = $derived((keepTo ?? freeze) ? cols.findIndex((c) => c.key === (keepTo ?? freeze)) + 1 : 0);
  const frozen = $derived(keptIn(keptTo, numW + cols.slice(0, keptTo).reduce((a, c) => a + widthOf(c), 0), boxW));
  /** Frozen up to a column from outside (the *Columns* menu), or none. */
  export function freezeTo(col: string) {
    keepTo = col;
    keepCols();
  }
  export const frozenTo = () => (keptTo ? cols[keptTo - 1]!.key : "");
  /** Scrolled sideways, what's under the frozen columns' edge is cut: a shadow says so. */
  let under = $state(false);
  const leftOf = (ci: number) => (ci < frozen ? numW + cols.slice(0, ci).reduce((a, c) => a + widthOf(c), 0) : undefined);
  /** The columns picked whole with this one, where it's one of them: a width set or fitted on one goes to them all. */
  function pickedWith(c: GCol): GCol[] {
    const whole = ranges.filter((x) => x.i0 === 0 && x.i1 === nav.length - 1);
    const has = (i: number) => whole.some((x) => i >= x.c0 && i <= x.c1);
    return has(cols.indexOf(c)) ? cols.filter((_, i) => has(i)) : [c];
  }
  /** A head's right edge dragged: the column's width; pressed twice, as wide as its longest words. */
  function dragWidth(e: PointerEvent, c: GCol) {
    e.preventDefault();
    e.stopPropagation();
    const [x, w] = [e.clientX, widthOf(c)];
    const them = pickedWith(c);
    const mv = (m: PointerEvent) => {
      if (Math.abs(m.clientX - x) < 2) return;
      const to = Math.max(40, Math.round(w + m.clientX - x));
      widths = { ...widths, ...Object.fromEntries(them.map((k) => [k.key, to])) };
    };
    const up = () => (window.removeEventListener("pointermove", mv), window.removeEventListener("pointerup", up), keepCols());
    window.addEventListener("pointermove", mv);
    window.addEventListener("pointerup", up);
  }
  /** As wide as the widest thing in it: its head with room for its buttons, its cells, its empty row's hint. */
  function fitOf(c: GCol, head = 54, over: GGroup[] = view): number {
    const g = document.createElement("canvas").getContext("2d")!;
    const family = getComputedStyle(box!).fontFamily;
    const wide = (text: string, strong = false) => ((g.font = `${strong ? 600 : 400} 12px ${family}`), g.measureText(text).width);
    const room = (x: GCell | undefined) => (x?.go ? 18 : 0) + (x?.pill ? 24 : 0) + (x?.plus ? 22 : 0) + (x?.badge ? 14 : 0) + (x?.fixed ? 15 : 0) + (x?.swatch ? 18 : 0) + 14 * (x?.depth ?? 0) + (c.drop ? 14 : 0);
    // On two lines, as wide as the wider of them, parted where that's least.
    const named = c.wrap ? Math.min(...c.label.split(" ").map((_, i, l) => Math.max(wide(l.slice(0, i + 1).join(" ")), wide(l.slice(i + 1).join(" "))))) + Math.min(head, 18) : wide(c.label) + head;
    // Of several things in a cell (E917), the widest one of them: the rest run onto the next line.
    const words = (x: GRow, its = x.cells[c.key]) => (several(c, its) ? Math.max(...its!.several!.map((y) => (typeof y === "string" ? wide(`${y},`, its!.strong) : wide(y.text) + 16))) : wide(cellText(x, c.key) || (its?.ghost ?? its?.act?.text ?? ""), its?.strong));
    const most = Math.max(named, ...over.flatMap((v) => [...v.rows.map((x) => words(x) + room(x.cells[c.key]) + 20), wide(v.empty?.ghost?.[c.key] ?? "") + 20]));
    return Math.min(600, Math.ceil(most));
  }
  /** Fitted by its head pressed twice, a column's as it starts, never one set by hand: it's fitted again next time. */
  function fitWidths(them: GCol[]) {
    const its = new Set(them.map((c) => c.key));
    fits = { ...fits, ...Object.fromEntries(them.map((c) => [c.key, fitOf(c)])) };
    widths = Object.fromEntries(Object.entries(widths).filter(([k]) => !its.has(k)));
    keepCols();
  }
  /** Every one fitted again, those set by hand let go. */
  function fitAll() {
    widths = {};
    fits = fitted ? squeezed(boxW - numW - markW) : Object.fromEntries(given.map((c) => [c.key, Math.max(c.least ?? 0, Math.min(600, fitOf(c, 40, groups)))]));
    keepCols();
  }
  const fitWidth = (c: GCol) => fitWidths(pickedWith(c));
  /** Heads dragged: over others, they're picked with it; one picked whole already, it's moved there. */
  let headDrag: { from: number; move: boolean; to: number } | null = $state(null);
  function headDown(e: PointerEvent, ci: number) {
    if (e.button !== 0 || (e.target as HTMLElement).closest("button, .grip")) return;
    const whole = ranges.some((x) => x.i0 === 0 && x.i1 === nav.length - 1 && ci >= x.c0 && ci <= x.c1) && !allPicked();
    headDrag = { from: ci, move: whole && !held(e, "grid-range"), to: ci };
    const up = () => {
      window.removeEventListener("pointerup", up);
      const d = headDrag;
      headDrag = null;
      if (!d?.move || d.to === d.from) return;
      const ks = cols.map((c) => c.key);
      const [k] = ks.splice(d.from, 1);
      ks.splice(d.to, 0, k!);
      order = ks;
      keepCols();
      anchor = { i: 0, c: d.to };
      at = { i: nav.length - 1, c: d.to };
    };
    window.addEventListener("pointerup", up);
  }
  function headOver(ci: number) {
    if (!headDrag || headDrag.to === ci) return;
    headDrag = { ...headDrag, to: ci };
    if (headDrag.move) return;
    anchor = { i: 0, c: headDrag.from };
    at = { i: nav.length - 1, c: ci };
  }
  const shownTotal = $derived(cols.reduce((a, c) => a + widthOf(c), 0));

  type Range = { i0: number; i1: number; c0: number; c1: number };
  /** The cell picked, the other corner of its range (Shift, or a drag), and the ranges picked before it with Ctrl. */
  let at = $state<{ i: number; c: number } | null>(null);
  let anchor = $state<{ i: number; c: number } | null>(null);
  let more = $state<Range[]>([]);
  const range = $derived(at ? { i0: Math.min(at.i, (anchor ?? at).i), i1: Math.max(at.i, (anchor ?? at).i), c0: Math.min(at.c, (anchor ?? at).c), c1: Math.max(at.c, (anchor ?? at).c) } : null);
  const ranges = $derived(range ? [...more, range] : more);
  const inRange = (i: number, c: number) => ranges.some((r) => i >= r.i0 && i <= r.i1 && c >= r.c0 && c <= r.c1);
  let box: HTMLDivElement | undefined = $state();
  let dragging = false;
  /** Rows picked by dragging down their numbers. */
  let lineDrag = false;
  function lineTo(i: number) {
    at = { i, c: cols.length - 1 };
  }
  /** The rows last copied whole, and what they were copied as: pasted, they're rows and not cells. */
  let wholeCopy: { text: string; rows: GRow[] } | null = null;
  /** What was last copied here: pasted back, it's these cells again and not a spreadsheet's. */
  let lastCopy = "";
  const evenly = (t: string) => t.replace(/\r\n?/g, "\n").trimEnd();

  /**
   * A cell being edited: what's typed, the drop-down's choice lit, whether anything's been typed since it opened, and the
   * rows of its column picked with it that take what's set (v0.9 E467), where there are others. `stay`, Enter stays on it.
   */
  let edit = $state<{ i: number; c: number; value: string; hi: number; typed: boolean; quick?: boolean; many?: GRow[]; stay?: boolean } | null>(null);
  let input: HTMLInputElement | undefined = $state();

  function canEdit(l: Line | undefined, c: string | undefined): boolean {
    if (readonly || !l || !c || l.kind === "head") return false;
    if (l.kind === "empty") return c in (l.g.empty?.cols ?? {});
    return editable(l.r, c);
  }
  /** The drop-down's choices for the cell being edited, filtered by what's typed. */
  const drop = $derived.by((): GChoices | undefined => {
    if (!edit) return undefined;
    const l = nav[edit.i];
    const c = cols[edit.c]?.key;
    if (!l || l.kind === "head" as string || !c) return undefined;
    const got = l.kind === "row" ? choices?.(l.r, c) : l.kind === "empty" ? emptyChoices?.(c) : undefined;
    if (!got) return undefined;
    const t = edit.typed ? edit.value.trim().toLowerCase() : "";
    // Set for several picked: its head says so (mock-up 12's *Device, for the 4 cells picked*).
    const head = edit.many ? `${cols[edit.c]!.label}, for the ${edit.many.length} cells picked` : got.head;
    // Two devices of one name, a set shared and the usual one: what's picked is its words, so each is there once.
    const list = onceEach(got.list, (o) => o.text);
    return { ...got, ...(head ? { head } : {}), list: t ? list.filter((o) => o.text.toLowerCase().includes(t)) : list };
  });

  function pick(i: number, c: number, extend = false, add = false) {
    if (add && range) more = [...more, range];
    else if (!add && !extend) more = [];
    if (extend) anchor = anchor ?? at ?? { i, c };
    else anchor = null;
    at = { i: Math.max(0, Math.min(nav.length - 1, i)), c: Math.max(0, Math.min(cols.length - 1, c)) };
    void tick().then(inView);
  }
  /**
   * The cell picked brought into view by scrolling the grid alone (v0.9 E477: a wide kind's columns scroll sideways), clear
   * of its heads and its row number; `scrollIntoView` scrolled the window round it too.
   */
  function inView() {
    const cell = box?.querySelector(".cell.at") as HTMLElement | null;
    if (!box || !cell) return;
    const b = box.getBoundingClientRect();
    const c = cell.getBoundingClientRect();
    const head = box.querySelector("thead")?.getBoundingClientRect().height ?? 0;
    if (c.top < b.top + head) box.scrollTop -= b.top + head - c.top;
    else if (c.bottom > b.bottom) box.scrollTop += c.bottom - b.bottom;
    // Clear of the columns kept in sight.
    const kept = numW + cols.slice(0, frozen).reduce((a, x) => a + widthOf(x), 0);
    if (at && at.c < frozen) return;
    if (c.left < b.left + kept) box.scrollLeft -= b.left + kept - c.left;
    else if (c.right > b.right) box.scrollLeft += c.right - b.right;
  }
  /** A row's number and a column's head lit where what's picked is in them (v0.9 E505), as a spreadsheet's are. */
  const rowLit = (i: number) => ranges.some((r) => i >= r.i0 && i <= r.i1);
  const colLit = (c: number) => ranges.some((r) => c >= r.c0 && c <= r.c1);
  /**
   * A row's number clicked picks the row, and a column's head the column (v0.9 E505): Shift and a click stretches to it,
   * Ctrl and a click adds it, as a cell's do.
   */
  function pickLine(i: number, e: MouseEvent) {
    if (!nav.length || !cols.length) return;
    const ext = held(e, "grid-range");
    const add = held(e, "grid-add");
    if (add && range) more = [...more, range];
    else if (!add && !ext) more = [];
    const from = ext && anchor ? anchor.i : ext && at ? at.i : i;
    anchor = { i: from, c: 0 };
    at = { i, c: cols.length - 1 };
    box?.focus({ preventScroll: true });
  }
  /** Whole rows being dragged to another place (E774): the row they'd go before, by its line; `end` after the last. */
  let rowMove = $state<{ y: number; moved: boolean; to: number | "end" } | null>(null);
  function startRows(i: number, e: PointerEvent) {
    if (e.button !== 0) return;
    e.preventDefault();
    const whole = !!range && range.c0 === 0 && range.c1 === cols.length - 1 && rowLit(i);
    if (!onmoverows || readonly || sortCol || !whole || held(e, "grid-range") || held(e, "grid-add")) {
      pickLine(i, e);
      lineDrag = true;
      return;
    }
    rowMove = { y: e.clientY, moved: false, to: i };
    const move = (ev: PointerEvent) => {
      if (!rowMove) return;
      if (!rowMove.moved && Math.abs(ev.clientY - rowMove.y) < 5) return;
      const tr = document.elementFromPoint(ev.clientX, ev.clientY)?.closest<HTMLElement>("tr[data-line]");
      const b = tr?.getBoundingClientRect();
      const on = tr ? Number(tr.dataset.line) : undefined;
      if (on === undefined || !b) return void (rowMove = { ...rowMove, moved: true });
      const next = ev.clientY < b.top + b.height / 2 ? on : on + 1;
      rowMove = { ...rowMove, moved: true, to: nav[next]?.kind === "row" ? next : "end" };
    };
    const up = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      const m = rowMove;
      rowMove = null;
      if (!m?.moved) return pickLine(i, e);
      const l = m.to === "end" ? undefined : nav[m.to];
      onmoverows?.(picked().rows.map((x) => x.row), l?.kind === "row" ? l.r : null);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
  }
  function pickColumn(c: number, e: MouseEvent) {
    if (!nav.length || !cols.length) return;
    const ext = held(e, "grid-range");
    const add = held(e, "grid-add");
    if (add && range) more = [...more, range];
    else if (!add && !ext) more = [];
    const from = ext && anchor ? anchor.c : ext && at ? at.c : c;
    anchor = { i: 0, c: from };
    at = { i: nav.length - 1, c };
    box?.focus({ preventScroll: true });
  }
  /** The empty row at the foot, a column of it, ready to type in. */
  export function toEmpty(col: string) {
    const i = nav.map((l) => l.kind).lastIndexOf("empty");
    const c = cols.findIndex((x) => x.key === col);
    if (i < 0 || c < 0) return;
    pick(i, c);
    void tick().then(() => startEdit());
  }
  /** Its columns as they stand, left to right. */
  export const columns = () => cols.map((c) => c.key);
  /** Its rows as they stand now, sorted, grouped and filtered: To draw places them one after another (v0.9 E818). */
  export const inOrder = () => nav.flatMap((l) => (l.kind === "row" ? [l.r.id] : []));
  /** The columns' own filters let go. */
  export function clearFilters() {
    filters = {};
    part = {};
  }
  /** A cell picked from outside by its row and column, brought into view, the keyboard left where it is. */
  export function pickCell(id: string, col: string) {
    const i = nav.findIndex((l) => l.kind === "row" && l.r.id === id);
    const c = cols.findIndex((x) => x.key === col);
    if (i >= 0 && c >= 0 && !(at?.i === i && at.c === c && !anchor && !more.length)) pick(i, c);
  }
  /**
   * What's picked next is of the lines as they are now: a group just opened over a row, or a filter just let go, has moved
   * them, so a pick isn't to be found again from where the old lines were (it landed on the empty row, or on none).
   */
  const ofLinesNow = () => void (lastIds = nav.map(lineId));
  /** The keyboard given to it, as its window opens on a cell that's picked. */
  export const takeKeys = () => focusGrid();
  /** A row picked by its id from outside the grid (a part picked by Check's *Show*, v0.9 E473): its first cell, in view. */
  export function pickRow(id: string, sameCol = false) {
    unhide([id]);
    openOver([id]);
    const i = nav.findIndex((l) => l.kind === "row" && l.r.id === id);
    if (i < 0) return;
    ofLinesNow();
    pick(i, sameCol ? (at?.c ?? 0) : 0);
  }
  /**
   * Rows picked by their ids from outside the grid (Parts' *Like these*, v0.9 E473): each row whole, rows next to each
   * other one range, as a drag down them would, the rest as Ctrl and a drag adds them.
   */
  export function pickRows(ids: string[]) {
    unhide(ids);
    openOver(ids);
    const want = new Set(ids);
    const rs: Range[] = [];
    nav.forEach((l, i) => {
      if (l.kind !== "row" || !want.has(l.r.id)) return;
      const last = rs[rs.length - 1];
      if (last && last.i1 === i - 1) last.i1 = i;
      else rs.push({ i0: i, i1: i, c0: 0, c1: cols.length - 1 });
    });
    const end = rs.pop();
    if (!end) return;
    ofLinesNow();
    more = rs;
    anchor = { i: end.i0, c: 0 };
    at = { i: end.i1, c: cols.length - 1 };
    void tick().then(inView);
  }
  /** How many rows are picked whole, where they can be deleted: Delete takes them, and its menu and foot say so. */
  const rowsPicked = $derived(!readonly && ondeleterows && ranges.length && ranges.every((r) => r.c0 === 0 && r.c1 === cols.length - 1) ? nav.filter((l, i) => l.kind === "row" && ranges.some((r) => i >= r.i0 && i <= r.i1)).length : 0);
  /**
   * Rows deleted, and the row above them picked, whole where they were (ruled 30 Dec 2026, 12:54), so Delete again takes
   * the next one up: the one under them where there's none above, nothing where they weren't let go.
   */
  export function dropRows(ids: string[]) {
    const gone = new Set(ids);
    const them = nav.flatMap((l, i) => (l.kind === "row" && gone.has(l.r.id) ? [{ i, r: l.r }] : []));
    if (!ondeleterows || !them.length) return;
    const left = (k: number) => { const l = nav[k]; return l?.kind === "row" && !gone.has(l.r.id) ? l.r.id : ""; };
    let to = "";
    for (let k = them[0]!.i - 1; k >= 0 && !to; k--) to = left(k);
    for (let k = them[them.length - 1]!.i + 1; k < nav.length && !to; k++) to = left(k);
    const c = at?.c ?? 0;
    const whole = !!range && range.c0 === 0 && range.c1 === cols.length - 1;
    ondeleterows(them.map((x) => x.r));
    void tick().then(() => {
      if (nav.some((l) => l.kind === "row" && gone.has(l.r.id))) return;
      const i = nav.findIndex((l) => l.kind === "row" && l.r.id === to);
      if (i < 0) return;
      more = [];
      anchor = whole ? { i, c: 0 } : null;
      at = { i, c: whole ? cols.length - 1 : c };
      box?.focus({ preventScroll: true });
      void tick().then(inView);
    });
  }
  /**
   * The pick stays on its rows as the lines change (v0.9 E473: Parts' right section is the row picked): a group folded or
   * opened above it, a sort, a row given a device that moves it. Its rows are found again by their ids; one gone (folded
   * away, deleted) lets the pick go, rather than landing on whatever row has its place now.
   */
  const lineId = (l: Line) => (l.kind === "row" ? `r:${l.r.id}` : l.kind === "empty" ? `e:${l.g.key}` : "");
  let lastIds: string[] = [];
  $effect.pre(() => {
    const ids = nav.map(lineId);
    untrack(() => {
      const was = lastIds;
      lastIds = ids;
      if (!was.length || (was.length === ids.length && was.every((x, k) => x === ids[k]))) return;
      // A line in its place still, under a new id (a point renamed, or a plant's first one made), is the same line.
      const to = (i: number) => {
        const k = ids.indexOf(was[i] ?? "\u0000");
        return k < 0 && was.length === ids.length && !was.includes(ids[i]!) ? i : k;
      };
      if (edit) {
        const i = to(edit.i);
        edit = i < 0 ? null : { ...edit, i };
      }
      if (!at) return;
      const i = to(at.i);
      if (i < 0) {
        at = null;
        anchor = null;
        more = [];
        return;
      }
      at = { ...at, i };
      if (anchor) {
        const a = to(anchor.i);
        anchor = a < 0 ? null : { ...anchor, i: a };
      }
      more = more.flatMap((r) => {
        const i0 = to(r.i0);
        const i1 = to(r.i1);
        return i0 < 0 || i1 < 0 ? [] : [{ ...r, i0: Math.min(i0, i1), i1: Math.max(i0, i1) }];
      });
    });
  });
  /** Every cell picked, as Ctrl+A would in a spreadsheet: its corner, and Ctrl+A in it (v0.9 E508; the Table's *Pick all* before, E425). */
  export function pickAll() {
    if (!nav.length) return;
    more = [];
    anchor = { i: 0, c: 0 };
    at = { i: nav.length - 1, c: cols.length - 1 };
  }
  /**
   * Its heads kept at the top of what's seen, whatever scrolls it (v0.9 E591, ruled 06:57): sticky in its own box as
   * before, and where a window scrolls the grid whole (the grid as tall as its rows, its own box not scrolling), moved
   * down by as much of the grid as has gone above the top of what's seen, never past its last row.
   */
  let headY = $state(0);
  $effect(() => {
    const el = box;
    if (!el) return;
    const place = () => {
      const thead = el.querySelector("thead");
      if (!thead) return;
      let top = 0;
      for (let p = el.parentElement; p; p = p.parentElement) {
        const st = getComputedStyle(p);
        if (/(auto|scroll|overlay)/.test(st.overflowY) && p.scrollHeight > p.clientHeight + 1) top = Math.max(top, p.getBoundingClientRect().top);
      }
      const r = el.getBoundingClientRect();
      const h = thead.getBoundingClientRect().height;
      const y = Math.round(Math.max(0, Math.min(top - r.top, r.height - 2 * h)));
      if (y !== headY) headY = y;
    };
    place();
    window.addEventListener("scroll", place, true);
    window.addEventListener("resize", place);
    return () => {
      window.removeEventListener("scroll", place, true);
      window.removeEventListener("resize", place);
    };
  });
  /** Everything shown picked (v0.9 E588): one range from the first cell to the last, as the corner or Ctrl+A picks it. */
  function allPicked(): boolean {
    return !!nav.length && !more.length && !!anchor && !!at && ((anchor.i === 0 && anchor.c === 0 && at.i === nav.length - 1 && at.c === cols.length - 1) || (at.i === 0 && at.c === 0 && anchor.i === nav.length - 1 && anchor.c === cols.length - 1));
  }
  /** Nothing picked (v0.9 E588): the corner clicked with everything picked. */
  function pickNone() {
    more = [];
    anchor = null;
    at = null;
  }
  function focusGrid() {
    void tick().then(() => box?.focus({ preventScroll: true }));
  }
  /** What's typed with several of a column picked is its rows', wherever the pick ends: the cursor on the first that takes it. */
  function toRows() {
    const was = at?.i;
    const c = at ? cols[at.c]?.key : undefined;
    ({ at, anchor } = ontoTaking(at, anchor, (i) => nav[i]?.kind === "row" && canEdit(nav[i], c)));
    if (at?.i !== was) void tick().then(inView);
  }
  /** The picked cell is a tick box (v0.9 E537). */
  function tickAt(): boolean {
    const l = at ? nav[at.i] : undefined;
    const c = at ? cols[at.c]?.key : undefined;
    return !!l && l.kind === "row" && !!c && l.r.cells[c]?.tick !== undefined;
  }
  /**
   * The picked tick box set to the other (v0.9 E537), and every tick box picked in its column with it, to the same: as
   * one change, through the owner's `oncommit` or `oncommitmany`, *Yes* or *No*.
   */
  function flipTick(): boolean {
    if (!at || readonly || !tickAt()) return false;
    const l = nav[at.i] as Extract<Line, { kind: "row" }>;
    const c = cols[at.c]!.key;
    if (!canEdit(l, c)) return false;
    const value = l.r.cells[c]!.tick ? "No" : "Yes";
    const col = at.c;
    const many = nav.filter((x, i): x is Extract<Line, { kind: "row" }> => x.kind === "row" && ranges.some((r) => i >= r.i0 && i <= r.i1 && col >= r.c0 && col <= r.c1) && editable(x.r, c) && x.r.cells[c]?.tick !== undefined).map((x) => x.r);
    clearCopied();
    if (many.length > 1 && oncommitmany) oncommitmany(many, c, value);
    else oncommit?.(l.r, c, value);
    return true;
  }
  /** A click on a tick box (v0.9 E537; on its span since v0.9 E679): its cell picked, as a press picks it, then ticked or unticked. */
  function tickClick(e: MouseEvent, i: number, c: number) {
    e.preventDefault();
    e.stopPropagation();
    if (!at || at.i !== i || at.c !== c) pick(i, c);
    flipTick();
    focusGrid();
  }
  /** The Values window open for a cell's value of several (v0.9 E568), and a key typed into the cell that opened it. */
  let valuesAt: { fields: HeldFields; start?: string } | null = $state(null);
  /** A list that takes only its own values: its first match lit as it's typed, taken by Enter. */
  const strictFirst = (l: Line | undefined, c: string, typed: string) => {
    if (!l || !typed.trim()) return false;
    const got = l.kind === "row" ? choices?.(l.r, c) : emptyChoices?.(c);
    return !!got?.strict && got.list.some((o) => o.text.toLowerCase().includes(typed.trim().toLowerCase()));
  };
  /** The cell of a row, opened to type in (a row just put in). `stay`: Enter keeps what's typed and stays on it, its page beside it to be filled in next (E868). */
  export function editAt(id: string, col: string, stay = false) {
    const i = nav.findIndex((l) => l.kind === "row" && l.r.id === id);
    const c = cols.findIndex((x) => x.key === col);
    if (i < 0 || c < 0) return;
    pick(i, c);
    void tick().then(async () => {
      await startEdit();
      if (stay && edit) edit = { ...edit, stay };
    });
  }
  /** A cell that's another's to change, tried: what says so, under it, till the cursor moves on. */
  let lockAt = $state("");
  const lockKey = $derived(at ? `${at.i}:${at.c}` : "");
  function tellLock() {
    const l = at ? nav[at.i] : undefined;
    if (!readonly && l?.kind === "row" && l.r.cells[cols[at!.c]!.key]?.lock) lockAt = lockKey;
  }
  $effect(() => {
    if (lockAt && lockAt !== lockKey) lockAt = "";
  });
  async function startEdit(first?: string) {
    if (!at) return;
    // A tick box isn't typed in (v0.9 E537): Enter, F2 or a double-click ticks or unticks it.
    if (tickAt()) return void flipTick();
    const l = nav[at.i];
    const c = cols[at.c]?.key;
    if (!canEdit(l, c)) return tellLock();
    // A value of several opens its Values window (v0.9 E568), a key typed standing in its first box.
    const several = l?.kind === "row" ? l.r.cells[c!]?.fields : undefined;
    if (several) {
      valuesAt = { fields: several, ...(first !== undefined ? { start: first } : {}) };
      return;
    }
    const now = l && l.kind === "row" ? (l.r.cells[c!]?.editValue ?? l.r.cells[c!]?.text ?? "") : "";
    // Several of its column picked (v0.9 E467): they stay picked, and take what's set; else the edit is its cell's alone.
    const col = at.c;
    const many = oncommitmany && l?.kind === "row" ? nav.filter((x, i): x is Extract<Line, { kind: "row" }> => x.kind === "row" && ranges.some((r) => i >= r.i0 && i <= r.i1 && col >= r.c0 && col <= r.c1) && editable(x.r, c!)).map((x) => x.r) : [];
    if (many.length < 2) {
      anchor = null;
      more = [];
    }
    edit = { i: at.i, c: at.c, value: first ?? now, hi: first !== undefined && strictFirst(l, c!, first) ? 0 : -1, typed: first !== undefined, quick: first !== undefined, ...(many.length > 1 ? { many } : {}) };
    await tick();
    input?.focus({ preventScroll: true });
    if (first === undefined) input?.select();
  }
  /** Pick a row again by its id after a change that may move it, in the same column. */
  async function repick(id: string | void, c: number, from: number, move: Move, made = false) {
    await tick();
    const k = id ? nav.findIndex((l) => l.kind === "row" && l.r.id === id) : from;
    if (k < 0) return;
    // Enter after Tabs goes back under where they began, as a spreadsheet's does; a new row's Enter, the empty row again.
    if (move === "down" || move === "up") {
      const to = move === "down" ? k + 1 : k - 1;
      const col = tabFrom ?? c;
      tabFrom = null;
      return pick(to >= nav.length || to < 0 ? k : to, made && move === "down" ? c : col);
    }
    if (move) tabFrom ??= c;
    else tabFrom = null;
    pick(k, c + (move === "right" ? 1 : move === "left" ? -1 : 0));
  }
  type Move = "down" | "up" | "right" | "left" | "";
  let tabFrom: number | null = null;
  function commit(value: string, move: Move = "") {
    if (!edit) return;
    const e = edit;
    edit = null;
    // An edit lets the copied cells' ring go (v0.9 E502).
    clearCopied();
    const l = nav[e.i];
    const c = cols[e.c]?.key;
    if (!l || !c) return focusGrid();
    // A value set for several picked goes to them all, and they stay picked (v0.9 E467).
    if (e.many && l.kind === "row") {
      oncommitmany?.(e.many, c, value);
      return focusGrid();
    }
    if (l.kind === "row") void repick(oncommit?.(l.r, c, value), e.c, e.i, move);
    else if (l.kind === "empty" && value.trim()) void repick(onempty?.(l.g, c, value), e.c, e.i, move, true);
    else if (move) void repick(undefined, e.c, e.i, move);
    focusGrid();
  }
  function cancel() {
    edit = null;
    focusGrid();
  }
  function onInputKey(e: KeyboardEvent) {
    if (!edit) return;
    const list = drop?.list ?? [];
    const n = list.length + (drop?.extra ? 1 : 0);
    if (edit.quick && (e.key === "ArrowLeft" || e.key === "ArrowRight" || (!n && (e.key === "ArrowUp" || e.key === "ArrowDown")))) {
      // Typed straight into the cell, an arrow keeps it and moves; opened with Enter or F2, it moves the caret.
      e.preventDefault();
      return commit(edit.hi >= 0 && edit.hi < list.length ? list[edit.hi]!.text : edit.value, ({ ArrowLeft: "left", ArrowRight: "right", ArrowUp: "up", ArrowDown: "down" } as const)[e.key as "ArrowLeft"]);
    }
    if (e.key === "ArrowDown" && n) {
      e.preventDefault();
      edit = { ...edit, hi: (edit.hi + 1) % n };
    } else if (e.key === "ArrowUp" && n) {
      e.preventDefault();
      edit = { ...edit, hi: edit.hi <= 0 ? n - 1 : edit.hi - 1 };
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (edit.hi >= 0 && edit.hi === list.length && drop?.extra) return runExtra();
      commit(edit.hi >= 0 ? list[edit.hi]!.text : edit.value, edit.stay ? "" : held(e, "grid-up") ? "up" : "down");
    } else if (e.key === "Tab") {
      e.preventDefault();
      commit(edit.hi >= 0 && edit.hi < list.length ? list[edit.hi]!.text : edit.value, held(e, "grid-back") ? "left" : "right");
    } else if (e.key === "Escape") {
      e.preventDefault();
      e.stopPropagation();
      cancel();
    }
  }
  function runExtra() {
    const x = drop?.extra;
    edit = null;
    x?.run();
  }

  /** What the row you're on is one of several rows of (E885). */
  const kin = $derived.by(() => {
    const l = at ? nav[at.i] : undefined;
    return l?.kind === "row" && l.r.of ? kinOf(nav.flatMap((x) => (x.kind === "row" ? [x.r] : [])), l.r) : undefined;
  });
  /** What's picked, for a copy: the rows in any range (never a heading or an empty row), the columns in any. */
  function picked(): GPick {
    if (!ranges.length) return { rows: [], cols: [] };
    const rows = nav.filter((l, i): l is Extract<Line, { kind: "row" }> => l.kind === "row" && ranges.some((r) => i >= r.i0 && i <= r.i1));
    const cs = cols.filter((_, k) => ranges.some((r) => k >= r.c0 && k <= r.c1)).map((c) => c.key);
    return { rows: rows.map((l) => ({ row: l.r, group: l.g })), cols: cs };
  }
  // Said only when what's picked changes (v0.9 E473): what its owner reads as it's told isn't followed too, or a change
  // the owner makes (Parts' *Like these*) would say the old pick again and undo itself.
  $effect(() => {
    void ranges;
    void nav;
    const p = picked();
    untrack(() => onpick?.(p));
  });
  const plainCopy = (p: GPick) => p.rows.map((x) => p.cols.map((c) => asCell(x.row.cells[c]?.text ?? "")).join("\t")).join("\n");
  /**
   * What's copied, marked in the grid till it's pasted (v0.9 E502, as drafted): ringed with a moving dashed line in the
   * grid's accent till Esc, an edit or the next copy; a paste leaves it, so it can be pasted again. Held by row and column,
   * so it follows its cells as the rows are sorted or filtered.
   */
  let copiedCells: Set<string> = $state(new Set());
  let cutOf: { text: string; cells: Set<string>; sets: { row: GRow; col: string; value: string }[] } | null = $state(null);
  let pointer: { x: number; y: number } | null = null;
  const cellKey = (row: string, col: string) => `${row}\u0000${col}`;
  function markCopied(p: GPick) {
    copiedCells = new Set(p.rows.flatMap((x) => p.cols.map((c) => cellKey(x.row.id, c))));
  }
  const clearCopied = () => {
    if (copiedCells.size) copiedCells = new Set();
  };
  /** A copied cell's edges on the ring: where its neighbour isn't copied. */
  function copiedEdges(i: number, ci: number): string {
    const l = nav[i];
    const c = cols[ci];
    if (!l || l.kind !== "row" || !c || !copiedCells.has(cellKey(l.r.id, c.key))) return "";
    const has = (j: number, cj: number) => {
      const x = nav[j];
      const y = cols[cj];
      return !!x && x.kind === "row" && !!y && copiedCells.has(cellKey(x.r.id, y.key));
    };
    return ["copied", has(i - 1, ci) ? "" : "ct", has(i + 1, ci) ? "" : "cb", has(i, ci - 1) ? "" : "cl", has(i, ci + 1) ? "" : "cr"].filter(Boolean).join(" ");
  }
  /** Whole columns picked, by their heads, the corner or Ctrl+A: their names go with them (ruled 30 Dec 2026, 12:56). */
  const byColumns = () => nav.length > 1 && ranges.length > 0 && ranges.every((r) => r.i0 === 0 && r.i1 === nav.length - 1);
  /** What's picked as text, its columns' names first; those of a copy that says them itself never twice. */
  function headedText(p: GPick): string {
    const text = (copy ?? plainCopy)(p);
    const names = p.cols.map((k) => cols.find((c) => c.key === k)!.label);
    const first = text.split("\n", 1)[0]!;
    if (first === names.join("\t")) return text;
    // Copied across systems, Equipment's lines have their system before the rest.
    return [[...(first.split("\t").length > names.length ? ["System"] : []), ...names].join("\t"), text].join("\n");
  }
  const active = () => !!box && !edit && box === document.activeElement;
  /** The menu's *Copy with headings* is this copy, whatever's picked. */
  let withHeads = false;
  $effect(() => {
    const onCopy = (e: ClipboardEvent) => {
      if (!active()) return;
      cutOf = null;
      const p = picked();
      if (!p.rows.length) return;
      const asked = (withHeads || byColumns()) && e.type !== "cut";
      const text = asked ? headedText(p) : (copy ?? plainCopy)(p);
      holdCopy(text);
      // What it is, for the grid it's pasted in, in this window or another project's: an owner's own copy can have its
      // names first (a schedule's), or its system before the rest (Equipment's, across systems).
      const names = p.cols.map((k) => cols.find((c) => c.key === k)!.label);
      const first = text.split("\n", 1)[0]!.split("\t");
      const heads = asked || first.slice(-names.length).join("\t") === names.join("\t");
      const whole = p.cols.length === cols.length;
      holdCells(text, { grid: KIND, cols: first.length > names.length ? ["system", ...p.cols] : p.cols, ...(whole ? { whole } : {}), ...(heads ? { heads } : {}) });
      putCells(e.clipboardData, text);
      e.preventDefault();
      markCopied(p);
      lastCopy = evenly(text);
      wholeCopy = whole ? { text: evenly(text), rows: p.rows.map((x) => x.row) } : null;
      flash?.(copied ? copied(p.rows.length, p.rows.length * p.cols.length) : `Copied ${p.rows.length} row${p.rows.length === 1 ? "" : "s"}${p.cols.length === cols.length ? "" : `, ${p.cols.length} column${p.cols.length === 1 ? "" : "s"}`}${heads ? ", with their headings" : ""}`);
    };
    const onPaste = (e: ClipboardEvent) => {
      if (!active() || (!onpaste && !severalAt())) return;
      const text = e.clipboardData?.getData("text/plain") ?? "";
      if (!text.trim()) return;
      e.preventDefault();
      pasteText(text);
    };
    // Cut: copied, and dimmed till it's pasted, which moves it.
    const onCut = (e: ClipboardEvent) => {
      if (!active() || readonly || !onpaste) return;
      const p = picked();
      onCopy(e);
      if (!p.rows.length) return;
      // Whole rows are moved by it only where their order is theirs to have.
      if (p.cols.length === cols.length && !onmoverows && !cutrows) return flash?.(onmove ? "Copied, not cut: Alt+↑ and Alt+↓ move rows here" : "Copied, not cut: rows aren't moved here");
      cutOf = { text: evenly(e.clipboardData?.getData("text/plain") ?? ""), cells: new Set(p.rows.flatMap((x) => p.cols.map((c) => cellKey(x.row.id, c)))), sets: p.rows.flatMap((x) => p.cols.flatMap((col) => { const v = clearTo(x.row, col); return v === null ? [] : [{ row: x.row, col, value: v }]; })) };
      flash?.(p.cols.length === cols.length ? "Cut: paste on a row to move it above" : "Cut: paste to move it");
    };
    const up = () => {
      if (filling) endFill();
      dragging = lineDrag = false;
    };
    const near = (e: PointerEvent) => (pointer = { x: e.clientX, y: e.clientY });
    // A drag past the grid's edge scrolls it, picking on.
    const crawl = setInterval(() => {
      if (!box || !pointer || !(dragging || lineDrag || filling)) return;
      const b = box.getBoundingClientRect();
      const dy = pointer.y > b.bottom - 14 ? 26 : pointer.y < b.top + 34 ? -26 : 0;
      const dx = !lineDrag && !filling && pointer.x > b.right - 14 ? 30 : !lineDrag && !filling && pointer.x < b.left + 50 ? -30 : 0;
      if (!dx && !dy) return;
      box.scrollBy(dx, dy);
      const td = document.elementFromPoint(Math.max(b.left + 60, Math.min(b.right - 24, pointer.x)), Math.max(b.top + 40, Math.min(b.bottom - 20, pointer.y)))?.closest("td.cell") as HTMLElement | null;
      if (td?.dataset.i) enter(Number(td.dataset.i), Number(td.dataset.c));
    }, 60);
    window.addEventListener("pointermove", near);
    document.addEventListener("cut", onCut);
    document.addEventListener("copy", onCopy);
    document.addEventListener("paste", onPaste);
    window.addEventListener("pointerup", up);
    return () => {
      document.removeEventListener("copy", onCopy);
      document.removeEventListener("paste", onPaste);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointermove", near);
      document.removeEventListener("cut", onCut);
      clearInterval(crawl);
    };
  });

  /**
   * A cell's drop-down kept inside its grid (v0.9 E656, ruled 23:58): one that would run past the grid's right edge opens
   * leftward, its right edge on the cell's; past its foot, upward, where there's room above.
   */
  function fitDrop(node: HTMLElement) {
    const cell = node.closest("td");
    if (!cell) return;
    // Over the window, not in the grid's own box: a grid of a few rows (a device's points) has no room for it.
    node.style.position = "fixed";
    const place = () => {
      const r = cell.getBoundingClientRect();
      node.style.minWidth = `${r.width}px`;
      node.style.left = "0px";
      node.style.top = "0px";
      const n = node.getBoundingClientRect();
      const up = r.bottom + n.height > window.innerHeight - 6 && r.top > n.height;
      node.style.left = `${Math.max(4, Math.min(r.left, window.innerWidth - n.width - 6)) - n.left}px`;
      node.style.top = `${(up ? r.top - n.height : r.bottom) - n.top}px`;
    };
    place();
    const moved = (e: Event) => e.target !== node && place();
    window.addEventListener("scroll", moved, true);
    window.addEventListener("resize", place);
    return { update: place, destroy: () => (window.removeEventListener("scroll", moved, true), window.removeEventListener("resize", place)) };
  }
  /** The value of several picked, one cell alone (v0.9 E568). */
  function severalAt(): HeldFields | undefined {
    if (!at || readonly) return undefined;
    const p = picked();
    if (p.rows.length !== 1 || p.cols.length !== 1) return undefined;
    const l = nav[at.i];
    return l?.kind === "row" && editable(l.r, cols[at.c]!.key) ? l.r.cells[cols[at.c]!.key]?.fields : undefined;
  }
  /**
   * Cells pasted into a value of several (v0.9 E568, ruled 07:06 and 07:22): its fields filled in order from them, down or
   * across, each checked as its window checks it, and saved as one change; anything else refused, saying why.
   */
  function pasteSeveral(f: HeldFields, text: string) {
    const got = readCells(f, splitCells(text));
    if (typeof got === "string") return flash?.(got);
    clearCopied();
    f.save(got);
    flash?.(`Pasted into ${f.title}: ${f.join(got)}`);
  }
  /** Text pasted at the cell picked, as Ctrl+V pastes it: its owner's; a value of several takes it itself (v0.9 E568). */
  function pasteText(text: string) {
    const several = severalAt();
    if (several) return pasteSeveral(several, withoutHeads(text));
    if (!onpaste) return;
    const l = at ? nav[at.i] : undefined;
    const g = l?.g ?? groups[groups.length - 1];
    if (!g) return;
    const p = picked();
    const own = evenly(text);
    const cut = cutOf?.text === own ? cutOf.sets : undefined;
    const whole = wholeCopy?.text === own ? wholeCopy.rows : undefined;
    cutOf = null;
    if (cut) clearCopied();
    // Whole rows cut are moved: above the one they're pasted on, or to the end.
    // From the first of what's picked: the cursor's on its end, where it was dragged to.
    const row = p.rows[0]?.row ?? (l?.kind === "row" ? l.r : undefined);
    if (cut && whole && onmoverows) return sortCol ? flash?.("Sorted: clear the sort to move rows") : onmoverows(whole, row ?? null);
    const col = p.cols[0] ?? cols[at?.c ?? 0]!.key;
    onpaste(withoutHeads(text), {
      ...(cut ? { cut } : {}),
      ...(lastCopy && lastCopy === own ? { own: true } : {}),
      ...(row ? { row } : {}),
      group: g,
      col,
      picked: p,
      ...(whole ? { whole } : {}),
      shown: nav.flatMap((x) => (x.kind === "row" ? [x.r] : [])),
      columns: cols.map((c) => c.key),
      read: readPaste(text, KIND, every ?? given, cols.map((c) => c.key), { col, empty: !row, grows: groups.some((x) => !!x.empty) }, cellsCopied(text)),
    });
  }
  /**
   * Cells pasted in the empty row's box with nothing typed in it yet are rows, as on the row itself: a window with nothing in
   * its grid opens with that box ready to type in. Words are typed, as in any box.
   */
  function pasteInBox(e: ClipboardEvent) {
    const text = e.clipboardData?.getData("text/plain") ?? "";
    if (!edit || edit.value.trim() || !onpaste || !/[\t\n]/.test(text.trim())) return;
    e.preventDefault();
    e.stopPropagation();
    edit = null;
    box?.focus({ preventScroll: true });
    pasteText(text);
  }

  /**
   * A right-click menu in the grid (v0.9 E528, ruled 21:45), each item with its key: *Copy*, *Paste*, *Clear* (where it
   * can be cleared), *Sort A to Z* and *Z to A* by this column, *Filter to this value*, *Find…*, *Go to it ↗* (where its row
   * goes to a part), and its owner's (the Table's and Parts' *Fix tag* and *Unfix*); *Fill series* where several cells are
   * picked under a first one ending in a figure (v0.9 E504). A read-only grid's: *Copy*, *Sort* and *Filter*. A cell not
   * picked is picked by the right-click first, as a spreadsheet's.
   */
  let menuAt: { x: number; y: number; i: number; c: number; on: "cell" | "row" | "col" | "empty" } | null = $state(null);
  /** On a row's number, the whole row's; on a column's head, the column's: each picked first where it isn't. */
  function onRowMenu(e: MouseEvent, i: number) {
    e.preventDefault();
    if (edit) commit(edit.value);
    if (!ranges.some((r) => i >= r.i0 && i <= r.i1 && r.c0 === 0 && r.c1 === cols.length - 1)) ((more = []), (anchor = { i, c: 0 }), (at = { i, c: cols.length - 1 }));
    menuAt = { x: e.clientX, y: e.clientY, i, c: 0, on: "row" };
    box?.focus({ preventScroll: true });
  }
  function onColMenu(e: MouseEvent, c: number) {
    e.preventDefault();
    if (edit) commit(edit.value);
    if (!ranges.some((r) => c >= r.c0 && c <= r.c1 && r.i0 === 0 && r.i1 === nav.length - 1)) ((more = []), (anchor = { i: 0, c }), (at = { i: nav.length - 1, c }));
    menuAt = { x: e.clientX, y: e.clientY, i: 0, c, on: "col" };
    box?.focus({ preventScroll: true });
  }
  function moveCol(c: number, d: -1 | 1) {
    const ks = cols.map((x) => x.key);
    const [k] = ks.splice(c, 1);
    ks.splice(c + d, 0, k!);
    order = ks;
    keepCols();
    anchor = { i: 0, c: c + d };
    at = { i: nav.length - 1, c: c + d };
  }
  function colMenu(c: number): MenuItem[] {
    const col = cols[c];
    if (!col) return [];
    const k = col.key;
    const isKept = keptTo === c + 1;
    const filtered = !!filters[k] || !!part[k]?.trim();
    const own = Object.keys(widths).length > 0;
    return [
      { label: "Copy", key: "Ctrl+C", run: menuCopy },
      { label: "Copy with its heading", run: copyHeads },
      ...(colItems?.(k) ?? []).map((x, i) => ({ ...x, ...(i === 0 ? { sep: true } : {}) })),
      ...(ordered
        ? []
        : [
            { label: "Sort A to Z", run: () => sortBy(k, 1), sep: true },
            { label: "Sort Z to A", run: () => sortBy(k, -1) },
            { label: "Clear the sort", run: () => ((sortCol = null), (sortPast = [])), off: !sortCol, title: sortCol ? "Back to the rows' own order" : "Not sorted" },
          ]),
      { label: "Filter…", ...(ordered ? { sep: true } : {}), run: () => { const el = box?.querySelectorAll("thead th")[c + 1]?.getBoundingClientRect(); filterQ = part[k] ?? ""; filterAt = { key: k, x: Math.max(4, Math.min((el?.right ?? 300) - 220, window.innerWidth - 228)), y: (el?.bottom ?? 100) + 2 }; }, sep: true },
      { label: "Clear its filter", run: () => { filterTo(k, null); const n = { ...part }; delete n[k]; part = n; }, off: !filtered, title: filtered ? "" : "Not filtered" },
      ...(ordered ? [] : [{ label: by === k ? "Stop grouping" : `Group by ${bucketName?.(k) ?? col.label}`, run: () => groupOn(by === k ? "" : k), title: by === k ? "One list again" : "Its rows under headings by what's in this column", sep: true }]),
      { label: pickedWith(col).length > 1 ? `Fit the ${pickedWith(col).length} columns picked` : "Fit its width", run: () => fitWidth(col), sep: true },
      { label: "Fit every column", run: fitAll, title: "Each as wide as what's in it, those you've set among them" },
      { label: "Usual widths", run: () => ((widths = {}), keepCols()), off: !own, title: own ? "" : "As they are now" },
      { label: "Move left", run: () => moveCol(c, -1), off: c === 0, sep: true },
      { label: "Move right", run: () => moveCol(c, 1), off: c === cols.length - 1 },
      { label: isKept ? "Unfreeze the columns" : `Freeze up to ${col.label}`, run: () => freezeTo(isKept ? "" : k), title: "Frozen columns stay put as the rest scroll sideways", sep: true },
      ...(keptTo && !isKept ? [{ label: "Unfreeze the columns", run: () => freezeTo("") }] : []),
      ...(onhide ? [{ label: "Hide", run: () => onhide(k), off: k === freeze, title: k === freeze ? "Always shown" : "Columns, at the top, shows it again" }] : []),
    ];
  }
  function onMenu(e: MouseEvent, i: number, c: number) {
    e.preventDefault();
    if (edit) commit(edit.value);
    if (!inRange(i, c) && !deadAt(i, c)) pick(i, c);
    menuAt = { x: e.clientX, y: e.clientY, i, c, on: "cell" };
    box?.focus({ preventScroll: true });
  }
  function onEmptyMenu(e: MouseEvent, i: number, c: number) {
    if (readonly || !(emptyItems || onpaste)) return;
    e.preventDefault();
    if (edit) commit(edit.value);
    pick(i, c);
    menuAt = { x: e.clientX, y: e.clientY, i, c, on: "empty" };
    box?.focus({ preventScroll: true });
  }
  /** A cell that can be cleared: one that's typed in, its list only offered (a size, a colour), or a drop-down with an empty or *none* choice. */
  function clearTo(r: GRow, k: string): string | null {
    // A value of several isn't cleared (v0.9 E568): it's set in its Values window.
    if (readonly || !editable(r, k) || r.cells[k]?.fields) return null;
    const c = choices?.(r, k);
    if (!c?.list) return "";
    const none = c.list.find((o) => o.text === "" || /^none/i.test(o.text));
    return none ? none.text : c.strict ? null : "";
  }
  const cellsPicked = () => {
    const p = picked();
    return p.rows.flatMap((x) => p.cols.map((col) => ({ row: x.row, col })));
  };
  /**
   * *Fill series* (v0.9 E504, ruled 21:55): in each picked column whose first picked cell is typed in and ends in a figure,
   * that figure counted on down the rest picked (`fillDown`, the one series rule); a drop-down's cells are left.
   */
  function seriesSets() {
    const p = picked();
    if (p.rows.length < 2) return [];
    return p.cols.flatMap((col) => {
      const first = p.rows[0]!.row;
      const text = cellText(first, col);
      if (!/\d$/.test(text) || !editable(first, col) || first.cells[col]?.fields || choices?.(first, col)?.list) return [];
      const vals = fillDown(text, p.rows.length, true);
      // A value of several isn't filled (v0.9 E568): it's set in its Values window.
      return p.rows.slice(1).flatMap((x, k) => (editable(x.row, col) && !x.row.cells[col]?.fields ? [{ row: x.row, col, value: vals[k + 1]! }] : []));
    });
  }
  /** The next `n` values after some: the owner's rule, a figure counted on, a step kept, else the same again in turn. */
  function nextOf(from: GRow[], col: string, n: number): string[] {
    const texts = from.map((x) => cellText(x, col));
    const own = series?.(from, col, texts, n);
    if (own) return own;
    const parts = texts.map((t) => /^(.*?)(\d+)$/.exec(t));
    if (!choices?.(from[0]!, col)?.list.length && parts.every((m) => m && m[1] === parts[0]![1])) {
      const step = texts.length > 1 ? Number(parts[1]![2]) - Number(parts[0]![2]) : 1;
      const last = parts[parts.length - 1]!;
      if (texts.every((_, k) => k === 0 || Number(parts[k]![2]) - Number(parts[k - 1]![2]) === step)) return Array.from({ length: n }, (_, k) => `${last[1]}${String(Math.max(0, Number(last[2]) + step * (k + 1))).padStart(last[2]!.length, "0")}`);
    }
    return Array.from({ length: n }, (_, k) => texts[k % texts.length]!);
  }
  function fillInto(from: GRow[], to: GRow[], keys: string[], same = false) {
    if (!onsetmany || !from.length || !to.length) return;
    const sets = keys.flatMap((col) => {
      const vals = same ? to.map(() => cellText(from[0]!, col)) : nextOf(from, col, to.length);
      return to.flatMap((row, k) => (vals[k] !== undefined && editable(row, col) && !row.cells[col]?.fields ? [{ row, col, value: vals[k]! }] : []));
    });
    if (!sets.length) return flash?.("Nothing there takes it");
    clearCopied();
    onsetmany(sets);
    flash?.(`Filled ${sets.length} cell${sets.length === 1 ? "" : "s"}`);
  }
  const rowsBetween = (a: number, b: number) => nav.slice(Math.max(0, a), b + 1).flatMap((l) => (l.kind === "row" ? [l.r] : []));
  /** The small square at a pick's corner, dragged up or down (v0.9 E504's *Fill series*, by hand). */
  let filling: { i0: number; i1: number; c0: number; c1: number; to: number } | null = $state(null);
  function startFill(e: PointerEvent) {
    if (!range) return;
    e.preventDefault();
    e.stopPropagation();
    filling = { ...range, to: range.i1 };
  }
  const inFill = (i: number, c: number) => !!filling && c >= filling.c0 && c <= filling.c1 && ((i > filling.i1 && i <= filling.to) || (i < filling.i0 && i >= filling.to));
  function endFill() {
    const f = filling!;
    filling = null;
    if (f.to >= f.i0 && f.to <= f.i1) return;
    const down = f.to > f.i1;
    const from = rowsBetween(f.i0, f.i1);
    const to = down ? rowsBetween(f.i1 + 1, f.to) : rowsBetween(f.to, f.i0 - 1).reverse();
    fillInto(down ? from : [...from].reverse(), to, cols.slice(f.c0, f.c1 + 1).map((c) => c.key));
    anchor = { i: down ? f.i0 : f.i1, c: f.c0 };
    at = { i: f.to, c: f.c1 };
    focusGrid();
  }
  /** Pressed twice: down as far as the column beside it has something. */
  function fillAll(e: MouseEvent) {
    e.stopPropagation();
    if (!range) return;
    const beside = cols[range.c0 - 1]?.key ?? cols[range.c1 + 1]?.key;
    let i = range.i1;
    for (let l = nav[i + 1]; l?.kind === "row" && (!beside || cellText(l.r, beside)); l = nav[i + 1]) i++;
    if (i > range.i1) (filling = { ...range, to: i }), endFill();
  }
  /** What's picked, said along its foot. */
  const pickSaid = $derived.by(() => {
    const n = ranges.reduce((a, x) => a + (x.i1 - x.i0 + 1) * (x.c1 - x.c0 + 1), 0);
    if (n < 2) return "";
    const p = picked();
    return p.cols.length === cols.length ? `${p.rows.length} row${p.rows.length === 1 ? "" : "s"} picked` : `${n} cells in ${p.rows.length} row${p.rows.length === 1 ? "" : "s"} picked`;
  });
  function insert(below: boolean) {
    const p = picked();
    const x = below ? p.rows[p.rows.length - 1] : p.rows[0];
    if (x) oninsert?.(x.row, below, p.cols.length === cols.length ? p.rows.length : 1);
  }

  const menuList = $derived.by((): MenuItem[] => {
    if (!menuAt) return [];
    if (menuAt.on === "col") return colMenu(menuAt.c);
    if (menuAt.on === "empty") return [...(onpaste ? [{ label: "Paste", key: "Ctrl+V", run: () => void menuPaste(), title: "Rows copied from a spreadsheet, or from another project's" }] : []), ...(emptyItems?.() ?? [])];
    const whole = menuAt.on === "row";
    const l = nav[menuAt.i];
    const c = cols[menuAt.c];
    if (!l || l.kind !== "row" || !c) return [];
    const r = l.r;
    const v = cellText(r, c.key);
    const way = whole || readonly ? undefined : choices?.(r, c.key)?.extra;
    const out: MenuItem[] = [
      ...(onopen ? [{ label: "Open", key: "Enter", run: () => opens(l), sep: true }] : []),
      ...(ondetails ? [{ label: "Details", key: "F4", run: ondetails, title: "Its panel at the right, opened or shut" }] : []),
      ...(way?.also ? [{ label: way.also.text, run: way.also.run, title: way.also.says ?? "" }] : []),
      ...(way ? [{ label: way.text, run: way.run, title: way.says ?? "" }] : []),
      { label: "Copy", ...(ondetails ? { sep: true } : {}), key: "Ctrl+C", run: menuCopy },
      ...(!readonly && onpaste ? [{ label: "Cut", key: "Ctrl+X", run: () => (box?.focus({ preventScroll: true }), document.execCommand("cut")) }] : []),
      { label: "Copy with headings", run: copyHeads, title: "Its columns' names first, for a spreadsheet" },
    ];
    if (!readonly && (onpaste || r.cells[c.key]?.fields)) out.push({ label: "Paste", key: "Ctrl+V", run: () => void menuPaste() });
    if (!readonly && onsetmany) {
      const clears = cellsPicked().flatMap((x) => {
        const to = clearTo(x.row, x.col);
        return to === null ? [] : [{ ...x, value: to }];
      });
      // Its key shown (v0.9 E674): Delete empties them as Clear does.
      if (oninsert) {
        const n = picked().cols.length === cols.length ? picked().rows.length : 1;
        out.push({ label: `Insert ${n === 1 ? "a row" : `${n} rows`} above`, key: "Ctrl++", run: () => insert(false), sep: true });
        out.push({ label: `Insert ${n === 1 ? "a row" : `${n} rows`} below`, run: () => insert(true) });
      }
      if (picked().rows.length > 1) out.push({ label: "Fill down", key: "Ctrl+D", run: fillDownPicked, title: "The first row picked, copied into the rest" });
      // On whole rows the key deletes them, so that's what its menu has, and no *Clear* to be taken for it (30 Dec 2026, 13:20).
      if (rowsPicked) out.push({ label: `Delete ${rowsPicked === 1 ? "row" : `${rowsPicked} rows`}`, key: "Delete", run: () => dropRows(picked().rows.map((x) => x.row.id)), title: "Undo brings it back" });
      else out.push({ label: "Clear", key: "Delete", run: () => (clearCopied(), onsetmany(clears)), off: !clears.length, title: clears.length ? "Empty the cells picked that can be emptied" : "Nothing picked can be emptied" });
      const series = seriesSets();
      if (series.length) out.push({ label: "Fill series", run: () => (clearCopied(), onsetmany(series), flash?.(`Filled ${series.length} cell${series.length === 1 ? "" : "s"}`)), title: "The first picked cell's figure counted on down the rest picked (FAN 1, FAN 2…): one undo" });
    }
    if (whole && onmove) {
      const rs = () => picked().rows.map((x) => x.row);
      out.push({ label: "Move up", key: "Alt+↑", run: () => onmove(rs(), -1), off: !!sortCol, title: sortCol ? "Sorted: clear the sort to move rows" : "" });
      out.push({ label: "Move down", key: "Alt+↓", run: () => onmove(rs(), 1), off: !!sortCol, title: sortCol ? "Sorted: clear the sort to move rows" : "" });
    }
    if (whole && onduplicate) out.push({ label: "Duplicate ×n…", key: "Ctrl+Shift+D", run: () => onduplicate(picked().rows.map((x) => x.row)) });
    if (!whole) {
    if (!ordered) {
      out.push({ label: `Sort A to Z by ${c.label}`, run: () => sortBy(c.key, 1), sep: true });
      out.push({ label: `Sort Z to A by ${c.label}`, run: () => sortBy(c.key, -1) });
    }
    out.push({ ...(ordered ? { sep: true } : {}), label: `Filter to “${v || "(blank)"}”`, run: () => filterTo(c.key, [v]) });
    }
    out.push({ label: "Find…", key: "Ctrl+F", run: openFind, sep: true });
    if (!ondetails && ongo && Object.values(r.cells).some((x) => x.go)) out.push({ label: "Go to it ↗", run: () => ongo(r, Object.keys(r.cells).find((k) => r.cells[k]!.go)!), title: Object.values(r.cells).find((x) => x.go)?.go });
    const extra = menuItems?.(picked()) ?? [];
    extra.forEach((x, k) => out.push({ ...x, ...(k === 0 ? { sep: true } : {}) }));
    return out;
  });
  function fillDownPicked() {
    const p = picked();
    if (p.rows.length > 1) return fillInto([p.rows[0]!.row], p.rows.slice(1).map((x) => x.row), p.cols, true);
    // One row picked: from the row above, as a spreadsheet's.
    const above = at ? nav[at.i - 1] : undefined;
    if (p.rows.length && above?.kind === "row") fillInto([above.r], [p.rows[0]!.row], p.cols, true);
  }
  function copyHeads() {
    withHeads = true;
    try {
      menuCopy();
    } finally {
      withHeads = false;
    }
  }
  /** Its menu's *Copy*: as Ctrl+C copies (the page's own copy, the grid holding the keyboard). */
  function menuCopy() {
    box?.focus({ preventScroll: true });
    document.execCommand("copy");
  }
  /** Its menu's *Paste*: the clipboard where the page may read it, else what was copied here last (`heldcopy.ts`). */
  async function menuPaste() {
    const text = await clipboardText();
    if (!text.trim()) return flash?.("Nothing copied here yet: Ctrl+C copies the cells picked");
    pasteText(text);
  }

  function onKey(e: KeyboardEvent) {
    if (e.target !== box || edit) return;
    const ctrl = ctrlHeld(e);
    // Undo and redo from the grid (v0.9 E501): a key in a window never reaches the editor.
    // Answered here, it goes no further: on a page the editor has the same keys, and took a second step back with each.
    if (ctrl && e.key.toLowerCase() === "z" && undo) {
      e.preventDefault();
      e.stopPropagation();
      if (held(e, "grid-redo") && redo) redo();
      else undo();
      return;
    }
    if (ctrl && e.key.toLowerCase() === "y" && redo) {
      e.preventDefault();
      e.stopPropagation();
      redo();
      return;
    }
    // Find and replace (v0.9 E510): its bar over the grid's top right.
    if (ctrl && e.key.toLowerCase() === "f") {
      e.preventDefault();
      openFind();
      return;
    }
    // Every row and column shown (v0.9 E508), as its corner picks them.
    if (ctrl && e.key.toLowerCase() === "a") {
      e.preventDefault();
      pickAll();
      return;
    }
    if (ctrl && e.key.toLowerCase() === "d" && !readonly) {
      e.preventDefault();
      if (held(e, "grid-range")) {
        const rows = picked().rows.map((x) => x.row);
        if (rows.length) onduplicate?.(rows);
      } else if (onsetmany) fillDownPicked();
      return;
    }
    if (ctrl && !readonly && oninsert && (e.key === "+" || e.key === "=")) {
      e.preventDefault();
      return insert(false);
    }
    if (ctrl && !readonly && ondeleterows && e.key === "-") {
      e.preventDefault();
      const p = picked();
      if (p.rows.length) dropRows(p.rows.map((x) => x.row.id));
      return;
    }
    if (held(e, "grid-move") && !ctrl && !readonly && onmove && (e.key === "ArrowUp" || e.key === "ArrowDown")) {
      e.preventDefault();
      if (sortCol) return flash?.(`Sorted by ${cols.find((c) => c.key === sortCol!.key)?.label}: rows are moved in their own order`);
      const p = picked();
      if (p.rows.length) onmove(p.rows.map((x) => x.row), e.key === "ArrowUp" ? -1 : 1);
      return;
    }
    if (e.key === "F4" && ondetails) {
      e.preventDefault();
      return ondetails();
    }
    // The whole row, the whole column.
    if (e.key === " " && at && (held(e, "grid-row") || held(e, "grid-column"))) {
      e.preventDefault();
      const [r0, r1] = [range!, range!];
      if (held(e, "grid-row")) ((anchor = { i: r0.i0, c: 0 }), (at = { i: r1.i1, c: cols.length - 1 }));
      else ((anchor = { i: 0, c: r0.c0 }), (at = { i: nav.length - 1, c: r1.c1 }));
      return;
    }
    // To the edge of what's filled, and to the grid's ends.
    if (ctrl && at && /^(Arrow|Home|End)/.test(e.key)) {
      e.preventDefault();
      const full = (i: number, c: number) => { const l = nav[i]; return l?.kind === "row" && !!cellText(l.r, cols[c]?.key ?? ""); };
      if (e.key === "Home") return pick(0, 0, held(e, "grid-range"));
      if (e.key === "End") return pick(nav.length - 1, cols.length - 1, held(e, "grid-range"));
      const [di, dc] = e.key === "ArrowDown" ? [1, 0] : e.key === "ArrowUp" ? [-1, 0] : e.key === "ArrowRight" ? [0, 1] : [0, -1];
      let { i, c } = at;
      const inside = (a: number, b: number) => a >= 0 && a < nav.length && b >= 0 && b < cols.length;
      if (full(i, c) && full(i + di, c + dc)) while (full(i + di, c + dc)) ((i += di), (c += dc));
      else {
        do ((i += di), (c += dc));
        while (inside(i + di, c + dc) && !full(i, c));
      }
      return pick(i, c, held(e, "grid-range"));
    }
    if (ctrl || held(e, "menu-alt")) return;
    if (!nav.length) return;
    // Delete empties the cells picked that can be emptied (v0.9 E674, ruled 23:58), as *Clear* does and a spreadsheet:
    // one undo, a cell already empty left as it is.
    if (e.key === "Delete" && !readonly && ondeleterows && at) {
      const p = picked();
      if (p.rows.length && p.cols.length === cols.length) {
        e.preventDefault();
        clearCopied();
        return dropRows(p.rows.map((x) => x.row.id));
      }
    }
    if ((e.key === "Delete" || e.key === "Backspace") && !readonly && onsetmany && at) {
      e.preventDefault();
      const clears = cellsPicked().flatMap((x) => {
        const to = clearTo(x.row, x.col);
        return to === null || cellText(x.row, x.col) === to ? [] : [{ ...x, value: to }];
      });
      if (clears.length) {
        clearCopied();
        onsetmany(clears);
      } else tellLock();
      return;
    }
    const here = at ?? { i: 0, c: 0 };
    const ext = held(e, "grid-range");
    if (e.key !== "Tab") tabFrom = null;
    switch (e.key) {
      case "PageDown":
      case "PageUp": {
        e.preventDefault();
        const n = Math.max(1, Math.floor(((box?.clientHeight ?? 300) - 40) / 27));
        return pick(here.i + (e.key === "PageDown" ? n : -n), here.c, ext);
      }
      case "ArrowDown":
        e.preventDefault();
        return pick(at ? here.i + 1 : 0, here.c, ext);
      case "ArrowUp":
        e.preventDefault();
        return pick(here.i - 1, here.c, ext);
      case "ArrowRight":
        e.preventDefault();
        return pick(here.i, at ? here.c + 1 : 0, ext);
      case "ArrowLeft":
        e.preventDefault();
        return pick(here.i, here.c - 1, ext);
      case "Tab":
        e.preventDefault();
        return pick(here.i, here.c + (held(e, "grid-back") ? -1 : 1));
      case "Home":
        e.preventDefault();
        return pick(here.i, 0, ext);
      case "End":
        e.preventDefault();
        return pick(here.i, cols.length - 1, ext);
      case "Enter":
      case "F2":
        e.preventDefault();
        if (!at) return pick(0, 0);
        toRows();
        if (onopen && nav[at.i]?.kind === "row") return opens(nav[at.i]!);
        return void startEdit();
      case "Escape":
        cutOf = null;
        if (lockAt) return void (e.preventDefault(), e.stopPropagation(), (lockAt = ""));
        // Esc lets the copied cells' ring go first (v0.9 E502), then a range.
        if (copiedCells.size) {
          e.preventDefault();
          e.stopPropagation();
          clearCopied();
          return;
        }
        if (anchor || more.length) {
          e.preventDefault();
          e.stopPropagation();
          anchor = null;
          more = [];
        }
        return;
      default:
        // Typing starts an edit, as in a spreadsheet; a tick box takes Space alone (v0.9 E537).
        if (at && !readonly && e.key.length === 1 && !e.repeat) {
          e.preventDefault();
          toRows();
          if (tickAt()) {
            if (e.key === " ") flipTick();
            return;
          }
          void startEdit(e.key);
        }
    }
  }
  /**
   * A press on a cell picks it, and a drag from it picks every cell it passes over (v0.9 E467, ruled 17:00, on mock-up
   * 12). In the cell being edited a press is its words' (a caret, a selection), and a drag out of it leaves the edit,
   * kept, and picks from there; on another cell the edit is kept and that cell picked.
   */
  /** A cell that doesn't apply to its row (v0.9 E503). */
  function deadAt(i: number, c: number): boolean {
    const l = nav[i];
    const k = cols[c]?.key;
    return !!l && l.kind === "row" && !!k && !!l.r.cells[k]?.dead;
  }
  function down(e: PointerEvent, i: number, c: number) {
    if (e.button !== 0) return;
    // A cell that doesn't apply isn't picked by a click (v0.9 E503).
    if (deadAt(i, c)) return;
    if (edit) {
      if (edit.i === i && edit.c === c) {
        dragging = true;
        return;
      }
      commit(edit.value);
    }
    pick(i, c, held(e, "grid-range"), held(e, "grid-add"));
    dragging = true;
    box?.focus({ preventScroll: true });
  }
  /** A row's own thing opened (v0.9 E919). */
  function opens(l: (typeof nav)[number]) {
    if (l.kind === "row") onopen?.(l.r);
  }
  function enter(i: number, c: number) {
    if (filling) return void (filling = { ...filling, to: i });
    if (lineDrag) return lineTo(i);
    if (!dragging) return;
    if (edit) {
      if (edit.i === i && edit.c === c) return;
      const from = { i: edit.i, c: edit.c };
      commit(edit.value);
      more = [];
      anchor = from;
      at = { i, c };
      return;
    }
    anchor = anchor ?? at;
    at = { i, c };
  }
  const IO = new Set(["DI", "DO", "AI", "AO", "PWR", "COMMS", "UI", "UIO"]);
</script>

{#snippet dropList()}
                      {#if drop && (drop.list.length || drop.extra)}
                        <div class="drop" role="listbox" tabindex="-1" data-keep-edit use:fitDrop onmousedown={(e) => e.preventDefault()}>
                          {#if drop.head}<div class="dhead">{drop.head}</div>{/if}
                          {#each drop.list as o, k (o.text)}
                            {#if o.group && o.group !== drop.list[k - 1]?.group}<div class="dgroup">{o.group}</div>{/if}
                            <button class="opt" class:hi={edit!.hi === k} role="option" aria-selected={edit!.hi === k} onclick={() => commit(o.text)}><span data-tone={o.tone} class:sw={o.swatch}>{#if o.swatch}<Swatch code={o.swatch} /> {/if}{o.text || "—"}</span>{#if o.says}<span class="says">{o.says}</span>{/if}</button>
                          {/each}
                          {#if drop.extra}
                            <button class="opt extra" class:hi={edit!.hi === drop.list.length} role="option" aria-selected={edit!.hi === drop.list.length} onclick={runExtra}><span>{drop.extra.text}</span>{#if drop.extra.says}<span class="says">{drop.extra.says}</span>{/if}</button>
                          {/if}
                        </div>
                      {/if}
{/snippet}

<!-- A row, its column first: the grid and its foot, then its owner's panel. -->
<div class="dgrid" class:opens={!!onopen}>
  <div class="gcol">
    {#if finding}
      <!-- Find and replace (v0.9 E509, E510), as a spreadsheet's: a window of its own (v0.9 E587, a bar over the grid's top
           right before), off the grid so nothing under it is hidden, centred on its window to start; Esc closes it. -->
      <Modal title="Find and replace" store="find2" width={440} onclose={closeFind}>
        <div class="findbar" role="search" aria-label="Find and replace">
          <input bind:this={findBox} type="search" placeholder="Find" bind:value={findQ} onkeydown={onFindKey} aria-label="Find" />
          {#if onsetmany && !readonly}<input type="text" placeholder="Replace with" bind:value={replQ} onkeydown={onFindKey} aria-label="Replace with" />{/if}
          <div class="frow">
            <label title="Find and replace in the cells picked as it opened alone (a whole row picked is all its cells); unticked, every row shown"><input type="checkbox" checked={onlyPicked} onchange={(e) => keepToPicked(e.currentTarget.checked)} /> Only the cells picked</label>
            <label><input type="checkbox" bind:checked={matchCase} /> Match case</label>
          </div>
          <div class="frow btns">
            <button type="button" class="small" disabled={!found.length} onclick={() => findNext()} title="The next cell it's in (Enter). Shift+Enter, the one before">Find next</button>
            {#if onsetmany && !readonly}
              <button type="button" class="small" disabled={!found.length} onclick={replaceOne} title="Replace it in the cell picked, then find the next">Replace</button>
              <button type="button" class="small" disabled={!found.length} onclick={replaceAll} title={onlyPicked ? "Replace it in every cell picked: one undo" : "Replace it in every row shown: one undo"}>Replace all</button>
            {/if}
          </div>
          <!-- Every cell it's in, a line each: a click goes to it, as a spreadsheet's Find all. -->
          {#if findQ}
            <div class="flist" role="listbox" tabindex="-1" aria-label="Where it is" bind:this={findList} onkeydown={(e) => (e.key === "ArrowDown" || e.key === "ArrowUp") && (e.preventDefault(), findNext(e.key === "ArrowUp"))}>
              {#each found.slice(0, FOUND_MOST) as f (f.i * 1000 + f.c)}
                {@const l = nav[f.i]}
                {#if l?.kind === "row"}
                  {@const [a, b, z] = around(cellText(l.r, cols[f.c]!.key))}
                  <button type="button" class="fitem" class:on={at?.i === f.i && at.c === f.c} role="option" aria-selected={at?.i === f.i && at.c === f.c} title={cellText(l.r, cols[f.c]!.key)} onclick={() => pick(f.i, f.c)}><span class="frn">{l.num}</span><span class="fwho">{cellText(l.r, nameKey)}</span><span class="fcol">{cols[f.c]!.label}</span><span class="fval">{a}<mark>{b}</mark>{z}</span></button>
                {/if}
              {:else}<p class="fnone">Nothing found{onlyPicked ? " in the cells picked" : ""}</p>{/each}
            </div>
            <div class="ffoot"><span>{found.length} cell{found.length === 1 ? "" : "s"} found{found.length > FOUND_MOST ? `, the first ${FOUND_MOST} listed` : ""}</span>{#if found.length > 1}<button type="button" class="flink" onclick={pickFound} title="Every one of them picked, to copy, clear or set together">Pick them all</button>{/if}</div>
          {/if}
        </div>
      </Modal>
    {/if}
    {#if frozen}<div class="split" class:under style:left="{numW + cols.slice(0, frozen).reduce((a, c) => a + widthOf(c), 0) - 1}px" style:height="{boxH}px" aria-hidden="true"></div>{/if}
    <!-- Where the keys go: a ring round the whole grid, over what's in it, whose heads and picked rows hid all but its right and foot (v0.9 E838). -->
    <div class="ring" style:height="{boxH}px" aria-hidden="true"></div>
    <!-- Nothing in it is dragged as words (v0.9 E467): a drag picks cells. -->
    <div class="scroll" bind:this={box} bind:clientWidth={boxW} bind:clientHeight={boxH} style:--head-y="{headY}px" tabindex="0" role="grid" aria-label="{label}: arrows move{readonly ? ', Ctrl+C copies' : ', Enter edits'}" aria-readonly={readonly} aria-rowcount={nav.length} class:under onscroll={(e) => ((under = e.currentTarget.scrollLeft > 0), seen())} onkeydown={onKey} ondragstart={(e) => e.preventDefault()}>
      <!-- Narrower than its box, its heads and its lines run on to the edge, so nothing's left bare beside it. -->
      <table style:width="{Math.max(numW + shownTotal + markW, boxW)}px">
        <colgroup>
          <col style:width="{numW}px" />
          {#each cols as c (c.key)}<col style:width="{widthOf(c)}px" />{/each}
          <col style:width={boxW > numW + shownTotal + markW ? "auto" : `${markW}px`} />
        </colgroup>
        <thead>
          <tr>
            <!-- Its corner picks every row and column shown (v0.9 E508), as Ctrl+A does, as a spreadsheet's corner. -->
            <!-- Clicked again with everything picked, nothing (v0.9 E588); its title says which it does. -->
            <th class="n corner" onclick={() => ((allPicked() ? pickNone() : pickAll()), box?.focus({ preventScroll: true }))} title={allPicked() ? "Pick nothing" : "Pick everything shown (Ctrl+A)"} aria-label={allPicked() ? "Pick nothing" : "Pick everything shown"}></th>
            {#each cols as c, ci (c.key)}
              {@const sorted = sortCol?.key === c.key ? sortCol.dir : 0}
              <th class:dev={c.device} class:lit={colLit(ci)} class:filtered={!!filters[c.key] || !!part[c.key]?.trim()} class:fz={ci < frozen} class:fzend={ci === frozen - 1} class:dropl={headDrag?.move && headDrag.to === ci && headDrag.from > ci} class:dropr={headDrag?.move && headDrag.to === ci && headDrag.from < ci} style:left={leftOf(ci) === undefined ? undefined : `${leftOf(ci)}px`} oncontextmenu={(e) => onColMenu(e, ci)} onpointerdown={(e) => headDown(e, ci)} onpointerenter={() => headOver(ci)} onclick={(e) => { if ((e.target as HTMLElement).closest(".grip")) return; pickColumn(ci, e); }} aria-label={c.label}>
                <div class="th" class:two={cols.some((x) => x.wrap)}>
                  <span class="hl" class:wrap={c.wrap}>{c.label}</span>
                  <!-- Sort and filter from its head (v0.9 E506): ▲▼ up, down, then its own order; ▾ its values ticked. -->
                  {#if !ordered}<button type="button" class="hb srt" class:on={!!sorted} title={sorted === 1 ? "Sorted A to Z: again, Z to A" : sorted === -1 ? "Sorted Z to A: again, its own order" : "Sort A to Z"} aria-label="Sort by {c.label}" onclick={(e) => (e.stopPropagation(), cycleSort(c.key))}>{sorted === 1 ? "▲" : sorted === -1 ? "▼" : "▲▼"}</button>{/if}
                  <button type="button" class="hb flt" class:on={!!filters[c.key] || !!part[c.key]?.trim()} title={part[c.key]?.trim() ? `Filtered to those with ${part[c.key]}` : filters[c.key] ? `Filtered to ${filters[c.key]!.length} of its values` : "Filter it"} aria-label="Filter {c.label}" onclick={(e) => (e.stopPropagation(), openFilter(c.key, e))}><Icon name="funnel" size={9} /></button>
                </div>
                <span class="grip" role="presentation" title={pickedWith(c).length > 1 ? `Drag: the ${pickedWith(c).length} columns picked, all as wide. Twice: each to fit` : "Drag: its width. Twice: to fit"} onpointerdown={(e) => dragWidth(e, c)} ondblclick={(e) => (e.stopPropagation(), fitWidth(c))}></span>
              </th>
            {/each}
            <th class="mh">{markHead}</th>
          </tr>
        </thead>
        <tbody>
          {#each drawn as l (l.kind === "gap" ? l.key : l.kind === "head" ? `h:${l.g.key}` : l.kind === "row" ? `r:${l.r.id}` : `e:${l.g.key}`)}
            {#if l.kind === "gap"}
              <tr class="gap" aria-hidden="true"><td colspan={cols.length + 2} style:height="{l.h}px"></td></tr>
            {:else if l.kind === "head"}
              <tr class="ghead" title={l.g.head!.title} onclick={() => foldHead(l.g.key)}>
                <td colspan={cols.length + 2}>
                  <span class="fold">{l.g.folded ? "▸" : "▾"}</span>
                  <strong>{l.g.head!.label}</strong>
                  {#if l.g.head!.sub}<span class="sub"> · {l.g.head!.sub}</span>{/if}
                  <!-- What's left in it, at the heading's right (Parts', v0.9 E473, as its list's heading had it). -->
                  {#if l.g.head!.right}<span class="gright" class:error={l.g.head!.right.level === "error"}>{l.g.head!.right.text}</span>{/if}
                </td>
              </tr>
            {:else if l.kind === "row"}
              <tr class="row" class:indent={l.r.indent} class:band={l.r.band} class:here={at?.i === l.i} class:kin={!!kin && l.r.of === kin} class:into={!!rowMove?.moved && rowMove.to === l.i} class:intoend={!!rowMove?.moved && rowMove.to === "end" && nav[l.i + 1]?.kind !== "row"} data-line={l.i} data-row={l.r.id}>
                <td class="n" class:lit={rowLit(l.i)} class:own={l.r.label !== undefined} onpointerdown={(e) => startRows(l.i, e)} onpointerenter={() => lineDrag && lineTo(l.i)} oncontextmenu={(e) => onRowMenu(e, l.i)} title={onmoverows ? "Pick the row; drag for several; drag rows already picked to move them; right-click for more" : "Pick the row; drag for several; right-click for more"}>{l.r.label ?? l.num}</td>
                {#each cols as c, ci (c.key)}
                  {@const cell = l.r.cells[c.key] ?? { text: "" }}
                  {@const isAt = !!at && at.i === l.i && at.c === ci}
                  <td
                    class="cell {c.key} {copiedEdges(l.i, ci)}"
                    class:dev={c.device}
                    class:at={isAt}
                    class:editing={isAt && !!edit}
                    class:fz={ci < frozen}
                    class:cust={c.custom && !cell.dead}
                    class:cut={!!cutOf?.cells.has(cellKey(l.r.id, c.key))}
                    class:infill={inFill(l.i, ci)}
                    style:left={leftOf(ci) === undefined ? undefined : `${leftOf(ci)}px`}
                    style:padding-left={cell.depth && !sortCol && !by ? `${6 + 14 * cell.depth}px` : undefined}
                    data-i={l.i}
                    data-c={ci}
                    class:inrange={inRange(l.i, ci) && !cell.dead}
                    class:dead={!!cell.dead}
                    class:found={foundSet.has(`${l.i}:${ci}`)}
                    class:grey={cell.grey}
                    class:strong={cell.strong}
                    class:faint={cell.faint}
                    class:wrong={!!cell.wrong}
                    class:ro={!canEdit(l, c.key)}
                    class:haspill={!!cell.pill}
                    class:hasgo={!!cell.go}
                    class:tickc={cell.tick !== undefined}
                    class:takes={lit?.(l.r, c.key) === true}
                    class:takesnot={lit?.(l.r, c.key) === false}
                    ondragover={oncellover ? (e) => oncellover(l.r, c.key, e) : undefined}
                    ondragleave={oncellleave}
                    ondrop={oncelldrop ? (e) => oncelldrop(l.r, c.key, e) : undefined}
                    title={cell.dot?.title ?? cell.title ?? (fitted ? cell.text : "")}
                    onpointerdown={(e) => down(e, l.i, ci)}
                    onpointerenter={() => enter(l.i, ci)}
                    ondblclick={() => void startEdit()}
                    onclick={onopen ? (e) => held(e, "grid-range") || held(e, "grid-add") || opens(l) : undefined}
                    oncontextmenu={(e) => onMenu(e, l.i, ci)}
                  >
                    {#if range && !more.length && !edit && !readonly && onsetmany && l.i === range.i1 && ci === range.c1}<span class="fillh" role="presentation" title="Drag down or up to fill. Twice: to the end" onpointerdown={startFill} ondblclick={fillAll}></span>{/if}
                    {#if cell.dot}<span class="cdot {cell.dot.level}" role="img" aria-label={cell.dot.title} title="" use:dotSays={{ said: cell.dot.title, level: cell.dot.level }}></span>{/if}
                    {#if edit && edit.i === l.i && edit.c === ci}
                      <input
                        class="ed"
                        data-codes={c.codes ? "" : undefined}
                        bind:this={input}
                        value={edit.value}
                        oninput={(e) => edit && (edit = { ...edit, value: e.currentTarget.value, typed: true, hi: strictFirst(nav[edit.i], cols[edit.c]!.key, e.currentTarget.value) ? 0 : -1 })}
                        onkeydown={onInputKey}
                        onblur={() => edit && edit.i === l.i && edit.c === ci && commit(edit.value)}
                        aria-label={c.label}
                      />
                      {@render dropList()}
                    {:else}
                      {#if ci === 0 && l.r.fold}<button class="rfold" onclick={(e) => (e.stopPropagation(), onrowfold?.(l.r))} onpointerdown={(e) => e.stopPropagation()} aria-label={l.r.fold.open ? "Fold its rows away" : "Open it, a row each"} title={l.r.fold.open ? "Fold its rows away" : "Open it: a row each"}>{l.r.fold.open ? "▾" : "▸"}</button>{/if}
                      {#if cell.tick !== undefined}<!-- The box drawn from what's stored (v0.9 E679): a click on the box itself had the browser put its own tick back over the one stored, so the click is the span's and the box only shows it. --><!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions --><span class="tkat" class:off={!canEdit(l, c.key)} onclick={(e) => canEdit(l, c.key) && tickClick(e, l.i, ci)} ondblclick={(e) => e.stopPropagation()}><input type="checkbox" class="tk" checked={cell.tick} disabled={!canEdit(l, c.key)} tabindex="-1" aria-label="{c.label}: {l.r.cells[cols[0]!.key]?.text ?? ''}" /></span>
                      {:else if c.custom && custom}{@render custom(l.r, c.key)}
                      {:else if several(c, cell)}<span class="t ls">{#each cell.several! as x, k (k)}{#if typeof x === "string"}<span>{x}{typeof cell.several![k + 1] === "string" ? "," : ""}</span>{:else}<span class="chip" style:background={x.fill} style:color={x.ink} style:border-color={x.fill}>{x.text}</span>{/if}{" "}{/each}</span>
                      {:else if cell.chip}<span class="chip {cell.chip.kind ?? ''}" class:dashed={cell.chip.dashed} style:background={cell.chip.fill} style:color={cell.chip.ink} style:border-color={cell.chip.fill} title={cell.chip.title ?? ""}>{cell.chip.text}</span>
                      {:else if cell.badge && IO.has(cell.badge) && !cell.wrong}<TypeBadge type={cell.badge as "DI"} />
                      {:else if cell.swatch}<span class="t sw"><Swatch code={cell.swatch} /> {cell.text}</span>
                      {:else}{#if cell.fixed}<span class="fixflag" title="Fixed: Renumber leaves it" aria-label="Fixed"><Icon name="flag" size={11} /></span>{/if}{#if cell.pill}<button type="button" class="dpill {cell.pill.kind}" tabindex="-1" title={cell.pill.title} aria-label={cell.pill.title} onpointerdown={(e) => e.stopPropagation()} onclick={(e) => (e.stopPropagation(), onpill?.(l.r, c.key))}>{cell.pill.text}</button>{/if}<span class="t">{cell.text}</span>{#if !cell.text && cell.ghost}<span class="ghost">{cell.ghost}</span>{/if}{#if !cell.text && cell.act}<button type="button" class="act" tabindex="-1" title={cell.act.title} onpointerdown={(e) => e.stopPropagation()} onclick={(e) => (e.stopPropagation(), onact?.(l.r, c.key))}>{cell.act.text}</button>{/if}{/if}
                      {#if cell.go}<button type="button" class="go" title={cell.go} aria-label={cell.go} onpointerdown={(e) => e.stopPropagation()} onclick={(e) => (e.stopPropagation(), ongo?.(l.r, c.key))}>↗</button>{/if}
                      {#if cell.plus && !readonly}<button type="button" class="plus" tabindex="-1" title={cell.plus} aria-label={cell.plus} onpointerdown={(e) => e.stopPropagation()} onclick={(e) => (e.stopPropagation(), onplus?.(l.r, c.key))}>+</button>{/if}
                      <!-- A drop-down cell's ▾ (v0.9 E473): pressed, its list opens, as a double-click or Enter does. -->
                      {#if c.date && canEdit(l, c.key)}<span class="dt" role="presentation" onpointerdown={(e) => e.stopPropagation()} ondblclick={(e) => e.stopPropagation()}><DatePick value={cell.text} onpick={(v) => void oncommit?.(l.r, c.key, v)} label="its date" /></span>{/if}
                      {#if c.drop && canEdit(l, c.key)}<button type="button" class="dd" tabindex="-1" aria-label="{c.label}: its list" title="Its list" onclick={(e) => (e.stopPropagation(), void startEdit())}>▾</button>{/if}
                    {/if}
                    {#if isAt && cell.lock && lockAt === `${l.i}:${ci}`}
                      <div class="flag lock" role="alert" use:fitDrop onpointerdown={(e) => e.stopPropagation()}>
                        <span>{cell.lock.says}</span>
                        <span class="want">{#each cell.lock.acts as a (a.label)}<button class="small" title={a.title ?? ""} onclick={() => ((lockAt = ""), a.run())}>{a.label}</button>{/each}</span>
                      </div>
                    {/if}
                    {#if isAt && cell.wrong && !edit}
                      <!-- A wrong value kept as typed (v0.9 E419): what's wrong, and what's meant to use. -->
                      <div class="flag" role="alert" use:fitDrop onpointerdown={(e) => e.stopPropagation()}>
                        <strong>{cell.wrong.says}.</strong>
                        {#if cell.wrong.meant}<span class="want"><span>You may want <strong>{cell.wrong.meantWord ?? cell.wrong.meant}</strong>:</span><button class="small" onclick={() => (onuse?.(l.r, c.key, cell.wrong!.meant!), focusGrid())}>Use it</button></span>{/if}
                        <!-- A cell that can't be typed in says only what's wrong (v0.9 E655): nobody typed it. -->
                        {#if canEdit(l, c.key)}<span class="kept">What you typed is kept until it's put right; Check counts it.</span>{/if}
                      </div>
                    {/if}
                  </td>
                {/each}
                <td class="dotc">{#if l.r.mark?.dot}<span class="cdot" class:err={l.r.mark.level === "error"} role="img" title="" aria-label={l.r.mark.level === "error" ? "Check finds an error" : "Something to do"} use:dotSays={{ said: l.r.mark.title, level: l.r.mark.level }}></span>{:else if l.r.mark}<span class="pt-dot {l.r.mark.level}" title={l.r.mark.title}>{l.r.mark.n}</span>{/if}</td>
              </tr>
            {:else}
              <!-- The empty row at a group's foot (v0.9 E419): what it takes, by column; never copied. -->
              <tr class="empty">
                <td class="n" oncontextmenu={(e) => onEmptyMenu(e, l.i, 0)}>{#if onadd}<button type="button" class="addrow" title="A new row at the foot" aria-label="A new row" onclick={onadd}>+</button>{/if}</td>
                {#each cols as c, ci (c.key)}
                  {@const isAt = !!at && at.i === l.i && at.c === ci}
                  <td class="cell {c.key}" class:dev={c.device} class:fz={ci < frozen} style:left={leftOf(ci) === undefined ? undefined : `${leftOf(ci)}px`} data-i={l.i} data-c={ci} onpointerenter={() => enter(l.i, ci)} oncontextmenu={(e) => onEmptyMenu(e, l.i, ci)} class:at={isAt} class:first={ci === 0 && !l.g.empty?.ghost} class:ro={!canEdit(l, c.key)} onpointerdown={(e) => down(e, l.i, ci)} ondblclick={() => void startEdit()}>
                    {#if edit && edit.i === l.i && edit.c === ci}
                      <input class="ed" bind:this={input} value={edit.value} placeholder={l.g.empty?.cols[c.key] ?? ""} oninput={(e) => edit && (edit = { ...edit, value: e.currentTarget.value, typed: true, hi: strictFirst(nav[edit.i], cols[edit.c]!.key, e.currentTarget.value) ? 0 : -1 })} onkeydown={onInputKey} onpaste={pasteInBox} onblur={() => edit && edit.i === l.i && edit.c === ci && commit(edit.value)} aria-label={l.g.empty?.cols[c.key] ?? c.label} />
                      {@render dropList()}
                    {:else if l.g.empty?.ghost}
                      <span class="ghost">{l.g.empty.ghost[c.key] ?? ""}</span>
                    {:else if ci === 0}
                      <span class="hint">{l.g.empty?.hint}</span>
                    {/if}
                  </td>
                {/each}
                <td></td>
              </tr>
            {/if}
          {/each}
        </tbody>
      </table>
      <!-- Not under headings folded shut: their rows are there to open. -->
      {#if !lines.length}<p class="none">Nothing shown.</p>{/if}
    </div>
    <!-- Its keys along its foot, brief; then what it holds, *n of m rows* while it's filtered (v0.9 E506). -->
    <div class="foot">
      <span class="keys">{#each footKeys as k (k.id)}<span class="key"><strong>{k.key}</strong> {k.id === "grid-clear" && rowsPicked ? `deletes the row${rowsPicked === 1 ? "" : "s"}` : k.does}</span>{/each}</span>
      {#if filtering || rowsAll < outOf}<span class="count filt">{rowsShown} of {Math.max(outOf, rowsAll)} rows{#if filtering} <button type="button" class="small" onclick={() => ((filters = {}), (part = {}))} title="Show every row again">Clear filters</button>{/if}</span>{/if}
      {#if pickSaid}<span class="count said">{pickSaid} ·</span>{/if}
      <span class="count">{count}</span>
    </div>
    {#if filterAt}
      {@const k = filterAt.key}
      {@const vals = valuesOf(k).filter((v) => !filterQ.trim() || partSays(filterQ, v))}
      <!-- A column's filter (v0.9 E506): its values with ticks and a search, as a spreadsheet's. -->
      <div class="fpop" use:portal style:left="{filterAt.x}px" style:top="{filterAt.y}px" role="dialog" aria-label="Filter {cols.find((c) => c.key === k)?.label ?? ''}">
        <input type="search" placeholder="Has… (TT, FCU TT, !TT)" title="Shows the rows with it, as you type. Two words: both. !TT: without it" bind:value={filterQ} oninput={() => { const n = { ...part }; if (filterQ.trim()) n[k] = filterQ; else delete n[k]; part = n; }} onkeydown={(e) => { if (e.key === "Enter") { e.preventDefault(); filterAt = null; box?.focus(); } }} {@attach (el: HTMLInputElement) => el.focus()} aria-label="Show rows with" />
        <label class="fv all"><input type="checkbox" checked={!filters[k]} onchange={(e) => filterTo(k, e.currentTarget.checked ? null : [])} /> Every value</label>
        <div class="fvals">
          {#each vals as v (v)}<label class="fv"><input type="checkbox" checked={isOn(k, v)} onchange={() => toggleValue(k, v)} /> {v || "(blank)"}</label>{/each}
        </div>
        <div class="fbtns"><button type="button" class="small" onclick={() => { filterTo(k, null); filterQ = ""; const n = { ...part }; delete n[k]; part = n; }}>Clear</button><button type="button" class="small" onclick={() => (filterAt = null)}>Done</button></div>
      </div>
      <div class="fveil" use:portal role="presentation" onpointerdown={() => (filterAt = null)}></div>
    {/if}
    {#if menuAt && menuList.length}
      <!-- Its right-click menu (v0.9 E528): each item with its key; a click elsewhere closes it. -->
      <ContextMenu at={menuAt} items={menuList} onclose={() => (menuAt = null)} />
    {/if}
  </div>
  {#if aside}{@render aside()}{/if}
</div>
<!-- A value of several in its Values window (v0.9 E568): the grid's own, for any cell that says it's made of fields. -->
{#if valuesAt}<ValuesWindow fields={valuesAt.fields} start={valuesAt.start} onclose={() => ((valuesAt = null), focusGrid())} />{/if}

<style>
  .dgrid {
    position: relative;
    display: flex;
    flex: 1;
    min-height: 0;
    /* Its box's width, never its table's (v0.9 E477): a kind's columns wider than the window scroll in the grid alone. */
    min-width: 0;
  }
  /* A list whose rows open what they're of (v0.9 E919): the one under the pointer lit, as a button is. */
  .opens tr.row td.cell {
    cursor: pointer;
  }
  .opens tr.row:hover td {
    background: var(--hover);
  }
  .gcol {
    position: relative;
    display: flex;
    flex-direction: column;
    flex: 1;
    min-width: 0;
    min-height: 0;
  }
  /* Find and replace (v0.9 E510): a small bar over the grid's top right. */
  .findbar {
    display: flex;
    flex-direction: column;
    gap: 6px;
    font-size: 12px;
  }
  .findbar .frow {
    display: flex;
    align-items: center;
    gap: 10px;
  }
  .findbar .frow.btns {
    justify-content: flex-end;
    gap: 6px;
  }
  .findbar .close {
    margin-left: auto;
  }
  /* What's found (v0.9 E509), lit as it's typed; found where a replace can't change it, faint. */
  tr > td.cell.found:not(.fz) {
    background-color: var(--warn-bg);
  }
  /* Kept in sight as it's scrolled, a column has its own fill: what's found is lit over it. */
  td.cell.fz.found:not(.inrange) {
    background: linear-gradient(var(--warn-bg), var(--warn-bg)) var(--panel);
  }
  .flist {
    max-height: 250px;
    overflow: auto;
    border: 1px solid var(--line);
    border-radius: 3px;
  }
  .fitem {
    display: grid;
    grid-template-columns: 28px 118px 78px minmax(0, 1fr);
    gap: 8px;
    align-items: baseline;
    width: 100%;
    padding: 2px 8px 2px 4px;
    border: none;
    border-bottom: 1px solid var(--line);
    border-radius: 0;
    background: none;
    text-align: left;
    font-size: 12px;
  }
  .fitem:hover {
    background: var(--hover);
  }
  .fitem.on {
    background: var(--picked);
  }
  .fitem span {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .frn {
    text-align: right;
    color: var(--text-3);
  }
  .fwho {
    font-weight: 600;
  }
  .fcol {
    color: var(--text-2);
  }
  .fval mark {
    background: var(--warn-bg);
    color: var(--text);
  }
  .fnone {
    margin: 0;
    padding: 8px;
    color: var(--text-3);
  }
  .ffoot {
    display: flex;
    justify-content: space-between;
    color: var(--text-2);
  }
  .flink {
    border: none;
    background: none;
    padding: 0;
    color: var(--accent);
    font-size: 12px;
  }
  .scroll {
    flex: 1;
    min-height: 0;
    overflow: auto;
    outline: none;
  }
  .ring {
    display: none;
    position: absolute;
    inset: 0 0 auto;
    border: 1px solid var(--accent);
    pointer-events: none;
    /* Over the frozen columns' heads, and under what drops from a cell. */
    z-index: 12;
  }
  .ring:has(+ .scroll:focus-visible) {
    display: block;
  }
  table {
    table-layout: fixed;
    border-collapse: collapse;
    font-size: 12px;
    /* A drag picks cells (v0.9 E467): no words are selected on the way, a heading's or a hint's. */
    user-select: none;
  }
  thead th {
    position: sticky;
    top: 0;
    /* Moved down by what's gone above the top of what's seen (v0.9 E591), where a window scrolls the grid whole. */
    transform: translateY(var(--head-y, 0px));
    /* Over all that scrolls under it, a group's heading too (v0.9 E818: one going by was drawn across the columns' names). */
    z-index: 10;
    background: var(--raised);
    text-align: left;
    font-weight: 500;
    color: var(--text-2);
    padding: 5px 8px;
    border-bottom: 1px solid var(--line);
  }
  /* The lines out of sight, where there are a lot of them. */
  tr.gap > td {
    padding: 0;
    border: 0;
  }
  td {
    padding: 0 8px;
    height: 26px;
    border-bottom: 1px solid var(--line);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    position: relative;
  }
  /* Several things in a cell wrap where its column's too narrow for them on one line, never inside one (E917); one wider
     than the column by itself is cut short as any cell's words are. Beside a ▾, which stays at the cell's right. */
  .ls {
    display: block;
    white-space: normal;
    padding: 3px 0;
    line-height: 19px;
  }
  td.cell:has(> .dd) > .ls {
    display: inline-block;
    max-width: calc(100% - 18px);
    vertical-align: middle;
  }
  td.cell > .ls ~ .dd {
    position: absolute;
    right: 8px;
    top: 50%;
    transform: translateY(-50%);
  }
  .ls > span {
    display: inline-block;
    max-width: 100%;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    vertical-align: bottom;
    margin-right: 4px;
  }
  /* Drawn by its owner, over the line between two rows where what it draws runs on: a jumper's lane (E774). */
  td.cust {
    overflow-x: clip;
    overflow-y: visible;
  }
  /* A fixed tag's flag (v0.9 E507), before its words. */
  .fixflag {
    display: inline-block;
    vertical-align: -1px;
    margin-right: 3px;
    color: var(--accent);
  }
  .t.sw {
    display: inline-flex;
    align-items: center;
    gap: 4px;
  }
  /* Its mark's column's name, where it has one (v0.9 E473): over the marks, small. */
  th.mh {
    padding: 5px 0;
    text-align: center;
    font-size: 11px;
  }
  td.n,
  th.n {
    text-align: right;
    color: var(--text-3);
    padding-left: 2px;
    padding-right: 7px;
  }
  /* Row numbers and column heads (v0.9 E505): a click picks the row or the column; lit for what's picked. */
  .row td.n {
    cursor: e-resize;
  }
  thead th:not(.n):not(.mh) {
    cursor: s-resize;
  }
  /* Its corner (v0.9 E508): a click picks everything shown; a small triangle, as a spreadsheet's. */
  th.corner {
    cursor: pointer;
    background: linear-gradient(135deg, transparent 0 calc(100% - 9px), var(--line-strong) calc(100% - 9px)) var(--raised);
  }
  th.corner:hover {
    background: linear-gradient(135deg, transparent 0 calc(100% - 9px), var(--accent) calc(100% - 9px)) var(--raised);
  }
  td.n.lit {
    background: var(--picked);
    color: var(--text);
  }
  /* Over its own fill, as it's kept over the rows it scrolls past. */
  thead th.lit {
    background: linear-gradient(var(--picked), var(--picked)) var(--raised);
    color: var(--text);
  }
  .row td.cell {
    cursor: cell;
    user-select: none;
  }
  td.cell.grey {
    color: var(--text-3);
  }
  /* A tick box (v0.9 E537): its box in the middle of its cell. */
  td.cell.tickc {
    text-align: center;
  }
  /* The tick box's span takes the click (v0.9 E679); the box takes no pointer, only showing what's stored. */
  .tkat {
    display: inline-flex;
    vertical-align: middle;
    padding: 2px;
    cursor: pointer;
  }
  .tkat.off {
    cursor: default;
  }
  .tk {
    margin: 0;
    pointer-events: none;
  }
  td.cell.strong {
    font-weight: 600;
  }
  /* What stands in for a value it hasn't got (v0.9 E466): where a thing with no tag is. */
  td.cell.faint {
    color: var(--text-3);
    font-style: italic;
  }
  /* Its words alone: on the cell, its drop-down's list would be seen through (v0.9 E819). */
  td.cell.faint > .t {
    opacity: 0.8;
  }
  tr > td.cell.inrange:not(.fz) {
    background-color: var(--picked);
  }
  /* The rows of one thing, fainter than the one picked, a line down their numbers (E885, ruled 31 Dec 2026, 20:45). */
  tr.kin > td:not(.n) {
    background-color: color-mix(in srgb, var(--accent) 4.5%, var(--panel));
  }
  tr.kin > td.n {
    box-shadow: inset 2px 0 0 color-mix(in srgb, var(--accent) 60%, transparent);
  }
  /* The rest of the row the cursor's in, faintly (ruled 30 Dec 2026, 12:54): opaque, for the columns kept in sight. */
  tr.here > td:not(.n) {
    background-color: color-mix(in srgb, var(--accent) 7%, var(--panel));
  }
  /* A cell that doesn't apply to its row (v0.9 E503): fine diagonal lines in the grid's faint line colour. */
  td.cell.dead {
    cursor: not-allowed;
    background-image: repeating-linear-gradient(135deg, transparent 0 5px, var(--line) 5px 6px);
  }
  /* What its device sets where it has one, a shade lighter (E765), over whatever its row is; its heads too. */
  th.dev,
  td.cell.dev {
    background-image: linear-gradient(var(--dev-tint), var(--dev-tint));
  }
  td.cell.dev.dead {
    background-image: linear-gradient(var(--dev-tint), var(--dev-tint)), repeating-linear-gradient(135deg, transparent 0 5px, var(--line) 5px 6px);
  }
  table {
    --dev-tint: color-mix(in srgb, var(--text) 5%, transparent);
  }
  /* What a cell still needs, in its corner. */
  .cdot {
    position: absolute;
    top: 3px;
    right: 3px;
    width: 6px;
    height: 6px;
    border-radius: 50%;
    background: var(--warn);
  }
  /* Hovered, it lists what's on it: with room round it to be hovered. */
  .cdot::after {
    content: "";
    position: absolute;
    inset: -4px;
  }
  .cdot.error {
    background: var(--error);
  }
  .cdot.later {
    background: none;
    border: 1px solid var(--text-3);
    box-sizing: border-box;
  }
  /* Its row numbers and first columns kept in sight as it's scrolled sideways. */
  .row td.n,
  .empty td.n,
  th.corner {
    position: sticky;
    left: 0;
    z-index: 3;
  }
  .row td.n:not(.lit),
  .empty td.n {
    background: var(--panel);
  }
  /* Its + is as wide as the column of a short list's numbers: no dots cut short beside it. */
  .empty td.n {
    text-overflow: clip;
  }
  td.cell.fz {
    background-color: var(--panel);
  }
  .row td.n.lit {
    background: linear-gradient(var(--picked), var(--picked)) var(--panel);
  }
  td.cell.fz {
    position: sticky;
    z-index: 2;
  }
  td.cell.fz.at {
    z-index: 4;
  }
  /* Where the frozen columns end: a line down the whole grid, and a shadow over what's scrolled under it. */
  .split {
    position: absolute;
    top: 0;
    width: 10px;
    border-left: 1px solid var(--line-strong);
    pointer-events: none;
    z-index: 8;
  }
  .split.under {
    border-left: 2px solid var(--text-3);
    background: linear-gradient(90deg, var(--shadow), transparent);
  }
  .empty td.cell.fz {
    position: sticky;
    background: var(--panel);
  }
  /* What drops from a cell being set lies over the heads, and over a grid under this one. */
  td.cell.at.editing,
  td.cell.at.wrong {
    z-index: 12;
  }
  td.cell.fz.inrange {
    background: linear-gradient(var(--picked), var(--picked)) var(--panel);
  }
  thead th.fz,
  thead th.corner {
    z-index: 11;
  }
  /* The frozen columns' line, in the heads as under them. */
  thead th.fzend {
    border-right: 1px solid var(--line-strong);
  }
  .scroll.under thead th.fzend {
    border-right: 2px solid var(--text-3);
  }
  .grip {
    position: absolute;
    top: 0;
    right: -3px;
    width: 7px;
    height: 100%;
    cursor: col-resize;
    z-index: 2;
  }
  .grip:hover {
    background: var(--accent);
    opacity: 0.5;
  }
  th.dropl {
    box-shadow: inset 2px 0 0 var(--accent);
  }
  th.dropr {
    box-shadow: inset -2px 0 0 var(--accent);
  }
  .ghost {
    color: var(--text-3);
    font-style: italic;
    opacity: 0.65;
  }
  .addrow {
    width: 20px;
    height: 20px;
    padding: 0;
    line-height: 16px;
    border: 1px solid var(--accent);
    border-radius: 4px;
    background: none;
    color: var(--accent);
    cursor: pointer;
  }
  .addrow:hover {
    background: var(--picked);
  }
  /* What a description is, right of its words: they're cut short, never it. */
  td.cell.haspill .t {
    display: inline-block;
    max-width: calc(100% - 24px);
    overflow: hidden;
    text-overflow: ellipsis;
    vertical-align: bottom;
  }
  .dpill {
    width: 17px;
    height: 17px;
    margin-right: 6px;
    padding: 0;
    font-size: 10px;
    font-weight: 600;
    line-height: 14px;
    text-align: center;
    border: 1px solid var(--line-strong);
    border-radius: 4px;
    background: none;
    color: var(--text-2);
    cursor: pointer;
    vertical-align: middle;
    margin-block: -3px;
  }
  .act {
    padding: 0;
    border: none;
    background: none;
    color: var(--accent);
    cursor: pointer;
    /* Its cell's own size, the one its column's fitted by. */
    font-size: inherit;
    /* Too long for its column, it's cut short: left whole, a button that doesn't fit isn't drawn at all. */
    max-width: 100%;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    vertical-align: bottom;
  }
  .act:hover {
    text-decoration: underline;
  }
  /* No pattern: nothing said, its place kept so the words stay in line. */
  .dpill.blank {
    visibility: hidden;
  }
  .dpill.inferred {
    color: var(--good);
    border-color: var(--good);
  }
  .dpill.teaches {
    color: var(--violet);
    border-color: var(--violet);
    background: var(--violet-bg);
    font-weight: 600;
  }
  .dpill.toreview,
  .dpill.toset {
    color: var(--warn);
    border-color: var(--warn);
  }
  .plus {
    position: absolute;
    right: 10px;
    top: 4px;
    width: 18px;
    height: 18px;
    padding: 0;
    line-height: 15px;
    border: 1px solid var(--accent);
    border-radius: 4px;
    background: var(--panel);
    color: var(--accent);
    cursor: pointer;
    opacity: 0;
  }
  tr.row:hover .plus,
  td.cell.at .plus,
  .plus:focus-visible {
    opacity: 1;
  }
  .fillh {
    position: absolute;
    right: 0;
    bottom: 0;
    width: 8px;
    height: 8px;
    background: var(--accent);
    border: 1px solid var(--panel);
    cursor: crosshair;
    z-index: 5;
  }
  td.cell.infill {
    box-shadow: inset 0 0 0 1px var(--accent);
  }
  td.cell.cut {
    opacity: 0.45;
  }
  .count.said {
    color: var(--text);
  }
  td.cell.at {
    box-shadow: inset 0 0 0 2px var(--accent);
    overflow: visible;
    z-index: 1;
  }
  /* What's copied (v0.9 E502): a moving dashed ring in the accent round the cells, till Esc, an edit or the next copy;
     `--ant-*`, how thick its dashes are on each side, a cell on that edge of what's copied. */
  td.cell.copied::after {
    content: "";
    position: absolute;
    inset: 0;
    pointer-events: none;
    --ant-t: 0px;
    --ant-b: 0px;
    --ant-l: 0px;
    --ant-r: 0px;
    background-image: linear-gradient(90deg, var(--accent) 50%, transparent 0), linear-gradient(90deg, var(--accent) 50%, transparent 0), linear-gradient(0deg, var(--accent) 50%, transparent 0), linear-gradient(0deg, var(--accent) 50%, transparent 0);
    background-repeat: repeat-x, repeat-x, repeat-y, repeat-y;
    background-size: 8px var(--ant-t), 8px var(--ant-b), var(--ant-l) 8px, var(--ant-r) 8px;
    background-position: 0 0, 0 100%, 0 0, 100% 0;
    animation: ants 0.6s linear infinite;
  }
  td.cell.copied.ct::after {
    --ant-t: 2px;
  }
  td.cell.copied.cb::after {
    --ant-b: 2px;
  }
  td.cell.copied.cl::after {
    --ant-l: 2px;
  }
  td.cell.copied.cr::after {
    --ant-r: 2px;
  }
  @keyframes ants {
    to {
      background-position: 8px 0, -8px 100%, 0 -8px, 100% 8px;
    }
  }
  td.cell.wrong {
    box-shadow: inset 0 0 0 1px var(--error);
    color: var(--error);
  }
  td.cell.wrong.at {
    box-shadow: inset 0 0 0 2px var(--error);
  }
  .row.indent td.cell:first-of-type {
    padding-left: 22px;
  }
  .row.band:not(.here) td.cell:not(.at, .inrange),
  .row.band:not(.here) td.dotc {
    background-color: var(--raised);
  }
  .ghead td {
    /* Over the frozen columns' line, which would run through its words: its own ground under the tint, which lets it through. */
    position: relative;
    z-index: 9;
    background: linear-gradient(var(--hover), var(--hover)) var(--panel);
    cursor: pointer;
    font-size: 12px;
    padding: 4px 8px;
  }
  .ghead .fold {
    display: inline-block;
    width: 14px;
    color: var(--text-2);
  }
  .ghead .sub {
    color: var(--text-3);
  }
  .ghead .gright {
    float: right;
    color: var(--warn);
  }
  .ghead .gright.error {
    color: var(--error);
  }
  .empty td {
    color: var(--text-3);
    font-style: italic;
  }
  .empty td.cell.first {
    overflow: visible;
  }
  .empty td.cell {
    cursor: text;
  }
  /* A row's ↗ (v0.9 E477): goes to its thing; picking the row goes nowhere. */
  /* At its cell's right edge, whatever's in the cell: down a column, they're in line. */
  td.hasgo {
    padding-right: 26px;
  }
  .go {
    position: absolute;
    top: 0;
    bottom: 0;
    right: 8px;
    width: 18px;
    border: none;
    background: none;
    padding: 0;
    color: var(--accent);
    font-size: 12px;
    cursor: pointer;
  }
  .go:hover {
    color: var(--text);
  }
  .rfold {
    border: none;
    background: none;
    padding: 0 4px 0 0;
    color: var(--text-2);
    cursor: pointer;
  }
  .chip {
    display: inline-block;
    border: 1px solid var(--line-strong);
    border-radius: 9px;
    padding: 0 7px;
    line-height: 16px;
    font-size: 11px;
    color: var(--text-2);
  }
  .chip.dashed {
    border-style: dashed;
  }
  .chip.inferred {
    color: var(--good);
    border-color: var(--good);
  }
  .chip.teaches {
    color: var(--violet);
    border-color: var(--violet);
    background: var(--violet-bg);
  }
  /* Rows on the move (E774): where they'd go. */
  tr.into > td {
    box-shadow: inset 0 2px 0 var(--accent);
  }
  tr.intoend > td {
    box-shadow: inset 0 -2px 0 var(--accent);
  }
  /* Something dragged in: the cells that take it. */
  td.cell.takes {
    background: var(--picked);
    box-shadow: inset 0 0 0 1px var(--accent);
  }
  td.cell.takesnot {
    opacity: 0.45;
  }
  .chip.rv-add {
    color: var(--good);
    border-color: var(--good);
  }
  .chip.rv-change,
  .chip.rv-rename {
    color: var(--accent);
    border-color: var(--accent);
  }
  .chip.rv-problem {
    color: var(--error);
    border-color: var(--error);
  }
  .chip.toset,
  .chip.toreview {
    color: var(--warn);
    border-color: var(--warn);
  }
  .ed {
    position: absolute;
    inset: 1px;
    width: calc(100% - 2px);
    box-sizing: border-box;
    font: inherit;
    font-style: normal;
    padding: 0 7px;
    border: 2px solid var(--accent);
    border-radius: 0;
    background: var(--panel);
    color: var(--text);
  }
  .drop,
  .flag {
    position: absolute;
    top: 100%;
    left: 0;
    z-index: 6;
    min-width: 100%;
    background: var(--panel);
    border: 1px solid var(--line-strong);
    border-radius: 4px;
    box-shadow: 0 4px 14px var(--shadow);
    white-space: nowrap;
    font-style: normal;
  }
  /* A choice and what it is, in two columns in line. */
  .drop {
    display: grid;
    grid-template-columns: max-content 1fr;
    grid-auto-rows: max-content;
    align-content: start;
    column-gap: 18px;
    padding: 3px;
    max-width: 520px;
    max-height: min(400px, 60vh);
    overflow: hidden auto;
  }
  [data-tone="di"] {
    color: var(--accent);
  }
  [data-tone="do"] {
    color: var(--warn);
  }
  [data-tone="ai"] {
    color: var(--good);
  }
  [data-tone="ao"] {
    color: var(--violet);
  }
  .dgroup {
    grid-column: 1 / -1;
    padding: 5px 8px 1px;
    color: var(--text-2);
    font-size: 11px;
    font-weight: 600;
  }
  .dhead {
    grid-column: 1 / -1;
    padding: 3px 8px 5px;
    color: var(--text-3);
    font-size: 11px;
  }
  .opt {
    display: grid;
    grid-template-columns: subgrid;
    grid-column: 1 / -1;
    align-items: baseline;
    border: none;
    background: none;
    text-align: left;
    padding: 4px 8px;
    color: var(--text);
    font-size: 12px;
  }
  .opt:hover,
  .opt.hi {
    background: var(--picked);
  }
  .opt .says {
    color: var(--text-3);
    white-space: normal;
  }
  .opt .sw {
    display: inline-flex;
    align-items: center;
    gap: 6px;
  }
  .opt.extra {
    border-top: 1px solid var(--line);
    color: var(--accent);
  }
  .flag {
    display: flex;
    flex-direction: column;
    gap: 4px;
    padding: 8px 10px;
    min-width: 320px;
    color: var(--text);
  }
  .flag > strong {
    color: var(--error);
  }
  .flag .want {
    display: flex;
    align-items: center;
    gap: 6px;
  }
  .flag .kept {
    color: var(--text-3);
    font-size: 11px;
  }
  td.dotc {
    text-align: center;
    padding: 0;
    overflow: visible;
  }
  /* The little dot (v0.9 E468's, on Parts' rows since E473): a warning amber, an error red. */
  .dotc .cdot {
    position: relative;
    top: 0;
    right: 0;
    display: inline-block;
    width: 7px;
    height: 7px;
    border-radius: 50%;
    background: var(--warn);
    vertical-align: middle;
  }
  .dotc .cdot.err {
    background: var(--error);
  }
  /* A drop-down cell's ▾ (v0.9 E473): at its right, faint till its row's hovered. */
  /* A date's calendar (E776), at its cell's right as a drop-down's ▾ is. */
  td.cell .dt {
    float: right;
    height: 0;
    margin: -4px -3px 0 0;
  }
  td.cell .dd {
    float: right;
    border: 0;
    background: none;
    padding: 0 2px;
    margin: 0;
    font-size: 10px;
    line-height: inherit;
    color: var(--text-3);
    cursor: pointer;
  }
  tr.row:hover td.cell .dd,
  td.cell.at .dd {
    color: var(--text-2);
  }
  /* Check's mark on its row (R36), the shared `pt-dot` (v0.9 E382): its size here. */
  .dotc .pt-dot {
    display: inline-block;
    min-width: 15px;
    height: 15px;
    border-radius: 8px;
    padding: 0 4px;
    box-sizing: border-box;
    font-size: 10px;
    line-height: 15px;
    color: var(--on-fill);
  }
  .none {
    padding: 8px 12px;
    color: var(--text-3);
  }
  .foot {
    display: flex;
    align-items: center;
    gap: 16px;
    padding: 6px 12px;
    border-top: 1px solid var(--line);
    font-size: 12px;
    color: var(--text-2);
  }
  /* One line: what's picked and shown whole, and of its keys those there's room for, each whole or not there. */
  .foot .keys {
    flex: 1 1 0;
    min-width: 0;
    height: 1.35em;
    display: flex;
    flex-wrap: wrap;
    gap: 4px 16px;
    overflow: hidden;
    white-space: nowrap;
    line-height: 1.35em;
  }
  .foot .count {
    flex: none;
    white-space: nowrap;
  }
  .foot .key strong {
    color: var(--text);
    font-weight: 600;
  }
  .foot .count {
    color: var(--text-3);
  }
  .foot .filt {
    color: var(--accent);
  }
  /* A head's label, its sort and its filter (v0.9 E506). */
  .th {
    display: flex;
    align-items: center;
    gap: 2px;
    min-width: 0;
  }
  .th {
    height: 16px;
  }
  .th .hl {
    white-space: nowrap;
    flex: 1;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  /* A heading on two lines (v0.9 E868), and the rest of them as tall. */
  .th.two {
    height: 30px;
  }
  .th .hl.wrap {
    white-space: normal;
    line-height: 1.2;
  }
  .hb {
    flex: none;
    border: none;
    background: none;
    padding: 0 2px;
    font-size: 9px;
    line-height: 14px;
    color: var(--text-3);
    cursor: pointer;
  }
  .hb:hover,
  .hb.on {
    color: var(--accent);
  }
  /* Shown on its head hovered, or where it's in use (v0.9 E506, 2 of 2): a narrow column (Schedules') keeps its name. */
  .hb {
    display: none;
  }
  th:hover .hb,
  th:focus-within .hb,
  .hb.on {
    display: inline-block;
  }
  thead th.filtered {
    box-shadow: inset 0 -2px 0 var(--accent);
    /* Filtering, its heading in the accent with its funnel, hovered or not (v0.9 E590). */
    color: var(--accent);
  }
  /* The funnel (v0.9 E590, ruled 06:54): as tall as the ▲▼ beside it and in line with them, not the words' height. */
  .hb.flt {
    padding: 0 2px;
    vertical-align: middle;
  }
  .hb.flt :global(svg) {
    width: 9px;
    height: 9px;
    stroke-width: 2.6;
  }
  th:hover .hb.flt,
  th:focus-within .hb.flt,
  .hb.flt.on {
    display: inline-flex;
    align-items: center;
    height: 14px;
  }
  .fpop {
    position: fixed;
    z-index: calc(var(--z-popup) + 1);
    width: 220px;
    display: flex;
    flex-direction: column;
    gap: 4px;
    padding: 6px;
    background: var(--panel);
    border: 1px solid var(--line-strong);
    border-radius: 4px;
    box-shadow: 0 4px 14px var(--shadow);
    font-size: 12px;
  }
  .fvals {
    max-height: 220px;
    overflow: auto;
    display: flex;
    flex-direction: column;
  }
  .fv {
    display: flex;
    align-items: center;
    gap: 6px;
    padding: 2px 2px;
    white-space: nowrap;
  }
  .fv.all {
    border-bottom: 1px solid var(--line);
  }
  .fbtns {
    display: flex;
    justify-content: flex-end;
    gap: 6px;
  }
  .fveil {
    position: fixed;
    inset: 0;
    z-index: var(--z-popup);
  }
  .grow {
    flex: 1;
  }
</style>
