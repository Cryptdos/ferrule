<script lang="ts">
  /**
   * The main area's tiles (design-v0.3 §7): a split is two tiles side by side
   * or one above the other with a divider to drag; a leaf is a sheet view
   * with a small bar (its name, split right, split down, close). Every sheet
   * tile is a full, live canvas; the active one (outlined) is the one the
   * browser, Properties and the tools work on.
   */
  import type { Snippet } from "svelte";
  import type { Editor } from "../editor.svelte";
  import type { Simulator } from "../sim.svelte";
  import { setRatio, type TileNode } from "../tiles";
  import { canvases } from "../canvases";
  import { resolveFields } from "../../core/fields";
  import { floatNextAt, handDrag } from "./Modal.svelte";
  import { isDockable, WINDOW_TITLES } from "../docking.svelte";
  import Canvas from "./Canvas.svelte";
  import Icon from "./Icon.svelte";
  import Tiles from "./Tiles.svelte";

  let {
    editor,
    node,
    sim = null,
    insetLeft = 0,
    window: windowBody,
  }: {
    editor: Editor;
    node: TileNode;
    sim?: Simulator | null;
    insetLeft?: number;
    /** What a window tile shows, by window name. */
    window?: Snippet<[string, string]>;
  } = $props();

  let box: HTMLDivElement | undefined = $state();
  let dragging = false;
  let tileEl: HTMLDivElement | undefined = $state();
  /** A window's tile being dragged out by its bar: where the pointer went down. */
  let pulling: { x: number; y: number } | null = $state(null);
  /** How far the bar has to be dragged before the window comes out (v0.6 E37). */
  const PULL = 5;

  let canvas: Canvas | undefined = $state();
  $effect(() => {
    if (node.kind !== "leaf" || !canvas) return;
    const id = node.id;
    canvases.set(id, canvas);
    return () => {
      if (canvases.get(id) === canvas) canvases.delete(id);
    };
  });

  /** Split this tile; it's narrower now, so its sheet is fitted to it again. */
  function split(dir: "row" | "col") {
    if (node.kind !== "leaf") return;
    const id = node.id;
    editor.splitTile(id, dir);
    setTimeout(() => canvases.get(id)?.fit(), 60);
  }

  const sheetCount = $derived(editor.tiles.kind === "leaf" ? 1 : countSheets(editor.tiles));
  function countSheets(n: TileNode): number {
    return n.kind === "leaf" ? (n.content.type === "sheet" ? 1 : 0) : countSheets(n.a) + countSheets(n.b);
  }

  const name = $derived.by(() => {
    if (node.kind !== "leaf") return "";
    if (node.content.type === "window") return isDockable(node.content.name) ? WINDOW_TITLES[node.content.name] : node.content.name;
    const id = editor.tilePage(node.id);
    const i = editor.project.pages.findIndex((p) => p.id === id);
    const pg = editor.project.pages[i];
    // A surface by its name alone (v0.9 E1): it has no number.
    return pg ? (pg.surface ? pg.title : `${i + 1}  ${resolveFields(pg.title, editor.project) || "Untitled sheet"}`) : "";
  });
</script>

{#if node.kind === "split"}
  <div class="split" class:col={node.dir === "col"} bind:this={box}>
    <div class="part" style:flex-basis="{node.ratio * 100}%">
      <Tiles {editor} node={node.a} {sim} {insetLeft} window={windowBody} />
    </div>
    <div
      class="divider"
      role="separator"
      aria-orientation={node.dir === "row" ? "vertical" : "horizontal"}
      aria-label="Drag to share the space between the tiles"
      onpointerdown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        dragging = true;
      }}
      onpointermove={(e) => {
        if (!dragging || !box || node.kind !== "split") return;
        const r = box.getBoundingClientRect();
        const f = node.dir === "row" ? (e.clientX - r.left) / r.width : (e.clientY - r.top) / r.height;
        editor.setTiles(setRatio(editor.tiles, node.id, f));
      }}
      onpointerup={() => (dragging = false)}
    ></div>
    <div class="part grow">
      <Tiles {editor} node={node.b} {sim} {insetLeft} window={windowBody} />
    </div>
  </div>
{:else}
  {@const active = node.content.type === "sheet" && editor.activeTile === node.id}
  {@const isWindow = node.content.type === "window"}
  <div class="tile" class:active class:outlined={active && sheetCount > 1} data-tile={node.id} bind:this={tileEl}>
    <div
      class="bar"
      class:grab={isWindow}
      class:pulling={!!pulling}
      role="toolbar"
      tabindex="-1"
      aria-label="Tile {name}"
      title={isWindow ? "Drag to take this window out of its tile" : undefined}
      onpointerdown={(e) => {
        if (node.kind !== "leaf") return;
        if (node.content.type === "sheet") editor.activateTile(node.id);
        else if (!(e.target as HTMLElement).closest("button")) {
          e.currentTarget.setPointerCapture(e.pointerId);
          pulling = { x: e.clientX, y: e.clientY };
        }
      }}
      onpointermove={(e) => {
        // A few pixels and the window comes out, its title bar under the pointer, and goes on
        // being dragged as a floating window: onto a dock guide, or anywhere to float (v0.6 E37).
        if (!pulling || node.kind !== "leaf" || node.content.type !== "window") return;
        if (Math.hypot(e.clientX - pulling.x, e.clientY - pulling.y) < PULL) return;
        pulling = null;
        const back = editor.syncedTiles();
        floatNextAt(Math.max(0, e.clientX - 120), Math.max(0, e.clientY - 14));
        handDrag({ name: node.content.name, cx: e.clientX, cy: e.clientY, cancel: () => editor.setTiles(back) });
        editor.undockWindow(node.id);
      }}
      onpointerup={() => (pulling = null)}
    >
      <span class="name" title={name}>{name}</span>
      <button class="icon" title="Split right: the new tile shows the same sheet" onclick={() => split("row")}><Icon name="splitRight" size={16} /></button>
      <button class="icon" title="Split down: the new tile shows the same sheet" onclick={() => split("col")}><Icon name="splitDown" size={16} /></button>
      <button
        class="icon"
        title={node.content.type === "sheet" && sheetCount <= 1 ? "The last sheet tile stays open" : "Close this tile"}
        disabled={node.content.type === "sheet" && sheetCount <= 1}
        onclick={() => editor.closeTile(node.id)}><Icon name="close" size={16} /></button
      >
    </div>
    <div class="body">
      {#if node.content.type === "sheet"}
        <Canvas bind:this={canvas} {editor} {sim} {insetLeft} atlas tile={node.id} />
      {:else if windowBody}
        {@render windowBody(node.content.name, node.id)}
      {/if}
    </div>
  </div>
{/if}

<style>
  .split {
    display: flex;
    flex-direction: row;
    width: 100%;
    height: 100%;
    min-width: 0;
    min-height: 0;
  }
  .split.col {
    flex-direction: column;
  }
  .part {
    flex: none;
    position: relative;
    min-width: 0;
    min-height: 0;
    overflow: hidden;
  }
  .part.grow {
    flex: 1;
  }
  .divider {
    flex: none;
    width: 6px;
    cursor: col-resize;
    background: var(--line);
    border-left: 1px solid var(--line-strong);
    border-right: 1px solid var(--line-strong);
    touch-action: none;
  }
  .split.col > .divider {
    width: auto;
    height: 6px;
    cursor: row-resize;
    border: none;
    border-top: 1px solid var(--line-strong);
    border-bottom: 1px solid var(--line-strong);
  }
  .divider:hover {
    background: var(--line);
  }
  .tile {
    display: grid;
    grid-template-rows: auto minmax(0, 1fr);
    width: 100%;
    height: 100%;
    min-width: 0;
    min-height: 0;
    position: relative;
  }
  .tile.outlined::after {
    content: "";
    position: absolute;
    inset: 0;
    border: 2px solid var(--accent);
    pointer-events: none;
    z-index: 5;
  }
  .bar {
    display: flex;
    align-items: center;
    gap: 2px;
    height: 24px;
    padding: 0 4px 0 8px;
    background: var(--raised);
    border-bottom: 1px solid var(--line);
    font-size: 12px;
    color: var(--text-2);
    user-select: none;
  }
  .bar.grab {
    cursor: grab;
  }
  .bar.pulling {
    cursor: grabbing;
  }
  .tile.active .bar {
    background: var(--picked);
    color: var(--accent);
  }
  .name {
    flex: 1;
    text-align: right;
    padding-right: 6px;
    overflow: hidden;
    white-space: nowrap;
    text-overflow: ellipsis;
  }
  .icon {
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 2px;
    border: none;
    background: none;
    border-radius: 3px;
    color: inherit;
  }
  .icon:hover:not(:disabled) {
    background: var(--hover);
  }
  .icon:disabled {
    opacity: 0.3;
  }
  .body {
    position: relative;
    min-width: 0;
    min-height: 0;
    overflow: hidden;
  }
</style>
