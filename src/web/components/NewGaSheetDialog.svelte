<script lang="ts">
  import { addGaPage } from "../../core/ops";
  import { fitScale, GA_SCALES, isSideView, sideSize } from "../../core/ga";
  import { SURFACE_TITLES } from "../../core/panel";
  import type { GaSettings, GaView } from "../../core/model";
  import type { Editor } from "../editor.svelte";
  import Modal from "./Modal.svelte";

  /**
   * A new surface of the panel (v0.9 E1; it was v0.5 A33's new GA sheet): a backplate, a door, or a door's inside,
   * laid out at true size apart from the sheets, under *Panel*. It asks what it is, its size and the scale its text
   * is drawn at. It's shown on a sheet only as a view placed on a layout sheet.
   */
  let { editor, onclose }: { editor: Editor; onclose: () => void } = $props();
  const doors = $derived(editor.project.pages.filter((p) => p.ga?.view === "door-front" && !p.ga.of));
  /** A side's enclosure (v0.9 E4): a backplate's, with its depth set. */
  const plates = $derived(editor.project.pages.filter((p) => p.ga?.view === "backplate"));
  /** A backplate's enclosure's depth (v0.9 E4), mm; empty for none. */
  let d: number | null = $state(null);
  let w = $state(600);
  let h = $state(800);
  let view: Exclude<GaView, "detail"> = $state("backplate");
  /** A door's inside: the door it's the inside of. */
  let of = $state("");
  let leaves = $state<1 | 2>(1);
  const side = $derived(isSideView(view));
  const sideOf = $derived(side ? plates.find((p) => p.id === of) : undefined);
  let scale: number | null = $state(null);
  const owner = $derived(of && !side ? doors.find((p) => p.id === of) : undefined);
  const size = $derived(owner ? owner.ga!.enclosure : sideOf ? sideSize(sideOf, sideOf) : { w, h });
  const autoScale = $derived(fitScale(size.w, size.h));
  $effect(() => {
    if (view === "door-back" && !doors.some((p) => p.id === of)) of = doors[0]?.id ?? "";
    if (side && !plates.some((p) => p.id === of)) of = plates[0]?.id ?? "";
    if (view !== "door-back" && !side) of = "";
  });

  function create(e: SubmitEvent) {
    e.preventDefault();
    let id = "";
    const settings: GaSettings = { scale: scale || autoScale, enclosure: { w: size.w, h: size.h, ...(view === "backplate" && d && d > 0 ? { d } : {}) }, view };
    if ((view === "door-back" || side) && of) settings.of = of;
    if (view === "door-front" && leaves === 2)
      settings.leaves = [
        { w: w / 2, hinge: "left" },
        { w: w / 2, hinge: "right" },
      ];
    if (editor.apply((p) => (id = addGaPage(p, "", settings).id))) {
      editor.setPage(id);
      editor.mode = "ga";
      onclose();
    }
  }
</script>

<Modal title="New surface" store="new-ga" width={360} {onclose}>
  <p class="hint">A surface of the panel, laid out at true size under <em>Panel</em>, apart from the sheets. Place a view of it on a layout sheet to put it in the drawing set.</p>
  <form onsubmit={create}>
    <label>
      Surface
      <select bind:value={view}>
        {#each Object.entries(SURFACE_TITLES) as [v, name] (v)}<option value={v}>{name}</option>{/each}
      </select>
    </label>
    {#if view === "door-back"}
      <label>
        Door
        <select bind:value={of}>
          {#each doors as d (d.id)}<option value={d.id}>{d.title || "Door"}</option>{/each}
        </select>
      </label>
      {#if !doors.length}<p class="hint warn">Add the door first: its inside is drawn from it.</p>{/if}
    {/if}
    {#if side}
      <label>
        Of the enclosure behind
        <select bind:value={of}>
          {#each plates as p (p.id)}<option value={p.id}>{p.title || "Backplate"}{p.ga!.enclosure.d ? `, ${p.ga!.enclosure.d} mm deep` : ", no depth set"}</option>{/each}
        </select>
      </label>
      {#if !plates.length}<p class="hint warn">Add the backplate first: a side is a side of its enclosure.</p>
      {:else if !sideOf?.ga?.enclosure.d}<p class="hint warn">Set the enclosure's <em>Depth</em> with its backplate first: a side is its depth by its height.</p>
      {:else}<p class="hint">{size.w} × {size.h} mm, its depth by its height, seen from outside: the front of the panel is at its {view === "side-right" ? "left" : "right"}.</p>{/if}
    {/if}
    {#if !owner && !side}
      <label>{view === "backplate" ? "Enclosure width (mm)" : "Width (mm)"} <input type="number" min="50" step="10" bind:value={w} /></label>
      <label>{view === "backplate" ? "Enclosure height (mm)" : "Height (mm)"} <input type="number" min="50" step="10" bind:value={h} /></label>
      {#if view === "backplate"}<label>Depth (mm) <input type="number" min="0" step="10" placeholder="none" bind:value={d} /></label>{/if}
      {#if view === "backplate"}<p class="hint">The backplate is drawn inside, 25 mm in from each edge ({Math.max(10, w - 50)} × {Math.max(10, h - 50)} mm), and positions are measured from its corner. Its size can be typed over in its settings.</p>{/if}
    {/if}
    {#if view === "door-front"}
      <label>
        Leaves
        <select bind:value={leaves}>
          <option value={1}>One door</option>
          <option value={2}>Two doors (split down the middle; set each in its settings)</option>
        </select>
      </label>
    {/if}
    <label>
      Text drawn at 1: (empty: the largest that fits a sheet, 1:{autoScale})
      <input type="number" min="0.5" step="0.5" list="ferrule-new-ga-scales" placeholder={String(autoScale)} bind:value={scale} />
      <datalist id="ferrule-new-ga-scales">{#each GA_SCALES as s (s)}<option value={s}></option>{/each}</datalist>
    </label>
    <div class="buttons">
      <button type="submit" class="primary" disabled={(view === "door-back" && !of) || (side && !sideOf?.ga?.enclosure.d)}>Add to the panel</button>
      <button type="button" onclick={onclose}>Cancel</button>
    </div>
  </form>
</Modal>

<style>
  .hint {
    font-size: 12px;
    color: var(--text-3);
    margin: 0 0 6px;
  }
  .warn {
    color: var(--warn);
  }
  form {
    display: flex;
    flex-direction: column;
    gap: 6px;
    font-size: 12px;
  }
  form label {
    display: flex;
    flex-direction: column;
    gap: 2px;
  }
  .buttons {
    display: flex;
    gap: 6px;
    margin-top: 4px;
  }
</style>
