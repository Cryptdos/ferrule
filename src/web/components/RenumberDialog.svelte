<script lang="ts">
  /** What Renumber would change, on the grid (E813), before it does: sorted, filtered and copied as any, ↗ to where each is. */
  import { renumber, renumberPreview } from "../../core/renumber";
  import type { Editor } from "../editor.svelte";
  import Modal from "./Modal.svelte";
  import SchedGrid from "./SchedGrid.svelte";

  let { editor, onclose }: { editor: Editor; onclose: () => void } = $props();
  let win: { fold: () => void } | undefined = $state();

  // Worked out once when the dialog opens: what Renumber would change, and nothing else.
  const changes = renumberPreview($state.snapshot(editor.project) as typeof editor.project).changes;
  const counts = Object.entries(
    changes.reduce<Record<string, number>>((acc, c) => ((acc[c.kind] = (acc[c.kind] ?? 0) + 1), acc), {}),
  );

  function apply() {
    if (editor.apply((p) => renumber(p))) {
      editor.flash(`Renumbered: ${changes.length} change${changes.length === 1 ? "" : "s"}. Undo puts them back.`);
    }
    onclose();
  }
</script>

<Modal bind:this={win} title="Renumber" store="renumber" {onclose} width={640}>
  {#if !changes.length}
    <p>Everything is already numbered as Renumber would number it. Nothing to change.</p>
  {:else}
    <p class="hint">
      Renumber would make these {changes.length} changes ({counts.map(([k, n]) => `${n} ${k.toLowerCase()}${n === 1 ? "" : "s"}`).join(", ")}).
      Locked tags and wire numbers are kept. Nothing changes until you press Apply, and Undo puts it all back.
    </p>
    <SchedGrid
      cols={[["kind", "What"], ["where", "Where"], ["from", "Now"], ["to", "Becomes"]]}
      parts={[{ key: "all", rows: changes }]}
      label="What Renumber changes"
      empty=""
      idOf={(_p, i) => String(i)}
      go={{ col: "where", says: "Go to it on its sheet", can: (id) => !!changes[Number(id)]?.at, run: (id) => (editor.goTo(changes[Number(id)]!.at!), win?.fold()) }}
      flash={(m) => editor.flash(m)} />
  {/if}
  <div class="buttons">
    <button onclick={onclose}>Cancel</button>
    <button class="primary" disabled={!changes.length} onclick={apply}>Apply {changes.length} change{changes.length === 1 ? "" : "s"}</button>
  </div>
</Modal>

<style>
  .hint {
    color: var(--text-2);
    font-size: 13px;
  }
  .buttons {
    display: flex;
    justify-content: flex-end;
    gap: 8px;
    margin-top: 12px;
  }
</style>
