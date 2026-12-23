<script lang="ts">
  import { ruleBusy } from "../rulebusy.svelte";
  /**
   * A point's *Interlocks* or *Expectations* section (v0.8 E347, in its fly-out, E346): each existing one a line as it
   * reads, with *Change* and ✕, and Check's finding on it under it; *+ Interlock* or *+ Expectation* builds a new one a
   * step at a time (`RuleBuilder`). An interlock's own expectations are its, shown with it, never apart.
   */
  import { addInterlock, addInterlockCondition, deleteInterlock, interlockable, updateInterlock } from "../../core/design";
  import { describeInterlock } from "../../core/interlocks";
  import type { Condition, Expectation, Interlock, IoPoint, PlantItem } from "../../core/model";
  import { deleteExpectation, setExpectation } from "../../core/ops";
  import { describeExpectation, isInputForm, pointRef, things } from "../../core/points";
  import type { Editor } from "../editor.svelte";
  import RuleBuilder from "./RuleBuilder.svelte";

  let { editor, mode, plant, point }: { editor: Editor; mode: "interlock" | "expectation"; plant: PlantItem; point: IoPoint } = $props();

  const self = $derived(pointRef(plant.id, point.name));
  const list = $derived(things(editor.project));
  const ils = $derived((plant.interlocks ?? []).filter((il) => il.point === point.name));
  const exps = $derived(editor.project.expectations.filter((x) => !x.interlock && (x.point === self || (x.kind === "never" && x.when.some((c) => c.ref === self)))));
  /** Which is being built: "new", or the id of one being changed. */
  let building = $state("");
  // A rule being built makes its Done the window's one blue button (v0.9 E304): the fly-out's own goes plain.
  $effect(() => {
    if (!building) return;
    ruleBusy.n++;
    return () => void ruleBusy.n--;
  });

  const findingsOn = (expIds: string[]) => editor.findings.filter((f) => f.level !== "info" && f.expectation && expIds.includes(f.expectation));
  const ilExpIds = (il: Interlock) => editor.project.expectations.filter((x) => x.interlock === il.id).map((x) => x.id);

  function saveInterlock(old: Interlock | undefined, d: { when: Condition[]; join?: "and" | "or" }): boolean {
    const id = plant.id;
    const name = point.name;
    return editor.apply((p) => {
      if (old) deleteInterlock(p, id, old.id);
      const il = addInterlock(p, id, name, d.when[0]!);
      for (const c of d.when.slice(1)) addInterlockCondition(p, id, il.id, c);
      if (d.when.length > 1 && d.join) updateInterlock(p, id, il.id, { join: d.join });
    }) && ((building = ""), true);
  }
  function saveExpectation(old: Expectation | undefined, d: { kind: "should" | "never"; on: boolean; when: Condition[]; join?: "and" | "or"; note: string }): boolean {
    const e = {
      ...(old ? { id: old.id } : {}),
      kind: d.kind,
      ...(d.kind === "should" ? { point: self, on: d.on } : {}),
      when: d.kind === "never" ? [{ ref: self, on: true }, ...d.when] : d.when,
      join: d.join ?? "and",
      ...(d.note.trim() ? { note: d.note.trim() } : {}),
    };
    return editor.apply((p) => void setExpectation(p, e)) && ((building = ""), true);
  }
  /** A never's own conditions are the others (the point itself is its first). */
  const startOf = (e: Expectation) => ({ kind: e.kind, on: e.on !== false, conds: (e.kind === "never" ? e.when.filter((c) => c.ref !== self) : e.when).map((c) => ({ ref: c.ref, on: c.on })), join: e.join, note: e.note ?? "" });
  const can = $derived(mode === "interlock" ? interlockable(point.form) : list.some((t) => t.ref === self));
</script>

{#if mode === "interlock"}
  {#each ils as il (il.id)}
    {#if building === il.id}
      <RuleBuilder {editor} mode="interlock" {plant} {point} start={{ conds: il.when.map((c) => ({ ...c })), join: il.join }} onsave={(d) => saveInterlock(il, d)} oncancel={() => (building = "")} />
    {:else}
      {@const fs = findingsOn(ilExpIds(il))}
      <div class="line">
        <span class="txt">{describeInterlock(editor.project, plant, il)}</span>
        <button class="link" onclick={() => (building = il.id)}>Change</button>
        <button class="x" title="Remove this interlock and its expectations" onclick={() => editor.apply((p) => deleteInterlock(p, plant.id, il.id))}>✕</button>
      </div>
      {#each fs as f, i (i)}<p class="said {f.level}">{f.level === "error" ? "✕" : "⚠"} {f.message}</p>{/each}
    {/if}
  {:else}
    {#if building !== "new"}<p class="hint">None on this point.</p>{/if}
  {/each}
  {#if building === "new"}
    <RuleBuilder {editor} mode="interlock" {plant} {point} onsave={(d) => saveInterlock(undefined, d)} oncancel={() => (building = "")} />
  {:else if can}
    <button onclick={() => (building = "new")} title="This point is never on while a condition holds: a hardwired interlock, judged in Simulate as the panel is operated">+ Interlock</button>
  {:else}
    <p class="hint">It can't be on or off, so it can't be interlocked.</p>
  {/if}
{:else}
  {#each exps as e (e.id)}
    {#if building === e.id}
      <RuleBuilder {editor} mode="expectation" {plant} {point} start={startOf(e)} onsave={(d) => saveExpectation(e, d)} oncancel={() => (building = "")} />
    {:else}
      {@const fs = findingsOn([e.id])}
      <div class="line">
        <span class="txt">{describeExpectation(editor.project, e, list)}{#if e.note}<span class="note"> · {e.note}</span>{/if}</span>
        <button class="link" onclick={() => (building = e.id)}>Change</button>
        <button class="x" title="Delete this expectation" onclick={() => editor.apply((p) => deleteExpectation(p, e.id))}>✕</button>
      </div>
      {#each fs as f, i (i)}<p class="said {f.level}">{f.level === "error" ? "✕" : "⚠"} {f.message}</p>{/each}
    {/if}
  {:else}
    {#if building !== "new"}<p class="hint">None on this point.</p>{/if}
  {/each}
  {#if building === "new"}
    <RuleBuilder {editor} mode="expectation" {plant} {point} onsave={(d) => saveExpectation(undefined, d)} oncancel={() => (building = "")} />
  {:else if can}
    <div class="acts">
      <button onclick={() => (building = "new")} title={isInputForm(point.form) ? "This input should be on (or off) when a condition holds: green or red in Simulate" : "This point is never on while something else is: judged in Simulate as the panel is operated"}>+ Expectation</button>
      <button onclick={() => (editor.open.expectations = true)} title="The whole panel's expectations, in plain words">Expectations…</button>
    </div>
  {/if}
{/if}

<style>
  .line {
    display: flex;
    align-items: flex-start;
    gap: 8px;
    padding: 6px 0;
    border-bottom: 1px solid var(--line);
    font-size: 13px;
  }
  .txt {
    flex: 1;
    min-width: 0;
  }
  .note {
    color: var(--text-3);
  }
  .link {
    border: none;
    background: none;
    padding: 0;
    color: var(--accent);
    cursor: pointer;
    font-size: 12px;
  }
  .x {
    border: none;
    background: none;
    padding: 0 2px;
    color: var(--error);
    cursor: pointer;
  }
  .said {
    margin: 2px 0 4px;
    padding: 4px 8px;
    border-radius: 5px;
    font-size: 12px;
  }
  .said.error {
    background: var(--error-bg);
    color: var(--error);
  }
  .said.warning {
    background: var(--warn-bg);
    color: var(--warn);
  }
  .hint {
    font-size: 12px;
    color: var(--text-3);
    margin: 4px 0 8px;
  }
  .acts {
    display: flex;
    gap: 6px;
    margin-top: 8px;
  }
</style>
