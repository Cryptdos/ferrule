<script lang="ts" module>
  /**
   * A row of *Place parts…*' list (v0.8 E315; in columns since v0.9 E458): its name in bold with its label beside it,
   * then a cell a column, and what's said of it at the end.
   */
  export interface ListRow {
    id: string;
    title: string;
    /** Quiet beside the title: a part's label. */
    sub?: string;
    /** A cell a column after the name (v0.9 E458, as the data grid's columns): amber where it isn't set. */
    cells: { key: string; text: string; unset?: boolean; title?: string }[];
    /** At the end: *placed ✓*. */
    side?: string;
    sideTitle?: string;
    /** A second word at the end, toned: *picked up*, *next with Alt*. */
    status?: { text: string; tone: string };
    /** Shown quieter: done already (placed). */
    done?: boolean;
  }
  export interface ListGroup {
    key: string;
    label: string;
    rows: ListRow[];
  }
</script>

<script lang="ts">
  /**
   * *Place parts…*' list (v0.8 E315, the Devices window's then; to N1's standard since v0.9 E458, ruled 25 Dec 2026,
   * 17:01, on mock-up 13): its columns named over its rows, kept while every kind is folded (as v0.9 E475 keeps a
   * list's); a folding heading a kind with its count, held at the top while its rows are under it and pushed off whole
   * by the next (E318); a part a line, its cells in its columns, lined up row to row.
   */
  let {
    groups,
    picked,
    onpick,
    columns,
    widths,
    opened = $bindable([]),
    noun = "rows",
  }: {
    groups: ListGroup[];
    picked: string | null;
    onpick: (id: string) => void;
    /** Its columns' names: the name's, then each cell's. */
    columns: string[];
    /** Its cells' columns' widths (CSS), after the name's, which takes what's left. */
    widths: string[];
    opened?: string[];
    noun?: string;
  } = $props();

  // Every group folded as it opens (v0.9 E469, P24): the groups opened are kept.
  const isFolded = (k: string) => !opened.includes(k);
  const fold = (k: string) => (opened = opened.includes(k) ? opened.filter((x) => x !== k) : [...opened, k]);
  /** One template for its head and its rows, so a cell is under its column's name. */
  const template = $derived(`minmax(0, 1fr) ${widths.join(" ")} auto`);
</script>

<div class="glist" style:--cols={template}>
  {#if groups.length}
    <!-- Its columns named (v0.9 E458), whether a kind is open or every one folded (as E475 keeps a list's). -->
    <div class="colhead" aria-hidden="true">
      {#each columns as c, i (i)}<span>{c}</span>{/each}
      <span></span>
    </div>
  {/if}
  {#each groups as g (g.key)}
    <section class="grp">
      <div class="ghead">
        <button class="fold" onclick={() => fold(g.key)} title={isFolded(g.key) ? `Show its ${noun}` : "Fold it away"}>{isFolded(g.key) ? "▸" : "▾"}</button>
        <button class="gname" onclick={() => fold(g.key)}>{g.label} <span class="gn">{g.rows.length}</span></button>
      </div>
      {#if !isFolded(g.key)}
        {#each g.rows as r (r.id)}
          <div class="item" class:picked={picked === r.id} class:done={r.done} data-list-row={r.id} role="button" tabindex="-1" onclick={() => onpick(r.id)} onkeydown={() => {}}>
            <span class="what"><span class="name">{r.title}</span>{#if r.sub}<span class="m">{r.sub}</span>{/if}</span>
            {#each r.cells as c (c.key)}<span class="cell" class:unset={c.unset} title={c.title ?? c.text}>{c.text}</span>{/each}
            <span class="side">
              {#if r.status}<span class="st {r.status.tone}">{r.status.text}</span>{:else if r.side}<span class="num" title={r.sideTitle}>{r.side}</span>{/if}
            </span>
          </div>
        {/each}
      {/if}
    </section>
  {/each}
</div>

<style>
  .colhead,
  .item {
    display: grid;
    grid-template-columns: var(--cols);
    gap: 8px;
    align-items: baseline;
  }
  .colhead {
    padding: 4px 4px 4px 22px;
    font-size: 11px;
    color: var(--text-3);
    border-bottom: 1px solid var(--line);
  }
  .ghead {
    display: flex;
    align-items: center;
    gap: 4px;
    padding: 6px 2px 3px;
    border-bottom: 1px solid var(--line);
    background: var(--raised);
    position: sticky;
    top: 0;
    z-index: 1;
  }
  .fold,
  .gname {
    border: none;
    background: none;
    padding: 0 2px;
    cursor: pointer;
    color: var(--text);
  }
  .gname {
    font-weight: 600;
  }
  .gn {
    font-weight: normal;
    color: var(--text-3);
  }
  .item {
    padding: 5px 4px 5px 22px;
    border-bottom: 1px solid var(--line);
    cursor: pointer;
    font-size: 12px;
  }
  .item:hover {
    background: var(--hover);
  }
  .item.picked {
    background: var(--picked);
  }
  .item.done .name,
  .item.done .m,
  .item.done .cell {
    color: var(--text-3);
  }
  .what {
    min-width: 0;
    display: flex;
    gap: 8px;
    align-items: baseline;
    overflow: hidden;
    white-space: nowrap;
  }
  .what .name {
    font-weight: 600;
    font-size: 13px;
  }
  .what .m {
    font-size: 11px;
    color: var(--text-2);
    text-transform: uppercase;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  /* A cell in its column (v0.9 E458): cut short where it's long, amber where it isn't set (a part with no device). */
  .cell {
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    color: var(--text-2);
  }
  .cell.unset {
    color: var(--warn);
  }
  .side {
    font-size: 11px;
    white-space: nowrap;
    text-align: right;
  }
  .num {
    color: var(--text-3);
  }
  .st.next {
    color: var(--text-2);
  }
  .st.picked {
    color: var(--accent);
    font-weight: 600;
  }
</style>
