<script lang="ts">
  /**
   * A strip on its rail as the grid (E774, ruled 30 Dec 2026, 15:48: "Terminals table needs updating to the new standard";
   * v0.9 E400's table before): a row a piece in rail order, numbered as its blocks are, a stacked block's levels under it.
   * What each connection holds, and what each block is, set in its cell: typed, picked from its list, filled down, pasted,
   * or on every row picked at once. Rows picked by their numbers are dragged into a new order; on them ↵ puts in a copy, D
   * the strip's default, G a gap, J a jumper, Del takes them out. What the strip sets reads grey; set here, plain.
   */
  import type { Snippet } from "svelte";
  import type { Project, TermBlock, TermConn } from "../../core/model";
  import { applyBlockRow, blockRows, resetBlockRow } from "../../core/termpage";
  import { blocksForNumbers, moveStripPieces, placeNumbers, setStripGap, takeNumberOff } from "../../core/ops";
  import { cellOffers, stripNumbers, type NumberTarget } from "../../core/termnums";
  import { CONN_LABELS, CONNS, type TableRow } from "../../core/termtable";
  import { blockMarked, blockSetup, stripSettingsOf, type PlacedStrip } from "../../core/strips";
  import { terminalColourName } from "../../core/devices";
  import { TERMINAL_CSS } from "../../core/models3d";
  import type { GridOption } from "../../core/grid";
  import { sizeKey } from "../../core/termrules";
  import { inkOn } from "../../core/termdraw";
  import { OpError } from "../../core/ops";
  import type { Editor } from "../editor.svelte";
  import type { PasteAt } from "../pastecells";
  import { plainKey, type KeyRow } from "../keys";
  import DataGrid, { type GCell, type GChoices, type GCol, type GPick, type GRow } from "./DataGrid.svelte";
  import type { MenuItem } from "./ContextMenu.svelte";

  let {
    editor,
    project,
    ps,
    rows,
    blocks,
    strip,
    page,
    rail,
    railNo,
    lanes,
    named,
    picked,
    dragged,
    takes,
    over,
    leave,
    drop,
    onpicked,
    insert,
    takeOut,
    jumper,
    lanePicked,
    offJumper,
    menu,
    lane,
    colourOf,
  }: {
    editor: Editor;
    project: Project;
    ps: PlacedStrip;
    rows: TableRow[];
    blocks: TermBlock[];
    strip: string;
    page: string;
    rail: string;
    railNo: number;
    /** How wide its jumpers' lanes are, and what draws them in a row. */
    lanes: number;
    /** Its jumpers' longest name, in letters: the column's as wide. */
    named: number;
    lane: Snippet<[TableRow, number]>;
    /** The blocks and gaps picked, by id. */
    picked: string[];
    /** Numbers being dragged in from the list, and what a connection makes of them. */
    dragged: boolean;
    takes: (t: NumberTarget | null) => NumberTarget | null;
    over: (t: NumberTarget | null, e: DragEvent) => void;
    leave: () => void;
    drop: (t: NumberTarget | null, e: DragEvent) => void;
    /** Rows picked: their pieces, and the level each is picked on. */
    onpicked: (ids: string[], levels: Record<string, number>) => void;
    insert: (what: "copy" | "default" | "gap", after: string | null) => void;
    takeOut: (ids: string[]) => void;
    jumper: () => void;
    /** A jumper picked on its lane: Del takes it off. */
    lanePicked: boolean;
    offJumper: () => void;
    menu: (r: TableRow) => MenuItem[];
    colourOf: (c: string | undefined) => string;
  } = $props();

  const COLS: GCol[] = $derived([
    { key: "fn", label: "Kind", w: 190, drop: true },
    ...CONNS.map((c) => ({ key: c, label: CONN_LABELS[c], w: 92, least: 84, drop: true })),
    { key: "pot", label: "Potential", w: 110 },
    { key: "jumpers", label: "Jumpers", w: Math.max(90, lanes + 24 + 6 * named), least: Math.max(90, lanes + 24 + 6 * named), custom: true },
    { key: "levels", label: "Levels", w: 72, drop: true },
    { key: "connection", label: "Connection", w: 104, drop: true },
    { key: "size", label: "Size, mm²", w: 88, drop: true },
    { key: "colour", label: "Colour", w: 130, drop: true },
    { key: "flash", label: "Cover", w: 70 },
    { key: "marker", label: "Marker", w: 74 },
    { key: "builderNote", label: "Note for the builder", w: 230 },
  ]);
  const CONN = new Set<string>(CONNS);
  /** What's the whole block's, on its first row; the rest its level's. */
  const BLOCKS = new Set(["levels", "connection", "size", "colour", "flash", "marker", "builderNote"]);
  const blockOf = $derived(new Map(blocks.map((b) => [b.id, b])));
  const byKey = $derived(new Map(rows.map((r) => [r.key, r])));
  const st = $derived(stripSettingsOf(project, strip));
  const targetOf = (r: TableRow | undefined, c: string): NumberTarget | null => (r?.block && r.level !== undefined && CONN.has(c) ? { block: r.block, level: r.level, conn: c as TermConn } : null);
  /** Its page's row for a cell: the one place its choices and its words are (v0.9 E404). */
  function pageRow(r: TableRow, c: string) {
    const b = r.block ? blockOf.get(r.block) : undefined;
    if (!b) return undefined;
    const id = c === "fn" ? `L${r.level ?? 0}.fn` : c;
    return blockRows(project, ps, b, railNo).find((x) => x.id === id);
  }
  const words = (colour: string) => terminalColourName(colour);
  /** A body's colour as it's drawn: an earth's green and yellow by its wire's code. */
  const tint = (colour: string) => TERMINAL_CSS[colour] ?? colour;
  const CONNECTION: Record<string, string> = { push: "Push-in", screw: "Screw" };

  function cellsOf(r: TableRow): Record<string, GCell> {
    const out: Record<string, GCell> = {};
    const dead = (title = "") => ({ text: "", dead: true, ...(title ? { title } : {}) });
    const b = r.block ? blockOf.get(r.block) : undefined;
    const own = r.kind === "block";
    out.fn = {
      text: r.what,
      ...(r.kind === "block" ? { strong: true } : r.byItself ? { grey: true } : {}),
      ...(r.impossible ? { dot: { level: "error" as const, title: `Impossible: ${r.impossible}` } } : r.notMade ? { dot: { level: "later" as const, title: `Speculative: ${r.notMade}` } } : {}),
      title: r.words ? `${r.code ?? ""} · ${r.words}` : (r.note ?? ""),
    };
    for (const c of CONNS) {
      const cell = r.cells?.find((x) => x.conn === c);
      if (!cell) out[c] = r.kind === "gap" || r.byItself || (own && !r.cells) ? dead(r.byItself ? `Put in by itself: ${r.note ?? ""}` : "") : dead();
      else if (!cell.has) out[c] = dead("This block hasn't got this connection");
      else
        out[c] = {
          text: cell.tag ?? "",
          ...(cell.worked ? { grey: true, editValue: "", title: "Worked out: the boundary or earth terminal's panel end, the same number. Type over it to put one of your own here; empty it and this comes back" } : cell.tag ? { strong: true } : { ghost: "free" }),
        };
    }
    out.pot = r.potential ? { text: r.potential.name, chip: { text: r.potential.name, fill: colourOf(r.potential.colour), ink: inkOn(colourOf(r.potential.colour)) } } : r.cells ? { text: "" } : dead();
    if (r.mains && r.cells) out.pot = { ...out.pot!, title: "Mains: its numbers reach a low-voltage supply. A cover's yours to add, in Cover" };
    out.jumpers = { text: "" };
    if (r.kind === "gap") {
      for (const c of BLOCKS) out[c] = dead();
      out.size = { text: `${r.len ?? 0} mm`, editValue: String(r.len ?? 0), title: "The gap's length, along the rail" };
      return out;
    }
    if (!own || !b) {
      for (const c of BLOCKS) out[c] = dead(r.kind === "level" ? "Its block's: on the row above" : "");
      return out;
    }
    const setup = blockSetup(project, strip, b);
    const theirs = { grey: true, title: "The strip's, from Strip Settings. Set here for this block alone" };
    out.levels = { text: String(b.levels.length) };
    out.connection = { text: CONNECTION[b.connection ?? st.connection]!, ...(b.connection ? {} : theirs) };
    out.size = { text: sizeKey(b.size ?? st.size), ...(b.size ? {} : theirs) };
    out.colour = { text: words(setup.colour), swatch: tint(setup.colour), ...(b.colour ? {} : { ...theirs, title: "The strip's, or its function's own: an earth's green and yellow, a fuse's black" }) };
    out.flash = { text: b.flash ? "Yes" : "No", tick: !!b.flash, title: "A flash cover over it" };
    out.marker = { text: blockMarked(b) ? "Yes" : "No", tick: blockMarked(b), title: "Its number markers, one a level" };
    const note = r.forBuilder ?? "";
    out.builderNote = { text: note, title: note };
    return out;
  }
  const label = (r: TableRow) => r.no ?? (r.kind === "gap" ? "·" : "");
  const groups = $derived([
    {
      key: "",
      rows: rows.map((r): GRow => ({ id: r.key, label: label(r), cells: cellsOf(r), ...(r.kind === "level" ? { indent: true } : {}) })),
      empty: { hint: "", cols: { fn: "", f1: "", f2: "", p1: "", p2: "" }, ghost: { fn: "<a block>", f1: "<number>" } },
    },
  ]);

  const editable = (row: GRow, c: string) => {
    const r = byKey.get(row.id);
    if (!r || row.cells[c]?.dead || c === "pot" || c === "jumpers") return false;
    if (r.kind === "gap") return c === "size";
    if (c === "fn") return !!r.block && r.level !== undefined;
    return !!r.block;
  };
  /** Numbers by their tags, the strip's. */
  const numbers = $derived(stripNumbers(project, strip));
  function choices(row: GRow, c: string): GChoices | undefined {
    const r = byKey.get(row.id);
    if (!r) return undefined;
    const t = targetOf(r, c);
    if (t) {
      const list = cellOffers(project, ps.rs, t).map((n) => ({ text: n.tag, says: [n.does ?? n.potential?.name, n.at ? `at ${n.at.said}` : ""].filter(Boolean).join(" · ") }));
      return { strict: true, head: r.potential ? `Numbers at ${r.potential.name}, unplaced first` : "Numbers that can go here, unplaced first", list: [{ text: "", says: "free" }, ...list] };
    }
    if (c === "flash" || c === "marker" || c === "builderNote" || r.kind === "gap") return undefined;
    const p = pageRow(r, c);
    const opts = p && "options" in p.editor ? (p.editor.options as GridOption[]) : [];
    const list: GChoices["list"] = opts.filter((o) => !o.off).map((o) => ({ text: textOf(c, o), says: "", ...(o.swatch ? { swatch: o.swatch } : {}) }));
    // What the strip sets comes back where it's set here.
    if (["connection", "size", "colour"].includes(c)) list.unshift({ text: "The strip's", says: c === "size" ? sizeKey(st.size) : c === "connection" ? CONNECTION[st.connection]! : words(st.colour), ...(c === "colour" ? { swatch: tint(st.colour) } : {}) });
    return list.length ? { strict: true, list } : undefined;
  }
  const textOf = (c: string, o: { value: string; label: string }) => (c === "colour" ? words(o.value) : o.label);

  /** A cell set, on a project being changed: refused, it says why. */
  function setOne(p: Project, r: TableRow, c: string, v: string) {
    const value = v.trim();
    if (r.kind === "gap") {
      if (c === "size") setStripGap(p, page, rail, strip, r.key, Number(value.replace(/mm$/i, "")));
      return;
    }
    if (!r.block) return;
    const t = targetOf(r, c);
    if (t) {
      if (!value) return void takeNumberOff(p, page, rail, strip, t);
      const n = stripNumbers(p, strip).find((x) => x.tag.toLowerCase() === value.toLowerCase());
      if (!n) throw new OpError(`${strip} has no terminal ${value} in Draft`);
      placeNumbers(p, page, rail, strip, t, [n.id]);
      return;
    }
    const id = c === "fn" ? `L${r.level ?? 0}.fn` : c;
    if (c === "flash") return applyBlockRow(p, page, rail, strip, [r.block], id, value === "Yes" ? "1" : "0");
    if (c === "marker") return applyBlockRow(p, page, rail, strip, [r.block], id, value === "Yes" ? "on" : "off");
    if (c === "builderNote") return applyBlockRow(p, page, rail, strip, [r.block], id, value);
    if (value === "The strip's" || !value) return ["connection", "size", "colour"].includes(c) ? resetBlockRow(p, page, rail, strip, [r.block], c) : undefined;
    const row = pageRow(r, c);
    const opts = row && "options" in row.editor ? (row.editor.options as { value: string; label: string; off?: string }[]) : [];
    const o = opts.find((x) => textOf(c, x).toLowerCase() === value.toLowerCase() || x.value.toLowerCase() === value.toLowerCase());
    if (!o) throw new OpError(`${value} isn't one of a block's ${COLS.find((x) => x.key === c)?.label.toLowerCase()}s`);
    if (o.off) throw new OpError(o.off);
    applyBlockRow(p, page, rail, strip, [r.block], id, o.value);
  }
  function onsetmany(sets: { row: GRow; col: string; value: string }[]) {
    editor.apply((p) => { for (const s of sets) { const r = byKey.get(s.row.id); if (r && editable(s.row, s.col)) setOne(p, r, s.col, s.value); } });
  }
  function onempty(_g: unknown, c: string, value: string): string | void {
    const v = value.trim();
    if (!v) return;
    let made = "";
    const ok = editor.apply((p) => {
      if (CONN.has(c)) {
        const n = stripNumbers(p, strip).find((x) => x.tag.toLowerCase() === v.toLowerCase());
        if (!n) throw new OpError(`${strip} has no terminal ${v} in Draft`);
        made = blocksForNumbers(p, page, rail, strip, [n.id]).made[0]?.id ?? "";
      }
    });
    if (!CONN.has(c)) return void insert("copy", rows.map(pieceOf).filter(Boolean).pop() ?? null);
    return ok ? made : undefined;
  }
  /**
   * Numbers or settings pasted down from a cell, by the rows as they're seen, those that take none passed over; past the
   * last row, numbers a block each, copies of the last. A row's its place on the rail, so whole rows are their settings.
   */
  function onpaste(_text: string, at: PasteAt) {
    const { lines, keys: named } = at.read;
    const c0 = at.columns.indexOf(at.picked?.cols[0] ?? at.col);
    const keys = at.read.placed ? named : at.columns.slice(Math.max(0, c0));
    const first = at.picked?.rows[0]?.row ?? at.row;
    const from = first ? at.shown.indexOf(first) : at.shown.length;
    const numbers = CONN.has(keys[0] ?? "");
    // Down the rows that take it, as a block's four connections are only on some.
    const takers = at.shown.slice(Math.max(0, from)).filter((g) => { const r = byKey.get(g.id); return r?.block && (numbers ? r.cells : true); });
    // One line fills every row picked; a block of them, over and over.
    const picked = new Set(at.picked?.rows.map((x) => x.row.id));
    const over = takers.filter((g) => picked.has(g.id)).length;
    const tall = over > lines.length && over % lines.length === 0 ? over : lines.length;
    let more = 0;
    editor.apply((p) => {
      for (const c of at.cut ?? []) { const r = byKey.get(c.row.id); if (r && editable(c.row, c.col)) setOne(p, r, c.col, c.value); }
      const left: string[] = [];
      for (let i = 0; i < tall; i++) {
        const l = lines[i % lines.length]!;
        const g = takers[i];
        if (!g) {
          if (l[0]?.trim() && numbers) left.push(l[0].trim());
          continue;
        }
        l.forEach((v, k) => {
          const c = keys[k];
          if (c && editable(g, c) && v.trim()) setOne(p, byKey.get(g.id)!, c, v);
        });
      }
      if (left.length) {
        const all = stripNumbers(p, strip);
        const ids = left.map((t) => {
          const n = all.find((x) => x.tag.toLowerCase() === t.toLowerCase());
          if (!n) throw new OpError(`${strip} has no terminal ${t} in Draft`);
          return n.id;
        });
        more = blocksForNumbers(p, page, rail, strip, ids).made.length;
      }
    });
    if (more) editor.flash(`${more} block${more === 1 ? "" : "s"} added at the foot, copies of the last`);
  }

  const pieceOf = (r: TableRow): string | undefined => (r.kind === "block" || r.kind === "level" ? r.block : r.kind === "gap" ? r.key : undefined);
  const piecesOf = (rs: GRow[]) => [...new Set(rs.map((x) => pieceOf(byKey.get(x.id)!)).filter((x): x is string => !!x))];
  let grid: DataGrid | undefined = $state();
  let whole = false;
  /** Picked down *Jumpers* alone, which holds nothing to type: J's cells as well as its rows (30 Dec 2026, 18:34). */
  let onJumpers = false;
  let mine = "";
  function onpick(p: GPick) {
    whole = p.cols.length === COLS.length;
    onJumpers = p.cols.length === 1 && p.cols[0] === "jumpers";
    const rs = p.rows.map((x) => byKey.get(x.row.id)).filter((r): r is TableRow => !!r);
    const ids = piecesOf(p.rows.map((x) => x.row));
    mine = ids.join();
    onpicked(ids, Object.fromEntries(rs.filter((r) => r.block && r.level !== undefined).map((r) => [r.block!, r.level!])));
  }
  // Picked on the rail's picture or in 3D: its rows here.
  $effect(() => {
    const now = picked.join();
    if (now === mine || !picked.length) return;
    mine = now;
    grid?.pickRows(rows.filter((r) => { const p = pieceOf(r); return p && picked.includes(p); }).map((r) => r.key));
  });
  /** A piece moved before another, or to the foot: dragged by its number, or Alt and an arrow. */
  function move(rs: GRow[], before: GRow | null) {
    const ids = piecesOf(rs);
    const i = before ? rows.findIndex((r) => r.key === before.id) : -1;
    const next = i < 0 ? null : (rows.slice(i).map(pieceOf).find((x) => x && !ids.includes(x)) ?? null);
    if (ids.length) editor.apply((p) => moveStripPieces(p, page, rail, strip, ids, next));
  }
  function step(rs: GRow[], dir: -1 | 1) {
    const ids = piecesOf(rs);
    const order = [...new Set(rows.map(pieceOf).filter((x): x is string => !!x))];
    const [a, z] = [order.indexOf(ids[0]!), order.indexOf(ids[ids.length - 1]!)];
    const to = dir < 0 ? order[a - 1] : order[z + 2];
    if (dir < 0 ? !to : z >= order.length - 1) return;
    editor.apply((p) => moveStripPieces(p, page, rail, strip, ids, to ?? null));
  }
  /** The strip's own keys, with whole rows picked: a letter typed in a cell is still a letter. */
  function keys(e: KeyboardEvent) {
    const k = e.key.toLowerCase();
    if (!plainKey(e) || (e.target as HTMLElement).closest("input, select, textarea")) return;
    // A jumper picked on its lane comes first (v0.9 E402): the grid would clear what's in the cells.
    if ((k === "delete" || k === "backspace") && lanePicked) {
      offJumper();
      e.preventDefault();
      e.stopPropagation();
      return;
    }
    if (!(whole || (onJumpers && k === "j")) || !picked.length) return;
    const last = picked[picked.length - 1]!;
    if (k === "enter") insert("copy", last);
    else if (k === "d") insert("default", last);
    else if (k === "g") insert("gap", last);
    else if (k === "j") jumper();
    else return;
    e.preventDefault();
    e.stopPropagation();
  }
  const FOOT: KeyRow[] = (
    [
      ["Enter", "edits, or copies a row"],
      ["D", "default block"],
      ["G", "gap"],
      ["J", "jumper"],
      ["Delete", "clears, or takes out"],
      ["Ctrl+Z", "undo"],
      ["Right-click", "more"],
    ] as const
  ).map(([key, does]) => ({ id: `strip-${key}`, on: [], key, does }));
  const target = (row: GRow, c: string) => targetOf(byKey.get(row.id), c);
</script>

{#snippet lanesOf(row: GRow)}
  {@const i = rows.findIndex((r) => r.key === row.id)}
  {#if i >= 0}{@render lane(rows[i]!, i)}{/if}
{/snippet}

<div class="tt" onkeydowncapture={keys} role="presentation">
  <DataGrid
    bind:this={grid}
    {groups}
    cols={COLS}
    label="{strip}, in rail order"
    store="terminals"
    freeze="fn"
    custom={lanesOf}
    ordered
    {editable}
    {choices}
    oncommit={(row, c, v) => { const r = byKey.get(row.id); if (r) editor.apply((p) => setOne(p, r, c, v)); }}
    oncommitmany={(rs, c, v) => onsetmany(rs.map((row) => ({ row, col: c, value: v })))}
    {onsetmany}
    {onempty}
    onadd={() => insert("copy", rows.map(pieceOf).filter(Boolean).pop() ?? null)}
    oninsert={(row, below, n) => {
      const all = [...new Set(rows.map(pieceOf).filter((x): x is string => !!x))];
      const p = pieceOf(byKey.get(row.id)!) ?? all[all.length - 1]!;
      const after = below ? p : (all[all.indexOf(p) - 1] ?? null);
      for (let k = 0; k < n; k++) insert("copy", after);
    }}
    ondeleterows={(rs) => takeOut(piecesOf(rs))}
    onduplicate={(rs) => insert("copy", piecesOf(rs).pop() ?? null)}
    onmove={step}
    onmoverows={move}
    {onpaste}
    {onpick}
    menuItems={(p) => { const r = p.rows.length ? byKey.get(p.rows[p.rows.length - 1]!.row.id) : undefined; return r ? menu(r) : []; }}
    lit={(row, c) => (dragged && CONN.has(c) && !row.cells[c]?.dead ? !!takes(target(row, c)) : undefined)}
    oncellover={(row, c, e) => dragged && over(target(row, c), e)}
    oncellleave={leave}
    oncelldrop={(row, c, e) => dragged && drop(takes(target(row, c)) ? target(row, c) : null, e)}
    undo={() => editor.undo()}
    redo={() => editor.redo()}
    footKeys={FOOT}
    count="{blocks.length} block{blocks.length === 1 ? '' : 's'} · {numbers.filter((n) => n.at).length} of {numbers.length} numbers placed"
    flash={(said) => editor.flash(said)}
  />
</div>

<style>
  /* The lanes run down through their rows, edge to edge. */
  .tt :global(td.cell.jumpers) {
    padding: 0;
    overflow: visible;
  }
  .tt {
    display: flex;
    flex-direction: column;
    flex: 1;
    min-width: 0;
    min-height: 0;
  }
</style>
