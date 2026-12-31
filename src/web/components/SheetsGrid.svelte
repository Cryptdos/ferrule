<script lang="ts">
  /**
   * *Sheets*, the set as a schedule to type (E824, asked for 31 Dec 2026, 08:26 to 08:28): a row a sheet in the set's order,
   * its title, type and panel boundary set in their cells, and what's on it read from the drawing. Titles typed or pasted
   * past the last are sheets, so a set's laid out in rows before anything's drawn. Rows go up and down the set by their
   * numbers, `Alt` and an arrow, or cut and pasted. ↗ goes to a sheet.
   */
  import { onMount, tick } from "svelte";
  import { leftOutText } from "../../core/copy";
  import type { PlantItem } from "../../core/model";
  import { SHEET_COLS, SHEET_TYPES, addSheets, copySheets, dropSheets, itemsOn, moveSheets, setSheetCell, sheetText, sheetsOf, stepSheets, type ShCol } from "../../core/sheetlist";
  import { OpError } from "../../core/ops";
  import type { Editor } from "../editor.svelte";
  import DataGrid, { type GCell, type GChoices, type GGroup, type GRow } from "./DataGrid.svelte";

  let { editor }: { editor: Editor } = $props();
  let gridOf: DataGrid | undefined = $state();

  const pages = $derived(sheetsOf(editor.project));
  const byId = $derived(new Map(pages.map((p) => [p.id, p])));
  const groups = $derived<GGroup[]>([
    {
      key: "all",
      rows: pages.map((p): GRow => {
        const says = (c: ShCol) => sheetText(editor.project, p, c);
        const cells: Record<ShCol, GCell> = {
          title: { text: says("title"), strong: true, ghost: "Untitled sheet", go: `Go to sheet ${p.number}`, ...(says("title") !== p.title ? { editValue: p.title, title: `Its fields as they read: ${p.title}` } : {}) },
          type: { text: says("type") },
          boundary: p.ga ? { text: "", dead: true, title: "A schematic sheet's: this is a layout" } : { text: says("boundary"), tick: p.boundaryY !== null, title: "The panel's edge across the sheet: field equipment below it, each wire over it through a terminal" },
          holds: { text: says("holds"), title: says("holds"), ghost: "Nothing yet" },
        };
        return { id: p.id, label: String(p.number), cells };
      }),
      empty: { hint: "", cols: { title: "Another sheet: type its title, or paste a set's", type: "Another sheet: pick its type" }, ghost: { title: "<title>", type: "<type>" } },
    },
  ]);
  const editable = (row: GRow, c: string) => c !== "holds" && !(c === "boundary" && !!byId.get(row.id)?.ga);
  const TYPES: GChoices = { strict: true, list: SHEET_TYPES };
  const choices = (_row: GRow, c: string): GChoices | undefined => (c === "type" ? TYPES : undefined);

  /** Cells set, one undo: one that can't be is refused; of several, those that can are, and the first that can't is said. */
  function set(sets: { row: GRow; col: string; value: string }[]) {
    if (sets.length === 1) return void editor.apply((p) => setSheetCell(p, sets[0]!.row.id, sets[0]!.col as ShCol, sets[0]!.value));
    const left: string[] = [];
    editor.apply((p) => {
      for (const s of sets)
        try {
          setSheetCell(p, s.row.id, s.col as ShCol, s.value);
        } catch (e) {
          if (!(e instanceof OpError)) throw e;
          left.push(e.message);
        }
    });
    if (left.length) editor.flash(`${left[0]}${left.length > 1 ? `. ${left.length - 1} more the same` : ""}`, undefined, { tone: "warning" });
  }
  /** Rows that are more sheets, typed one at a time or pasted. */
  function add(lines: Partial<Record<ShCol, string>>[], after?: string): string[] {
    let got = { made: [] as string[], left: [] as string[] };
    if (!editor.apply((p) => void (got = addSheets(p, lines, after)))) return [];
    if (got.left.length) editor.flash(`${got.left[0]}${got.left.length > 1 ? `, and ${got.left.length - 1} more` : ""}`, undefined, { tone: "warning" });
    return got.made;
  }
  function more(lines: Record<string, string>[]) {
    const made = add(lines);
    if (!made.length) return;
    if (made.length > 1) editor.flash(`${made.length} sheets added`);
    void tick().then(() => gridOf?.pickRows(made));
  }
  const typeIn = (id: string | undefined) => id && void tick().then(() => gridOf?.editAt(id, "title"));

  function remove(rows: GRow[]) {
    const mine = pages.filter((p) => rows.some((r) => r.id === p.id));
    if (mine.length === pages.length) return editor.flash("A project has at least one sheet: leave one", undefined, { tone: "warning" });
    const on = mine.reduce((n, p) => n + itemsOn(p), 0);
    const what = mine.length === 1 ? `sheet ${mine[0]!.number}${mine[0]!.title ? ` “${sheetText(editor.project, mine[0]!, "title")}”` : ""}` : `${mine.length} sheets`;
    if (on && !confirm(`Delete ${what} and the ${on} item${on === 1 ? "" : "s"} on ${mine.length === 1 ? "it" : "them"}? (Undo brings ${mine.length === 1 ? "it" : "them"} back.)`)) return;
    // The open sheet gone, the one that takes its place is open.
    const next = mine.some((p) => p.id === editor.pageId) ? (pages.slice(pages.findIndex((p) => p.id === editor.pageId)).find((p) => !mine.includes(p)) ?? [...pages].reverse().find((p) => !mine.includes(p))) : undefined;
    if (editor.apply((p) => dropSheets(p, mine.map((x) => x.id))) && next) editor.setPage(next.id);
  }
  function duplicate(rows: GRow[]) {
    const left: PlantItem[] = [];
    let made: string[] = [];
    if (!editor.apply((p) => void (made = copySheets(p, rows.map((r) => r.id), left)))) return;
    if (left.length) editor.flash(leftOutText(editor.project, left, true));
    void tick().then(() => gridOf?.pickRows(made));
  }

  // Opened on the sheet that's being worked on.
  onMount(() => {
    void tick().then(() => {
      gridOf?.pickCell(byId.has(editor.pageId) ? editor.pageId : pages[0]!.id, "title");
      gridOf?.takeKeys();
    });
  });
</script>

<div class="sheets">
  <DataGrid
    bind:this={gridOf}
    {groups}
    cols={SHEET_COLS}
    label="Sheets"
    store="sheets"
    ordered
    {editable}
    {choices}
    onset={set}
    onpast={more}
    together={(fn) => editor.together(fn)}
    onempty={(_g, c, v) => (v.trim() ? add([{ [c]: v }])[0] : undefined)}
    emptyChoices={(c) => (c === "type" ? TYPES : undefined)}
    onadd={() => typeIn(add([{}])[0])}
    oninsert={(row, below, n) => typeIn(add(Array.from({ length: n }, () => ({})), below ? row.id : (pages[pages.findIndex((p) => p.id === row.id) - 1]?.id ?? "first"))[0])}
    onduplicate={duplicate}
    ondeleterows={remove}
    onmoverows={(rows, before) => void editor.apply((p) => moveSheets(p, rows.map((r) => r.id), before?.id ?? null))}
    onmove={(rows, dir) => void editor.apply((p) => stepSheets(p, rows.map((r) => r.id), dir))}
    ongo={(row) => editor.goToSheet(row.id)}
    undo={() => editor.undo()}
    redo={() => editor.redo()}
    count="{pages.length} sheet{pages.length === 1 ? '' : 's'}"
    flash={(m) => editor.flash(m)} />
</div>

<style>
  .sheets {
    display: flex;
    flex-direction: column;
    height: min(640px, calc(100vh - 330px));
    min-height: 240px;
    border: 1px solid var(--line);
    border-radius: 6px;
    overflow: hidden;
  }
</style>
