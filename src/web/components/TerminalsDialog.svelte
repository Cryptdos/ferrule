<script lang="ts">
  /**
   * The Terminals window (v0.5 A67): a module's terminals, from *Terminals…* in Controller. A plant's are on its page in
   * Equipment (v0.8 E277).
   */
  import { plantLabel } from "../../core/ops";
  import type { Editor } from "../editor.svelte";
  import Modal from "./Modal.svelte";
  import TerminalsBody from "./TerminalsBody.svelte";

  let { editor, onclose }: { editor: Editor; onclose: () => void } = $props();

  const item = $derived(editor.terminalsOf ? editor.project.plant.find((p) => p.id === editor.terminalsOf) : undefined);
</script>

<Modal title={item ? `${plantLabel(item)}: terminals` : "Terminals"} store="terminals" width={640} {onclose}>
  {#if !item}
    <p class="hint">Pick a module in Controller and choose <em>Terminals…</em>.</p>
  {:else}
    <TerminalsBody {editor} id={item.id} />
  {/if}
</Modal>

<style>
  .hint {
    font-size: 12px;
    color: var(--text-3);
  }
</style>
