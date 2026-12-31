<script lang="ts">
  /**
   * Several devices picked in the Devices window (v0.9 E514, ruled 26 Dec 2026, 21:25, on mock-ups 01 and 02: B with A's
   * *What uses each*): their shared page in place of one device's. Its head says how many are picked and of what kind,
   * each a chip with ✕ to leave it out; then their settings as one page, *(mixed)* where they differ and a
   * change set on them all (E493's rule, one undo); then what uses each, by name, every part a link to it on the drawing
   * (the window folding to its bar, E527). Each device's rows and what a row sets are its own page's: a headless
   * `DeviceProps` a device lends them, so nothing here knows a device's rules.
   */
  import type { Snippet } from "svelte";
  import { gridMerged, type GridRow } from "../../core/grid";
  import { SUITS } from "../../core/ga";
  import type { DeviceRow } from "../../core/devicerows";
  import type { Editor } from "../editor.svelte";
  import DeviceProps from "./DeviceProps.svelte";
  import PropGrid from "./PropGrid.svelte";

  let {
    editor,
    rows,
    picked,
    tab,
    actions,
    users,
    drop,
    goTo,
    targetOf,
  }: {
    editor: Editor;
    rows: DeviceRow[];
    /** The devices picked, in the grid's order: each its id and name, and its kind. */
    picked: { id: string; name: string; kind: string }[];
    tab: "project" | "library";
    actions?: Snippet;
    /** What uses one of them in this project (a library device's, its twin's). */
    users: (id: string) => DeviceRow[];
    /** One left out of what's picked. */
    drop: (id: string) => void;
    goTo: (id: string) => void;
    targetOf: (key: string) => string | undefined;
  } = $props();

  /** One headless page a device picked, lending its rows and what a row sets. */
  let pages: ({ rowsNow: () => GridRow[]; changeIt: (id: string, value: string, merge?: string) => void } | undefined)[] = $state([]);
  const kinds = $derived([...new Set(picked.map((t) => t.kind))]);
  const kindLabel = (k: string) => SUITS.find((x) => x.key === k)?.label ?? "Anything";
  /**
   * Their shared rows: what every one of them has, *(mixed)* where they differ (`gridMerged`, as several parts'
   * Properties). What it suits is read here, not changed (a kind changes a page's rows); what's one device's alone (its
   * pictures, its terminals, a held editor) isn't shared.
   */
  const shared = $derived.by((): GridRow[] => {
    const each = picked.map((_, i) => pages[i]?.rowsNow() ?? null);
    if (each.some((x) => !x)) return [];
    const readKind = (r: GridRow): GridRow => (r.id === "kind" ? { ...r, editor: { kind: "read" }, from: undefined } : r);
    return gridMerged(each.map((pg) => pg!.map(readKind)));
  });
  /** A change on the shared page, on each of them as its own page would make it: one undo. */
  function change(id: string, value: string) {
    const merge = `devices-many:${performance.now()}`;
    for (const p of pages) p?.changeIt(id, value, merge);
  }
</script>

{#each picked as t, i (t.id)}
  <DeviceProps headless bind:this={pages[i]} {editor} {rows} pick={tab === "project" ? { device: t.id } : { libDevice: t.id }} />
{/each}

<div class="dhead">
  <div class="dtitle">
    <div class="dkind">{picked.length} picked · {kinds.length === 1 ? kindLabel(kinds[0]!) : "of several kinds"}</div>
    <div class="dname">{picked.length} devices</div>
    <div class="quiet">A change here sets it on all {picked.length}; <em>(mixed)</em> where they differ. The buttons act on the {picked.length} named.</div>
    <div class="chips">
      {#each picked as t (t.id)}
        <span class="chip">{t.name}<button type="button" class="x" title="Leave {t.name} out" aria-label="Leave {t.name} out" onclick={() => drop(t.id)}>✕</button></span>
      {/each}
    </div>
  </div>
  {#if actions}<div class="acts">{@render actions()}</div>{/if}
</div>
<div class="devgrid">
  <PropGrid rows={shared} onchange={change} label="Devices picked" />
</div>
<!-- What uses each (A's part 4, ruled 21:25): each by name, with every part that uses it a link. -->
<div class="each">
  <div class="ehead">What uses each</div>
  {#each picked as t (t.id)}
    {@const list = users(t.id)}
    <div class="erow">
      <span class="ename" title={t.name}>{t.name}</span>
      <span class="eparts">
        {#each list as r (r.key)}
          {@const at = targetOf(r.key)}
          <button type="button" class="link" disabled={!at} onclick={() => at && goTo(at)} title={at ? `Go to ${r.tag || r.what} on the drawing` : "Not drawn yet"}>{r.tag || r.what}</button>
        {/each}
        {#if !list.length}<span class="hint">{tab === "project" ? "Nothing yet" : "Nothing in this project"}</span>{/if}
      </span>
    </div>
  {/each}
  {#if tab === "project" && picked.some((t) => users(t.id).length)}<p class="hint">Delete is refused while any of them is used; those nothing uses would go.</p>{/if}
</div>

<style>
  /* As one device's page (DeviceProps): a heading, the grid, then what uses each. */
  .dhead {
    display: flex;
    flex-wrap: wrap;
    gap: 8px 12px;
    align-items: flex-start;
    margin-bottom: 10px;
  }
  .dtitle {
    flex: 1 1 240px;
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 3px;
  }
  .dkind {
    font-size: 11px;
    font-weight: 600;
    letter-spacing: 0.06em;
    text-transform: uppercase;
    color: var(--accent);
  }
  .dname {
    font-size: 18px;
    font-weight: 600;
    color: var(--text);
  }
  .quiet {
    font-size: 12px;
    color: var(--text-3);
  }
  .acts {
    display: flex;
    gap: 6px;
    flex-wrap: wrap;
    justify-content: flex-end;
  }
  .chips {
    display: flex;
    flex-wrap: wrap;
    gap: 4px;
    margin-top: 3px;
  }
  .chip {
    display: inline-flex;
    align-items: center;
    gap: 2px;
    font-size: 11px;
    color: var(--text);
    border: 1px solid var(--line);
    border-radius: 10px;
    padding: 0 2px 0 7px;
    line-height: 18px;
    white-space: nowrap;
  }
  .chip .x {
    border: none;
    background: none;
    padding: 0 4px;
    font-size: 10px;
    line-height: 16px;
    color: var(--text-3);
  }
  .chip .x:hover {
    color: var(--text);
  }
  .devgrid {
    height: min(46vh, 520px);
    min-height: 260px;
    border: 1px solid var(--line);
    border-radius: 4px;
    overflow: hidden;
  }
  .each {
    margin-top: 10px;
    border: 1px solid var(--line);
    border-radius: 4px;
    padding: 6px 10px 8px;
  }
  .ehead {
    font-size: 12px;
    font-weight: 600;
    margin-bottom: 4px;
  }
  .erow {
    display: flex;
    gap: 12px;
    align-items: baseline;
    padding: 2px 0;
    font-size: 12px;
  }
  .ename {
    flex: 0 0 34%;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    color: var(--text);
  }
  .eparts {
    display: flex;
    flex-wrap: wrap;
    gap: 2px 10px;
  }
  .link {
    border: none;
    background: none;
    padding: 0;
    color: var(--accent);
    font-size: 12px;
  }
  .link:disabled {
    color: var(--text-3);
  }
  .hint {
    color: var(--text-3);
    font-size: 12px;
  }
</style>
