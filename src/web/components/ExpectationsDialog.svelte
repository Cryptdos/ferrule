<script lang="ts">
  import type { Condition } from "../../core/model";
  import { setExpectation } from "../../core/ops";
  import { isInputForm, things } from "../../core/points";
  import type { Editor } from "../editor.svelte";
  import ExpectationCard from "./ExpectationCard.svelte";
  import Modal from "./Modal.svelte";

  /**
   * The project's expectations (controller.md §6): plain statements about how
   * the drawing should behave, checked live in Simulate and by Check logic.
   */
  let { editor, onclose }: { editor: Editor; onclose: () => void } = $props();

  const list = $derived(things(editor.project));
  const inputs = $derived(list.filter((t) => t.form && isInputForm(t.form)));

  function addShould() {
    const point = inputs[0];
    const first = list.find((t) => !t.form);
    if (!point || !first) return;
    editor.apply((p) => setExpectation(p, { kind: "should", point: point.ref, when: [{ ref: first.ref, on: true }] }));
  }
  function addNever() {
    const [a, b] = list;
    if (!a) return;
    const when: Condition[] = [{ ref: a.ref, on: true }, ...(b ? [{ ref: b.ref, on: true }] : [])];
    editor.apply((p) => setExpectation(p, { kind: "never", when, join: "and" }));
  }
</script>

<Modal title="Expectations" store="expectations" width={640} {onclose}>
  <p class="hint">
    What the drawing should do, checked live in Simulate and in full by <em>Check logic</em>.
    <strong>Should be … when …</strong> is for an input (a plant input, or a controller's): it turns green when it sees what's
    expected, red when it doesn't. <strong>Never …</strong> can name anything: two contactors of a changeover, a fan running
    while its damper is shut.
  </p>
  <div class="buttons">
    <button onclick={addShould} disabled={!inputs.length} title={inputs.length ? "" : "No plant inputs yet: give a plant point an input form"}>+ Should be … when …</button>
    <button onclick={addNever} disabled={!list.length}>+ Never …</button>
  </div>
  {#if !editor.project.expectations.length}<p class="hint">None yet.</p>{/if}
  {#each editor.project.expectations as e (e.id)}
    <ExpectationCard {editor} {e} {list} {inputs} />
  {/each}
</Modal>

<style>
  .buttons {
    display: flex;
    gap: 6px;
    margin-bottom: 8px;
  }
  .hint {
    font-size: 12px;
    color: #667;
    margin: 0 0 8px;
  }
</style>
