<script lang="ts">
  /** *Columns ▾* over a grid that's a page (E705's, shared since E792): which are shown, and how far across they're frozen. */
  import { dismiss } from "../dismiss";

  let {
    cols,
    hidden,
    always,
    shown,
    frozen,
    onhide,
    onfreeze,
  }: {
    cols: readonly { key: string; label: string }[];
    hidden: readonly string[];
    /** The one that's never taken out of sight. */
    always: string;
    /** Those shown, in the grid's order as it stands, and the last one frozen. */
    shown: string[];
    frozen: string;
    onhide: (key: string, on: boolean) => void;
    onfreeze: (key: string) => void;
  } = $props();
  let open = $state(false);
</script>

<span class="menu" use:dismiss={{ isOpen: () => open, close: () => (open = false) }}>
  <button onclick={() => (open = !open)} title="The columns shown">Columns ▾</button>
  {#if open}
    <span class="items">
      {#each cols as c (c.key)}
        <label><input type="checkbox" checked={!hidden.includes(c.key)} disabled={c.key === always} onchange={(e) => onhide(c.key, !e.currentTarget.checked)} /> {c.label}</label>
      {/each}
      <!-- Frozen, a column stays put as the rest scroll sideways, with those before it. -->
      <label class="freeze" title="These stay put as the rest scroll sideways. Also on a right-click of a column's head">Freeze up to
        <select value={frozen} onchange={(e) => onfreeze(e.currentTarget.value)}>
          <option value="">None</option>
          {#each shown as k (k)}<option value={k}>{cols.find((c) => c.key === k)?.label}</option>{/each}
        </select>
      </label>
    </span>
  {/if}
</span>

<style>
  .freeze {
    display: flex;
    align-items: center;
    gap: 6px;
    margin-top: 4px;
    padding-top: 6px;
    border-top: 1px solid var(--line);
    white-space: nowrap;
  }
</style>
