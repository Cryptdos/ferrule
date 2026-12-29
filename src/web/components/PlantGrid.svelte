<script lang="ts">
  /**
   * Plant as a grid (v0.9 E419, N1's board 1 as redrawn; ruled 22 Dec 2026 20:11, 23 Dec 18:38 to 18:45): Equipment's
   * *Grid*, a view of its own led by the data, for setting up, on the one grid (`DataGrid`, §2a). **One row a point,** a
   * plant's tag and description repeated grey on its other rows; each cell's value, choices and checks are the plant's
   * (`plantgrid.ts`): its drop-down filtered by its row, a wrong value kept as typed and flagged with what's meant (*Use
   * it*), Check counting it. Grouped by system or not; the empty row at a group's foot takes a point on the plant above
   * or a new plant's tag. Ctrl+C copies the cells picked (across groups, with their *System*); Ctrl+V reads a
   * spreadsheet's lines into the import's review (E422), nothing going in till it's taken; Ctrl+D opens Duplicate ×n on
   * the picked rows' plant. Each change is one undo.
   */
  import type { PlantItem } from "../../core/model";
  import { plantLabel } from "../../core/model";
  import { PANEL_GROUP, PLANT_COLS, addFromEmpty, cellOf, copyRows, meantWord, optionsOf, pasteRows, rowsOfPlant, setCell, termSets, type PCol, type PRow } from "../../core/plantgrid";
  import { fits, followAgainAll, keepDescription, patternOf } from "../../core/descfromtag";
  import { aType } from "../../core/points";
  import type { RawRow } from "../../core/review";
  import { gridFootKeys } from "../keys";
  import type { Editor } from "../editor.svelte";
  import DataGrid, { type GCell, type GChoices, type GGroup, type GPick, type GRow } from "./DataGrid.svelte";
  import PointFly from "./PointFly.svelte";
  import PasteReview from "./PasteReview.svelte";

  type G = { key: string; label: string; system: string; plant: PlantItem[] };
  let {
    editor,
    groups,
    grouped,
    cols,
    folded,
    onfold,
    onopen,
  }: {
    editor: Editor;
    /** The plant shown, filtered and sorted: a group a system, or one group of them all where it isn't grouped. */
    groups: G[];
    grouped: boolean;
    /** The columns shown (*Columns ▾*), *System* not among them where it's grouped by. */
    cols: PCol[];
    folded: (key: string) => boolean;
    onfold: (key: string) => void;
    /** A plant's page opened from its tag's ↗ (v0.9 E472): Equipment's *List*, that plant picked. */
    onopen?: (plantId: string) => void;
  } = $props();

  const plantOf = (id: string) => editor.project.plant.find((p) => p.id === id);
  /** Each grid row's plant row, by its id. */
  const prows = $derived(new Map(groups.flatMap((g) => g.plant.flatMap(rowsOfPlant)).map((r) => [r.id, r])));
  const prow = (row: GRow) => prows.get(row.id)!;

  /** A plant row's cells, every column (so a copy carries *System* where it's hidden), and Check's mark at its end. */
  function gridRow(r: PRow, n: number): GRow {
    const cells: Record<string, GCell> = {};
    for (const c of PLANT_COLS) {
      const x = cellOf(editor.project, r, c.key);
      cells[c.key] = {
        text: x.text,
        ...(x.grey ? { grey: true } : {}),
        ...(x.worked ? { worked: true } : {}),
        // Its tag a link to its page (v0.9 E472, ruled 17:02, on mock-up 14): on its first row, as its tag's bold there.
        ...(r.first && c.key === "tag" ? { strong: true, ...(onopen ? { go: "Open its page" } : {}) } : {}),
        ...(x.wrong ? { wrong: { ...x.wrong, ...(x.wrong.meant ? { meantWord: meantWord(x.text, x.wrong.meant) } : {}) } } : {}),
        ...(c.key === "type" ? { badge: x.text } : {}),
      };
    }
    const w = PLANT_COLS.filter((c) => cells[c.key]!.wrong).length;
    return { id: r.id, n, cells, ...(w ? { mark: { level: "warning" as const, n: w, title: `${w} value${w === 1 ? "" : "s"} kept as typed: Check counts ${w === 1 ? "it" : "them"}` } } : {}) };
  }
  const gridGroups: GGroup[] = $derived.by(() => {
    let n = 0;
    return groups.map((g) => {
      const rows = g.plant.flatMap(rowsOfPlant);
      const shut = grouped && folded(g.key);
      const above = rows[rows.length - 1];
      const tag = above ? plantLabel(plantOf(above.plant)!) : "";
      const points = rows.filter((r) => r.point).length;
      return {
        key: g.key,
        ...(grouped ? { head: { label: g.label, sub: `${g.plant.length} plant · ${points} point${points === 1 ? "" : "s"}` }, folded: shut } : {}),
        rows: shut ? [] : rows.map((r) => gridRow(r, ++n)),
        // The empty row at its foot (18:38): a point on the plant above, or a new plant's tag; never copied.
        empty: { hint: `+ ${above ? `a point on ${tag} · or a new plant` : "a new plant"}: type its tag here`, cols: { tag: "a new plant's tag", ...(above ? { point: `a point on ${tag}` } : {}) } },
      };
    });
  });
  const gridCols = $derived(cols.map((c) => PLANT_COLS.find((x) => x.key === c)!));

  /** Whether a cell takes an edit: a point's columns only where it has a point; *System* not the panel's; *IO type* not a comms row's. */
  function editable(row: GRow, c: string): boolean {
    const r = prow(row);
    const p = r && plantOf(r.plant);
    if (!p) return false;
    const col = c as PCol;
    if (col === "system") return !p.inPanel;
    if (col === "type" && row.cells.type?.text === "COMMS") return false;
    if (col === "network") return optionsOf(editor.project, r, "network").length > 0 || !!row.cells.network?.text;
    if (col === "tag" || col === "description" || col === "point" || col === "device") return true;
    return !!r.point;
  }
  function choices(row: GRow, c: string): GChoices | undefined {
    const r = prow(row);
    if (!r) return undefined;
    if (c === "terminals") {
      const q = plantOf(r.plant)?.points?.find((x) => x.name === r.point);
      if (!q) return undefined;
      const type = row.cells.type?.text;
      const kind = row.cells.kind?.text;
      return {
        // Its article by its type (v0.9 E471): *a PWR*, *an AI* (it read *an PWR*).
        head: `Terminals · the sets for ${type ? aType(type) : "it"}${kind ? `, ${kind.toLowerCase()}` : ""}`,
        list: termSets(q.form),
        // *Set up its terminals…* at its foot (18:38), opening the point's fly-out over the grid.
        extra: { text: "Set up its terminals…", says: "its fly-out", run: () => r.point && ((editor.pointTab = "setup"), (fly = { plant: r.plant, point: r.point })) },
      };
    }
    const list = optionsOf(editor.project, r, c as PCol).map((t) => ({ text: t, ...(t === "" ? { says: "none" } : {}) }));
    return list.length ? { list } : undefined;
  }
  function oncommit(row: GRow, c: string, value: string): string | void {
    const r = { ...prow(row) };
    const col = c as PCol;
    const was = cellOf(editor.project, r, col);
    if (value !== was.text || was.wrong) {
      if (editor.apply((p) => setCell(p, r, col, value))) return `${r.plant}:${col === "point" ? value.trim() || (r.point ?? "") : (r.point ?? "")}`;
    } else if (col === "description" && was.worked) editor.apply((p) => keepDescription(p, r.plant));
  }
  /**
   * The right-click's own (v0.9 E629, 12:01): the manual descriptions picked following their patterns again at once, each
   * where its layout has a pattern its tag fits, the plants that teach left as they are. One undo.
   */
  function menuItems(pick: GPick) {
    const ids = [...new Set(pick.rows.map((x) => prow(x.row)?.plant).filter((x): x is string => !!x))];
    const can = editor.project.plant.filter((p) => ids.includes(p.id) && !p.module && !p.descByTag && !!p.description).filter((p) => {
      const pat = patternOf(editor.project, p.tag);
      return !!pat && pat.from !== p.id && fits(pat, p.tag);
    });
    if (!can.length) return [];
    return [
      {
        label: "Follow their patterns again",
        title: `The manual descriptions picked (${can.length}) inferred from their patterns again, the plants that teach left as they are. One undo`,
        run: () => {
          let n = 0;
          if (editor.apply((p) => void (n = followAgainAll(p, can.map((x) => x.id))))) editor.flash(`${n} follow${n === 1 ? "s" : ""} ${n === 1 ? "its pattern" : "their patterns"} again`);
        },
      },
    ];
  }
  /** Several cells set at once, each its own value (a replace, a fill, a clear: v0.9 E509, E504, E528): one undo. */
  function onsetmany(sets: { row: GRow; col: string; value: string }[]) {
    editor.apply((p) => {
      for (const x of sets) setCell(p, prow(x.row), x.col as PCol, x.value);
    });
  }
  function onempty(gg: GGroup, c: string, value: string): string | void {
    const g = groups.find((x) => x.key === gg.key);
    if (!g) return;
    let made: string | undefined;
    const at = { system: g.system, rows: g.plant.flatMap(rowsOfPlant) };
    if (editor.apply((p) => void (made = addFromEmpty(p, at, c as PCol, value)))) return made;
  }
  function onuse(row: GRow, c: string, meant: string) {
    const r = { ...prow(row) };
    editor.apply((p) => setCell(p, r, c as PCol, meant));
  }
  /** A copy as a spreadsheet's lines (18:38): across groups, with their *System* first; headings and empty rows never. */
  function copy(pick: GPick): string {
    const across = grouped && new Set(pick.rows.map((x) => x.group.key)).size > 1;
    const cs = pick.cols as PCol[];
    return copyRows(editor.project, pick.rows.map((x) => prow(x.row)), across && !cs.includes("system") ? ["system", ...cs] : cs);
  }
  /** A paste (18:38): read into the import's review first, nothing in till it's taken. */
  let paste = $state<{ raw: RawRow[]; where: string } | null>(null);
  function onpaste(text: string, at: { row?: GRow; group: GGroup; col: string }) {
    const g = groups.find((x) => x.key === at.group.key);
    if (!g) return;
    const rows = (grouped ? g.plant : groups.flatMap((x) => x.plant)).flatMap(rowsOfPlant);
    const row = at.row ? rows.findIndex((r) => r.id === at.row!.id) : rows.length;
    const raw = pasteRows(editor.project, text, { row: row < 0 ? rows.length : row, col: at.col as PCol }, rows, cols, g.system === PANEL_GROUP ? "" : g.system);
    if (raw.length) paste = { raw, where: grouped ? g.label : "the plant" };
  }
  function onduplicate(rows: GRow[]) {
    // Duplicate ×n on the picked rows' plant (18:38), as Ctrl+D copies in Panel.
    editor.duplicateOf = [...new Set(rows.map((r) => prow(r).plant))];
    editor.open.designDuplicate = true;
  }

  /** *Set up its terminals…* (18:38): the point's fly-out over the grid, at its *Terminals*. */
  let fly = $state<{ plant: string; point: string } | null>(null);
  const flyPlant = $derived(fly ? plantOf(fly.plant) : undefined);
  const flyPoint = $derived(fly && flyPlant ? flyPlant.points?.find((q) => q.name === fly!.point) : undefined);

  const total = $derived({ plant: groups.reduce((a, g) => a + g.plant.length, 0), points: groups.reduce((a, g) => a + g.plant.reduce((b, p) => b + (p.points?.length ?? 0), 0), 0), systems: (editor.project.systems ?? []).length });
  /** Its keys along its foot (18:45), brief: `keys.ts`'s rows (R41). */
  // Its keys along its foot, as every grid's (v0.9 E512, R41: `keys.ts`'s rows).
  const footKeys = gridFootKeys({ duplicate: true });
</script>

<DataGrid
  groups={gridGroups}
  cols={gridCols}
  label="Plant as a grid"
  {editable}
  {choices}
  {oncommit}
  {onempty}
  {onuse}
  {onfold}
  {copy}
  {onpaste}
  {onduplicate}
  ongo={(row) => onopen?.(prow(row).plant)}
  {footKeys}
  count="{total.plant} plant · {total.points} point{total.points === 1 ? '' : 's'} · {total.systems} system{total.systems === 1 ? '' : 's'}"
  flash={(s) => editor.flash(s)}
  undo={() => editor.undo()}
  redo={() => editor.redo()}
  {onsetmany}
  {menuItems}
>
  {#snippet aside()}
    {#if fly && flyPlant && flyPoint}
      <PointFly {editor} plant={flyPlant} point={flyPoint} step="terms" onclose={() => (fly = null)} />
    {/if}
  {/snippet}
</DataGrid>
{#if paste}
  <PasteReview {editor} raw={paste.raw} where={paste.where} onclose={() => (paste = null)} />
{/if}
