<script lang="ts">
  import { allDetails, CAPTION_MM, DETAIL_ZOOMS, detailSpace, fitZoom, frameOf, gaCandidates, kindPlural, zoomText, type GaCandidate } from "../../core/ga";
  import { rotateGaItems, updateGaItem } from "../../core/ops";
  import { displayTag } from "../../core/tags";
  import type { Editor, GaPlace } from "../editor.svelte";
  import { onDestroy, tick } from "svelte";
  import Modal from "./Modal.svelte";

  /**
   * Place parts… (design-v0.2 §8): every panel part from the schematic not
   * yet on a GA, with search. Pick one, then click on the GA sheet to place
   * it. Door devices go on a door front; the rest on the backplate (or a
   * door back).
   */
  let { editor, onclose }: { editor: Editor; onclose: () => void } = $props();

  let q = $state("");
  const page = $derived(editor.page);
  const all = $derived(gaCandidates(editor.project, (el) => displayTag(el, editor.project)));
  const view = $derived(page.ga?.view);
  const fits = (c: GaCandidate) => !!view && (view === "door-front" ? c.door : !c.door) && !(view === "door-front" && page.ga?.of);
  const key = (c: Pick<GaCandidate, "refs" | "part" | "modules">) => (c.modules ? c.modules.map((m) => m.id).join(",") : c.refs.join(",")) + (c.part ? `#${c.part}` : "");
  const picked = $derived(editor.gaPlace ? key(editor.gaPlace) : "");
  // Place parts (v0.8 E181): one list, a chip for each kind, sorted by any column; Ctrl follows it as shown (E179).
  /** The kind shown, or every kind. */
  let only: string | null = $state(null);
  type PCol = "tag" | "kind" | "text" | "code" | "size";
  let partSort: { col: PCol; down: boolean } = $state({ col: "tag", down: false });
  const here = $derived(all.filter(fits));
  /** Each kind with parts left here, and how many. */
  const kinds = $derived.by(() => {
    const m = new Map<string, number>();
    for (const c of here) m.set(c.kind, (m.get(c.kind) ?? 0) + 1);
    return [...m].sort((a, b) => a[0].localeCompare(b[0]));
  });
  $effect(() => {
    // A kind with nothing left goes back to All.
    if (only && !kinds.some(([k]) => k === only)) only = null;
  });
  const natural = (a: string, b: string) => a.localeCompare(b, undefined, { numeric: true, sensitivity: "base" });
  const shown = $derived.by(() => {
    const s = q.trim().toLowerCase();
    const list = here.filter((c) => (!only || c.kind === only) && (!s || `${c.label} ${c.kind} ${c.text ?? ""} ${c.code ?? ""} ${c.w}×${c.h} ${c.sheet}`.toLowerCase().includes(s)));
    const v = (c: GaCandidate): string => (partSort.col === "kind" ? c.kind : partSort.col === "text" ? (c.text ?? "") : partSort.col === "code" ? (c.code ?? "") : c.label);
    const sorted = [...list].sort((a, b) => (partSort.col === "size" ? a.w * a.h - b.w * b.h : natural(v(a), v(b))) || natural(a.label, b.label));
    return partSort.down ? sorted.reverse() : sorted;
  });
  /** How many this sheet takes in all, placed or not: the project with nothing on a layout. */
  const total = $derived.by(() => {
    if (view === "detail" || !page.ga) return 0;
    const bare = { ...editor.project, pages: editor.project.pages.map((pg) => (pg.ga ? { ...pg, gaItems: [] } : pg)) };
    return gaCandidates(bare, (el) => displayTag(el, editor.project)).filter(fits).length;
  });
  const sheetName = $derived(view === "door-front" ? "door front" : view === "door-back" ? "door back" : "backplate");
  const asPlace = (c: GaCandidate): GaPlace => ({ refs: c.refs, w: c.w, h: c.h, label: c.label, ...(c.part ? { part: c.part } : {}), ...(c.modules ? { modules: c.modules } : {}) });
  /** The row after the one picked up, in the list as it's shown. */
  const nextRow = $derived.by(() => {
    if (!picked) return null;
    const i = shown.findIndex((c) => key(c) === picked);
    return i >= 0 ? (shown[i + 1] ?? null) : null;
  });
  const pickedRow = $derived(picked ? (here.find((c) => key(c) === picked) ?? null) : null);
  $effect(() => {
    editor.placeNext = view !== "detail" && nextRow ? asPlace(nextRow) : null;
  });
  onDestroy(() => (editor.placeNext = null));
  // The row picked up is scrolled into view.
  let listEl: HTMLElement | undefined = $state();
  $effect(() => {
    const k = picked;
    if (!k || !listEl) return;
    void tick().then(() => listEl?.querySelector("tr.active")?.scrollIntoView({ block: "nearest" }));
  });
  function sortOn(col: PCol) {
    partSort = partSort.col === col ? { col, down: !partSort.down } : { col, down: false };
  }
  const partHeads: { col: PCol; label: string }[] = [
    { col: "tag", label: "Tag" },
    { col: "kind", label: "Kind" },
    { col: "text", label: "Label" },
    { col: "code", label: "Colour" },
    { col: "size", label: "Size" },
  ];
  /** Parts that go on the other kind of sheet: counted, not listed. */
  const elsewhere = $derived(all.filter((c) => !fits(c)));
  const doorElsewhere = $derived(elsewhere.filter((c) => c.door).length);

  // Place detail… (v0.8 E193): a table of every detail in the project, placed or not, each edited in its row: its name,
  // its scale and its turn, the same the detail's and its frame's Properties hold. Each is shown in one frame only.
  /** A scale and a turn chosen for a detail not shown yet, used when it's placed. */
  let chosen: Record<string, { zoom?: number; turned?: boolean }> = $state({});
  type Col = "letter" | "name" | "scale" | "drawn" | "shown" | "size";
  let sortBy: Col = $state("letter");
  const rows = $derived.by(() => {
    const s = q.trim().toLowerCase();
    const list = allDetails(editor.project)
      .filter((d) => `${d.it.letter} ${d.it.text ?? ""}`.toLowerCase().includes(s))
      .map((d) => {
        const fr = frameOf(editor.project, d.it.id);
        const zoom = fr ? (fr.it.zoom ?? 1) : (chosen[d.it.id]?.zoom ?? fitZoom(d.it.w, d.it.h));
        const turned = fr ? !!fr.it.turned : !!chosen[d.it.id]?.turned;
        const [w, h] = turned ? [d.it.h * zoom, d.it.w * zoom] : [d.it.w * zoom, d.it.h * zoom];
        const sp = detailSpace();
        const fits = w <= sp.w - 10 && h + CAPTION_MM <= sp.h - 10;
        return { d, fr, zoom, turned, w: Math.round(w), h: Math.round(h), fits };
      });
    const key = (r: (typeof list)[number]): string | number =>
      sortBy === "name" ? (r.d.it.text ?? "") : sortBy === "scale" ? -r.zoom : sortBy === "drawn" ? r.d.page.number : sortBy === "shown" ? (r.fr?.page.number ?? 9999) : sortBy === "size" ? r.w * r.h : (r.d.it.letter ?? "");
    return [...list].sort((a, b) => {
      const ka = key(a);
      const kb = key(b);
      return typeof ka === "number" && typeof kb === "number" ? ka - kb : String(ka).localeCompare(String(kb), undefined, { numeric: true });
    });
  });
  type Row = (typeof rows)[number];
  function rename(r: Row, text: string) {
    editor.apply((p) => updateGaItem(p, r.d.page.id, r.d.it.id, { text }));
  }
  function rescale(r: Row, zoom: number) {
    if (r.fr) editor.apply((p) => updateGaItem(p, r.fr!.page.id, r.fr!.it.id, { zoom }));
    else chosen = { ...chosen, [r.d.it.id]: { ...chosen[r.d.it.id], zoom } };
  }
  function turn(r: Row) {
    if (r.fr) editor.apply((p) => rotateGaItems(p, r.fr!.page.id, [r.fr!.it.id]));
    else chosen = { ...chosen, [r.d.it.id]: { ...chosen[r.d.it.id], turned: !r.turned } };
  }
  function place(r: Row) {
    editor.tool = "select";
    editor.gaPlace =
      editor.gaPlace?.detail === r.d.it.id ? null : { refs: [], detail: r.d.it.id, w: r.w, h: r.h, label: `detail ${r.d.it.letter}`, zoom: r.zoom, ...(r.turned ? { turned: true as const } : {}) };
    if (editor.gaPlace)
      editor.flash(
        r.fits
          ? `Click on the sheet to place detail ${r.d.it.letter} at ${zoomText(r.zoom)}.`
          : `Detail ${r.d.it.letter} is too big for a sheet at ${zoomText(r.zoom)}: pick a smaller scale, turn it, or place it and let it run over.`,
      );
  }
  const heads: { col: Col; label: string }[] = [
    { col: "letter", label: "Detail" },
    { col: "name", label: "Name" },
    { col: "scale", label: "Scale" },
    { col: "drawn", label: "Drawn on" },
    { col: "shown", label: "Shown on" },
    { col: "size", label: "Size" },
  ];

  function pick(c: GaCandidate) {
    if (!fits(c)) return;
    editor.tool = "select";
    editor.gaPlace = picked === key(c) ? null : asPlace(c);
    if (editor.gaPlace) editor.flash(`Click on the sheet to place ${c.label}; Alt and click places it and picks up the next. Devices snap onto a DIN rail.`);
  }
</script>

<Modal title={view === "detail" ? "Place detail" : "Place parts"} store="place-parts" width={view === "detail" ? 740 : 560} {onclose}>
  <input class="search" type="search" placeholder={view === "detail" ? "Find a detail…" : "Find a part…"} bind:value={q} />
  {#if view === "detail"}
    <div class="table">
      <table>
        <thead>
          <tr>
            {#each heads as h (h.col)}<th><button class="head" class:on={sortBy === h.col} onclick={() => (sortBy = h.col)}>{h.label}</button></th>{/each}
            <th>Turned</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          {#each rows as r (r.d.it.id)}
            <tr class:active={editor.gaPlace?.detail === r.d.it.id}>
              <td>{r.d.it.letter}</td>
              <td><input value={r.d.it.text ?? ""} placeholder="e.g. LAMP PLATE" onchange={(e) => rename(r, e.currentTarget.value)} /></td>
              <td>
                <select value={String(r.zoom)} onchange={(e) => rescale(r, Number(e.currentTarget.value))}>
                  {#each DETAIL_ZOOMS as z (z)}<option value={String(z)}>{zoomText(z)}</option>{/each}
                </select>
              </td>
              <td>{r.d.page.number}</td>
              <td>{r.fr ? r.fr.page.number : "Not shown yet"}</td>
              <td class="num" class:over={!r.fits} title={r.fits ? "Its size on paper at this scale" : "Too big for a detail sheet at this scale"}>{r.w} × {r.h}</td>
              <td><button class="small" class:on={r.turned} onclick={() => turn(r)} title="A quarter turn: its detail drawn on its side, its caption upright">{r.turned ? "Turned" : "Rotate"}</button></td>
              <td class="acts">
                {#if !r.fr}<button class="small" onclick={() => place(r)}>Place</button>{/if}
                <button class="small" onclick={() => editor.goTo(r.fr ? r.fr.it.id : r.d.it.id)}>Show</button>
              </td>
            </tr>
            {#if !r.fits}<tr class="note"><td></td><td colspan="7">Too big for a detail sheet at {zoomText(r.zoom)}: pick a smaller scale, or turn it.</td></tr>{/if}
          {:else}
            <tr><td colspan="8" class="hint">No details yet. Draw one with the Detail tool on a backplate or door sheet, or click an item with it.</td></tr>
          {/each}
        </tbody>
      </table>
    </div>
  {:else if !page.ga}
    <p class="hint">Open a GA sheet to place parts on it.</p>
  {:else if view === "door-front" && page.ga.of}
    <p class="hint">This sheet shows a door laid out on another sheet: place its devices there.</p>
  {/if}
  {#if view !== "detail" && page.ga && !(view === "door-front" && page.ga.of)}
    <p class="count">{sheetName} · {here.length} left of {total}</p>
    {#if kinds.length}
      <div class="chips">
        <button class="chip" class:on={!only} onclick={() => (only = null)}>All {here.length}</button>
        {#each kinds as [k, n] (k)}<button class="chip" class:on={only === k} onclick={() => (only = k)}>{kindPlural(k)} {n}</button>{/each}
      </div>
    {/if}
    <div class="table" bind:this={listEl}>
      <table class="parts">
        <thead>
          <tr>
            {#each partHeads as h (h.col)}<th><button class="head" class:on={partSort.col === h.col} onclick={() => sortOn(h.col)}>{h.label}{partSort.col === h.col ? (partSort.down ? " ▾" : " ▴") : ""}</button></th>{/each}
          </tr>
        </thead>
        <tbody>
          {#each shown as c (key(c))}
            <tr class:active={picked === key(c)} onclick={() => pick(c)} title={`Sheet ${c.sheet}. Click to pick it up, then click on the sheet to place it`}>
              <td class="tagc">{c.label}</td>
              <td>{c.kind}</td>
              <td class="textc">{c.text ?? ""}</td>
              <td>{c.code ?? ""}</td>
              <td class="num">{c.w} × {c.h}</td>
            </tr>
          {:else}
            <tr><td colspan="5" class="hint">{q ? `Nothing to place here matches “${q}”.` : "Nothing more from the schematic goes on this sheet."}</td></tr>
          {/each}
        </tbody>
      </table>
    </div>
    <p class="foot">
      {#if pickedRow}
        Picked up: <b>{pickedRow.label}</b>. {nextRow ? `Alt and click places it and picks up ${nextRow.label}.` : "It's the last in the list: Alt and click picks up nothing more."}
      {:else}
        Pick a part, then click on the sheet to place it. Hold Alt as you click to pick up the next in the list.
      {/if}
    </p>
  {/if}
  {#if elsewhere.length && view !== "detail"}
    <p class="hint">
      {#if doorElsewhere}{doorElsewhere} door device{doorElsewhere === 1 ? "" : "s"} go{doorElsewhere === 1 ? "es" : ""} on a door front.{/if}
      {#if elsewhere.length - doorElsewhere}{elsewhere.length - doorElsewhere} part{elsewhere.length - doorElsewhere === 1 ? "" : "s"} go on the backplate (or a door back).{/if}
    </p>
  {/if}
  {#if view !== "detail"}<p class="hint">Sizes are generic until you pick a real device for a part from the device table (in its properties).</p>{/if}
</Modal>

<style>
  .search {
    width: 100%;
    box-sizing: border-box;
    margin-bottom: 6px;
  }
  .hint {
    font-size: 12px;
    color: var(--text-3);
    margin: 4px 0;
  }
  .table {
    max-height: 55vh;
    overflow: auto;
  }
  .count {
    font-size: 12px;
    color: var(--text-2);
    margin: 2px 0 4px;
  }
  .chips {
    display: flex;
    flex-wrap: wrap;
    gap: 4px;
    margin-bottom: 6px;
  }
  .chip {
    font-size: 12px;
    padding: 1px 8px;
    border-radius: 10px;
  }
  .chip.on {
    border-color: var(--accent);
    background: var(--picked);
  }
  table.parts tbody tr {
    cursor: pointer;
  }
  table.parts tbody tr:hover td {
    background: var(--raised);
  }
  td.textc {
    max-width: 180px;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .foot {
    font-size: 12px;
    color: var(--text-2);
    margin: 6px 0 2px;
  }
  table {
    border-collapse: collapse;
    width: 100%;
    font-size: 12px;
  }
  th,
  td {
    text-align: left;
    padding: 2px 4px;
    border-bottom: 1px solid var(--line);
    white-space: nowrap;
  }
  th .head {
    border: none;
    background: none;
    font-weight: 600;
    padding: 0;
    cursor: pointer;
  }
  th .head.on {
    text-decoration: underline;
  }
  td input {
    width: 140px;
  }
  tr.active td {
    background: var(--picked);
  }
  td.num.over {
    color: var(--warn);
  }
  tr.note td {
    color: var(--warn);
    font-size: 11px;
    border-bottom: none;
  }
  .small.on {
    border-color: var(--accent);
  }
  .acts {
    display: flex;
    gap: 4px;
  }
</style>
