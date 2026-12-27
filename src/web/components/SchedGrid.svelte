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
  /**
   * A schedule as the grid, read only (v0.9 E424, N11): E419's grid with its rows and columns as the table had them,
   * cells picked by a click and a drag, with Shift and Ctrl as a spreadsheet's, and Ctrl+C copying them as rows and
   * columns a spreadsheet pastes straight in, with their column heads. Nothing in it is edited: a schedule is read from
   * the drawing and Design.
   */
  import { Opened } from "../opened.svelte";
  import DataGrid, { type GCol, type GGroup, type GPick, type GRow } from "./DataGrid.svelte";
  import { gridFootKeys } from "../keys";

  let {
    cols,
    parts,
    label,
    empty,
    flash,
    swatch,
    strong,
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
  } = $props();

  const text = (v: unknown) => (v === undefined || v === null ? "" : String(v));
  /** A row's value for a column, by its key. */
  const valueOf = (r: object, k: string) => (r as Record<string, unknown>)[k];
  /** Each column as wide as its head or its longest cell, within reason. */
  const gcols = $derived<GCol[]>(
    cols.map(([k, h]) => {
      const longest = Math.max(h.length, ...parts.flatMap((p) => p.rows.map((r) => text(valueOf(r, k)).length)));
      return { key: k, label: h, w: Math.max(64, Math.min(420, 18 + longest * 7)) };
    }),
  );
  const groups = $derived<GGroup[]>(
    parts.map((p) => ({
      key: p.key,
      ...(p.head ? { head: p.head } : {}),
      folded: open.folded(p.key),
      rows: p.rows.map(
        (r, i): GRow => ({
          id: `${p.key}:${i}`,
          cells: Object.fromEntries(
            cols.map(([k]) => {
              const t = text(valueOf(r, k));
              return [k, { text: t, ...(strong?.(p.key, i) ? { strong: true } : {}), ...(swatch && swatch.col === k && t ? { swatch: swatch.code(t) } : {}) }];
            }),
          ),
        }),
      ),
    })),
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
  // Its keys along its foot, as every grid's (v0.9 E512, R41: `keys.ts`'s rows).
  const footKeys = gridFootKeys({ readonly: true });
  const rowCount = $derived(parts.reduce((a, p) => a + p.rows.length, 0));
</script>

{#if rowCount}
  <div class="sgrid">
    <!-- *Expand all* at its head (v0.9 E469, P24), where it has headings. -->
    {#if headed.length}<div class="sbar"><button class="small" onclick={() => open.all(headed, !open.allFolded(headed))} title="Open every heading, or fold them all away">{open.allFolded(headed) ? "Expand all" : "Collapse all"}</button></div>{/if}
    <DataGrid readonly {groups} cols={gcols} {label} copy={withHeads} onfold={fold} {footKeys} count="{rowCount} row{rowCount === 1 ? '' : 's'}" {flash} />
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
