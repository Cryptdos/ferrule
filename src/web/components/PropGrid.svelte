<script lang="ts">
  import { asTag } from "../tagbox";
  /**
   * The property grid (v0.9 E404, ruled 23 Dec 2026: built once, as a general component). It knows nothing of what it's
   * of: it takes rows (`src/core/grid.ts`), each a category, a label, a value, an editor and a mark, and says what's
   * changed. Its look is WPF's (18:17): values only, each in its own editor; the why in a pane at its foot with the
   * row's category; one row height and faint lines; bold categories that fold; *A↓* and a search at its head; what it's
   * of named in a drop-down at its top, to step to another picked; a setting from elsewhere faint, where it's from said
   * in the pane, with *Reset* where it's set here (v0.9 E437; ■ and □ at the right before it); several picked,
   * *(mixed)* where they differ.
   */
  import { tick, untrack, type Snippet } from "svelte";
  import { copiedValue, gridCategories, gridSearch, gridSorted, helpMost, onceEach, optionLabel, pastedValue, type GridMark, type GridOption, type GridRow, optionGroups, isLongList } from "../../core/grid";
  import ContextMenu, { type MenuItem } from "./ContextMenu.svelte";
  import { clipboardText, copyText } from "../heldcopy";
  import { keepIn, popAt } from "../popat";
  import { dotSays } from "../dottip.svelte";
  import { portal } from "../portal";
  import { dismiss } from "../dismiss";
  import { ctrlHeld, plainKey } from "../keys";
  import { readCells, splitCells, type HeldFields, type ValueFields } from "../../core/valuefields";
  import FoldAllButton from "./FoldAllButton.svelte";
  import Icon from "./Icon.svelte";
  import type { IconName } from "../icons";

  let {
    rows,
    of = null,
    notes = {},
    marks = [],
    onchange,
    onstep,
    onlink,
    droppable,
    insertAt,
    ondragrow,
    ondroprow,
    onpicture,
    held,
    onlive,
    actions = {},
    onreset,
    canReset,
    label = "Properties",
    helpFloor = 0,
    plain = false,
    fits = false,
    at,
    asked = 0,
    onat,
    under,
    opens,
    opened = $bindable({}),
    pic,
    bare = false,
    sel,
    onrowdown,
    onrowclick,
    onrowkey,
    ghost,
    shut = [],
    foot,
  }: {
    rows: GridRow[];
    /** Its categories folded away to start with. */
    shut?: string[];
    /** What stands after its last row, scrolling with them: another to add (*+ Expectation*). */
    foot?: Snippet;
    /** What it's of, in a drop-down at its top (*Block 6 · Feed-through · X1*), to step to another picked. */
    of?: { value: string; options: GridOption[] } | null;
    /** A note at a category's right (*the strip's*, *0V 4*), by its name. */
    notes?: Record<string, string>;
    /** Marks at its head (*exotic*, *discouraged*), each with its why on hover. */
    marks?: GridMark[];
    onchange: (id: string, value: string) => void;
    onstep?: (value: string) => void;
    onlink?: (to: string) => void;
    /**
     * A row something can be dropped on, while something's dragged (a number on a connection's row, v0.9 E401): lit, and
     * its drag and drop said back. The grid doesn't know what's dragged.
     */
    droppable?: (r: GridRow) => boolean;
    /** The row a drop goes in above, a line at its top. */
    insertAt?: string;
    ondragrow?: (r: GridRow, e: DragEvent) => void;
    ondroprow?: (r: GridRow, e: DragEvent) => void;
    /** A picture added from a file, or one taken off, on a pictures row (v0.9 E415). */
    onpicture?: (id: string, act: { add: File[] } | { remove: string }) => void;
    /**
     * The grid counted as at least this tall for its help's room (v0.9 E652): a window that grows to its few rows (the
     * Network view's *Properties*) still has room for the why. 0, as everywhere else, keeps E496's third of the grid.
     */
    helpFloor?: number;
    /** A few rows alone: no sorting, folding or search over them. */
    plain?: boolean;
    /** On a plain one, its help as tall as its words (a window that grows to it: the Values window). */
    fits?: boolean;
    /** A held row's editor, the caller's (v0.9 E414, E415): drawn in its value's place, or across it where it's wide. */
    held?: Snippet<[GridRow]>;
    /** A live number's each step as it's typed or scrolled (v0.9 E223, E414); its change when it's left comes as any row's. */
    onlive?: (id: string, value: string) => void;
    /**
     * A category's own action at its heading's right, drawn as a link (v0.9 E569; *New from part…* in *Device*, v0.9 E432): it does only its
     * own job, the heading still folding on a click anywhere else on it (P16).
     */
    actions?: Record<string, { label: string; title: string; run: () => void; off?: boolean }>;
    /**
     * A setting set here put back to where it would come from (v0.9 E437): *Reset* in the pane under the grid with its row
     * picked, where `onreset` is given and `canReset` doesn't refuse the row.
     */
    onreset?: (id: string) => void;
    canReset?: (r: GridRow) => boolean;
    /** What it's called to a screen reader. */
    label?: string;
    /** The row picked from outside (the grid's cell, E705), each time `asked` moves on; and one picked here, said back. */
    at?: string;
    asked?: number;
    onat?: (id: string) => void;
    /** What a row's ▸ opens under it, drawn by the caller, for those that have it (`opens`): a point's terminals. */
    under?: Snippet<[GridRow]>;
    opens?: (r: GridRow) => boolean;
    /** The rows opened, by their ids: the caller's to keep, so they stay open from one thing to the next. */
    opened?: Record<string, boolean>;
    /** A choice's own picture, before its words in a combo's list and at rest (a plant's mark). */
    pic?: Snippet<[GridRow, string]>;
    /** The rows alone, as tall as they are: no head, no help under them (a module's channels on Controller's page). */
    bare?: boolean;
    /** The rows picked, where its owner keeps them (several, across lists). */
    sel?: ReadonlySet<string>;
    /** A row pressed, not on one of its own buttons: its owner picks it, or starts dragging it. */
    onrowdown?: (r: GridRow, e: PointerEvent) => void;
    onrowclick?: (r: GridRow, e: MouseEvent) => void;
    /** A key on a row, before its own; true, it's been taken. */
    onrowkey?: (r: GridRow, e: KeyboardEvent) => boolean;
    /** What a row would hold if what's being dragged were let go, in its value's place: *in*, what'd be there; *out*, it'd be empty. */
    ghost?: (r: GridRow) => { text: string; tone: "in" | "out" | "maybe"; title?: string; acts?: { mark: string; title: string; run: () => void }[] } | undefined;
  } = $props();

  let words = $state("");
  let byName = $state(false);
  let folded = $state<Record<string, boolean>>(untrack(() => Object.fromEntries(shut.map((c) => [c, true]))));
  let open = $state<Record<string, boolean>>({});
  let picked = $state("");

  let told = "";
  $effect(() => {
    void asked;
    const to = at;
    untrack(() => {
      if (to === undefined) return;
      told = to;
      if (to !== picked) picked = to;
    });
  });
  $effect(() => {
    const id = picked;
    untrack(() => {
      if (!id || id === told) return;
      told = id;
      onat?.(id);
    });
  });
  /** A row with more to it (its own rows, or what the caller draws): opened and shut by its ▸, or the arrows on it. */
  const hasMore = (r: GridRow) => !!r.sub?.length || (!!under && !!opens?.(r));
  function toggle(r: GridRow, to = !opened[r.id]) {
    opened = { ...opened, [r.id]: to };
    picked = r.id;
    if (to) void tick().then(() => requestAnimationFrame(() => seeOpen(r.id)));
  }
  /** What a row's opened to brought into sight whole, or as much as there's room for from the row itself down. */
  function seeOpen(id: string) {
    const from = bodyEl?.querySelector<HTMLElement>(`[data-row="${CSS.escape(id)}"]`);
    if (!from || !bodyEl) return;
    let last: HTMLElement = from;
    for (let n = from.nextElementSibling as HTMLElement | null; n?.dataset.of === id; n = n.nextElementSibling as HTMLElement | null) last = n;
    const box = bodyEl.getBoundingClientRect();
    const past = last.getBoundingClientRect().bottom + 4 - box.bottom;
    if (past > 0) bodyEl.scrollTop += Math.min(past, from.getBoundingClientRect().top - box.top);
  }
  /** What's opened under a row, as it grows while it's worked in: its foot kept in sight. */
  function grows(node: HTMLElement, id: string) {
    let h = node.offsetHeight;
    const ro = new ResizeObserver(() => {
      const now = node.offsetHeight;
      if (now > h && node.contains(document.activeElement)) seeOpen(id);
      h = now;
    });
    ro.observe(node);
    return { destroy: () => ro.disconnect() };
  }
  function rowKey(e: KeyboardEvent, r: GridRow) {
    if (onrowkey?.(r, e)) return;
    if (picks(r) && e.target === e.currentTarget && !r.off && !r.lock && (e.key === "Enter" || e.key === "F2" || (e.key.length === 1 && e.key !== " " && plainKey(e)))) {
      e.preventDefault();
      return openPick(r, e.currentTarget as HTMLElement, e.key.length === 1 ? e.key : "");
    }
    if (e.key === "Enter") picked = r.id;
    if (e.target !== e.currentTarget || !hasMore(r) || (e.key !== "ArrowRight" && e.key !== "ArrowLeft")) return;
    e.preventDefault();
    toggle(r, e.key === "ArrowRight");
  }
  const shown = $derived(gridSearch(rows, words));
  const ordered = $derived(byName ? gridSorted(shown) : shown);
  const cats = $derived(byName ? [] : gridCategories(ordered));
  /** Its categories with a heading, which fold (v0.9 E583's fold button opens or folds them all); rows of none have no heading. */
  const headed = $derived(cats.filter(Boolean));
  const catsFolded = $derived(headed.length > 0 && headed.every((c) => folded[c]));
  const foldCats = (fold: boolean) => {
    for (const c of headed) folded[c] = fold;
  };
  const pickedRow = $derived(rows.flatMap((r) => [r, ...(r.sub ?? [])]).find((r) => r.id === picked) ?? null);
  /**
   * The picked row kept in view as the help under the grid grows to its words (v0.9 E496: a long help, an MCB's *Style*,
   * grew up over the rows and covered the row being set): after the pane changes, the body scrolls the row back into view.
   */
  let bodyEl: HTMLDivElement | undefined = $state();
  /** The grid's height, for its help's most: a third of it (v0.9 E496). */
  let gridEl: HTMLDivElement | undefined = $state();
  let gridH = $state(0);
  $effect(() => {
    if (!gridEl || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(() => (gridH = gridEl?.clientHeight ?? 0));
    ro.observe(gridEl);
    return () => ro.disconnect();
  });
  /** What it says is shown whole, to 200 px, however few rows are open over it (30 Dec 2026, 16:52): the rows give way first. */
  const whyMost = $derived(plain ? (fits ? 200 : 96) : Math.max(200, helpMost(Math.max(gridH, helpFloor))));
  // On a plain list the help keeps one height, so only another row picked moves it: a change made while something under a
  // row's being worked in left it scrolled back to the row (30 Dec 2026, 12:13).
  const seenFor = $derived(plain ? picked : `${picked}|${pickedRow?.why}|${pickedRow?.value}`);
  $effect(() => {
    void seenFor;
    if (!picked || !bodyEl) return;
    const id = picked;
    void tick().then(() => {
      const el = bodyEl?.querySelector<HTMLElement>(`.row.picked`);
      if (el && id === picked) el.scrollIntoView({ block: "nearest" });
    });
  });

  /**
   * Where a row's setting is (v0.9 E437, ruled 15:37: the squares at a row's right went): from elsewhere (its device, its
   * strip) it reads faint, and the pane says where it comes from; set here, the pane says so, with *Reset*.
   */
  const fromElsewhere = (r: GridRow) => !!r.from && r.from !== "here";
  const resettable = (r: GridRow) => r.from === "here" && !!onreset && (canReset?.(r) ?? true);
  /** A choice refused, with why (an option greyed, tried by a bar's step that can't be greyed): shown in the foot. */
  let refused = $state<{ id: string; why: string } | null>(null);
  /**
   * A value of several open in its Values window (v0.9 E568, E570), the one the grid shares with the table's, and a key
   * typed on its row that opened it. The window's loaded when it's first wanted (it draws a property grid itself).
   */
  let valuesAt: { fields: HeldFields; start?: string; id: string } | null = $state(null);
  const valuesWindow = () => import("./ValuesWindow.svelte");
  /** Its value saved: by its own `save`, else its words joined as the row's change, as any row's. */
  const savedBy = (r: GridRow, f: ValueFields & { save?: HeldFields["save"] }): HeldFields => ({ ...f, save: f.save ?? ((v) => onchange(r.id, f.join(v))) });
  function openValues(r: GridRow, f: ValueFields & { save?: HeldFields["save"] }, start?: string) {
    picked = r.id;
    refused = null;
    valuesAt = { fields: savedBy(r, f), id: r.id, ...(start !== undefined ? { start } : {}) };
  }
  /** Cells pasted on a value of several (v0.9 E570): its fields filled in order, saved as one change; else why not, in the pane. */
  function pasteFields(r: GridRow, f: ValueFields & { save?: HeldFields["save"] }, text: string) {
    picked = r.id;
    const got = readCells(f, splitCells(text));
    if (typeof got === "string") return void (refused = { id: r.id, why: got });
    refused = null;
    savedBy(r, f).save(got);
  }
  const optionsOf = (r: GridRow): GridOption[] => ("options" in r.editor ? onceEach(r.editor.options, (o) => o.value) : []);
  /**
   * A right-click on a property (v0.9 E557): E528's menu cut to what a property takes, the same in every property grid:
   * *Copy* (its value in full, as read), *Paste* (where it can be set: words typed, a figure, one of its choices by its
   * words) and *Reset* (where it's set here and can go back). What doesn't fit is said in the foot, as a refused choice is.
   */
  let menuAt = $state<{ x: number; y: number; r: GridRow } | null>(null);
  function onRowMenu(e: MouseEvent, r: GridRow) {
    // Words picked in a box being typed in keep the box's own menu, for a part of them.
    const t = e.target as HTMLElement;
    if ((t instanceof HTMLInputElement || t instanceof HTMLTextAreaElement) && document.activeElement === t && t.selectionStart !== t.selectionEnd) return;
    e.preventDefault();
    picked = r.id;
    menuAt = { x: e.clientX, y: e.clientY, r };
  }
  /** What the picked row's set to, where its choices say what each is. */
  const saysNow = $derived(pickedRow && !pickedRow.mixed ? optionsOf(pickedRow).find((o) => o.value === pickedRow!.value && o.says) : undefined);
  const menuItems = $derived.by((): MenuItem[] => {
    if (!menuAt) return [];
    const r = menuAt.r;
    const text = copiedValue(r);
    // *Copy* the property as it reads, its name and its value; *Copy value* its value alone, to paste into another
    // (v0.9 E658, as on the board: *Copy* took its value alone).
    const pair = text ? `${r.label}: ${text}` : "";
    const out: MenuItem[] = [
      { label: "Copy", run: () => void copyText(pair), off: !text, title: text ? `Copy “${pair}”` : r.mixed ? "They differ: pick one to copy its value" : "Nothing to copy" },
      { label: "Copy value", run: () => void copyText(text), off: !text, title: text ? `Copy “${text}” alone` : "Nothing to copy" },
    ];
    if (pastedValue(r, "") !== null) out.push({ label: "Paste", run: () => void pasteInto(r), title: "Put what's copied in it, where it fits" });
    if (resettable(r)) out.push({ label: "Reset", run: () => onreset?.(r.id), title: "Put it back to what it would be if it weren't set here", sep: true });
    return out;
  });
  async function pasteInto(r: GridRow) {
    const got = pastedValue(r, await clipboardText());
    if (!got) return;
    if ("why" in got) return void ((picked = r.id), (refused = { id: r.id, why: got.why }));
    commit(r, got.value);
  }
  const commit = (r: GridRow, v: string) => {
    if (!r.mixed && v === r.value) return;
    const off = optionsOf(r).find((o) => o.value === v)?.off;
    picked = r.id;
    if (off) return void (refused = { id: r.id, why: off });
    refused = null;
    onchange(r.id, v);
  };
  /**
   * A combo's list (v0.9 E414, E415, ruled 06:26; a drop-down over the rows, 07:02): all of it from its ▾ or ↓, narrowed as
   * it's typed, one item a line; ↑ ↓ move along it, Enter or a click picks, Esc closes it. Its input keeps the focus while
   * an item's picked, so what's typed isn't kept first; what's typed and not picked is kept as typed.
   */
  let dropped = $state("");
  let typed = $state<{ id: string; text: string } | null>(null);
  let active = $state(-1);
  let anchor = $state<HTMLElement | undefined>();
  /** Kept by Enter: the change that follows it isn't kept again. */
  let kept = "";
  const uid = `g${Math.random().toString(36).slice(2, 8)}`;
  const comboId = (r: GridRow) => `${uid}-${r.id}`;
  function picksOf(r: GridRow): GridOption[] {
    const all = optionsOf(r);
    const t = typed?.id === r.id ? typed.text.trim().toLowerCase() : "";
    if (!t || t === r.value.toLowerCase()) return all;
    return all.filter((o) => o.label.toLowerCase().includes(t) || o.value.toLowerCase().includes(t));
  }
  function openList(r: GridRow, from: HTMLElement | null) {
    anchor = (from?.closest(".box") as HTMLElement | null) ?? undefined;
    dropped = r.id;
    active = r.editor.kind === "select" ? picksOf(r).findIndex((o) => o.value === r.value) : -1;
    if (active >= 0) seeActive(r);
  }
  /** A row whose list opens with a box to narrow it in: one of many by name, several of a list, and any drop-down of more than a dozen (v0.9 E879). */
  const picks = (r: GridRow) => r.editor.kind === "pick" || r.editor.kind === "many" || (r.editor.kind === "select" && isLongList(r.editor));
  /** A long list, opened to find one in: what's typed narrows it by its name and what it says; ↑ ↓, Enter, Esc. */
  let pickFor = $state("");
  let pickQ = $state("");
  let pickAt = $state(0);
  let pickAnchor = $state<HTMLElement | undefined>();
  let pickAll: GridOption[] = $state.raw([]);
  const pickList = $derived.by(() => {
    const words = pickQ.toLowerCase().split(/\s+/).filter(Boolean);
    return pickAll.filter((o) => words.every((w) => `${o.label} ${o.says ?? ""} ${o.group ?? ""}`.toLowerCase().includes(w)));
  });
  function openPick(r: GridRow, from: HTMLElement, q = "") {
    if (!picks(r)) return;
    if (pickFor === r.id) return void (pickFor = "");
    picked = r.id;
    pickAll = r.editor.kind === "pick" ? onceEach(r.editor.from(), (o) => o.value) : r.editor.kind === "many" ? [] : optionsOf(r);
    // Opened with nothing typed, it's at the one it has.
    [pickQ, pickAt, pickAnchor] = [q, q || r.mixed ? 0 : Math.max(0, pickAll.findIndex((o) => o.value === r.value)), (from.closest(".row")?.querySelector(".value") as HTMLElement | null) ?? from];
    pickFor = r.id;
    if (pickAt) void tick().then(() => document.getElementById(`${comboId(r)}-p${pickAt}`)?.scrollIntoView({ block: "nearest" }));
  }
  /** Those ticked of a list of several, and one ticked or unticked, kept in the list's order. */
  const manyOf = (r: GridRow) => r.value.split(", ").filter(Boolean);
  function flipMany(r: GridRow, v: string, on: boolean) {
    if (r.editor.kind !== "many") return;
    const order = r.editor.options.map((o) => o.value);
    const now = on ? [...manyOf(r), v] : manyOf(r).filter((x) => x !== v);
    commit(r, [...order.filter((x) => now.includes(x)), ...now.filter((x) => !order.includes(x))].join(", "));
  }
  function takePick(r: GridRow, o: GridOption | undefined) {
    pickFor = "";
    if (o && !o.off) commit(r, o.value);
    void tick().then(() => gridEl?.querySelector<HTMLElement>(`[data-row="${CSS.escape(r.id)}"]`)?.focus({ preventScroll: true }));
  }
  function pickKey(e: KeyboardEvent, r: GridRow) {
    e.stopPropagation();
    if (e.key === "Escape") takePick(r, undefined);
    else if (e.key === "Enter") (e.preventDefault(), takePick(r, pickList[pickAt]));
    else if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      pickAt = Math.max(0, Math.min(pickList.length - 1, pickAt + (e.key === "ArrowDown" ? 1 : -1)));
      void tick().then(() => document.getElementById(`${comboId(r)}-p${pickAt}`)?.scrollIntoView({ block: "nearest" }));
    }
  }
  /** Once it's where it's drawn: moved to the page's body, it'd lose the keyboard. */
  const focusIt = (el: HTMLInputElement) => void tick().then(() => (el.focus({ preventScroll: true }), el.setSelectionRange(el.value.length, el.value.length)));
  /** A list whose choices each say what they are: it's drawn here, as a browser's own can't show them. */
  const says = (e: GridRow["editor"]) => e.kind === "select" && !isLongList(e) && e.options.some((o) => o.says);
  const seeActive = (r: GridRow) => void tick().then(() => document.getElementById(`${comboId(r)}-${active}`)?.scrollIntoView({ block: "nearest" }));
  /** Its keys, a pick-only list's: ↑ ↓, Enter or Space opens it and picks, Esc shuts it, a letter goes to the next it starts. */
  function listKey(e: KeyboardEvent, r: GridRow) {
    if (!plainKey(e)) return;
    const list = picksOf(r);
    const open_ = dropped === r.id;
    const move = (to: number) => ((active = to), seeActive(r));
    if (e.key === "Escape" && open_) (e.stopPropagation(), (dropped = ""));
    else if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      if (!open_) return openList(r, e.currentTarget as HTMLElement);
      const o = list[active];
      if (o) pickOne(r, o);
      else dropped = "";
    } else if (e.key === "ArrowDown" || (e.key === "ArrowUp" && open_)) {
      e.preventDefault();
      if (!open_) return openList(r, e.currentTarget as HTMLElement);
      move(Math.max(0, Math.min(list.length - 1, active + (e.key === "ArrowDown" ? 1 : -1))));
    } else if (e.key.length === 1) {
      e.preventDefault();
      if (!open_) openList(r, e.currentTarget as HTMLElement);
      const n = list.findIndex((o, i) => i > active && o.label.toLowerCase().startsWith(e.key.toLowerCase()));
      const to = n >= 0 ? n : list.findIndex((o) => o.label.toLowerCase().startsWith(e.key.toLowerCase()));
      if (to >= 0) move(to);
    }
  }
  function pickOne(r: GridRow, o: GridOption) {
    if (o.off) return;
    const box = document.getElementById(comboId(r)) as HTMLInputElement | null;
    if (box) box.value = r.editor.kind === "select" ? o.label : o.value;
    typed = null;
    dropped = "";
    commit(r, o.value);
    box?.focus();
  }
  function comboKey(e: KeyboardEvent, r: GridRow) {
    const box = e.currentTarget as HTMLInputElement;
    const list = dropped === r.id ? picksOf(r) : [];
    if (e.key === "Escape" && dropped === r.id) {
      e.stopPropagation();
      dropped = "";
    } else if (e.key === "Enter") {
      const o = active >= 0 ? list[active] : undefined;
      kept = r.id;
      if (o && !o.off) return void (e.preventDefault(), pickOne(r, o));
      dropped = "";
      typed = null;
      commit(r, box.value.trim());
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      if (dropped !== r.id) return openList(r, box);
      active = Math.min(list.length - 1, active + 1);
    } else if (e.key === "ArrowUp" && dropped === r.id) {
      e.preventDefault();
      active = Math.max(-1, active - 1);
    }
  }
  /** The list closes as the focus leaves its box. */
  function leave(r: GridRow) {
    if (dropped === r.id) dropped = "";
  }
  /** A value in full, for its hover (v0.9 E431): every value the grid cuts short shows the whole of it there. */
  const whole = (r: GridRow) => (r.mixed ? "(mixed)" : optionLabel(r));
  /**
   * A colour's list (v0.9 E435, as a supply's): its swatch at rest and beside each in its list, which a browser's drop-down
   * can't draw, under its headings; on the page's body and kept in the window (E436), closed by a pick, Esc or a click off it.
   */
  let swOpen = $state("");
  /** What's typed to narrow a long one (v0.9 E879): any words of a conductor's name or its supply's. */
  let swQ = $state("");
  const swShown = (r: GridRow) => { const words = swQ.toLowerCase().split(/\s+/).filter(Boolean); return optionsOf(r).filter((o) => words.every((w) => `${o.label} ${o.group ?? ""}`.toLowerCase().includes(w))); };
  let swAnchor = $state<HTMLElement | undefined>();
  let swList = $state<HTMLElement | undefined>();
  function openSw(r: GridRow, from: HTMLElement) {
    picked = r.id;
    if (swOpen === r.id) return void (swOpen = "");
    swAnchor = from;
    swQ = "";
    swOpen = r.id;
  }
  /** A bar's step while it's dragged (v0.9 E443): its value shown beside it as it goes, set when it's let go. */
  let sliding = $state<{ id: string; at: number } | null>(null);
  /** The bar's step for a value, and back. */
  const stepOf = (r: GridRow & { editor: { kind: "steps" } }) => Math.max(0, r.editor.options.findIndex((o) => o.value === r.value));
</script>

{#snippet value(r: GridRow)}
  {@const e = r.editor}
  {#if r.off}
    <!-- A row that doesn't apply as it's set (v0.9 E606) takes no edit: its value read, faint. -->
    <span class="read">{r.shown ?? (e.kind === "tick" ? (r.value === "1" ? "Yes" : "No") : r.value)}</span>
  {:else if r.lock}
    <!-- Its device's: read as it is, whose it is and the ways on in the pane. -->
    <span class="read locked" title={r.lock.says}>{#if optionsOf(r).find((o) => o.value === r.value)?.tone}{@const o = optionsOf(r).find((o) => o.value === r.value)!}<span class="tonec" data-tone={o.tone}>{o.label}</span>{:else}{r.shown ?? (r.mixed ? "(mixed)" : (optionsOf(r).find((o) => o.value === r.value)?.label ?? r.value) || "None")}{/if}</span>
  {:else if e.kind === "text"}
    <input class="ed" type="text" value={r.mixed ? "" : r.value} placeholder={r.mixed ? "(mixed)" : (e.placeholder ?? "")} title={whole(r)} aria-label={r.label} data-codes={e.codes ? "" : undefined} oninput={e.tag ? asTag : undefined} onfocus={() => (picked = r.id)} onchange={(ev) => commit(r, ev.currentTarget.value)} />
  {:else if e.kind === "number"}
    <!-- Its unit inside its box (06:46): every editor fills its column to the same edge. -->
    <span class="box">
      <input
        class="in"
        type="number"
        value={r.mixed ? "" : r.value}
        placeholder={r.mixed ? "(mixed)" : (e.placeholder ?? "")}
        title={whole(r)}
        min={e.min}
        max={e.max}
        step={e.step ?? 1}
        aria-label={r.label}
        onfocus={() => (picked = r.id)}
        oninput={(ev) => e.live && onlive?.(r.id, ev.currentTarget.value)}
        onchange={(ev) => {
          // Left, or on Enter: kept, and the box shows what's stored (a figure put to its least or its most, v0.9 E223).
          const box = ev.currentTarget;
          commit(r, box.value);
          setTimeout(() => (box.value = r.mixed ? "" : r.value));
        }}
      />
      {#if e.unit}<span class="unit">{e.unit}</span>{/if}
    </span>
  {:else if e.kind === "combo"}
    <span class="box">{#if pic && r.value && !r.mixed}{@render pic(r, r.value)}{/if}
      <input
        class="in"
        type="text"
        id={comboId(r)}
        value={r.mixed ? "" : r.value}
        title={whole(r)}
        placeholder={r.mixed ? "(mixed)" : (e.placeholder ?? "")}
        aria-label={r.label}
        role="combobox"
        aria-autocomplete="list"
        aria-expanded={dropped === r.id}
        aria-controls="{comboId(r)}-list"
        aria-activedescendant={dropped === r.id && active >= 0 ? `${comboId(r)}-${active}` : undefined}
        onfocus={() => (picked = r.id)}
        oninput={(ev) => {
          kept = "";
          typed = { id: r.id, text: ev.currentTarget.value };
          if (e.options.length && dropped !== r.id) openList(r, ev.currentTarget);
          else active = -1;
        }}
        onkeydown={(ev) => comboKey(ev, r)}
        onblur={() => leave(r)}
        onchange={(ev) => {
          typed = null;
          if (kept === r.id) return void (kept = "");
          commit(r, ev.currentTarget.value.trim());
        }}
      />
      {#if e.unit}<span class="unit">{e.unit}</span>{/if}
      {#if e.options.length}
        <button type="button" class="drop" class:open={dropped === r.id} tabindex="-1" title="Pick from its list" aria-label="{r.label}: pick from its list" onmousedown={(ev) => ev.preventDefault()} onclick={(ev) => { picked = r.id; typed = null; if (dropped === r.id) dropped = ""; else openList(r, ev.currentTarget); document.getElementById(comboId(r))?.focus(); }}>▾</button>
      {/if}
    </span>
  {:else if e.kind === "colour"}
    {@const now = e.options.find((o) => o.value === r.value)}
    <span class="box">
      <button type="button" class="swbtn" title={whole(r)} aria-label={r.label} aria-haspopup="listbox" aria-expanded={swOpen === r.id} onfocus={() => (picked = r.id)} onclick={(ev) => openSw(r, ev.currentTarget.parentElement ?? ev.currentTarget)}>
        {#if !r.mixed}{#if now?.swatch}<span class="swatch" style:background={now.swatch}></span>{:else}<span class="swatch none"></span>{/if}{/if}
        <span class="swtxt">{r.mixed ? "(mixed)" : (now?.label ?? r.value)}</span>
        <span class="caret">▾</span>
      </button>
    </span>
  {:else if e.kind === "pick"}
    {@const g = ghost?.(r)}
    <span class="box pk">
      {#if g}<span class="swtxt ghosted {g.tone}" title={g.title}>{g.text}</span>
      {:else}<span class="swtxt" class:none={!r.value} title={r.value ? (r.shown ?? r.value) : undefined}>{r.shown ?? (r.value || (e.placeholder ?? ""))}</span>{/if}
      <span class="ends">
        {#each g?.acts ?? [] as a (a.mark)}<button type="button" class="gact" tabindex="-1" title={a.title} aria-label={a.title} onpointerdown={(ev) => ev.stopPropagation()} onclick={(ev) => (ev.stopPropagation(), a.run())}>{a.mark}</button>{/each}
        <button type="button" class="drop" class:open={pickFor === r.id} tabindex="-1" title="Pick one to go here" aria-label="{r.label}: pick one" onpointerdown={(ev) => ev.stopPropagation()} onclick={(ev) => (ev.stopPropagation(), openPick(r, ev.currentTarget))}>▾</button>
      </span>
    </span>
  {:else if e.kind === "many"}
    <span class="box pk many">
      <span class="swtxt" class:none={!r.value} title={r.shown ?? (manyOf(r).map((v) => e.options.find((o) => o.value === v)?.label ?? v).join(", ") || undefined)}>{r.mixed ? "(mixed)" : (r.shown ?? (manyOf(r).map((v) => e.options.find((o) => o.value === v)?.label ?? v).join(", ") || (e.placeholder ?? "")))}</span>
      <button type="button" class="drop" class:open={pickFor === r.id} title="Tick those it has" aria-label="{r.label}: tick those it has" onpointerdown={(ev) => ev.stopPropagation()} onclick={(ev) => (ev.stopPropagation(), openPick(r, ev.currentTarget))}>▾</button>
    </span>
  {:else if says(e)}
    <span class="box">
      <input class="in pickonly" type="text" readonly id={comboId(r)} value={r.mixed ? "(mixed)" : optionLabel(r)} title={whole(r)} aria-label={r.label} role="combobox" aria-expanded={dropped === r.id} aria-controls="{comboId(r)}-list" aria-activedescendant={dropped === r.id && active >= 0 ? `${comboId(r)}-${active}` : undefined}
        onfocus={() => (picked = r.id)} onclick={(ev) => { picked = r.id; if (dropped === r.id) dropped = ""; else openList(r, ev.currentTarget); }} onkeydown={(ev) => listKey(ev, r)} onblur={() => leave(r)} />
      <button type="button" class="drop" class:open={dropped === r.id} tabindex="-1" title="Pick from its list" aria-label="{r.label}: pick from its list" onmousedown={(ev) => ev.preventDefault()} onclick={(ev) => { picked = r.id; if (dropped === r.id) dropped = ""; else openList(r, ev.currentTarget); document.getElementById(comboId(r))?.focus(); }}>▾</button>
    </span>
  {:else if e.kind === "select" && isLongList(e)}
    <!-- More than a dozen (v0.9 E879, 31 Dec 2026, 19:27: "text filter on this dropdown?"): its list narrows as it's typed in. -->
    <span class="box">
      <button type="button" class="swbtn" title={whole(r)} aria-label={r.label} aria-haspopup="listbox" aria-expanded={pickFor === r.id} onfocus={() => (picked = r.id)} onclick={(ev) => openPick(r, ev.currentTarget)} onkeydown={(ev) => ev.key.length === 1 && ev.key !== " " && plainKey(ev) && (ev.preventDefault(), ev.stopPropagation(), openPick(r, ev.currentTarget, ev.key))}>
        <span class="swtxt">{r.mixed ? "(mixed)" : (e.options.find((o) => o.value === r.value)?.label ?? r.value)}</span>
        <span class="caret">▾</span>
      </button>
    </span>
  {:else if e.kind === "select"}
    <span class="box">
      <select class="in" value={r.mixed ? "\u0000" : r.value} title={whole(r)} aria-label={r.label} onfocus={() => (picked = r.id)} onchange={(ev) => commit(r, ev.currentTarget.value)}>
        {#if r.mixed}<option value={"\u0000"} disabled>(mixed)</option>{/if}
        <!-- Under their headings where they have them (a plate's symbols, v0.9 E414); bare where they don't. -->
        {#each optionGroups(e.options) as g, gi (gi)}
          {#if g.name}<optgroup label={g.name}>{#each g.options as o (o.value)}<option value={o.value} disabled={!!o.off} title={o.off ?? ""}>{o.label}</option>{/each}</optgroup>
          {:else}{#each g.options as o (o.value)}<option value={o.value} disabled={!!o.off} title={o.off ?? ""}>{o.label}</option>{/each}{/if}
        {/each}
      </select>
    </span>
  {:else if e.kind === "tick"}
    <input type="checkbox" checked={!r.mixed && r.value === "1"} indeterminate={!!r.mixed} aria-label={r.label} onfocus={() => (picked = r.id)} onchange={(ev) => commit(r, ev.currentTarget.checked ? "1" : "0")} />
  {:else if e.kind === "choices"}
    <span class="choices" role="radiogroup" aria-label={r.label}>
      {#each e.options as o (o.value)}
        <button type="button" role="radio" data-tone={o.tone} aria-checked={!r.mixed && o.value === r.value} class:on={!r.mixed && o.value === r.value} disabled={!!o.off} title={o.off ?? (o.says ? `${o.label}: ${o.says}` : "")} onfocus={() => (picked = r.id)} onclick={() => commit(r, o.value)}>{o.label}</button>
      {/each}
      <!-- Several that differ say so after their choices, as a bar's steps do (v0.9 E514's shared page). -->
      {#if r.mixed}<span class="stepv">(mixed)</span>{/if}
    </span>
  {:else if e.kind === "steps"}
    <span class="steps">
      <input
        type="range"
        min="0"
        max={e.options.length - 1}
        step="1"
        value={stepOf(r as GridRow & { editor: { kind: "steps" } })}
        aria-label={r.label}
        aria-valuetext={sliding?.id === r.id ? (e.options[sliding.at]?.label ?? "") : r.mixed ? "(mixed)" : optionLabel(r)}
        onfocus={() => (picked = r.id)}
        oninput={(ev) => (sliding = { id: r.id, at: Number(ev.currentTarget.value) })}
        onchange={(ev) => {
          sliding = null;
          const o = e.options[Number(ev.currentTarget.value)];
          commit(r, o?.value ?? r.value);
          // A step that isn't offered goes back where it was.
          if (o?.off) ev.currentTarget.value = String(stepOf(r as GridRow & { editor: { kind: "steps" } }));
        }}
      />
      <span class="stepv">{sliding?.id === r.id ? (e.options[sliding.at]?.label ?? "") : r.mixed ? "(mixed)" : optionLabel(r)}</span>
    </span>
  {:else if e.kind === "fields"}
    <!-- A value of several (v0.9 E568, E570): its words, set in its Values window, opened by a click, Enter or F2, or a key
         typed, that key in its first box; cells pasted on it fill its fields in order. Never typed in as words. -->
    <button
      type="button"
      class="fieldsbtn"
      class:none={!r.value}
      title={r.value ? `${r.value}: set in its Values window` : "Set in its Values window"}
      aria-label={r.label}
      aria-haspopup="dialog"
      onfocus={() => (picked = r.id)}
      onclick={() => openValues(r, e.fields)}
      onkeydown={(ev) => {
        if (ev.key === "F2") return void (ev.preventDefault(), openValues(r, e.fields));
        if (ev.key.length === 1 && ev.key !== " " && !ctrlHeld(ev)) {
          ev.preventDefault();
          openValues(r, e.fields, ev.key);
        }
      }}
      onpaste={(ev) => {
        ev.preventDefault();
        pasteFields(r, e.fields, ev.clipboardData?.getData("text/plain") ?? "");
      }}><span class="fv">{r.shown ?? (r.value || e.placeholder || "")}</span><span class="fdots" aria-hidden="true">…</span></button
    >
  {:else if e.kind === "link"}
    <button type="button" class="link" title={r.shown ?? r.value} onfocus={() => (picked = r.id)} onclick={() => ((picked = r.id), onlink?.(e.to))}>{r.shown ?? r.value}{e.act ? "" : " ↗"}</button>
  {:else if e.kind === "notes"}
    <textarea class="ed notes" rows="3" value={r.mixed ? "" : r.value} placeholder={r.mixed ? "(mixed)" : (e.placeholder ?? "")} aria-label={r.label} onfocus={() => (picked = r.id)} onchange={(ev) => commit(r, ev.currentTarget.value)}></textarea>
  {:else if e.kind === "pictures"}
    <span class="pics" class:one={e.one} role="group" aria-label={r.label} ondragover={(ev) => onpicture && ev.preventDefault()} ondrop={(ev) => { const fs = [...(ev.dataTransfer?.files ?? [])].filter((f) => f.type.startsWith("image/")); if (!onpicture || !fs.length) return; ev.preventDefault(); picked = r.id; onpicture(r.id, { add: e.one ? fs.slice(0, 1) : fs }); }}>
      {#each e.items as p (p.id)}
        <!-- Added and taken off only where the caller takes them (onpicture): elsewhere shown, and opened full size (v0.9 E414). -->
        <span class="pic" title={p.name}><a href={p.src} target="_blank" rel="noreferrer" aria-label="Open {p.name}"><img src={p.src} alt={p.name} /></a>{#if onpicture}<button type="button" class="off" title="Take {p.name} off" aria-label="Take {p.name} off" onfocus={() => (picked = r.id)} onclick={() => onpicture?.(r.id, { remove: p.id })}>×</button>{/if}</span>
      {/each}
      {#if onpicture}
        <label class="add" title={e.one ? "Choose a picture from a file, or drop one here" : "Add pictures from files, or drop them here"}>
          {e.one ? (e.items.length ? "Change…" : "Choose…") : "+ Pictures…"}
          <input type="file" accept="image/*" multiple={!e.one} onfocus={() => (picked = r.id)} onchange={(ev) => { const fs = [...(ev.currentTarget.files ?? [])]; ev.currentTarget.value = ""; if (fs.length) onpicture?.(r.id, { add: fs }); }} />
        </label>
      {/if}
    </span>
  {:else if e.kind === "held"}
    {#if !e.wide}<span class="held" role="presentation" onfocusin={() => (picked = r.id)}>{@render held?.(r)}</span>{/if}
  {:else if e.kind === "collection"}
    <button type="button" class="coll" title={r.shown ?? r.value} aria-expanded={!!open[r.id]} onfocus={() => (picked = r.id)} onclick={() => (open[r.id] = !open[r.id])}>{open[r.id] ? "▾" : "▸"} {r.shown ?? r.value}</button>
  {:else}
    {#if r.swatch && !r.mixed}<span class="swatch" style:background={r.swatch}></span>{/if}
    <span class="read" class:mixed={r.mixed} class:alert={r.alert} title={whole(r)}>{r.mixed ? "(mixed)" : (r.shown ?? r.value)}</span>
  {/if}
  {#if r.after}<button type="button" class="link after" class:danger={!!r.after.danger} title={r.after.title ?? r.after.label} onfocus={() => (picked = r.id)} onclick={() => ((picked = r.id), onlink?.(r.after!.to))}>{r.after.label}</button>{/if}
  {#if r.hint}<span class="hint" title={r.hint} aria-label={r.hint}>ⓘ</span>{/if}
  {#if r.suggested && !r.mixed && r.suggested.value !== r.value}
    <button type="button" class="sugg" title={r.suggested.why} onclick={() => commit(r, r.suggested!.value)}>suggested {optionLabel({ ...r, value: r.suggested.value })}</button>
  {/if}
  {#each r.marks ?? [] as m (m.mark + m.why)}<span class="pill {m.mark}" title={m.why}>{m.mark}</span>{/each}
{/snippet}

{#snippet row(r: GridRow, of?: string)}
  {@const drop = !!droppable?.(r)}
  <!-- One held across the grid under its category's own heading has no line of its own to repeat it. -->
  {#if !(r.editor.kind === "held" && r.editor.wide && !r.label)}<div
    class="row"
    class:picked={sel ? sel.has(r.id) : picked === r.id}
    class:indent={r.indent}
    class:tall={r.editor.kind === "notes" || r.editor.kind === "pictures"}
    class:holds={(r.editor.kind === "held" && !r.editor.wide) || r.editor.kind === "choices"}
    class:warn={r.warn}
    class:faint={fromElsewhere(r)}
    class:off={!!r.off}
    class:lit={drop}
    class:above={!!insertAt && insertAt === r.id}
    role="row"
    tabindex="-1"
    data-row={r.id}
    data-of={of}
    onpointerdown={(e) => onrowdown?.(r, e)}
    ondblclick={(e) => picks(r) && !r.off && !r.lock && pickFor !== r.id && !(e.target as HTMLElement).closest("button") && openPick(r, e.currentTarget)}
    onclick={(e) => ((picked = r.id), !(e.target as HTMLElement).closest("button") && onrowclick?.(r, e))}
    onkeydown={(e) => rowKey(e, r)}
    oncontextmenu={(e) => onRowMenu(e, r)}
    ondragover={(e) => drop && ondragrow?.(r, e)}
    ondrop={(e) => drop && ondroprow?.(r, e)}
  >
    {#if hasMore(r)}<button type="button" class="exp" tabindex="-1" aria-expanded={!!opened[r.id]} aria-label="{opened[r.id] ? "Shut" : "Open"} {r.label}" title={opened[r.id] ? "Shut it" : "More of it"} onclick={(e) => (e.stopPropagation(), toggle(r))}>{opened[r.id] ? "▾" : "▸"}</button>{/if}
    <span class="label" role="rowheader" ondblclick={() => hasMore(r) && toggle(r)} title={r.off ? `${r.label}: ${r.off}` : r.check ? `${r.label}: ${r.check.why}` : bare && r.why ? `${r.label}: ${r.why}` : r.label}>{#if r.check}<span class="cdot" class:err={r.check.level === "error"} role="img" title="" aria-label={r.check.level === "error" ? "Check finds an error" : "Check warns"} use:dotSays={{ said: r.check.why, level: r.check.level }}></span>{/if}{r.label}{#if r.icon}<span class="licon" title={r.icon.says} role="img" aria-label={r.icon.says}><Icon name={r.icon.name as IconName} size={14} /></span>{/if}</span>
    <span class="value" role="gridcell" title={r.off ?? undefined}>{@render value(r)}</span>
  </div>{/if}
  {#if r.editor.kind !== "many" && pickFor === r.id}
    <div class="combolist" role="listbox" aria-label="{r.label}: its list" style={popAt(pickAnchor, 320)} data-keep-edit use:portal use:keepIn use:dismiss={{ isOpen: () => pickFor === r.id, close: () => (pickFor = "") }}>
      <input class="findq" type="text" placeholder={r.editor.kind === "pick" ? (r.editor.find ?? "Find…") : "Type to narrow it"} bind:value={pickQ} oninput={() => (pickAt = 0)} onkeydown={(e) => pickKey(e, r)} use:focusIt aria-label="Find in its list" />
      {#each pickList as o, i (o.value)}
        {#if o.group && o.group !== pickList[i - 1]?.group}<div class="swgroup">{o.group}</div>{/if}
        <button type="button" role="option" id="{comboId(r)}-p{i}" aria-selected={o.value === r.value} class:on={!!o.value && o.value === r.value} class:active={i === pickAt} disabled={!!o.off} title={o.off ?? ""} tabindex="-1" onclick={() => takePick(r, o)}><span class="lb">{o.label}</span>{#if o.says}<span class="says">{o.says}</span>{/if}</button>
      {/each}
      {#if !pickList.length}<span class="nomatch">{pickAll.length > 1 ? "Nothing matches" : "Nothing left that it takes"}</span>{/if}
    </div>
  {/if}
  {#if r.editor.kind === "many" && pickFor === r.id}
    {@const on = manyOf(r)}
    <div class="combolist ticks" role="listbox" aria-multiselectable="true" aria-label="{r.label}: its list" style={popAt(pickAnchor, 260)} data-keep-edit use:portal use:keepIn use:dismiss={{ isOpen: () => pickFor === r.id, close: () => (pickFor = "") }}>
      {#each optionsOf(r) as o (o.value)}
        <label class:none={!!o.off} title={o.off ?? ""}><input type="checkbox" checked={on.includes(o.value)} disabled={!!o.off} onchange={(ev) => flipMany(r, o.value, ev.currentTarget.checked)} /><span>{o.label}</span>{#if o.says}<span class="says">{o.says}</span>{/if}</label>
      {/each}
      {#if r.editor.other}<input class="another" type="text" placeholder={r.editor.other} aria-label="Another" onkeydown={(ev) => { ev.stopPropagation(); if (ev.key === "Escape") pickFor = ""; else if (ev.key === "Enter" && ev.currentTarget.value.trim()) { flipMany(r, ev.currentTarget.value.trim(), true); ev.currentTarget.value = ""; } }} />{/if}
    </div>
  {/if}
  {#if (r.editor.kind === "combo" || says(r.editor)) && dropped === r.id}
    {@const list = picksOf(r)}
    <!-- A drop-down over the rows (ruled 07:02: a list under the row took too much room), on the page's body, so the
         grid's scroll never cuts it off. The box's own (v0.9 E604, as the plant grid's drop-down is): a press on it never
         takes the box's focus, so an item clicked is taken; it took the focus first, the list closing under the click. -->
    <div class="combolist" id="{comboId(r)}-list" role="listbox" aria-label="{r.label}: its list" style={popAt(anchor, 260)} data-keep-edit use:portal use:keepIn>
      {#each list as o, i (o.value)}
        {#if o.group && o.group !== list[i - 1]?.group}<div class="swgroup">{o.group}</div>{/if}
        <button type="button" role="option" id="{comboId(r)}-{i}" aria-selected={!r.mixed && o.value === r.value} class:on={!r.mixed && o.value === r.value} class:active={i === active} disabled={!!o.off} title={o.off ?? ""} tabindex="-1" onmousedown={(ev) => ev.preventDefault()} onclick={() => pickOne(r, o)}><span class="lb">{#if pic}{@render pic(r, o.value)}{/if}{o.label}</span>{#if o.says}<span class="says">{o.says}</span>{/if}</button>
      {/each}
      {#if !list.length}<span class="nomatch">Nothing in its list matches: what's typed is kept.</span>{/if}
    </div>
  {/if}
  {#if r.editor.kind === "colour" && swOpen === r.id}
    <div class="swlist" role="listbox" aria-label="{r.label}: its list" style={popAt(swAnchor, 320)} use:portal use:keepIn bind:this={swList}>
      {#if isLongList(r.editor)}<input class="findq" type="text" placeholder="Type to narrow it" bind:value={swQ} onkeydown={(ev) => { ev.stopPropagation(); const first = swShown(r).find((o) => !o.off); if (ev.key === "Escape") swOpen = ""; else if (ev.key === "Enter" && first) ((swOpen = ""), commit(r, first.value)); }} use:focusIt aria-label="Find in its list" />{/if}
      {#each optionGroups(isLongList(r.editor) ? swShown(r) : r.editor.options) as g, gi (gi)}
        {#if g.name}<div class="swgroup">{g.name}</div>{/if}
        {#each g.options as o (o.value)}
          <button type="button" role="option" aria-selected={!r.mixed && o.value === r.value} class:on={!r.mixed && o.value === r.value} class:sub={!!g.name} disabled={!!o.off} title={o.off ?? o.label} onclick={() => ((swOpen = ""), commit(r, o.value))}>
            {#if o.swatch}<span class="swatch" style:background={o.swatch}></span>{:else}<span class="swatch none"></span>{/if}<span>{o.label}</span>{#if o.says}<span class="says">{o.says}</span>{/if}
          </button>
        {/each}
      {/each}
      {#if isLongList(r.editor) && !swShown(r).length}<span class="nomatch">Nothing matches</span>{/if}
    </div>
  {/if}
  {#if r.editor.kind === "held" && r.editor.wide}
    <div class="wide" class:indent={r.indent} role="presentation" onfocusin={() => (picked = r.id)} onclick={() => (picked = r.id)}>{@render held?.(r)}</div>
  {/if}
  {#if r.editor.kind === "collection" && open[r.id]}
    {#each r.editor.rows as c (c.id)}{@render row({ ...c, indent: true })}{/each}
  {/if}
  {#if r.sub?.length && opened[r.id]}{#each r.sub as c (c.id)}{@render row({ ...c, indent: true }, r.id)}{/each}{/if}
  {#if under && opened[r.id] && opens?.(r)}<div class="under" data-of={r.id} role="presentation" use:grows={r.id} onfocusin={() => (picked = r.id)}>{@render under(r)}</div>{/if}
{/snippet}

<div class="grid" class:bare bind:this={gridEl} role="grid" aria-label={label} use:dismiss={{ isOpen: () => !!swOpen, close: () => (swOpen = ""), also: () => [swList] }}>
  {#if of}
    <select class="of" value={of.value} aria-label="What it's of" onchange={(e) => onstep?.(e.currentTarget.value)}>
      {#each of.options as o (o.value)}<option value={o.value}>{o.label}</option>{/each}
    </select>
  {/if}
  {#if !plain}<div class="head">
    <button type="button" class="icon" class:on={!byName} title="By category" aria-pressed={!byName} onclick={() => (byName = false)}>☰</button>
    <button type="button" class="icon" class:on={byName} title="By name, A to Z" aria-pressed={byName} onclick={() => (byName = true)}>A↓</button>
    <!-- The fold button every list has (v0.9 E583, ruled 27 Dec 2026, 08:43): every category opened, or folded away; none by name. -->
    <FoldAllButton expands={catsFolded} disabled={byName || !headed.length} onclick={() => foldCats(!catsFolded)} compact />
    <input class="find" type="search" placeholder="Search properties…" aria-label="Search properties" bind:value={words} />
  </div>{/if}
  {#if marks.length}
    <div class="marks">{#each marks as m (m.mark + m.why)}<span class="pill {m.mark}" title={m.why}>{m.mark}{m.mark === "exotic" ? " · usually to order" : ""}</span>{/each}</div>
  {/if}
  <div class="body" bind:this={bodyEl}>
    {#if byName}
      {#each ordered as r (r.id)}{@render row(r)}{/each}
    {:else}
      {#each cats as c (c)}
        <!-- Rows of no category come under no heading, and don't fold (a part's own settings did, v0.9 E430, till E594's *General*). -->
        {#if c}
          {@const act = actions[c]}
          <div class="cat" role="button" tabindex="0" aria-expanded={!folded[c]} onclick={() => (folded[c] = !folded[c])} onkeydown={(e) => (e.key === "Enter" || e.key === " ") && e.target === e.currentTarget && (e.preventDefault(), (folded[c] = !folded[c]))}>
            <span class="tri">{folded[c] ? "▸" : "▾"}</span><span class="cname">{c}</span>{#if notes[c]}<span class="cnote">{notes[c]}</span>{/if}
            {#if act}<button type="button" class="cact" title={act.title} disabled={act.off} onclick={(e) => (e.stopPropagation(), act.run())}>{act.label}</button>{/if}
          </div>
        {/if}
        {#if !c || !folded[c]}
          {#each ordered.filter((r) => r.category === c) as r (r.id)}{@render row(r)}{/each}
        {/if}
      {/each}
    {/if}
    {#if !ordered.length}<p class="none">{words.trim() ? "Nothing matches." : "Nothing to set here."}</p>{/if}
    {@render foot?.()}
  </div>
  {#if !bare}
  <!-- On a plain list one height, whatever's said, so its rows never move as they're picked. -->
  <div class="why" aria-live="polite" style:max-height="{whyMost}px" style:min-height="{plain && !fits ? whyMost : Math.min(64, whyMost)}px">
    {#if refused && pickedRow && refused.id === pickedRow.id}
      <strong>{pickedRow.label}</strong>
      <p class="refused">{refused.why}</p>
      {#if pickedRow.category}<p class="cat-of">Category: {pickedRow.category}</p>{/if}
    {:else if pickedRow}
      <strong>{pickedRow.label}</strong>
      <!-- Another's to change: whose, and the ways on, before what it's for. -->
      {#if pickedRow.lock}<p class="lockw">{pickedRow.lock.says}</p><p class="lacts">{#each pickedRow.lock.acts as a (a.label)}<button type="button" class="small" title={a.title ?? ""} onclick={a.run}>{a.label}</button>{/each}</p>{/if}
      {#if pickedRow.why && !pickedRow.lock}<p>{pickedRow.why}</p>{/if}
      <!-- What it's set to, in the words beside it in its list. -->
      {#if saysNow}<p class="now"><b>{saysNow.label}</b> {saysNow.says}</p>{/if}
      <!-- A row that doesn't apply as it's set (v0.9 E606): why, under what it's for. -->
      {#if pickedRow.off && pickedRow.off !== pickedRow.why}<p class="off">{pickedRow.off}</p>{/if}
      {#if pickedRow.check}<p class="cwhy" class:err={pickedRow.check.level === "error"}><span class="cdot" class:err={pickedRow.check.level === "error"}></span>{pickedRow.check.why}</p>{/if}
      <!-- Where it's set (v0.9 E437): from elsewhere, said; set here, said, with Reset where it can go back. -->
      {#if fromElsewhere(pickedRow)}<p class="from">From {pickedRow.from}</p>
      {:else if pickedRow.from === "here"}<p class="from">Set here{#if resettable(pickedRow)}<button type="button" class="reset" title="Put it back to what it would be if it weren't set here" onclick={() => onreset?.(pickedRow.id)}>Reset</button>{/if}</p>{/if}
      {#if pickedRow.category}<p class="cat-of">Category: {pickedRow.category}</p>{/if}
    {:else}
      <p class="cat-of">Pick a line: what it's for shows here.</p>
    {/if}
  </div>
  {/if}
</div>
{#if valuesAt}
  {#await valuesWindow() then m}
    <m.default fields={valuesAt.fields} start={valuesAt.start} onclose={() => (valuesAt = null)} />
  {/await}
{/if}
{#if menuAt && menuItems.length}
  <!-- A property's right-click menu (v0.9 E557): Copy, Paste where it can be set, Reset where it can go back. -->
  <ContextMenu at={menuAt} items={menuItems} onclose={() => (menuAt = null)} />
{/if}

<style>
  .grid {
    display: flex;
    flex-direction: column;
    min-height: 0;
    height: 100%;
    font-size: 12px;
    color: var(--text);
  }
  .of {
    margin: 6px 8px 0;
    font-weight: 600;
  }
  .head {
    display: flex;
    gap: 4px;
    align-items: center;
    padding: 6px 8px;
    border-bottom: 1px solid var(--line);
  }
  .icon {
    min-width: 26px;
    height: 24px;
    padding: 0 4px;
    border: 1px solid var(--line-strong);
    border-radius: 3px;
    background: var(--button);
    color: var(--text-2);
    font-size: 11px;
  }
  .icon.on {
    background: var(--picked);
    color: var(--on-picked);
    border-color: var(--accent);
  }
  .find {
    flex: 1;
    min-width: 0;
    height: 24px;
  }
  .marks {
    display: flex;
    gap: 4px;
    flex-wrap: wrap;
    padding: 4px 8px;
  }
  .body {
    flex: 1 1000 auto;
    overflow: auto;
    min-height: 0;
  }
  .cat {
    display: flex;
    width: 100%;
    align-items: center;
    gap: 4px;
    height: 24px;
    padding: 0 6px;
    border: 0;
    border-top: 1px solid var(--line);
    background: var(--raised);
    color: var(--text);
    font-weight: 700;
    text-align: left;
  }
  .cat {
    cursor: pointer;
    user-select: none;
  }
  /* A value of several (v0.9 E568, E570): its words in a box as a combo's, a … at its right for its Values window. */
  .fieldsbtn {
    display: flex;
    align-items: center;
    width: 100%;
    min-width: 0;
    height: 22px;
    padding: 0 6px;
    border: 1px solid var(--line-strong);
    border-radius: 3px;
    background: var(--field);
    color: var(--text);
    font-size: 12px;
    text-align: left;
    cursor: pointer;
  }
  .fieldsbtn.none .fv {
    color: var(--text-3);
  }
  .fieldsbtn .fv {
    flex: 1;
    min-width: 0;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .fieldsbtn .fdots {
    flex: none;
    color: var(--text-3);
  }
  .fieldsbtn:hover,
  .fieldsbtn:focus-visible {
    border-color: var(--accent);
  }
  /* A category's own action (v0.9 E432), at its heading's right: drawn as the grid's links are, no box (v0.9 E569). */
  .cact {
    height: 20px;
    padding: 0 2px;
    border: 0;
    background: none;
    color: var(--accent);
    font-size: 12px;
    font-weight: 400;
    cursor: pointer;
  }
  .cact:hover:not(:disabled) {
    text-decoration: underline;
  }
  .cact:disabled {
    color: var(--text-3);
    cursor: default;
  }
  .tri {
    width: 12px;
    color: var(--text-3);
  }
  .cname {
    flex: 1;
  }
  .cnote {
    font-weight: 400;
    color: var(--text-3);
    font-size: 11px;
  }
  .row {
    display: grid;
    grid-template-columns: minmax(90px, 40%) 1fr;
    align-items: center;
    height: 26px;
    padding: 0 6px 0 18px;
    border-top: 1px solid var(--line);
    gap: 6px;
    position: relative;
  }
  .row.indent {
    padding-left: 32px;
  }
  /* Notes, pictures and a held editor take the height they need (v0.9 E414, E415), the label at their top. */
  .row.tall {
    height: auto;
    min-height: 26px;
    align-items: start;
    padding-top: 3px;
    padding-bottom: 3px;
  }
  .row.tall .label {
    line-height: 20px;
  }
  /* A held editor in the value's place (v0.9 E415): a row high, or as high as it needs. */
  .row.holds {
    height: auto;
    min-height: 26px;
  }
  .notes {
    width: 100%;
    min-height: 54px;
    resize: vertical;
    font: inherit;
  }
  .pics {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    align-items: center;
  }
  .pic {
    position: relative;
    display: inline-flex;
    width: 64px;
    height: 48px;
    border: 1px solid var(--line);
    border-radius: 3px;
    background: var(--raised);
    overflow: hidden;
  }
  /* One alone is as wide as it is (a logo), within reason. */
  .pics.one .pic {
    width: auto;
    min-width: 48px;
    max-width: 180px;
  }
  .pics.one .pic img {
    width: auto;
    max-width: 180px;
  }
  .pic a {
    display: flex;
    width: 100%;
    height: 100%;
  }
  .pic img {
    width: 100%;
    height: 100%;
    object-fit: contain;
  }
  .pic .off {
    position: absolute;
    top: 1px;
    right: 1px;
    width: 16px;
    height: 16px;
    padding: 0;
    border: 0;
    border-radius: 2px;
    background: var(--panel);
    color: var(--text-2);
    font-size: 11px;
    line-height: 16px;
  }
  .add {
    position: relative;
    display: inline-flex;
    align-items: center;
    padding: 0 4px;
    height: 22px;
    color: var(--accent);
    cursor: pointer;
  }
  .add input {
    position: absolute;
    inset: 0;
    opacity: 0;
    cursor: pointer;
  }
  .held {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 4px;
    min-width: 0;
    width: 100%;
  }
  /* A combo's ▾, and its list open under its row (v0.9 E414, E415): its items as small buttons under the value. */
  .drop {
    flex: none;
    width: 16px;
    height: 20px;
    padding: 0;
    border: 0;
    background: none;
    color: var(--text-3);
    font-size: 10px;
    line-height: 20px;
  }
  .row:hover .drop,
  .drop.open {
    color: var(--accent);
  }
  /* The combo's drop-down (07:02): one item a line, over the rows; a box round only the value it holds (06:46). */
  .combolist {
    z-index: var(--z-popup);
    display: grid;
    grid-template-columns: max-content 1fr;
    grid-auto-rows: max-content;
    align-content: start;
    column-gap: 14px;
    max-width: 480px;
    overflow: auto;
    padding: 3px;
    background: var(--panel);
    border: 1px solid var(--line);
    border-radius: 4px;
    box-shadow: 0 6px 16px var(--shadow);
    font-size: 12px;
  }
  .combolist .swgroup,
  .combolist .nomatch,
  .combolist .findq {
    grid-column: 1 / -1;
  }
  .combolist .findq,
  .swlist .findq {
    position: sticky;
    top: -3px;
    z-index: 1;
    flex: none;
    height: 24px;
    margin-bottom: 3px;
    font-size: 12px;
  }
  /* The rows alone, as tall as they are, their names a column as wide as its owner says. */
  .grid.bare {
    height: auto;
  }
  .bare .row {
    grid-template-columns: var(--label-w, 76px) 1fr;
    padding-left: 10px;
    user-select: none;
    outline: none;
  }
  .bare .row:focus-visible {
    box-shadow: inset 0 0 0 1px var(--accent);
  }
  .pk .swtxt {
    padding-left: 4px;
    flex: 1;
  }
  .swtxt.none {
    color: var(--text-3);
  }
  .ends {
    display: flex;
    flex: none;
    align-items: center;
  }
  /* On a card's rows its marks lie over the row's end, as it's pointed at or picked: the words have the whole of it
     (30 Dec 2026, 14:40: kept room for, they cut every row short). */
  .bare .ends {
    position: absolute;
    top: 0;
    right: 0;
    bottom: 0;
    display: none;
    padding: 0 4px 0 18px;
    background: linear-gradient(var(--hover), var(--hover)), var(--panel);
    mask-image: linear-gradient(to right, transparent, currentcolor 16px);
  }
  .bare .row.picked .ends {
    background: var(--picked);
  }
  .bare .row:hover .ends,
  .bare .row.picked .ends,
  .bare .ends:has(.drop.open) {
    display: flex;
  }
  /* What can be done with one that's only proposed, as its row's pointed at or picked. */
  .gact {
    flex: none;
    width: 20px;
    height: 18px;
    line-height: 1;
    padding: 0;
    border: 0;
    background: none;
    color: var(--accent);
  }
  .gact:hover {
    background: var(--hover);
    border-radius: 4px;
  }
  .swtxt.ghosted {
    line-height: 15px;
  }
  .swtxt.ghosted.in,
  .swtxt.ghosted.maybe {
    color: var(--accent);
    font-style: italic;
  }
  .ghosted.out {
    color: var(--text-3);
    text-decoration: line-through;
  }
  .combolist.ticks {
    display: flex;
    flex-direction: column;
    min-width: 170px;
  }
  .combolist.ticks label {
    display: flex;
    align-items: center;
    gap: 7px;
    min-height: 24px;
    padding: 0 8px;
  }
  .combolist.ticks label:hover {
    background: var(--hover);
  }
  .combolist.ticks label.none {
    color: var(--text-3);
  }
  .combolist .another {
    height: 24px;
    margin: 3px 5px;
    font-size: 12px;
  }
  .combolist .lb {
    display: flex;
    align-items: center;
  }
  .combolist .says {
    color: var(--text-3);
    font-weight: normal;
    white-space: normal;
    min-width: 7.5em;
  }
  .pickonly {
    cursor: default;
  }
  .why .now {
    color: var(--text-2);
  }
  .combolist button {
    display: grid;
    grid-template-columns: subgrid;
    grid-column: 1 / -1;
    align-items: center;
    min-height: 22px;
    padding: 0 8px;
    border: 1px solid transparent;
    border-radius: 3px;
    background: none;
    color: var(--text);
    font-size: 12px;
    text-align: left;
    white-space: nowrap;
  }
  .combolist button:hover:not(:disabled),
  .combolist button.active {
    background: var(--hover);
  }
  .combolist button.on {
    border-color: var(--accent);
    font-weight: 600;
  }
  .combolist button:disabled {
    color: var(--text-3);
  }
  .nomatch {
    padding: 2px 8px;
  }
  .nomatch {
    color: var(--text-3);
    font-size: 11.5px;
  }
  /* A wide held editor: across the row, under its label. */
  .wide {
    min-width: 0;
    padding: 4px 8px 6px 18px;
    border-top: 0;
    overflow: hidden;
  }
  .wide.indent {
    padding-left: 32px;
  }
  /* What a row's ▸ opens: under it, in line with its own rows. */
  /* What a row's opened to, edge to edge under it. */
  .under {
    border-top: 1px solid var(--line);
  }
  .exp {
    position: absolute;
    left: 2px;
    top: 0;
    width: 16px;
    height: 100%;
    padding: 0;
    border: 0;
    background: none;
    color: var(--text-3);
    font-size: 11px;
    line-height: 1;
  }
  .exp:hover {
    color: var(--text);
  }
  .row.picked {
    background: var(--picked);
  }
  /* Still to set before it's checked (v0.9 E415): amber, as the page's notes were. */
  .row.warn .label,
  .row.warn .hint {
    color: var(--warn);
  }
  .licon {
    float: right;
    margin: 1px 4px 0 0;
    color: var(--text-2);
  }
  .label {
    color: var(--text-2);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .value {
    display: flex;
    align-items: center;
    gap: 4px;
    min-width: 0;
  }
  /* A value's editor (ruled 06:46, WPF's): plain text until it's hovered or edited, then its box; every one fills its
     value's column to the same edge, its unit and a combo's ▾ inside it. */
  .ed,
  .box {
    height: 22px;
    min-width: 0;
    flex: 1;
    font-size: 12px;
    border: 1px solid transparent;
    border-radius: 3px;
    background: transparent;
    color: var(--text);
    padding: 0 4px;
  }
  .box {
    display: flex;
    align-items: center;
    gap: 4px;
    padding: 0;
  }
  .box .in {
    flex: 1;
    min-width: 0;
    height: 20px;
    padding: 0 4px;
    border: 0;
    border-radius: 3px;
    background: transparent;
    color: var(--text);
    font-size: 12px;
    outline: none;
  }
  .row:hover .ed,
  .row:hover .box {
    border-color: var(--line-strong);
  }
  .ed:focus,
  .box:focus-within {
    border-color: var(--accent);
    background: var(--field);
    outline: none;
  }
  textarea.ed {
    height: auto;
    padding-top: 3px;
    padding-bottom: 3px;
  }
  .unit {
    flex: none;
    padding-right: 4px;
    color: var(--text-3);
    white-space: nowrap;
  }
  .stepv {
    color: var(--text-2);
    white-space: nowrap;
  }
  .steps {
    display: flex;
    align-items: center;
    gap: 4px;
    flex: 1;
    min-width: 0;
  }
  .steps input {
    flex: 1;
    min-width: 0;
  }
  .box .swatch {
    margin-left: 4px;
  }
  /* A colour's box (v0.9 E435): plain until hovered, as every editor; its swatch, its words cut short, its ▾. */
  .swbtn {
    display: flex;
    align-items: center;
    gap: 6px;
    flex: 1;
    min-width: 0;
    height: 20px;
    padding: 0 4px 0 0;
    border: 0;
    background: transparent;
    color: var(--text);
    font-size: 12px;
    text-align: left;
  }
  .swtxt {
    flex: 1;
    min-width: 0;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .caret {
    flex: none;
    font-size: 10px;
    color: var(--text-3);
  }
  .swatch.none {
    border-style: dashed;
    background: transparent;
  }
  .value > .swatch {
    margin-left: 4px;
  }
  /* A colour's list, its swatches beside each, under its headings (v0.9 E435). */
  .swlist {
    z-index: var(--z-popup);
    display: flex;
    flex-direction: column;
    overflow: auto;
    padding: 3px;
    background: var(--panel);
    border: 1px solid var(--line);
    border-radius: 4px;
    box-shadow: 0 6px 16px var(--shadow);
    font-size: 12px;
  }
  .swlist button {
    display: flex;
    align-items: center;
    gap: 8px;
    flex: none;
    height: 22px;
    padding: 0 8px;
    border: 1px solid transparent;
    border-radius: 3px;
    background: none;
    color: var(--text);
    font-size: 12px;
    text-align: left;
    white-space: nowrap;
  }
  .swlist button.sub {
    padding-left: 16px;
  }
  /* What a colour's for (v0.9 E608: a lamp's), faint after its name. */
  .swlist .says {
    color: var(--text-3);
    font-weight: normal;
  }
  .swlist button:hover:not(:disabled) {
    background: var(--hover);
  }
  .swlist button.on {
    border-color: var(--accent);
    font-weight: 600;
  }
  .swlist button:disabled {
    color: var(--text-3);
  }
  .swgroup {
    padding: 5px 8px 1px;
    font-size: 11px;
    font-weight: 600;
    color: var(--text-2);
  }
  /* Round, as a wire's and a supply's swatches are (v0.9 E435). */
  .swatch {
    width: 12px;
    height: 12px;
    border: 1px solid var(--line-strong);
    border-radius: 50%;
    flex: none;
  }
  /* A selection row (ruled 06:46): its options plain, a box round only the one picked. */
  .choices {
    display: inline-flex;
    flex-wrap: wrap;
    gap: 2px;
  }
  .choices button {
    min-width: 22px;
    height: 22px;
    padding: 0 6px;
    border: 1px solid transparent;
    border-radius: 3px;
    background: none;
    color: var(--text-2);
    font-size: 12px;
  }
  /* Six or more in a row: closer, so they stay on one line. */
  .choices:has(> button:nth-child(6)) button {
    min-width: 0;
    padding: 0 4px;
  }
  .choices button:hover:not(:disabled):not(.on) {
    background: var(--hover);
    color: var(--text);
  }
  .choices button.on {
    border-color: var(--accent);
    background: var(--picked);
    color: var(--text);
    font-weight: 600;
  }
  .choices button:disabled {
    opacity: 0.45;
  }
  /* An IO type in its chip's own colour, the one it is filled as its chip is. */
  [data-tone="di"] {
    --tone: var(--on-picked);
    --tone-bg: var(--picked);
  }
  [data-tone="do"] {
    --tone: var(--warn);
    --tone-bg: var(--warn-bg);
  }
  [data-tone="ai"] {
    --tone: var(--good);
    --tone-bg: var(--good-bg);
  }
  [data-tone="ao"] {
    --tone: var(--violet);
    --tone-bg: var(--violet-bg);
  }
  .choices button[data-tone],
  .choices button[data-tone]:hover:not(:disabled):not(.on) {
    color: var(--tone, var(--text-2));
  }
  .choices button[data-tone].on {
    border-color: var(--tone, var(--text-3));
    background: var(--tone-bg, var(--raised));
    color: var(--tone, var(--text));
  }
  .tonec {
    padding: 0 5px;
    border: 1px solid var(--tone, var(--line-strong));
    border-radius: 3px;
    background: var(--tone-bg, var(--panel));
    color: var(--tone, var(--text-2));
    font-size: 11px;
  }
  .read.locked {
    color: var(--text);
  }
  .why .lockw {
    color: var(--text);
  }
  .why .lacts {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    margin: 5px 0;
  }
  .read {
    color: var(--text-2);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .read.mixed {
    font-style: italic;
    color: var(--text-3);
  }
  .read.alert {
    color: var(--error);
  }
  /* One line, cut short with the whole on hover, as a read value is (a device's long name, v0.9 E414). */
  .link {
    min-width: 0;
    max-width: 100%;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .link,
  .coll {
    border: 0;
    background: none;
    padding: 0;
    color: var(--accent);
    font-size: 12px;
    text-align: left;
    cursor: pointer;
  }
  .coll {
    color: var(--text-2);
  }
  /* An action beside its value (v0.9 E441): after the editor, kept whole. */
  .link.after {
    flex: none;
    max-width: none;
  }
  /* Red where it throws work away (v0.9 E304): a wire's *Reset route* (v0.9 E439). */
  .link.after.danger {
    color: var(--error);
  }
  /* What Check says of a row (v0.9 E468): a little dot by its name, amber, red for an error; its why in the pane. */
  .cdot {
    position: relative;
    display: inline-block;
    width: 7px;
    height: 7px;
    margin-right: 5px;
    border-radius: 50%;
    background: var(--warn);
    vertical-align: middle;
  }
  /* Hovered, it lists what's on it: with room round it to be hovered. */
  .cdot::after {
    content: "";
    position: absolute;
    inset: -5px;
  }
  .cdot.err {
    background: var(--error);
  }
  .why .cwhy {
    color: var(--warn) !important;
  }
  .why .cwhy.err {
    color: var(--error) !important;
  }
  /* A setting from elsewhere (its device, its strip) reads faint (v0.9 E437). */
  .row.faint .value {
    opacity: 0.62;
  }
  /* A row that doesn't apply as it's set (v0.9 E606): its label and value faint, greyed. */
  .row.off .label,
  .row.off .value {
    opacity: 0.42;
  }
  .why .off {
    font-style: italic;
    color: var(--text-3);
  }
  .why .from {
    display: flex;
    align-items: center;
    gap: 8px;
    font-style: italic;
    color: var(--text-3);
  }
  .reset {
    height: 20px;
    padding: 0 8px;
    border: 1px solid var(--line-strong);
    border-radius: 3px;
    background: var(--button);
    color: var(--text);
    font-size: 11.5px;
    font-style: normal;
  }
  .reset:hover {
    border-color: var(--accent);
    color: var(--accent);
  }
  .hint {
    color: var(--text-3);
    cursor: help;
  }
  .sugg {
    border: 1px dashed var(--line-strong);
    border-radius: 3px;
    background: none;
    color: var(--text-2);
    font-size: 11px;
    padding: 0 4px;
    white-space: nowrap;
  }
  .row.above::before {
    content: "";
    position: absolute;
    left: 0;
    right: 0;
    top: -2px;
    height: 3px;
    border-radius: 2px;
    background: var(--accent);
    z-index: 2;
  }
  .row.lit {
    box-shadow: inset 0 0 0 1px var(--accent);
    background: var(--picked);
  }
  .pill {
    border-radius: 9px;
    padding: 0 6px;
    font-size: 10.5px;
    line-height: 16px;
    white-space: nowrap;
  }
  .pill.exotic {
    background: var(--violet-bg);
    color: var(--violet);
  }
  .pill.discouraged {
    background: var(--warn-bg);
    color: var(--warn);
  }
  .pill.speculative {
    background: var(--cyan-bg);
    color: var(--cyan);
  }
  .pill.impossible {
    background: var(--error-bg);
    color: var(--error);
  }
  .refused {
    color: var(--error) !important;
  }
  .pill.suggested {
    border: 1px dashed var(--line-strong);
    color: var(--text-2);
  }
  .none {
    padding: 8px;
    color: var(--text-3);
  }
  /* A third of the grid's height at most, its words scrolling inside it (v0.9 E496): it grew to its words, up over the rows. */
  .why {
    flex: 0 1 auto;
    border-top: 1px solid var(--line);
    padding: 6px 8px;
    overflow: auto;
  }
  .why p {
    margin: 2px 0;
    color: var(--text-2);
  }
  .why .cat-of {
    font-style: italic;
    color: var(--text-3);
  }
</style>
