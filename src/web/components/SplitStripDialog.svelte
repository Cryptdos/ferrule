<script lang="ts">
  /**
   * A strip split into two strips (v0.9 E79), from a terminal on the schematic or Layout's *Split here*: the terminals
   * after it go to a new strip, named here. Each choice says what it changes: the next in the run where it's free; the
   * strip's own letter after it (*X0A*), renaming nothing else; the next with the strips after it moved up one; or a
   * name typed.
   */
  import type { Editor } from "../editor.svelte";
  import Modal from "./Modal.svelte";
  import { splitGaStrip, splitProblem, splitStrip, stripSplitNames } from "../../core/ops";
  import { stripTerminals } from "../../core/strips";
  import { displayTag } from "../../core/tags";

  let {
    editor,
    after,
    ga,
    onclose,
  }: {
    editor: Editor;
    /** The terminal it's split after. */
    after: string;
    /** From Layout: the placed strip, cut at the terminal after `after`, its second part on the next rail down. */
    ga?: { pageId: string; item: string; at: string };
    onclose: () => void;
  } = $props();

  const el = $derived(editor.project.pages.flatMap((pg) => (pg.ga ? [] : pg.elements)).find((e) => e.id === after));
  const strip = $derived(el ? String(el.params.strip ?? "X1") : "");
  const problem = $derived(splitProblem(editor.project, after));
  const names = $derived(stripSplitNames(editor.project, strip));
  const tail = $derived.by(() => {
    const order = stripTerminals(editor.project, strip);
    const i = order.findIndex((e) => e.id === after);
    return i < 0 ? [] : order.slice(i + 1);
  });
  type Pick = "next" | "family" | "renumber" | "typed";
  let pick = $state<Pick>(stripSplitNames(editor.project, String(editor.project.pages.flatMap((pg) => pg.elements).find((e) => e.id === after)?.params.strip ?? "X1")).taken ? "family" : "next");
  let typed = $state("");
  const name = $derived(pick === "next" || pick === "renumber" ? names.next : pick === "family" ? names.family : typed.trim());
  let error = $state("");

  function go() {
    error = "";
    const renumber = pick === "renumber";
    const ok = editor.apply((p) => {
      if (ga) splitGaStrip(p, ga.pageId, ga.item, ga.at, name, { renumber });
      else splitStrip(p, after, name, { renumber });
    });
    if (ok) {
      editor.flash(`${tail.length} terminal${tail.length === 1 ? "" : "s"} now on ${name}${ga ? ", on the next rail down" : ""}`);
      onclose();
    }
  }
</script>

<Modal title={`Split strip ${strip}`} store="splitstrip" width={460} {onclose}>
  {#if problem}
    <p class="warn">{problem}</p>
    <div class="buttons"><button onclick={onclose}>Close</button></div>
  {:else}
    <p>
      The {tail.length} terminal{tail.length === 1 ? "" : "s"} after {el ? displayTag(el, editor.project) : ""}
      ({tail.length ? `${displayTag(tail[0]!, editor.project)} to ${displayTag(tail[tail.length - 1]!, editor.project)}` : ""}) go to a new strip, their numbers kept,
      with {strip}'s ends and markers. Its name:
    </p>
    <div class="choices" role="radiogroup">
      {#if !names.taken}
        <label><input type="radio" bind:group={pick} value="next" /> <b>{names.next}</b> <span>the next strip; renames nothing else</span></label>
      {/if}
      <label><input type="radio" bind:group={pick} value="family" /> <b>{names.family}</b> <span>in {strip}'s family; renames nothing else</span></label>
      {#if names.taken}
        <label
          ><input type="radio" bind:group={pick} value="renumber" /> <b>{names.next}</b>
          <span>renumbering the strips after it: {names.moves.map(([a, b]) => `${a} becomes ${b}`).join(", ")}</span></label
        >
      {/if}
      <label class="typed"><input type="radio" bind:group={pick} value="typed" /> <input type="text" placeholder="Another name" bind:value={typed} onfocus={() => (pick = "typed")} /></label>
    </div>
    {#if error}<p class="warn">{error}</p>{/if}
    <div class="buttons">
      <button onclick={onclose}>Cancel</button>
      <button class="primary" disabled={!name} onclick={go}>Split</button>
    </div>
  {/if}
</Modal>

<style>
  p {
    font-size: 13px;
    margin: 0 0 8px;
  }
  .warn {
    color: var(--warn);
  }
  .choices {
    display: flex;
    flex-direction: column;
    gap: 6px;
    margin-bottom: 10px;
    font-size: 13px;
  }
  .choices span {
    color: var(--text-3);
  }
  .typed input[type="text"] {
    width: 140px;
  }
  .buttons {
    display: flex;
    gap: 8px;
    justify-content: flex-end;
  }
</style>
