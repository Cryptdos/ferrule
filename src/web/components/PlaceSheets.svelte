<script lang="ts">
  /**
   * *Place sheets* (v0.9 E780, ruled 30 Dec 2026, 17:16), from the Controller page: what it'd make first, a row a module's
   * view, how its channels are split and the plant that'd go under them; where the sheets go; and the picked row's sheet
   * as it'd be. Channels taken on a row are given to it, and the next row takes the rest. Nothing's placed till it's
   * pressed, and it's one undo. It draws the modules; their plant is *To draw*'s (R17).
   */
  import { clone, plantLabel } from "../../core/model";
  import { moduleTypeName } from "../../core/modules";
  import { channelsSaid, moduleSheets, placeModuleSheets, sheetCuts, SHEET_ROOM, usualBoundary, usualStart, WIDE, WIDE_FROM, WIDE_TO, type ModuleSheet } from "../../core/modulesheets";
  import { untrack } from "svelte";
  import type { Editor } from "../editor.svelte";
  import DataGrid, { type GCell, type GChoices, type GCol, type GPick, type GRow } from "./DataGrid.svelte";
  import PlaceFrame from "./PlaceFrame.svelte";

  let { editor, onclose }: { editor: Editor; onclose: () => void } = $props();

  const project = $derived($state.snapshot(editor.project) as typeof editor.project);
  let cuts: Record<string, number> = $state({});
  let titles: Record<string, string> = $state({});
  let shares: Record<string, boolean> = $state({});
  let out = $state(new Set<string>());
  // How wide a module sits and the most channels on a view, kept for the next time (18:15).
  const KEPT = "ferrule.placesheets";
  const kept = (() => { try { return JSON.parse(localStorage.getItem(KEPT) ?? "{}") as { wide?: number; most?: number }; } catch { return {}; } })();
  let wide: number | null = $state(kept.wide ?? WIDE);
  // Eight across the top to begin (29 Dec 2026, 15:08); emptied by hand, as many as fit.
  let most: number | null = $state(kept.most === undefined ? 8 : kept.most || null);
  const pct = $derived(Math.max(WIDE_FROM, Math.min(WIDE_TO, Math.round(wide || WIDE))));
  const limit = $derived(most && most >= 1 ? Math.round(most) : undefined);
  $effect(() => { try { localStorage.setItem(KEPT, JSON.stringify({ wide: pct, most: limit ?? 0 })); } catch { /* not kept */ } });
  const rows = $derived(moduleSheets(project, { cuts, titles, shares, out, most: limit }));
  const byKey = $derived(new Map(rows.map((r) => [r.key, r])));
  const n = $derived(new Set(rows.flatMap((r) => (r.sheet === undefined ? [] : [r.sheet]))).size);
  const sheets = $derived(project.pages.filter((p) => !p.surface));
  let start = $state(untrack(() => usualStart(editor.project)));
  const at = $derived(Math.max(1, Math.min(sheets.length + 1, Math.round(start) || 1)));
  let line = $state(untrack(() => usualBoundary(editor.project)));
  let lined = $state(true);
  const boundary = $derived(lined ? Math.max(20, Math.min(88, Math.round(line) || 66)) : null);
  const span = (a: number, b: number) => (a === b ? `${a}` : `${a} to ${b}`);

  const item = (id: string) => project.plant.find((p) => p.id === id);
  const slotOf = (id: string) => (project.controllers ?? []).flatMap((c) => c.slots.map((s, i) => [s.module, i + 1] as const)).find(([m]) => m === id)?.[1];
  const COLS: GCol[] = [
    { key: "take", label: "Place", w: 54 },
    { key: "sheet", label: "Sheet", w: 58 },
    { key: "title", label: "Title", w: 210 },
    { key: "module", label: "Module", w: 130 },
    { key: "channels", label: "Channels", w: 124, drop: true },
    { key: "shares", label: "With above", w: 82 },
    { key: "plant", label: "Plant to go under it", w: 300 },
  ];
  function fit(r: ModuleSheet): GCell["wrong"] {
    const over = Math.ceil(Math.max(r.wide, r.under) - SHEET_ROOM);
    return over > 0 ? { says: `${r.wide > r.under ? "Its modules are" : "Its plant is"} ${over} units wider than a sheet: take fewer channels${r.shares ? ", or put it on a sheet of its own" : ""}` } : undefined;
  }
  const groups = $derived([
    {
      key: "",
      rows: rows.map((r, i): GRow => {
        const m = item(r.module);
        const off = r.sheet === undefined;
        const afterMap = !!rows[i - 1]?.map && rows[i - 1]!.sheet !== undefined;
        const tags = r.plant.map((id) => plantLabel(item(id)!)).filter(Boolean);
        return {
          id: r.key,
          cells: {
            take: { text: off ? "No" : "Yes", tick: !off },
            sheet: { text: off ? "" : String(at + r.sheet!), grey: r.shares },
            title: { text: off ? "" : r.title, grey: r.shares, strong: !r.shares && !off },
            module: r.map ? { text: "Every module", grey: off } : { text: [`Slot ${slotOf(r.module) ?? "?"}`, m?.module ? moduleTypeName(m.module) : ""].filter(Boolean).join(" · "), title: m?.description ?? "" },
            channels: r.count ? { text: channelsSaid(m, r.first, r.count), grey: off, ...(off ? {} : { wrong: fit(r) }) } : { text: "", dead: true, title: r.map ? (r.io ? "Each module with the point on each of its channels" : "Too many for a sheet with their IO: the modules alone. Show IO assignments, in its Properties, adds it") : "It has no channels" },
            shares: i === 0 || off || r.map || afterMap ? { text: "", dead: true } : { text: r.shares ? "Yes" : "No", tick: r.shares },
            plant: { text: tags.join(", "), title: tags.join(", "), grey: off },
          },
        };
      }),
    },
  ]);
  const editable = (row: GRow, c: string) => {
    const r = byKey.get(row.id);
    return !!r && !row.cells[c]?.dead && (c === "take" || (r.sheet !== undefined && (c === "shares" || (c === "title" && !r.shares) || (c === "channels" && r.count > 0))));
  };
  function choices(row: GRow, c: string): GChoices | undefined {
    const r = byKey.get(row.id);
    if (c !== "channels" || !r) return undefined;
    const m = item(r.module);
    return { strict: true, list: sheetCuts(project, r).map((x) => ({ text: channelsSaid(m, r.first, x.count), says: x.fits ? (x.plant ? `${x.plant} plant` : "") : "too wide" })) };
  }
  function set(ids: string[], c: string, v: string) {
    const them = ids.map((id) => byKey.get(id)).filter((r): r is ModuleSheet => !!r);
    if (c === "take") {
      const next = new Set(out);
      for (const r of them) v === "Yes" ? next.delete(r.key) : next.add(r.key);
      out = next;
    } else if (c === "shares") shares = { ...shares, ...Object.fromEntries(them.map((r) => [r.key, v === "Yes"])) };
    else if (c === "title") {
      const next = { ...titles };
      for (const r of them) if (v.trim()) next[r.key] = v.trim(); else delete next[r.key];
      titles = next;
    } else if (c === "channels") {
      const next = { ...cuts };
      for (const r of them) {
        const m = item(r.module);
        const k = Array.from({ length: r.most }, (_, i) => i + 1).find((x) => channelsSaid(m, r.first, x).toLowerCase() === v.trim().toLowerCase());
        if (k) next[r.key] = k;
        else if (!v.trim()) delete next[r.key];
      }
      cuts = next;
    }
  }
  function menuItems(p: GPick) {
    const ids = p.rows.map((x) => x.row.id);
    const byHand = ids.some((id) => id in cuts || id in titles || id in shares);
    return [
      { label: "Place", run: () => set(ids, "take", "Yes"), off: !ids.some((id) => out.has(id)) },
      { label: "Leave out", run: () => set(ids, "take", "No"), off: ids.every((id) => out.has(id)) },
      { label: "Back to as suggested", run: () => { const drop = <T,>(o: Record<string, T>) => Object.fromEntries(Object.entries(o).filter(([k]) => !ids.includes(k))) as Record<string, T>; cuts = drop(cuts); titles = drop(titles); shares = drop(shares); }, off: !byHand, sep: true },
    ];
  }

  /** The picked row's sheet as it'd be, made on a copy. */
  let picked = $state("");
  const shown = $derived(byKey.get(picked)?.sheet ?? rows.find((r) => r.sheet !== undefined)?.sheet);
  const preview = $derived.by(() => {
    if (shown === undefined) return undefined;
    const p = clone(project);
    const page = placeModuleSheets(p, rows.filter((r) => r.sheet === shown).map((r) => ({ ...r, sheet: 0 })), at, boundary, pct)[0];
    return page ? { project: p, page, number: at + shown, map: rows.some((r) => r.sheet === shown && r.map) } : undefined;
  });
  const under = $derived(rows.filter((r) => r.sheet === shown).flatMap((r) => r.plant));

  function place() {
    const them = rows.filter((r) => r.sheet !== undefined);
    const many = n;
    const [a, b, plant] = [at, at + n - 1, them.some((r) => r.plant.length)];
    let first = "";
    if (!editor.apply((p) => { const made = placeModuleSheets(p, them, at, boundary, pct); first = made[0]?.id ?? ""; })) return;
    onclose();
    if (first) {
      editor.mode = "draft";
      editor.pageId = first;
    }
    editor.flash(`Placed ${many === 1 ? "a sheet" : `${many} sheets`}, ${span(a, b)}, as one undo.${plant ? " Their plant is in To draw, module by module" : ""}`, plant ? { label: "To draw", run: () => (editor.open.todraw = true) } : undefined);
  }
</script>

<PlaceFrame store="placesheets" width={1380} {project} bind:start {at} {n} {preview} {onclose} onplace={place}
  none={rows.length ? "" : "Every module's drawn already. Take a module's view off its sheet, or shorten its channels there, and it's offered here again."}
  note={preview?.map ? "The controller map, from Annotate: it follows Design by itself." : under.length ? `${under.length} plant go under it, from To draw.` : "No plant is on its channels yet."}
  foot="Draws the modules, as one undo. Their plant stays yours to draw.">
  {#snippet extra()}
    <label title="Field equipment goes below it. Its height is where most of your module sheets have it"><input type="checkbox" bind:checked={lined} /> Panel boundary, down</label>
    <input type="number" min="20" max="88" bind:value={line} disabled={!lined} aria-label="How far down the boundary is" />
    <label title="How much of the sheet's width a module is spread over: its channels go further apart, to line up with their plant. Never narrower than its terminals need">Module width <input type="number" min={WIDE_FROM} max={WIDE_TO} step="5" bind:value={wide} /> %</label>
    <label title="The most channels on one view. Empty, as many as fit with their plant under them">Channels a view, at most <input class="most" type="number" min="1" max="64" placeholder="all that fit" bind:value={most} /></label>
  {/snippet}
  {#snippet grid()}
    <DataGrid {groups} cols={COLS} store="placesheets" label="The sheets it would make" freeze="sheet" ordered {editable} {choices}
      oncommit={(row, c, v) => set([row.id], c, v)}
      oncommitmany={(rs, c, v) => set(rs.map((r) => r.id), c, v)}
      onsetmany={(sets) => sets.forEach((s) => set([s.row.id], s.col, s.value))}
      onpick={(p) => (picked = p.rows[p.rows.length - 1]?.row.id ?? picked)}
      {menuItems}
      count="{rows.length} view{rows.length === 1 ? '' : 's'} on {n} sheet{n === 1 ? '' : 's'}" />
  {/snippet}
</PlaceFrame>

<style>
  .most {
    width: 6.5em !important;
  }
</style>
