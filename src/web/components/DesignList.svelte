<script lang="ts" module>
  import type { Mark } from "../checkdots";
  import FoldAllButton from "./FoldAllButton.svelte";
  /** A row of a Design list: its tag, its words, Check's mark, and whether it's open or ticked. */
  export interface ListRow {
    key: string;
    tag: string;
    /** Dimmer words after its tag (a plant's *· not drawn*), with what they mean on hover. */
    note?: { text: string; title: string };
    what: string;
    /** Its whole description on hover, where it's cut short (v0.9 E318). */
    whatTitle?: string;
    /** Its words inferred and not yet kept (a description from its tag, v0.9 E296): grey italic. */
    whatWorked?: boolean;
    /** What its words are, right of them (a plant's description, v0.9 E620 and E614): a small pill. */
    whatState?: { text: string; kind: string; title: string };
    mark?: Mark;
    /** Its page is open. */
    picked: boolean;
    ticked: boolean;
    /** False where a row is never ticked (a terminal strip's, v0.9 E214). */
    tickable?: boolean;
    /** A plant's id, on its row (`data-plant`). */
    plant?: string;
  }
  /** A group of rows under a heading that folds (P3), its own box ticking its rows. */
  export interface ListGroup {
    key: string;
    rows: ListRow[];
    tickable: boolean;
    /** Its heading lit as picked (a system's page open). */
    picked?: boolean;
    /** A heading that drags (a system's, v0.9 E315). */
    draggable?: boolean;
    /** Its box's hover and name. */
    tickTitle?: string;
    tickLabel?: string;
  }
  /** Dragging rows and headings (v0.9 E315): the plant list's, which moves plant between systems. */
  export interface ListDrag {
    over: string;
    startRow: (e: DragEvent, row: ListRow) => void;
    startHead: (e: DragEvent, group: ListGroup) => void;
    end: () => void;
    overRow: (e: DragEvent, row: ListRow, group: ListGroup) => void;
    overHead: (e: DragEvent, group: ListGroup) => void;
    leave: (key: string) => void;
    dropOnRow: (e: DragEvent, row: ListRow, group: ListGroup) => void;
    dropOnHead: (e: DragEvent, group: ListGroup) => void;
  }
  /** How a list is set on this machine (v0.9 E297): its order. (*Compact*, E318's, went with v0.9 E428: no toggle.) */
  export interface ListPrefs {
    sort: string;
    desc: boolean;
  }
</script>

<script lang="ts">
  /**
   * A Design list (v0.9 E383: the one parent of Equipment's and Parts' lists, P1 to P3, P17, P18, P21): its head (its
   * actions, then *Sort by* and *Collapse all*), the search and its chips with counts, then its rows grouped under
   * headings that fold. A row is its tag, its words, a third cell of its own (a plant's points, a part's device) and
   * Check's mark: one line in columns where the list is wide enough, under their names, and two where it's narrow, its
   * words under the rest (v0.9 E428, ruled 25 Dec 2026, 08:51, turning round P21's *Compact* toggle: no toggle). A plain
   * click opens a row's page; Ctrl and a click, or its box, ticks it; Shift and a click ticks a range (v0.9 E325). A
   * row never selects its text on a click (F33). Each list keeps its own: what its rows are, its chips, a heading's
   * words, and (the plant list's) dragging.
   */
  import type { Snippet } from "svelte";
  import { listKeys, onHead } from "../listkeys";
  import type { Editor } from "../editor.svelte";
  import SortMenu from "./SortMenu.svelte";

  let {
    editor,
    name,
    groups,
    columns,
    chips,
    filter = $bindable(""),
    q = $bindable(""),
    placeholder,
    prefs,
    sorts,
    onsort,
    folded,
    onfold,
    onfoldall,
    onrow,
    ontick,
    ontickall,
    drag,
    head,
    bars,
    find,
    ghead,
    third,
    gfoot,
    empty,
    tools,
    body,
    thirdShrinks = false,
    markWidth = 20,
    thirdWidth = 128,
    showTitle = "Show its rows",
    tickAllTitle = "Tick every row shown",
    scrollBox = $bindable(),
    headSort = null,
    onheadsort,
    foldOnSearch = false,
  }: {
    editor: Editor;
    /** Its name for the keys (`listKeys`). */
    name: string;
    groups: ListGroup[];
    /** Its columns' names, wide and compact: a row's tag, words, third cell and mark. */
    columns: [string, string, string, string];
    /** Its chips; `br`, one that starts a row of its own (Devices' *Something not set*, v0.9 E470). */
    chips: { key: string; label: string; title?: string; br?: boolean }[];
    filter?: string;
    q?: string;
    placeholder: string;
    /** Its order, where it has a *Sort by* (P17); Devices has none (v0.9 E470). */
    prefs?: ListPrefs;
    /**
     * Its columns' heads sort it (v0.9 E506, turning round E470's *Devices has no Sort by*, P17): a head clicked sorts its
     * column up, then down, then its own order, within its groups; where it's given.
     */
    headSort?: { col: number; dir: 1 | -1 } | null;
    onheadsort?: (col: number) => void;
    sorts?: readonly { key: string; label: string; hint: string }[];
    onsort?: (key: string) => void;
    folded: (key: string) => boolean;
    onfold: (key: string) => void;
    onfoldall: (keys: string[], fold: boolean) => void;
    /** Its rows' clicks and ticks: needed only where it has rows (Parts has a grid in their place, v0.9 E473). */
    onrow?: (e: MouseEvent, row: ListRow) => void;
    ontick?: (row: ListRow) => void;
    ontickall?: (keys: string[], on: boolean) => void;
    drag?: ListDrag;
    /** Its actions, at the head's left. */
    head?: Snippet;
    /** Bars under its head (Parts' ticked rows). */
    bars?: Snippet;
    /** Words after the search (Parts' *n left of N*). */
    find?: Snippet;
    /** A heading's words, after its fold and its box. */
    ghead?: Snippet<[ListGroup]>;
    /** A row's third cell. */
    third?: Snippet<[ListRow]>;
    /** Under a group's rows (the plant list's *Empty*). */
    gfoot?: Snippet<[ListGroup]>;
    /** What the list says with nothing in it. */
    empty?: Snippet;
    /** Its view's own switches, after *Sort by* (the plant list's *List | Grid*, *Group by* and *Columns*, v0.9 E419). */
    tools?: Snippet;
    /** A view of its own in place of the rows (the plant grid, v0.9 E419): its head, search and chips stay. */
    body?: Snippet;
    /** A third cell of words, cut short in its column. */
    thirdShrinks?: boolean;
    /** The mark's column's width, wide, where its name needs more (Parts' *Check*). */
    markWidth?: number;
    /** The third cell's column's width, wide: a device's name (Parts'), or less where it's a count (Devices', v0.9 E415). */
    thirdWidth?: number;
    /** A folded heading's hover (*Show its plant*). */
    showTitle?: string;
    /** The column head's box over the rows, ticking every one shown. */
    tickAllTitle?: string;
    scrollBox?: HTMLElement;
    /**
     * Its fold button on the search row, after what follows the search (the Devices window's, v0.9 E592, ruled B): the
     * head's row it had alone goes where it holds nothing else.
     */
    foldOnSearch?: boolean;
  } = $props();

  /** The rows as they're shown, folded groups' left out: the column head's box ticks them. */
  const shown = $derived(groups.filter((g) => g.tickable && !folded(g.key)).flatMap((g) => g.rows.filter((r) => r.tickable !== false).map((r) => r.key)));
  const ticked = (key: string) => groups.some((g) => g.rows.some((r) => r.key === key && r.ticked));
  const keys = $derived(groups.map((g) => g.key));
  const allFolded = $derived(keys.length > 0 && keys.every(folded));
</script>

<div class="plist compact" class:shrink3={thirdShrinks} style:--mark-col="{markWidth}px" style:--third-col="{thirdWidth}px">
  {#snippet foldAll()}
    <!-- As the Devices window's (v0.9 E137). -->
    <FoldAllButton expands={allFolded} disabled={!groups.length} onclick={() => onfoldall(keys, !allFolded)} />
  {/snippet}
  <!-- Its head (v0.9 E297, as E318's sketch): its actions, then its order and *Collapse all* at the right; none where its
       fold button is on the search row and it holds nothing else (v0.9 E592). -->
  {#if !foldOnSearch || head || tools || (sorts?.length && prefs && onsort)}
    <div class="bar">
      {#if head}{@render head()}{/if}
      <span class="grow"></span>
      {#if sorts?.length && prefs && onsort}<SortMenu options={sorts} sort={prefs.sort} desc={prefs.desc} onpick={onsort} />{/if}
      {#if tools}{@render tools()}{/if}
      {#if !foldOnSearch}{@render foldAll()}{/if}
    </div>
  {/if}
  {#if bars}{@render bars()}{/if}
  <!-- The search, and its filters as chips (v0.8 E348), each with how many. -->
  <div class="bar chips" role="group" aria-label="Show">
    <input type="search" {placeholder} bind:value={q} aria-label={placeholder.replace(/…$/, "")} />
    {#if find}{@render find()}{/if}
    {#if foldOnSearch}{@render foldAll()}{/if}
    {#each chips as c (c.key)}
      {#if c.br}<span class="brk" aria-hidden="true"></span>{/if}
      <button class="chip" class:on={filter === c.key} onclick={() => (filter = c.key)} title={c.title}>{c.label}</button>
    {/each}
  </div>
  {#if body}{@render body()}{:else}
  <div class="scroll" use:listKeys={{ editor, name }} bind:this={scrollBox}>
    {#if groups.length}
      <!-- Its columns named (v0.9 E318), where it's wide enough for a row to be one line; its box ticks every one shown.
           They stay while its groups are folded (v0.9 E475, ruled 16:56): the list doesn't jump as one opens. -->
      {@const allOn = shown.length > 0 && shown.every(ticked)}
      <div class="colhead">
        <input type="checkbox" class="tk" checked={allOn} indeterminate={!allOn && shown.some(ticked)} disabled={!shown.length} onchange={(e) => ontickall?.(shown, e.currentTarget.checked)} aria-label={tickAllTitle} title={shown.length ? tickAllTitle : "Open a group to tick its rows"} />
        {#if onheadsort}
          {#each columns as c, i (i)}
            {@const d = headSort?.col === i ? headSort.dir : 0}
            <button type="button" class="hsort" class:on={!!d} title={d === 1 ? `Sorted by ${c}, A to Z: again, Z to A` : d === -1 ? `Sorted by ${c}, Z to A: again, its own order` : `Sort by ${c}`} onclick={() => onheadsort(i)}>{c}<span class="hs">{d === 1 ? "▲" : d === -1 ? "▼" : "▲▼"}</span></button>
          {/each}
        {:else}
          {#each columns as c, i (i)}<span>{c}</span>{/each}
        {/if}
      </div>
    {/if}
    {#if empty}{@render empty()}{/if}
    {#each groups as g (g.key)}
      {@const gkeys = g.rows.filter((r) => r.tickable !== false).map((r) => r.key)}
      {@const gall = gkeys.length > 0 && gkeys.every(ticked)}
      <!-- A click anywhere on it folds it (v0.9 E307), lit on hover as one button; its box and its words do their own. -->
      <div
        class="ghead"
        class:picked={g.picked}
        class:dropin={drag?.over === g.key}
        role="button"
        tabindex="-1"
        aria-expanded={!folded(g.key)}
        title={folded(g.key) ? showTitle : "Fold it away"}
        onclick={onHead(() => onfold(g.key))}
        onkeydown={() => {}}
        draggable={!!drag && !!g.draggable}
        ondragstart={(e) => drag?.startHead(e, g)}
        ondragend={() => drag?.end()}
        ondragover={(e) => drag?.overHead(e, g)}
        ondragleave={() => drag?.leave(g.key)}
        ondrop={(e) => drag?.dropOnHead(e, g)}
      >
        <span class="fold" aria-hidden="true">{folded(g.key) ? "▸" : "▾"}</span>
        <!-- Its box ticks every row shown in it (v0.9 E325). -->
        {#if g.tickable}
          <input type="checkbox" class="gtk" checked={gall} indeterminate={!gall && gkeys.some(ticked)} disabled={!gkeys.length} onclick={(e) => e.stopPropagation()} onchange={(e) => ontickall?.(gkeys, e.currentTarget.checked)} title={g.tickTitle ?? "Tick every row in the group"} aria-label={g.tickLabel ?? g.tickTitle ?? "Tick every row in the group"} />
        {:else}
          <span class="notick"></span>
        {/if}
        {@render ghead?.(g)}
      </div>
      {#if !folded(g.key)}
        {#each g.rows as r (r.key)}
          <div
            class="row"
            class:picked={r.picked}
            class:ticked={r.ticked}
            class:dropat={drag?.over === r.key}
            data-plant={r.plant}
            role="button"
            tabindex="-1"
            onclick={(e) => onrow?.(e, r)}
            onkeydown={() => {}}
            draggable={!!drag}
            ondragstart={(e) => drag?.startRow(e, r)}
            ondragend={() => drag?.end()}
            ondragover={(e) => drag?.overRow(e, r, g)}
            ondragleave={() => drag?.leave(r.key)}
            ondrop={(e) => drag?.dropOnRow(e, r, g)}
          >
            <!-- Its tick box (v0.9 E325): as Ctrl and a click, it ticks or unticks it. -->
            {#if r.tickable !== false}<input type="checkbox" class="tk" tabindex="-1" checked={r.ticked} onclick={(e) => (e.stopPropagation(), ontick?.(r))} aria-label="Tick {r.tag}" />{/if}
            <!-- Its tag on one line, its words under it, and its third cell (v0.8 E348); Check's mark at its right. -->
            <span class="tag">{r.tag}{#if r.note}<span class="off" title={r.note.title}>{r.note.text}</span>{/if}</span>
            {#if r.mark}<span class="dot {r.mark.level}" title={r.mark.said}>{r.mark.text}</span>{/if}
            {#if r.whatState}
              <!-- Its description's state right of its words (v0.9 E620, E614, as on the board): its words cut short, never the pill. -->
              <span class="what hasstate" class:worked={r.whatWorked}><span class="wtext" title={r.whatTitle ?? ""}>{r.what || "–"}</span><span class="dstate {r.whatState.kind}" title={r.whatState.title}>{r.whatState.text}</span></span>
            {:else}
              <span class="what" class:worked={r.whatWorked} title={r.whatWorked ? `${r.whatTitle ?? ""}: inferred from its tag, not yet kept` : (r.whatTitle ?? "")}>{r.what || "–"}</span>
            {/if}
            <span class="third">{@render third?.(r)}</span>
          </div>
        {/each}
        {#if gfoot}{@render gfoot(g)}{/if}
      {/if}
    {/each}
  </div>
  {/if}
</div>

<style>
  /* Inferred from its tag, not yet kept (v0.9 E296, 18:56; *inferred* since v0.9 E620). */
  .what.worked {
    font-style: italic;
    color: var(--text-3);
  }
  /* Its words and their state (v0.9 E620, as on the board): the words cut short, the pill whole at their right. */
  .what.hasstate {
    display: flex;
    align-items: center;
    gap: 6px;
  }
  .what.hasstate .wtext {
    flex: 0 1 auto;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .dstate {
    flex: none;
    font-size: 10px;
    font-style: normal;
    line-height: 14px;
    padding: 0 6px;
    border: 1px solid var(--line-strong);
    border-radius: 7px;
    color: var(--text-2);
  }
  .dstate.inferred {
    color: var(--good);
    border-color: var(--good);
  }
  /* The plant that drives its pattern stands out (10:50): the AO badge's colours, bold. */
  .dstate.teaches {
    color: var(--violet);
    border-color: var(--violet);
    background: var(--violet-bg);
    font-weight: 600;
  }
  .dstate.manual {
    color: var(--text);
    border-color: var(--text);
  }
  .dstate.toreview,
  .dstate.toset {
    color: var(--warn);
    border-color: var(--warn);
  }
  .grow {
    flex: 1;
  }
  .plist {
    display: flex;
    flex-direction: column;
    min-height: 0;
    height: 100%;
  }
  .bar {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    align-items: center;
    padding: 8px 10px;
    border-bottom: 1px solid var(--line);
  }
  .bar :global(button) {
    white-space: nowrap;
  }
  .bar input[type="search"] {
    flex: 1 1 160px;
    min-width: 120px;
  }
  .scroll {
    background: color-mix(in srgb, var(--raised) 60%, var(--panel)); /* reads as one scroll area (v0.9 E46): a tint off its panel */
    overflow: auto;
    flex: 1;
  }
  .ghead {
    display: flex;
    align-items: center;
    gap: 6px;
    padding: 5px 10px;
    background: var(--raised);
    border-bottom: 1px solid var(--line);
    font-size: 13px;
    cursor: pointer;
    user-select: none;
  }
  /* Lit on hover as one button (v0.9 E307): the rows' hover over its own tint. */
  .ghead:hover {
    background-image: linear-gradient(var(--hover), var(--hover));
  }
  .ghead.picked {
    background: var(--picked);
  }
  /* A row dragged over it, or a heading (v0.9 E315): lit, as where it goes. */
  .ghead.dropin {
    background: var(--picked);
    box-shadow: inset 0 0 0 1px var(--accent);
  }
  .row.dropat {
    box-shadow: inset 0 2px 0 var(--accent);
  }
  .fold {
    width: 12px;
    color: var(--text);
    border: none;
    background: none;
    padding: 0;
    cursor: pointer;
    font-weight: 600;
  }
  .ghead .gtk {
    margin: 0;
  }
  /* Where a heading has no box (a strip's group), its place is kept. */
  .notick {
    flex: none;
    width: 13px;
  }
  /* A row (v0.8 E348): its tag on one line with Check's mark at the right, its words under it, its third cell under that.
     Never its text selected by a click or a Shift and a click (v0.9 E383, F33). */
  .row {
    position: relative;
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    gap: 1px 8px;
    padding: 6px 10px 6px 26px;
    border-bottom: 1px solid var(--line);
    cursor: pointer;
    font-size: 13px;
    user-select: none;
  }
  .row:hover {
    background: var(--hover);
  }
  .row.picked {
    background: var(--picked);
    box-shadow: inset 3px 0 0 var(--accent);
  }
  /* Its tick box in the row's left margin (v0.9 E325). */
  .row .tk {
    position: absolute;
    left: 7px;
    top: 8px;
    margin: 0;
  }
  .tag {
    font-weight: 600;
  }
  .tag .off {
    font-weight: normal;
    font-size: 12px;
    color: var(--text-3);
  }
  .what {
    grid-column: 1 / -1;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    color: var(--text-2);
    font-size: 12px;
  }
  .third {
    grid-column: 1 / -1;
    display: flex;
    flex-wrap: wrap;
    gap: 3px;
  }
  /* A third cell of words that's cut short in its column (Parts' device), rather than running past it. */
  .shrink3 .third {
    min-width: 0;
  }
  /* Always so since v0.9 E428 (once *Compact*, E318's): narrow, two lines a row, its tag, third cell and mark, then its
     words; wide enough, one line in columns, lined up row to row under their names. */
  .plist {
    container-type: inline-size;
  }
  .colhead {
    display: none;
  }
  .compact .row {
    grid-template-columns: minmax(0, 1fr) auto auto;
    align-items: center;
    gap: 0 8px;
    padding: 3px 10px 3px 26px;
  }
  .compact .row .tk {
    top: 4px;
  }
  .compact .row .tag {
    grid-column: 1;
    grid-row: 1;
  }
  .compact .row .third {
    grid-column: 2;
    grid-row: 1;
    flex-wrap: nowrap;
  }
  .compact .row .dot {
    grid-column: 3;
    grid-row: 1;
    align-self: center;
  }
  .compact .row .what {
    grid-column: 1 / -1;
    grid-row: 2;
  }
  @container (min-width: 560px) {
    /* Laid out as a row is, so its names sit over their columns; its box where the rows' are. */
    .compact .colhead {
      position: sticky;
      top: 0;
      z-index: 2;
      display: grid;
      grid-template-columns: minmax(120px, 26%) minmax(0, 1fr) var(--third-col, 128px) var(--mark-col, 20px);
      gap: 0 8px;
      align-items: center;
      padding: 4px 10px 4px 26px;
      font-size: 12px;
      color: var(--text-2);
      background: var(--panel);
      border-bottom: 1px solid var(--line);
    }
    /* A head that sorts (v0.9 E506): its name and its ▲▼, plain till it's the one sorted by. */
    .compact .colhead .hsort {
      display: flex;
      align-items: center;
      gap: 4px;
      padding: 0;
      border: none;
      background: none;
      font: inherit;
      color: inherit;
      text-align: left;
      cursor: pointer;
      min-width: 0;
    }
    .compact .colhead .hsort .hs {
      font-size: 9px;
      color: var(--text-3);
    }
    .compact .colhead .hsort.on .hs,
    .compact .colhead .hsort:hover .hs {
      color: var(--accent);
    }
    .compact .colhead .tk {
      position: absolute;
      left: 7px;
      top: 5px;
      margin: 0;
    }
    .compact .row {
      grid-template-columns: minmax(120px, 26%) minmax(0, 1fr) var(--third-col, 128px) var(--mark-col, 20px);
    }
    .compact .row .tag {
      grid-column: 1;
    }
    .compact .row .what {
      grid-column: 2;
      grid-row: 1;
      color: var(--text);
      font-size: 13px;
    }
    .compact .row .third {
      grid-column: 3;
    }
    .compact .row .dot {
      grid-column: 4;
      justify-self: end;
    }
  }
  /* Check's mark (v0.8 E348, R36): red an error, amber a warning, with how many; its column kept on every row. */
  .dot {
    align-self: start;
    min-width: 16px;
    height: 16px;
    border-radius: 8px;
    padding: 0 4px;
    font-size: 10px;
    line-height: 16px;
    text-align: center;
    color: var(--on-accent);
  }
  .dot.error {
    background: var(--error);
  }
  .dot.warning {
    background: var(--warn);
  }
  .chips {
    flex-wrap: wrap;
    gap: 4px;
  }
  /* A chip that starts a row of its own (v0.9 E470). */
  .brk {
    flex-basis: 100%;
    height: 0;
  }
  .chip {
    border-radius: 12px;
    padding: 1px 9px;
    font-size: 12px;
  }
  .chip.on {
    border-color: var(--accent);
    background: var(--picked);
    color: var(--accent);
  }
</style>
