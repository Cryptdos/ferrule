<script lang="ts">
  import { held } from "../keys";
  import { dismiss } from "../dismiss";
  import { addPage, addSparePage, deletePage, duplicatePage, movePage, setPageType } from "../../core/ops";
  import { sheetCount } from "../../core/panel";
  import NewGaSheetDialog from "./NewGaSheetDialog.svelte";
  import { portal } from "../portal";
  import { columnOf } from "../../core/geometry";
  import { resolveFields } from "../../core/fields";
  import { benchOf, isBar, requireSymbol } from "../../core/symbols";
  import { displayTag, elementTexts } from "../../core/tags";
  import type { Page } from "../../core/model";
  import type { Editor } from "../editor.svelte";
  import Icon from "./Icon.svelte";

  /**
   * The sheets, each folding open to what's on it (for the workbench in use),
   * in column order. Clicking an item selects it on its sheet.
   */
  let { editor }: { editor: Editor } = $props();

  let open: Record<string, boolean> = $state({});
  let filter = $state("");
  let addMenu = $state(false);
  /** The New surface prompt (v0.9 E1; it was A33's New GA sheet). */
  let newGa = $state(false);
  let list: HTMLDivElement | undefined = $state();

  type Row = { id: string; tag: string; text: string; col: number; y: number };

  function rowsOf(page: Page): Row[] {
    const p = editor.project;
    if (page.ga) {
      return (page.gaItems ?? [])
        .filter((i) => i.kind === "device")
        .map((i) => {
          const ref = i.refs?.[0];
          const el = ref ? p.pages.flatMap((pg) => pg.elements).find((e) => e.id === ref) : undefined;
          return {
            id: i.id,
            tag: el ? displayTag(el, p) : "",
            text: i.text || (el ? requireSymbol(el.symbol).name : "Device"),
            col: Math.round(i.x),
            y: i.y,
          };
        })
        .sort((a, b) => a.y - b.y || a.col - b.col);
    }
    const bench = editor.mode === "annotate" ? "annotate" : "draft";
    const out: Row[] = page.elements
      .filter((e) => e.symbol !== "junction" && benchOf(e) === bench)
      .map((e) => ({
        id: e.id,
        tag: displayTag(e, p),
        text:
          resolveFields(e.label, p) ||
          (isBar(e) ? (elementTexts(e, p).name ?? "") : "") ||
          requireSymbol(e.symbol).name,
        col: columnOf(e.pos[0]),
        y: e.pos[1],
      }));
    if (bench === "annotate") {
      for (const s of page.sections) {
        out.push({ id: s.id, tag: "", text: resolveFields(s.label, p) || "Section box", col: columnOf(s.rect[0]), y: s.rect[1] });
      }
    }
    return out.sort((a, b) => a.col - b.col || a.y - b.y);
  }

  const sheets = $derived.by(() => {
    const q = filter.trim().toLowerCase();
    return editor.project.pages
      .map((page) => {
        const title = resolveFields(page.title, editor.project) || "Untitled sheet";
        const all = open[page.id] || q ? rowsOf(page) : [];
        const rows = q ? all.filter((r) => `${r.tag} ${r.text}`.toLowerCase().includes(q)) : all;
        const titleHit = !q || `${page.number} ${title}`.toLowerCase().includes(q);
        return { page, title, rows, show: titleHit || rows.length > 0, expanded: !!open[page.id] || (!!q && rows.length > 0) };
      })
      .filter((s) => s.show);
  });
  /** Two groups (v0.9 E1): the drawing set's sheets, then the panel's surfaces under *Panel*. */
  const groups = $derived([
    { key: "sheets", name: "", rows: sheets.filter((s) => !s.page.surface) },
    { key: "panel", name: "Panel", rows: sheets.filter((s) => s.page.surface) },
  ]);
  /** The open page's own group, for moving it and deleting it. */
  const own = $derived(editor.project.pages.filter((p) => !!p.surface === !!editor.page.surface));
  const ownIndex = $derived(own.findIndex((p) => p.id === editor.pageId));

  const selected = $derived(new Set(editor.selection));

  // Keep a selected item in view when its sheet is open in the tree.
  $effect(() => {
    const first = editor.selection[0];
    if (!first || !list) return;
    list.querySelector(`[data-id="${first}"]`)?.scrollIntoView({ block: "nearest" });
  });

  function pick(e: MouseEvent, page: Page, id: string) {
    if (page.id !== editor.pageId) editor.setPage(page.id);
    if (held(e, "select-add")) {
      editor.selection = selected.has(id) ? editor.selection.filter((x) => x !== id) : [...editor.selection, id];
      return;
    }
    if (page.ga) {
      editor.selection = [id];
      return;
    }
    editor.goTo(id);
  }

  function add(kind: "sheet" | "spare" | "layout" = "sheet") {
    addMenu = false;
    let id = "";
    editor.apply((p) => {
      if (kind === "spare") id = addSparePage(p, editor.pageId).id;
      else {
        id = addPage(p, kind === "layout" ? "Layout" : "", editor.pageId).id;
        // A layout sheet (v0.9 E1): an ordinary sheet of the set holding views of the panel's surfaces.
        if (kind === "layout") setPageType(p, id, "ga");
      }
    });
    if (id) editor.setPage(id);
  }
  function duplicate() {
    let id = "";
    editor.apply((p) => {
      id = duplicatePage(p, editor.pageId).id;
    });
    if (id) editor.setPage(id);
  }
  function remove() {
    const page = editor.page;
    const n = page.elements.length + (page.gaItems?.length ?? 0);
    const what = n ? ` and the ${n} items on it` : "";
    const name = page.surface ? `the surface “${page.title}”` : `sheet ${page.number}${page.title ? ` “${page.title}”` : ""}`;
    if (!confirm(`Delete ${name}${what}? (Undo brings it back.)`)) return;
    const i = ownIndex;
    const group = own.filter((p) => p.id !== page.id);
    if (editor.apply((p) => deletePage(p, page.id))) {
      editor.setPage((group[Math.min(i, group.length - 1)] ?? editor.project.pages[0]!).id);
    }
  }
  function move(by: number) {
    const to = ownIndex + by;
    if (to < 0 || to >= own.length) return;
    editor.apply((p) => movePage(p, editor.pageId, to));
  }
  function settings(page: Page) {
    editor.setPage(page.id);
    editor.selection = [];
    editor.sheetSettings = true;
  }
</script>

<div class="tree">
  <!-- New surface (v0.9 E1), on the page's body: inside the browser panel it opened half off the window's left edge. -->
  {#if newGa}<div use:portal><NewGaSheetDialog {editor} onclose={() => (newGa = false)} /></div>{/if}
  <div class="actions">
    <div class="addwrap" use:dismiss={{ isOpen: () => addMenu, close: () => (addMenu = false) }}>
      <button class="icon" title="Add a sheet after this one" onclick={() => add()}><Icon name="plus" size={15} /></button>
      <button class="icon drop" title="More kinds of sheet" onclick={() => (addMenu = !addMenu)}>▾</button>
      {#if addMenu}
        <div class="menu" role="menu">
          <button role="menuitem" onclick={() => add()}>Sheet</button>
          <button role="menuitem" onclick={() => add("spare")} title="For spacing and organisation: annotations only, no drafting">Spare sheet</button>
          <button role="menuitem" onclick={() => add("layout")} title="A sheet of the set holding views of the panel's surfaces, and details of them">Layout sheet</button>
          <button role="menuitem" onclick={() => ((addMenu = false), (newGa = true))} title="The backplate, a door or its inside, laid out at true size under Panel, apart from the sheets">Surface…</button>
        </div>
      {/if}
    </div>
    <button class="icon" title="Duplicate this sheet" disabled={!!editor.page.surface} onclick={duplicate}><Icon name="duplicate" size={15} /></button>
    <button class="icon" title="Move it up" disabled={ownIndex <= 0} onclick={() => move(-1)}><Icon name="up" size={15} /></button>
    <button class="icon" title="Move it down" disabled={ownIndex === own.length - 1} onclick={() => move(1)}
      ><Icon name="down" size={15} /></button
    >
    <button class="icon" title="Delete it" disabled={!editor.page.surface && sheetCount(editor.project) === 1} onclick={remove}><Icon name="trash" size={15} /></button>
    <input class="find" type="search" placeholder="Find…" bind:value={filter} title="Find sheets and what's on them" />
  </div>
  <div class="rows" bind:this={list}>
    {#each groups as g (g.key)}
    {#if g.name}
      <div class="group">
        <span>{g.name}</span>
        <button class="icon" title="Add a surface: the backplate, a door or its inside" onclick={() => (newGa = true)}><Icon name="plus" size={13} /></button>
      </div>
    {/if}
    {#each g.rows as s (s.page.id)}
      <div class="sheet" class:current={s.page.id === editor.pageId}>
        <button
          class="twisty"
          title={s.expanded ? "Fold away" : "Show what's on it"}
          onclick={() => (open[s.page.id] = !open[s.page.id])}>{s.expanded ? "▾" : "▸"}</button
        >
        <button class="name" onclick={() => editor.setPage(s.page.id)} ondblclick={() => settings(s.page)}>
          {#if !s.page.surface}<span class="num">{s.page.number}</span>{/if}
          <span class="t" class:spare={s.page.spare}>{s.title}</span>
          {#if s.page.spare}<span class="badge">spare</span>{:else if s.page.ga && !s.page.surface}<span class="badge">layout</span>{/if}
        </button>
        <button class="icon gear" title={s.page.surface ? "Its settings" : "Sheet settings"} onclick={() => settings(s.page)}><Icon name="gear" size={13} /></button>
      </div>
      {#if s.expanded}
        {#each s.rows as r (r.id)}
          <button class="item" class:sel={selected.has(r.id)} data-id={r.id} onclick={(e) => pick(e, s.page, r.id)} title={s.page.ga ? "" : `Column ${r.col}`}>
            <span class="tag">{r.tag || "–"}</span>
            <span class="txt">{r.text}</span>
          </button>
        {:else}
          <div class="empty">Nothing here{editor.mode === "annotate" ? " to annotate" : ""}</div>
        {/each}
      {/if}
    {:else}
      {#if g.name}<div class="empty">No surfaces yet: + adds the backplate, a door or its inside</div>{/if}
    {/each}
    {/each}
  </div>
</div>

<style>
  .group {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-top: 8px;
    padding: 4px 6px 2px;
    border-top: 1px solid var(--line);
    font-size: 11px;
    font-weight: 600;
    color: var(--text-3);
    text-transform: uppercase;
    letter-spacing: 0.04em;
  }
  .tree {
    flex: 1 1 auto;
    display: flex;
    flex-direction: column;
    min-height: 0;
  }
  .actions {
    display: flex;
    align-items: center;
    gap: 1px;
    padding: 2px 6px 4px;
  }
  .find {
    flex: 1;
    min-width: 0;
    margin-left: 4px;
    font-size: 12px;
    padding: 2px 6px;
  }
  button.icon {
    border: none;
    background: none;
    padding: 3px;
    color: var(--text-2);
    border-radius: 3px;
  }
  button.icon:hover:not(:disabled) {
    background: var(--hover);
  }
  button.icon:disabled {
    opacity: 0.35;
  }
  .addwrap {
    position: relative;
    display: flex;
  }
  .drop {
    font-size: 10px;
    padding: 3px 2px !important;
  }
  .menu {
    position: absolute;
    top: 100%;
    left: 0;
    z-index: 5;
    background: var(--panel);
    border: 1px solid var(--line);
    border-radius: 4px;
    box-shadow: 0 3px 10px var(--shadow);
    display: flex;
    flex-direction: column;
    min-width: 120px;
  }
  .menu button {
    border: none;
    background: none;
    text-align: left;
    padding: 5px 10px;
    font-size: 12px;
  }
  .menu button:hover {
    background: var(--picked);
  }
  .rows {
    overflow-y: auto;
    min-height: 0;
    padding: 0 4px 4px;
  }
  .sheet {
    display: flex;
    align-items: center;
    border: 1px solid transparent;
    border-radius: 3px;
  }
  .sheet.current {
    background: var(--picked);
    border-color: var(--accent);
  }
  .twisty {
    border: none;
    background: none;
    width: 16px;
    padding: 0;
    font-size: 10px;
    color: var(--text-3);
    flex: none;
  }
  .name {
    flex: 1;
    min-width: 0;
    display: flex;
    gap: 6px;
    align-items: center;
    border: none;
    background: none;
    padding: 3px 2px;
    text-align: left;
    font-size: 13px;
  }
  .num {
    min-width: 1.5em;
    color: var(--text-3);
    text-align: right;
  }
  .t {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .t.spare {
    color: var(--text-3);
    font-style: italic;
  }
  .badge {
    font-size: 10px;
    color: var(--text-3);
    border: 1px solid var(--line);
    border-radius: 3px;
    padding: 0 3px;
    flex: none;
  }
  .gear {
    opacity: 0;
  }
  .sheet:hover .gear,
  .sheet.current .gear {
    opacity: 1;
  }
  .item {
    width: 100%;
    display: grid;
    grid-template-columns: 5em 1fr;
    gap: 6px;
    text-align: left;
    border: 1px solid transparent;
    background: none;
    padding: 1px 4px 1px 24px;
    font-size: 12px;
    border-radius: 3px;
  }
  .item:hover {
    background: var(--hover);
  }
  .item.sel {
    background: var(--picked);
    border-color: var(--accent);
  }
  .tag {
    font-weight: 600;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .txt {
    color: var(--text-2);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .empty {
    font-size: 11px;
    color: var(--text-3);
    padding: 1px 0 3px 28px;
  }
</style>
