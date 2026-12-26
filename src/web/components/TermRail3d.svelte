<script lang="ts">
  /**
   * The rail in 3D, under the Terminals window's table (v0.9 E403, V10; 11:32: the editor stays 2D): the panel's 3D view
   * framed on the rail, the rest of the panel faint; a block picked in either is picked in both, and the field side's
   * arrow points the way it faces as mounted. Nothing's edited here. Its own scene, not the 3D window's: the view there
   * stays where it was.
   */
  import { onMount } from "svelte";
  import type { Project } from "../../core/model";
  import { panel3d } from "../../core/panel3d";
  import type { RailView } from "../../core/termtable";
  import { PanelScene } from "../scene3d";
  import { pieceAt, pieceBox3d, railFrame } from "../railframe";

  let { project, view, strip, picked, onpick }: { project: Project; view: RailView; strip: string; picked: string; onpick: (key: string, strip: string) => void } = $props();

  let host: HTMLDivElement | undefined = $state();
  let scene: PanelScene | null = $state.raw(null);
  let failed = $state("");
  const model = $derived(panel3d(project));

  onMount(() => {
    let alive = true;
    let mine: PanelScene | null = null;
    void (async () => {
      try {
        if (!host) return;
        const s = await PanelScene.load(host, true);
        if (!alive) return s.dispose();
        s.onpick = (id, at) => {
          const hit = model ? pieceAt(model, view.strips, id, at) : null;
          if (hit) onpick(hit.key, hit.strip);
        };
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

  // The panel as it is, framed once on a rail, then looked at from where it's turned to; kept faint as it was.
  let framed = "";
  $effect(() => {
    const s = scene;
    if (!s || !model) return;
    s.set(model);
    const f = railFrame(model, view, strip);
    if (!f) return;
    if (framed !== view.rail.id) {
      framed = view.rail.id;
      s.focus(f.box, f.keep);
    }
    s.pointer(f.arrow.at, f.arrow.way, 30);
  });
  $effect(() => {
    const s = scene;
    if (!s || !model) return;
    const q = view.strips.find((x) => x.rs.strip === strip);
    s.mark(q && picked ? pieceBox3d(model, q, picked) : null);
  });
</script>

<div class="v3" bind:this={host}>
  {#if failed}<p class="hint">The 3D view couldn't start here: {failed}</p>{/if}
</div>

<style>
  .v3 {
    position: relative;
    width: 100%;
    height: 100%;
    min-height: 150px;
    background: var(--panel);
    border-radius: 3px;
    overflow: hidden;
  }
  .hint {
    position: absolute;
    inset: 8px;
    color: var(--text-2);
  }
</style>
