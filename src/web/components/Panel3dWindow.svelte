<script lang="ts" module>
  /** The 3D view's controls (v0.9 E372), short, in the footer while the pointer's over it. */
  export const VIEW3D_KEYS = [
    { key: "Drag", does: "turn" },
    { key: "Right-drag or Shift-drag", does: "move" },
    { key: "Scroll", does: "zoom" },
  ] as const;
</script>

<script lang="ts">
  /**
   * The panel in 3D (v0.9 E18), to look at: each part a block of its size and depth on its surface (`panel3d`), the
   * walls see-through by a slider, the door shut or open; orbit, pan and zoom. Nothing's edited or worked here; while
   * Simulate runs its parts show what they're doing (v0.9 E154, `states3d`), the scene and its camera kept. It's a
   * window as the others are, floating or in a tile beside the panel (v0.9 E129), and follows the layout as it's
   * changed, looking from where it was (v0.9 E87). *Export picture…* saves what it shows, or a set view of it (v0.9 E155);
   * *Place on a sheet…* puts that on a Layout sheet (v0.9 E159), the window folded away while its box is drawn. While
   * Simulate runs, its *Room light* is dimmed so what's lit can be seen (v0.9 E275), and a picture's taken as it's shown.
   * Its scene is `scene3d.ts`, kept as it's shut for the next time (v0.9 E883); three.js is loaded only when this opens, or
   * as *3D…* is pointed at.
   */
  import { onMount } from "svelte";
  import { balloonOf, panel3d } from "../../core/panel3d";
  import { SET_VIEWS, SHOT_SIZES, type SetView, type Shot } from "../../core/shots";
  import type { Asset } from "../../core/model";
  import type { Editor } from "../editor.svelte";
  import { stateReader } from "../../core/states3d";
  import { PanelScene, sheetPicture } from "../scene3d";
  import type { Simulator } from "../sim.svelte";
  import Modal from "./Modal.svelte";
  import { railView } from "../../core/termtable";
  import { pieceAt, pieceBox3d, railFrame } from "../railframe";
  import { wallsKey } from "../view3d";

  let { editor, sim = null, onplace, onclose }: { editor: Editor; sim?: Simulator | null; onplace: (sheet: string, held: { asset: Asset; shot: Shot }) => void; onclose: () => void } = $props();

  const model = $derived(panel3d(editor.project));
  /** Its slider and its door are kept with the editor, so moved into a tile and out it's as it was. */
  const view = $derived(editor.view3d);
  /** The part under the pointer and where (v0.9 E372): named in a balloon beside it. */
  let hover = $state<{ id: string; at: { x: number; y: number } } | null>(null);
  const balloon = $derived(hover && model ? balloonOf(editor.project, model, hover.id) : null);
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
        if (!alive) return s.rest();
        s.onhover = (id, at) => (hover = id && at ? { id, at } : null);
        mine = s;
        scene = s;
      } catch (e) {
        failed = e instanceof Error ? e.message : String(e);
      }
    })();
    return () => {
      alive = false;
      // Kept for its next opening (v0.9 E883).
      mine?.rest();
      // Shut by a key with the pointer over it, it's never told the pointer left (v0.9 E838).
      editor.over3d = false;
    };
  });
  // Folded away and opened again, its body's made afresh (v0.9 E354): the picture goes into the new box.
  $effect(() => {
    if (host && scene) scene.moveTo(host);
  });
  /** Its walls go solid as Simulate starts and the room's light goes down, and are as they were as it stops (v0.9 E884). */
  const walls = $derived(wallsKey(!!sim));
  $effect(() => scene?.setWalls(view[walls]));
  $effect(() => scene?.swing(view.open));
  $effect(() => {
    if (model) scene?.set(model);
  });
  /**
   * Framed on a rail (v0.9 E403: the Terminals window's *3D…*): the rest of the panel faint, the field side's arrow at
   * the rail's start, and the piece picked there marked; a click on a strip's block picks it there too. *Reset view*
   * lets it go.
   */
  const focusOn = $derived.by(() => {
    const f = editor.view3dFocus;
    const pg = f ? editor.project.pages.find((p) => p.id === f.page) : undefined;
    const rail = pg && f ? (pg.gaItems ?? []).find((it) => it.id === f.rail && it.kind === "rail") : undefined;
    return pg && rail && f ? { f, view: railView(editor.project, pg, rail) } : null;
  });
  let framedOn = "";
  $effect(() => {
    const s = scene;
    if (!s || !model) return;
    const fo = focusOn;
    const fr = fo ? railFrame(model, fo.view, fo.f.strip) : null;
    if (!fo || !fr) {
      if (framedOn) s.focus(null), s.pointer(null), s.mark(null);
      framedOn = "";
      return;
    }
    if (framedOn !== fo.f.rail) {
      framedOn = fo.f.rail;
      s.focus(fr.box, fr.keep);
    }
    s.pointer(fr.arrow.at, fr.arrow.way, 30);
    const q = fo.view.strips.find((x) => x.rs.strip === fo.f.strip);
    s.mark(q && fo.f.piece ? pieceBox3d(model, q, fo.f.piece) : null);
  });
  $effect(() => {
    const s = scene;
    if (!s) return;
    s.onpick = (id, at) => {
      const fo = focusOn;
      const hit = fo && model ? pieceAt(model, fo.view.strips, id, at) : null;
      if (fo && hit) editor.view3dFocus = { ...fo.f, strip: hit.strip, piece: hit.key };
    };
  });
  /** What each part reads, worked out once a simulation; then its state, each time that changes. */
  const reader = $derived(sim && model ? stateReader(editor.project, sim.circuit, model.blocks) : null);
  $effect(() => scene?.show(reader && sim ? reader(sim.state) : null));
  /**
   * The room's light (v0.9 E275): dimmed when Simulate starts, so the panel's lights can be seen, and on again when it
   * stops, as nothing's lit then. Its button turns it back on, or down again. Not kept with the project.
   */
  let roomLit = $state(true);
  $effect(() => {
    roomLit = !sim;
  });
  $effect(() => scene?.room(roomLit));

  // Export picture… (v0.9 E155): a set view moves the camera here, and what's here is what's saved.
  let exporting = $state(false);
  let size = $state(0);
  let white = $state(true);
  const sheets = $derived(editor.project.pages.filter((p) => p.ga && !p.surface));
  let sheet = $state("");
  /** The sheet it goes on: the one picked; till then the Layout sheet that's open, or a new one. */
  const onto = $derived(sheets.some((p) => p.id === (sheet || editor.pageId)) ? sheet || editor.pageId : "new");
  function aim(v: SetView) {
    view.open = v === "open" && !!model?.door;
    scene?.swing(view.open);
    scene?.aim(v);
  }
  function save() {
    const at = SHOT_SIZES[size]!;
    scene?.shoot(scene.shot(), at.w, at.h, white)?.toBlob((b) => {
      if (!b) return editor.flash("The picture couldn't be made here");
      const a = document.createElement("a");
      a.href = URL.createObjectURL(b);
      a.download = `${editor.fileName || editor.project.id} panel in 3D.png`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 10_000);
      editor.flash(`Saved ${a.download}, ${at.w} × ${at.h}`);
    }, "image/png");
  }
  function place() {
    const shot = scene?.shot();
    const asset = scene && shot ? sheetPicture(scene, shot) : null;
    if (!asset || !shot) return editor.flash("The picture couldn't be made here");
    onplace(onto, { asset, shot });
  }
</script>

<Modal title="Panel in 3D" store="panel-3d" away={editor.tool === "shot"} {onclose} width={980}>
  <div class="three">
    {#if !model}<p class="hint">There's no panel to show.</p>{/if}
    <div class="bar">
      {#if model}<span class="dim">{model.w} × {model.h} × {model.d} mm{model.depthSet ? "" : " (no depth set: drawn 250 mm deep, dashed)"}</span>{/if}
      <span class="grow"></span>
      {#if sim && model}<button class:active={roomLit} onclick={() => (roomLit = !roomLit)} title={roomLit ? "The room's light is on: turn it down, so what's lit on the panel can be seen" : "The room's light is down, so what's lit on the panel can be seen: turn it back on"}>Room light</button>{/if}
      <button onclick={() => ((editor.view3dFocus = null), scene?.reset())} title="Look at the whole panel from where it opens">Reset view</button>
      {#if model?.door}
        <span class="seg">
          <button class:active={!view.open} onclick={() => (view.open = false)}>Door shut</button>
          <button class:active={view.open} onclick={() => (view.open = true)}>Door open</button>
        </span>
      {/if}
      <label class="walls" title="How much of the walls and the door is seen: at the right, solid">Walls <input type="range" min="0" max="1" step="0.05" bind:value={view[walls]} /></label>
      {#if model}<button class:active={exporting} onclick={() => (exporting = !exporting)} title="A picture of the panel as it's shown here, saved as a PNG or put on a Layout sheet">Export picture…</button>{/if}
    </div>
    {#if exporting && model}
      <div class="bar export">
        <span class="seg">
          {#each SET_VIEWS.filter((v) => v.view !== "open" || model?.door) as v (v.view)}<button onclick={() => aim(v.view)} title="{v.title}. Or turn it yourself: what's shown is what's taken">{v.name}</button>{/each}
        </span>
        <span class="grow"></span>
        <select bind:value={size} title="How large the PNG is, in pixels">{#each SHOT_SIZES as s, i (s.w)}<option value={i}>{s.w} × {s.h}</option>{/each}</select>
        <select bind:value={white} title="What's behind the panel in the PNG"><option value={true}>White behind</option><option value={false}>Nothing behind</option></select>
        <button class="primary" disabled={!scene} onclick={save}>Save PNG</button>
        <span class="rule"></span>
        <!-- The sheet's list and the button it's for wrap as one (v0.9 E197). -->
        <span class="onto">
        <select class="sheet" value={onto} onchange={(e) => (sheet = e.currentTarget.value)} title="The Layout sheet it goes on">
          {#each sheets as p (p.id)}<option value={p.id}>{p.number}. {p.title}</option>{/each}
          <option value="new">New Layout sheet</option>
        </select>
        <button disabled={!scene} onclick={place} title="Put this picture on that sheet, in a box you draw there. It's kept as it is: Retake in its Properties takes it again">Place on a sheet…</button>
        </span>
      </div>
    {/if}
    <!-- Its controls in the footer while the pointer's over it, and the part under it in a balloon (v0.9 E372); nothing under
         it that changes its height (v0.9 E356), so it never flickers as the pointer crosses parts. -->
    <div class="view" bind:this={host} role="img" aria-label="The panel in 3D" onpointerenter={() => (editor.over3d = true)} onpointerleave={() => ((editor.over3d = false), (hover = null))}>
      {#if balloon && hover}
        <div class="balloon" style:left="{hover.at.x + 14}px" style:top="{hover.at.y + 14}px">
          {#if balloon.tag}<strong>{balloon.tag}</strong>{" "}{/if}{balloon.name}{#if balloon.guessed}<span class="dim">no depth set: drawn at a stand-in</span>{/if}
        </div>
      {/if}
    </div>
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
    /* In a narrow tile its buttons go onto a second line, as any window's do (WN-10; v0.9 E202). */
    flex-wrap: wrap;
    gap: 6px 10px;
    margin-bottom: 8px;
  }
  .bar button {
    white-space: nowrap;
  }
  .grow {
    flex: 1;
  }
  .dim {
    color: var(--text-3);
    font-size: 12px;
  }
  .export {
    gap: 6px;
    flex-wrap: wrap;
    padding: 6px 8px;
    border: 1px solid var(--line);
    border-radius: 6px;
  }
  .rule {
    width: 1px;
    align-self: stretch;
    background: var(--line);
  }
  .onto {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    white-space: nowrap;
  }
  .sheet {
    max-width: 145px;
  }
  .bar > button.active {
    background: var(--picked);
    border-color: var(--accent);
    color: var(--on-picked);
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
    color: var(--on-picked);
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
    position: relative;
    height: 560px;
    flex: 1 1 auto;
    min-height: 200px;
    border: 1px solid var(--line);
    border-radius: 6px;
    background: var(--panel);
    overflow: hidden;
  }
  .balloon {
    position: absolute;
    z-index: 2;
    max-width: 260px;
    padding: 4px 8px;
    border: 1px solid var(--line-strong);
    border-radius: 5px;
    background: var(--panel);
    color: var(--text);
    font-size: 12px;
    pointer-events: none;
    box-shadow: 0 2px 6px var(--shadow);
  }
  .balloon .dim {
    display: block;
    color: var(--text-2);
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
