<script lang="ts">
  /**
   * To draw (design-v0.4 §8): what Design has that isn't on a sheet yet,
   * field plant and modules. Pick a line and place it on the open sheet in
   * Draft: its tag, pins and channel labels come from the data. A point
   * with no pins gets them first, from a suggestion you edit.
   */
  import { channelText, needsPins, suggestPins, toDraw, type ToDraw } from "../../core/design";
  import { channelRuns, makerModel, moduleOnRail, moduleTypeName, undrawnChannels } from "../../core/modules";
  import { plantLabel, setQuickEntry } from "../../core/ops";
  import { startPlacing } from "../placing";
  import type { Editor } from "../editor.svelte";
  import type { PlantItem } from "../../core/model";

  let { editor }: { editor: Editor } = $props();

  const lists = $derived(toDraw(editor.project));
  const plantLeft = $derived(lists.plant.filter((x) => !x.sheets.length));
  const plantDone = $derived(lists.plant.filter((x) => x.sheets.length));
  /** A module reads as its title row does, its place on the rail first (v0.8 E62): `Module 3 · UIO-16`. */
  const moduleLine = (item: PlantItem) => [moduleOnRail(editor.project, item), moduleTypeName(item.module!)].filter(Boolean).join(" · ");
  const modsLeft = $derived(lists.modules.filter((x) => !x.sheets.length));
  const modsDone = $derived(lists.modules.filter((x) => x.sheets.length));
  const total = $derived(lists.plant.length + lists.panel.length + lists.modules.length);
  const panelLeft = $derived(lists.panel.filter((x) => !x.sheets.length));
  const left = $derived(plantLeft.length + panelLeft.length + modsLeft.length);

  /** The plant whose pins are being given, and the line being edited. */
  let pinning: { id: string; spec: string } | null = $state(null);

  const channels = (t: ToDraw) =>
    (t.item.points ?? [])
      .filter((p) => p.channel)
      .map((p) => channelText(editor.project, p.channel))
      .join(", ");
  const unallocated = (t: ToDraw) => (t.item.points ?? []).some((p) => !p.channel && p.goesTo !== "panel" && ["contact", "powered-out", "dry-in", "powered-in", "analogue-in", "analogue-out"].includes(p.form));
  const sheets = (n: number[]) => (n.length === 1 ? `sheet ${n[0]}` : `sheets ${n.join(", ")}`);

  function place(t: ToDraw) {
    if (needsPins(t.item)) {
      pinning = { id: t.item.id, spec: suggestPins(t.item) };
      return;
    }
    startPlacing(editor, t.item);
  }

  function pinAndPlace(e: SubmitEvent) {
    e.preventDefault();
    if (!pinning) return;
    const { id, spec } = pinning;
    if (!editor.apply((p) => setQuickEntry(p, id, spec))) return;
    pinning = null;
    const item = editor.project.plant.find((p) => p.id === id);
    if (!item) return;
    if (needsPins(item)) {
      editor.flash("Every point needs a terminal: give the ones left out their terminals");
      pinning = { id, spec: suggestPins(item) };
      return;
    }
    startPlacing(editor, item);
  }
</script>

<div class="todraw">
  <div class="head"><span class="title">To draw</span><span class="hint">{left} left of {total}</span></div>
  <div class="scroll">
    {#if lists.panel.length}
      <!-- Panel devices (v0.4.x T3), counted apart from field plant. -->
      <div class="group">Panel <span class="hint">{lists.panel.length - panelLeft.length} of {lists.panel.length} drawn · in the panel: place above the boundary</span></div>
      {#each lists.panel as t (t.item.id)}
        <div class="row">
          {#if t.sheets.length}<span class="tick">✓</span>{:else}<span class="dot" title="Not drawn yet">●</span>{/if}
          <strong>{plantLabel(t.item)}</strong>
          <span class="what">{t.item.description || "—"}{#if t.sheets.length}<span class="dim"> · {sheets(t.sheets)}</span>{/if}</span>
          <!-- Plant is drawn once (v0.8 E88): placed, it's done. -->
          {#if !t.sheets.length}<button onclick={() => place(t)} title="Place a view of it on the open sheet in Draft, above the boundary">Place on sheet</button>{/if}
        </div>
      {/each}
    {/if}
    <div class="group">Field plant <span class="hint">{plantLeft.length} of {lists.plant.length} left</span></div>
    {#each plantLeft as t (t.item.id)}
      <div class="row">
        <span class="dot" title="Not drawn yet">●</span>
        <strong>{plantLabel(t.item)}</strong>
        <span class="what">{t.item.description || "—"}{#if channels(t)}<span class="dim"> → {channels(t)}</span>{/if}{#if unallocated(t)}<span class="dim"> · not all allocated</span>{/if}</span>
        <button onclick={() => place(t)} title={needsPins(t.item) ? "Give it terminals, then place it on a sheet in Draft" : "Place it on the open sheet in Draft"}>Place on sheet</button>
      </div>
      {#if pinning?.id === t.item.id}
        <form class="pins" onsubmit={pinAndPlace}>
          <label>Terminals for {plantLabel(t.item)}, from its datasheet
            <!-- svelte-ignore a11y_autofocus -->
            <input bind:value={pinning.spec} autofocus />
          </label>
          <p class="hint">Each point and its terminal numbers, <code>|</code> between: <code>enable: 1 2 | fault: 11 14</code>. These are numbered for you only as a start; the same number can be in two points (a shared common).</p>
          <div class="buttons"><button type="submit" class="primary">Give terminals, then place</button><button type="button" onclick={() => (pinning = null)}>Cancel</button></div>
        </form>
      {/if}
    {/each}
    {#if plantDone.length}
      <div class="row done">
        <span class="tick">✓</span>
        <span class="tags">{plantDone.map((t) => plantLabel(t.item)).join(", ")}</span>
        <span class="dim">drawn</span>
      </div>
      <details>
        <summary class="hint">Drawn plant, with where</summary>
        {#each plantDone as t (t.item.id)}
          <div class="row sub">
            <span></span><strong>{plantLabel(t.item)}</strong><span class="dim">{sheets(t.sheets)}</span>
          </div>
        {/each}
      </details>
    {/if}
    {#if !lists.plant.length && !lists.network.length}<p class="hint pad">No field plant in Design yet.</p>{/if}

    {#if lists.network.length}
      <div class="group">On the network <span class="hint">comms only: drawn on the network sheet, not a schematic</span></div>
      {#each lists.network as t (t.item.id)}
        <div class="row">
          {#if t.net}<span class="tick">✓</span>{:else}<span class="amber" title="Not on a network">●</span>{/if}
          <strong>{plantLabel(t.item)}</strong>
          <span class="what">{t.item.description || "—"}<span class={t.net ? "dim" : "amber"}>{` · ${t.net ?? "not on a network"}`}</span></span>
          <button onclick={() => ((editor.designView = "network"), (editor.designPick = { plant: [t.item.id] }))} title="Design's Network view">Show</button>
        </div>
      {/each}
    {/if}

    <div class="group">Modules <span class="hint">{modsLeft.length} of {lists.modules.length} left</span></div>
    {#each modsLeft as t (t.item.id)}
      <div class="row">
        <span class="dot" title="Not drawn yet">●</span>
        <strong>{plantLabel(t.item)}</strong>
        <span class="what">{moduleLine(t.item)}{makerModel(editor.project, t.item) ? ` · ${makerModel(editor.project, t.item)}` : ""}{!t.item.terminals.length ? " · no terminals yet: Terminals… in its Properties" : ""}</span>
        <button disabled={!t.item.terminals.length} onclick={() => startPlacing(editor, t.item)} title="Place it at the top of a sheet in Draft, terminals underneath">Place on sheet</button>
      </div>
    {/each}
    {#each modsDone as t (t.item.id)}
      <!-- What's not drawn yet, as runs of channels (v0.8 E94): Place another view draws it. -->
      {@const undrawn = undrawnChannels(editor.project, t.item)}
      <div class="row">
        {#if undrawn.length}<span class="dot" title="Not all drawn yet">●</span>{:else}<span class="tick">✓</span>{/if}
        <strong>{plantLabel(t.item)}</strong>
        <span class="what dim">{moduleLine(t.item)} · {sheets(t.sheets)}{#if undrawn.length}<span class="amber"> · {channelRuns(t.item, undrawn)} not drawn</span>{/if}</span>
        {#if undrawn.length}<button onclick={() => startPlacing(editor, t.item)} title="Another view of it, for the channels not drawn yet: set its Channels once placed">Place another view</button>{/if}
      </div>
    {/each}
    {#if !lists.modules.length}<p class="hint pad">No controller modules yet.</p>{/if}

  </div>
</div>

<style>
  .todraw {
    display: flex;
    flex-direction: column;
    height: 100%;
    min-height: 0;
    background: #fff;
    border: 1px solid #dde1e5;
    border-radius: 6px;
  }
  .head {
    display: flex;
    justify-content: space-between;
    padding: 8px 12px;
    border-bottom: 1px solid #e3e6e9;
  }
  .title {
    font-size: 12px;
    font-weight: 600;
    letter-spacing: 0.06em;
    text-transform: uppercase;
    color: #334;
  }
  .scroll {
    overflow: auto;
    flex: 1;
  }
  .group {
    padding: 6px 12px;
    background: #f1f3f6;
    font-weight: 600;
    font-size: 13px;
    border-bottom: 1px solid #e3e6e9;
  }
  .row {
    display: grid;
    grid-template-columns: 1.5em 9em 1fr auto;
    align-items: center;
    gap: 8px;
    padding: 4px 12px;
    border-bottom: 1px solid #f0f1f3;
    font-size: 13px;
    min-height: 34px;
  }
  .row.done {
    grid-template-columns: 1.5em 1fr auto;
  }
  .row.sub {
    background: #fafbfc;
  }
  .dot {
    color: #b00;
    font-size: 11px;
  }
  .tick {
    color: #1d6b2c;
  }
  .amber {
    color: #b36b00;
  }
  .tags {
    font-weight: 600;
  }
  .what {
    color: #556;
  }
  .dim {
    color: #889;
  }
  details summary {
    padding: 4px 12px;
    cursor: pointer;
  }
  .pins {
    padding: 8px 12px 10px 3em;
    background: #f7f9fc;
    border-bottom: 1px solid #e3e6e9;
    display: flex;
    flex-direction: column;
    gap: 6px;
  }
  .pins label {
    display: flex;
    flex-direction: column;
    gap: 3px;
    font-size: 12px;
    color: #445;
  }
  .pins input {
    font-family: ui-monospace, Consolas, monospace;
  }
  .buttons {
    display: flex;
    gap: 6px;
  }
  .primary {
    background: #1e6ee6;
    border-color: #1e6ee6;
    color: #fff;
  }
  .hint {
    font-size: 12px;
    color: #778;
    font-weight: normal;
    margin: 0;
  }
  .hint.pad {
    padding: 10px 12px;
  }
</style>
