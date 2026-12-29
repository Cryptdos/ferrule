<script lang="ts" module>
  import type { HeldFields } from "../../core/valuefields";
  /** A cell as a grid draws it (v0.9 E419's, the one grid: §2a). */
  export interface GCell {
    text: string;
    /** Repeated from the row above's thing (a plant's tag on its later rows): grey. */
    grey?: boolean;
    /** Worked out and not yet kept (a description from its tag, v0.9 E296): grey italic. */
    worked?: boolean;
    /** Bold (a plant's tag on its first row). */
    strong?: boolean;
    /** What stands in for a value it hasn't got, faint: where a thing with no tag is (the Table's *Tag*, v0.9 E466). */
    faint?: boolean;
    /** A value kept as typed that isn't right, with what's meant (*Use it*). */
    wrong?: { says: string; meant?: string; meantWord?: string };
    /** An IO type's badge in its colour. */
    badge?: string;
    /** A chip: E420's *~ drawing* or *Design only* (dashed). */
    chip?: { text: string; dashed?: boolean; title?: string };
    /** A wire colour's swatch before its words (an IEC code: a schedule's *Colour*, v0.9 E424). */
    swatch?: string;
    title?: string;
    /** What its editor starts with where its words aren't its value (*none yet*, *as its label*: empty, v0.9 E477). */
    editValue?: string;
    /** A ↗ after its words that goes to its row's thing (the Table's, v0.9 E477), with this on hover; `ongo` goes. */
    go?: string;
    /**
     * It doesn't apply to its row (v0.9 E503): hatched, never picked by a click or a drag across it, skipped by a paste
     * and a fill; its hover says so.
     */
    dead?: boolean;
    /** A fixed tag or wire number (v0.9 E507): a small flag before its words, drawn as the app's marks are. */
    fixed?: boolean;
    /**
     * A tick box (v0.9 E537), its `text` *Yes* or *No* (copied, sorted and filtered so): a click on its box, or Space or
     * Enter with its cell picked, sets it to the other through `oncommit` (several picked in its column, `oncommitmany`).
     * Typing doesn't edit it.
     */
    tick?: boolean;
    /**
     * A value made of several (v0.9 E568): what it's made of, its fields and how they make its words (`text`, shown
     * joined), and how it's saved. The grid opens its *Values* window for it on a double-click, Enter or F2, and on a key
     * typed, that key in its first box; cells pasted into it fill its fields in order, anything else refused, saying
     * why; it's never typed in as words, nor cleared. Copied, it's its words, flat (07:25).
     */
    fields?: HeldFields;
  }
  /** A row: its cells by column, its number, Check's mark at its end; a set's row folds open (v0.9 E420). */
  export interface GRow {
    id: string;
    n?: number;
    cells: Record<string, GCell>;
    /** `dot`: the little dot E468 puts by a setting Check warns of, in place of a count (Parts' grid, v0.9 E473). */
    mark?: { level: "error" | "warning"; n: number; title: string; dot?: boolean };
    fold?: { open: boolean };
    /** One of a set's rows, under its set's. */
    indent?: boolean;
  }
  /** A group under its heading (or none, not grouped), and the empty row at its foot. */
  export interface GGroup {
    key: string;
    head?: { label: string; sub: string; right?: { text: string; level: "warning" | "error" } };
    folded?: boolean;
    rows: GRow[];
    /** The empty row at its foot (v0.9 E419): its words, and the columns it takes, each with what it's for. */
    empty?: { hint: string; cols: Record<string, string> };
  }
  export interface GCol {
    key: string;
    label: string;
    w: number;
    /** A drop-down column (Parts' *Device*, v0.9 E473, mock-up 09): each cell it can be set in shows its ▾. */
    drop?: boolean;
  }
  export interface GChoices {
    head?: string;
    list: { text: string; says?: string }[];
    /** An item at the drop-down's foot (*Set up its terminals…*). */
    extra?: { text: string; says?: string; run: () => void };
  }
  /** What's picked, for a copy: its rows (never a heading or an empty row) and its columns. */
  export interface GPick {
    rows: { row: GRow; group: GGroup }[];
    cols: string[];
  }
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
  import { held, ctrlHeld, type KeyRow } from "../keys";
  import TypeBadge from "./TypeBadge.svelte";
  import Icon from "./Icon.svelte";
  import { natural } from "../../core/plantsort";
  import { fillDown, findsIn, replacedIn } from "../../core/grid";
  import { portal } from "../portal";
  import Swatch from "./Swatch.svelte";
  import ContextMenu, { type MenuItem } from "./ContextMenu.svelte";
  import { clipboardText, holdCopy } from "../heldcopy";
  import ValuesWindow from "./ValuesWindow.svelte";
  import Modal, { floatNextAt } from "./Modal.svelte";
  import { placeOf } from "../places";
  import { readCells, splitCells } from "../../core/valuefields";

  let {
    groups,
    cols,
    readonly = false,
    label = "The grid",
    editable = () => false,
    choices,
    oncommit,
    oncommitmany,
    onempty,
    onuse,
    onfold,
    onrowfold,
    copy,
    onpaste,
    onduplicate,
    footKeys = [],
    count = "",
    aside,
    flash,
    onpick,
    ongo,
    copied,
    markHead = "",
    undo,
    redo,
    onsetmany,
    replaceable,
    menuItems,
  }: {
    groups: GGroup[];
    cols: GCol[];
    readonly?: boolean;
    label?: string;
    editable?: (row: GRow, col: string) => boolean;
    choices?: (row: GRow, col: string) => GChoices | undefined;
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
    onrowfold?: (row: GRow) => void;
    /** A copy's text: the owner's; by default the cells' words, a line a row, a tab between. */
    copy?: (pick: GPick) => string;
    onpaste?: (text: string, at: { row?: GRow; group: GGroup; col: string }) => void;
    onduplicate?: (rows: GRow[]) => void;
    /** Its keys along its foot (R41: `keys.ts`'s rows). */
    footKeys?: KeyRow[];
    /** What it holds, at its foot's right. */
    count?: string;
    /** Beside it, its owner's fly-out. */
    aside?: Snippet;
    flash?: (said: string) => void;
    /** What's picked, said whenever it changes (the Table's bulk changes act on its rows, v0.9 E425). */
    onpick?: (pick: GPick) => void;
    /** A cell's ↗ pressed (v0.9 E477): its row's thing gone to. Picking a row goes nowhere. */
    ongo?: (row: GRow) => void;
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
    /** Its owner's items on its right-click menu (v0.9 E528: the Table's and Parts' *Fix tag* and *Unfix*), for what's picked. */
    menuItems?: (pick: GPick) => { label: string; run: () => void; title?: string }[];
  } = $props();

  /**
   * Sort and filter from a column's head (v0.9 E506, ruled 21:36: both, in every grid): a head's ▲▼ sorts its column up,
   * then down, then back to the grid's own order; its ▾ filters it to the values ticked, as a spreadsheet's filter. Grouped
   * grids keep their groups, sorted and filtered within them; a set's rows (`indent`) stay with the row over them. Kept
   * while the grid is open, never in the project.
   */
  let sortCol: { key: string; dir: 1 | -1 } | null = $state(null);
  let filters: Record<string, string[]> = $state({});
  const cellText = (r: GRow, k: string) => r.cells[k]?.text ?? "";
  const passes = (r: GRow) => Object.entries(filters).every(([k, allowed]) => allowed.includes(cellText(r, k)));
  function shaped(rows: GRow[]): GRow[] {
    const units: GRow[][] = [];
    for (const r of rows) {
      if (r.indent && units.length) units[units.length - 1]!.push(r);
      else units.push([r]);
    }
    let us = Object.keys(filters).length ? units.filter((u) => u.some(passes)) : units;
    if (sortCol) {
      const { key, dir } = sortCol;
      us = [...us].sort((a, b) => dir * natural(cellText(a[0]!, key), cellText(b[0]!, key)));
    }
    return us.flat();
  }
  const filtering = $derived(Object.keys(filters).length > 0);
  const view = $derived(sortCol || filtering ? groups.map((g) => ({ ...g, rows: shaped(g.rows) })) : groups);
  const rowsAll = $derived(groups.reduce((n, g) => n + g.rows.length, 0));
  const rowsShown = $derived(view.reduce((n, g) => n + g.rows.length, 0));
  /** A head's ▲▼: up, down, then its own order. */
  function cycleSort(key: string) {
    sortCol = sortCol?.key !== key ? { key, dir: 1 } : sortCol.dir === 1 ? { key, dir: -1 } : null;
  }
  /** Sorted one way by a column (its menu's *Sort A to Z*, *Z to A*, v0.9 E528). */
  export function sortBy(key: string, dir: 1 | -1) {
    sortCol = { key, dir };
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
    filterQ = "";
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
      if (!placeOf("win.find")) {
        const host = (box?.closest(".window") as HTMLElement | null) ?? box;
        const r = host?.getBoundingClientRect();
        if (r) floatNextAt(Math.max(8, Math.round(r.left + r.width / 2 - 160)), Math.max(8, Math.round(r.top + r.height / 2 - 100)));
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
  /** The next find after the cell picked, picked and brought into view. */
  function findNext() {
    if (!found.length) return;
    const now = at ? at.i * 10000 + at.c : -1;
    const next = found.find((f) => f.i * 10000 + f.c > now) ?? found[0]!;
    pick(next.i, next.c);
  }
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
    void tick().then(findNext);
  }
  /** *Replace all*: over every row shown, or the cells picked alone; one undo, the toast saying how many. */
  function replaceAll() {
    if (!onsetmany || !findQ) return;
    const sets = replaceSets(replaceRows());
    if (!sets.length) return flash?.(found.length ? "Found, but nothing a replace changes" : "Nothing found");
    clearCopied();
    onsetmany(sets);
    flash?.(`Replaced in ${sets.length} cell${sets.length === 1 ? "" : "s"}`);
  }
  function onFindKey(e: KeyboardEvent) {
    if (e.key === "Enter") {
      e.preventDefault();
      findNext();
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
  const total = $derived(cols.reduce((a, c) => a + c.w, 0));
  /**
   * Wider than its columns, the grid fills its box (ruled 24 Dec 2026, 21:39): its columns grow in proportion, the row
   * number's and the mark's as they are. Narrower, it scrolls sideways at its columns' own widths.
   */
  let boxW = $state(0);
  /** The mark's column: wider where it's named (v0.9 E473). */
  const markW = $derived(markHead ? 44 : 28);
  const scale = $derived(boxW > 0 && total > 0 ? Math.max(1, (boxW - 48 - markW) / total) : 1);
  const widthOf = (c: GCol) => Math.floor(c.w * scale);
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

  /**
   * A cell being edited: what's typed, the drop-down's choice lit, whether anything's been typed since it opened, and the
   * rows of its column picked with it that take what's set (v0.9 E467), where there are others.
   */
  let edit = $state<{ i: number; c: number; value: string; hi: number; typed: boolean; many?: GRow[] } | null>(null);
  let input: HTMLInputElement | undefined = $state();

  function canEdit(l: Line | undefined, c: string | undefined): boolean {
    if (readonly || !l || !c || l.kind === "head") return false;
    if (l.kind === "empty") return c in (l.g.empty?.cols ?? {});
    return editable(l.r, c);
  }
  /** The drop-down's choices for the cell being edited, filtered by what's typed. */
  const drop = $derived.by((): GChoices | undefined => {
    if (!edit || !choices) return undefined;
    const l = nav[edit.i];
    const c = cols[edit.c]?.key;
    if (!l || l.kind !== "row" || !c) return undefined;
    const got = choices(l.r, c);
    if (!got) return undefined;
    const t = edit.typed ? edit.value.trim().toLowerCase() : "";
    // Set for several picked: its head says so (mock-up 12's *Device, for the 4 cells picked*).
    const head = edit.many ? `${cols[edit.c]!.label}, for the ${edit.many.length} cells picked` : got.head;
    return { ...got, ...(head ? { head } : {}), list: t ? got.list.filter((o) => o.text.toLowerCase().includes(t)) : got.list };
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
    if (c.left < b.left + 48) box.scrollLeft -= b.left + 48 - c.left;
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
  /** A row picked by its id from outside the grid (a part picked by Check's *Show*, v0.9 E473): its first cell, in view. */
  export function pickRow(id: string) {
    const i = nav.findIndex((l) => l.kind === "row" && l.r.id === id);
    if (i >= 0) pick(i, 0);
  }
  /**
   * Rows picked by their ids from outside the grid (Parts' *Like these*, v0.9 E473): each row whole, rows next to each
   * other one range, as a drag down them would, the rest as Ctrl and a drag adds them.
   */
  export function pickRows(ids: string[]) {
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
    more = rs;
    anchor = { i: end.i0, c: 0 };
    at = { i: end.i1, c: cols.length - 1 };
    void tick().then(inView);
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
      const to = (i: number) => ids.indexOf(was[i] ?? "\u0000");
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
  async function startEdit(first?: string) {
    if (!at) return;
    // A tick box isn't typed in (v0.9 E537): Enter, F2 or a double-click ticks or unticks it.
    if (tickAt()) return void flipTick();
    const l = nav[at.i];
    const c = cols[at.c]?.key;
    if (!canEdit(l, c)) return;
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
    edit = { i: at.i, c: at.c, value: first ?? now, hi: -1, typed: first !== undefined, ...(many.length > 1 ? { many } : {}) };
    await tick();
    input?.focus({ preventScroll: true });
    if (first === undefined) input?.select();
  }
  /** Pick a row again by its id after a change that may move it, in the same column. */
  async function repick(id: string | void, c: number) {
    if (!id) return;
    await tick();
    const i = nav.findIndex((l) => l.kind === "row" && l.r.id === id);
    if (i >= 0) pick(i, c);
  }
  function commit(value: string, move: "down" | "right" | "left" | "" = "") {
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
    if (l.kind === "row") void repick(oncommit?.(l.r, c, value), e.c);
    else if (l.kind === "empty" && value.trim()) void repick(onempty?.(l.g, c, value), e.c);
    if (move === "down") pick(e.i + 1, e.c);
    else if (move === "right") pick(e.i, e.c + 1);
    else if (move === "left") pick(e.i, e.c - 1);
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
    if (e.key === "ArrowDown" && n) {
      e.preventDefault();
      edit = { ...edit, hi: (edit.hi + 1) % n };
    } else if (e.key === "ArrowUp" && n) {
      e.preventDefault();
      edit = { ...edit, hi: edit.hi <= 0 ? n - 1 : edit.hi - 1 };
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (edit.hi >= 0 && edit.hi === list.length && drop?.extra) return runExtra();
      commit(edit.hi >= 0 ? list[edit.hi]!.text : edit.value);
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
  const plainCopy = (p: GPick) => p.rows.map((x) => p.cols.map((c) => (x.row.cells[c]?.text ?? "").replace(/[\t\n]/g, " ")).join("\t")).join("\n");
  /**
   * What's copied, marked in the grid till it's pasted (v0.9 E502, as drafted): ringed with a moving dashed line in the
   * grid's accent till Esc, an edit or the next copy; a paste leaves it, so it can be pasted again. Held by row and column,
   * so it follows its cells as the rows are sorted or filtered.
   */
  let copiedCells: Set<string> = $state(new Set());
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
  const active = () => !!box && !edit && box === document.activeElement;
  $effect(() => {
    const onCopy = (e: ClipboardEvent) => {
      if (!active()) return;
      const p = picked();
      if (!p.rows.length) return;
      const text = (copy ?? plainCopy)(p);
      holdCopy(text);
      e.clipboardData?.setData("text/plain", text);
      e.preventDefault();
      markCopied(p);
      flash?.(copied ? copied(p.rows.length, p.rows.length * p.cols.length) : `Copied ${p.rows.length} row${p.rows.length === 1 ? "" : "s"}: paste them in a spreadsheet${onpaste ? ", or back here through the review" : ""}`);
    };
    const onPaste = (e: ClipboardEvent) => {
      if (!active() || (!onpaste && !severalAt())) return;
      const text = e.clipboardData?.getData("text/plain") ?? "";
      if (!text.trim()) return;
      e.preventDefault();
      pasteText(text);
    };
    const up = () => (dragging = false);
    document.addEventListener("copy", onCopy);
    document.addEventListener("paste", onPaste);
    window.addEventListener("pointerup", up);
    return () => {
      document.removeEventListener("copy", onCopy);
      document.removeEventListener("paste", onPaste);
      window.removeEventListener("pointerup", up);
    };
  });

  /**
   * A cell's drop-down kept inside its grid (v0.9 E656, ruled 23:58): one that would run past the grid's right edge opens
   * leftward, its right edge on the cell's; past its foot, upward, where there's room above.
   */
  function fitDrop(node: HTMLElement) {
    const grid = node.closest(".scroll") as HTMLElement | null;
    if (!grid) return;
    const b = grid.getBoundingClientRect();
    const r = node.getBoundingClientRect();
    if (r.right > b.right - 2) {
      node.style.left = "auto";
      node.style.right = "0";
    }
    if (r.bottom > b.bottom - 2 && r.height < r.top - b.top) {
      node.style.top = "auto";
      node.style.bottom = "100%";
    }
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
    if (several) return pasteSeveral(several, text);
    if (!onpaste) return;
    const l = at ? nav[at.i] : undefined;
    const g = l?.g ?? groups[groups.length - 1];
    if (!g) return;
    onpaste(text, { ...(l?.kind === "row" ? { row: l.r } : {}), group: g, col: at ? cols[at.c]!.key : cols[0]!.key });
  }

  /**
   * A right-click menu in the grid (v0.9 E528, ruled 21:45), each item with its key: *Copy*, *Paste*, *Clear* (where it
   * can be cleared), *Sort A to Z* and *Z to A* by this column, *Filter to this value*, *Find…*, *Go to it ↗* (where its row
   * goes to a part), and its owner's (the Table's and Parts' *Fix tag* and *Unfix*); *Fill series* where several cells are
   * picked under a first one ending in a figure (v0.9 E504). A read-only grid's: *Copy*, *Sort* and *Filter*. A cell not
   * picked is picked by the right-click first, as a spreadsheet's.
   */
  let menuAt: { x: number; y: number; i: number; c: number } | null = $state(null);
  function onMenu(e: MouseEvent, i: number, c: number) {
    e.preventDefault();
    if (edit) commit(edit.value);
    if (!inRange(i, c) && !deadAt(i, c)) pick(i, c);
    menuAt = { x: e.clientX, y: e.clientY, i, c };
    box?.focus({ preventScroll: true });
  }
  /** A cell that can be cleared: one typed in, or a drop-down with an empty or *none* choice. */
  function clearTo(r: GRow, k: string): string | null {
    // A value of several isn't cleared (v0.9 E568): it's set in its Values window.
    if (readonly || !editable(r, k) || r.cells[k]?.dead || r.cells[k]?.fields) return null;
    const list = choices?.(r, k)?.list;
    if (!list) return "";
    const none = list.find((o) => o.text === "" || /^none/i.test(o.text));
    return none ? none.text : null;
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
      if (!/\d$/.test(text) || !editable(first, col) || first.cells[col]?.dead || first.cells[col]?.fields || choices?.(first, col)?.list) return [];
      const vals = fillDown(text, p.rows.length, true);
      // A value of several isn't filled (v0.9 E568): it's set in its Values window.
      return p.rows.slice(1).flatMap((x, k) => (editable(x.row, col) && !x.row.cells[col]?.dead && !x.row.cells[col]?.fields ? [{ row: x.row, col, value: vals[k + 1]! }] : []));
    });
  }
  const menuList = $derived.by((): MenuItem[] => {
    if (!menuAt) return [];
    const l = nav[menuAt.i];
    const c = cols[menuAt.c];
    if (!l || l.kind !== "row" || !c) return [];
    const r = l.r;
    const v = cellText(r, c.key);
    const out: MenuItem[] = [
      { label: "Copy", key: "Ctrl+C", run: menuCopy },
    ];
    if (!readonly && (onpaste || r.cells[c.key]?.fields)) out.push({ label: "Paste", key: "Ctrl+V", run: () => void menuPaste() });
    if (!readonly && onsetmany) {
      const clears = cellsPicked().flatMap((x) => {
        const to = clearTo(x.row, x.col);
        return to === null ? [] : [{ ...x, value: to }];
      });
      // Its key shown (v0.9 E674): Delete empties them as Clear does.
      out.push({ label: "Clear", key: "Delete", run: () => (clearCopied(), onsetmany(clears)), off: !clears.length, title: clears.length ? "Empty the cells picked that can be emptied" : "Nothing picked can be emptied" });
      const series = seriesSets();
      if (series.length) out.push({ label: "Fill series", run: () => (clearCopied(), onsetmany(series), flash?.(`Filled ${series.length} cell${series.length === 1 ? "" : "s"}`)), title: "The first picked cell's figure counted on down the rest picked (FAN 1, FAN 2…): one undo" });
    }
    out.push({ label: `Sort A to Z by ${c.label}`, run: () => sortBy(c.key, 1), sep: true });
    out.push({ label: `Sort Z to A by ${c.label}`, run: () => sortBy(c.key, -1) });
    out.push({ label: `Filter to “${v || "(blank)"}”`, run: () => filterTo(c.key, [v]) });
    if (!readonly) out.push({ label: "Find…", key: "Ctrl+F", run: openFind, sep: true });
    if (!readonly && ongo && Object.values(r.cells).some((x) => x.go)) out.push({ label: "Go to it ↗", run: () => ongo(r), title: Object.values(r.cells).find((x) => x.go)?.go });
    const extra = readonly ? [] : (menuItems?.(picked()) ?? []);
    extra.forEach((x, k) => out.push({ ...x, ...(k === 0 ? { sep: true } : {}) }));
    return out;
  });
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
    if (ctrl && e.key.toLowerCase() === "z" && undo) {
      e.preventDefault();
      if (held(e, "grid-redo") && redo) redo();
      else undo();
      return;
    }
    if (ctrl && e.key.toLowerCase() === "y" && redo) {
      e.preventDefault();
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
    if (ctrl && e.key.toLowerCase() === "d" && onduplicate) {
      // Duplicate ×n on the picked rows (v0.9 E419), as Ctrl+D copies in Panel.
      e.preventDefault();
      const rows = picked().rows.map((x) => x.row);
      if (rows.length) onduplicate(rows);
      return;
    }
    if (ctrl || held(e, "menu-alt")) return;
    if (!nav.length) return;
    // Delete empties the cells picked that can be emptied (v0.9 E674, ruled 23:58), as *Clear* does and a spreadsheet:
    // one undo, a cell already empty left as it is.
    if (e.key === "Delete" && !readonly && onsetmany && at) {
      e.preventDefault();
      const clears = cellsPicked().flatMap((x) => {
        const to = clearTo(x.row, x.col);
        return to === null || cellText(x.row, x.col) === to ? [] : [{ ...x, value: to }];
      });
      if (clears.length) {
        clearCopied();
        onsetmany(clears);
      }
      return;
    }
    const here = at ?? { i: 0, c: 0 };
    const ext = held(e, "grid-range");
    switch (e.key) {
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
        return pick(here.i, 0);
      case "End":
        e.preventDefault();
        return pick(here.i, cols.length - 1);
      case "Enter":
      case "F2":
        e.preventDefault();
        if (!at) return pick(0, 0);
        return void startEdit();
      case "Escape":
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
  function enter(i: number, c: number) {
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

<!-- A row, its column first (the fly-out's page, as `Flyout` asks): the grid and its foot, then its owner's fly-out. -->
<div class="dgrid">
  <div class="gcol">
    {#if finding}
      <!-- Find and replace (v0.9 E509, E510), as a spreadsheet's: a window of its own (v0.9 E587, a bar over the grid's top
           right before), off the grid so nothing under it is hidden, centred on its window to start; Esc closes it. -->
      <Modal title="Find and replace" store="find" width={320} onclose={closeFind}>
        <div class="findbar" role="search" aria-label="Find and replace">
          <input bind:this={findBox} type="search" placeholder="Find" bind:value={findQ} onkeydown={onFindKey} aria-label="Find" />
          <span class="nfound">{findQ ? `${found.length} found` : ""}</span>
          {#if onsetmany && !readonly}<input type="text" placeholder="Replace with" bind:value={replQ} onkeydown={onFindKey} aria-label="Replace with" />{/if}
          <div class="frow">
            <label title="Find and replace in the cells picked as it opened alone (a whole row picked is all its cells); unticked, every row shown"><input type="checkbox" checked={onlyPicked} onchange={(e) => keepToPicked(e.currentTarget.checked)} /> Only the cells picked</label>
            <label><input type="checkbox" bind:checked={matchCase} /> Match case</label>
          </div>
          <div class="frow btns">
            <button type="button" class="small" disabled={!found.length} onclick={findNext} title="The next cell it's in (Enter)">Find next</button>
            {#if onsetmany && !readonly}
              <button type="button" class="small" disabled={!found.length} onclick={replaceOne} title="Replace it in the cell picked, then find the next">Replace</button>
              <button type="button" class="small" disabled={!found.length} onclick={replaceAll} title={onlyPicked ? "Replace it in every cell picked: one undo" : "Replace it in every row shown: one undo"}>Replace all</button>
            {/if}
          </div>
        </div>
      </Modal>
    {/if}
    <!-- Nothing in it is dragged as words (v0.9 E467): a drag picks cells. -->
    <div class="scroll" bind:this={box} bind:clientWidth={boxW} style:--head-y="{headY}px" tabindex="0" role="grid" aria-label="{label}: arrows move{readonly ? ', Ctrl+C copies' : ', Enter edits'}" aria-readonly={readonly} aria-rowcount={nav.length} onkeydown={onKey} ondragstart={(e) => e.preventDefault()}>
      <table style:width="{48 + shownTotal + markW}px">
        <colgroup>
          <col style:width="48px" />
          {#each cols as c (c.key)}<col style:width="{widthOf(c)}px" />{/each}
          <col style:width="{markW}px" />
        </colgroup>
        <thead>
          <tr>
            <!-- Its corner picks every row and column shown (v0.9 E508), as Ctrl+A does, as a spreadsheet's corner. -->
            <!-- Clicked again with everything picked, nothing (v0.9 E588); its title says which it does. -->
            <th class="n corner" onclick={() => ((allPicked() ? pickNone() : pickAll()), box?.focus({ preventScroll: true }))} title={allPicked() ? "Pick nothing" : "Pick everything shown (Ctrl+A)"} aria-label={allPicked() ? "Pick nothing" : "Pick everything shown"}></th>
            {#each cols as c, ci (c.key)}
              {@const sorted = sortCol?.key === c.key ? sortCol.dir : 0}
              <th class:lit={colLit(ci)} class:filtered={!!filters[c.key]} onclick={(e) => pickColumn(ci, e)} title="Pick the column">
                <div class="th">
                  <span class="hl">{c.label}</span>
                  <!-- Sort and filter from its head (v0.9 E506): ▲▼ up, down, then its own order; ▾ its values ticked. -->
                  <button type="button" class="hb srt" class:on={!!sorted} title={sorted === 1 ? "Sorted A to Z: again, Z to A" : sorted === -1 ? "Sorted Z to A: again, its own order" : "Sort A to Z"} aria-label="Sort by {c.label}" onclick={(e) => (e.stopPropagation(), cycleSort(c.key))}>{sorted === 1 ? "▲" : sorted === -1 ? "▼" : "▲▼"}</button>
                  <button type="button" class="hb flt" class:on={!!filters[c.key]} title={filters[c.key] ? `Filtered to ${filters[c.key]!.length} of its values` : "Filter it"} aria-label="Filter {c.label}" onclick={(e) => (e.stopPropagation(), openFilter(c.key, e))}><Icon name="funnel" size={9} /></button>
                </div>
              </th>
            {/each}
            <th class="mh">{markHead}</th>
          </tr>
        </thead>
        <tbody>
          {#each lines as l (l.kind === "head" ? `h:${l.g.key}` : l.kind === "row" ? `r:${l.r.id}` : `e:${l.g.key}`)}
            {#if l.kind === "head"}
              <tr class="ghead" onclick={() => onfold?.(l.g.key)}>
                <td colspan={cols.length + 2}>
                  <span class="fold">{l.g.folded ? "▸" : "▾"}</span>
                  <strong>{l.g.head!.label}</strong>
                  {#if l.g.head!.sub}<span class="sub"> · {l.g.head!.sub}</span>{/if}
                  <!-- What's left in it, at the heading's right (Parts', v0.9 E473, as its list's heading had it). -->
                  {#if l.g.head!.right}<span class="gright" class:error={l.g.head!.right.level === "error"}>{l.g.head!.right.text}</span>{/if}
                </td>
              </tr>
            {:else if l.kind === "row"}
              <tr class="row" class:indent={l.r.indent}>
                <td class="n" class:lit={rowLit(l.i)} onpointerdown={(e) => e.button === 0 && (e.preventDefault(), pickLine(l.i, e))} title="Pick the row">{l.num}</td>
                {#each cols as c, ci (c.key)}
                  {@const cell = l.r.cells[c.key] ?? { text: "" }}
                  {@const isAt = !!at && at.i === l.i && at.c === ci}
                  <td
                    class="cell {c.key} {copiedEdges(l.i, ci)}"
                    class:at={isAt}
                    class:inrange={inRange(l.i, ci) && !cell.dead}
                    class:dead={!!cell.dead}
                    class:found={foundSet.has(`${l.i}:${ci}`) && canReplace(l.r, c.key)}
                    class:foundfaint={foundSet.has(`${l.i}:${ci}`) && !canReplace(l.r, c.key)}
                    class:grey={cell.grey}
                    class:worked={cell.worked}
                    class:strong={cell.strong}
                    class:faint={cell.faint}
                    class:wrong={!!cell.wrong}
                    class:ro={!canEdit(l, c.key)}
                    class:tickc={cell.tick !== undefined}
                    title={cell.title ?? ""}
                    onpointerdown={(e) => down(e, l.i, ci)}
                    onpointerenter={() => enter(l.i, ci)}
                    ondblclick={() => void startEdit()}
                    oncontextmenu={(e) => onMenu(e, l.i, ci)}
                  >
                    {#if edit && edit.i === l.i && edit.c === ci}
                      <input
                        class="ed"
                        bind:this={input}
                        value={edit.value}
                        oninput={(e) => edit && (edit = { ...edit, value: e.currentTarget.value, typed: true, hi: -1 })}
                        onkeydown={onInputKey}
                        onblur={() => edit && edit.i === l.i && edit.c === ci && commit(edit.value)}
                        aria-label={c.label}
                      />
                      {#if drop && (drop.list.length || drop.extra)}
                        <div class="drop" role="listbox" tabindex="-1" data-keep-edit use:fitDrop onmousedown={(e) => e.preventDefault()}>
                          {#if drop.head}<div class="dhead">{drop.head}</div>{/if}
                          {#each drop.list as o, k (o.text)}
                            <button class="opt" class:hi={edit.hi === k} role="option" aria-selected={edit.hi === k} onclick={() => commit(o.text)}><span>{o.text || "—"}</span>{#if o.says}<span class="says">{o.says}</span>{/if}</button>
                          {/each}
                          {#if drop.extra}
                            <button class="opt extra" class:hi={edit.hi === drop.list.length} role="option" aria-selected={edit.hi === drop.list.length} onclick={runExtra}><span>{drop.extra.text}</span>{#if drop.extra.says}<span class="says">{drop.extra.says}</span>{/if}</button>
                          {/if}
                        </div>
                      {/if}
                    {:else}
                      {#if ci === 0 && l.r.fold}<button class="rfold" onclick={(e) => (e.stopPropagation(), onrowfold?.(l.r))} onpointerdown={(e) => e.stopPropagation()} aria-label={l.r.fold.open ? "Fold its rows away" : "Open it, a row each"} title={l.r.fold.open ? "Fold its rows away" : "Open it: a row each"}>{l.r.fold.open ? "▾" : "▸"}</button>{/if}
                      {#if cell.tick !== undefined}<!-- The box drawn from what's stored (v0.9 E679): a click on the box itself had the browser put its own tick back over the one stored, so the click is the span's and the box only shows it. --><!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions --><span class="tkat" class:off={!canEdit(l, c.key)} onclick={(e) => canEdit(l, c.key) && tickClick(e, l.i, ci)} ondblclick={(e) => e.stopPropagation()}><input type="checkbox" class="tk" checked={cell.tick} disabled={!canEdit(l, c.key)} tabindex="-1" aria-label="{c.label}: {l.r.cells[cols[0]!.key]?.text ?? ''}" /></span>
                      {:else if cell.chip}<span class="chip" class:dashed={cell.chip.dashed} title={cell.chip.title ?? ""}>{cell.chip.text}</span>
                      {:else if cell.badge && IO.has(cell.badge) && !cell.wrong}<TypeBadge type={cell.badge as "DI"} />
                      {:else if cell.swatch}<span class="t sw"><Swatch code={cell.swatch} /> {cell.text}</span>
                      {:else}{#if cell.fixed}<span class="fixflag" title="Fixed: Renumber leaves it" aria-label="Fixed"><Icon name="flag" size={11} /></span>{/if}<span class="t">{cell.text}</span>{/if}
                      {#if cell.go}<button type="button" class="go" title={cell.go} aria-label={cell.go} onpointerdown={(e) => e.stopPropagation()} onclick={(e) => (e.stopPropagation(), ongo?.(l.r))}>↗</button>{/if}
                      <!-- A drop-down cell's ▾ (v0.9 E473): pressed, its list opens, as a double-click or Enter does. -->
                      {#if c.drop && canEdit(l, c.key)}<button type="button" class="dd" tabindex="-1" aria-label="{c.label}: its list" title="Its list" onclick={(e) => (e.stopPropagation(), void startEdit())}>▾</button>{/if}
                    {/if}
                    {#if isAt && cell.wrong && !edit}
                      <!-- A wrong value kept as typed (v0.9 E419): what's wrong, and what's meant to use. -->
                      <div class="flag" role="alert" onpointerdown={(e) => e.stopPropagation()}>
                        <strong>{cell.wrong.says}.</strong>
                        {#if cell.wrong.meant}<span class="want"><span>You may want <strong>{cell.wrong.meantWord ?? cell.wrong.meant}</strong>:</span><button class="small" onclick={() => (onuse?.(l.r, c.key, cell.wrong!.meant!), focusGrid())}>Use it</button></span>{/if}
                        <span class="kept">What you typed is kept until it's put right; Check counts it.</span>
                      </div>
                    {/if}
                  </td>
                {/each}
                <td class="mark">{#if l.r.mark?.dot}<span class="cdot" class:err={l.r.mark.level === "error"} title={l.r.mark.title} aria-label={l.r.mark.level === "error" ? "Check finds an error" : "Something to do"}></span>{:else if l.r.mark}<span class="pt-dot {l.r.mark.level}" title={l.r.mark.title}>{l.r.mark.n}</span>{/if}</td>
              </tr>
            {:else}
              <!-- The empty row at a group's foot (v0.9 E419): what it takes, by column; never copied. -->
              <tr class="empty">
                <td class="n"></td>
                {#each cols as c, ci (c.key)}
                  {@const isAt = !!at && at.i === l.i && at.c === ci}
                  <td class="cell {c.key}" class:at={isAt} class:first={ci === 0} class:ro={!canEdit(l, c.key)} onpointerdown={(e) => down(e, l.i, ci)} ondblclick={() => void startEdit()}>
                    {#if edit && edit.i === l.i && edit.c === ci}
                      <input class="ed" bind:this={input} value={edit.value} placeholder={l.g.empty?.cols[c.key] ?? ""} oninput={(e) => edit && (edit = { ...edit, value: e.currentTarget.value, typed: true })} onkeydown={onInputKey} onblur={() => edit && edit.i === l.i && edit.c === ci && commit(edit.value)} aria-label={l.g.empty?.cols[c.key] ?? c.label} />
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
      {#if !nav.length}<p class="none">Nothing shown.</p>{/if}
    </div>
    <!-- Its keys along its foot, brief; then what it holds, *n of m rows* while it's filtered (v0.9 E506). -->
    <div class="foot">
      {#each footKeys as k (k.id)}<span class="key"><strong>{k.key}</strong> {k.does}</span>{/each}
      <span class="grow"></span>
      {#if filtering}<span class="count filt">{rowsShown} of {rowsAll} rows <button type="button" class="small" onclick={() => (filters = {})} title="Show every row again">Clear filters</button></span>{/if}
      <span class="count">{count}</span>
    </div>
    {#if filterAt}
      {@const k = filterAt.key}
      {@const vals = valuesOf(k).filter((v) => !filterQ.trim() || v.toLowerCase().includes(filterQ.trim().toLowerCase()))}
      <!-- A column's filter (v0.9 E506): its values with ticks and a search, as a spreadsheet's. -->
      <div class="fpop" use:portal style:left="{filterAt.x}px" style:top="{filterAt.y}px" role="dialog" aria-label="Filter {cols.find((c) => c.key === k)?.label ?? ''}">
        <input type="search" placeholder="Search its values" bind:value={filterQ} aria-label="Search its values" />
        <label class="fv all"><input type="checkbox" checked={!filters[k]} onchange={(e) => filterTo(k, e.currentTarget.checked ? null : [])} /> Every value</label>
        <div class="fvals">
          {#each vals as v (v)}<label class="fv"><input type="checkbox" checked={isOn(k, v)} onchange={() => toggleValue(k, v)} /> {v || "(blank)"}</label>{/each}
        </div>
        <div class="fbtns"><button type="button" class="small" onclick={() => filterTo(k, null)}>Clear</button><button type="button" class="small" onclick={() => (filterAt = null)}>Done</button></div>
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
    position: absolute;
    top: 30px;
    right: 14px;
    z-index: 8;
    width: 300px;
    display: flex;
    flex-direction: column;
    gap: 5px;
    padding: 8px;
    background: var(--panel);
    border: 1px solid var(--line-strong);
    border-radius: 4px;
    box-shadow: 0 4px 14px var(--shadow);
    font-size: 12px;
  }
  .findbar .nfound {
    color: var(--text-3);
    min-height: 14px;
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
  td.cell.found {
    background: var(--warn-bg);
  }
  td.cell.foundfaint {
    background: linear-gradient(var(--warn-bg), var(--warn-bg));
    opacity: 0.75;
  }
  .scroll {
    flex: 1;
    min-height: 0;
    overflow: auto;
    outline: none;
  }
  .scroll:focus-visible {
    box-shadow: inset 0 0 0 1px var(--accent);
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
    z-index: 2;
    background: var(--raised);
    text-align: left;
    font-weight: 500;
    color: var(--text-2);
    padding: 5px 8px;
    border-bottom: 1px solid var(--line);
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
    padding-right: 10px;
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
    opacity: 0.8;
  }
  /* Worked out and not yet kept (v0.9 E296). */
  td.cell.worked {
    font-style: italic;
    color: var(--text-3);
  }
  td.cell.inrange {
    background: var(--picked);
  }
  /* A cell that doesn't apply to its row (v0.9 E503): fine diagonal lines in the grid's faint line colour. */
  td.cell.dead {
    cursor: not-allowed;
    background: repeating-linear-gradient(135deg, transparent 0 5px, var(--line) 5px 6px);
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
  .ghead td {
    background: var(--hover);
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
  .go {
    border: none;
    background: none;
    padding: 0 0 0 6px;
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
  .drop {
    display: flex;
    flex-direction: column;
    padding: 3px;
    max-height: 260px;
    overflow: auto;
  }
  .dhead {
    padding: 3px 8px 5px;
    color: var(--text-3);
    font-size: 11px;
  }
  .opt {
    display: flex;
    gap: 18px;
    justify-content: space-between;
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
  td.mark {
    text-align: center;
    padding: 0;
    overflow: visible;
  }
  /* The little dot (v0.9 E468's, on Parts' rows since E473): a warning amber, an error red. */
  .mark .cdot {
    display: inline-block;
    width: 7px;
    height: 7px;
    border-radius: 50%;
    background: var(--warn);
    vertical-align: middle;
  }
  .mark .cdot.err {
    background: var(--error);
  }
  /* A drop-down cell's ▾ (v0.9 E473): at its right, faint till its row's hovered. */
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
  .mark .pt-dot {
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
  .th .hl {
    flex: 1;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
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
