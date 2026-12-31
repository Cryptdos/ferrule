<script lang="ts">
  /**
   * What uses a device, each a link (v0.8 E266): plant to its row in Design, where it's set up, with where it's drawn a link
   * of its own beside it (v0.9 E873, 31 Dec 2026, 18:33: "I wanted to view the plant data"); any other part to where it's
   * drawn. Either way the Devices window folds to its bar (v0.9 E527).
   */
  import { viewsOf } from "../../core/modules";
  import { address } from "../../core/xref";
  import type { DeviceRow } from "../../core/devicerows";
  import type { Editor } from "../editor.svelte";

  let { editor, rows, none, goTo, fold }: { editor: Editor; rows: DeviceRow[]; /** What it says with none. */ none: string; goTo: (id: string) => void; fold: () => void } = $props();

  /** Where it's drawn: the part, or a plant's first view. */
  function drawnAt(key: string): { id: string; place: string } | undefined {
    const [kind, ...rest] = key.split(":");
    const id = kind === "plant" ? viewsOf(editor.project, rest.join(":"))[0]?.el.id : kind === "el" || kind === "ebar" || kind === "asm" ? rest.join(":") : undefined;
    if (!id) return undefined;
    const page = editor.project.pages.find((p) => p.elements.some((e) => e.id === id));
    return { id, place: page ? address(page, page.elements.find((e) => e.id === id)!.pos) : "" };
  }
  const plantOf = (key: string) => (key.startsWith("plant:") ? key.slice(6) : undefined);
</script>

{#each rows as r (r.key)}
  {@const at = drawnAt(r.key)}
  {@const plant = plantOf(r.key)}
  <span class="who">
    {#if plant}
      <button type="button" class="link" onclick={() => (editor.goToPlant(plant), fold())} title="Go to its row in Design, where it's set up">{r.tag || r.what}</button>
      {#if at}<button type="button" class="link at" onclick={() => goTo(at.id)} title="Go to it on its sheet">{at.place}</button>{/if}
    {:else}
      <button type="button" class="link" disabled={!at} onclick={() => at && goTo(at.id)} title={at ? "Go to it on the drawing" : "Not drawn yet"}>{r.tag || r.what}</button>
    {/if}
  </span>
{/each}
{#if !rows.length}<span class="none">{none}</span>{/if}

<style>
  .who {
    display: inline-flex;
    gap: 5px;
    align-items: baseline;
  }
  .link {
    padding: 0;
    border: none;
    background: none;
    color: var(--accent);
    font-size: 12px;
    cursor: pointer;
  }
  .link:hover:not(:disabled) {
    text-decoration: underline;
  }
  .link:disabled {
    color: var(--text-3);
    cursor: default;
  }
  .at {
    font-size: 11px;
    color: var(--text-3);
  }
  .none {
    font-size: 12px;
    color: var(--text-3);
  }
</style>
