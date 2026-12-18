<script lang="ts">
  /**
   * The panel in 3D (v0.9 E18), to look at: each part a block of its size and depth on its surface (`panel3d`), the
   * walls see-through by a slider, the door shut or open; orbit, pan and zoom. Nothing's edited or worked here; while
   * Simulate runs its parts show what they're doing (v0.9 E154, `states3d`), the scene and its camera kept. It's a
   * window as the others are, floating or in a tile beside the panel (v0.9 E129), and follows the layout as it's
   * changed, looking from where it was (v0.9 E87). Its scene is `scene3d.ts`; three.js is loaded only when this opens.
   */
  import { onMount } from "svelte";
  import { panel3d } from "../../core/panel3d";
  import type { Editor } from "../editor.svelte";
  import { stateReader } from "../../core/states3d";
  import { PanelScene } from "../scene3d";
  import type { Simulator } from "../sim.svelte";
  import Modal from "./Modal.svelte";

  let { editor, sim = null, onclose }: { editor: Editor; sim?: Simulator | null; onclose: () => void } = $props();

  const model = $derived(panel3d(editor.project));
  /** Its slider and its door are kept with the editor, so moved into a tile and out it's as it was. */
  const view = $derived(editor.view3d);
  let hover = $state("");
  let host: HTMLDivElement | undefined = $state();
  let failed = $state("");
  let scene: PanelScene | null = $state.raw(null);

  onMount(() => {
    let alive = true;
    let mine: PanelScene | null = null;
    void (async () => {
      try {
        if (!host) return;
        const s = await PanelScene.load(host);
        if (!alive) return s.dispose();
        s.onhover = (n) => (hover = n);
        mine = s;
        scene = s;
      } catch (e) {
        failed = e instanceof Error ? e.message : String(e);
      }
    })();
    return () => {
      alive = false;
      mine?.dispose();
    };
  });
  $effect(() => scene?.setWalls(view.walls));
  $effect(() => scene?.swing(view.open));
  $effect(() => {
    if (model) scene?.set(model);
  });
  /** What each part reads, worked out once a simulation; then its state, each time that changes. */
  const reader = $derived(sim && model ? stateReader(editor.project, sim.circuit, model.blocks) : null);
  $effect(() => scene?.show(reader && sim ? reader(sim.state) : null));
</script>

<Modal title="Panel in 3D" store="panel-3d" {onclose} width={980}>
  <div class="three">
    {#if !model}<p class="hint">There's no panel to show.</p>{/if}
    <div class="bar">
      {#if model}<span class="dim">{model.w} × {model.h} × {model.d} mm{model.depthSet ? "" : " (no depth set: drawn 250 mm deep, dashed)"}</span>{/if}
      <span class="grow"></span>
      <button onclick={() => scene?.reset()} title="Look at the whole panel from where it opens">Reset view</button>
      {#if model?.door}
        <span class="seg">
          <button class:active={!view.open} onclick={() => (view.open = false)}>Door shut</button>
          <button class:active={view.open} onclick={() => (view.open = true)}>Door open</button>
        </span>
      {/if}
      <label class="walls" title="How much of the walls and the door is seen: at the right, solid">Walls <input type="range" min="0" max="1" step="0.05" bind:value={view.walls} /></label>
    </div>
    <div class="view" bind:this={host}></div>
    <p class="hint">{hover || "Drag to turn it, right-drag or Shift-drag to move it, scroll to zoom. A part with no depth set is drawn dashed at a stand-in depth. Nothing is edited here."}</p>
    {#if failed}<p class="hint warn">The 3D view couldn't start here: {failed}</p>{/if}
  </div>
</Modal>

<style>
  /* Its rows one under another, the picture taking what's left: of its window sized by its edges, or of its tile (v0.9 E129). */
  .three {
    display: flex;
    flex-direction: column;
    flex: 1 1 auto;
    min-height: 0;
  }
  :global(.docked) > .three {
    height: 100%;
  }
  .bar {
    display: flex;
    align-items: center;
    gap: 10px;
    margin-bottom: 8px;
  }
  .grow {
    flex: 1;
  }
  .dim {
    color: var(--text-3);
    font-size: 12px;
  }
  .seg {
    display: inline-flex;
  }
  .seg button {
    border-radius: 0;
  }
  .seg button:first-child {
    border-radius: 4px 0 0 4px;
  }
  .seg button:last-child {
    border-radius: 0 4px 4px 0;
  }
  .seg button.active {
    background: var(--picked);
    border-color: var(--accent);
    color: var(--accent);
  }
  .walls {
    display: flex;
    align-items: center;
    gap: 6px;
    font-size: 12px;
    color: var(--text-2);
  }
  /* 560 px tall; in a window sized by its edges (v0.9 E71), as tall as the window lets it be. */
  .view {
    height: 560px;
    flex: 1 1 auto;
    min-height: 200px;
    border: 1px solid var(--line);
    border-radius: 6px;
    background: var(--panel);
    overflow: hidden;
  }
  .hint {
    margin: 8px 0 0;
    font-size: 12px;
    color: var(--text-2);
  }
  .warn {
    color: var(--warn);
  }
</style>
