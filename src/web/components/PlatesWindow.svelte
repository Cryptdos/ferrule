<script lang="ts">
  /**
   * *Label plate…* in Annotate (v0.9 E926, ruled 1 Jan 2027, 09:31): the panel's label plates, by tag and words. One pressed
   * is in hand, and goes on the sheet where it's clicked, drawn as its surface draws it: it's that plate, changed there and
   * counted there. Its words or its tag typed narrow the list, and Enter takes the first.
   */
  import { panelPlate, plateChoices, SHOWN_PLATE, shownStart } from "../../core/shownplate";
  import type { Editor } from "../editor.svelte";
  import type { GRow } from "../gridtypes";
  import Modal from "./Modal.svelte";
  import ShortGrid from "./ShortGrid.svelte";

  let { editor, onpanel, onclose }: { editor: Editor; /** To Panel, to make one. */ onpanel: () => void; onclose: () => void } = $props();

  let q = $state("");
  const all = $derived(plateChoices(editor.project));
  const shown = $derived(all.filter((p) => !q.trim() || `${p.tag} ${p.words}`.toLowerCase().includes(q.trim().toLowerCase())));
  const rows = $derived(
    shown.map(
      (p): GRow => ({
        id: p.id,
        cells: {
          plate: { text: p.tag, strong: true },
          words: p.words ? { text: p.words } : { text: "No words on it", faint: true },
          where: { text: p.where },
          size: { text: `${p.w} × ${p.h}` },
          on: p.on.length ? { text: `Sheet${p.on.length > 1 ? "s" : ""} ${p.on.join(", ")}` } : { text: "Not shown yet", faint: true },
        },
      }),
    ),
  );
  const COLS = [
    { key: "plate", label: "Plate", w: 60 },
    { key: "words", label: "Words", w: 300, gives: "words" as const, least: 160 },
    { key: "where", label: "Where", w: 130 },
    { key: "size", label: "Size, mm", w: 90 },
    { key: "on", label: "Shown on", w: 110 },
  ];
  /** In hand, as a part from the list is: a click on the sheet puts it there, Esc puts it down. */
  function take(id: string) {
    const p = all.find((x) => x.id === id);
    if (!p) return;
    editor.tool = "place";
    editor.placeSymbol = SHOWN_PLATE;
    editor.placeParams = { plate: id, w: shownStart(panelPlate(editor.project, id)!.it) };
    // Out of the way while it's put down; in a tile it stays.
    if (!editor.windowTile("plates")) onclose();
    editor.flash(`Click on the sheet to show ${p.tag} there`);
  }
</script>

<Modal title="Label plates" store="plates" width={720} {onclose}>
  <div class="pw">
    {#if all.length}
      <!-- svelte-ignore a11y_autofocus -->
      <input type="search" placeholder="Find a plate by its words or its tag…" aria-label="Find a plate" autofocus bind:value={q} onkeydown={(e) => e.key === "Enter" && shown[0] && take(shown[0].id)} />
      {#if rows.length}
        <ShortGrid readonly groups={[{ key: "plates", rows }]} cols={COLS} label="The panel's label plates" store="plates.list" most={4000} onopen={(r) => take(r.id)} flash={(m) => editor.flash(m)} />
      {:else}
        <p>No plate says “{q.trim()}”.</p>
      {/if}
    {:else}
      <p>No label plate on the panel yet: <em>Label plate</em> in <button class="link" onclick={() => (onclose(), onpanel())}>Panel</button> makes one, and it can be shown here.</p>
    {/if}
  </div>
</Modal>

<style>
  .pw {
    display: flex;
    flex-direction: column;
    gap: 8px;
    max-height: min(70vh, 640px);
    font-size: 12px;
  }
  /* As tall as its plates, and no taller than the window: it scrolls in itself. */
  .pw > :global(.embed) {
    flex-shrink: 1;
  }
  .pw p {
    margin: 0;
  }
  .link {
    padding: 0;
    border: 0;
    background: none;
    color: var(--accent);
    font: inherit;
  }
</style>
