<script lang="ts" module>
  /** A part of a schedule (v0.9 E424): its rows, under a heading where it has one (a cable over its cores). */
  export interface SchedPart {
    key: string;
    head?: { label: string; sub: string };
    /** Its rows, each read by the columns' keys. */
    rows: readonly object[];
  }
</script>

<script lang="ts">
  import FoldAllButton from "./FoldAllButton.svelte";
  /**
   * A schedule as the grid (v0.9 E424, N11), read from the drawing and Design. It's the same grid as Equipment's (30 Dec
   * 2026, 21:08): its first columns kept in sight, what repeats from the row above grey, an IO type's badge, *Go to it* on
   * its right-click. Ctrl+C copies the picked cells with their column heads. One can be set here where it's nobody else's to
   * work out (`edit`: a terminal's strip, 21:07), as a spreadsheet's cells are: typed, filled down, pasted, several at once.
   */
  import { Opened } from "../opened.svelte";
  import { landing, type PasteAt } from "../pastecells";
  import DataGrid, { type GChoices, type GCol, type GCell, type GGroup, type GPick, type GRow } from "./DataGrid.svelte";
  import { gridFootKeys } from "../keys";

  let {
    cols,
    parts,
    label,
    empty,
    flash,
    swatch,
    strong,
    freeze,
    repeats = [],
    badge,
    rank,
    idOf,
    go,
    edit,
  }: {
    /** Its columns, each its key in a row and its head. */
    cols: readonly (readonly [string, string])[];
    parts: SchedPart[];
    label: string;
    /** What it says with no rows. */
    empty: string;
    flash?: (said: string) => void;
    /** A column whose cells start with a wire colour's swatch, from each row's value. */
    swatch?: { col: string; code: (v: string) => string };
    /** A row in bold (a section's total), by its part and index. */
    strong?: (part: string, i: number) => boolean;
    /** The last of the columns kept in sight as it's scrolled sideways. */
    freeze?: string;
    /** Columns whose cells are grey where they say what the row above does: a plant's on its later rows. */
    repeats?: readonly string[];
    /** The column with an IO type, in its colour. */
    badge?: string;
    /** A value's place where a column has an order of its own (the systems'). */
    rank?: (col: string, text: string) => number | undefined;
    /** What a row's of, its id: kept as the rows change, so what's picked stays picked. */
    idOf?: (part: string, i: number) => string;
    /** Where a row's own thing is, gone to from its ↗ in this column, or its right-click. */
    go?: { col: string; says: string; run: (id: string) => void; /** Whether a row has somewhere to go; unset, each has. */ can?: (id: string) => boolean };
    /** What's set here, by column: its list, and all of a change at once. Any other cell says whose it is. */
    edit?: { cols: readonly string[]; choices?: (id: string, col: string) => GChoices | undefined; set: (sets: { id: string; col: string; value: string }[]) => void; undo: () => void; redo: () => void; others: Record<string, { says: string; acts?: { label: string; run: (id: string) => void }[] }> };
  } = $props();

  const text = (v: unknown) => (v === undefined || v === null ? "" : String(v));
  /** A row's value for a column, by its key. */
  const valueOf = (r: object, k: string) => (r as Record<string, unknown>)[k];
  /** Each column as wide as its head or its longest cell, within reason. */
  const gcols = $derived<GCol[]>(
    cols.map(([k, h]) => {
      const longest = Math.max(h.length, ...parts.flatMap((p) => p.rows.map((r) => text(valueOf(r, k)).length)));
      return { key: k, label: h, w: Math.max(64, Math.min(420, 18 + longest * 7)), ...(edit?.cols.includes(k) && edit.choices ? { drop: true } : {}) };
    }),
  );
  const cellOf = (p: SchedPart, r: object, i: number, k: string, id: string): GCell => {
    const t = text(valueOf(r, k));
    const same = i > 0 && repeats.includes(k) && !!t && repeats.slice(0, repeats.indexOf(k) + 1).every((c) => text(valueOf(p.rows[i - 1]!, c)) === text(valueOf(r, c)));
    const whose = edit?.others[k];
    return {
      text: t,
      ...(strong?.(p.key, i) || (freeze === k && repeats.includes(k) && !same && t) ? { strong: true } : {}),
      ...(same ? { grey: true } : {}),
      ...(swatch && swatch.col === k && t ? { swatch: swatch.code(t) } : {}),
      ...(badge === k && t ? { badge: t } : {}),
      ...(go?.col === k && (go.can?.(id) ?? true) ? { go: go.says } : {}),
      ...(whose ? { lock: { says: whose.says, acts: (whose.acts ?? []).map((a) => ({ label: a.label, run: () => a.run(id) })) } } : {}),
    };
  };
  /** What a row's one of several of (E885): what its first columns say, where they repeat from row to row. */
  const ofOf = (p: SchedPart, r: object): string | undefined => {
    const keys = freeze && repeats.includes(freeze) ? repeats.slice(0, repeats.indexOf(freeze) + 1) : [];
    return keys.length && text(valueOf(r, freeze!)) ? [p.key, ...keys.map((k) => text(valueOf(r, k)))].join("|") : undefined;
  };
  /** Its rows' order kept once one's been set here, so they don't move under the hand: its own again as it's next opened. */
  let kept: string[] = $state([]);
  const groups = $derived<GGroup[]>(
    parts.map((p) => {
      const rows = p.rows.map((r, i): GRow => {
        const id = idOf?.(p.key, i) ?? `${p.key}:${i}`;
        const of = ofOf(p, r);
        return { id, ...(of ? { of } : {}), cells: Object.fromEntries(cols.map(([k]) => [k, cellOf(p, r, i, k, id)])) };
      });
      const at = new Map(kept.map((id, i) => [id, i]));
      return { key: p.key, ...(p.head ? { head: p.head } : {}), folded: open.folded(p.key), rows: kept.length ? [...rows].sort((a, b) => (at.get(a.id) ?? 1e9) - (at.get(b.id) ?? 1e9)) : rows };
    }),
  );
  /** Its headings opened (v0.9 E469, P24): each folded as the schedule opens, its count showing. */
  const open = new Opened();
  const fold = open.toggle;
  const headed = $derived(parts.filter((p) => !!p.head).map((p) => p.key));
  /** A copy: the picked columns' heads, then the picked cells, a tab between, a line a row (what a spreadsheet pastes). */
  const withHeads = (p: GPick) => {
    const heads = p.cols.map((c) => gcols.find((g) => g.key === c)?.label ?? c);
    const clean = (t: string) => t.replace(/[\t\n]/g, " ");
    return [heads.map(clean).join("\t"), ...p.rows.map((x) => p.cols.map((c) => clean(x.row.cells[c]?.text ?? "")).join("\t"))].join("\n");
  };

  const editable = (_: GRow, c: string) => !!edit?.cols.includes(c);
  function set(sets: { row: GRow; col: string; value: string }[]) {
    const mine = sets.filter((s) => editable(s.row, s.col) && s.value !== s.row.cells[s.col]?.text);
    if (!mine.length || !edit) return;
    if (!kept.length) kept = groups.flatMap((g) => g.rows.map((r) => r.id));
    edit.set(mine.map((s) => ({ id: s.row.id, col: s.col, value: s.value })));
  }
  function onpaste(_words: string, at: PasteAt) {
    const { sets, same } = landing(at);
    if (!sets.length && same) return;
    if (!sets.some((s) => editable(s.row, s.col))) return flash?.(`${gcols.find((c) => c.key === at.col)?.label} isn't set here: ${edit!.cols.map((k) => gcols.find((c) => c.key === k)?.label).join(" and ")} is`);
    set(sets);
  }
  // Its keys along its foot, as every grid's (v0.9 E512, R41: `keys.ts`'s rows).
  const footKeys = $derived(gridFootKeys({ readonly: !edit }));
  const rowCount = $derived(parts.reduce((a, p) => a + p.rows.length, 0));
</script>

{#if rowCount}
  <div class="sgrid">
    <!-- *Expand all* at its head (v0.9 E469, P24), where it has headings. -->
    {#if headed.length}<div class="sbar"><FoldAllButton expands={open.allFolded(headed)} onclick={() => open.all(headed, !open.allFolded(headed))} /></div>{/if}
    <DataGrid
      readonly={!edit}
      {groups}
      cols={gcols}
      {label}
      store="sched.{label}"
      {...freeze ? { freeze } : {}}
      {...rank ? { rank } : {}}
      {...edit ? {} : { copy: withHeads }}
      onfold={fold}
      ongo={(row) => go?.run(row.id)}
      {editable}
      choices={(row, c) => (editable(row, c) ? edit?.choices?.(row.id, c) : undefined)}
      oncommit={(row, c, value) => (set([{ row, col: c, value }]), row.id)}
      oncommitmany={(rows, c, value) => set(rows.map((row) => ({ row, col: c, value })))}
      {...edit ? { onsetmany: set, onpaste, undo: edit.undo, redo: edit.redo } : {}}
      {footKeys}
      count="{rowCount} row{rowCount === 1 ? '' : 's'}"
      {flash} />
  </div>
{:else}
  <p class="hint empty">{empty}</p>
{/if}

<style>
  /* Its own height, the page's head and words above it in sight: the grid scrolls inside it, its heads kept. */
  .sgrid {
    display: flex;
    flex-direction: column;
    height: min(640px, calc(100vh - 330px));
    min-height: 240px;
    border: 1px solid var(--line);
    border-radius: 6px;
    overflow: hidden;
  }
  /* In a window with a size of its own, or a tile, it takes the room that's left and no more (v0.9 E887). */
  :global(.window.sized) .sgrid,
  :global(.docked) .sgrid {
    flex: 1 1 0;
    height: auto;
    min-height: 200px;
  }
  /* Its head (v0.9 E469): *Expand all* at its right. */
  .sbar {
    display: flex;
    justify-content: flex-end;
    padding: 4px 8px;
    border-bottom: 1px solid var(--line);
    background: var(--raised);
  }
  .empty {
    padding: 10px 2px;
  }
</style>
