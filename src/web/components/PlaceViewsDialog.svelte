<script lang="ts">
  /**
   * *Place views and details* (v0.9 E535, ruled 26 Dec 2026, 23:33 on mock-up 06 and 23:43 on mock-up 06b; *Place
   * detail…* before, v0.8 E193, and the browser's *Views*, v0.9 E1, E119): on a layout sheet, laid out as the Panel and
   * Devices windows are. A list at its left: *Views*, each of the panel's surfaces and where it's shown, then *Details*,
   * each folding (P24), one not shown yet in amber. The one picked at its right: a picture of it as it'll be drawn, its
   * scale before it's placed (the largest that fits to start, v0.9 E534), *Rotate*, where it's shown, and *Place on this
   * sheet*; a row dragged onto the sheet places it there too.
   */
  import { allDetails, CAPTION_MM, DETAIL_ZOOMS, detailSpace, fitViewScale, fitZoom, frameOf, GA_ORIGIN, isView, viewRect, viewScales, zoomText } from "../../core/ga";
  import { AREA_MM, UNIT_MM } from "../../core/geometry";
  import type { GaItem, Page } from "../../core/model";
  import { rotateGaItems, updateGaItem } from "../../core/ops";
  import { surfacesOf } from "../../core/panel";
  import type { Editor, GaPlace } from "../editor.svelte";
  import Modal from "./Modal.svelte";
  import Sheet from "./Sheet.svelte";

  let { editor, onclose }: { editor: Editor; onclose: () => void } = $props();
  /** Its window, folded to its bar when it goes to what's on the drawing (v0.9 E527). */
  let win: { fold: () => void } | undefined = $state();

  const project = $derived(editor.project);
  const page = $derived(editor.page);
  let q = $state("");
  type Key = `v:${string}` | `d:${string}`;
  let picked: Key | null = $state(null);
  /** Its groups opened (P24: every one folded as it opens). */
  let opened: ("views" | "details")[] = $state([]);
  /** A scale and a turn chosen for one not shown yet, used as it's placed (as the detail table's were, v0.8 E193). */
  let chosen: Record<string, { zoom?: number; turned?: boolean }> = $state({});

  /** Where a view or a detail's frame is shown: its sheet and the frame, or none. */
  type Shown = { page: Page; it: GaItem } | null;
  interface Row {
    key: Key;
    kind: "view" | "detail";
    id: string;
    name: string;
    shown: Shown;
    /** Its size on paper and its scale, as it'll be placed or as it's placed. */
    zoom: number;
    turned: boolean;
    w: number;
    h: number;
    fits: boolean;
    /** The real size of what it shows, mm. */
    real: { w: number; h: number };
    scales: number[];
    /** Where it's drawn, for a detail: the sheet or surface it's a part of. */
    from?: Page;
  }
  const space = detailSpace();
  const fitsSheet = (w: number, h: number) => w <= space.w - 10 && h + CAPTION_MM <= space.h - 10;
  /** A view's first frame on a layout sheet, in sheet order (the one that sizes its surface's labels, v0.9 E534). */
  function viewsOf(id: string): { page: Page; it: GaItem }[] {
    return project.pages.filter((p) => p.ga?.view === "detail" && !p.surface).flatMap((p) => (p.gaItems ?? []).filter((it) => isView(it) && it.surface === id).map((it) => ({ page: p, it })));
  }
  const views = $derived(
    surfacesOf(project).map((s): Row => {
      const all = viewsOf(s.id);
      // Shown on this sheet first, else the first of its views.
      const shown = all.find((v) => v.page.id === page.id) ?? all[0] ?? null;
      const ch = chosen[`v:${s.id}`];
      const turned = shown ? !!shown.it.turned : !!ch?.turned;
      const zoom = shown ? (shown.it.zoom ?? 1) : (ch?.zoom ?? 1 / fitViewScale(project, s, turned));
      const r = viewRect(project, s);
      const [w, h] = turned ? [r.h * zoom, r.w * zoom] : [r.w * zoom, r.h * zoom];
      return { key: `v:${s.id}`, kind: "view", id: s.id, name: s.title, shown, zoom, turned, w: Math.round(w), h: Math.round(h), fits: fitsSheet(w, h), real: { w: Math.round(r.w), h: Math.round(r.h) }, scales: viewScales(s).map((n) => 1 / n) };
    }),
  );
  const details = $derived(
    allDetails(project)
      .map((d): Row => {
        const fr = frameOf(project, d.it.id);
        const ch = chosen[`d:${d.it.id}`];
        const zoom = fr ? (fr.it.zoom ?? 1) : (ch?.zoom ?? fitZoom(d.it.w, d.it.h));
        const turned = fr ? !!fr.it.turned : !!ch?.turned;
        const [w, h] = turned ? [d.it.h * zoom, d.it.w * zoom] : [d.it.w * zoom, d.it.h * zoom];
        const name = `${d.it.letter ?? "?"} · ${d.it.text?.trim() || "untitled"}`;
        return { key: `d:${d.it.id}`, kind: "detail", id: d.it.id, name, shown: fr, zoom, turned, w: Math.round(w), h: Math.round(h), fits: fitsSheet(w, h), real: { w: Math.round(d.it.w), h: Math.round(d.it.h) }, scales: DETAIL_ZOOMS, from: d.page };
      })
      .sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true })),
  );
  const found = (r: Row) => !q.trim() || r.name.toLowerCase().includes(q.trim().toLowerCase());
  const groups = $derived([
    { key: "views" as const, name: "Views", sub: "each surface whole", rows: views.filter(found), all: views },
    { key: "details" as const, name: "Details", sub: "a part drawn bigger", rows: details.filter(found), all: details },
  ]);
  const row = $derived([...views, ...details].find((r) => r.key === picked) ?? null);
  /** Where it's shown, said: *on this sheet*, *on sheet 12*, *on Backplate C1*, or not yet. */
  const whereShown = (r: Row) => (!r.shown ? "Not shown yet" : r.shown.page.id === page.id ? "on this sheet" : `on sheet ${r.shown.page.number}`);
  const fold = (k: "views" | "details") => (opened = opened.includes(k) ? opened.filter((x) => x !== k) : [...opened, k]);
  const allFolded = $derived(groups.every((g) => !opened.includes(g.key)));

  function setScale(r: Row, zoom: number) {
    if (r.shown) editor.apply((p) => updateGaItem(p, r.shown!.page.id, r.shown!.it.id, { zoom }));
    else chosen = { ...chosen, [r.key]: { ...chosen[r.key], zoom } };
  }
  function turn(r: Row) {
    if (r.shown) editor.apply((p) => rotateGaItems(p, r.shown!.page.id, [r.shown!.it.id]));
    else chosen = { ...chosen, [r.key]: { ...chosen[r.key], turned: !r.turned } };
  }
  /** The largest scale that fits (v0.9 E534), for it as it's turned now. */
  function fit(r: Row) {
    const zoom = r.kind === "view" ? 1 / fitViewScale(project, project.pages.find((p) => p.id === r.id)!, r.turned) : fitZoom(r.turned ? r.real.h : r.real.w, r.turned ? r.real.w : r.real.h);
    setScale(r, zoom);
  }
  /** What a click on the sheet (or a row let go on it) places: its frame at its scale and turn. */
  const placeOf = (r: Row): GaPlace => ({ refs: [], ...(r.kind === "view" ? { surface: r.id } : { detail: r.id }), w: r.w, h: r.h, label: r.kind === "view" ? `a view of ${r.name}` : `detail ${r.name}`, zoom: r.zoom, ...(r.turned ? { turned: true as const } : {}) });
  /** *Place on this sheet*: picked up, a click on the sheet puts it there; again, put down. */
  function place(r: Row) {
    editor.tool = "select";
    const same = r.kind === "view" ? editor.gaPlace?.surface === r.id : editor.gaPlace?.detail === r.id;
    editor.gaPlace = same ? null : placeOf(r);
    if (editor.gaPlace)
      editor.flash(r.fits ? `Click on the sheet to place ${placeOf(r).label} at ${zoomText(r.zoom)}.` : `${r.kind === "view" ? r.name : `Detail ${r.name}`} is too big for a sheet at ${zoomText(r.zoom)}: pick a smaller scale, turn it, or place it and let it run over.`);
  }
  /** *Show ↗* (as the window's rows had it): to its frame on its sheet, the window folding to its bar (v0.9 E527). */
  function show(r: Row) {
    editor.goTo(r.shown ? r.shown.it.id : r.id);
    win?.fold();
  }
  /** A row dragged onto the sheet (v0.9 E535): what it places is held till it's let go. */
  function dragStart(e: DragEvent, r: Row) {
    if (!canPlace(r)) return e.preventDefault();
    editor.placeDrag = placeOf(r);
    e.dataTransfer?.setData("text/plain", r.name);
    if (e.dataTransfer) e.dataTransfer.effectAllowed = "copy";
  }
  /** A detail is shown in one frame only (v0.8 E193); a surface can have a view on as many sheets as it's wanted on. */
  const canPlace = (r: Row) => r.kind === "view" || !r.shown;

  /**
   * Its picture (v0.9 E535, mock-up 06b): a frame of it on a sheet of its own, as the layout sheet would draw it, the
   * picture cut to the frame and its caption.
   */
  const preview = $derived.by(() => {
    if (!row || !page.ga) return null;
    const x = space.x + 5;
    const y = space.y + 5;
    const it: GaItem = { id: "preview", kind: "frame", ...(row.kind === "view" ? { surface: row.id } : { detail: row.id }), x, y, w: row.w, h: row.h, zoom: row.zoom, ...(row.turned ? { turned: true as const } : {}) };
    const pg: Page = { ...page, id: `${page.id}#preview`, elements: [], gaItems: [it] };
    const ox = AREA_MM.x + GA_ORIGIN[0] * UNIT_MM;
    const oy = AREA_MM.y + GA_ORIGIN[1] * UNIT_MM;
    return { pg, box: `${ox + x - 3} ${oy + y - 3} ${row.w + 6} ${row.h + CAPTION_MM + 6}` };
  });
</script>

<Modal bind:this={win} title="Place views and details" store="place-views" width={920} away={!!editor.gaPlace} {onclose}>
  {#if !page.ga || page.surface}<p class="off">Pick a layout sheet to place on</p>{/if}
  <div class="sview" class:greyed={!page.ga || page.surface} inert={!page.ga || !!page.surface}>
    <div class="pt-slist list">
      <div class="pt-lhead">
        <input class="find" type="search" placeholder="Find a view or a detail…" bind:value={q} aria-label="Find a view or a detail" />
        <button class="small" onclick={() => (opened = allFolded ? ["views", "details"] : [])} title="Open both groups, or fold them away">{allFolded ? "Expand all" : "Collapse all"}</button>
      </div>
      {#each groups as g (g.key)}
        {@const left = g.all.filter((r) => !r.shown).length}
        <button class="ghead" onclick={() => fold(g.key)} aria-expanded={opened.includes(g.key)}>
          <span class="caret">{opened.includes(g.key) ? "▾" : "▸"}</span>
          <strong>{g.name}</strong>
          <span class="gsub">{g.all.length}, {g.sub}{#if left}, <span class="amber">{left} not shown yet</span>{/if}</span>
        </button>
        {#if opened.includes(g.key)}
          {#each g.rows as r (r.key)}
            <button class="pt-srow vrow" class:picked={picked === r.key} draggable={canPlace(r)} ondragstart={(e) => dragStart(e, r)} ondragend={() => (editor.placeDrag = null)} onclick={() => (picked = r.key)} title={canPlace(r) ? "Pick it to see it, or drag it onto the sheet" : "Shown already: a detail is shown in one frame"}>
              <span class="vname">{r.name}</span>
              <span class="pt-ssub" class:amber={!r.shown}>{r.kind === "detail" ? `${zoomText(r.zoom)} · ` : ""}{whereShown(r)}</span>
            </button>
          {:else}
            <p class="hint pad">{q.trim() ? `No ${g.key === "views" ? "view" : "detail"} matches “${q.trim()}”.` : g.key === "views" ? "The panel has no surfaces yet." : "No details yet: draw one with the Detail tool on a surface in Panel, or click an item with it."}</p>
          {/each}
        {/if}
      {/each}
    </div>
    <div class="page">
      {#if !row}
        <p class="hint pad">Pick a view or a detail in the list: its picture, its scale and where it's shown open here, to place it on this sheet.</p>
      {:else}
        <div class="phead">
          <strong class="pname">{row.name}</strong>
          <span class="psub">{row.kind === "view" ? "a view of the whole surface" : `a detail, drawn on ${row.from?.surface ? row.from.title : `sheet ${row.from?.number}`}`} · {row.real.w} × {row.real.h} mm</span>
        </div>
        <div class="body">
          <div class="pic" class:over={!row.fits}>
            {#if preview}
              <svg viewBox={preview.box} preserveAspectRatio="xMidYMid meet" role="img" aria-label="{row.name} as it'll be drawn">
                <Sheet {project} page={preview.pg} />
              </svg>
            {/if}
          </div>
          <div class="kv">
            <span class="k">Scale</span>
            <span class="v">
              <select value={String(row.zoom)} onchange={(e) => setScale(row, Number(e.currentTarget.value))} aria-label="Scale">
                {#if !row.scales.some((z) => Math.abs(z - row.zoom) < 1e-9)}<option value={String(row.zoom)}>{zoomText(row.zoom)}</option>{/if}
                {#each row.scales as z (z)}<option value={String(z)}>{zoomText(z)}</option>{/each}
              </select>
              <button class="small" onclick={() => fit(row)} title="The largest scale it fits a layout sheet at">Fit</button>
              <span class="dim" class:amber={!row.fits}>{row.w} × {row.h} mm on the sheet{row.fits ? "" : ": too big for a layout sheet at this scale"}</span>
            </span>
            <span class="k">Turned</span>
            <span class="v"><button class="small" class:on={row.turned} onclick={() => turn(row)} title="A quarter turn: drawn on its side, its caption upright">{row.turned ? "Turned" : "Rotate"}</button></span>
            <span class="k">Shown</span>
            <span class="v">
              {#if row.shown}{row.shown.page.id === page.id ? `On this sheet, ${page.number}` : `On sheet ${row.shown.page.number}`} <button class="link" onclick={() => show(row)} title="Go to it on its sheet">Show ↗</button>
              {:else}<span class="amber">Not shown yet</span>{/if}
            </span>
            {#if row.kind === "view"}
              {@const first = viewsOf(row.id)[0]}
              <span class="k">Its labels</span>
              <span class="v dim">{first ? `Sized for its first view's scale, ${zoomText(first.it.zoom ?? 1)}` : "Sized for the scale it's first placed at"}</span>
            {/if}
          </div>
          <div class="placeline">
            {#if canPlace(row)}
              {@const held = row.kind === "view" ? editor.gaPlace?.surface === row.id : editor.gaPlace?.detail === row.id}
              <button class="primary" class:on={held} disabled={!page.ga || !!page.surface} onclick={() => place(row)}>{held ? "Picked up: click on the sheet" : "Place on this sheet"}</button>
              <span class="dim">or drag it from the list onto the sheet{row.kind === "view" && row.shown ? ": another view of it" : ""}</span>
            {:else}
              <span class="dim">Shown already: a detail is shown in one frame. Show ↗ goes to it.</span>
            {/if}
          </div>
          <p class="hint">A view is a whole surface at a scale of its own; a detail, a part of one drawn bigger. A view's scale is chosen as it's placed, the largest that fits to start; a surface's labels are sized for its first view's.</p>
        </div>
      {/if}
    </div>
  </div>
</Modal>

<style>
  .off {
    margin: 0 0 8px;
    color: var(--text-3);
  }
  .greyed {
    opacity: 0.45;
  }
  .sview {
    display: grid;
    grid-template-columns: 280px minmax(0, 1fr);
    gap: 12px;
    min-height: 440px;
    max-height: 70vh;
  }
  .list {
    overflow: auto;
  }
  .find {
    flex: 1;
    min-width: 0;
  }
  .small {
    font-size: 12px;
    padding: 2px 8px;
  }
  .small.on {
    border-color: var(--accent);
  }
  .ghead {
    display: flex;
    align-items: baseline;
    gap: 6px;
    width: 100%;
    padding: 7px 10px;
    border: none;
    border-bottom: 1px solid var(--line);
    border-radius: 0;
    background: none;
    text-align: left;
    cursor: pointer;
  }
  .caret {
    width: 1em;
    color: var(--text-3);
  }
  .gsub {
    margin-left: auto;
    font-size: 12px;
    color: var(--text-2);
  }
  .vrow {
    display: grid;
    gap: 2px;
    width: 100%;
    padding: 6px 10px 6px 26px;
    border: none;
    border-bottom: 1px solid var(--line);
    border-radius: 0;
    background: none;
    text-align: left;
    cursor: pointer;
  }
  .vname {
    font-size: 13px;
  }
  .amber {
    color: var(--warn);
  }
  .pt-ssub.amber {
    color: var(--warn);
  }
  .page {
    min-width: 0;
    overflow: auto;
    border: 1px solid var(--line);
    border-radius: 6px;
    background: var(--panel);
  }
  .phead {
    display: flex;
    align-items: baseline;
    flex-wrap: wrap;
    gap: 8px;
    padding: 10px 12px;
    border-bottom: 1px solid var(--line);
  }
  .pname {
    font-size: 15px;
  }
  .psub {
    font-size: 12px;
    color: var(--text-2);
  }
  .body {
    display: flex;
    flex-direction: column;
    gap: 10px;
    padding: 10px 12px;
  }
  /* Its picture on the paper's own white, as a sheet is (v0.9 E535). */
  .pic {
    height: 240px;
    border: 1px solid var(--line);
    border-radius: 4px;
    background: var(--paper);
  }
  .pic.over {
    border-color: var(--warn);
  }
  .pic svg {
    width: 100%;
    height: 100%;
    display: block;
  }
  .kv {
    display: grid;
    grid-template-columns: max-content minmax(0, 1fr);
    gap: 8px 14px;
    align-items: center;
    font-size: 13px;
  }
  .k {
    font-size: 12px;
    color: var(--text-2);
  }
  .v {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 6px;
  }
  .dim {
    font-size: 12px;
    color: var(--text-2);
  }
  .placeline {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 10px;
  }
  .primary {
    background: var(--fill);
    color: var(--on-fill);
    border-color: var(--fill);
  }
  .primary.on {
    background: var(--picked);
    color: var(--accent);
    border-color: var(--accent);
  }
  .link {
    border: none;
    background: none;
    padding: 0;
    color: var(--accent);
    cursor: pointer;
    font-size: 12px;
  }
  .hint {
    margin: 0;
    font-size: 12px;
    color: var(--text-3);
  }
  .pad {
    padding: 10px;
  }
</style>
