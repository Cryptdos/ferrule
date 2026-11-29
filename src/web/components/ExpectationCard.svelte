<script lang="ts">
  /**
   * One expectation, edited in place (v0.6 E16): in the Expectations window
   * and in a point's Properties alike. A red × in its top corner deletes it,
   * as an interlock's does. One made by an interlock is shown, not edited.
   */
  import type { Expectation } from "../../core/model";
  import { deleteExpectation, setExpectation } from "../../core/ops";
  import { describeExpectation, missingRefs, type Thing } from "../../core/points";
  import type { Editor } from "../editor.svelte";
  import Conditions from "./Conditions.svelte";

  let { editor, e, list, inputs, compact = false }: { editor: Editor; e: Expectation; list: Thing[]; inputs: Thing[]; compact?: boolean } = $props();

  const patch = (change: Partial<Expectation>) => editor.apply((p) => setExpectation(p, { ...e, ...change }));
  const missing = $derived(missingRefs(editor.project, e, list).length > 0);
</script>

{#if e.interlock}
  <div class="exp gen" class:compact>
    <div class="text">{describeExpectation(editor.project, e, list)}</div>
    <div class="hint">Made by an interlock in Design: change or remove it there.</div>
  </div>
{:else}
  <div class="exp" class:missing class:compact>
    <button class="x" title="Delete this expectation" aria-label="Delete this expectation" onclick={() => editor.apply((p) => deleteExpectation(p, e.id))}>×</button>
    <div class="text">{describeExpectation(editor.project, e, list)}</div>
    {#if e.kind === "should"}
      <div class="row wrap">
        <select class="what" value={e.point} aria-label="The input" onchange={(ev) => patch({ point: ev.currentTarget.value })}>
          {#if !inputs.some((t) => t.ref === e.point)}<option value={e.point}>(missing)</option>{/if}
          {#each inputs as t (t.ref)}<option value={t.ref}>{t.name}</option>{/each}
        </select>
        should be
        <select value={e.on === false ? "0" : "1"} aria-label="On or off" onchange={(ev) => patch({ on: ev.currentTarget.value === "1" })}>
          <option value="1">on</option>
          <option value="0">off</option>
        </select>
        when
      </div>
    {:else}
      <div class="row">Never:</div>
    {/if}
    <Conditions {list} value={e.when} join={e.join ?? "and"} exclude={e.point ?? ""} onchange={(v, join) => v.length && patch({ when: v, join })} />
    <input class="note" value={e.note ?? ""} placeholder="Note (why)" onchange={(ev) => patch({ note: ev.currentTarget.value })} />
    {#if missing}<div class="warn">It names something that's no longer on the drawing.</div>{/if}
  </div>
{/if}

<style>
  .exp {
    position: relative;
    border: 1px solid #d5d9e0;
    border-radius: 4px;
    padding: 6px 8px;
    margin-bottom: 6px;
    display: flex;
    flex-direction: column;
    gap: 4px;
    font-size: 12px;
  }
  .exp.compact {
    margin-bottom: 0;
    border-color: #e3e6e9;
    border-radius: 5px;
    padding: 6px;
  }
  .exp.gen {
    background: #f7f8fa;
  }
  .exp.missing {
    border-color: #e3a5a5;
  }
  .text {
    font-weight: 600;
    padding-right: 18px;
  }
  .row {
    display: flex;
    gap: 6px;
    align-items: center;
  }
  .row.wrap {
    flex-wrap: wrap;
  }
  .row select.what {
    min-width: 12em;
    flex: 1;
  }
  .x {
    position: absolute;
    top: 2px;
    right: 4px;
    border: none;
    background: none;
    color: #a00;
    font-size: 15px;
    line-height: 1;
    padding: 0 2px;
    cursor: pointer;
  }
  .warn {
    color: #b02a2a;
  }
  .hint {
    font-size: 12px;
    color: #667;
  }
</style>
