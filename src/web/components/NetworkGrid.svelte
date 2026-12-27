<script lang="ts">
  /**
   * Networks as a grid (v0.9 E420, N1's board 2, ruled 23 Dec 2026 18:47, as drawn, with E419's rulings): Network's
   * *Grid*, on the one grid (`DataGrid`). One row a device on its network, grouped by network (each group headed with its
   * protocol, kind, what it hangs off and its subnet or baud; *Network* a column again where it isn't grouped); *From*
   * the drawing or *Design only*; a set as one row, opening to a row each; *On, at its port*; a clashing address flagged
   * with the next free (*Use it*); *Design only* rows marked. Ctrl+C copies; a paste goes through the import's review
   * (E422), as a network sheet; the empty row at a network's foot takes a device's tag; Ctrl+D, or *Duplicate ×n…* in
   * the head, opens Duplicate on the picked devices (E421). Each change is one undo.
   */
  import { NET_COLS, netCell, netEditable, netGroups, netOptions, netWrongs, nextFreeWords, setNetCell, type NCol, type NRow } from "../../core/netgrid";
  import { addPlant } from "../../core/ops";
  import { putOnNetwork } from "../../core/network";
  import { setPlantDesign } from "../../core/design";
  import { fieldOf } from "../../core/netgrid";
  import { protocolFields } from "../../core/addresses";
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
    /** Its chips (board 2): *From the drawing*, *Design only*, *Check*; none for all. */
    filter?: "" | "drawing" | "design" | "check";
    /** Its search: a device or an address. */
    q?: string;
    folded: (key: string) => boolean;
    onfold: (key: string) => void;
  } = $props();

  /** The sets opened to a row each (v0.8 E299), by their row's id: kept for the session. */
  let opened = $state(new Set<string>());
  const groups = $derived(netGroups(editor.project, opened));
  const rowsById = $derived(new Map(groups.flatMap((g) => g.rows).map((r) => [r.id, r])));
  const nrow = (row: GRow) => rowsById.get(row.id)!;

  const passes = (r: NRow) => {
    if (filter === "drawing" && r.by !== "drawing" && !r.host) return false;
    if (filter === "design" && r.by !== "design") return false;
    if (filter === "check" && !netWrongs(editor.project, r)) return false;
    const t = q.trim().toLowerCase();
    if (!t) return true;
    return NET_COLS.some((c) => netCell(editor.project, r, c.key).text.toLowerCase().includes(t));
  };
  function gridRow(r: NRow, n: number): GRow {
    const cells: Record<string, GCell> = {};
    for (const c of NET_COLS) {
      const x = netCell(editor.project, r, c.key);
      cells[c.key] = { text: x.text, ...(x.chip ? { chip: x.chip } : {}), ...(x.strong ? { strong: true } : {}), ...(x.wrong ? { wrong: { says: x.wrong.says, ...(x.wrong.meant ? { meant: x.wrong.meant, meantWord: x.wrong.meant } : {}) } } : {}) };
      if (x.wrong?.meant) cells[c.key]!.title = nextFreeWords(editor.project, r, x.wrong.meant);
    }
    const w = netWrongs(editor.project, r);
    const mark = w
      ? { level: "error" as const, n: w, title: `${w} address${w === 1 ? "" : "es"} clashing or not right` }
      : r.by === "design" && r.kind !== "setdev"
        ? { level: "warning" as const, n: 1, title: "In Design only: not wired on the drawing yet" }
        : undefined;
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
        empty: { hint: `+ a device on ${g.label}: type its tag, or paste rows from a spreadsheet`, cols: { tag: "a device's tag" } },
      };
    });
    if (grouped) return out;
    // Not grouped: one group of them all, *Network* a column again.
    return [{ key: "", rows: out.flatMap((g) => g.rows), empty: undefined }];
  });
  const cols = $derived(NET_COLS.filter((c) => !(c.key === "network" && grouped)));

  const editable = (row: GRow, c: string) => netEditable(editor.project, nrow(row), c as NCol);
  function choices(row: GRow, c: string): GChoices | undefined {
    const list = netOptions(editor.project, nrow(row), c as NCol).map((t) => ({ text: t, ...(t === "" ? { says: "none" } : {}) }));
    return list.length ? { list } : undefined;
  }
  function oncommit(row: GRow, c: string, value: string): string | void {
    const r = nrow(row);
    const was = netCell(editor.project, r, c as NCol);
    if (value.trim() === was.text && !was.wrong) return;
    if (editor.apply((p) => setNetCell(p, r, c as NCol, value))) return r.id;
  }
  function onuse(row: GRow, c: string, meant: string) {
    const r = nrow(row);
    editor.apply((p) => setNetCell(p, r, c as NCol, meant));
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
    if (!net || c !== "tag") return;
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
  /** A paste (board 2): read as a network sheet's rows for its network, through the import's review (E422). */
  let paste = $state<{ read: ReturnType<typeof readNetworkFile>; where: string } | null>(null);
  function onpaste(text: string, at: { row?: GRow; group: GGroup; col: string }) {
    const r = at.row ? nrow(at.row) : undefined;
    const net = editor.project.networks?.find((n) => n.id === (r?.net ?? at.group.key)) ?? editor.project.networks?.[0];
    if (!net) return;
    const shown = cols.map((c) => c.key);
    const from = Math.max(0, shown.indexOf(at.col as NCol));
    const addrCol = (["ip", "unit"] as NCol[]).find((c) => fieldOf(net, c)?.key === protocolFields(net.protocol).device.find((f) => f.unique === "network")?.key);
    const q = (s: string) => (/[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s);
    const lines = text
      .split(/\r?\n/)
      .filter((l) => l.trim())
      .map((l) => {
        const cells = l.split("\t");
        const v: Partial<Record<NCol, string>> = {};
        cells.forEach((x, k) => {
          const c = shown[from + k];
          if (c) v[c] = x.trim();
        });
        return [v.network || net.name, v.tag ?? "", v.description ?? "", addrCol ? (v[addrCol] ?? "") : ""].map(q).join(",");
      });
    if (!lines.length) return;
    paste = { read: readNetworkFile(["Network,Tag,Description,Address", ...lines].join("\n")), where: net.name };
  }
  function onduplicate(rows: GRow[]) {
    // Duplicate ×n on the picked devices (v0.9 E421): a set's rows aren't plant, and the port's owner isn't copied.
    const ids = [...new Set(rows.map((r) => nrow(r)).filter((r) => r.kind === "member" && !r.host && r.plant).map((r) => r.plant!))];
    if (!ids.length) return editor.flash("Pick a device's row first: a set, or the network's port owner, isn't copied");
    editor.duplicateOf = ids;
    editor.open.designDuplicate = true;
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
  {onuse}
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
/>
{#if paste}
  <NetPasteReview {editor} read={paste.read} where={paste.where} onclose={() => (paste = null)} />
{/if}
