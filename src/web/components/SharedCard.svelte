<script lang="ts" module>
  /**
   * A setting several picked share (v0.9 E311, E316): a list or chips, *(mixed)* where theirs differ and nothing lit;
   * a word beside it where there's nothing to offer.
   */
  export interface SharedField {
    key: string;
    label: string;
    kind: "select" | "chips";
    value: string;
    mixed: boolean;
    options: { value: string; label: string; title?: string }[];
    onpick: (value: string) => void;
    title?: string;
    note?: string;
  }
</script>

<script lang="ts">
  /**
   * *What they share* (v0.9 E316; one card for Equipment's and Parts' Picked pages since v0.9 E383): every setting the
   * picked have, edited together, one change setting them all as one undo. Each row a box, its label only its word
   * (v0.9 E388): a label round the row sent a click beside its list, off it, to the list, opening it again.
   */
  let { count, fields }: { count: number; fields: SharedField[] } = $props();
  const uid = $props.id();
  const MIXED = "\u0000mixed";
</script>

<div class="card">
  <div class="chead"><strong>What they share</strong><span class="dim">{count} picked · one change sets them all</span></div>
  <div class="cbody">
    {#each fields as f (f.key)}
      {#if f.kind === "select"}
        <div class="row">
          <label class="k" for="{uid}-{f.key}">{f.label}</label>
          <select id="{uid}-{f.key}" value={f.mixed ? MIXED : f.value} onchange={(e) => e.currentTarget.value !== MIXED && f.onpick(e.currentTarget.value)} title={f.title}>
            {#if f.mixed}<option value={MIXED} disabled>(mixed)</option>{/if}
            {#each f.options as o (o.value)}<option value={o.value}>{o.label}</option>{/each}
          </select>
          {#if f.note}<span class="dim">{f.note}</span>{/if}
        </div>
      {:else}
        <div class="row">
          <span class="k">{f.label}</span>
          <span class="chips">
            {#each f.options as o (o.value)}<button class="chip" class:on={!f.mixed && f.value === o.value} title={o.title} onclick={() => f.onpick(o.value)}>{o.label}</button>{/each}
            {#if f.mixed}<span class="dim">(mixed)</span>{/if}
          </span>
        </div>
      {/if}
    {/each}
  </div>
</div>

<style>
  .card {
    border: 1px solid var(--line);
    border-radius: 6px;
    background: var(--panel);
  }
  .chead {
    display: flex;
    align-items: baseline;
    gap: 8px;
    padding: 8px 12px;
    border-bottom: 1px solid var(--line);
    font-size: 13px;
  }
  .cbody {
    display: flex;
    flex-direction: column;
    gap: 8px;
    padding: 10px 12px;
  }
  .row {
    display: flex;
    align-items: center;
    gap: 10px;
    flex-wrap: wrap;
  }
  .k {
    width: 8.5em;
    font-size: 12px;
    color: var(--text-2);
  }
  .dim {
    font-size: 12px;
    color: var(--text-3);
  }
  .chips {
    display: inline-flex;
    flex-wrap: wrap;
    gap: 6px;
    align-items: center;
  }
  .chip {
    border: 1px solid var(--line-strong);
    border-radius: 14px;
    padding: 2px 10px;
    font-size: 12px;
    background: var(--panel);
  }
  .chip.on {
    border-color: var(--accent);
    background: var(--picked);
    color: var(--accent);
  }
</style>
