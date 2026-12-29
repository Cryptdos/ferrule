<script lang="ts">
  /**
   * One of the network grid's tables beside its *Devices* (v0.9 E655, as on the network board; R59): *Networks*, a row a
   * network; *Switches* and *Converters*, a row a piece of equipment, on a network or not. On the one grid (`DataGrid`),
   * as every grid's: cells edited as typed, a pick's choices in a list, ticks, copy and paste into the cells, undo, sort
   * and filter, find and replace; a row's right-click deletes it or takes it off its network, never what the drawing
   * wires, draws or places. A name typed on its foot row adds one; rows copied out and pasted back go in one for one, each
   * found by its name and set from its row, made where there's none. Its cells, choices and edits are `nettables.ts`'s.
   */
  import type { Network, PlantItem, Project } from "../../core/model";
  import {
    equipCell,
    equipChoices,
    equipCols,
    equipEditable,
    equipMenu,
    equipMenuWhy,
    equipRows,
    networkCell,
    networkChoices,
    networkCols,
    networkEditable,
    networkMenu,
    setEquipCell,
    setNetworkCell,
    pasteTableRows,
    type TCell,
    type TCol,
  } from "../../core/nettables";
  import { gridFootKeys } from "../keys";
  import type { Editor } from "../editor.svelte";
  import DataGrid, { type GCell, type GChoices, type GGroup, type GRow } from "./DataGrid.svelte";

  let { editor, table, q = "" }: { editor: Editor; table: "networks" | "switch" | "converter"; q?: string } = $props();

  type Thing = { id: string; net?: Network; it?: PlantItem };
  const things: Thing[] = $derived(table === "networks" ? (editor.project.networks ?? []).map((n) => ({ id: n.id, net: n })) : equipRows(editor.project, table).map((it) => ({ id: it.id, it })));
  const cols: TCol[] = $derived(table === "networks" ? networkCols(editor.project) : equipCols(table));
  const byId = $derived(new Map(things.map((t) => [t.id, t])));
  const thing = (row: GRow) => byId.get(row.id)!;
  const cell = (t: Thing, c: string): TCell => (t.net ? networkCell(editor.project, t.net, c) : equipCell(editor.project, t.it!, c));
  const what = $derived(table === "networks" ? "network" : table === "switch" ? "switch" : "converter");
  const plural = (n: number) => `${n} ${what}${n === 1 ? "" : what === "switch" ? "es" : "s"}`;

  const passes = (t: Thing) => {
    const w = q.trim().toLowerCase();
    return !w || cols.some((c) => cell(t, c.key).text.toLowerCase().includes(w));
  };
  const groups: GGroup[] = $derived.by(() => {
    let n = 0;
    const rows: GRow[] = things.filter(passes).map((t) => {
      const cells: Record<string, GCell> = {};
      let wrong = 0;
      for (const c of cols) {
        const x = cell(t, c.key);
        if (x.wrong) wrong++;
        cells[c.key] = { text: x.text, ...(x.strong ? { strong: true } : {}), ...(x.grey ? { grey: true } : {}), ...(x.tick !== undefined ? { tick: x.tick } : {}), ...(x.wrong ? { wrong: { says: x.wrong.says } } : {}), ...(x.title ? { title: x.title } : {}) };
      }
      return { id: t.id, n: ++n, cells, ...(wrong ? { mark: { level: "error" as const, n: wrong, title: `${wrong} cell${wrong === 1 ? "" : "s"} not right` } } : {}) };
    });
    // Its empty row at its foot: a new one by its name, or rows pasted from a spreadsheet.
    return [{ key: table, rows, empty: { hint: `+ a ${what}: type its name, or paste rows from a spreadsheet`, cols: { name: "its name" } } }];
  });

  const editable = (row: GRow, c: string) => {
    const t = thing(row);
    return t.net ? networkEditable(editor.project, t.net, c) : equipEditable(editor.project, t.it!, c);
  };
  function choices(row: GRow, c: string): GChoices | undefined {
    const t = thing(row);
    const list = t.net ? networkChoices(editor.project, t.net, c) : equipChoices(editor.project, t.it!, c);
    return list?.length ? { list: list.map((x) => ({ text: x, ...(x === "" ? { says: "none" } : {}) })) } : undefined;
  }
  const set = (p: Project, id: string, c: string, v: string) => (table === "networks" ? setNetworkCell(p, id, c, v) : setEquipCell(p, id, c, v));
  function oncommit(row: GRow, c: string, value: string): string | void {
    const t = thing(row);
    if (value.trim() === cell(t, c).text && !cell(t, c).wrong) return;
    let note = "";
    if (editor.apply((p) => void (note = set(p, t.id, c, value) || ""))) {
      if (note) editor.flash(note);
      return t.id;
    }
  }
  /** Several cells at once (a fill, a replace, a clear: v0.9 E504, E509, E528): one undo. */
  function onsetmany(sets: { row: GRow; col: string; value: string }[]) {
    editor.apply((p) => {
      for (const x of sets) set(p, x.row.id, x.col, x.value);
    });
  }
  /** A new one by its name, typed on its foot row: a LAN to start, or a switch or a converter; the rest set after. */
  function onempty(_g: GGroup, c: string, value: string): string | void {
    const name = value.trim();
    if (c !== "name" || !name) return;
    let id = "";
    if (editor.apply((p) => void (id = pasteTableRows(p, table, `${name}`, ["name"], 0).ids[0] ?? ""))) return id || undefined;
  }
  /**
   * A paste (as every grid's, v0.9 E477): cells into the cells from the one picked, down and across, each as if typed.
   * Rows copied whole, or pasted on its foot row, are its rows one for one (R59): each by its name, the one of that name
   * set from them, a new one made where there's none; a row of the table's heads skipped. One undo.
   */
  function onpaste(text: string, at: { row?: GRow; group: GGroup; col: string }) {
    const shown = cols.map((c) => c.key);
    const grid = text.replace(/\r?\n$/, "").split(/\r?\n/).map((l) => l.split("\t"));
    const whole = shown.length > 1 && grid.length > 0 && grid.every((cells) => cells.length === shown.length);
    if (whole || !at.row) {
      let said = "";
      editor.apply((p) => void (said = pasteTableRows(p, table, text, shown, whole ? 0 : Math.max(0, shown.indexOf(at.col)), cols.map((c) => c.label)).said));
      return editor.flash(said);
    }
    const rows = at.group.rows;
    const i0 = rows.findIndex((x) => x.id === at.row!.id);
    const c0 = Math.max(0, shown.indexOf(at.col));
    let took = 0;
    let left = 0;
    editor.apply((p) => {
      grid.forEach((cells, di) =>
        cells.forEach((v, dc) => {
          const row = rows[i0 + di];
          const col = shown[c0 + dc];
          if (!row || !col || !editable(row, col)) return void left++;
          try {
            set(p, row.id, col, v.trim());
            took++;
          } catch {
            left++;
          }
        }),
      );
    });
    editor.flash(took ? `Pasted into ${took} cell${took === 1 ? "" : "s"}${left ? `; ${left} left, where a cell doesn't take what was copied` : ""}` : "Nothing pasted: none of those cells takes what was copied");
  }
  /** A row's right-click: delete it, or take it off its network; never what the drawing wires, draws or places. */
  function menuItems(pick: { rows: { row: GRow }[] }): { label: string; run: () => void; title?: string }[] {
    if (pick.rows.length !== 1) return [];
    const t = thing(pick.rows[0]!.row);
    const items = t.net ? networkMenu(t.net) : equipMenu(editor.project, t.it!);
    if (!items.length && t.it) return [{ label: "Nothing to delete here", title: equipMenuWhy(editor.project, t.it), run: () => editor.flash(equipMenuWhy(editor.project, t.it!)) }];
    return items.map((m) => ({ label: m.label, ...(m.title ? { title: m.title } : {}), run: () => void editor.apply(m.run) }));
  }
  const footKeys = $derived(gridFootKeys({ ticks: table === "networks" }));
</script>

<DataGrid
  {groups}
  {cols}
  label={table === "networks" ? "Networks" : table === "switch" ? "Switches" : "Converters"}
  {editable}
  {choices}
  {oncommit}
  {onempty}
  {onsetmany}
  {onpaste}
  {menuItems}
  {footKeys}
  count={plural(things.length)}
  flash={(s) => editor.flash(s)}
  undo={() => editor.undo()}
  redo={() => editor.redo()}
/>
