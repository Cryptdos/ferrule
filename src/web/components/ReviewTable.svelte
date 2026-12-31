<script lang="ts">
  /**
   * A review before anything goes in (v0.9 E422; on the grid since E767, 30 Dec 2026, 16:11): a sheet's rows, or a
   * paste's, against the project. A row ticked is taken; what each does is said beside its tick, never off the side; a
   * cell that isn't right is flagged at the cell, as it is in Equipment, and one that changes has a dot with what it was.
   * The chips show one kind at a time. A cell's edited in place: the row's reviewed again, the file left as it is.
   * Nothing here changes the project: the caller takes what's ticked, as one undo.
   */
  import { KIND_WORDS, type Decision, type RowKind } from "../../core/review";
  import DataGrid, { type GCell, type GChoices, type GCol, type GPick, type GRow } from "./DataGrid.svelte";
  import type { MenuItem } from "./ContextMenu.svelte";

  export interface RvRow {
    id: string;
    line?: number;
    kind: RowKind;
    what: string;
    cells: Record<string, string>;
    /** What each changed cell was, and what's wrong with a cell. */
    was?: Partial<Record<string, string>>;
    bad?: Partial<Record<string, { says: string; meant?: string }>>;
    fixes?: { label: string; col: string; value: string }[];
    from?: string;
  }
  let {
    rows,
    cols: given,
    decide,
    store,
    examples = 0,
    choices,
    left = "They can be taken as they are: each value's kept as typed and flagged in the grid, to put right there",
    ondecide,
    onedit,
    onnew,
  }: {
    rows: RvRow[];
    cols: GCol[];
    decide: (r: RvRow) => Decision;
    store: string;
    examples?: number;
    /** What a cell can be set to, by its row. */
    choices?: (r: RvRow, col: string) => GChoices | undefined;
    /** What becomes of a wrong value taken as it is. */
    left?: string;
    ondecide: (ids: string[], d: Decision) => void;
    onedit: (sets: { id: string; col: string; value: string }[]) => void;
    /** A rename taken as new plant instead. */
    onnew?: (id: string) => void;
  } = $props();

  const KINDS: RowKind[] = ["add", "change", "rename", "problem", "gone", "same"];
  let chip: RowKind | "flagged" | "" = $state("");
  const counts = $derived(Object.fromEntries(KINDS.map((k) => [k, rows.filter((r) => r.kind === k).length])) as Record<RowKind, number>);
  const isFlagged = (r: RvRow) => r.kind !== "problem" && !!r.bad && Object.keys(r.bad).length > 0;
  const flagged = $derived(rows.filter(isFlagged).length);
  // The same aren't shown till they're asked for: there's nothing to do with them.
  const shown = $derived(rows.filter((r) => (chip === "flagged" ? isFlagged(r) : chip ? r.kind === chip : r.kind !== "same")));
  const byId = $derived(new Map(rows.map((r) => [r.id, r])));
  const cant = (r: RvRow) => r.kind === "problem" || r.kind === "same";
  /** What a row left out, or taken out, does: said as it's ticked. */
  const does = (r: RvRow) => (r.kind === "gone" ? (decide(r) === "take" ? "Taken out of the project" : "Stays: it's not in the sheet") : r.what);
  const cols = $derived<GCol[]>([{ key: "take", label: "Take", w: 56 }, { key: "is", label: "It's", w: 96, drop: true }, { key: "what", label: "What it does", w: 260 }, ...given]);
  function cell(r: RvRow, c: GCol): GCell {
    const text = r.cells[c.key] ?? "";
    const wrong = r.bad?.[c.key] ?? fixOf(r, c.key);
    if (wrong) return { text, wrong };
    if (r.was && c.key in r.was) return { text, strong: true, dot: { level: "differs", title: r.was[c.key] ? `Was ${r.was[c.key]}` : "Was empty" } };
    return { text, ...(c.key === "type" && text ? { badge: text } : {}), ...(r.kind === "same" || r.kind === "gone" ? { grey: true } : {}) };
  }
  /** A network sheet's own fixes, at their cell. */
  const fixOf = (r: RvRow, col: string) => {
    const f = r.kind === "rename" ? undefined : r.fixes?.find((x) => x.col === col);
    return f ? { says: r.what, meant: f.value } : undefined;
  };
  const groups = $derived([
    {
      key: "",
      rows: shown.map(
        (r): GRow => ({
          id: r.id,
          ...(r.line !== undefined ? { n: r.line } : {}),
          cells: {
            take: cant(r) ? { text: "", dead: true } : { text: decide(r) === "take" ? "Yes" : "No", tick: decide(r) === "take" },
            is: { text: KIND_WORDS[r.kind], chip: { text: KIND_WORDS[r.kind], kind: `rv-${r.kind}` } },
            what: { text: does(r), title: does(r), ...(r.kind === "problem" ? {} : { grey: r.kind === "same" }) },
            ...Object.fromEntries(given.map((c) => [c.key, cell(r, c)])),
          },
        }),
      ),
    },
  ]);
  const editable = (row: GRow, c: string) => {
    const r = byId.get(row.id);
    if (!r) return false;
    if (c === "take") return !cant(r);
    if (c === "is") return r.kind === "rename" && !!onnew;
    return c !== "what" && r.kind !== "gone";
  };
  const set = (ids: string[], c: string, value: string) => {
    if (c === "take") return ondecide(ids, value === "Yes" ? "take" : "skip");
    if (c === "is") return value === "Add" ? ids.forEach((id) => onnew?.(id)) : undefined;
    onedit(ids.map((id) => ({ id, col: c, value })));
  };
  const all = (d: Decision) => ondecide(shown.filter((r) => !cant(r)).map((r) => r.id), d);
  const can = $derived(shown.filter((r) => !cant(r)));
  function menuItems(p: GPick): MenuItem[] {
    const ids = p.rows.map((x) => x.row.id);
    const rs = ids.map((id) => byId.get(id)).filter((r): r is RvRow => !!r && !cant(r));
    const renames = rs.filter((r) => r.kind === "rename");
    return [
      { label: `Take ${rs.length === 1 ? "it" : `the ${rs.length}`}`, off: !rs.length, run: () => ondecide(rs.map((r) => r.id), "take") },
      { label: `Leave ${rs.length === 1 ? "it" : `the ${rs.length}`} out`, off: !rs.length, run: () => ondecide(rs.map((r) => r.id), "skip") },
      ...(renames.length && onnew ? [{ label: "Add as new plant, not a rename", run: () => renames.forEach((r) => onnew(r.id)) }] : []),
    ];
  }
</script>

<div class="rv">
  <div class="chips">
    <button class="chip" class:on={chip === ""} onclick={() => (chip = "")}>All {rows.length}</button>
    {#each KINDS as k (k)}
      {#if counts[k]}<button class="chip rv-{k}" class:on={chip === k} onclick={() => (chip = chip === k ? "" : k)}>{KIND_WORDS[k]} {counts[k]}</button>{/if}
    {/each}
    {#if flagged}<button class="chip warnt" class:on={chip === "flagged"} title={left} onclick={() => (chip = chip === "flagged" ? "" : "flagged")}>With a value to put right {flagged}</button>{/if}
    {#if examples}<span class="said">{examples} example row{examples === 1 ? "" : "s"} left out: their tags start #</span>{/if}
    <span class="grow"></span>
    <button class="small" disabled={!can.length} onclick={() => all("take")}>Tick all shown</button>
    <button class="small" disabled={!can.length} onclick={() => all("skip")}>Untick all</button>
  </div>
  <div class="tablebox">
    {#if shown.length}
      <DataGrid
        {groups}
        {cols}
        {store}
        label="The review"
        freeze="is"
        {editable}
        choices={(row, c) => {
          const r = byId.get(row.id);
          if (!r) return undefined;
          return c === "is" ? { strict: true, list: [{ text: "Rename", says: `${r.from} becomes ${r.cells.tag}` }, { text: "Add", says: `${r.from} stays, ${r.cells.tag} is new` }] } : choices?.(r, c);
        }}
        oncommit={(row, c, v) => set([row.id], c, v)}
        oncommitmany={(rs, c, v) => set(rs.map((r) => r.id), c, v)}
        onsetmany={(sets) => onedit(sets.filter((s) => s.col !== "take" && s.col !== "is" && s.col !== "what").map((s) => ({ id: s.row.id, col: s.col, value: s.value })))}
        onuse={(row, c, meant) => onedit([{ id: row.id, col: c, value: meant }])}
        {menuItems}
        count="{shown.length} of {rows.length} rows"
      />
    {:else}
      <p class="none">{counts.same ? `Nothing to change: all ${counts.same} are the same as the project's.` : "No rows."} {#if counts.same}<button class="link" onclick={() => (chip = "same")}>Show them</button>{/if}</p>
    {/if}
  </div>
</div>

<style>
  .rv {
    display: flex;
    flex-direction: column;
    gap: 8px;
    min-width: 0;
    min-height: 0;
    flex: 1;
  }
  .chips {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 6px;
    font-size: 12px;
  }
  .chip {
    border-radius: 12px;
    padding: 1px 10px;
    font-size: 12px;
  }
  .chip.rv-add {
    color: var(--good);
  }
  .chip.rv-change,
  .chip.rv-rename {
    color: var(--accent);
  }
  .chip.rv-problem {
    color: var(--error);
  }
  .chip.on {
    background: var(--picked);
    border-color: var(--accent);
  }
  .said {
    color: var(--text-2);
  }
  .chip.warnt {
    color: var(--warn);
  }
  .grow {
    flex: 1;
  }
  .tablebox {
    flex: 1;
    min-width: 0;
    min-height: 0;
    display: flex;
    flex-direction: column;
    border: 1px solid var(--line);
    border-radius: 5px;
    overflow: hidden;
  }
  .none {
    margin: 0;
    padding: 24px;
    text-align: center;
    color: var(--text-2);
    font-size: 13px;
  }
  .link {
    border: none;
    background: none;
    padding: 0;
    color: var(--accent);
    cursor: pointer;
  }
</style>
