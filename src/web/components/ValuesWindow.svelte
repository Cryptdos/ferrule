<script lang="ts" module>
  import type { FieldValues, ValueFields } from "../../core/valuefields";
  /** A row's value of several held by its cell (v0.9 E568): what it's made of, and how it's saved back, as one change. */
  export interface HeldFields extends ValueFields {
    save: (values: FieldValues) => void;
  }
</script>

<script lang="ts">
  /**
   * *Values* (v0.9 E568, ruled 27 Dec 2026, 07:22): the one window a value made of several is set in, wherever a row's cell
   * says it's made of fields (`ValueFields`), the row driving it (07:02: "a row settings helper window, agnostic to any
   * data row"). As Properties' look (07:15): its head the row's title, a line under it saying where it's from, *Save* an
   * icon beside the title as Properties' Delete is, greyed while a box doesn't read, its hover saying why; no *Cancel*,
   * its × or Esc leaving the cell as it was; Enter saves. Under it the property grid edge to edge (07:01: no padding),
   * each field a row with its unit after its value, its help at its foot saying a box's fault. 320 px wide to start
   * (07:20: a little thinner), and as tall as its rows take. Its first box has the keyboard as it opens, holding a key
   * typed into the cell where one opened it.
   */
  import type { GridRow } from "../../core/grid";
  import { fieldFaults, firstFault, shownFields } from "../../core/valuefields";
  import Icon from "./Icon.svelte";
  import Modal from "./Modal.svelte";
  import PropGrid from "./PropGrid.svelte";

  let { fields: vf, start, onclose }: { fields: HeldFields; start?: string; onclose: () => void } = $props();
  // Its values as they're typed, from the row's: a key typed into the cell starts its first field (as a cell's edit does).
  const first = (() => vf.fields.find((f) => !f.shows || f.shows(vf.values)))();
  let values = $state<Record<string, string>>({ ...vf.values, ...(start !== undefined && first ? { [first.id]: start } : {}) });
  const shown = $derived(shownFields(vf, values));
  const faults = $derived(fieldFaults(vf, values));
  const fault = $derived(firstFault(vf, values));
  const rows = $derived<GridRow[]>(
    shown.map((f) => ({
      id: f.id,
      category: "",
      label: f.label,
      value: values[f.id] ?? "",
      editor:
        f.kind === "choice"
          ? { kind: "select" as const, options: (f.options ?? []).map((o) => ({ value: o.value, label: o.label })) }
          : f.kind === "number"
            ? { kind: "number" as const, ...(f.unit ? { unit: f.unit } : {}), live: true }
            : { kind: "text" as const },
      ...(faults[f.id] ? { alert: true, why: faults[f.id]! } : f.why ? { why: f.why } : {}),
    })),
  );
  const set = (id: string, v: string) => (values = { ...values, [id]: v });
  let body: HTMLDivElement | undefined = $state();
  $effect(() => {
    if (!body) return;
    const t = setTimeout(() => {
      // Its first field's box (the grid's search box isn't one).
      const box = body?.querySelector(".pgrid input.in, .pgrid input.ed, .pgrid select.in") as HTMLInputElement | HTMLSelectElement | null;
      box?.focus();
      // A key typed into the cell stands in its first box, the caret after it; else its value is picked, to type over.
      if (box instanceof HTMLInputElement) {
        try {
          if (start === undefined) box.select();
          else box.setSelectionRange(box.value.length, box.value.length);
        } catch {
          /* a number's box keeps no caret of its own */
        }
      }
    }, 60);
    return () => clearTimeout(t);
  });
  /** As tall as its rows and its help take: a row each and the help pane under them. */
  const tall = $derived(shown.length * 27 + 86);
  function save() {
    if (fault) return;
    const out: Record<string, string> = {};
    for (const f of shown) out[f.id] = (values[f.id] ?? "").trim();
    vf.save({ ...values, ...out });
    onclose();
  }
  function onkey(e: KeyboardEvent) {
    if (e.key !== "Enter" || e.shiftKey || e.ctrlKey || e.metaKey || e.altKey) return;
    e.preventDefault();
    // What's in the box is set first, as leaving it sets it, then saved.
    (e.target as HTMLElement | null)?.blur?.();
    setTimeout(save);
  }
</script>

<Modal title="Values" store="values" width={320} pad="0" {onclose}>
  <!-- svelte-ignore a11y_no_static_element_interactions -->
  <div class="vw" bind:this={body} onkeydown={onkey}>
    <div class="vhead">
      <h3 title={vf.title}>{vf.title}</h3>
      <button type="button" class="icon-btn save" disabled={!!fault} title={fault ? `Not saved: ${fault}` : "Save: written back into the cell as one change (Enter)"} aria-label="Save" onclick={save}><Icon name="saveAs" size={15} /></button>
    </div>
    {#if vf.from}<p class="vfrom" title={vf.from}>{vf.from}</p>{/if}
    <div class="pgrid" style:height="{tall}px"><PropGrid {rows} onchange={set} onlive={set} label={vf.title} /></div>
  </div>
</Modal>

<style>
  .vw {
    display: flex;
    flex-direction: column;
  }
  .vhead {
    display: flex;
    align-items: center;
    gap: 6px;
    padding: 8px 8px 2px 12px;
  }
  .vhead h3 {
    flex: 1;
    min-width: 0;
    margin: 0;
    font-size: 15px;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .vfrom {
    margin: 0 12px 6px;
    font-size: 12px;
    color: var(--text-3);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .pgrid {
    display: flex;
    flex-direction: column;
    min-height: 0;
  }
  /* Save, an icon beside the head, as Properties' Delete is (07:15). */
  .save {
    flex: none;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 28px;
    height: 26px;
    padding: 0;
    color: var(--accent);
    border-color: var(--accent);
  }
  .save:disabled {
    color: var(--text-3);
    border-color: var(--line-strong);
  }
</style>
