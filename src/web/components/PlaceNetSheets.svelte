<script lang="ts">
  /**
   * *Place sheets* for the network's diagram (E800, ruled 30 Dec 2026, 20:11: the modules' window, simpler): the sheets
   * the Draft takes, a row each with the networks on it, where they go, their titles, and the picked one as it'd be. One
   * that's on a sheet already is left out to begin: it's redrawn there as the networks change.
   */
  import { untrack } from "svelte";
  import { clone } from "../../core/model";
  import { netSheetParts, placeNetworkSheets, usualNetSheet } from "../../core/network";
  import type { Editor } from "../editor.svelte";
  import DataGrid, { type GCol, type GPick, type GRow } from "./DataGrid.svelte";
  import PlaceFrame from "./PlaceFrame.svelte";

  let { editor, onplaced, onclose }: { editor: Editor; onplaced: (page: string) => void; onclose: () => void } = $props();

  const project = $derived($state.snapshot(editor.project) as typeof editor.project);
  const parts = $derived(netSheetParts(project));
  let taken: Record<string, boolean> = $state({});
  let titles: Record<string, string> = $state({});
  const rows = $derived.by(() => {
    let sheet = 0;
    return parts.map((p) => {
      const key = String(p.part);
      const take = taken[key] ?? !p.on.length;
      return { ...p, key, title: titles[key] ?? p.title, sheet: take ? sheet++ : undefined };
    });
  });
  const byKey = $derived(new Map(rows.map((r) => [r.key, r])));
  const n = $derived(rows.filter((r) => r.sheet !== undefined).length);
  const sheets = $derived(project.pages.filter((p) => !p.surface));
  let start = $state(untrack(() => usualNetSheet(editor.project)));
  const at = $derived(Math.max(1, Math.min(sheets.length + 1, Math.round(start) || 1)));

  const COLS: GCol[] = [
    { key: "take", label: "Place", w: 54 },
    { key: "sheet", label: "Sheet", w: 58 },
    { key: "title", label: "Title", w: 200 },
    { key: "nets", label: "Networks on it", w: 280 },
    { key: "on", label: "Drawn already", w: 104 },
  ];
  const groups = $derived([
    {
      key: "",
      rows: rows.map((r): GRow => {
        const off = r.sheet === undefined;
        const nets = r.nets.join(", ");
        return {
          id: r.key,
          cells: {
            take: { text: off ? "No" : "Yes", tick: !off },
            sheet: { text: off ? "" : String(at + r.sheet!) },
            title: { text: off ? "" : r.title, strong: !off },
            nets: { text: nets, title: nets, grey: off },
            on: { text: r.on.length ? `Sheet ${r.on.join(", ")}` : "", grey: true },
          },
        };
      }),
    },
  ]);
  const editable = (row: GRow, c: string) => c === "take" || (c === "title" && byKey.get(row.id)?.sheet !== undefined);
  function set(ids: string[], c: string, v: string) {
    if (c === "take") taken = { ...taken, ...Object.fromEntries(ids.map((id) => [id, v === "Yes"])) };
    else if (c === "title") {
      const next = { ...titles };
      for (const id of ids) if (v.trim()) next[id] = v.trim(); else delete next[id];
      titles = next;
    }
  }
  function menuItems(p: GPick) {
    const ids = p.rows.map((x) => x.row.id);
    return [
      { label: "Place", run: () => set(ids, "take", "Yes"), off: ids.every((id) => byKey.get(id)?.sheet !== undefined) },
      { label: "Leave out", run: () => set(ids, "take", "No"), off: ids.every((id) => byKey.get(id)?.sheet === undefined) },
      { label: "Back to its own title", run: () => set(ids, "title", ""), off: !ids.some((id) => id in titles) },
    ];
  }

  /** The picked row's sheet as it'd be, made on a copy. */
  let picked = $state("");
  const shown = $derived(byKey.get(picked) ?? rows.find((r) => r.sheet !== undefined) ?? rows[0]);
  const preview = $derived.by(() => {
    if (!shown) return undefined;
    const p = clone(project);
    const number = at + (shown.sheet ?? 0);
    const page = placeNetworkSheets(p, [shown], number)[0];
    return page ? { project: p, page, number } : undefined;
  });
  const drawn = $derived(rows.filter((r) => r.on.length));

  function place() {
    const them = rows.filter((r) => r.sheet !== undefined);
    let first = "";
    if (!editor.apply((p) => (first = placeNetworkSheets(p, them, at)[0]?.id ?? ""))) return;
    onclose();
    if (first) onplaced(first);
    editor.flash(`The network's on ${them.length === 1 ? `sheet ${at}` : `sheets ${at} to ${at + them.length - 1}`}, as one undo: redrawn as Design's networks change`);
  }
</script>

<PlaceFrame store="placenetsheets" width={1330} tall={400} {project} bind:start {at} {n} {preview} {onclose} onplace={place}
  note="As the network's Draft has it. It's redrawn as the networks change."
  foot="Draws the network, as one undo.">
  {#snippet grid()}
    <DataGrid {groups} cols={COLS} store="placenetsheets" label="The sheets it would make" freeze="sheet" ordered {editable}
      oncommit={(row, c, v) => set([row.id], c, v)}
      oncommitmany={(rs, c, v) => set(rs.map((r) => r.id), c, v)}
      onsetmany={(sets) => sets.forEach((s) => set([s.row.id], s.col, s.value))}
      onpick={(p) => (picked = p.rows[p.rows.length - 1]?.row.id ?? picked)}
      {menuItems}
      count="{rows.length} sheet{rows.length === 1 ? '' : 's'}{drawn.length ? `, ${drawn.length} drawn already: left out unless ticked` : ''}" />
  {/snippet}
</PlaceFrame>
