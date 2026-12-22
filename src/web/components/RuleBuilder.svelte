<script lang="ts">
  /**
   * An interlock or an expectation built a step at a time (v0.8 E347), as a point is set up:
   * - **Interlock:** ***Condition*** (what) → ***Its state*** (its own words: *energised* / *de-energised*, *closed* /
   *   *open*, *on* / *off*) → ***Another?*** (*Done*, *+ all of*, *+ any of*; the join set once, for all).
   * - **Expectation:** ***Kind*** (*Should be … when* on an input, *Never both* on anything else; one, set by itself) →
   *   ***Should be*** (*on* / *off*) → ***When***: what → ***Its state*** → ***Another?*** (*Done*, *+ and*, *+ or*) →
   *   ***Note*** (why; optional).
   * Each answer folds to its line with *Change*; *As it reads* under the steps shows the sentence as it's built. *Done*
   * saves it; what it is and how Simulate judges it are unchanged.
   */
  import type { Condition, IoPoint, PlantItem } from "../../core/model";
  import { isInputForm, pointRef, things, type Thing } from "../../core/points";
  import { MAX_CONDITIONS } from "../../core/interlocks";
  import { interlockable } from "../../core/design";
  import type { Editor } from "../editor.svelte";
  import Steps, { type StepDef } from "./Steps.svelte";
  import { picked } from "../stepnext";
  import ThingChips from "./ThingChips.svelte";

  type Draft = { kind: "should" | "never"; on: boolean; conds: { ref: string; on?: boolean }[]; join?: "and" | "or"; note: string; done: boolean };
  let {
    editor,
    mode,
    plant,
    point,
    start,
    onsave,
    oncancel,
  }: {
    editor: Editor;
    mode: "interlock" | "expectation";
    plant: PlantItem;
    point: IoPoint;
    start?: Partial<Draft>;
    onsave: (d: { kind: "should" | "never"; on: boolean; when: Condition[]; join?: "and" | "or"; note: string }) => boolean;
    oncancel: () => void;
  } = $props();

  const self = $derived(pointRef(plant.id, point.name));
  const list = $derived(things(editor.project));
  /** What an interlock can name (v0.8 E347): what can be on or off, a field plant's point or a part. */
  const offered = $derived(
    mode === "interlock"
      ? list.filter((t) => t.kind === "part" || (t.ref.startsWith("plant:") && (() => { const m = /^plant:([^:]+):(.+)$/.exec(t.ref)!; const p = editor.project.plant.find((x) => x.id === m[1] && !x.module); const q = p?.points?.find((x) => x.name === m[2]); return !!q && interlockable(q.form); })()))
      : list,
  );
  const kinds = $derived<("should" | "never")[]>(mode === "interlock" ? ["never"] : isInputForm(point.form) ? ["should"] : ["never"]);
  // svelte-ignore state_referenced_locally
  let d: Draft = $state({ kind: start?.kind ?? (isInputForm(point.form) && mode === "expectation" ? "should" : "never"), on: start?.on ?? true, conds: start?.conds?.length ? start.conds.map((c) => ({ ...c })) : [{ ref: "" }], join: start?.join, note: start?.note ?? "", done: false });
  const max = $derived(mode === "interlock" ? MAX_CONDITIONS : d.kind === "never" ? 1 : 2);
  const thing = (ref: string): Thing | undefined => list.find((t) => t.ref === ref);
  const stateWord = (c: { ref: string; on?: boolean }) => {
    const t = thing(c.ref);
    return c.on === undefined ? undefined : c.on ? (t?.onWord ?? "on") : (t?.offWord ?? "off");
  };
  const joinWord = (j?: "and" | "or") => (mode === "interlock" ? (j === "and" ? "all of" : "any of") : (j ?? "and"));
  let decided = $state(false);

  const steps: StepDef[] = $derived([
    ...(mode === "expectation" ? [{ key: "kind", label: "Kind", hint: "Should be … when, or Never both", answer: d.kind === "should" ? "Should be … when" : "Never both", auto: kinds.length === 1 }] : []),
    ...(mode === "expectation" && d.kind === "should" ? [{ key: "should", label: "Should be", hint: "on or off", answer: d.on ? "on" : "off" }] : []),
    ...d.conds.flatMap((c, i) => [
      { key: `what${i}`, label: mode === "interlock" ? (i ? `Condition ${i + 1}` : "Condition") : i ? `When ${i + 1}` : "When", hint: "what it names", answer: thing(c.ref)?.name },
      { key: `state${i}`, label: "Its state", hint: c.ref ? `${thing(c.ref)?.onWord ?? "on"} or ${thing(c.ref)?.offWord ?? "off"}` : "what it names first", answer: c.ref ? stateWord(c) : undefined },
    ]),
    { key: "another", label: "Another?", hint: d.conds.length >= max ? "Done" : mode === "interlock" ? "Done, + all of, + any of" : "Done, + and, + or", answer: decided ? (d.conds.length > 1 ? `${d.conds.length} conditions, ${joinWord(d.join)}` : "Done") : undefined },
    ...(mode === "expectation" ? [{ key: "note", label: "Note", hint: "why; optional", answer: decided ? d.note || "None" : undefined }] : []),
  ]);
  let open = $state("");

  const reads = $derived.by(() => {
    const cs = d.conds.filter((c) => c.ref).map((c) => `${thing(c.ref)?.name ?? "…"} ${stateWord(c) ?? "…"}`);
    const w = cs.length ? cs.join(` ${mode === "interlock" ? (d.join === "and" ? "and" : "or") : (d.join ?? "and")} `) : "…";
    const me = thing(self)?.name ?? point.name;
    if (mode === "interlock") return `${me} never on while ${w}`;
    return d.kind === "should" ? `${me} should be ${d.on ? "on" : "off"} when ${w}` : `Never: ${me} on and ${w}`;
  });
  function another(join?: "and" | "or") {
    if (join) {
      d.join ??= join;
      d.conds = [...d.conds, { ref: "" }];
      decided = false;
      open = `what${d.conds.length - 1}`;
    } else decided = true;
  }
  function save() {
    const when = d.conds.filter((c) => c.ref).map((c) => ({ ref: c.ref, on: c.on !== false }));
    if (onsave({ kind: d.kind, on: d.on, when, join: when.length > 1 ? (d.join ?? (mode === "interlock" ? "or" : "and")) : undefined, note: d.note })) d.done = true;
  }
  const ready = $derived(d.conds.every((c) => c.ref && c.on !== undefined) && decided);
</script>

<div class="builder">
  <Steps {steps} bind:open {body} progress={false} />
  <p class="reads"><span class="k">As it reads</span> {reads}</p>
  <div class="foot">
    <button onclick={oncancel}>Cancel</button>
    <button class="primary" disabled={!ready} onclick={save}>Done</button>
  </div>
</div>

{#snippet body(k: string)}
  {#if k === "kind"}
    <div class="chips">
      {#each kinds as kd (kd)}<button class="chip" class:on={d.kind === kd} onclick={(e) => ((d.kind = kd), picked(e))}>{kd === "should" ? "Should be … when" : "Never both"}</button>{/each}
    </div>
  {:else if k === "should"}
    <div class="chips">
      <button class="chip" class:on={d.on} onclick={(e) => ((d.on = true), picked(e))}>on</button>
      <button class="chip" class:on={!d.on} onclick={(e) => ((d.on = false), picked(e))}>off</button>
    </div>
  {:else if k.startsWith("what")}
    {@const i = Number(k.slice(4))}
    <ThingChips project={editor.project} list={offered} value={d.conds[i]?.ref} exclude={[self, ...d.conds.filter((_, j) => j !== i).map((c) => c.ref)]} onpick={(ref, e) => ((d.conds[i] = { ref, on: d.conds[i]?.ref === ref ? d.conds[i]?.on : undefined }), e && picked(e))} />
  {:else if k.startsWith("state")}
    {@const i = Number(k.slice(5))}
    {@const c = d.conds[i]}
    {#if c?.ref}
      {@const t = thing(c.ref)}
      <div class="chips">
        <button class="chip" class:on={c.on === true} onclick={(e) => ((d.conds[i] = { ref: c.ref, on: true }), picked(e))}>{t?.onWord ?? "on"}</button>
        <button class="chip" class:on={c.on === false} onclick={(e) => ((d.conds[i] = { ref: c.ref, on: false }), picked(e))}>{t?.offWord ?? "off"}</button>
      </div>
    {:else}<p class="hint">Pick what it names first.</p>{/if}
  {:else if k === "another"}
    <div class="chips">
      <button class="chip" class:on={decided} onclick={(e) => (another(), picked(e))}>Done</button>
      {#if d.conds.length < max}
        {#if mode === "interlock"}
          {#if !d.join || d.join === "and"}<button class="chip" onclick={() => another("and")} title="Never on while every condition holds">+ all of</button>{/if}
          {#if !d.join || d.join === "or"}<button class="chip" onclick={() => another("or")} title="Never on while any one of them holds">+ any of</button>{/if}
        {:else}
          {#if !d.join || d.join === "and"}<button class="chip" onclick={() => another("and")}>+ and</button>{/if}
          {#if !d.join || d.join === "or"}<button class="chip" onclick={() => another("or")}>+ or</button>{/if}
        {/if}
      {/if}
    </div>
    {#if d.conds.length > 1}<button class="link" onclick={() => ((d.conds = d.conds.slice(0, -1)), d.conds.length < 2 && (d.join = undefined))}>Take the last off</button>{/if}
  {:else if k === "note"}
    <input value={d.note} placeholder="Why it's expected (optional)" onchange={(e) => (d.note = e.currentTarget.value)} />
  {/if}
{/snippet}

<style>
  .builder {
    border: 1px solid var(--accent);
    border-radius: 6px;
    padding: 8px;
    margin: 6px 0;
  }
  .chips {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
  }
  .chip {
    border: 1px solid var(--line-strong);
    border-radius: 14px;
    padding: 3px 12px;
    background: var(--panel);
  }
  .chip.on {
    border-color: var(--accent);
    background: var(--picked);
    color: var(--accent);
  }
  .reads {
    margin: 8px 0 0;
    padding: 6px 8px;
    border-radius: 5px;
    background: var(--picked);
    color: var(--accent);
    font-size: 12px;
  }
  .reads .k {
    font-weight: 600;
    margin-right: 4px;
  }
  .foot {
    display: flex;
    justify-content: flex-end;
    gap: 6px;
    margin-top: 8px;
  }
  .hint {
    font-size: 12px;
    color: var(--text-3);
    margin: 0;
  }
  .link {
    border: none;
    background: none;
    padding: 0;
    margin-top: 6px;
    color: var(--accent);
    cursor: pointer;
    font-size: 12px;
  }
  input {
    width: 100%;
  }
</style>
