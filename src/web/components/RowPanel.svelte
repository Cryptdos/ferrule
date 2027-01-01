<script lang="ts">
  /**
   * The picked row's panel (E705): what a cell can't hold. Its set-up as one list in
   * the grid's own order, and what its point does in Simulate; it follows the cell you're on, and the cell follows it. Several
   * plant picked: what they share. What a point's never to be on during is asked on its line in *Logic* (v0.9 E863).
   */
  import { dotsLeft, type Dots } from "../griddots";
  import { viewsOf } from "../../core/modules";
  import { plantById } from "../../core/elementindex";
  import { plantLabel } from "../../core/ops";
  import type { PCol, PRow } from "../../core/plantgrid";
  import type { Editor } from "../editor.svelte";
  import { isOutputForm } from "../../core/points";
  import Icon from "./Icon.svelte";
  import RowsProps from "./RowsProps.svelte";
  import PointTabs from "./PointTabs.svelte";
  import RowSetUp from "./RowSetUp.svelte";
  import PointSim from "./PointSim.svelte";

  let {
    editor,
    rows = [],
    col,
    moves = 0,
    ask = 0,
    order,
    dots,
    onclose,
    onrows,
    onat,
    onpattern,
    onsystems,
  }: {
    editor: Editor;
    rows?: PRow[];
    /** The cell picked in the grid, each time `moves` goes on; `ask`, a cell's own way in to its set-up. */
    col: PCol;
    moves?: number;
    ask?: number;
    /** The grid's columns, left to right. */
    order: PCol[];
    dots: Map<string, Dots>;
    onclose: () => void;
    onrows: (ids: string[]) => void;
    /** A row picked here: its cell, picked in the grid. */
    onat: (rowId: string, c: PCol) => void;
    onpattern: (plantId: string) => void;
    onsystems: (at: string) => void;
  } = $props();

  const pick = $derived(editor.designPick);
  const many = $derived(pick.plant.map((id) => plantById(editor.project, id)).filter((p): p is NonNullable<typeof p> => !!p && !p.module && !p.equipment));
  /** Several rows picked, of one plant or more: what they share, as properties. */
  const several = $derived.by(() => {
    const picked = new Set(pick.plant);
    return rows.length > 1 && rows.every((r) => picked.has(r.plant)) ? rows : [];
  });
  const plant = $derived(many.length === 1 && !several.length ? many[0] : undefined);
  const point = $derived(plant?.points?.find((q) => q.name === pick.point) ?? plant?.points?.[0]);
  const views = $derived(plant ? viewsOf(editor.project, plant.id) : []);

  type Tab = "setup" | "simulate";
  let tab = $state<Tab>("setup");
  /** The list's lines opened by their ▸: as they're left, from row to row. */
  let opened: Record<string, boolean> = $state({});
  // A cell's own way in opens its set-up; moving about the grid keeps the tab you're on.
  $effect(() => {
    if (ask) tab = "setup";
  });
  const now = $derived<Tab>(!point || !isOutputForm(point.form) ? "setup" : tab);
  const rowId = $derived(plant ? `${plant.id}:${point?.name ?? ""}` : "");
  const mine = $derived(dots.get(rowId) ?? {});
  const left = $derived(dotsLeft(mine));

  function draw() {
    if (views[0]) editor.goTo(views[0].el.id);
  }
</script>

<div class="panel">
  <div class="head">
    <div class="who">
      {#if plant}
        <strong>{plantLabel(plant)}</strong>
        <span class="sub">{plant.description || "no description yet"}</span>
      {:else if many.length}
        <strong>{several.length || many.length} rows picked{many.length > 1 ? `, ${many.length} plant` : ""}</strong>
        <span class="sub">{many.map(plantLabel).join(", ")}</span>
      {:else}
        <strong>Details</strong>
      {/if}
    </div>
    {#if plant}<button class="icon" disabled={!views.length} title={views.length ? `Go to it on sheet ${views[0]!.page.number}` : "Not drawn yet: Place, under Drawn, puts it on a sheet"} aria-label="Go to it on the drawing" onclick={draw}><Icon name="goTo" /></button>{/if}
    <button class="icon" title="Close it (F4 in the grid opens it again)" aria-label="Close" onclick={onclose}>✕</button>
  </div>
  {#if plant}
    <div class="tabs" role="tablist">
      <button role="tab" aria-selected={now === "setup"} class:on={now === "setup"} onclick={() => (tab = "setup")}>Set up{#if left}<span class="n warning" title="{left} still to set">{left}</span>{/if}</button>
      {#if point}
        {#if isOutputForm(point.form)}<button role="tab" aria-selected={now === "simulate"} class:on={now === "simulate"} onclick={() => (tab = "simulate")} title="What it does in Simulate: clicked, or follows something">Simulate{#if point.follows?.length}<span class="n count" title="It follows something">✓</span>{/if}</button>{/if}
      {/if}
    </div>
    {#if now === "setup"}
      <!-- The plant's own lines, then its points' tabs over the picked one's. -->
      <div class="list">{#key plant.id}<RowSetUp {editor} {plant} {point} {order} {col} {moves} dots={mine} bind:opened onat={(c) => onat(rowId, c)} onpattern={() => onpattern(plant.id)} {onsystems} ondelete={() => onrows([rowId])} />{/key}</div>
    {:else}
      <PointTabs {editor} {plant} {point} ondelete={() => onrows([rowId])} />
      {#if point}<div class="list">{#key rowId}<PointSim {editor} {plant} {point} />{/key}</div>{/if}
    {/if}
  {:else if several.length}
    <div class="list many"><RowsProps {editor} rows={several} {order} {col} {moves} {onsystems} /></div>
  {:else}
    <p class="hint">Pick a row to see what a cell can't hold: its terminals, and what it does in Simulate. Type a tag in the empty row to add plant.</p>
  {/if}
</div>

<style>
  .panel {
    display: flex;
    flex-direction: column;
    height: 100%;
    min-height: 0;
  }
  .head {
    display: flex;
    align-items: center;
    gap: 6px;
    padding: 8px 10px 4px;
  }
  .who {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
  }
  .sub {
    font-size: 12px;
    color: var(--text-2);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .tabs {
    display: flex;
    flex-wrap: wrap;
    padding: 0 6px;
    border-bottom: 1px solid var(--line);
  }
  .tabs button {
    border: none;
    border-bottom: 2px solid transparent;
    border-radius: 0;
    background: none;
    padding: 6px 8px;
    color: var(--text-2);
  }
  .tabs button.on {
    color: var(--accent);
    border-bottom-color: var(--accent);
  }
  .list {
    flex: 1;
    min-height: 0;
    border-top: 1px solid var(--line);
  }
  .n {
    display: inline-block;
    min-width: 15px;
    padding: 0 4px;
    border-radius: 8px;
    font-size: 10px;
    line-height: 15px;
    text-align: center;
    background: var(--accent);
    color: var(--on-accent);
  }
  .n.warning {
    background: var(--warn);
  }
  .hint {
    padding: 0 10px;
    font-size: 12px;
    color: var(--text-3);
  }
</style>
