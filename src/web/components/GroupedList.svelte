<script lang="ts" module>
  /** A row of a grouped list (v0.8 E290, E315): its name in bold with a quiet line beside it, small chips under it, and what's said of it at the right. */
  export interface ListRow {
    id: string;
    title: string;
    /** Quiet beside the title: a maker and part, a part's label. */
    sub?: string;
    /** Small chips under it; with a label, *label* **text**; amber where unset. */
    chips: { key: string; label?: string; text: string; unset?: boolean }[];
    /** At the right: *3 used*, *placed ✓*, *picked up*. */
    side?: string;
    sideTitle?: string;
    /** A second word at the right, toned: *Same*, *Differs*. */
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
   * One list for the Devices window and *Place parts* (v0.8 E315): a folding group a kind with its count, its heading
   * held at the top while its rows are under it and pushed off whole by the next (E318), and a row of name, chips and
   * what's said at the right. With `ticks` bound, each row and each group has a tick.
   */
  let {
    groups,
    picked,
    onpick,
    ticks = $bindable(),
    opened = $bindable([]),
    noun = "rows",
  }: { groups: ListGroup[]; picked: string | null; onpick: (id: string) => void; ticks?: string[]; opened?: string[]; noun?: string } = $props();

  // Every group folded as it opens (v0.9 E469, P24): the groups opened are kept.
  const isFolded = (k: string) => !opened.includes(k);
  const fold = (k: string) => (opened = opened.includes(k) ? opened.filter((x) => x !== k) : [...opened, k]);
  const tick = (id: string, on: boolean) => (ticks = on ? [...new Set([...(ticks ?? []), id])] : (ticks ?? []).filter((t) => t !== id));
</script>

{#each groups as g (g.key)}
  {@const all = !!ticks && g.rows.every((r) => ticks!.includes(r.id))}
  {@const some = !!ticks && g.rows.some((r) => ticks!.includes(r.id))}
  <section class="grp">
    <div class="ghead">
      <button class="fold" onclick={() => fold(g.key)} title={isFolded(g.key) ? `Show its ${noun}` : "Fold it away"}>{isFolded(g.key) ? "▸" : "▾"}</button>
      {#if ticks}
        <input type="checkbox" checked={all} indeterminate={some && !all} onchange={(e) => (ticks = e.currentTarget.checked ? [...new Set([...ticks!, ...g.rows.map((r) => r.id)])] : ticks!.filter((t) => !g.rows.some((r) => r.id === t)))} title={`Tick every one in the group`} />
      {/if}
      <button class="gname" onclick={() => fold(g.key)}>{g.label} <span class="gn">{g.rows.length}</span></button>
    </div>
    {#if !isFolded(g.key)}
      {#each g.rows as r (r.id)}
        <div class="item" class:picked={picked === r.id} class:done={r.done} class:ticks={!!ticks} data-list-row={r.id} role="button" tabindex="-1" onclick={() => onpick(r.id)} onkeydown={() => {}}>
          {#if ticks}<input type="checkbox" checked={ticks.includes(r.id)} onclick={(e) => e.stopPropagation()} onchange={(e) => tick(r.id, e.currentTarget.checked)} />{/if}
          <div class="what">
            <div class="line1"><span class="name">{r.title}</span> {#if r.sub}<span class="m">{r.sub}</span>{/if}</div>
            {#if r.chips.length}<div class="chips">{#each r.chips as c (c.key)}<span class="chip" class:unset={c.unset}>{#if c.label}{c.label} <b>{c.text}</b>{:else}<b>{c.text}</b>{/if}</span>{/each}</div>{/if}
          </div>
          <div class="side">
            {#if r.side}<span class="num" title={r.sideTitle}>{r.side}</span>{/if}
            {#if r.status}<span class="st {r.status.tone}">{r.status.text}</span>{/if}
          </div>
        </div>
      {/each}
    {/if}
  </section>
{/each}

<style>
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
    display: grid;
    grid-template-columns: 1fr auto;
    gap: 6px;
    align-items: start;
    padding: 5px 4px 5px 22px;
    border-bottom: 1px solid var(--line);
    cursor: pointer;
  }
  .item.ticks {
    grid-template-columns: auto 1fr auto;
  }
  .item:hover {
    background: var(--hover);
  }
  .item.picked {
    background: var(--picked);
  }
  .item.done .name,
  .item.done .m {
    color: var(--text-3);
  }
  .what {
    min-width: 0;
  }
  .what .name {
    font-weight: 600;
  }
  .what .line1 {
    display: flex;
    gap: 8px;
    align-items: baseline;
    flex-wrap: wrap;
  }
  .what .m {
    font-size: 12px;
    color: var(--text-2);
  }
  /* What matters for its kind (v0.8 E290): small chips, amber where one isn't set. */
  .chips {
    display: flex;
    flex-wrap: wrap;
    gap: 4px;
    margin-top: 4px;
  }
  .chip {
    font-size: 11px;
    color: var(--text-3);
    border: 1px solid var(--line);
    border-radius: 10px;
    padding: 0 7px;
    line-height: 17px;
    white-space: nowrap;
  }
  .chip b {
    font-weight: 500;
    color: var(--text);
  }
  .chip.unset {
    border-color: var(--warn);
  }
  .chip.unset b {
    color: var(--warn);
  }
  .side {
    display: flex;
    flex-direction: column;
    align-items: flex-end;
    gap: 2px;
    font-size: 12px;
    white-space: nowrap;
  }
  .num {
    color: var(--text-3);
  }
  .st {
    font-size: 11px;
  }
  .st.same {
    color: var(--good);
  }
  .st.differs {
    color: var(--warn);
    font-weight: 600;
  }
  .st.next {
    color: var(--text-2);
  }
  .st.picked {
    color: var(--accent);
    font-weight: 600;
  }
</style>
