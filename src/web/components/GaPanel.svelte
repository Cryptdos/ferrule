<script lang="ts">
  import { allDetails, frameOf, gaCandidates, sheetTakes } from "../../core/ga";
  import { surfacesOf } from "../../core/panel";
  import { placeView } from "../../core/ops";
  import type { GaItem } from "../../core/model";
  import { displayTag } from "../../core/tags";
  import type { Editor } from "../editor.svelte";
  import Icon from "./Icon.svelte";
  import { GA_TOOLS, partKeys, pickItem } from "../partkeys";
  import { settings } from "../settings.svelte";
  import { hot, startDrag } from "../hotbar.svelte";

  /**
   * The browser's lower section in the Panel workbench (v0.9 E119; Layout before): the panel's tools (DIN rail,
   * trunking, dimension, label plate), the schematic's parts placed from *Place parts…*. In Annotate on a Layout sheet,
   * the panel's views and details, and a dimension in one.
   */
  let { editor, onplace }: { editor: Editor; onplace?: () => void } = $props();

  const page = $derived(editor.page);
  const left = $derived(gaCandidates(editor.project, (el) => displayTag(el, editor.project)).length);
  const unshown = $derived(allDetails(editor.project).filter((d) => !frameOf(editor.project, d.it.id)).length);

  const TOOLS = $derived(GA_TOOLS.filter((t) => page.surface || sheetTakes(editor.project, page, t.kind)));
  /** The number key that picks each tool (v0.6 E20), shown beside it. */
  const keys = $derived(partKeys("layout", settings.bar));
  const active = $derived(TOOLS.find((t) => t.tool === editor.tool));
  /** The panel's surfaces, each with the layout sheets its views are on (v0.9 E1). */
  const surfaces = $derived(
    surfacesOf(editor.project).map((s) => ({ s, on: editor.project.pages.filter((pg) => pg.gaItems?.some((it) => it.surface === s.id)).map((pg) => pg.number) })),
  );
  /** A view of a whole surface on this layout sheet (v0.9 E1): where an old layout sheet drew its layout, then picked. */
  function view(id: string) {
    let made = "";
    if (editor.apply((p) => (made = placeView(p, editor.pageId, id).id))) editor.selection = [made];
  }

</script>

<div class="ga-panel">
  {#if page.ga}
    {#each TOOLS as t (t.tool)}
      {@const ok = sheetTakes(editor.project, page, t.kind)}
      <button
        class="tool"
        class:active={editor.tool === t.tool}
        disabled={!ok}
        title={ok ? t.how : t.kind === "label" ? "Label plates go on a door front, inside a door or on a backplate" : t.kind === "earthbar" ? "An earth bar goes on the backplate" : t.kind === "assembly" ? "A pan assembly goes on the backplate" : t.kind === "shelf" ? "A shelf goes on the backplate" : t.kind === "dim" ? "" : "Rail and trunking go on the backplate or the door back"}
        draggable="true"
        ondragstart={(e) => startDrag(e, { bench: "layout", key: t.tool, from: "list" })}
        ondragend={() => (hot.drag = null)}
        onclick={() => pickItem(editor, "layout", t.tool, { toggle: true })}
      >
        <Icon name={t.icon} size={16} /> <span>{t.name}</span>
        {#if page.surface && keys.includes(t.tool)}<span class="key" title="Press {keys.indexOf(t.tool) + 1} to pick it">{keys.indexOf(t.tool) + 1}</span>{/if}
      </button>
      {#if t.tool === "ga-dim" && editor.tool === "ga-dim"}
        <div class="styles" role="group" aria-label="Dimension style">
          <button class:active={editor.gaDimStyle === "chain"} onclick={() => (editor.gaDimStyle = "chain")} title="The gaps along a run">Chain</button>
          <button class:active={editor.gaDimStyle === "baseline"} onclick={() => (editor.gaDimStyle = "baseline")} title="Each distance from the first point, stacked">Baseline</button>
        </div>
      {/if}
    {/each}
    {#if active}<p class="hint">{active.how} Esc stops.</p>{/if}
    {#if page.ga.view === "detail"}
      <div class="title">Views</div>
      {#each surfaces as v (v.s.id)}
        <p class="hint">
          {v.s.title}{#if v.on.length}&nbsp;· on sheet {v.on.join(", ")}{/if}
          <button class="link-btn" title="A view of the whole of it, at its own scale, on this sheet: drag it where it goes" onclick={() => view(v.s.id)}>Place view</button>
        </p>
      {/each}
      <div class="title">Details</div>
      <p class="hint">
        {#if unshown}{unshown} detail{unshown === 1 ? "" : "s"} not shown yet.{:else}Every detail is shown.{/if}
        <button class="link-btn" onclick={() => onplace?.()}>Place detail…</button>
      </p>
    {:else}
    <div class="title">From the schematic</div>
    <p class="hint">
      {#if left}{left} part{left === 1 ? "" : "s"} not on the panel yet.{:else}Everything from the schematic is on the panel.{/if}
      <button class="link-btn" onclick={() => onplace?.()}>Place parts…</button>
    </p>
    {/if}
  {/if}
</div>

<style>
  .ga-panel {
    padding: 6px 8px 12px;
    display: flex;
    flex-direction: column;
    gap: 3px;
  }
  .title {
    font-size: 10px;
    text-transform: uppercase;
    letter-spacing: 0.05em;
    color: var(--text-3);
    margin: 6px 0 2px;
  }
  .hint {
    font-size: 12px;
    color: var(--text-3);
    margin: 0 0 6px;
  }
  .tool {
    display: flex;
    align-items: center;
    gap: 6px;
    text-align: left;
    font-size: 12px;
    padding: 2px 6px;
    background: none;
    border: 1px solid transparent;
    border-radius: 3px;
  }
  .tool:hover:not(:disabled) {
    background: var(--panel);
    border-color: var(--line);
  }
  .tool.active {
    border-color: var(--accent);
    background: var(--picked);
  }
  .tool:disabled {
    opacity: 0.45;
  }
  .styles {
    display: flex;
    gap: 4px;
    margin: 0 0 2px 24px;
  }
  .styles button {
    font-size: 11px;
    padding: 1px 6px;
  }
  .styles button.active {
    border-color: var(--accent);
    background: var(--picked);
  }
  .link-btn {
    border: none;
    background: none;
    color: var(--accent);
    padding: 0;
    cursor: pointer;
    font-size: 12px;
  }
  .key {
    margin-left: auto;
    min-width: 14px;
    padding: 0 3px;
    border: 1px solid var(--line);
    border-radius: 3px;
    font-size: 10px;
    line-height: 14px;
    text-align: center;
    color: var(--text-3);
  }
</style>
