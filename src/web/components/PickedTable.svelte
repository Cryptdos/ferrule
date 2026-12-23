<script lang="ts" module>
  import type { Mark } from "../checkdots";
  /** A picked row: its key, its name for its box, and Check's mark. */
  export interface PickedRow {
    key: string;
    label: string;
    mark?: Mark;
  }
</script>

<script lang="ts">
  /**
   * *Picked* (v0.9 E364; one card for Equipment's and Parts' Picked pages since v0.9 E383): a row each, its tick box
   * (unticked, it comes off the page and out of the pick), its cells as the list it's from has them, Check's mark (a ✓
   * where there's nothing to say), and its buttons. A click on a row away from its fields opens that one's own page. A
   * row never selects its text on a click (F33); a field edited in place still does. A row's fold (v0.9 E385: a plant's
   * *Terminals*) opens under it, across the table, as the fold at a page's foot does (P8).
   */
  import type { Snippet } from "svelte";
  import type { IconName } from "../icons";
  import Icon from "./Icon.svelte";

  let {
    icon,
    hint,
    columns,
    rows,
    cells,
    acts,
    below,
    unfolded = [],
    onopen,
    onuntick,
  }: {
    icon: IconName;
    /** What its ? says. */
    hint?: string;
    /** Its columns' names between its box and *Check*. */
    columns: string[];
    rows: PickedRow[];
    /** A row's cells, one `<td>` a column. */
    cells: Snippet<[string]>;
    acts: Snippet<[string]>;
    /** What a row's fold opens under it, across the table. */
    below?: Snippet<[string]>;
    /** The rows whose fold is open. */
    unfolded?: string[];
    onopen: (key: string) => void;
    onuntick: (key: string) => void;
  } = $props();

  /** A click on a row away from its fields: that one's own page. */
  function rowClick(e: MouseEvent, key: string) {
    if ((e.target as HTMLElement).closest("input, select, button, label")) return;
    onopen(key);
  }
</script>

<div class="card">
  <div class="chead">
    <span class="tile sm"><Icon name={icon} size={14} /></span>
    <strong>Picked</strong><span class="count">{rows.length}</span>
    {#if hint}<span class="q" title={hint}>?</span>{/if}
  </div>
  <table class="picked">
    <thead>
      <tr><th></th>{#each columns as c, i (i)}<th>{c}</th>{/each}<th>Check</th><th></th></tr>
    </thead>
    <tbody>
      {#each rows as r (r.key)}
        <tr class="row" onclick={(e) => rowClick(e, r.key)}>
          <td><input type="checkbox" checked aria-label="Keep {r.label} picked" onchange={() => onuntick(r.key)} /></td>
          {@render cells(r.key)}
          <td class="mark">{#if r.mark}<span class="dot {r.mark.level}" title={r.mark.said}>{r.mark.text}</span>{:else}<span class="ok" title="Nothing left to set, and Check says nothing of it">✓</span>{/if}</td>
          <td class="acts">{@render acts(r.key)}</td>
        </tr>
        {#if below && unfolded.includes(r.key)}
          <tr class="under"><td colspan={columns.length + 3}>{@render below(r.key)}</td></tr>
        {/if}
      {/each}
    </tbody>
  </table>
</div>

<style>
  .card {
    flex-shrink: 0;
    border: 1px solid var(--line);
    border-radius: 6px;
    background: var(--panel);
    overflow: auto;
  }
  .chead {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 6px 10px;
    border-bottom: 1px solid var(--line);
  }
  .count {
    font-size: 11px;
    padding: 0 6px;
    border-radius: 8px;
    background: var(--raised);
    color: var(--text-2);
  }
  .q {
    font-size: 11px;
    color: var(--text-3);
    border: 1px solid var(--line);
    border-radius: 50%;
    width: 14px;
    height: 14px;
    display: inline-grid;
    place-items: center;
    cursor: help;
  }
  table.picked {
    width: 100%;
    border-collapse: collapse;
    font-size: 13px;
  }
  th {
    text-align: left;
    font-weight: 600;
    font-size: 12px;
    color: var(--text-2);
    padding: 4px 6px;
    border-bottom: 1px solid var(--line);
  }
  /* Every cell, the page's own and the list's (its cells are written where its list is): its own rows' only, so a
     table opened under a row (v0.9 E385) keeps its look. */
  table.picked > tbody > tr > :global(td) {
    padding: 3px 6px;
    border-bottom: 1px solid var(--line);
    white-space: nowrap;
  }
  table.picked tbody tr.row {
    user-select: none;
  }
  table.picked > tbody > tr.row:hover > :global(td) {
    background: var(--hover);
    cursor: pointer;
  }
  /* A row's fold (v0.9 E385): under it, across the table, its own text selectable. */
  table.picked > tbody > tr.under > td {
    padding: 6px 10px 10px 34px;
    white-space: normal;
    background: var(--raised);
  }
  .ok {
    color: var(--good);
  }
  .dot {
    display: inline-block;
    min-width: 16px;
    height: 16px;
    border-radius: 8px;
    padding: 0 4px;
    font-size: 10px;
    line-height: 16px;
    text-align: center;
    color: var(--on-accent);
  }
  .dot.error {
    background: var(--error);
  }
  .dot.warning {
    background: var(--warn);
  }
  .acts {
    text-align: right;
  }
  /* Its buttons, written where its list is, as icons (P7). */
  .acts :global(button.icon) {
    padding: 2px 4px;
  }
</style>
