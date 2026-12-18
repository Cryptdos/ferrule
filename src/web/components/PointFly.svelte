<script lang="ts">
  /**
   * A point's fly-out (v0.8 E346, in E348's place): its name and plant, its set-up so far and how many steps are set;
   * three sections as tabs at its head, ***Set up***, ***Expectations*** and ***Interlocks***, each with its dot, so you
   * move between them without closing it. Equipment's for a point picked on its page, and Controller's for a plant's
   * point picked from *Unallocated*.
   */
  import { deleteDesignPoint } from "../../core/design";
  import type { IoPoint, PlantItem } from "../../core/model";
  import { plantLabel } from "../../core/ops";
  import { updateDesignPoint } from "../../core/design";
  import type { Editor } from "../editor.svelte";
  import { expectationDot, interlockDot, interlocksApply, stepsLeft, type Dot } from "../pointstatus";
  import { setUpFlag, setUpMark } from "../checkdots";
  import RuleSection from "./RuleSection.svelte";
  import Flyout from "./Flyout.svelte";
  import PointSetUp from "./PointSetUp.svelte";

  let { editor, plant, point, onclose }: { editor: Editor; plant: PlantItem; point: IoPoint; onclose: () => void } = $props();

  const steps = $derived(stepsLeft(editor.project, plant, point));
  /** The same mark as its row's (v0.9 E68, E130). */
  const mark = $derived(setUpMark(steps.names, setUpFlag(editor.findings, plant.id, point.name)));
  const exp = $derived(expectationDot(editor.project, plant, point, editor.findings));
  const il = $derived(interlockDot(editor.project, plant, point, editor.findings));
  const tab = $derived(editor.pointTab === "interlocks" && !interlocksApply(point) ? "setup" : editor.pointTab);

  function rename(v: string) {
    const id = plant.id;
    const from = point.name;
    if (editor.apply((p) => updateDesignPoint(p, id, from, { name: v })) && v.trim()) editor.designPick = { plant: [id], point: v.trim() };
  }
  function remove() {
    const id = plant.id;
    const name = point.name;
    if (editor.apply((p) => deleteDesignPoint(p, id, name))) editor.designPick = { plant: [id] };
  }
</script>

{#snippet dotOf(d: Dot)}<span class="dot {d.level}" title={d.said}>{d.n}</span>{/snippet}

<Flyout title="Point: {point.name}" hint="of {plantLabel(plant)} · {steps.of - steps.left} of {steps.of} set · Esc closes it" icon="points" {onclose}>
  {#snippet tabs()}
    <button class="ftab" class:on={tab === "setup"} onclick={() => (editor.pointTab = "setup")}>Set up{#if mark}<span class="dot {mark.level}" title={mark.said}>{mark.text}</span>{/if}</button>
    <button class="ftab" class:on={tab === "expectations"} onclick={() => (editor.pointTab = "expectations")}>Expectations {@render dotOf(exp)}</button>
    {#if interlocksApply(point)}<button class="ftab" class:on={tab === "interlocks"} onclick={() => (editor.pointTab = "interlocks")}>Interlocks {@render dotOf(il)}</button>{/if}
  {/snippet}
  {#if tab === "setup"}
    <label class="name">Name <input value={point.name} onchange={(e) => rename(e.currentTarget.value)} /></label>
    {#key point.name}<PointSetUp {editor} {plant} {point} />{/key}
    <div class="end"><button class="danger" onclick={remove}>Delete point</button></div>
  {:else if tab === "expectations"}
    <RuleSection {editor} mode="expectation" {plant} {point} />
  {:else}
    <RuleSection {editor} mode="interlock" {plant} {point} />
  {/if}
</Flyout>

<style>
  button.ftab {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    border: none;
    border-bottom: 2px solid transparent;
    border-radius: 0;
    background: none;
    padding: 6px 8px;
    color: var(--text-2);
  }
  button.ftab.on {
    color: var(--accent);
    border-bottom-color: var(--accent);
  }
  .dot {
    min-width: 15px;
    height: 15px;
    border-radius: 8px;
    padding: 0 4px;
    font-size: 10px;
    line-height: 15px;
    text-align: center;
    color: var(--on-accent);
  }
  .dot.error {
    background: var(--error);
  }
  .dot.warning {
    background: var(--warn);
  }
  .dot.count {
    background: var(--accent);
  }
  .dot.none {
    background: var(--raised);
    color: var(--text-3);
  }
  .name {
    display: flex;
    flex-direction: column;
    gap: 2px;
    font-size: 12px;
    color: var(--text-2);
    margin-bottom: 8px;
  }
  .end {
    margin-top: 12px;
    display: flex;
    justify-content: flex-end;
  }
</style>
