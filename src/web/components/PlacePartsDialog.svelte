<script lang="ts">
  import { allDetails, candidateFits, CAPTION_MM, DETAIL_ZOOMS, detailSpace, doorCutout, fitZoom, frameOf, gaCandidates, gaItemDevice, kindPlural, zoomText, type GaCandidate } from "../../core/ga";
  import { rotateGaItems, updateGaItem } from "../../core/ops";
  import { displayTag } from "../../core/tags";
  import type { Editor, GaPlace } from "../editor.svelte";
  import { onDestroy, tick, untrack } from "svelte";
  import GroupedList, { type ListGroup, type ListRow } from "./GroupedList.svelte";
  import type { GaItem } from "../../core/model";
  import Modal from "./Modal.svelte";

  /**
   * Place parts… (design-v0.2 §8): every panel part from the schematic not
   * yet on a GA, with search. Pick one, then click on the GA sheet to place
   * it. Door devices go on a door front; the rest on the backplate (or a
   * door back). It folds away while a part picked up is placed, and is back
   * once it's placed, unless Alt has picked up the next (v0.9 E125).
   */
  let { editor, onclose }: { editor: Editor; onclose: () => void } = $props();
  /** Its window, folded to its bar when it goes to a part on the drawing (v0.9 E527). */
  let win: { fold: () => void } | undefined = $state();

  let q = $state("");
  const page = $derived(editor.page);
  const all = $derived(gaCandidates(editor.project, (el) => displayTag(el, editor.project)));
  const view = $derived(page.ga?.view);
  // A door's parts on a door, the rest on a backplate; a part whose device ticks both, on either (v0.9 E3).
  // A door's parts on a door, a side's on a side, the rest on a backplate; a part whose device ticks more, on each (v0.9 E3, E4).
  const fits = (c: GaCandidate) => !!view && candidateFits(c, view) && !(view === "door-front" && page.ga?.of);
  const key = (c: Pick<GaCandidate, "refs" | "part" | "modules">) => (c.modules ? c.modules.map((m) => m.id).join(",") : c.refs.join(",")) + (c.part ? `#${c.part}` : "");
  const picked = $derived(editor.gaPlace ? key(editor.gaPlace) : "");
  // Place parts to N1's standard (v0.9 E458, ruled 25 Dec 2026, 17:01, on mock-up 13; the Devices window's list before,
  // v0.8 E315): a search, then its filters as chips with counts, *All*, *Left to place*, *Placed* and *No device*, and
  // its order; its kinds headings with counts that fold; a part a line in columns. Placed parts stay listed under *All*
  // and *Placed*, quieter, *placed ✓*.
  let filter: "" | "left" | "placed" | "nodevice" = $state("left");
  let order: "tag" | "label" | "sheet" | "size" = $state("tag");
  /** Its kinds opened (v0.9 E469, P24): every one folded as it opens. */
  let opened: string[] = $state([]);
  const here = $derived(all.filter(fits));
  const natural = (a: string, b: string) => a.localeCompare(b, undefined, { numeric: true, sensitivity: "base" });
  /** Everything this sheet takes, placed or not: the project with nothing on a layout. */
  const every = $derived.by(() => {
    if (view === "detail" || !page.ga) return [];
    const bare = { ...editor.project, pages: editor.project.pages.map((pg) => (pg.ga ? { ...pg, gaItems: [] } : pg)) };
    return gaCandidates(bare, (el) => displayTag(el, editor.project)).filter(fits);
  });
  const total = $derived(every.length);
  const leftKeys = $derived(new Set(here.map(key)));
  /** Each kind this sheet takes, and how many. */
  // Its kinds in alphabetical order, as they're named (v0.9 E469, ruled 16:56).
  const kinds = $derived([...new Set(every.map((c) => c.kind))].sort((a, b) => kindPlural(a).localeCompare(kindPlural(b))));
  /** A part that takes a device and has none (*No device*, amber in its row): a controller's modules and a handle take none here. */
  const noDevice = (c: GaCandidate) => !c.modules && c.part !== "handle" && !gaItemDevice(editor.project, asItem(c));
  /** Its chips' counts (v0.9 E458), over everything this sheet takes. */
  const counts = $derived({ all: every.length, left: every.filter((c) => leftKeys.has(key(c))).length, placed: every.filter((c) => !leftKeys.has(key(c))).length, nodevice: every.filter(noDevice).length });
  const passes = (c: GaCandidate) => (filter === "left" ? leftKeys.has(key(c)) : filter === "placed" ? !leftKeys.has(key(c)) : filter === "nodevice" ? noDevice(c) : true);
  /** The rows as listed: searched, by its chip, in order. */
  const shown = $derived.by(() => {
    const s = q.trim().toLowerCase();
    const list = every.filter((c) => passes(c) && (!s || `${c.label} ${c.kind} ${c.text ?? ""} ${c.code ?? ""} ${c.w}×${c.h} ${c.sheet}`.toLowerCase().includes(s)));
    const v = (c: GaCandidate): string => (order === "label" ? (c.text ?? "") : c.label);
    return [...list].sort((a, b) => (order === "size" ? b.w * b.h - a.w * a.h : order === "sheet" ? a.sheet - b.sheet : natural(v(a), v(b))) || natural(a.label, b.label));
  });
  /** Grouped a kind each, in the kinds' order; the rows in a group as they're ordered. */
  const grouped = $derived(kinds.map((k) => ({ k, rows: shown.filter((c) => c.kind === k) })).filter((g) => g.rows.length));
  /** The rows in the order they're listed, folded groups too: what Alt picks up next follows it. */
  const listed = $derived(grouped.flatMap((g) => g.rows));
  const asPlace = (c: GaCandidate): GaPlace => ({ refs: c.refs, w: c.w, h: c.h, label: c.label, ...(c.part ? { part: c.part } : {}), ...(c.modules ? { modules: c.modules } : {}) });
  /** The row after the one picked up still to place, in the list as it's shown. */
  const nextRow = $derived.by(() => {
    if (!picked) return null;
    const i = listed.findIndex((c) => key(c) === picked);
    return i >= 0 ? (listed.slice(i + 1).find((c) => leftKeys.has(key(c))) ?? null) : null;
  });
  const pickedRow = $derived(picked ? (here.find((c) => key(c) === picked) ?? null) : null);
  $effect(() => {
    editor.placeNext = view !== "detail" && nextRow ? asPlace(nextRow) : null;
  });
  onDestroy(() => (editor.placeNext = null));
  // The row picked up is scrolled into view, its group opened.
  let listEl: HTMLElement | undefined = $state();
  $effect(() => {
    const k = picked;
    if (!k || !listEl) return;
    const g = untrack(() => grouped.find((x) => x.rows.some((c) => key(c) === k)));
    if (g && untrack(() => !opened.includes(g.k))) opened = untrack(() => [...opened, g.k]);
    void tick().then(() => listEl?.querySelector(`[data-list-row="${CSS.escape(k)}"]`)?.scrollIntoView({ block: "nearest" }));
  });
  /** Parts that go on the other kind of sheet: counted, not listed. */
  const elsewhere = $derived(all.filter((c) => !fits(c)));
  const doorElsewhere = $derived(elsewhere.filter((c) => c.door).length);
  /** What its device is, as its row says it (v0.8 E315). Strips aren't placed here: they're laid on their rails (v0.9 E397). */
  function asItem(c: GaCandidate): GaItem {
    return { id: "", kind: "device", x: 0, y: 0, w: c.w, h: c.h, refs: c.refs, ...(c.part ? { part: c.part } : {}) };
  }
  /** A part a line (v0.9 E458), its cells in the columns: its colour, its cut-out or size, its device. */
  function rowOf(c: GaCandidate): ListRow {
    const k = key(c);
    const placed = !leftKeys.has(k);
    const it = asItem(c);
    const dev = c.modules ? undefined : gaItemDevice(editor.project, it);
    const hole = (c.door || c.side) && c.part !== "handle" ? doorCutout(editor.project, it) : null;
    const mm = (n: number) => String(Math.round(n * 10) / 10);
    const cut = hole ? ("d" in hole ? `Ø${mm(hole.d)}` : `${mm(hole.w)} × ${mm(hole.h)}`) : "";
    const cells: ListRow["cells"] = [
      { key: "code", text: c.code ?? "–" },
      { key: "size", text: cut ? `${cut} cut-out` : `${c.w} × ${c.h}` },
      c.modules ? { key: "dev", text: `${c.modules.length} module${c.modules.length === 1 ? "" : "s"}` } : c.part === "handle" ? { key: "dev", text: "–" } : dev ? { key: "dev", text: dev.name } : { key: "dev", text: "no device", unset: true },
    ];
    return {
      id: k,
      title: c.label,
      ...(c.text ? { sub: c.text } : {}),
      cells,
      ...(placed ? { side: "placed ✓", done: true } : {}),
      ...(k === picked ? { status: { text: "picked up", tone: "picked" } } : nextRow && key(nextRow) === k ? { status: { text: "next with Alt", tone: "next" } } : {}),
    };
  }
  const listGroups = $derived<ListGroup[]>(grouped.map((g) => ({ key: g.k, label: kindPlural(g.k), rows: g.rows.map(rowOf) })));
  /** A row clicked: one to place is picked up; a placed one is picked on the sheet. */
  function onRow(id: string) {
    const c = every.find((x) => key(x) === id);
    if (!c) return;
    if (leftKeys.has(id)) return pick(c);
    const it = (page.gaItems ?? []).find((g) => key({ refs: g.refs ?? [], ...(g.part ? { part: g.part } : {}) }) === id || (g.refs ?? []).some((r) => c.refs.includes(r)));
    if (it) editor.selection = [it.id];
  }
  const KIND_NAME: Record<string, string> = { "door-front": "Door front", "door-back": "Inside the door", backplate: "Backplate" };
  /** The other kind of sheet, and what's left to place on it. */
  const otherLeft = $derived(view === "door-front" ? `backplate or inside the door ${elsewhere.length - doorElsewhere}` : `door front ${doorElsewhere}`);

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

<Modal bind:this={win} title={view === "detail" ? "Place detail" : "Place parts"} store="place-parts" width={view === "detail" ? 740 : 600} away={!!editor.gaPlace} {onclose}>
  <!-- Tiled, it stays off a layout (v0.8 E380): greyed, and back to life on the layout's tile. -->
  {#if !page.ga}<p class="off">Pick a layout to place on</p>{/if}
  <div class="parts" class:greyed={!page.ga} inert={!page.ga}>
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
              <td class="num" class:over={!r.fits} title={r.fits ? "Its size on paper at this scale" : "Too big for a layout sheet at this scale"}>{r.w} × {r.h}</td>
              <td><button class="small" class:on={r.turned} onclick={() => turn(r)} title="A quarter turn: its detail drawn on its side, its caption upright">{r.turned ? "Turned" : "Rotate"}</button></td>
              <td class="acts">
                {#if !r.fr}<button class="small" onclick={() => place(r)}>Place</button>{/if}
                <button class="small" onclick={() => (editor.goTo(r.fr ? r.fr.it.id : r.d.it.id), win?.fold())}>Show</button>
              </td>
            </tr>
            {#if !r.fits}<tr class="note"><td></td><td colspan="7">Too big for a layout sheet at {zoomText(r.zoom)}: pick a smaller scale, or turn it.</td></tr>{/if}
          {:else}
            <tr><td colspan="8" class="hint">No details yet. Draw one with the Detail tool on a backplate or door sheet, or click an item with it.</td></tr>
          {/each}
        </tbody>
      </table>
    </div>
  {:else if !page.ga}
    <p class="hint">Open the panel to place parts on it.</p>
  {:else if view === "door-front" && page.ga.of}
    <p class="hint">This sheet shows a door laid out on another sheet: place its devices there.</p>
  {/if}
  {#if view !== "detail" && page.ga && !(view === "door-front" && page.ga.of)}
    <p class="count"><b>{KIND_NAME[view ?? "backplate"]}</b> {here.length} left of {total} <span class="other">{otherLeft}</span></p>
    <div class="bar">
      <!-- Its filters as chips with counts (v0.9 E458, as N1's windows' head: P2), in place of its drop-downs. -->
      <span class="chips" role="group" aria-label="Show">
        {#each [["", `All ${counts.all}`], ["left", `Left to place ${counts.left}`], ["placed", `Placed ${counts.placed}`], ["nodevice", `No device ${counts.nodevice}`]] as [k, label] (k)}
          <button class="chip" class:on={filter === k} aria-pressed={filter === k} onclick={() => (filter = k as typeof filter)}>{label}</button>
        {/each}
      </span>
      <select bind:value={order} aria-label="Order">
        <option value="tag">By tag</option>
        <option value="label">By label</option>
        <option value="sheet">By sheet</option>
        <option value="size">Largest first</option>
      </select>
      <!-- *Expand all* at its head (v0.9 E469, P24). -->
      {#if listGroups.length}{@const ks = listGroups.map((g) => g.key)}{@const allF = ks.every((k) => !opened.includes(k))}<button class="small foldall" onclick={() => (opened = allF ? [...new Set([...opened, ...ks])] : opened.filter((k) => !ks.includes(k)))} title="Open every kind, or fold them all away">{allF ? "Expand all" : "Collapse all"}</button>{/if}
    </div>
    <div class="list" bind:this={listEl}>
      <GroupedList groups={listGroups} picked={picked || null} onpick={onRow} bind:opened noun="parts" columns={["Tag · label", "Colour", view === "door-front" || view?.startsWith("side") ? "Cut-out" : "Size", "Device"]} widths={["40px", "96px", "minmax(0, 120px)"]} />
      {#if !listGroups.length}
        <p class="hint pad">{q ? `Nothing to place here matches “${q}”.` : filter === "left" ? "Nothing more from the schematic goes on this sheet." : filter === "placed" ? "Nothing placed on this sheet yet." : filter === "nodevice" ? "Every part here has a device." : "Nothing from the schematic goes on this sheet."}</p>
      {/if}
    </div>
    <p class="foot">
      {#if pickedRow}
        <b>Picked up {pickedRow.label}.</b> Click places it. {nextRow ? `Alt+click places it and picks up ${nextRow.label}.` : "It's the last left to place: Alt+click picks up nothing more."}
      {:else}
        Pick a part, then click on the sheet to place it. Alt+click places it and picks up the next in the list.
      {/if}
    </p>
  {/if}
  <!-- What's left for the other kind of sheet is in the head line (v0.8 E315). -->
  {#if view !== "detail"}<p class="hint">Sizes are generic until you pick a real device for a part from the device table (in its properties).</p>{/if}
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
    font-size: 13px;
    color: var(--text-2);
    margin: 2px 0 6px;
    display: flex;
    gap: 8px;
    align-items: baseline;
  }
  .count b {
    color: var(--text);
  }
  .count .other {
    margin-left: auto;
    font-size: 11px;
    color: var(--text-3);
  }
  .bar {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 6px;
    margin-bottom: 6px;
  }
  .foldall {
    flex: none;
    font-size: 12px;
    padding: 2px 8px;
  }
  .bar select {
    flex: none;
    margin-left: auto;
  }
  /* Its chips (v0.9 E458), as the parent list's (P2): rounded, the one picked lit. */
  .chips {
    display: flex;
    flex-wrap: wrap;
    gap: 4px;
    align-items: center;
    min-width: 0;
  }
  .chip {
    border-radius: 12px;
    padding: 1px 9px;
    font-size: 12px;
  }
  .chip.on {
    border-color: var(--accent);
    background: var(--picked);
    color: var(--accent);
  }
  .list {
    max-height: 58vh;
    overflow: auto;
    border-top: 1px solid var(--line);
  }
  .pad {
    padding: 8px;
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
