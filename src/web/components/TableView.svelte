<script lang="ts">
  import { tick } from "svelte";
  import { Opened } from "../opened.svelte";
  import { resolveFields } from "../../core/fields";
  import { setConductorNumber, setTagLocks, setDevices, useLibraryDevice } from "../../core/ops";
  import { SHARED_COLS, WIRES, cellValue, deviceKey, fillDown, kindCols, kindName, setColumn, tableCell, tableThings, thingId, thingKind, type TCell, type TThing } from "../../core/tablegrid";
  import { deviceRows, whyNot } from "../../core/devicerows";
  import { deviceKeySuits } from "../../core/ops";
  import type { ProjectDevice } from "../../core/devices";
  import { deviceLibrary } from "../devices.svelte";
  import { offersOf, type Offer } from "../newdevice";
  import { gridFootKeys } from "../keys";
  import type { Editor } from "../editor.svelte";
  import type { Page } from "../../core/model";
  import DataGrid, { type GCell, type GChoices, type GCol, type GGroup, type GPick, type GRow } from "./DataGrid.svelte";

  /**
   * The project's data grid (v0.9 E477, ruled 25 Dec 2026, 16:43 to 17:00, on mock-up 12): every thing in the project a
   * row, wires among them (16:45), with a list down its side by kind or by sheet (v0.9 E425). A kind picked there shows its
   * rows alone, with that kind's columns: every setting Properties gives several of it (`tablegrid.ts`), each cell the same
   * editor with the same list. Several picked rows take a value at once (E467); *Fill down* copies the first down, or makes
   * a series where it ends in a figure. What's generated (a tag, a wire number) is shown, never typed (R53). A row's ↗ goes
   * to it; picking one goes nowhere (16:47). No import or export (16:44): copy and paste are between its own cells.
   */
  let { editor }: { editor: Editor } = $props();

  let text = $state("");
  /** The side list: by kind or by sheet, and the one picked ("" for all). */
  let by: "kind" | "sheet" = $state("kind");
  let only = $state("");
  /** Its headings opened (v0.9 E469, P24): every kind or sheet folded as it opens, its count showing. */
  const open = new Opened();

  interface Line {
    t: TThing;
    id: string;
    kind: string;
    page: Page;
    tag: string;
    type: string;
    /** Its label as it reads (fields filled in), for the search. */
    shown: string;
  }
  const rows = $derived.by((): Line[] =>
    tableThings(editor.project).map((t) => {
      const kind = thingKind(t);
      return { t, id: thingId(t), kind, page: t.page, tag: tableCell(editor.project, t, "tag").text, type: kindName(kind), shown: t.kind === "el" ? resolveFields(t.el.label, editor.project) : "" };
    }),
  );

  /**
   * Its search of the tag, type and label (v0.9 E465, ruled 17:00, on mock-up 12): a plant is found by its tag, its views
   * by theirs and what names it in a label by its fields as they read; the drop-down of every plant by its tag went.
   */
  const filtered = $derived.by(() => {
    const t = text.trim().toLowerCase();
    return rows.filter((r) => !t || `${r.tag} ${r.type} ${r.shown}`.toLowerCase().includes(t));
  });
  /** A row's place in the side list: its kind, or its sheet. */
  const keyOf = (r: Line) => (by === "kind" ? r.kind : r.page.id);
  /** The side list's entries, in the order their rows come: each kind by its name, each sheet by its number. */
  const side = $derived.by(() => {
    const seen = new Map<string, { key: string; name: string; sub: string; n: number }>();
    for (const r of filtered) {
      const k = keyOf(r);
      const at = seen.get(k);
      if (at) at.n++;
      else seen.set(k, by === "kind" ? { key: k, name: r.type, sub: "", n: 1 } : { key: k, name: `${r.page.number}`, sub: r.page.title || "", n: 1 });
    }
    const list = [...seen.values()];
    return by === "kind" ? list.sort((a, b) => a.name.localeCompare(b.name)) : list;
  });
  // A kind or a sheet that's gone from the list (a filter, or the other way of listing) shows them all again.
  $effect(() => {
    if (only && !side.some((s) => s.key === only)) only = "";
  });
  const shown = $derived(only ? filtered.filter((r) => keyOf(r) === only) : filtered);

  /**
   * Its columns (v0.9 E477, ruled 16:43): a kind picked, its own, as its Properties has them, laid sideways; else what every
   * kind shares. No *Sheet* and *Col* (v0.9 E466): a part's tag holds them.
   */
  const kind = $derived(by === "kind" && only ? only : "");
  const cols = $derived.by((): GCol[] => {
    const tag: GCol = { key: "tag", label: kind === WIRES ? "Wire number" : "Tag", w: 130 };
    return [tag, ...(kind ? kindCols(editor.project, kind, shown.map((r) => r.t)) : SHARED_COLS)];
  });

  /** Check's findings on each row (the same checks as Properties, E468): its mark at its end. */
  const marks = $derived.by(() => {
    const legOf = new Map<string, string>();
    for (const r of rows) if (r.t.kind === "wire") for (const s of r.t.legs) legOf.set(s.id, r.id);
    const m = new Map<string, { level: "error" | "warning"; says: string[] }>();
    for (const f of editor.findings) {
      if (f.level === "info") continue;
      for (const id of new Set(f.ids.map((x) => legOf.get(x) ?? x))) {
        const at = m.get(id) ?? { level: "warning" as const, says: [] };
        if (f.level === "error") at.level = "error";
        at.says.push(f.message);
        m.set(id, at);
      }
    }
    return m;
  });

  /** Each row's cells, as the core gives them: kept for the commit, the fill and the paste to read. */
  const cellsOf = $derived.by(() => {
    const m = new Map<string, Record<string, TCell>>();
    for (const r of shown) m.set(r.id, Object.fromEntries(cols.map((c) => [c.key, tableCell(editor.project, r.t, c.key)])));
    return m;
  });
  const gcell = (c: TCell, key: string, r: Line): GCell => ({
    text: c.text,
    ...(c.grey ? { grey: true } : {}),
    ...(c.faint ? { faint: true } : {}),
    ...(c.title ? { title: c.title } : {}),
    ...(c.swatch ? { swatch: c.swatch } : {}),
    ...(c.dead ? { dead: true } : {}),
    ...(c.fixed ? { fixed: true } : {}),
    // What its editor starts with: its value, where its words aren't (*none yet*, *as its label*).
    ...(c.edit && c.value !== undefined && c.edit.kind !== "pick" && c.value !== c.text ? { editValue: c.value } : {}),
    // A ↗ on each row goes to it (16:47); picking one goes nowhere.
    ...(key === "tag" ? { go: r.t.kind === "wire" ? "Go to the wire on its sheet" : "Go to it on its sheet" } : {}),
  });
  const gridRow = (r: Line): GRow => {
    const cells = cellsOf.get(r.id) ?? {};
    const mk = marks.get(r.id);
    return {
      id: r.id,
      cells: Object.fromEntries(cols.map((c) => [c.key, gcell(cells[c.key] ?? { text: "" }, c.key, r)])),
      ...(mk ? { mark: { level: mk.level, n: mk.says.length, title: mk.says.join(" · ") } } : {}),
    };
  };
  /** All: a heading for each kind or sheet, its rows under it; one picked in the side list, its rows alone. */
  const groups = $derived.by((): GGroup[] => {
    if (only) return [{ key: only, rows: shown.map(gridRow) }];
    return side.map((s) => ({
      key: s.key,
      head: { label: by === "kind" ? s.name : `Sheet ${s.name}`, sub: `${by === "sheet" && s.sub ? `${s.sub} · ` : ""}${s.n} row${s.n === 1 ? "" : "s"}` },
      folded: open.folded(s.key),
      rows: filtered.filter((r) => keyOf(r) === s.key).map(gridRow),
    }));
  });
  const fold = open.toggle;
  const keysShown = $derived(only ? [] : side.map((s) => s.key));
  const lineOf = (id: string) => rows.find((r) => r.id === id);
  const cellAt = (id: string, col: string) => cellsOf.get(id)?.[col];
  /** Whether a cell takes a value: generated ones never do (R53). */
  const editable = (row: GRow, col: string) => !!cellAt(row.id, col)?.edit;

  /** The devices a part is offered, as its Draft *Device* box offers them (v0.9 E225): what suits it, the library's too. */
  const useLib = $derived(editor.project.useDeviceLibrary !== false);
  $effect(() => {
    // Read when it's first offered, never as a project opens (R12): a kind with a device column shown.
    if (useLib && cols.some((c) => c.key === "device")) void deviceLibrary.load();
  });
  function offers(id: string): Offer[] {
    const r = lineOf(id);
    if (!r || r.t.kind !== "el") return [];
    const key = deviceKey(editor.project, r.t.el);
    const kindOf = key ? (deviceKeySuits(editor.project, key)?.[0] ?? "") : "";
    if (!key || !kindOf) return [];
    const drows = deviceRows(editor.project).filter((x) => x.key === key);
    return offersOf(editor.project, useLib && deviceLibrary.loaded ? deviceLibrary.list : [], kindOf).filter((o) => !whyNot(editor.project, drows, o.d as ProjectDevice));
  }
  /** A cell's drop-down: the same list its Properties row has (*one editor for each setting*). */
  const choices = (row: GRow, col: string): GChoices | undefined => {
    if (col === "device") return { list: [{ text: "none yet" }, ...offers(row.id).map((o) => ({ text: o.d.name, ...(o.lib ? { says: "library" } : {}) }))] };
    const e = cellAt(row.id, col)?.edit;
    if (!e || e.kind === "number" || (e.kind === "text" && !e.options?.length)) return undefined;
    return { list: (e.options ?? []).map((o) => ({ text: o.label })) };
  };

  /** The rows' things by their ids, as the project now holds them (inside a change, the project being changed). */
  const thingsIn = (p: typeof editor.project, ids: string[]) => {
    const want = new Set(ids);
    return tableThings(p).filter((t) => want.has(thingId(t)));
  };
  /** A device given to the rows picked (the project's, or the library's brought in as it's given), one undo. */
  function giveDevice(ids: string[], name: string) {
    const keys = ids.flatMap((id) => {
      const r = lineOf(id);
      return r && r.t.kind === "el" ? (deviceKey(editor.project, r.t.el) ?? []) : [];
    });
    if (!keys.length) return;
    const none = !name.trim() || /^none( yet)?$/i.test(name.trim());
    const o = none ? null : offers(ids[0]!).find((x) => x.d.name.toLowerCase() === name.trim().toLowerCase());
    if (!none && !o) return editor.flash(`No device that suits it is called “${name.trim()}”`);
    editor.apply((p) => {
      const id = o && (o.lib ? useLibraryDevice(p, deviceLibrary.get(o.id)!).id : o.id);
      setDevices(p, keys, id ?? null);
    });
  }
  /** A value set in a column on rows at once (v0.9 E467, E477): what each takes, as several picked take it; one undo. */
  function setOn(ids: string[], col: string, typed: string) {
    if (col === "device") return giveDevice(ids, typed);
    const cell = cellAt(ids[0]!, col);
    if (!cell) return;
    const v = cellValue(cell, typed);
    if (v === null) return editor.flash(cell.edit?.kind === "pick" ? `“${typed.trim()}” isn't one of its choices` : `“${typed.trim()}” isn't a figure`);
    editor.apply((p) => setColumn(p, thingsIn(p, ids), col, v));
  }
  const commit = (row: GRow, col: string, value: string) => setOn([row.id], col, value);
  /** A value set in one of several picked cells goes to all of them (v0.9 E467, ruled 17:00, on mock-up 12): one undo. */
  const commitMany = (rs: GRow[], col: string, value: string) => setOn(rs.map((r) => r.id), col, value);

  /** What's picked in the grid: its rows (what find and replace, *Fix tags* and *Fill down* act on) and its columns. */
  let pick: GPick = $state({ rows: [], cols: [] });
  const onpick = (p: GPick) => (pick = p);
  let grid: { pickAll: () => void; pickRow: (id: string) => void; openFind: () => void } | undefined = $state();
  /**
   * *Show in Table* from the sheet's menu (v0.9 E497): the part's kind listed alone, its row picked and in view; taken
   * once, so the Table then works as ever.
   */
  $effect(() => {
    const id = editor.tableFocus;
    if (!id || !grid) return;
    editor.tableFocus = null;
    const r = rows.find((x) => x.id === id);
    if (!r) return;
    text = "";
    by = "kind";
    only = r.kind;
    void tick().then(() => grid?.pickRow(id));
  });
  const ids = $derived([...new Set(pick.rows.map((x) => x.row.id))].filter((id) => shown.some((r) => r.id === id)));
  const cellCount = $derived(ids.length * pick.cols.length);

  /**
   * Find and replace is the grid's (v0.9 E509, E510: Ctrl+F, over the whole grid, its finds lit as it's typed): it changes
   * labels alone, as before (v0.9 E288: a tag is Renumber's, R3, R53), a find in another column lit faint; one undo.
   */
  const replaceable = (row: GRow, col: string) => col === "label" && !!cellAt(row.id, col)?.edit;
  /** Several cells set at once, each its own value (a replace, a fill, a clear): one undo. */
  function setMany(sets: { row: GRow; col: string; value: string }[]) {
    const devs = sets.filter((x) => x.col === "device");
    editor.apply((p) => {
      for (const x of sets) if (x.col !== "device") setColumn(p, thingsIn(p, [x.row.id]), x.col, x.value);
    });
    for (const name of [...new Set(devs.map((x) => x.value))]) giveDevice(devs.filter((x) => x.value === name).map((x) => x.row.id), name);
  }
  /** *Fix tags* or *Unfix* on the rows picked: a part's tag, a wire's number. */
  function lockAll(on: boolean) {
    const list = ids;
    editor.apply((p) => {
      const ts = thingsIn(p, list);
      setTagLocks(p, ts.flatMap((t) => (t.kind === "el" ? [t.el.id] : [])), on);
      for (const t of ts) if (t.kind === "wire") setConductorNumber(p, t.cond.id, t.cond.number, on);
    });
  }
  /** Its right-click menu's own items (v0.9 E528): *Fix tag* and *Unfix* for the rows picked, as the bar's buttons. */
  const menuItems = (p: GPick) => (p.rows.length ? [{ label: "Fix tag", run: () => lockAll(true), title: "Renumber leaves the tags picked as they are" }, { label: "Unfix", run: () => lockAll(false), title: "Renumber can number them again" }] : []);
  /** The picked columns a fill or a paste can set, in their order. */
  const settable = $derived(cols.filter((c) => pick.cols.includes(c.key) && ids.some((id) => !!cellAt(id, c.key)?.edit)));
  /**
   * *Fill down* (v0.9 E477, ruled 17:00): in each picked column, the first picked row's value down the rest picked; where
   * it's words ending in a figure, a series (*FAN 1* down to *FAN 12*). One undo.
   */
  function fillAll() {
    const list = shown.filter((r) => ids.includes(r.id)).map((r) => r.id);
    if (list.length < 2) return;
    const sets: { id: string; col: string; v: string }[] = [];
    for (const c of settable) {
      const first = cellAt(list[0]!, c.key);
      if (!first?.edit || first.value === undefined) continue;
      const vals = fillDown(first.value, list.length, first.edit.kind === "text");
      list.slice(1).forEach((id, i) => {
        if (cellAt(id, c.key)?.edit) sets.push({ id, col: c.key, v: vals[i + 1]! });
      });
    }
    if (!sets.length) return editor.flash("Nothing to fill: pick a cell with a value, and the cells under it");
    const devs = sets.filter((s) => s.col === "device");
    editor.apply((p) => {
      for (const s of sets) if (s.col !== "device") setColumn(p, thingsIn(p, [s.id]), s.col, s.v);
      if (devs.length) setDevices(p, devs.flatMap((s) => { const r = lineOf(s.id); return r && r.t.kind === "el" ? (deviceKey(p, r.t.el) ?? []) : []; }), devs[0]!.v || null);
    });
    editor.flash(`Filled ${sets.length} cell${sets.length === 1 ? "" : "s"}`);
  }
  /**
   * A paste between its own cells (as read of 16:44: copy and paste stay, no import or export): one value into every cell
   * picked, or a block from the cell picked, down and across; what a cell can't take is left. One undo. Every drop-down
   * cell takes a pasted choice by its words, **a device's name in a *Device* cell among them** (v0.9 E511: the column was
   * skipped): it gives that device where it fits the part, as its drop-down would offer it; the toast says how many
   * weren't taken and why.
   */
  function paste(clip: string, at: { row?: GRow; col: string }) {
    const lines = clip.replace(/\r/g, "").replace(/\n$/, "").split("\n").map((l) => l.split("\t"));
    const sets: { id: string; col: string; v: string }[] = [];
    const devs: { id: string; name: string }[] = [];
    let refused = 0;
    const take = (id: string, col: string, word: string) => {
      const cell = cellAt(id, col);
      if (!cell?.edit) return;
      if (col === "device") return void devs.push({ id, name: word.trim() });
      const v = cellValue(cell, word);
      if (v === null) refused++;
      else sets.push({ id, col, v });
    };
    const order = shown.map((r) => r.id);
    if (lines.length === 1 && lines[0]!.length === 1) {
      for (const c of settable) for (const id of ids) take(id, c.key, lines[0]![0]!);
    } else if (at.row) {
      const r0 = order.indexOf(at.row.id);
      const c0 = cols.findIndex((c) => c.key === at.col);
      lines.forEach((line, i) =>
        line.forEach((word, j) => {
          const id = order[r0 + i];
          const col = cols[c0 + j]?.key;
          if (id && col) take(id, col, word);
        }),
      );
    }
    // A device by its name, where it suits the part (its drop-down's list); *none yet* takes it off.
    const gives: { ids: string[]; o: Offer | null }[] = [];
    const notFit: string[] = [];
    for (const d of devs) {
      const none = !d.name || /^none( yet)?$/i.test(d.name);
      const o = none ? null : offers(d.id).find((x) => x.d.name.toLowerCase() === d.name.toLowerCase());
      if (!none && !o) {
        notFit.push(d.name);
        continue;
      }
      const g = gives.find((x) => (x.o?.id ?? "") === (o?.id ?? ""));
      if (g) g.ids.push(d.id);
      else gives.push({ ids: [d.id], o: o ?? null });
    }
    const n = sets.length + gives.reduce((a, g) => a + g.ids.length, 0);
    const why = [notFit.length ? `${notFit.length} not taken: no device called “${notFit[0]}”${notFit.length > 1 && new Set(notFit).size > 1 ? " or the others" : ""} suits ${notFit.length === 1 ? "it" : "them"}` : "", refused ? `${refused} not taken: not one of ${refused === 1 ? "its" : "their"} choices` : ""].filter(Boolean).join("; ");
    if (!n) return editor.flash(why ? `Nothing pasted: ${why}` : "Nothing pasted: no cell picked takes it");
    editor.apply((p) => {
      for (const s of sets) setColumn(p, thingsIn(p, [s.id]), s.col, s.v);
      for (const g of gives) {
        const keys = g.ids.flatMap((id) => {
          const r = lineOf(id);
          return r && r.t.kind === "el" ? (deviceKey(p, r.t.el) ?? []) : [];
        });
        const id = g.o && (g.o.lib ? useLibraryDevice(p, deviceLibrary.get(g.o.id)!).id : g.o.id);
        setDevices(p, keys, id ?? null);
      }
    });
    editor.flash(`Pasted into ${n} cell${n === 1 ? "" : "s"}${why ? `; ${why}` : ""}`);
  }
  /** A row's ↗ (ruled 16:47): it on its sheet; a wire, its legs there. */
  function go(row: GRow) {
    const r = lineOf(row.id);
    if (!r) return;
    if (r.t.kind === "wire") editor.goToAll(r.t.legs.map((s) => s.id));
    else editor.goTo(r.t.el.id);
  }
  // Its keys along its foot: it edits, copies and pastes between its own cells, and undoes; nothing in or out (16:44).
  // Its keys along its foot, as every grid's (v0.9 E512, R41: `keys.ts`'s rows).
  const footKeys = gridFootKeys();
</script>

<div class="table-view">
  <div class="bar">
    <strong>All elements</strong>
    <input bind:value={text} placeholder="Search tag, type or label" aria-label="Search tag, type or label" />
    <span class="count">{shown.length} rows</span>
    <!-- *Expand all* at its head (v0.9 E469, P24), where All shows its headings. -->
    {#if keysShown.length}<span class="grow"></span><button class="small" onclick={() => open.all(keysShown, !open.allFolded(keysShown))} title="Open every heading, or fold them all away">{open.allFolded(keysShown) ? "Expand all" : "Collapse all"}</button>{/if}
  </div>
  <div class="bulk">
    <span>{cellCount} cell{cellCount === 1 ? "" : "s"} picked:</span>
    <button disabled={ids.length < 2 || !settable.length} onclick={fillAll} title="The first picked row's value down the rest picked; a series where it ends in a figure (FAN 1, FAN 2…)">Fill down</button>
    <span class="sep"></span>
    <!-- Find and replace on Ctrl+F (v0.9 E510): its boxes went from the bar to the grid's own find bar. -->
    <button onclick={() => grid?.openFind()} title="Find and replace over the whole grid: labels are changed, a find elsewhere lit faint (Ctrl+F)">Find… <kbd>Ctrl+F</kbd></button>
    <span class="sep"></span>
    <button disabled={!ids.length} onclick={() => lockAll(true)}>Fix tags</button>
    <button disabled={!ids.length} onclick={() => lockAll(false)}>Unfix</button>
  </div>
  <div class="split">
    <!-- The list down its side (v0.9 E425): by kind or by sheet, each with its rows' count; All shows them all. -->
    <div class="side">
      <div class="pt-chips by" role="radiogroup" aria-label="List by">
        <button class="pt-chip" class:on={by === "kind"} role="radio" aria-checked={by === "kind"} onclick={() => ((by = "kind"), (only = ""))}>By kind</button>
        <button class="pt-chip" class:on={by === "sheet"} role="radio" aria-checked={by === "sheet"} onclick={() => ((by = "sheet"), (only = ""))}>By sheet</button>
      </div>
      <div class="slist">
        <button class="srow" class:picked={!only} onclick={() => (only = "")}><span class="name">All</span><span class="n">{filtered.length}</span></button>
        {#each side as s (s.key)}
          <button class="srow" class:picked={only === s.key} onclick={() => (only = s.key)} title={s.sub}>
            <span class="name">{by === "sheet" ? `${s.name} ${s.sub}` : s.name}</span><span class="n">{s.n}</span>
          </button>
        {/each}
      </div>
    </div>
    <div class="gbox">
      {#if shown.length}
        <!-- Another kind or sheet picked starts the grid afresh: nothing picked in columns that aren't its. -->
        {#key `${by}:${only}`}
        <DataGrid bind:this={grid} {groups} {cols} label="All elements" {editable} {choices} oncommit={commit} oncommitmany={commitMany} onfold={fold} {onpick} onpaste={paste} ongo={go} copied={(n, c) => `Copied ${c} cell${c === 1 ? "" : "s"} from ${n} row${n === 1 ? "" : "s"}: Ctrl+V pastes them into the cells picked`} {footKeys} count="{shown.length} row{shown.length === 1 ? '' : 's'}" {replaceable} onsetmany={setMany} {menuItems} undo={() => editor.undo()} redo={() => editor.redo()} flash={editor.flash} />
        {/key}
      {:else}
        <p class="hint pad">Nothing matches.</p>
      {/if}
    </div>
  </div>
</div>

<style>
  .table-view {
    display: flex;
    flex-direction: column;
    height: 100%;
    min-height: 0;
    background: var(--panel);
  }
  /* Narrow, the bars wrap onto more rows rather than squeeze (after v0.6). */
  .bar,
  .bulk {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 6px 8px;
    padding: 6px 10px;
    border-bottom: 1px solid var(--line);
    font-size: 13px;
  }
  .bar > *,
  .bulk > * {
    white-space: nowrap;
  }
  .bar input,
  .bulk input {
    min-width: 0;
    flex: 1 1 8em;
    max-width: 16em;
  }
  .bulk {
    background: var(--raised);
  }
  .sep {
    width: 1px;
    height: 18px;
    background: var(--line);
  }
  .count {
    color: var(--text-3);
  }
  .grow {
    flex: 1;
  }
  /* The side list and the grid (v0.9 E425): the grid scrolls inside its own height, its heads kept. */
  .split {
    flex: none;
    display: grid;
    grid-template-columns: 220px minmax(0, 1fr);
    grid-template-rows: minmax(0, 1fr);
    height: calc(100vh - 300px);
    min-height: 320px;
  }
  .side {
    display: flex;
    flex-direction: column;
    min-height: 0;
    border-right: 1px solid var(--line);
  }
  .by {
    padding: 8px 10px;
    border-bottom: 1px solid var(--line);
  }
  .by .pt-chip {
    padding: 1px 10px;
    font-size: 12px;
  }
  .slist {
    overflow: auto;
    flex: 1;
    min-height: 0;
  }
  .srow {
    display: flex;
    align-items: baseline;
    gap: 6px;
    width: 100%;
    padding: 5px 10px;
    border: none;
    border-bottom: 1px solid var(--line);
    border-radius: 0;
    background: none;
    text-align: left;
    font-size: 13px;
  }
  .srow:hover {
    background: var(--hover);
  }
  .srow.picked {
    background: var(--picked);
    box-shadow: inset 3px 0 0 var(--accent);
  }
  .srow .name {
    flex: 1;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .srow .n {
    color: var(--text-3);
    font-size: 12px;
  }
  .gbox {
    display: flex;
    min-width: 0;
    min-height: 0;
  }
  .hint.pad {
    padding: 10px 12px;
    color: var(--text-3);
    font-size: 12px;
  }
</style>
