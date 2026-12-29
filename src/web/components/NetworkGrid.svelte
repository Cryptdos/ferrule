<script lang="ts">
  /**
   * Networks as a grid (v0.9 E420, N1's board 2, ruled 23 Dec 2026 18:47, as drawn, with E419's rulings): Network's
   * *Grid*, on the one grid (`DataGrid`). One row a device on its network, grouped by network (each group headed with its
   * protocol, kind and what it hangs off; *Network* a column again where it isn't grouped); *From* the drawing or *Design
   * only*; a set as one row, opening to a row each; *On, at its port*; *Design only* rows marked (its address columns and
   * a clashing address flagged went with v0.9 E678, R58). Ctrl+C copies; a paste goes through the import's review
   * (E422), as a network sheet; the empty row at a network's foot takes a device's tag; Ctrl+D, or *Duplicate ×n…* in
   * the head, opens Duplicate on the picked devices (E421). Each change is one undo.
   */
  import { deviceCols, gridPasteSheet, netCell, netEditable, netGroups, netOptions, setNetCell, type NCol, type NRow } from "../../core/netgrid";
  import { addPlant, deletePlant } from "../../core/ops";
  import { plantLabel } from "../../core/model";
  import { removeNetSet } from "../../core/runs";
  import { onlyOnCanvas, takeOff } from "../../core/nettopo";
  import { putOnNetwork } from "../../core/network";
  import { setPlantDesign } from "../../core/design";
  import { readNetworkFile } from "../../core/importnetworks";
  import { gridFootKeys } from "../keys";
  import type { Editor } from "../editor.svelte";
  import DataGrid, { type GCell, type GChoices, type GGroup, type GRow } from "./DataGrid.svelte";
  import NetPasteReview from "./NetPasteReview.svelte";

  let {
    editor,
    grouped = true,
    filter = "",
    q = "",
    folded,
    onfold,
  }: {
    editor: Editor;
    grouped?: boolean;
    /** Its chips (board 2): *From the drawing*, *Design only*; none for all (*Check* went with v0.9 E678). */
    filter?: "" | "drawing" | "design";
    /** Its search: a device. */
    q?: string;
    folded: (key: string) => boolean;
    onfold: (key: string) => void;
  } = $props();

  /** The sets opened to a row each (v0.8 E299), by their row's id: kept for the session. */
  let opened = $state(new Set<string>());
  // The *Devices* table (v0.9 E655): devices and sets; switches and converters have tables of their own (`NetTable`).
  const groups = $derived(netGroups(editor.project, opened, true));
  const allCols = $derived(deviceCols(editor.project));
  const rowsById = $derived(new Map(groups.flatMap((g) => g.rows).map((r) => [r.id, r])));
  const nrow = (row: GRow) => rowsById.get(row.id)!;

  const passes = (r: NRow) => {
    if (filter === "drawing" && r.by !== "drawing" && !r.host) return false;
    if (filter === "design" && r.by !== "design") return false;
    const t = q.trim().toLowerCase();
    if (!t) return true;
    return allCols.some((c) => netCell(editor.project, r, c.key).text.toLowerCase().includes(t));
  };
  function gridRow(r: NRow, n: number): GRow {
    const cells: Record<string, GCell> = {};
    for (const c of allCols) {
      const x = netCell(editor.project, r, c.key);
      cells[c.key] = { text: x.text, ...(x.chip ? { chip: x.chip } : {}), ...(x.strong ? { strong: true } : {}), ...(x.grey ? { grey: true } : {}) };
    }
    const mark = r.by === "design" && r.kind !== "setdev" ? { level: "warning" as const, n: 1, title: "In Design only: not wired on the drawing yet" } : undefined;
    return { id: r.id, n, cells, ...(mark ? { mark } : {}), ...(r.kind === "set" ? { fold: { open: opened.has(r.id) } } : {}), ...(r.kind === "setdev" ? { indent: true } : {}) };
  }
  const gridGroups: GGroup[] = $derived.by(() => {
    let n = 0;
    const out: GGroup[] = groups.map((g) => {
      const shut = grouped && folded(g.net.id);
      const shown = g.rows.filter(passes);
      return {
        key: g.net.id,
        ...(grouped ? { head: { label: g.label, sub: g.sub }, folded: shut } : {}),
        rows: shut ? [] : shown.map((r) => gridRow(r, ++n)),
        // Its name first (v0.9 E672): a new device named, its tag given once it's drafted; or a tag, as before.
        empty: { hint: `+ a device on ${g.label}: type its name, or paste rows from a spreadsheet`, cols: { description: "a device's name", tag: "or its tag, once drafted" } },
      };
    });
    if (grouped) return out;
    // Not grouped: one group of them all, *Network* a column again.
    return [{ key: "", rows: out.flatMap((g) => g.rows), empty: undefined }];
  });
  const cols = $derived(allCols.filter((c) => !(c.key === "network" && grouped)));

  const editable = (row: GRow, c: string) => netEditable(editor.project, nrow(row), c as NCol);
  function choices(row: GRow, c: string): GChoices | undefined {
    const list = netOptions(editor.project, nrow(row), c as NCol).map((t) => ({ text: t, ...(t === "" ? { says: "none" } : {}) }));
    return list.length ? { list } : undefined;
  }
  function oncommit(row: GRow, c: string, value: string): string | void {
    const r = nrow(row);
    const was = netCell(editor.project, r, c as NCol);
    if (value.trim() === was.text) return;
    if (editor.apply((p) => setNetCell(p, r, c as NCol, value))) return r.id;
  }
  /**
   * The empty row at a network's foot (board 2): a tag typed puts that plant on it (in Design, till it's wired); a tag
   * that's no plant yet makes one, comms, on it.
   */
  /** Several cells set at once, each its own value (a replace, a fill, a clear: v0.9 E509, E504, E528): one undo. */
  function onsetmany(sets: { row: GRow; col: string; value: string }[]) {
    editor.apply((p) => {
      for (const x of sets) setNetCell(p, nrow(x.row), x.col as NCol, x.value);
    });
  }
  function onempty(g: GGroup, c: string, value: string): string | void {
    const net = editor.project.networks?.find((n) => n.id === g.key);
    if (!net || (c !== "tag" && c !== "description")) return;
    // By its name (v0.9 E672): a new device named, its tag given once it's drafted.
    if (c === "description") {
      const name = value.trim();
      if (!name) return;
      let made = "";
      const ok = editor.apply((p) => {
        const it = addPlant(p, "", name);
        setPlantDesign(p, it.id, { connects: "comms", protocol: net.protocol, network: net.id });
        made = it.id;
      });
      if (ok && made) return `${net.id}|m:${made}`;
      return;
    }
    const tag = value.trim().toUpperCase();
    let id = "";
    const ok = editor.apply((p) => {
      const have = p.plant.find((x) => !x.module && x.tag === tag);
      if (have) {
        putOnNetwork(p, [have.id], net.id);
        id = have.id;
      } else {
        const it = addPlant(p, tag);
        setPlantDesign(p, it.id, { connects: "comms", protocol: net.protocol, network: net.id });
        id = it.id;
      }
    });
    if (ok && id) return `${net.id}|m:${id}`;
  }
  function onrowfold(row: GRow) {
    const s = new Set(opened);
    if (s.has(row.id)) s.delete(row.id);
    else s.add(row.id);
    opened = s;
  }
  /**
   * A paste (v0.9 E654, as on the network board): as every grid's, cells go into the cells from the one picked, each as
   * if typed, what can't take one left, one undo. Rows copied whole go in as new rows wherever the cursor is, on the
   * cursor's network after its row, through the network sheet's review (E422), a tag already taken shown with the next
   * free to use; lines pasted on a network's foot are its new devices, through the review, as before.
   */
  let paste = $state<{ read: ReturnType<typeof readNetworkFile>; where: string; asNew?: boolean; after?: string; meta?: Record<number, { kind: string; device: string; description: string }> } | null>(null);
  function onpaste(text: string, at: { row?: GRow; group: GGroup; col: string }) {
    const r = at.row ? nrow(at.row) : undefined;
    const net = editor.project.networks?.find((n) => n.id === (r?.net ?? at.group.key)) ?? editor.project.networks?.[0];
    if (!net) return;
    const shown = cols.map((c) => c.key);
    const got = gridPasteSheet(shown, text, at.col as NCol, net.name);
    if (!got.whole && at.row) {
      // Cells: into the cells from the one picked, down and across, each as if typed; what can't take one is left.
      const grid = text.replace(/\r?\n$/, "").split(/\r?\n/).map((l) => l.split("\t"));
      const rows = at.group.rows;
      const i0 = rows.findIndex((x) => x.id === at.row!.id);
      const c0 = Math.max(0, shown.indexOf(at.col as NCol));
      let took = 0;
      let left = 0;
      editor.apply((p) => {
        grid.forEach((cells, di) =>
          cells.forEach((v, dc) => {
            const row = rows[i0 + di];
            const col = shown[c0 + dc];
            if (!row || !col || !editable(row, col)) return void left++;
            try {
              setNetCell(p, nrow(row), col as NCol, v.trim());
              took++;
            } catch {
              left++;
            }
          }),
        );
      });
      editor.flash(took ? `Pasted into ${took} cell${took === 1 ? "" : "s"}${left ? `; ${left} left, where a cell doesn't take what was copied` : ""}` : "Nothing pasted: none of those cells takes what was copied");
      return;
    }
    const read = readNetworkFile(got.sheet);
    if (!read.rows.length && !read.problems.length) return;
    paste = { read, where: net.name, ...(got.whole ? { asNew: true, meta: got.meta, ...(r?.plant ? { after: r.plant } : {}) } : {}) };
  }
  function onduplicate(rows: GRow[]) {
    // Duplicate ×n on the picked devices (v0.9 E421): a set's rows aren't plant, and the port's owner isn't copied.
    const ids = [...new Set(rows.map((r) => nrow(r)).filter((r) => r.kind === "member" && !r.host && r.plant).map((r) => r.plant!))];
    if (!ids.length) return editor.flash("Pick a device's row first: a set, or the network's port owner, isn't copied");
    editor.duplicateOf = ids;
    editor.open.designDuplicate = true;
  }
  /**
   * A row's right-click (v0.9 E655): a device in Design only taken off its network, or deleted where it's on no sheet and
   * in no panel; a set deleted. What the drawing wires, it governs: none for those, nor for where a network leaves from.
   */
  function menuItems(pick: { rows: { row: GRow }[] }): { label: string; run: () => void; title?: string }[] {
    if (pick.rows.length !== 1) return [];
    const r = nrow(pick.rows[0]!.row);
    const net = editor.project.networks?.find((n) => n.id === r.net);
    if (!net) return [];
    if (r.kind === "set" && r.set) {
      const st = net.sets?.find((x) => x.id === r.set);
      return [{ label: `Delete the set${st?.description ? `, ${st.description}` : ""}`, title: "The set and its devices, off the network", run: () => void editor.apply((p) => removeNetSet(p, net.id, r.set!)) }];
    }
    if (r.kind !== "member" || r.host || !r.plant) return [];
    const it = editor.project.plant.find((x) => x.id === r.plant);
    if (!it) return [];
    const name = it.description || plantLabel(it);
    return [
      ...(r.by === "design" ? [{ label: `Take it off ${net.name}`, title: "Off this network, kept in the project", run: () => void editor.apply((p) => takeOff(p, it.id)) }] : []),
      ...(r.by === "design" && onlyOnCanvas(editor.project, it.id) ? [{ label: `Delete ${name}`, title: "It's on no sheet and in no panel", run: () => void editor.apply((p) => deletePlant(p, it.id)) }] : []),
    ];
  }
  /** What it holds: every device on a network, a set's each counted. */
  const total = $derived({ nets: groups.length, devices: groups.reduce((a, g) => a + g.rows.filter((r) => r.kind === "member").length + (g.net.sets ?? []).reduce((b, s) => b + s.count, 0), 0) });
  // Its keys along its foot, as every grid's (v0.9 E512, R41: `keys.ts`'s rows).
  const footKeys = gridFootKeys({ duplicate: true });
</script>

<DataGrid
  groups={gridGroups}
  {cols}
  label="Networks as a grid"
  {editable}
  {choices}
  {oncommit}
  {onempty}
  {onfold}
  {onrowfold}
  {onpaste}
  {onduplicate}
  {footKeys}
  count="{total.devices} device{total.devices === 1 ? '' : 's'} on {total.nets} network{total.nets === 1 ? '' : 's'}"
  flash={(s) => editor.flash(s)}
  undo={() => editor.undo()}
  redo={() => editor.redo()}
  {onsetmany}
  {menuItems}
/>
{#if paste}
  <NetPasteReview {editor} read={paste.read} where={paste.where} asNew={paste.asNew} after={paste.after} meta={paste.meta} onclose={() => (paste = null)} />
{/if}
