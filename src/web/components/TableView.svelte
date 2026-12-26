<script lang="ts">
  import { benchOf } from "../../core/symbols";
  import { columnOf } from "../../core/geometry";
  import { resolveFields } from "../../core/fields";
  import { requireSymbol } from "../../core/symbols";
  import { displayTag } from "../../core/tags";
  import { masterOf } from "../../core/xref";
  import { replaceInElements, setTagLocks, updateElementAnywhere } from "../../core/ops";
  import { KEYS, type KeyRow } from "../keys";
  import type { Editor } from "../editor.svelte";
  import type { Element, Page } from "../../core/model";
  import DataGrid, { type GCol, type GGroup, type GPick, type GRow } from "./DataGrid.svelte";

  /**
   * Every element in the project as a row (DESIGN.md §11), as E419's grid (v0.9 E425, N11), with a list down its side by
   * kind or by sheet: picking one there shows its rows alone; *All* shows them all, under a heading each. A label is
   * edited in its cell, a tag fixed or not in its; its search (which finds a plant by its tag: no plant drop-down since
   * v0.9 E465) and its find and replace are kept, acting on the rows picked in the grid, as its ticks did.
   */
  let { editor }: { editor: Editor } = $props();

  let text = $state("");
  let find = $state("");
  let replace = $state("");
  /** The side list: by kind or by sheet, and the one picked ("" for all). */
  let by: "kind" | "sheet" = $state("kind");
  let only = $state("");
  let folded = $state(new Set<string>());

  interface Line {
    el: Element;
    page: Page;
    tag: string;
    type: string;
    label: string;
    shown: string;
    linked: boolean;
  }
  const rows = $derived.by(() => {
    const out: Line[] = [];
    for (const page of editor.project.pages) {
      for (const el of page.elements) {
        if (el.symbol === "junction") continue;
        const linked = masterOf(editor.project, el);
        out.push({
          el,
          page,
          tag: displayTag(el, editor.project),
          type: requireSymbol(el.symbol).name,
          label: el.label,
          shown: resolveFields(el.label, editor.project),
          linked: !!linked,
        });
      }
    }
    return out;
  });

  /**
   * Its search of the tag, type and label (v0.9 E465, ruled 17:00, on mock-up 12): a plant is found by its tag, its views
   * by theirs and what names it in a label by its fields as they read; the drop-down of every plant by its tag went.
   */
  const filtered = $derived.by(() => {
    const t = text.trim().toLowerCase();
    return rows.filter((r) => !t || `${r.tag} ${r.type} ${r.shown}`.toLowerCase().includes(t));
  });
  /** A row's place in the side list: its kind, or its sheet. */
  const keyOf = (r: Line) => (by === "kind" ? r.el.symbol : r.page.id);
  /** The side list's entries, in the order their rows come: each kind by its name, each sheet by its number. */
  const side = $derived.by(() => {
    const seen = new Map<string, { key: string; name: string; sub: string; n: number }>();
    for (const r of filtered) {
      const k = keyOf(r);
      const at = seen.get(k);
      if (at) at.n++;
      else seen.set(k, by === "kind" ? { key: k, name: r.type, sub: "", n: 1 } : { key: k, name: `${r.page.number}`, sub: r.page.title || "", n: 1 });
    }
    const list = [...seen.values()];
    return by === "kind" ? list.sort((a, b) => a.name.localeCompare(b.name)) : list;
  });
  // A kind or a sheet that's gone from the list (a filter, or the other way of listing) shows them all again.
  $effect(() => {
    if (only && !side.some((s) => s.key === only)) only = "";
  });
  const shown = $derived(only ? filtered.filter((r) => keyOf(r) === only) : filtered);

  // No *Sheet* and *Col* (v0.9 E466, ruled 17:00, on mock-up 12): a part's tag holds them; *By sheet* still sorts by sheet.
  const COLS: GCol[] = [
    { key: "tag", label: "Tag", w: 130 },
    { key: "type", label: "Type", w: 150 },
    { key: "label", label: "Label", w: 300 },
    { key: "fixed", label: "Tag fixed", w: 90 },
  ];
  const fixable = (r: Line) => benchOf(r.el) === "draft";
  const tagTitle = (r: Line) => (r.linked ? "Takes its coil's tag" : r.el.symbol === "plant-view" || !requireSymbol(r.el.symbol).kind(r.el) ? "" : "Given by Renumber; Tag fixed keeps it as it is");
  /** Where a thing with no tag is (v0.9 E466): *sheet 3 · column 47*, or a surface by its name. */
  const placeOf = (r: Line) => (r.page.surface ? r.page.title : `sheet ${r.page.number} · column ${columnOf(r.el.pos[0])}`);
  const gridRow = (r: Line): GRow => ({
    id: r.el.id,
    cells: {
      // Renumber's, never typed (v0.9 E288, R3, R53): Tag fixed keeps it. One with none says where it is, faint (v0.9 E466).
      tag: r.tag ? { text: r.tag, grey: true, title: tagTitle(r) } : { text: placeOf(r), faint: true, title: "It has no tag: where it is" },
      type: { text: r.type },
      label: { text: r.label, ...(r.shown !== r.label ? { title: r.shown } : {}) },
      fixed: { text: fixable(r) ? (r.el.params.locked === true ? "Fixed" : "") : "", title: fixable(r) ? "Renumber keeps a fixed tag as it is" : "" },
    },
  });
  /** All: a heading for each kind or sheet, its rows under it; one picked in the side list, its rows alone. */
  const groups = $derived.by((): GGroup[] => {
    if (only) return [{ key: only, rows: shown.map(gridRow) }];
    return side.map((s) => ({
      key: s.key,
      head: { label: by === "kind" ? s.name : `Sheet ${s.name}`, sub: `${by === "sheet" && s.sub ? `${s.sub} · ` : ""}${s.n} row${s.n === 1 ? "" : "s"}` },
      folded: folded.has(s.key),
      rows: filtered.filter((r) => keyOf(r) === s.key).map(gridRow),
    }));
  });
  function fold(key: string) {
    const next = new Set(folded);
    if (next.has(key)) next.delete(key);
    else next.add(key);
    folded = next;
  }
  const lineOf = (id: string) => rows.find((r) => r.el.id === id);
  const editable = (row: GRow, col: string) => col === "label" || (col === "fixed" && !!lineOf(row.id) && fixable(lineOf(row.id)!));
  const choices = (row: GRow, col: string) => (col === "fixed" ? { list: [{ text: "Fixed", says: "Renumber keeps its tag as it is" }, { text: "Not fixed", says: "Renumber gives it its tag" }] } : undefined);
  /** A value set in one of several picked cells goes to all of them (v0.9 E467, ruled 17:00, on mock-up 12): one undo. */
  function commitMany(rows: GRow[], col: string, value: string) {
    const ids = rows.map((r) => r.id);
    if (col === "label") editor.apply((p) => ids.forEach((id) => updateElementAnywhere(p, id, { label: value })));
    else if (col === "fixed") {
      const on = /^fixed$/i.test(value.trim());
      editor.apply((p) => setTagLocks(p, ids, on));
    }
  }
  function commit(row: GRow, col: string, value: string) {
    if (col === "label") editor.apply((p) => updateElementAnywhere(p, row.id, { label: value }));
    else if (col === "fixed") {
      const on = /^fixed$/i.test(value.trim());
      editor.apply((p) => setTagLocks(p, [row.id], on));
    }
  }

  /** The rows picked in the grid: what find and replace, *Fix tags* and *Show* act on, as the ticks were. */
  let pickedIds: string[] = $state([]);
  const onpick = (p: GPick) => (pickedIds = [...new Set(p.rows.map((x) => x.row.id))]);
  let grid: { pickAll: () => void } | undefined = $state();
  const ids = $derived(pickedIds.filter((id) => shown.some((r) => r.el.id === id)));

  function doReplace() {
    let n = 0;
    const list = ids;
    // In labels only (v0.9 E288): a tag is Renumber's, never typed (R3, R53).
    if (editor.apply((p) => (n = replaceInElements(p, list, find, replace, { label: true })))) {
      editor.flash(`Changed ${n} of ${list.length}`);
    }
  }
  /** A copy for a spreadsheet, as a schedule's (v0.9 E424): the picked columns' heads, then their cells. */
  const withHeads = (p: GPick) => {
    const clean = (t: string) => t.replace(/[\t\n]/g, " ");
    return [p.cols.map((c) => clean(COLS.find((x) => x.key === c)?.label ?? c)).join("\t"), ...p.rows.map((x) => p.cols.map((c) => clean(x.row.cells[c]?.text ?? "")).join("\t"))].join("\n");
  };
  // Its keys along its foot: it edits, and copies with the heads; nothing is pasted into it.
  const footKeys = (KEYS as readonly KeyRow[]).filter((k) => ["grid-edit", "grid-copy-heads", "grid-undo"].includes(k.id));
</script>

<div class="table-view">
  <div class="bar">
    <strong>All elements</strong>
    <input bind:value={text} placeholder="Search tag, type or label" aria-label="Search tag, type or label" />
    <span class="count">{shown.length} rows</span>
  </div>
  <div class="bulk">
    <span>{ids.length} picked:</span>
    <button disabled={!shown.length} onclick={() => grid?.pickAll()} title="Pick every row shown, to change them together">Pick all</button>
    <span class="sep"></span>
    <input bind:value={find} placeholder="Find in labels" aria-label="Find in labels" />
    <input bind:value={replace} placeholder="Replace with" aria-label="Replace with" />
    <button disabled={!ids.length || !find} onclick={doReplace}>Replace</button>
    <span class="sep"></span>
    <button disabled={!ids.length} onclick={() => { const l = ids; editor.apply((p) => setTagLocks(p, l, true)); }}>Fix tags</button>
    <button disabled={!ids.length} onclick={() => { const l = ids; editor.apply((p) => setTagLocks(p, l, false)); }}>Unfix</button>
    <span class="sep"></span>
    <button disabled={ids.length !== 1} onclick={() => editor.goTo(ids[0]!)} title="Go to the row picked, on its sheet">Show</button>
  </div>
  <div class="split">
    <!-- The list down its side (v0.9 E425): by kind or by sheet, each with its rows' count; All shows them all. -->
    <div class="side">
      <div class="pt-chips by" role="radiogroup" aria-label="List by">
        <button class="pt-chip" class:on={by === "kind"} role="radio" aria-checked={by === "kind"} onclick={() => ((by = "kind"), (only = ""))}>By kind</button>
        <button class="pt-chip" class:on={by === "sheet"} role="radio" aria-checked={by === "sheet"} onclick={() => ((by = "sheet"), (only = ""))}>By sheet</button>
      </div>
      <div class="slist">
        <button class="srow" class:picked={!only} onclick={() => (only = "")}><span class="name">All</span><span class="n">{filtered.length}</span></button>
        {#each side as s (s.key)}
          <button class="srow" class:picked={only === s.key} onclick={() => (only = s.key)} title={s.sub}>
            <span class="name">{by === "sheet" ? `${s.name} ${s.sub}` : s.name}</span><span class="n">{s.n}</span>
          </button>
        {/each}
      </div>
    </div>
    <div class="gbox">
      {#if shown.length}
        <DataGrid bind:this={grid} {groups} cols={COLS} label="All elements" {editable} {choices} oncommit={commit} oncommitmany={commitMany} onfold={fold} {onpick} copy={withHeads} {footKeys} count="{shown.length} row{shown.length === 1 ? '' : 's'}" flash={editor.flash} />
      {:else}
        <p class="hint pad">Nothing matches.</p>
      {/if}
    </div>
  </div>
</div>

<style>
  .table-view {
    display: flex;
    flex-direction: column;
    height: 100%;
    min-height: 0;
    background: var(--panel);
  }
  /* Narrow, the bars wrap onto more rows rather than squeeze (after v0.6). */
  .bar,
  .bulk {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 6px 8px;
    padding: 6px 10px;
    border-bottom: 1px solid var(--line);
    font-size: 13px;
  }
  .bar > *,
  .bulk > * {
    white-space: nowrap;
  }
  .bar input,
  .bulk input {
    min-width: 0;
    flex: 1 1 8em;
    max-width: 16em;
  }
  .bulk {
    background: var(--raised);
  }
  .sep {
    width: 1px;
    height: 18px;
    background: var(--line);
  }
  .count {
    color: var(--text-3);
  }
  /* The side list and the grid (v0.9 E425): the grid scrolls inside its own height, its heads kept. */
  .split {
    flex: none;
    display: grid;
    grid-template-columns: 220px minmax(0, 1fr);
    grid-template-rows: minmax(0, 1fr);
    height: calc(100vh - 300px);
    min-height: 320px;
  }
  .side {
    display: flex;
    flex-direction: column;
    min-height: 0;
    border-right: 1px solid var(--line);
  }
  .by {
    padding: 8px 10px;
    border-bottom: 1px solid var(--line);
  }
  .by .pt-chip {
    padding: 1px 10px;
    font-size: 12px;
  }
  .slist {
    overflow: auto;
    flex: 1;
    min-height: 0;
  }
  .srow {
    display: flex;
    align-items: baseline;
    gap: 6px;
    width: 100%;
    padding: 5px 10px;
    border: none;
    border-bottom: 1px solid var(--line);
    border-radius: 0;
    background: none;
    text-align: left;
    font-size: 13px;
  }
  .srow:hover {
    background: var(--hover);
  }
  .srow.picked {
    background: var(--picked);
    box-shadow: inset 3px 0 0 var(--accent);
  }
  .srow .name {
    flex: 1;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .srow .n {
    color: var(--text-3);
    font-size: 12px;
  }
  .gbox {
    display: flex;
    min-width: 0;
    min-height: 0;
  }
  .hint.pad {
    padding: 10px 12px;
    color: var(--text-3);
    font-size: 12px;
  }
</style>
