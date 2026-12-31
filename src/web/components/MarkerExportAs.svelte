<script lang="ts">
  /**
   * *Export as…* (v0.9 E412, V29, ruled 16:07 and 16:59): the markers set up each time and not saved: its columns picked
   * from what Ferrule knows and put in order, a header row or none, and comma, semicolon or tab. One file, downloaded;
   * *Export* beside it is Ferrule's own tables in one download. **Its schedule's own table only** (v0.9 E482, ruled
   * 19:54): *Wire markers*' or *Terminal markers*', each a schedule of its own; their counts come with *Export*.
   */
  import { TERMINAL_MARKER_COLS, TERMINAL_MARKER_KNOWN, terminalMarkerExport, toCsv, WIRE_MARKER_COLS, WIRE_MARKER_KNOWN, wireMarkerExport } from "../../core/schedules";
  import type { Project } from "../../core/model";
  import { untrack } from "svelte";

  let { project, table, base, ondownload, onclose }: { project: Project; table: "terminal" | "wire"; base: string; ondownload: (name: string, text: string) => void; onclose: () => void } = $props();

  /** Its columns: those *Export* gives, ticked and in its order, then what else Ferrule knows, unticked. */
  const startCols = (w: "terminal" | "wire") => {
    const known: [string, string][] = w === "terminal" ? TERMINAL_MARKER_KNOWN : WIRE_MARKER_KNOWN;
    const std = new Set((w === "terminal" ? TERMINAL_MARKER_COLS : WIRE_MARKER_COLS).map(([k]) => k as string));
    return known.map(([key, label]) => ({ key, label, on: std.has(key) }));
  };
  // Set up afresh each time it opens, for the schedule it opened on (the window shuts it on another).
  let cols = $state(untrack(() => startCols(table)));
  let header = $state(true);
  let sep = $state<"," | ";" | "\t">(",");
  const move = (i: number, d: -1 | 1) => {
    const j = i + d;
    if (j < 0 || j >= cols.length) return;
    const c = [...cols];
    [c[i], c[j]] = [c[j]!, c[i]!];
    cols = c;
  };
  const picked = $derived(cols.filter((c) => c.on));
  function download() {
    const heads = picked.map((c) => [c.key, c.label]) as [never, string][];
    const rows: object[] = table === "terminal" ? terminalMarkerExport(project) : wireMarkerExport(project);
    ondownload(`${base} ${table} markers.${sep === "\t" ? "txt" : "csv"}`, toCsv(rows as never[], heads, { header, sep }));
    onclose();
  }
</script>

<section class="exportas" aria-label="Export as">
  <div class="row">
    <strong>Export as…</strong>
    <span>the {table} markers</span>
    <span class="hint">set up each time, not saved</span>
  </div>
  <ol class="cols" aria-label="Its columns, in order">
    {#each cols as c, i (c.key)}
      <li>
        <label><input type="checkbox" bind:checked={c.on} /> {c.label}</label>
        <span class="grow"></span>
        <button type="button" class="icon" title="Earlier" aria-label="Move {c.label} earlier" disabled={i === 0} onclick={() => move(i, -1)}>↑</button>
        <button type="button" class="icon" title="Later" aria-label="Move {c.label} later" disabled={i === cols.length - 1} onclick={() => move(i, 1)}>↓</button>
      </li>
    {/each}
  </ol>
  <div class="row">
    <label><input type="checkbox" bind:checked={header} /> A header row</label>
    <span class="grow"></span>
    <span role="radiogroup" aria-label="Separator" class="row">
      {#each [[",", "Comma"], [";", "Semicolon"], ["\t", "Tab"]] as [v, label] (v)}
        <button type="button" role="radio" aria-checked={sep === v} class:on={sep === v} onclick={() => (sep = v as typeof sep)}>{label}</button>
      {/each}
    </span>
  </div>
  <div class="row foot">
    <span class="grow"></span>
    <button type="button" onclick={onclose}>Cancel</button>
    <button type="button" class="primary" disabled={!picked.length} onclick={download}>Download</button>
  </div>
</section>

<style>
  .exportas {
    display: flex;
    flex-direction: column;
    gap: 6px;
    margin: 6px 0 10px;
    padding: 8px 10px;
    border: 1px solid var(--line);
    border-radius: 4px;
    background: var(--raised);
    max-width: 520px;
  }
  .row {
    display: flex;
    align-items: center;
    gap: 6px;
  }
  .grow {
    flex: 1;
  }
  .hint {
    color: var(--text-3);
    font-size: 12px;
  }
  button.on {
    background: var(--picked);
    color: var(--on-picked);
    border-color: var(--accent);
  }
  .cols {
    margin: 0;
    padding: 0;
    list-style: none;
    display: flex;
    flex-direction: column;
    gap: 2px;
  }
  .cols li {
    display: flex;
    align-items: center;
    gap: 4px;
    padding: 1px 4px;
    border-bottom: 1px solid var(--line);
  }
  .icon {
    min-width: 22px;
    padding: 0 4px;
  }
  .foot {
    margin-top: 2px;
  }
</style>
