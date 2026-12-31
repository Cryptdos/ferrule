<script lang="ts">
  /**
   * The panel's data and build notes as one grid (v0.9 E537, as drafted; on DataGrid, v0.9 E512): a row each, its name,
   * its one value and two ticks, *Build notes* and *Panel data*, each saying which table on a sheet shows it, so the two
   * never say different things (two pages before, each its own values, v0.9 E14). A value is set whether it's ticked or
   * not (v0.9 E489). The rows that are the panel's own settings (v0.9 E457, E488) set the panel in their value: the
   * Enclosure's size in its Values window (v0.9 E568: *Width*, *Height* and *Depth*, shown *800 × 1000 × 300 mm*), the
   * rest picked from their lists, the stand-off's figure typed. A row of your own: *+ Row*, or its name typed in the empty row at the foot; moved up and down, and deleted, from
   * the head's buttons or the right-click menu. Each change is one undo.
   */
  import { addPanelDataRow, movePanelDataRow, type PanelDataRow } from "../../core/annotations";
  import { LOCK_KEYS } from "../../core/doorlock";
  import { setPanelData } from "../../core/ops";
  import { panelRows } from "../../core/panelrows";
  import { ENCLOSURE_ROW, enclosureFields, PANEL_COLS, panelEditValue, panelValueChoices, panelValueText, panelValueTitle, setEnclosureSize, setPanelCell, type PanelCol } from "../../core/panelgrid";
  import type { Project } from "../../core/model";
  import { gridFootKeys } from "../keys";
  import type { Editor } from "../editor.svelte";
  import { landing, linesOf, type PasteAt } from "../pastecells";
  import DataGrid, { type GCell, type GChoices, type GGroup, type GPick, type GRow } from "./DataGrid.svelte";

  let { editor }: { editor: Editor } = $props();

  let grid: ReturnType<typeof DataGrid> | undefined = $state();
  const rows = $derived(panelRows(editor.project));
  const byKey = $derived(new Map(rows.map((r) => [r.key, r])));
  const TICK_TITLE: Record<"build" | "panel", string> = {
    build: "Ticked, a Build notes table on a sheet shows this row; unticked, it keeps its value and isn't printed there",
    panel: "Ticked, a Panel data table on a sheet shows this row; unticked, it keeps its value and isn't printed there",
  };

  function valueCell(r: PanelDataRow): GCell {
    const text = panelValueText(editor.project, r);
    // What it says on hover is its control's, as each said it (v0.9 E457, E488, E191, E190).
    const title = panelValueTitle(editor.project, r);
    // Its example stands in it where nothing's typed (v0.8 E150), and is never its value: not copied, found or sorted by.
    if (!text && !r.setting) return { text: "", ...(r.example ? { ghost: r.example } : {}), ...(title ? { title } : {}) };
    // The Enclosure's size a value of three (v0.9 E568): set in its Values window, saved back as one change.
    const size = r.setting === "enclosure" ? enclosureFields(editor.project) : undefined;
    if (size) return { text, ...(title ? { title } : {}), fields: { ...size, save: (v) => void editor.apply((p: Project) => setEnclosureSize(p, v)) } };
    return { text, editValue: panelEditValue(editor.project, r), ...(title ? { title } : {}) };
  }
  function gridRow(r: PanelDataRow, n: number): GRow {
    return {
      id: r.key,
      n,
      cells: {
        // The Enclosure's row says what its value's made of (v0.9 E568); a sheet's table prints it *Enclosure*.
        name: r.own ? { text: r.name || "Its name", grey: !r.name, editValue: r.name, title: "A row of your own: its name typed" } : r.setting === "enclosure" ? { text: ENCLOSURE_ROW, title: `Its width, height and depth, set in its Values window; a sheet's table prints it ${r.name}` } : { text: r.name },
        value: valueCell(r),
        build: { text: r.build ? "Yes" : "No", tick: r.build, title: TICK_TITLE.build },
        panel: { text: r.panel ? "Yes" : "No", tick: r.panel, title: TICK_TITLE.panel },
      },
    };
  }
  const groups: GGroup[] = $derived([{ key: "rows", rows: rows.map((r, i) => gridRow(r, i + 1)), empty: { hint: "+ a row of your own: type its name", cols: { name: "its name" } } }]);

  const editable = (row: GRow, c: string) => c !== "name" || !!byKey.get(row.id)?.own;
  function choices(row: GRow, c: string): GChoices | undefined {
    if (c !== "value") return undefined;
    const r = byKey.get(row.id);
    if (!r) return undefined;
    if (r.key === "lock") return { head: "The keys on the list, or type your own", list: LOCK_KEYS.map((k) => ({ text: k.name })) };
    const list = panelValueChoices(editor.project, r);
    return list ? { list: list.map((text) => ({ text })) } : undefined;
  }
  /** Cells set as one change: each through `setPanelCell`, then the rows written back once. */
  function setCells(sets: { key: string; col: string; value: string }[], from?: PanelDataRow[]): boolean {
    return editor.apply((p: Project) => {
      let rs = from ?? panelRows(p);
      for (const x of sets) rs = setPanelCell(p, rs, x.key, x.col as PanelCol, x.value);
      setPanelData(p, rs);
    });
  }
  function oncommit(row: GRow, c: string, value: string): string | void {
    const cell = row.cells[c];
    if (cell && value === (cell.editValue ?? cell.text) && cell.tick === undefined) return;
    if (setCells([{ key: row.id, col: c, value }])) return row.id;
  }
  const oncommitmany = (rs: GRow[], c: string, value: string) => void setCells(rs.map((r) => ({ key: r.id, col: c, value })));
  const onsetmany = (sets: { row: GRow; col: string; value: string }[]) => void setCells(sets.map((x) => ({ key: x.row.id, col: x.col, value: x.value })));
  /** A name typed in the empty row: a row of your own with it, ticked for both tables as a row added is. */
  function onempty(_g: GGroup, c: string, value: string): string | void {
    if (c !== "name" || !value.trim()) return;
    const next = addPanelDataRow(rows, value.trim());
    if (editor.apply((p) => setPanelData(p, next))) return next.at(-1)!.key;
  }
  /**
   * A paste: cells land as any grid's do (`landing`), each set as typing it would. **Rows with their names,** copied whole
   * here or in another project, or from a spreadsheet with its headings, each go to the row of that name, a name that isn't
   * here a row of your own; what they've nothing in is left as it is. One undo.
   */
  function onpaste(_text: string, at: PasteAt) {
    const { read } = at;
    const landed = landing<PanelCol>(read.placed && read.keys.includes("name") ? { ...at, read: { ...read, rows: true } } : at);
    const named = linesOf(landed.past, landed.keys).filter((l) => l.name);
    if (!landed.sets.length && !named.length) return landed.same ? undefined : editor.flash("Pick a cell to paste into: the rows here are the panel's, a row of your own added with + Row");
    const sets: { key: string; col: string; value: string }[] = [];
    let left = false;
    // The Enclosure's size is left by a paste across rows (v0.9 E568): it's set in its Values window, or pasted into alone.
    const put = (r: PanelDataRow, col: string, value: string) => {
      if (col === "value" && r.setting === "enclosure") left = true;
      else if (col !== "name" || r.own) sets.push({ key: r.key, col, value });
    };
    for (const x of [...(at.cut ?? []), ...landed.sets]) put(byKey.get(x.row.id)!, x.col, x.value);
    let next = rows;
    let added = 0;
    for (const l of named) {
      const its = l.name!.toLowerCase();
      let r = next.find((x) => [x.name, ...(x.setting === "enclosure" ? [ENCLOSURE_ROW] : [])].some((n) => n.toLowerCase() === its));
      if (!r) (next = addPanelDataRow(next, l.name!)), (r = next.at(-1)!), added++;
      for (const c of ["value", "build", "panel"] as const) if (l[c]) put(r, c, l[c]!);
    }
    if (!sets.length && !added) return left ? editor.flash(`${ENCLOSURE_ROW} is set in its Values window: double-click it, or paste its three values into it alone`) : undefined;
    if (setCells(sets, added ? next : undefined)) {
      const said = [named.length ? `${named.length} row${named.length === 1 ? "" : "s"} set by name${added ? `, ${added} of them new` : ""}` : "", left ? `Pasted, but ${ENCLOSURE_ROW}: it's set in its Values window, or its three values pasted into it alone` : ""].filter(Boolean);
      if (said.length) editor.flash(said.join(". "));
    }
  }
  /** What's picked, for the head's buttons: its rows, in their order. */
  let picked: string[] = $state([]);
  const onpick = (p: GPick) => (picked = p.rows.map((x) => x.row.id));
  const pickedRows = $derived(rows.filter((r) => picked.includes(r.key)));
  /** The picked rows moved up or down one, together, keeping their order (v0.8 E150's ↑ ↓). */
  function move(by: -1 | 1, among: string[] = picked) {
    const keys = rows.filter((r) => among.includes(r.key)).map((r) => r.key);
    if (!keys.length) return;
    let next = rows;
    for (const k of by < 0 ? keys : [...keys].reverse()) {
      const i = next.findIndex((r) => r.key === k);
      const j = i + by;
      if (j < 0 || j >= next.length || keys.includes(next[j]!.key)) continue;
      next = movePanelDataRow(next, k, by);
    }
    if (next !== rows && editor.apply((p) => setPanelData(p, next))) void Promise.resolve().then(() => grid?.pickRows(keys));
  }
  const canMove = (by: -1 | 1) => {
    if (!pickedRows.length) return false;
    const idx = pickedRows.map((r) => rows.indexOf(r));
    return by < 0 ? Math.min(...idx) > 0 : Math.max(...idx) < rows.length - 1;
  };
  /** Rows of your own deleted (the built-in rows stay: unticked, they print nowhere). */
  function del(among: string[] = picked) {
    const own = rows.filter((r) => among.includes(r.key) && r.own).map((r) => r.key);
    if (!own.length) return editor.flash("Only a row of your own is deleted: a built-in row unticked prints nowhere");
    editor.apply((p) => setPanelData(p, rows.filter((r) => !own.includes(r.key))));
  }
  function add() {
    const next = addPanelDataRow(rows);
    if (editor.apply((p) => setPanelData(p, next))) void Promise.resolve().then(() => grid?.pickRow(next.at(-1)!.key));
  }
  /** Its right-click menu's own items, for the rows picked (v0.9 E528's menu): moved, or deleted where they're your own. */
  const menuItems = (p: GPick) => {
    const keys = p.rows.map((x) => x.row.id);
    if (!keys.length) return [];
    return [
      { label: "Move up", run: () => move(-1, keys), title: "Both tables print in this order" },
      { label: "Move down", run: () => move(1, keys) },
      ...(rows.some((r) => keys.includes(r.key) && r.own) ? [{ label: keys.length > 1 ? "Delete the rows of your own" : "Delete this row", run: () => del(keys) }] : []),
    ];
  };
  const replaceable = (row: GRow, c: string) => c === "value" ? !byKey.get(row.id)?.setting : c === "name" && !!byKey.get(row.id)?.own;
  const footKeys = gridFootKeys({ ticks: true });
  const counts = $derived({ build: rows.filter((r) => r.build).length, panel: rows.filter((r) => r.panel).length });
</script>

<div class="pdhead">
  <span class="dim">{counts.build} on Build notes · {counts.panel} on Panel data</span>
  <span class="grow"></span>
  <button title="Move the rows picked up one: both tables print in this order" disabled={!canMove(-1)} onclick={() => move(-1)}>↑</button>
  <button title="Move the rows picked down one" disabled={!canMove(1)} onclick={() => move(1)}>↓</button>
  <button title="Delete the rows of your own picked" disabled={!pickedRows.some((r) => r.own)} onclick={() => del()}>✕</button>
  <button title="A row of your own, at the end, ticked for both tables: its name typed" onclick={add}>+ Row</button>
</div>
<DataGrid
  bind:this={grid}
  {groups}
  cols={PANEL_COLS}
  label="Panel data and build notes"
  store="paneldata"
  {editable}
  {choices}
  {oncommit}
  {oncommitmany}
  {onsetmany}
  {onempty}
  {onpaste}
  {onpick}
  {menuItems}
  {replaceable}
  {footKeys}
  count="{rows.length} rows"
  flash={(s) => editor.flash(s)}
  undo={() => editor.undo()}
  redo={() => editor.redo()}
/>

<style>
  .pdhead {
    display: flex;
    align-items: center;
    gap: 6px;
    padding: 6px 10px;
  }
  .grow {
    flex: 1;
  }
  .dim {
    color: var(--text-3);
    font-size: 12px;
  }
</style>
