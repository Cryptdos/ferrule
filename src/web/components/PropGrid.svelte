<script lang="ts">
  /**
   * The property grid (v0.9 E404, ruled 23 Dec 2026: built once, as a general component). It knows nothing of what it's
   * of: it takes rows (`src/core/grid.ts`), each a category, a label, a value, an editor and a mark, and says what's
   * changed. Its look is WPF's (18:17): values only, each in its own editor; the why in a pane at its foot with the
   * row's category; one row height and faint lines; bold categories that fold; *A↓* and a search at its head; what it's
   * of named in a drop-down at its top, to step to another picked; ■ set here and □ from elsewhere, small and faint at
   * the right; several picked, *(mixed)* where they differ.
   */
  import { gridCategories, gridSearch, gridSorted, optionLabel, type GridMark, type GridOption, type GridRow } from "../../core/grid";

  let {
    rows,
    of = null,
    notes = {},
    marks = [],
    onchange,
    onstep,
    onlink,
    droppable,
    ondragrow,
    ondroprow,
    label = "Properties",
  }: {
    rows: GridRow[];
    /** What it's of, in a drop-down at its top (*Block 6 · Feed-through · X1*), to step to another picked. */
    of?: { value: string; options: GridOption[] } | null;
    /** A note at a category's right (*the strip's*, *0V 4*), by its name. */
    notes?: Record<string, string>;
    /** Marks at its head (*exotic*, *discouraged*), each with its why on hover. */
    marks?: GridMark[];
    onchange: (id: string, value: string) => void;
    onstep?: (value: string) => void;
    onlink?: (to: string) => void;
    /**
     * A row something can be dropped on, while something's dragged (a number on a connection's row, v0.9 E401): lit, and
     * its drag and drop said back. The grid doesn't know what's dragged.
     */
    droppable?: (r: GridRow) => boolean;
    ondragrow?: (r: GridRow, e: DragEvent) => void;
    ondroprow?: (r: GridRow, e: DragEvent) => void;
    /** What it's called to a screen reader. */
    label?: string;
  } = $props();

  let words = $state("");
  let byName = $state(false);
  let folded = $state<Record<string, boolean>>({});
  let open = $state<Record<string, boolean>>({});
  let picked = $state("");

  const shown = $derived(gridSearch(rows, words));
  const ordered = $derived(byName ? gridSorted(shown) : shown);
  const cats = $derived(byName ? [] : gridCategories(ordered));
  const pickedRow = $derived(rows.find((r) => r.id === picked) ?? null);

  /** A row's mark at its right: ■ its own, □ from elsewhere, said on hover. */
  function markOf(r: GridRow): { t: string; title: string } | null {
    if (!r.from) return null;
    return r.from === "here" ? { t: "■", title: "Set here" } : { t: "□", title: `From ${r.from}` };
  }
  /** A choice refused, with why (an option greyed, tried by a bar's step that can't be greyed): shown in the foot. */
  let refused = $state<{ id: string; why: string } | null>(null);
  const optionsOf = (r: GridRow): GridOption[] => ("options" in r.editor ? r.editor.options : []);
  const commit = (r: GridRow, v: string) => {
    if (!r.mixed && v === r.value) return;
    const off = optionsOf(r).find((o) => o.value === v)?.off;
    picked = r.id;
    if (off) return void (refused = { id: r.id, why: off });
    refused = null;
    onchange(r.id, v);
  };
  /** The bar's step for a value, and back. */
  const stepOf = (r: GridRow & { editor: { kind: "steps" } }) => Math.max(0, r.editor.options.findIndex((o) => o.value === r.value));
</script>

{#snippet value(r: GridRow)}
  {@const e = r.editor}
  {#if e.kind === "text"}
    <input class="ed" type="text" value={r.mixed ? "" : r.value} placeholder={r.mixed ? "(mixed)" : (e.placeholder ?? "")} aria-label={r.label} onfocus={() => (picked = r.id)} onchange={(ev) => commit(r, ev.currentTarget.value)} />
  {:else if e.kind === "number"}
    <span class="num">
      <input class="ed" type="number" value={r.mixed ? "" : r.value} placeholder={r.mixed ? "(mixed)" : ""} min={e.min} max={e.max} step={e.step ?? 1} aria-label={r.label} onfocus={() => (picked = r.id)} onchange={(ev) => commit(r, ev.currentTarget.value)} />
      {#if e.unit}<span class="unit">{e.unit}</span>{/if}
    </span>
  {:else if e.kind === "select" || e.kind === "colour"}
    <span class="sel">
      {#if e.kind === "colour" && !r.mixed}{@const sw = e.options.find((o) => o.value === r.value)?.swatch}{#if sw}<span class="swatch" style:background={sw}></span>{/if}{/if}
      <select class="ed" value={r.mixed ? "\u0000" : r.value} aria-label={r.label} onfocus={() => (picked = r.id)} onchange={(ev) => commit(r, ev.currentTarget.value)}>
        {#if r.mixed}<option value={"\u0000"} disabled>(mixed)</option>{/if}
        {#each e.options as o (o.value)}<option value={o.value} disabled={!!o.off} title={o.off ?? ""}>{o.label}</option>{/each}
      </select>
    </span>
  {:else if e.kind === "tick"}
    <input type="checkbox" checked={!r.mixed && r.value === "1"} indeterminate={!!r.mixed} aria-label={r.label} onfocus={() => (picked = r.id)} onchange={(ev) => commit(r, ev.currentTarget.checked ? "1" : "0")} />
  {:else if e.kind === "choices"}
    <span class="choices" role="radiogroup" aria-label={r.label}>
      {#each e.options as o (o.value)}
        <button type="button" role="radio" aria-checked={!r.mixed && o.value === r.value} class:on={!r.mixed && o.value === r.value} disabled={!!o.off} title={o.off ?? ""} onfocus={() => (picked = r.id)} onclick={() => commit(r, o.value)}>{o.label}</button>
      {/each}
    </span>
  {:else if e.kind === "steps"}
    <span class="steps">
      <input
        type="range"
        min="0"
        max={e.options.length - 1}
        step="1"
        value={stepOf(r as GridRow & { editor: { kind: "steps" } })}
        aria-label={r.label}
        aria-valuetext={r.mixed ? "(mixed)" : optionLabel(r)}
        onfocus={() => (picked = r.id)}
        onchange={(ev) => {
          const o = e.options[Number(ev.currentTarget.value)];
          commit(r, o?.value ?? r.value);
          // A step that isn't offered goes back where it was.
          if (o?.off) ev.currentTarget.value = String(stepOf(r as GridRow & { editor: { kind: "steps" } }));
        }}
      />
      <span class="stepv">{r.mixed ? "(mixed)" : optionLabel(r)}</span>
    </span>
  {:else if e.kind === "link"}
    <button type="button" class="link" onfocus={() => (picked = r.id)} onclick={() => onlink?.(e.to)}>{r.shown ?? r.value} ↗</button>
  {:else if e.kind === "collection"}
    <button type="button" class="coll" aria-expanded={!!open[r.id]} onfocus={() => (picked = r.id)} onclick={() => (open[r.id] = !open[r.id])}>{open[r.id] ? "▾" : "▸"} {r.shown ?? r.value}</button>
  {:else}
    <span class="read" class:mixed={r.mixed} class:alert={r.alert}>{r.mixed ? "(mixed)" : (r.shown ?? r.value)}</span>
  {/if}
  {#if r.hint}<span class="hint" title={r.hint} aria-label={r.hint}>ⓘ</span>{/if}
  {#if r.suggested && !r.mixed && r.suggested.value !== r.value}
    <button type="button" class="sugg" title={r.suggested.why} onclick={() => commit(r, r.suggested!.value)}>suggested {optionLabel({ ...r, value: r.suggested.value })}</button>
  {/if}
  {#each r.marks ?? [] as m (m.mark + m.why)}<span class="pill {m.mark}" title={m.why}>{m.mark}</span>{/each}
{/snippet}

{#snippet row(r: GridRow)}
  {@const mk = markOf(r)}
  {@const drop = !!droppable?.(r)}
  <div
    class="row"
    class:picked={picked === r.id}
    class:indent={r.indent}
    class:lit={drop}
    role="row"
    tabindex="-1"
    onclick={() => (picked = r.id)}
    onkeydown={(e) => e.key === "Enter" && (picked = r.id)}
    ondragover={(e) => drop && ondragrow?.(r, e)}
    ondrop={(e) => drop && ondroprow?.(r, e)}
  >
    <span class="label" role="rowheader" title={r.label}>{r.label}</span>
    <span class="value" role="gridcell">{@render value(r)}</span>
    <span class="mark" title={mk?.title ?? ""}>{mk?.t ?? ""}</span>
  </div>
  {#if r.editor.kind === "collection" && open[r.id]}
    {#each r.editor.rows as c (c.id)}{@render row({ ...c, indent: true })}{/each}
  {/if}
{/snippet}

<div class="grid" role="grid" aria-label={label}>
  {#if of}
    <select class="of" value={of.value} aria-label="What it's of" onchange={(e) => onstep?.(e.currentTarget.value)}>
      {#each of.options as o (o.value)}<option value={o.value}>{o.label}</option>{/each}
    </select>
  {/if}
  <div class="head">
    <button type="button" class="icon" class:on={!byName} title="By category" aria-pressed={!byName} onclick={() => (byName = false)}>☰</button>
    <button type="button" class="icon" class:on={byName} title="By name, A to Z" aria-pressed={byName} onclick={() => (byName = true)}>A↓</button>
    <input class="find" type="search" placeholder="Search properties…" aria-label="Search properties" bind:value={words} />
  </div>
  {#if marks.length}
    <div class="marks">{#each marks as m (m.mark + m.why)}<span class="pill {m.mark}" title={m.why}>{m.mark}{m.mark === "exotic" ? " · usually to order" : ""}</span>{/each}</div>
  {/if}
  <div class="body">
    {#if byName}
      {#each ordered as r (r.id)}{@render row(r)}{/each}
    {:else}
      {#each cats as c (c)}
        <button type="button" class="cat" aria-expanded={!folded[c]} onclick={() => (folded[c] = !folded[c])}>
          <span class="tri">{folded[c] ? "▸" : "▾"}</span><span class="cname">{c}</span>{#if notes[c]}<span class="cnote">{notes[c]}</span>{/if}
        </button>
        {#if !folded[c]}
          {#each ordered.filter((r) => r.category === c) as r (r.id)}{@render row(r)}{/each}
        {/if}
      {/each}
    {/if}
    {#if !ordered.length}<p class="none">Nothing matches.</p>{/if}
  </div>
  <div class="why" aria-live="polite">
    {#if refused && pickedRow && refused.id === pickedRow.id}
      <strong>{pickedRow.label}</strong>
      <p class="refused">{refused.why}</p>
      <p class="cat-of">Category: {pickedRow.category}</p>
    {:else if pickedRow}
      <strong>{pickedRow.label}</strong>
      {#if pickedRow.why}<p>{pickedRow.why}</p>{/if}
      <p class="cat-of">Category: {pickedRow.category}</p>
    {:else}
      <p class="cat-of">Pick a row: what it's for shows here.</p>
    {/if}
  </div>
</div>

<style>
  .grid {
    display: flex;
    flex-direction: column;
    min-height: 0;
    height: 100%;
    font-size: 12px;
    color: var(--text);
  }
  .of {
    margin: 6px 8px 0;
    font-weight: 600;
  }
  .head {
    display: flex;
    gap: 4px;
    align-items: center;
    padding: 6px 8px;
    border-bottom: 1px solid var(--line);
  }
  .icon {
    min-width: 26px;
    height: 24px;
    padding: 0 4px;
    border: 1px solid var(--line-strong);
    border-radius: 3px;
    background: var(--button);
    color: var(--text-2);
    font-size: 11px;
  }
  .icon.on {
    background: var(--picked);
    color: var(--accent);
    border-color: var(--accent);
  }
  .find {
    flex: 1;
    min-width: 0;
    height: 24px;
  }
  .marks {
    display: flex;
    gap: 4px;
    flex-wrap: wrap;
    padding: 4px 8px;
  }
  .body {
    flex: 1;
    overflow: auto;
    min-height: 0;
  }
  .cat {
    display: flex;
    width: 100%;
    align-items: center;
    gap: 4px;
    height: 24px;
    padding: 0 6px;
    border: 0;
    border-top: 1px solid var(--line);
    background: var(--raised);
    color: var(--text);
    font-weight: 700;
    text-align: left;
  }
  .tri {
    width: 12px;
    color: var(--text-3);
  }
  .cname {
    flex: 1;
  }
  .cnote {
    font-weight: 400;
    color: var(--text-3);
    font-size: 11px;
  }
  .row {
    display: grid;
    grid-template-columns: minmax(90px, 40%) 1fr 16px;
    align-items: center;
    height: 26px;
    padding: 0 6px 0 18px;
    border-top: 1px solid var(--line);
    gap: 6px;
  }
  .row.indent {
    padding-left: 32px;
  }
  .row.picked {
    background: var(--picked);
  }
  .label {
    color: var(--text-2);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .value {
    display: flex;
    align-items: center;
    gap: 4px;
    min-width: 0;
  }
  .ed {
    height: 22px;
    min-width: 0;
    flex: 1;
    font-size: 12px;
  }
  .num,
  .sel,
  .steps {
    display: flex;
    align-items: center;
    gap: 4px;
    flex: 1;
    min-width: 0;
  }
  .unit,
  .stepv {
    color: var(--text-2);
    white-space: nowrap;
  }
  .steps input {
    flex: 1;
    min-width: 0;
  }
  .swatch {
    width: 12px;
    height: 12px;
    border: 1px solid var(--line-strong);
    border-radius: 2px;
    flex: none;
  }
  .choices {
    display: inline-flex;
  }
  .choices button {
    min-width: 26px;
    height: 22px;
    padding: 0 6px;
    border: 1px solid var(--line-strong);
    background: var(--button);
    color: var(--text);
    font-size: 12px;
  }
  .choices button + button {
    border-left: 0;
  }
  .choices button.on {
    background: var(--fill);
    color: var(--on-fill);
    border-color: var(--fill);
  }
  .read {
    color: var(--text-2);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .read.mixed {
    font-style: italic;
    color: var(--text-3);
  }
  .read.alert {
    color: var(--error);
  }
  .link,
  .coll {
    border: 0;
    background: none;
    padding: 0;
    color: var(--accent);
    font-size: 12px;
    text-align: left;
    cursor: pointer;
  }
  .coll {
    color: var(--text-2);
  }
  .mark {
    color: var(--text-3);
    font-size: 10px;
    text-align: right;
  }
  .hint {
    color: var(--text-3);
    cursor: help;
  }
  .sugg {
    border: 1px dashed var(--line-strong);
    border-radius: 3px;
    background: none;
    color: var(--text-2);
    font-size: 11px;
    padding: 0 4px;
    white-space: nowrap;
  }
  .row.lit {
    box-shadow: inset 0 0 0 1px var(--accent);
    background: var(--picked);
  }
  .pill {
    border-radius: 9px;
    padding: 0 6px;
    font-size: 10.5px;
    line-height: 16px;
    white-space: nowrap;
  }
  .pill.exotic {
    background: var(--violet-bg);
    color: var(--violet);
  }
  .pill.discouraged {
    background: var(--warn-bg);
    color: var(--warn);
  }
  .pill.speculative {
    background: var(--cyan-bg);
    color: var(--cyan);
  }
  .pill.impossible {
    background: var(--error-bg);
    color: var(--error);
  }
  .refused {
    color: var(--error) !important;
  }
  .pill.suggested {
    border: 1px dashed var(--line-strong);
    color: var(--text-2);
  }
  .none {
    padding: 8px;
    color: var(--text-3);
  }
  .why {
    border-top: 1px solid var(--line);
    padding: 6px 8px;
    min-height: 64px;
    max-height: 110px;
    overflow: auto;
  }
  .why p {
    margin: 2px 0;
    color: var(--text-2);
  }
  .why .cat-of {
    font-style: italic;
    color: var(--text-3);
  }
</style>
