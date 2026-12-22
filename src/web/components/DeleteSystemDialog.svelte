<script lang="ts">
  /**
   * A system with plant in it, deleted (v0.9 E310): what becomes of its plant is asked. ***Keep its plant*** (plain): it
   * moves to *No system*, as before. ***Delete its plant too*** (red), saying first exactly what goes. Either is one undo.
   * An empty system just goes, never asking (`askDeleteSystem()`).
   */
  import { deleteSystem, deleteSystemAndPlant, systemTakes } from "../../core/design";
  import type { Editor } from "../editor.svelte";
  import Modal from "./Modal.svelte";

  let { editor, name, onclose }: { editor: Editor; name: string; onclose: () => void } = $props();
  const takes = $derived(systemTakes(editor.project, name));
  function keep() {
    if (editor.apply((p) => deleteSystem(p, name))) editor.designPick = { plant: [] };
    onclose();
  }
  function all() {
    if (editor.apply((p) => deleteSystemAndPlant(p, name))) editor.designPick = { plant: [] };
    onclose();
  }
</script>

<Modal title="Delete {name}" {onclose}>
  <div class="body">
    <p>{name} has {takes.plant} plant in it. What becomes of them?</p>
    <div class="choices">
      <button onclick={keep} title="The system goes; its plant stays, under No system">Keep its plant</button>
      <button class="danger" onclick={all} title="The system goes, and its plant with it">Delete its plant too</button>
      <span class="grow"></span>
      <button onclick={onclose}>Cancel</button>
    </div>
    <p class="hint"><strong>Keep its plant</strong>: it moves to <em>No system</em>. <strong>Delete its plant too</strong>: {takes.said}. Either is one undo.</p>
  </div>
</Modal>

<style>
  .body {
    display: flex;
    flex-direction: column;
    gap: 10px;
    padding: 4px 2px;
    max-width: 520px;
  }
  .body p {
    margin: 0;
  }
  .choices {
    display: flex;
    gap: 6px;
    align-items: center;
  }
  .grow {
    flex: 1;
  }
  .hint {
    font-size: 12px;
    color: var(--text-2);
  }
</style>
