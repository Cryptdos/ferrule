<script lang="ts">
  /**
   * What picked parts have in common, edited together (v0.9 E311, R54's P18 and E316's rule): several of one kind picked
   * show every setting they have, as for one; one they differ on shows *(mixed)*, or a half-ticked box; a change sets it
   * on them all, as one undo. What belongs to one part alone (its place) isn't shown, nor a setting their devices set
   * (that's the device's, E225 sets it). Kinds mixed show only what every kind has (*Flip*, in Properties beside it).
   * A rail's or a block's supply and core colour aren't among them: each asks whether its wires follow, a bar at a time.
   */
  import type { Element, ParamValue } from "../../core/model";
  import { hasWires, newPoles, updateElement } from "../../core/ops";
  import { isBar, paramApplies, requireSymbol, type ParamDef } from "../../core/symbols";
  import { partDriven } from "../../core/drives";
  import type { Editor } from "../editor.svelte";
  import FieldInput from "./FieldInput.svelte";

  let { editor, sel }: { editor: Editor; sel: Element[] } = $props();
  const def = $derived(requireSymbol(sel[0]!.symbol));
  const MIXED = "\u0000mixed";
  /** Shown where every one of them would show it as one, and none's device sets it. */
  const shared = $derived(
    def.params.filter(
      (p) =>
        !p.hidden &&
        !(isBar(sel[0]) && (p.key === "colour" || p.key === "dist")) &&
        sel.every((el) => paramApplies(p, el, editor.project) && (typeof p.hideOff !== "function" || !p.hideOff(el))) &&
        !sel.some((el) => partDriven(editor.project, el).some((d) => d.drive.param === p.key)),
    ),
  );
  const valuesOf = (p: ParamDef) => sel.map((el) => el.params[p.key] ?? p.default);
  const same = (vs: ParamValue[]) => vs.every((v) => String(v) === String(vs[0]));
  /** The choices valid for every one of them. */
  function options(p: ParamDef): { value: string; label: string }[] {
    if (!p.optionsFor) return p.options ?? [];
    const each = sel.map((el) => new Set(p.optionsFor!(el).map((o) => o.value)));
    return p.optionsFor(sel[0]!).filter((o) => each.every((s) => s.has(o.value)));
  }
  /** One change, set on them all, as one undo: an unwired isolator given a function takes its poles (v0.8 E369). */
  function setAll(key: string, value: ParamValue) {
    const ids = sel.map((el) => el.id);
    const pageId = editor.pageId;
    editor.apply((p) => {
      for (const id of ids) {
        const el = p.pages.find((pg) => pg.id === pageId)?.elements.find((e) => e.id === id);
        if (el?.symbol === "isolator" && key === "function" && !hasWires(p, id)) updateElement(p, pageId, id, { params: { function: value, poles: newPoles(p, String(value), id) } });
        else updateElement(p, pageId, id, { params: { [key]: value } });
      }
    });
  }
  /** Their label, where each shows one as one does. */
  const labelled = $derived(sel.every((el) => el.symbol !== "junction" && el.symbol !== "plant-view" && el.symbol !== "text"));
  const labels = $derived(sel.map((el) => el.label ?? ""));
  function setLabel(v: string) {
    const ids = sel.map((el) => el.id);
    const pageId = editor.pageId;
    editor.apply((p) => ids.forEach((id) => updateElement(p, pageId, id, { label: v })));
  }
</script>

{#if labelled || shared.length}
  <div class="sub">What they have in common <span class="dim">· (mixed) where they differ</span></div>
{/if}
{#if labelled}
  <label>
    Label
    <FieldInput {editor} value={labels.every((x) => x === labels[0]) ? labels[0]! : ""} placeholder={labels.every((x) => x === labels[0]) ? "" : "(mixed)"} onchange={(v) => setLabel(v)} />
  </label>
{/if}
{#each shared as p (p.key)}
  {@const vs = valuesOf(p)}
  {@const alike = same(vs)}
  {#if p.type === "bool"}
    <label class="check">
      <input type="checkbox" checked={alike && vs[0] === true} indeterminate={!alike} onchange={(e) => setAll(p.key, e.currentTarget.checked)} />
      {p.label}
    </label>
  {:else}
    <label>
      <span>{p.labelFor?.(sel[0]!) ?? p.label}{#if p.help}<span class="help" title={p.help}>?</span>{/if}</span>
      {#if p.type === "select"}
        <select value={alike ? String(vs[0]) : MIXED} onchange={(e) => e.currentTarget.value !== MIXED && setAll(p.key, e.currentTarget.value)}>
          {#if !alike}<option value={MIXED} disabled>(mixed)</option>{/if}
          {#each options(p) as o (o.value)}<option value={o.value}>{o.label}</option>{/each}
        </select>
      {:else if p.type === "number"}
        <input type="number" min={p.min} max={p.max} value={alike ? Number(vs[0]) : ""} placeholder={alike ? "" : "(mixed)"} onchange={(e) => { const n = Number(e.currentTarget.value); if (e.currentTarget.value !== "" && Number.isFinite(n)) setAll(p.key, Math.max(p.min ?? -Infinity, Math.min(p.max ?? Infinity, n))); }} />
      {:else}
        <input value={alike ? String(vs[0]) : ""} placeholder={alike ? (p.placeholder ?? "") : "(mixed)"} onchange={(e) => setAll(p.key, e.currentTarget.value)} />
      {/if}
    </label>
  {/if}
{/each}

<style>
  /* As Properties' own. */
  .sub {
    font-size: 12px;
    font-weight: 600;
    color: var(--text);
    margin-top: 4px;
  }
  .dim {
    font-weight: normal;
    color: var(--text-3);
  }
  label {
    display: flex;
    flex-direction: column;
    gap: 2px;
    font-size: 12px;
    color: var(--text-2);
  }
  label.check {
    flex-direction: row;
    align-items: center;
    gap: 6px;
  }
  .help {
    display: inline-block;
    width: 14px;
    height: 14px;
    margin-left: 4px;
    border-radius: 50%;
    background: var(--picked);
    color: var(--text);
    font-size: 10px;
    line-height: 14px;
    text-align: center;
    cursor: help;
  }
</style>
