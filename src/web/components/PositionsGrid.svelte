<script lang="ts">
  /**
   * A selector's positions table to set (v0.8 E363): a column a position, headed by its code (and its name), a row a
   * pole; a click on a cell makes or breaks that pole there. A row drawn apart says where, and a click on that goes to it.
   */
  export interface GridRow {
    label: string;
    made: number[];
    toggle?: (pos: number) => void;
    where?: string;
    go?: () => void;
  }
  let { heads, rows }: { heads: { pos: number; code: string; name: string }[]; rows: GridRow[] } = $props();
</script>

<table class="grid">
  <thead>
    <tr>
      <th></th>
      {#each heads as h (h.pos)}<th title={h.name && h.name !== h.code ? `${h.code}: ${h.name}` : h.code}>{h.code}</th>{/each}
      <th></th>
    </tr>
  </thead>
  <tbody>
    {#each rows as r, i (i)}
      <tr>
        <td class="pole">{r.label}</td>
        {#each heads as h (h.pos)}
          <td>
            <button
              class="cell"
              class:on={r.made.includes(h.pos)}
              disabled={!r.toggle}
              title={`${r.label}: ${r.made.includes(h.pos) ? "made" : "open"} in ${h.code}${r.toggle ? " (click to change)" : ""}`}
              aria-pressed={r.made.includes(h.pos)}
              onclick={() => r.toggle?.(h.pos)}
            >{r.made.includes(h.pos) ? "●" : ""}</button>
          </td>
        {/each}
        <td class="where">{#if r.go}<button class="link" onclick={r.go}>{r.where} →</button>{:else}{r.where ?? ""}{/if}</td>
      </tr>
    {/each}
  </tbody>
</table>

<style>
  .grid {
    border-collapse: collapse;
    margin: 4px 0 8px;
  }
  th {
    font-weight: 600;
    padding: 2px 6px;
    color: var(--text-2);
  }
  td {
    padding: 1px 2px;
    text-align: center;
  }
  .pole {
    text-align: left;
    padding-right: 6px;
    color: var(--text-2);
  }
  .where {
    text-align: left;
    padding-left: 6px;
  }
  .cell {
    width: 26px;
    height: 22px;
    padding: 0;
    border: 1px solid var(--line);
    background: var(--field);
    color: var(--text);
    border-radius: 3px;
    cursor: pointer;
  }
  .cell:disabled {
    cursor: default;
    opacity: 0.7;
  }
  .cell.on {
    color: var(--accent);
  }
  .link {
    background: none;
    border: none;
    padding: 0;
    color: var(--accent);
    cursor: pointer;
  }
</style>
