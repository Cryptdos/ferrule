<script lang="ts">
  /**
   * Plant as a grid (v0.9 E419, N1's board 1 as redrawn; ruled 22 Dec 2026 20:11, 23 Dec 18:38 to 18:45): Equipment's
   * *Grid*, a view of its own led by the data, for setting up. **One row a point,** a plant's tag and description repeated
   * grey on its other rows. A cell is picked with a click or the arrows; *Enter* (a double click, or typing) edits it,
   * its drop-down filtered by its row; a wrong value is kept as typed and flagged, with what's meant (*Use it*), Check
   * counting it. Grouped by system or not; the empty row at a group's foot takes a point on the plant above or a new
   * plant's tag, and is never copied. Ctrl+C copies the cells picked as a spreadsheet's lines (across groups, with their
   * *System*); Ctrl+V reads a spreadsheet's lines into the import's review (E422), nothing going in till it's taken;
   * Ctrl+D opens Duplicate ×n on the picked rows' plant. Each change is one undo.
   */
  import { tick } from "svelte";
  import type { PlantItem } from "../../core/model";
  import { PANEL_GROUP, PLANT_COLS, addFromEmpty, cellOf, copyRows, meantWord, optionsOf, pasteRows, rowsOfPlant, setCell, termSets, type PCol, type PRow } from "../../core/plantgrid";
  import type { RawRow } from "../../core/review";
  import { plantLabel } from "../../core/model";
  import { keepDescription } from "../../core/descfromtag";
  import { KEYS, held, ctrlHeld, type KeyRow } from "../keys";
  import type { Editor } from "../editor.svelte";
  import TypeBadge from "./TypeBadge.svelte";
  import PointFly from "./PointFly.svelte";
  import PasteReview from "./PasteReview.svelte";

  type G = { key: string; label: string; system: string; plant: PlantItem[] };
  let {
    editor,
    groups,
    grouped,
    cols,
    folded,
    onfold,
  }: {
    editor: Editor;
    /** The plant shown, filtered and sorted: a group a system, or one group of them all where it isn't grouped. */
    groups: G[];
    grouped: boolean;
    /** The columns shown (*Columns ▾*), *System* not among them where it's grouped by. */
    cols: PCol[];
    folded: (key: string) => boolean;
    onfold: (key: string) => void;
  } = $props();

  type Line = { kind: "head"; g: G; points: number } | { kind: "row"; g: G; r: PRow; n: number; i: number } | { kind: "empty"; g: G; above?: PRow; i: number };
  const lines = $derived.by(() => {
    const out: Line[] = [];
    let n = 0;
    let i = 0;
    for (const g of groups) {
      const rows = g.plant.flatMap(rowsOfPlant);
      if (grouped) out.push({ kind: "head", g, points: rows.filter((r) => r.point).length });
      if (grouped && folded(g.key)) continue;
      for (const r of rows) out.push({ kind: "row", g, r, n: ++n, i: i++ });
      out.push({ kind: "empty", g, above: rows[rows.length - 1], i: i++ });
    }
    return out;
  });
  /** The lines a cell can be picked on: rows and the empty rows, top to bottom. */
  const nav = $derived(lines.filter((l): l is Exclude<Line, { kind: "head" }> => l.kind !== "head"));
  const width = (c: PCol) => PLANT_COLS.find((x) => x.key === c)!.w;
  const label = (c: PCol) => PLANT_COLS.find((x) => x.key === c)!.label;
  const plantOf = (id: string) => editor.project.plant.find((p) => p.id === id);

  /** The cell picked, and the other corner of a range (Shift, or a drag). */
  let at = $state<{ i: number; c: number } | null>(null);
  let anchor = $state<{ i: number; c: number } | null>(null);
  const range = $derived(at ? { i0: Math.min(at.i, (anchor ?? at).i), i1: Math.max(at.i, (anchor ?? at).i), c0: Math.min(at.c, (anchor ?? at).c), c1: Math.max(at.c, (anchor ?? at).c) } : null);
  const inRange = (i: number, c: number) => !!range && i >= range.i0 && i <= range.i1 && c >= range.c0 && c <= range.c1;
  let box: HTMLDivElement | undefined = $state();
  let dragging = false;

  /** A cell being edited: what's typed, the drop-down's choice lit, and whether anything's been typed since it opened. */
  let edit = $state<{ i: number; c: number; value: string; hi: number; typed: boolean } | null>(null);
  let input: HTMLInputElement | undefined = $state();

  /** Whether a cell takes an edit: a row's (a point's columns only where it has a point), or the empty row's tag and point. */
  function editable(l: Line | undefined, c: PCol): boolean {
    if (!l || l.kind === "head") return false;
    if (l.kind === "empty") return c === "tag" || c === "point";
    const p = plantOf(l.r.plant);
    if (!p) return false;
    if (c === "system") return !p.inPanel;
    if (c === "type" && cellOf(editor.project, l.r, "type").text === "COMMS") return false;
    if (c === "network") return optionsOf(editor.project, l.r, "network").length > 0 || !!cellOf(editor.project, l.r, "network").text;
    if (c === "tag" || c === "description" || c === "point" || c === "device") return true;
    return !!l.r.point;
  }

  /** The drop-down's choices for the cell being edited, filtered by its row and by what's typed. */
  const choices = $derived.by((): { text: string; says?: string }[] => {
    if (!edit) return [];
    const l = nav[edit.i];
    const c = cols[edit.c];
    if (!l || l.kind !== "row" || !c) return [];
    let out: { text: string; says?: string }[];
    if (c === "terminals") {
      const q = plantOf(l.r.plant)?.points?.find((x) => x.name === l.r.point);
      out = q ? termSets(q.form) : [];
    } else out = optionsOf(editor.project, l.r, c).map((t) => ({ text: t, ...(t === "" ? { says: "none" } : {}) }));
    const t = edit.typed ? edit.value.trim().toLowerCase() : "";
    return t ? out.filter((o) => o.text.toLowerCase().includes(t)) : out;
  });
  /** *Set up its terminals…* at the terminals' drop-down's foot (18:38), opening the point's fly-out over the grid. */
  let fly = $state<{ plant: string; point: string } | null>(null);
  const flyPlant = $derived(fly ? plantOf(fly.plant) : undefined);
  const flyPoint = $derived(fly && flyPlant ? flyPlant.points?.find((q) => q.name === fly!.point) : undefined);

  function pick(i: number, c: number, extend = false) {
    if (extend) anchor = anchor ?? at ?? { i, c };
    else anchor = null;
    at = { i: Math.max(0, Math.min(nav.length - 1, i)), c: Math.max(0, Math.min(cols.length - 1, c)) };
    void tick().then(() => box?.querySelector(".cell.at")?.scrollIntoView({ block: "nearest", inline: "nearest" }));
  }
  function focusGrid() {
    void tick().then(() => box?.focus({ preventScroll: true }));
  }
  async function startEdit(first?: string) {
    if (!at) return;
    const l = nav[at.i];
    const c = cols[at.c];
    if (!c || !editable(l, c)) return;
    const now = l && l.kind === "row" ? cellOf(editor.project, l.r, c).text : "";
    anchor = null;
    edit = { i: at.i, c: at.c, value: first ?? now, hi: -1, typed: first !== undefined };
    await tick();
    input?.focus();
    if (first === undefined) input?.select();
  }
  /** Re-pick a row after a change that may move it (a rename, a new point or plant): found by its plant and point. */
  async function repick(plant: string, point: string | undefined, c: number) {
    await tick();
    const i = nav.findIndex((l) => l.kind === "row" && l.r.plant === plant && (point === undefined || l.r.point === point));
    if (i >= 0) pick(i, c);
  }
  function commit(value: string, move: "down" | "right" | "left" | "" = "") {
    if (!edit) return;
    const e = edit;
    edit = null;
    const l = nav[e.i];
    const c = cols[e.c];
    if (!l || !c) return focusGrid();
    if (l.kind === "row") {
      const was = cellOf(editor.project, l.r, c);
      const r = { ...l.r };
      if (value !== was.text || was.wrong) {
        if (editor.apply((p) => setCell(p, r, c, value))) void repick(r.plant, c === "point" ? value.trim() || r.point : r.point, e.c);
      } else if (c === "description" && was.worked) editor.apply((p) => keepDescription(p, r.plant));
    } else if (l.kind === "empty" && value.trim()) {
      let made: string | undefined;
      const g = { system: l.g.system, rows: l.g.plant.flatMap(rowsOfPlant) };
      if (editor.apply((p) => void (made = addFromEmpty(p, g, c, value)))) {
        const [plant, point] = made!.split(":") as [string, string];
        void repick(plant, point || undefined, e.c);
      }
    }
    if (move === "down") pick(e.i + 1, e.c);
    else if (move === "right") pick(e.i, e.c + 1);
    else if (move === "left") pick(e.i, e.c - 1);
    focusGrid();
  }
  function cancel() {
    edit = null;
    focusGrid();
  }
  function useIt(l: Line, c: PCol, meant: string) {
    if (l.kind !== "row") return;
    const r = { ...l.r };
    editor.apply((p) => setCell(p, r, c, meant));
    focusGrid();
  }
  function onInputKey(e: KeyboardEvent) {
    if (!edit) return;
    const n = choices.length + (cols[edit.c] === "terminals" ? 1 : 0);
    if (e.key === "ArrowDown" && n) {
      e.preventDefault();
      edit = { ...edit, hi: (edit.hi + 1) % n };
    } else if (e.key === "ArrowUp" && n) {
      e.preventDefault();
      edit = { ...edit, hi: edit.hi <= 0 ? n - 1 : edit.hi - 1 };
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (edit.hi >= 0 && edit.hi === choices.length) return setUpTerminals();
      commit(edit.hi >= 0 ? choices[edit.hi]!.text : edit.value);
    } else if (e.key === "Tab") {
      e.preventDefault();
      commit(edit.hi >= 0 && edit.hi < choices.length ? choices[edit.hi]!.text : edit.value, held(e, "grid-back") ? "left" : "right");
    } else if (e.key === "Escape") {
      e.preventDefault();
      e.stopPropagation();
      cancel();
    }
  }
  function setUpTerminals() {
    if (!edit) return;
    const l = nav[edit.i];
    edit = null;
    if (!l || l.kind !== "row" || !l.r.point) return;
    editor.pointTab = "setup";
    fly = { plant: l.r.plant, point: l.r.point };
  }

  /** The rows picked (never the empty rows) and the columns picked, for a copy. */
  function picked(): { rows: Extract<Line, { kind: "row" }>[]; cs: PCol[] } {
    if (!range) return { rows: [], cs: [] };
    const rows = nav.slice(range.i0, range.i1 + 1).filter((l): l is Extract<Line, { kind: "row" }> => l.kind === "row");
    return { rows, cs: cols.slice(range.c0, range.c1 + 1) };
  }
  /** A copy as a spreadsheet's lines (18:38): across groups, with their *System* first; headings and empty rows never. */
  function copyText(): { text: string; n: number } {
    const { rows, cs } = picked();
    if (!rows.length) return { text: "", n: 0 };
    const across = grouped && new Set(rows.map((l) => l.g.key)).size > 1;
    return { text: copyRows(editor.project, rows.map((l) => l.r), across && !cs.includes("system") ? ["system", ...cs] : cs), n: rows.length };
  }
  /** A paste (18:38): read into the import's review first, nothing in till it's taken. */
  let paste = $state<{ raw: RawRow[]; where: string } | null>(null);
  function openPaste(text: string) {
    const l = at ? nav[at.i] : undefined;
    const g = l?.g ?? groups[groups.length - 1];
    if (!g) return;
    const rows = (grouped ? g.plant : groups.flatMap((x) => x.plant)).flatMap(rowsOfPlant);
    const row = !l || l.kind === "empty" ? rows.length : rows.findIndex((r) => r.id === l.r.id);
    const raw = pasteRows(editor.project, text, { row: row < 0 ? rows.length : row, col: at ? cols[at.c]! : "tag" }, rows, cols, g.system === PANEL_GROUP ? "" : g.system);
    if (!raw.length) return;
    paste = { raw, where: grouped ? g.label : "the plant" };
  }
  const active = () => !!box && !edit && !paste && box === document.activeElement;
  $effect(() => {
    const onCopy = (e: ClipboardEvent) => {
      if (!active()) return;
      const { text, n } = copyText();
      if (!text) return;
      e.clipboardData?.setData("text/plain", text);
      e.preventDefault();
      editor.flash(`Copied ${n} row${n === 1 ? "" : "s"}: paste them in a spreadsheet, or back here through the review`);
    };
    const onPaste = (e: ClipboardEvent) => {
      if (!active()) return;
      const text = e.clipboardData?.getData("text/plain") ?? "";
      if (!text.trim()) return;
      e.preventDefault();
      openPaste(text);
    };
    const up = () => (dragging = false);
    document.addEventListener("copy", onCopy);
    document.addEventListener("paste", onPaste);
    window.addEventListener("pointerup", up);
    return () => {
      document.removeEventListener("copy", onCopy);
      document.removeEventListener("paste", onPaste);
      window.removeEventListener("pointerup", up);
    };
  });

  function onKey(e: KeyboardEvent) {
    if (e.target !== box || edit || paste) return;
    const ctrl = ctrlHeld(e);
    if (ctrl && e.key.toLowerCase() === "d") {
      // Duplicate ×n on the picked rows' plant (18:38), as Ctrl+D copies in Panel.
      e.preventDefault();
      const ids = [...new Set(picked().rows.map((l) => l.r.plant))];
      if (!ids.length) return;
      editor.duplicateOf = ids;
      editor.open.designDuplicate = true;
      return;
    }
    if (ctrl || held(e, "menu-alt")) return;
    if (!nav.length) return;
    const here = at ?? { i: 0, c: 0 };
    const ext = held(e, "grid-range");
    switch (e.key) {
      case "ArrowDown":
        e.preventDefault();
        return pick(at ? here.i + 1 : 0, here.c, ext);
      case "ArrowUp":
        e.preventDefault();
        return pick(here.i - 1, here.c, ext);
      case "ArrowRight":
        e.preventDefault();
        return pick(here.i, at ? here.c + 1 : 0, ext);
      case "ArrowLeft":
        e.preventDefault();
        return pick(here.i, here.c - 1, ext);
      case "Tab":
        e.preventDefault();
        return pick(here.i, here.c + (held(e, "grid-back") ? -1 : 1));
      case "Home":
        e.preventDefault();
        return pick(here.i, 0);
      case "End":
        e.preventDefault();
        return pick(here.i, cols.length - 1);
      case "Enter":
      case "F2":
        e.preventDefault();
        if (!at) return pick(0, 0);
        return void startEdit();
      case "Escape":
        if (anchor) {
          e.preventDefault();
          e.stopPropagation();
          anchor = null;
        }
        return;
      default:
        // Typing starts an edit, as in a spreadsheet.
        if (at && e.key.length === 1 && !e.repeat) {
          e.preventDefault();
          void startEdit(e.key);
        }
    }
  }
  function down(e: PointerEvent, i: number, c: number) {
    if (e.button !== 0 || edit) return;
    pick(i, c, held(e, "grid-range"));
    dragging = true;
    box?.focus({ preventScroll: true });
  }
  function enter(i: number, c: number) {
    if (!dragging || edit) return;
    anchor = anchor ?? at;
    at = { i, c };
  }

  /** How many of a row's cells are wrong, kept as typed: its mark at the row's end. */
  const wrongs = (r: PRow) => PLANT_COLS.filter((c) => cellOf(editor.project, r, c.key).wrong).length;
  const total = $derived({ plant: groups.reduce((a, g) => a + g.plant.length, 0), points: groups.reduce((a, g) => a + g.plant.reduce((b, p) => b + (p.points?.length ?? 0), 0), 0), systems: (editor.project.systems ?? []).length });
  /** Its keys along its foot (18:45), brief: `keys.ts`'s rows (R41). */
  const footKeys = (KEYS as readonly KeyRow[]).filter((k) => k.on.includes("plant-grid") && k.id !== "grid-range" && k.id !== "grid-back");
  const IO = new Set(["DI", "DO", "AI", "AO", "PWR", "COMMS"]);
</script>

<!-- A row, its column first (the fly-out's page, as `Flyout` asks): the grid and its foot, then a point's fly-out. -->
<div class="pgrid">
  <div class="gcol">
  <div class="scroll" bind:this={box} tabindex="0" role="grid" aria-label="Plant as a grid: arrows move, Enter edits" aria-rowcount={nav.length} onkeydown={onKey}>
    <table style:width="{48 + cols.reduce((a, c) => a + width(c), 0) + 28}px">
      <colgroup>
        <col style:width="48px" />
        {#each cols as c (c)}<col style:width="{width(c)}px" />{/each}
        <col style:width="28px" />
      </colgroup>
      <thead>
        <tr>
          <th class="n"></th>
          {#each cols as c (c)}<th>{label(c)}</th>{/each}
          <th></th>
        </tr>
      </thead>
      <tbody>
        {#each lines as l (l.kind === "head" ? `h:${l.g.key}` : l.kind === "row" ? `r:${l.r.id}` : `e:${l.g.key}`)}
          {#if l.kind === "head"}
            <tr class="ghead" onclick={() => onfold(l.g.key)}>
              <td colspan={cols.length + 2}>
                <span class="fold">{folded(l.g.key) ? "▸" : "▾"}</span>
                <strong>{l.g.label}</strong>
                <span class="n"> · {l.g.plant.length} plant · {l.points} point{l.points === 1 ? "" : "s"}</span>
              </td>
            </tr>
          {:else if l.kind === "row"}
            {@const w = wrongs(l.r)}
            <tr class="row">
              <td class="n">{l.n}</td>
              {#each cols as c, ci (c)}
                {@const cell = cellOf(editor.project, l.r, c)}
                {@const isAt = !!at && at.i === l.i && at.c === ci}
                <td
                  class="cell {c}"
                  class:at={isAt}
                  class:inrange={inRange(l.i, ci)}
                  class:grey={cell.grey}
                  class:worked={cell.worked}
                  class:first={l.r.first && (c === "tag" || c === "description")}
                  class:wrong={!!cell.wrong}
                  class:ro={!editable(l, c)}
                  onpointerdown={(e) => down(e, l.i, ci)}
                  onpointerenter={() => enter(l.i, ci)}
                  ondblclick={() => void startEdit()}
                >
                  {#if edit && edit.i === l.i && edit.c === ci}
                    <input
                      class="ed"
                      bind:this={input}
                      value={edit.value}
                      oninput={(e) => edit && (edit = { ...edit, value: e.currentTarget.value, typed: true, hi: -1 })}
                      onkeydown={onInputKey}
                      onblur={() => edit && edit.i === l.i && edit.c === ci && commit(edit.value)}
                      aria-label="{label(c)} of {cellOf(editor.project, l.r, 'tag').text}"
                    />
                    {#if choices.length || c === "terminals"}
                      <div class="drop" role="listbox" tabindex="-1" data-keep-edit onmousedown={(e) => e.preventDefault()}>
                        {#if c === "terminals"}<div class="dhead">Terminals · the sets for {cellOf(editor.project, l.r, "type").text ? `an ${cellOf(editor.project, l.r, "type").text}` : "it"}{cellOf(editor.project, l.r, "kind").text ? `, ${cellOf(editor.project, l.r, "kind").text.toLowerCase()}` : ""}</div>{/if}
                        {#each choices as o, k (o.text)}
                          <button class="opt" class:hi={edit.hi === k} role="option" aria-selected={edit.hi === k} onclick={() => commit(o.text)}><span>{o.text || "—"}</span>{#if o.says}<span class="says">{o.says}</span>{/if}</button>
                        {/each}
                        {#if c === "terminals"}
                          <button class="opt setup" class:hi={edit.hi === choices.length} role="option" aria-selected={edit.hi === choices.length} onclick={setUpTerminals}><span>Set up its terminals…</span><span class="says">its fly-out</span></button>
                        {/if}
                      </div>
                    {/if}
                  {:else if c === "type" && IO.has(cell.text) && !cell.wrong}
                    <TypeBadge type={cell.text as "DI"} />
                  {:else}
                    <span class="t">{cell.text}</span>
                  {/if}
                  {#if isAt && cell.wrong && !edit}
                    <!-- A wrong value kept as typed (18:38): what's wrong, and what's meant to use. -->
                    <div class="flag" role="alert" onpointerdown={(e) => e.stopPropagation()}>
                      <strong>{cell.wrong.says}.</strong>
                      {#if cell.wrong.meant}<span class="want"><span>You may want <strong>{meantWord(cell.text, cell.wrong.meant)}</strong>:</span><button class="small" onclick={() => useIt(l, c, cell.wrong!.meant!)}>Use it</button></span>{/if}
                      <span class="kept">What you typed is kept until it's put right; Check counts it.</span>
                    </div>
                  {/if}
                </td>
              {/each}
              <td class="mark">{#if w}<span class="pt-dot warning" title="{w} value{w === 1 ? '' : 's'} kept as typed: Check counts {w === 1 ? 'it' : 'them'}">{w}</span>{/if}</td>
            </tr>
          {:else}
            <!-- The empty row at a group's foot (18:38): a point on the plant above, or a new plant's tag; never copied. -->
            <tr class="empty">
              <td class="n"></td>
              {#each cols as c, ci (c)}
                {@const isAt = !!at && at.i === l.i && at.c === ci}
                <td class="cell {c}" class:at={isAt} class:clip={c === "tag" && !cols.includes("description")} class:ro={!editable(l, c)} onpointerdown={(e) => down(e, l.i, ci)} ondblclick={() => void startEdit()}>
                  {#if edit && edit.i === l.i && edit.c === ci}
                    <input class="ed" bind:this={input} value={edit.value} placeholder={c === "tag" ? "a new plant's tag" : l.above ? `a point on ${plantLabel(plantOf(l.above.plant)!)}` : ""} oninput={(e) => edit && (edit = { ...edit, value: e.currentTarget.value, typed: true })} onkeydown={onInputKey} onblur={() => edit && edit.i === l.i && edit.c === ci && commit(edit.value)} aria-label={c === "tag" ? "A new plant's tag" : "A point on the plant above"} />
                  {:else if c === "tag"}
                    <span class="hint">+ {l.above ? `a point on ${plantLabel(plantOf(l.above.plant)!)} · or a new plant` : "a new plant"}: type its tag here</span>
                  {/if}
                </td>
              {/each}
              <td></td>
            </tr>
          {/if}
        {/each}
      </tbody>
    </table>
    {#if !nav.length}<p class="none">No plant shown.</p>{/if}
  </div>
  <!-- Its keys along its foot (18:45), brief; then what it holds. -->
  <div class="foot">
    {#each footKeys as k (k.id)}<span class="key"><strong>{k.key}</strong> {k.does}</span>{/each}
    <span class="grow"></span>
    <span class="count">{total.plant} plant · {total.points} point{total.points === 1 ? "" : "s"} · {total.systems} system{total.systems === 1 ? "" : "s"}</span>
  </div>
  </div>
  {#if fly && flyPlant && flyPoint}
    <PointFly {editor} plant={flyPlant} point={flyPoint} step="terms" onclose={() => ((fly = null), focusGrid())} />
  {/if}
</div>
{#if paste}
  <PasteReview {editor} raw={paste.raw} where={paste.where} onclose={() => ((paste = null), focusGrid())} />
{/if}

<style>
  .pgrid {
    position: relative;
    display: flex;
    flex: 1;
    min-height: 0;
  }
  .gcol {
    display: flex;
    flex-direction: column;
    flex: 1;
    min-width: 0;
    min-height: 0;
  }
  .scroll {
    flex: 1;
    min-height: 0;
    overflow: auto;
    outline: none;
  }
  .scroll:focus-visible {
    box-shadow: inset 0 0 0 1px var(--accent);
  }
  table {
    table-layout: fixed;
    border-collapse: collapse;
    font-size: 12px;
  }
  thead th {
    position: sticky;
    top: 0;
    z-index: 2;
    background: var(--raised);
    text-align: left;
    font-weight: 500;
    color: var(--text-2);
    padding: 5px 8px;
    border-bottom: 1px solid var(--line);
  }
  td {
    padding: 0 8px;
    height: 26px;
    border-bottom: 1px solid var(--line);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    position: relative;
  }
  td.n,
  th.n {
    text-align: right;
    color: var(--text-3);
    padding-right: 10px;
  }
  .row td.cell {
    cursor: cell;
    user-select: none;
  }
  td.cell.grey {
    color: var(--text-3);
  }
  td.cell.first {
    font-weight: 600;
  }
  /* Worked out from its tag, not yet kept (v0.9 E296): Enter on it keeps it. */
  td.cell.worked {
    font-style: italic;
    color: var(--text-3);
  }
  td.cell.description.first {
    font-weight: 400;
  }
  td.cell.inrange {
    background: var(--picked);
  }
  td.cell.at {
    box-shadow: inset 0 0 0 2px var(--accent);
    overflow: visible;
    z-index: 1;
  }
  td.cell.wrong {
    box-shadow: inset 0 0 0 1px var(--error);
    color: var(--error);
  }
  td.cell.wrong.at {
    box-shadow: inset 0 0 0 2px var(--error);
  }
  .ghead td {
    background: var(--hover);
    cursor: pointer;
    font-size: 12px;
    padding: 4px 8px;
  }
  .ghead .fold {
    display: inline-block;
    width: 14px;
    color: var(--text-2);
  }
  .ghead .n {
    color: var(--text-3);
  }
  .empty td {
    color: var(--text-3);
    font-style: italic;
  }
  .empty td.cell.tag {
    overflow: visible;
  }
  .empty td.cell.tag.clip {
    overflow: hidden;
  }
  .empty td.cell {
    cursor: text;
  }
  .ed {
    position: absolute;
    inset: 1px;
    width: calc(100% - 2px);
    box-sizing: border-box;
    font: inherit;
    font-style: normal;
    padding: 0 7px;
    border: 2px solid var(--accent);
    border-radius: 0;
    background: var(--panel);
    color: var(--text);
  }
  .drop,
  .flag {
    position: absolute;
    top: 100%;
    left: 0;
    z-index: 6;
    min-width: 100%;
    background: var(--panel);
    border: 1px solid var(--line-strong);
    border-radius: 4px;
    box-shadow: 0 4px 14px var(--shadow);
    white-space: nowrap;
    font-style: normal;
  }
  .drop {
    display: flex;
    flex-direction: column;
    padding: 3px;
    max-height: 260px;
    overflow: auto;
  }
  .dhead {
    padding: 3px 8px 5px;
    color: var(--text-3);
    font-size: 11px;
  }
  .opt {
    display: flex;
    gap: 18px;
    justify-content: space-between;
    border: none;
    background: none;
    text-align: left;
    padding: 4px 8px;
    color: var(--text);
    font-size: 12px;
  }
  .opt:hover,
  .opt.hi {
    background: var(--picked);
  }
  .opt .says {
    color: var(--text-3);
  }
  .opt.setup {
    border-top: 1px solid var(--line);
    color: var(--accent);
  }
  .flag {
    display: flex;
    flex-direction: column;
    gap: 4px;
    padding: 8px 10px;
    min-width: 320px;
    color: var(--text);
  }
  .flag > strong {
    color: var(--error);
  }
  .flag .want {
    display: flex;
    align-items: center;
    gap: 6px;
  }
  .flag .kept {
    color: var(--text-3);
    font-size: 11px;
  }
  td.mark {
    text-align: center;
    padding: 0;
    overflow: visible;
  }
  /* Check's mark on its row (R36: amber, as CK-146 is a warning), shared (v0.9 E382's `pt-dot`): its size here. */
  .mark .pt-dot {
    display: inline-block;
    min-width: 15px;
    height: 15px;
    border-radius: 8px;
    padding: 0 4px;
    box-sizing: border-box;
    font-size: 10px;
    line-height: 15px;
    color: var(--on-fill);
  }
  .none {
    padding: 8px 12px;
    color: var(--text-3);
  }
  .foot {
    display: flex;
    align-items: center;
    gap: 16px;
    padding: 6px 12px;
    border-top: 1px solid var(--line);
    font-size: 12px;
    color: var(--text-2);
  }
  .foot .key strong {
    color: var(--text);
    font-weight: 600;
  }
  .foot .count {
    color: var(--text-3);
  }
  .grow {
    flex: 1;
  }
</style>
