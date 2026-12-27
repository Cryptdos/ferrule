<script lang="ts">
  /**
   * The *Terminals* window (v0.9 E400, ruled 23 Dec 2026; it replaces v0.8 E316's strip window and v0.9 E74's): a strip
   * on its rail as a table, the one place it's edited (16:33, 16:48); the whole rail under it, in 2D and 3D (E403); and
   * at its right a block's page, or the strip's, as the property grid (E404, E405). Every piece on the rail a row, in
   * rail order; seconds a block, for strips of 100 and more: rows added without going back to the top, dragged into a
   * new order, keys alongside clicks (10:28). No validation and no Check in it (10:55, V32): nothing judges the
   * arrangement. Numbers are dropped onto connections from the numbers list down its left, or typed in a cell (E401);
   * jumpers made as lanes (E402).
   */
  import type { Project } from "../../core/model";
  import type { Editor } from "../editor.svelte";
  import { ctrlHeld, held } from "../keys";
  import Icon from "./Icon.svelte";
  import Modal from "./Modal.svelte";
  import { dismiss } from "../dismiss";
  import PropGrid from "./PropGrid.svelte";
  import TermRail from "./TermRail.svelte";
  import TermRail3d from "./TermRail3d.svelte";
  import { gridMerged } from "../../core/grid";
  import { CONN_LABELS, CONNS, railTakes, railView, tableLanes, tableRows, type LaneCell, type TableRow } from "../../core/termtable";
  import { railNumber, surfaceName } from "../../core/ga";
  import { applyBlockRow, applyStripRow, blockMarks, blockNotes, blockRows, stripDefault, stripRows, BLOCK_RESETS, resetBlockRow } from "../../core/termpage";
  import { addStripJumper, addStripPiece, blocksForNumbers, generateFromNumbers, layStripHere, moveStripPieces, placeNumbers, removeStripJumper, removeStripPieces, setJumperSlot, setJumperSpan, setStripDefault, setStripGap, splitIntoCommon, stripInNumberOrder, takeNumberOff, toggleJumperTooth } from "../../core/ops";
  import { jumperChannels, jumperProblem, jumperSide, jumperSideOf, sideWords } from "../../core/jumpers";
  import { cellOffers, dropSaid, generatedBlocks, numberGoes, stripNumbers, type GeneratedBlock, type NumberTarget, type StripNumber } from "../../core/termnums";
  import type { GridRow } from "../../core/grid";
  import type { TermConn } from "../../core/model";
  import { blockMarked, blockSetup, placedNumbers, placedStrips, stripBlocks, stripNames, stripSettingsOf, stripTerminals } from "../../core/strips";
  import { terminalColourName } from "../../core/devices";
  import { FN_WORDS, TERM_SIZES, markerEnds, sizeKey, stackOf } from "../../core/termrules";
  import { CONDUCTOR_CSS } from "../../core/models3d";
  import { inkOn, TERM_INK } from "../../core/termdraw";

  let { editor, onclose }: { editor: Editor; onclose: () => void } = $props();

  const project = $derived(editor.project);
  const on = $derived(editor.stripsOn);
  const page = $derived(on ? project.pages.find((pg) => pg.id === on.page) : undefined);
  const rail = $derived(page && on ? (page.gaItems ?? []).find((it) => it.id === on.rail && it.kind === "rail") : undefined);
  const view = $derived(page && rail ? railView(project, page, rail) : null);
  const strip = $derived(on?.strip && view?.strips.some((s) => s.rs.strip === on.strip) ? on.strip : (view?.strips[0]?.rs.strip ?? ""));
  const ps = $derived(view?.strips.find((s) => s.rs.strip === strip));
  const rows = $derived(ps ? tableRows(project, ps) : []);
  const blocks = $derived(ps ? stripBlocks(ps.rs) : []);
  const railNo = $derived(view ? Number(view.name.match(/^Rail (\d+)/)?.[1] ?? 0) : 0);

  /** The rows picked: blocks and gaps, by id. A level row picks its block. */
  let picked = $state<string[]>([]);
  /** The page at the right: the picked blocks', or the strip's. */
  let pageOf = $state<"block" | "strip">("block");
  let overlays = $state({ markers: true, jumpers: true, potentials: true });
  let tab = $state<"2d" | "3d">("2d");
  let zoom = $state(0);
  /** The rail pane's height, px: dragged taller by its top edge to see the blocks larger (*fit* fills it). */
  let railH = $state(230);
  function startSplit(e: PointerEvent) {
    const y0 = e.clientY;
    const h0 = railH;
    const el = e.currentTarget as HTMLElement;
    el.setPointerCapture(e.pointerId);
    const move = (ev: PointerEvent) => (railH = Math.round(Math.min(560, Math.max(140, h0 + (y0 - ev.clientY)))));
    const up = () => {
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerup", up);
    };
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerup", up);
  }
  /** The + menu (16:50): where it inserts, after which piece (null: at the head), and where it's drawn. */
  let menu: { after: string | null; x: number; y: number } | null = $state(null);
  /** *Lay a strip here…*: its name, where along the rail, and for a project's first strip its setup (R9). */
  let laying: { name: string; at: number; connection: "push" | "screw"; size: number } | null = $state(null);
  let dragging = $state<string[]>([]);
  let over = $state("");
  let tableEl: HTMLDivElement | undefined = $state();

  // A strip or rail changed: what was picked on the last one isn't on this one.
  $effect(() => {
    const ids = new Set(ps?.rs.pieces.map((p) => p.id) ?? []);
    if (picked.some((id) => !ids.has(id))) picked = picked.filter((id) => ids.has(id));
  });
  // The 3D window framed here follows the pick (v0.9 E403: picked in either, picked in both), and a pick there comes here.
  $effect(() => {
    const f = editor.view3dFocus;
    if (f && rail && f.rail === rail.id && f.piece && !picked.includes(f.piece)) {
      if (f.strip !== strip && on) editor.stripsOn = { ...on, strip: f.strip };
      picked = [f.piece];
      pageOf = "block";
    }
  });
  function shareWith3d(key: string) {
    const f = editor.view3dFocus;
    if (f && rail && f.rail === rail.id) editor.view3dFocus = { ...f, strip, piece: key };
  }

  const pieceOf = (r: TableRow): string | null => (r.kind === "block" || r.kind === "level" ? (r.block ?? null) : r.kind === "gap" ? r.key : null);
  /** The piece a row stands before, for a drop on it: brackets and plates stand for the next piece. */
  function pieceBefore(i: number): string | null {
    for (let k = i; k < rows.length; k++) {
      const p = pieceOf(rows[k]!);
      if (p) return p;
    }
    return null;
  }
  /** The row last clicked, where a Shift-click's run starts (v0.9 E450). */
  let pickAnchor: string | null = null;
  function pick(r: TableRow, e?: MouseEvent) {
    const p = pieceOf(r);
    if (!p) return;
    pageOf = "block";
    lanePick = null;
    // Shift-click (v0.9 E450, ruled 16:54): every row from the last picked to this one, as the app's other lists pick;
    // on a level's row, that level on each block of the run that has it, for J.
    const keys = rows.map((x) => x.key);
    const [a, z] = [pickAnchor ? keys.indexOf(pickAnchor) : -1, keys.indexOf(r.key)];
    if (e && held(e, "strip-pick-run") && a >= 0 && z >= 0) {
      const run = [...new Set(rows.slice(Math.min(a, z), Math.max(a, z) + 1).map(pieceOf).filter((x): x is string => !!x))];
      picked = run;
      const lv = r.level;
      pickedLevels = lv === undefined ? {} : Object.fromEntries(run.filter((id) => (blocks.find((b) => b.id === id)?.levels.length ?? 0) > lv).map((id) => [id, lv]));
      shareWith3d(p);
      return;
    }
    pickAnchor = r.key;
    if (e && held(e, "strip-pick-add")) picked = picked.includes(p) ? picked.filter((x) => x !== p) : [...picked, p];
    else picked = [p];
    // The level a row is on, for J (v0.9 E402): a level's row, or a one-level block's; a stacked block's own row, none.
    const levels = Object.fromEntries(Object.entries(pickedLevels).filter(([id]) => picked.includes(id) && id !== p));
    if (r.level !== undefined && picked.includes(p)) levels[p] = r.level;
    pickedLevels = levels;
    shareWith3d(p);
  }
  function pickKey(key: string, s: string) {
    if (s !== strip && on) editor.stripsOn = { ...on, strip: s };
    picked = [key];
    pickedLevels = {};
    lanePick = null;
    pageOf = "block";
    shareWith3d(key);
  }
  const at = () => ({ page: page!.id, rail: rail!.id });
  function apply(f: (p: Project) => void): boolean {
    return editor.apply(f);
  }
  /** A new row under a piece (null: at the head): a copy of the block above, the strip's default, or a gap. */
  function insert(what: "copy" | "default" | "gap", after: string | null) {
    menu = null;
    let made = "";
    if (apply((p) => (made = addStripPiece(p, at().page, at().rail, strip, what, after).id))) {
      picked = [made];
      pageOf = "block";
    }
    tableEl?.focus();
  }
  const lastPiece = $derived(ps?.rs.pieces.at(-1)?.id ?? null);
  const lastBlock = $derived(blocks.at(-1));
  function takeOut() {
    if (!picked.length) return;
    const ids = picked;
    const i = rows.findIndex((r) => pieceOf(r) === ids[0]);
    if (apply((p) => removeStripPieces(p, at().page, at().rail, strip, ids))) {
      const next = rows.slice(i + 1).map(pieceOf).find((x) => x && !ids.includes(x)) ?? rows.slice(0, i).map(pieceOf).filter(Boolean).at(-1);
      picked = next ? [next] : [];
    }
  }
  /**
   * Ctrl+Z undoes and Ctrl+Y (or Ctrl+Shift+Z) redoes in the window (v0.9 E451): the editor's keys stop at a window, so
   * what the window's keys did (D, Enter, G, J, Del…) wasn't undone from it. Not in a box being typed in: its own undo.
   */
  let twEl = $state<HTMLElement | null>(null);
  function undoKeys(e: KeyboardEvent) {
    if (!twEl?.contains(e.target as Node) || (e.target as HTMLElement).closest("input, select, textarea") || !ctrlHeld(e)) return;
    const k = e.key.toLowerCase();
    if (k === "z") {
      e.preventDefault();
      if (held(e, "redo")) editor.redo();
      else editor.undo();
    } else if (k === "y") {
      e.preventDefault();
      editor.redo();
    }
  }
  function onkey(e: KeyboardEvent) {
    if (!ps || (e.target as HTMLElement).closest("input, select, textarea")) return;
    const cur = picked.at(-1) ?? null;
    const k = e.key;
    if (k === "Enter") insert("copy", cur ?? lastPiece);
    else if (k === "d" || k === "D") insert("default", cur ?? lastPiece);
    else if (k === "g" || k === "G") insert("gap", cur ?? lastPiece);
    else if (k === "j" || k === "J") makeJumper();
    else if ((k === "Delete" || k === "Backspace") && lanePick) takeOffJumper(lanePick);
    else if (k === "Escape" && (lanePick || laneMenu)) {
      // Esc unpicks the jumper, and the window stays open.
      lanePick = laneMenu = null;
      e.stopPropagation();
    }
    else if (k === "Delete" || k === "Backspace") takeOut();
    else if (k === "ArrowDown" || k === "ArrowUp") {
      const keys = rows.map(pieceOf).filter((x, i, a): x is string => !!x && a.indexOf(x) === i);
      const i = cur ? keys.indexOf(cur) : -1;
      const n = keys[Math.min(keys.length - 1, Math.max(0, i + (k === "ArrowDown" ? 1 : -1)))];
      if (n) (picked = [n]), shareWith3d(n);
    } else return;
    e.preventDefault();
  }
  function drop(i: number | null) {
    const ids = dragging;
    dragging = [];
    over = "";
    if (!ids.length) return;
    const before = i === null ? null : pieceBefore(i);
    if (before && ids.includes(before)) return;
    apply((p) => moveStripPieces(p, at().page, at().rail, strip, ids, before));
  }

  // --- The page at the right: a block's (E404), or the strip's (E405) ---
  const pickedBlocks = $derived(blocks.filter((b) => picked.includes(b.id)));
  const showStrip = $derived(pageOf === "strip" || !pickedBlocks.length);
  const gridRows = $derived(ps && !showStrip ? gridMerged(pickedBlocks.map((b) => blockRows(project, ps, b, railNo))) : strip ? stripRows(project, strip) : []);
  const one = $derived(pickedBlocks.length === 1 ? pickedBlocks[0]! : null);
  const marks = $derived(one && !showStrip ? blockMarks(project, strip, one) : []);
  const notes = $derived(one && !showStrip ? blockNotes(project, one) : {});
  const noOf = (id: string) => blocks.findIndex((b) => b.id === id) + 1;
  const blockLabel = (id: string) => {
    const b = blocks.find((x) => x.id === id);
    return b ? `Block ${noOf(id)} · ${b.levels.map((l) => FN_WORDS[l.fn]).join(" / ")} · ${strip}` : "";
  };
  /** *Split into common blocks* (as drafted): offered on a block of levels where each level is a common block alone. */
  const splittable = $derived(!!one && one.levels.length > 1 && marks.some((m) => m.mark === "exotic") && one.levels.every((l) => !!stackOf([l.fn], one.connection ?? "push", one.size ?? 2.5)));
  function onGrid(id: string, value: string) {
    if (showStrip) apply((p) => applyStripRow(p, strip, id, value));
    else apply((p) => applyBlockRow(p, at().page, at().rail, strip, pickedBlocks.map((b) => b.id), id, value));
  }

  // --- The head and foot ---
  /**
   * The panel's rails grouped by where they are (v0.9 E462, ruled 16:54, on mock-up 05): under each surface's name, each
   * rail by its number and the room left on it, in the sheet's order; no blank line among them.
   */
  const railGroups = $derived(
    project.pages
      .filter((pg) => pg.ga && pg.surface && (pg.gaItems ?? []).some((it) => it.kind === "rail"))
      .map((pg) => ({
        name: surfaceName(project, pg) || pg.title,
        rails: (pg.gaItems ?? [])
          .filter((it) => it.kind === "rail")
          .map((r) => {
            const v = railView(project, pg, r);
            const room = Math.round(v.free.reduce((a, f) => a + f.to - f.from, 0));
            // Its surface's name with it in the bar's select (v0.9 E544, E550): *Backplate C1, Rail 1 • 20 mm free*.
            return { page: pg.id, rail: r.id, n: railNumber(pg, r), label: `Rail ${railNumber(pg, r)} · ${room} mm free`, long: `${surfaceName(project, pg) || pg.title}, Rail ${railNumber(pg, r)} • ${room} mm free` };
          })
          .sort((a, b) => a.n - b.n),
      })),
  );
  const rails = $derived(railGroups.flatMap((g) => g.rails));
  const firstStrip = $derived(!placedStrips(project).length && !Object.keys(project.strips ?? {}).length);
  const allNumbers = $derived(strip ? stripTerminals(project, strip).length : 0);
  const placedHere = $derived(strip ? new Set(placedStrips(project).filter((q) => q.rs.strip === strip).flatMap(placedNumbers)).size : 0);
  // Every block gets its markers (v0.9 E406, C3): one a level, blank where it has no number.
  // None for a block with its markers off, an earth's to start (v0.9 E449).
  // Two a level where the strip's markers are on both sides (v0.9 E556).
  const markers = $derived(blocks.reduce((a, b) => a + (blockMarked(b) ? b.levels.length : 0), 0) * markerEnds(stripSettingsOf(editor.project, strip).markers));
  /** The picture's 3D tab's ▾ open (v0.9 E544). */
  let menu3d = $state(false);
  /**
   * The strips *Lay a strip here…* offers (v0.9 E545, ruled 23:19): every strip the project has but this rail's, each
   * saying what laying it does: one on another rail moves here, one kept off its rail is laid with its blocks, one not
   * laid yet begins here. No new name: a strip is named by its terminals in Draft.
   */
  const toLay = $derived.by(() => {
    const laid = placedStrips(project);
    return stripNames(project)
      .filter((n) => !view?.strips.some((s) => s.rs.strip === n))
      .map((name) => {
        const there = laid.find((ps) => ps.rs.strip === name);
        const says = there ? `on ${surfaceName(project, there.page) || there.page.title}, Rail ${railNumber(there.page, there.rail)}: moves here` : project.strips?.[name]?.off ? "off its rail: laid here with its blocks" : "not laid yet: begins here";
        return { name, says, moves: !!there };
      });
  });
  function startLaying() {
    const known = toLay.map((t) => t.name);
    // The strip it was opened for, from a terminal's Terminals… in Draft (v0.9 E411), where it isn't on this rail.
    laying = { name: (on?.strip && known.includes(on.strip) ? on.strip : known[0]) ?? "", at: Math.round(view?.free[0]?.from ?? 0), connection: "push", size: 2.5 };
  }
  function lay() {
    const l = laying;
    if (!l) return;
    if (apply((p) => void layStripHere(p, at().page, at().rail, l.name, l.at, firstStrip ? { connection: l.connection, size: l.size } : undefined))) {
      editor.stripsOn = { page: at().page, rail: at().rail, strip: l.name.trim() };
      laying = null;
      picked = [];
      pageOf = "strip";
    }
  }
  function open3d() {
    if (!page || !rail) return;
    editor.view3dFocus = { page: page.id, rail: rail.id, strip, piece: picked[0] ?? "" };
    editor.open.view3d = true;
  }
  // --- Jumpers as lanes beside the rows (v0.9 E402, ruled 17:23): made with J, edited on their lanes ---
  /** A lane's width, px: a lane a jumper, reused down the strip where spans don't meet. */
  const LANE = 12;
  /** The jumper picked on its lane: Del takes it off. */
  let lanePick = $state<string | null>(null);
  /** An end being dragged: the span it would have, and why it stops where it does. */
  let laneDrag = $state<{ id: string; end: "first" | "last"; from: string; to: string; moved: boolean; why: string; x: number; y: number } | null>(null);
  /** A gap's length typed on its dimension on the rail (v0.9 E400), as in its row. */
  let gapEdit = $state<{ key: string; x: number; y: number; text: string } | null>(null);
  /** The menu on a jumper's name: its channel and side, where it has a choice, and *Take it off*. */
  let laneMenu = $state<{ id: string; x: number; y: number } | null>(null);
  const lanes = $derived(ps ? tableLanes(project, ps, rows, laneDrag ? { [laneDrag.id]: { from: laneDrag.from, to: laneDrag.to } } : {}) : { lanes: 0, jumpers: [], rows: {} as Record<string, LaneCell[]> });
  const jumperOf = (id: string) => (ps?.rs.jumpers ?? []).find((j) => j.id === id);
  const headsAt = (i: number) => lanes.jumpers.filter((j) => j.first === i);
  /** The level the picked rows are on, for J: a level's row says it; a one-level block's row is its level. */
  let pickedLevels = $state<Record<string, number>>({});
  function makeJumper() {
    if (!ps || pickedBlocks.length < 2) return void editor.flash("Pick two or more blocks' rows on one level, then J");
    const levels = [...new Set(pickedBlocks.map((b) => pickedLevels[b.id]).filter((n): n is number => n !== undefined))];
    if (levels.length > 1) return void editor.flash("Pick one level: J makes one jumper, on one level");
    const level = levels[0] ?? (pickedBlocks.every((b) => b.levels.length === 1) ? 0 : null);
    if (level === null) return void editor.flash("Pick a level's row on each block: a stacked block's own row doesn't say which level");
    let made = "";
    if (apply((p) => (made = addStripJumper(p, at().page, at().rail, strip, pickedBlocks.map((b) => b.id), level).id))) lanePick = made;
  }
  /** What a lane's mark says on hover. */
  function markSays(c: LaneCell, r: TableRow): string {
    const j = lanes.jumpers.find((x) => x.id === c.jumper);
    const name = j?.label.split(" · ")[0] ?? "";
    if (c.end) return `${j?.label ?? ""}: its ${c.end} end, at block ${r.no?.split(".")[0] ?? ""}. Drag it to stretch or shorten it; click to pick it (Del takes it off)`;
    return c.mark === "ring" ? `${name}'s tooth is out at block ${r.no?.split(".")[0] ?? ""}: click to put it back` : `${name} bridges block ${r.no?.split(".")[0] ?? ""}: click to take its tooth out`;
  }
  function onMark(c: LaneCell, r: TableRow, e: MouseEvent) {
    e.stopPropagation();
    lanePick = c.jumper;
    if (c.end || !r.block) return;
    apply((p) => toggleJumperTooth(p, at().page, at().rail, strip, c.jumper, r.block!));
  }
  /** An end dragged (17:23): as far as J1 to J5 allow; where it stops, why, at the pointer. */
  function startEnd(c: LaneCell, e: PointerEvent) {
    const j = jumperOf(c.jumper);
    if (!j || !c.end) return;
    e.stopPropagation();
    e.preventDefault();
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    laneDrag = { id: j.id, end: c.end, from: j.from, to: j.to, moved: false, why: "", x: e.clientX, y: e.clientY };
  }
  function moveEnd(e: PointerEvent) {
    const d = laneDrag;
    const j = d ? jumperOf(d.id) : undefined;
    if (!d || !j || !ps) return;
    d.x = e.clientX;
    d.y = e.clientY;
    const key = (document.elementFromPoint(e.clientX, e.clientY)?.closest("[data-row]") as HTMLElement | null)?.dataset.row;
    const r = rows.find((x) => x.key === key);
    if (!r?.block) return;
    const fixed = d.end === "first" ? j.to : j.from;
    const order = (id: string) => blocks.findIndex((b) => b.id === id);
    const [from, to] = order(r.block) <= order(fixed) ? [r.block, fixed] : [fixed, r.block];
    if (from === d.from && to === d.to) return void (d.why = "");
    if (from === to) return void (d.why = "A jumper joins two blocks or more: take it off with Del");
    if ((d.end === "first" && to !== fixed) || (d.end === "last" && from !== fixed)) return void (d.why = "Its other end stays where it is: drag that one too");
    const why = jumperProblem(project, ps.rs, [from, to], j.level, { channel: j.channel ?? 1, ...(j.side ? { side: j.side } : {}), except: j.id });
    if (why) return void (d.why = why);
    Object.assign(d, { from, to, moved: true, why: "" });
  }
  function endEnd() {
    const d = laneDrag;
    laneDrag = null;
    const j = d ? jumperOf(d.id) : undefined;
    if (!d || !j) return;
    lanePick = d.id;
    if (d.moved && (d.from !== j.from || d.to !== j.to)) apply((p) => setJumperSpan(p, at().page, at().rail, strip, d.id, d.from, d.to));
  }
  /** A jumper's name clicked: its channel and side where it has a choice (V13: only sides with a slot), and *Take it off*. */
  const menuOf = $derived.by(() => {
    const j = laneMenu && ps ? jumperOf(laneMenu.id) : undefined;
    if (!j || !ps) return null;
    const start = blocks.find((b) => b.id === j.from);
    const fn = start?.levels[j.level]?.fn ?? "feed";
    const side = jumperSideOf(ps.rs, j);
    const other: "field" | "panel" | null = side === "panel" ? "field" : side === "field" ? "panel" : null;
    const otherWhy = other ? jumperProblem(project, ps.rs, [j.from, j.to], j.level, { channel: j.channel ?? 1, side: other, except: j.id }) : null;
    return {
      j,
      label: lanes.jumpers.find((x) => x.id === j.id)?.label ?? "",
      channels: jumperChannels(project, ps.rs, j),
      side: side ? { now: sideWords(fn, side), other: other ? sideWords(fn, other) : "", to: other, why: otherWhy, own: start ? jumperSide(start, j.level) === side : true } : null,
    };
  });
  function setSlot(slot: { channel?: 1 | 2; side?: "field" | "panel" }) {
    const id = laneMenu?.id;
    laneMenu = null;
    if (id) apply((p) => setJumperSlot(p, at().page, at().rail, strip, id, slot));
  }
  function takeOffJumper(id: string | null) {
    laneMenu = null;
    if (id && apply((p) => removeStripJumper(p, at().page, at().rail, strip, id))) lanePick = null;
  }
  // A jumper gone, or another strip: nothing of it stays picked.
  $effect(() => {
    if (lanePick && !jumperOf(lanePick)) lanePick = null;
  });
  const potColour = (c: string | undefined) => (c ? (CONDUCTOR_CSS[c] ?? "#6b7280") : "#6b7280");

  // --- The numbers list down the left, and numbers dropped onto connections (E401, 15:40, 16:20 to 17:08) ---
  const numbers = $derived(strip ? stripNumbers(project, strip) : []);
  const unplacedN = $derived(numbers.filter((n) => !n.at).length);
  let numsShow = $state<"unplaced" | "all">("all");
  let numsFind = $state("");
  const numsShown = $derived(
    numbers.filter((n) => (numsShow === "all" || !n.at) && (!numsFind.trim() || `${n.tag} ${n.potential?.name ?? ""}`.toLowerCase().includes(numsFind.trim().toLowerCase()))),
  );
  /** The numbers picked in the list, in the order picked: a run drops in that order (16:20). */
  let numsPicked = $state<string[]>([]);
  let numsAnchor = "";
  function pickNumber(n: StripNumber, e: MouseEvent) {
    if (held(e, "strip-num-run") && numsAnchor) {
      const ids = numsShown.map((x) => x.id);
      const [a, z] = [ids.indexOf(numsAnchor), ids.indexOf(n.id)];
      if (a >= 0 && z >= 0) {
        const range = a <= z ? ids.slice(a, z + 1) : ids.slice(z, a + 1).reverse();
        numsPicked = [...numsPicked.filter((x) => !range.includes(x)), ...range];
        return;
      }
    }
    if (held(e, "strip-num-add")) numsPicked = numsPicked.includes(n.id) ? numsPicked.filter((x) => x !== n.id) : [...numsPicked, n.id];
    else numsPicked = [n.id];
    numsAnchor = n.id;
  }
  /** The numbers being dragged, in their order, and what the cursor says over a target that takes them. */
  let numDrag = $state<string[]>([]);
  let dropTip = $state<{ text: string; x: number; y: number } | null>(null);
  const tagOfNum = (id: string) => numbers.find((n) => n.id === id)?.tag ?? "";
  function startNumDrag(n: StripNumber, e: DragEvent) {
    if (!numsPicked.includes(n.id)) numsPicked = [n.id];
    numDrag = [...numsPicked];
    e.dataTransfer?.setData("text/x-ferrule-numbers", numDrag.join(","));
    if (e.dataTransfer) e.dataTransfer.effectAllowed = "move";
  }
  function endNumDrag() {
    numDrag = [];
    dropTip = null;
  }
  const targetOf = (r: TableRow, conn: TermConn): NumberTarget | null => (r.block && r.level !== undefined ? { block: r.block, level: r.level, conn } : null);
  /** Where the dragged run's first number would go from a cell, or null: only the targets that take it are lit. */
  function takes(t: NumberTarget | null): NumberTarget | null {
    if (!t || !ps || !numDrag.length) return null;
    return numberGoes(project, ps.rs, t, numDrag[0]!);
  }
  function overTarget(t: NumberTarget | null, e: DragEvent) {
    const at = takes(t);
    if (!at || !ps) return void (dropTip = null);
    e.preventDefault();
    if (e.dataTransfer) e.dataTransfer.dropEffect = "move";
    dropTip = { text: dropSaid(ps.rs, numDrag.map(tagOfNum), at), x: e.clientX, y: e.clientY };
  }
  /** What a run left unplaced, said under the list till the next drop. */
  let numsNote = $state("");
  function dropNumbers(t: NumberTarget | null, e: DragEvent) {
    e.preventDefault();
    e.stopPropagation();
    const ids = numDrag;
    endNumDrag();
    if (!t || !ids.length) return;
    let left: string[] = [];
    if (apply((p) => (left = placeNumbers(p, at().page, at().rail, strip, t, ids).left))) {
      numsNote = left.length ? `${left.length} left unplaced: no connection after it took ${left.length === 1 ? "it" : "them"} (${left.map(tagOfNum).join(", ")})` : "";
      numsPicked = left;
    }
  }

  /** The strip's default as the + menu names it (`v2-loose-b3.png`): its levels and setup, *feed-through, push-in 2.5, beige*. */
  function defaultSaid(d: ReturnType<typeof stripDefault>): string {
    const st = stripSettingsOf(project, strip);
    const conn = d.connection ?? st.connection;
    // Its colour as it's made: an earth's green and yellow, a fused block's black (v0.9 E481), else its own or the strip's.
    return [d.levels.map((l) => FN_WORDS[l.fn]).join(" / ").toLowerCase(), `${conn === "screw" ? "screw" : "push-in"} ${sizeKey(d.size ?? st.size)}`, terminalColourName(blockSetup(project, strip, d).colour).toLowerCase()].join(", ");
  }

  // --- A run of numbers dropped on the foot row (v0.9 E400, 16:48): a block each, copies of the last ---
  function overFoot(e: DragEvent) {
    e.preventDefault();
    if (e.dataTransfer) e.dataTransfer.dropEffect = "copy";
    const n = numDrag.length;
    dropTip = { text: `${n === 1 ? numDrag.map(tagOfNum)[0] : `${n} numbers`}: ${n === 1 ? "a block" : "a block each"} at the foot, ${lastBlock ? `${n === 1 ? "a copy" : "copies"} of block ${blocks.length}` : "the strip's default"}`, x: e.clientX, y: e.clientY };
  }
  function dropFoot(e: DragEvent) {
    e.stopPropagation();
    const ids = numDrag;
    endNumDrag();
    if (!ids.length) return;
    let r: { made: { id: string }[]; left: string[] } = { made: [], left: [] };
    if (apply((p) => (r = blocksForNumbers(p, at().page, at().rail, strip, ids)))) {
      picked = r.made.map((b) => b.id);
      pageOf = "block";
      numsNote = r.left.length ? `${r.left.length} left unplaced: ${r.left.length === 1 ? "it goes" : "they go"} on no copy of the last block (${r.left.map(tagOfNum).join(", ")})` : "";
      numsPicked = r.left;
    }
  }

  // --- A number typed in a cell (16:33): only numbers at the block's potential, unplaced first ---
  let editing = $state<{ key: string; conn: TermConn; text: string; hi: number } | null>(null);
  const editTarget = $derived.by(() => {
    if (!editing) return null;
    const r = rows.find((x) => x.key === editing!.key);
    return r ? targetOf(r, editing.conn) : null;
  });
  const offers = $derived.by(() => {
    if (!editing || !editTarget || !ps) return [] as StripNumber[];
    const q = editing.text.trim().toLowerCase();
    return cellOffers(project, ps.rs, editTarget).filter((n) => !q || n.tag.toLowerCase().includes(q));
  });
  function editCell(r: TableRow, conn: TermConn) {
    const cell = r.cells?.find((c) => c.conn === conn);
    if (!cell?.has || !ps) return;
    editing = { key: r.key, conn, text: cell.worked ? "" : (cell.tag ?? ""), hi: 0 };
  }
  /** The connection after a cell, in the table's order: Tab goes there. */
  function nextCell(key: string, conn: TermConn): { key: string; conn: TermConn } | null {
    const i = rows.findIndex((x) => x.key === key);
    for (let k = i; k < rows.length; k++) {
      const cs = (rows[k]!.cells ?? []).filter((c) => c.has);
      const from = k === i ? cs.findIndex((c) => c.conn === conn) + 1 : 0;
      if (cs[from]) return { key: rows[k]!.key, conn: cs[from]!.conn };
    }
    return null;
  }
  function commitCell(then: "stay" | "next") {
    const ed = editing;
    const t = editTarget;
    if (!ed || !t) return void (editing = null);
    const q = ed.text.trim();
    const cell = rows.find((x) => x.key === ed.key)?.cells?.find((c) => c.conn === ed.conn);
    const pick = offers[ed.hi] ?? offers.find((n) => n.tag.toLowerCase() === q.toLowerCase());
    if (!q) {
      if (cell?.tag && !cell.worked) apply((p) => takeNumberOff(p, at().page, at().rail, strip, t));
    } else if (pick && pick.tag !== (cell?.worked ? "" : cell?.tag)) apply((p) => void placeNumbers(p, at().page, at().rail, strip, t, [pick.id]));
    const n = then === "next" ? nextCell(ed.key, ed.conn) : null;
    editing = null;
    if (n) {
      const r = rows.find((x) => x.key === n.key);
      if (r) editCell(r, n.conn);
    } else tableEl?.focus();
  }
  function cellKey(e: KeyboardEvent) {
    if (!editing) return;
    if (e.key === "Enter") commitCell("stay");
    else if (e.key === "Tab") commitCell("next");
    else if (e.key === "Escape") (editing = null), tableEl?.focus();
    else if (e.key === "ArrowDown") editing.hi = Math.min(offers.length - 1, editing.hi + 1);
    else if (e.key === "ArrowUp") editing.hi = Math.max(0, editing.hi - 1);
    else return;
    e.preventDefault();
    e.stopPropagation();
  }
  const focusIn = (el: HTMLInputElement) => {
    el.focus();
    el.select();
  };

  // --- *Generate from numbers…* (E407): common blocks only, previewed and ticked, one undo ---
  let gen = $state<{ lines: GeneratedBlock[]; ticked: string[]; from: "picked" | "unplaced" } | null>(null);
  function startGenerate() {
    if (!strip) return;
    const lines = generatedBlocks(project, strip, numsPicked.length ? numsPicked : undefined);
    gen = { lines, ticked: lines.map((l) => l.id), from: numsPicked.length ? "picked" : "unplaced" };
  }
  function takeGenerated() {
    const g = gen;
    if (!g) return;
    const ids = g.lines.filter((l) => g.ticked.includes(l.id)).map((l) => l.id);
    let made: string[] = [];
    if (ids.length && apply((p) => (made = generateFromNumbers(p, at().page, at().rail, strip, ids).map((b) => b.id)))) {
      picked = made;
      pageOf = "block";
      numsPicked = [];
    }
    gen = null;
  }

  // --- *What this rail takes* (E409, 13:25): a read-only fold at the foot; the bill's one place is Schedules ---
  const railTakesN = $derived(view ? railTakes(project, view) : []);

  // --- Dropped on a connection's row in a block's page as well (16:20) ---
  const pageTarget = (r: GridRow): NumberTarget | null => {
    const m = /^L(\d)\.(f1|f2|p1|p2)$/.exec(r.id);
    return m && one && !showStrip ? { block: one.id, level: Number(m[1]), conn: m[2] as TermConn } : null;
  };
</script>

{#snippet laneCell(r: TableRow, i: number)}
  <!-- The Jumpers column (v0.9 E402): each jumper a lane, drawn a row at a time, so it scrolls and follows a dragged row. -->
  {@const cells = lanes.rows[r.key] ?? []}
  {@const heads = headsAt(i)}
  <span class="lanes" role="gridcell" tabindex="-1" style:padding-left="{lanes.lanes * LANE + (lanes.lanes ? 4 : 0)}px">
    {#each cells as c (c.jumper)}
      <span class="ln" class:sel={lanePick === c.jumper} style:background={TERM_INK.jumper} style:left="{c.lane * LANE + LANE / 2 - 1}px" style:top={c.up ? "-1px" : "50%"} style:bottom={c.down ? "0" : "50%"}></span>
      {#if c.mark}
        <button
          class="lmark {c.mark}"
          class:end={!!c.end}
          class:sel={lanePick === c.jumper}
          style:border-color={TERM_INK.jumper}
          style:background={c.mark === "ring" ? "var(--panel)" : TERM_INK.jumper}
          style:left="{c.lane * LANE + LANE / 2 - 5}px"
          title={markSays(c, r)}
          aria-label={markSays(c, r)}
          onpointerdown={(e) => startEnd(c, e)}
          onpointermove={moveEnd}
          onpointerup={endEnd}
          onclick={(e) => onMark(c, r, e)}
        ></button>
      {/if}
    {/each}
    {#if heads.length}
      <span class="lnames">
        {#each heads as h (h.id)}<button class="lname" class:sel={lanePick === h.id} onclick={(e) => { e.stopPropagation(); lanePick = h.id; laneMenu = { id: h.id, x: e.clientX, y: e.clientY }; }} title="{h.label}: its channel and side, or take it off">{h.label}</button>{/each}
      </span>
    {:else if cells.some((c) => c.mark === "ring")}
      <span class="lnames dim">tooth out</span>
    {/if}
  </span>
{/snippet}

<svelte:window onkeydown={undoKeys} />
<!-- Its body tighter, its foot at the window's bottom (v0.9 E563, ruled 23:33): every other window's as before. -->
<Modal title="Terminals" store="strips" width={1480} pad="10px 10px 0 10px" {onclose}>
  <div class="tw" bind:this={twEl}>
    {#if !view}
      <div class="empty">
        <!-- Opened from a terminal in Draft (v0.9 E411) whose strip isn't on a rail yet: a rail picked here, it's laid there. -->
        {#if on?.strip}<p>{on.strip} isn't laid on a rail yet: pick a rail, then <strong>Lay a strip here…</strong>.</p>
        {:else}<p>Pick a DIN rail on the panel, then <strong>Terminals…</strong>: its strips open here.</p>{/if}
        {#if rails.length}
          <label
            >Or a rail: <select value="" onchange={(e) => { const r = rails.find((x) => x.rail === e.currentTarget.value); if (r) editor.openStrips(r.page, r.rail, on?.strip ?? ""); }}>
              <option value="" disabled>Another rail…</option>
              {#each railGroups as g (g.name)}<optgroup label={g.name}>{#each g.rails as r (r.rail)}<option value={r.rail}>{r.label}</option>{/each}</optgroup>{/each}
            </select></label
          >
        {/if}
      </div>
    {:else}
      <header class="head">
        <span class="ico"><Icon name="terminals" /></span>
        <div class="title">
          <strong>{view.name}{strip ? ` · ${strip}` : ""}</strong>
          <span class="sub">The table is where the strip is edited; the rail and 3D draw from it.</span>
        </div>
        <!-- The rail first, then the strip on it (v0.9 E544, as drafted: they're picked in that order); the rail's select says
             where it is and the room left on it (ruled with v0.9 E550, 23:33: *Backplate C1, Rail 1 • 20 mm free*). -->
        <select class="rails" value={rail?.id ?? ""} aria-label="The rail" title="The rail the window's on: its surface, its number and the room left on it. Another picked, the window goes to it" onchange={(e) => { const r = rails.find((x) => x.rail === e.currentTarget.value); if (r && r.rail !== rail?.id) editor.openStrips(r.page, r.rail); }}>
          {#each railGroups as g (g.name)}<optgroup label={g.name}>{#each g.rails as r (r.rail)}<option value={r.rail}>{r.long}</option>{/each}</optgroup>{/each}
        </select>
        {#if view.strips.length}
          <select class="strips" value={strip} aria-label="The strip edited" title="The strip edited: the strips on this rail" onchange={(e) => on && (editor.stripsOn = { ...on, strip: e.currentTarget.value })}>
            {#each view.strips as s (s.rs.strip)}<option value={s.rs.strip}>{s.rs.strip}</option>{/each}
          </select>
        {/if}
        {#if ps}
          <!-- *Jumper* on the window's bar (v0.9 E447, ruled 16:54): lit when two or more blocks' rows are picked; J the same. -->
          <button class="genb jumpb" disabled={pickedBlocks.length < 2} onclick={makeJumper} title={pickedBlocks.length < 2 ? "A jumper across the rows picked: pick two or more blocks' rows on one level, then this, or J" : `A jumper across the ${pickedBlocks.length} rows picked, on their level: J does the same`}>Jumper <span class="dim">J{pickedBlocks.length >= 2 ? ` · ${pickedBlocks.length} rows` : ""}</span></button>
        {/if}
        {#if ps}<button class="genb" onclick={startGenerate} title="A common block for each number picked in the list, or each unplaced one, at the strip's foot in number order: previewed and ticked first, one undo">Generate from numbers… <span class="dim">common blocks only</span></button>{/if}
        <button onclick={startLaying} title="One of the project's strips laid on this rail: one on another rail moves here with its blocks, one not laid yet begins here (a new one takes the project's last strip's settings). A strip is named by its terminals in Draft">Lay a strip here…</button>
        <!-- *3D…* left the bar (v0.9 E544): it's the picture's 3D tab's ▾, *Open the panel in 3D*. The ··· went with its one item,
             *Put in number order*, now an action of the strip's settings (v0.9 E547). -->
      </header>
      {#if gen}
        <div class="gen" role="dialog" aria-label="Generate from numbers">
          <div class="gh">
            <strong>Generate from numbers · {gen.lines.length} common block{gen.lines.length === 1 ? "" : "s"}</strong>
            <span class="sub">{gen.from === "picked" ? "from the numbers picked" : "from the strip's unplaced numbers"}, a block each at the strip's foot, in number order: standard beige, a fused one 4 mm²; tick what to take</span>
          </div>
          {#if gen.lines.length}
            <div class="glist">
              {#each gen.lines as l (l.id)}
                <label class="gline">
                  <input type="checkbox" checked={gen.ticked.includes(l.id)} onchange={(e) => gen && (gen.ticked = e.currentTarget.checked ? [...gen.ticked, l.id] : gen.ticked.filter((x) => x !== l.id))} />
                  <span class="ntag">{l.tag}</span>
                  {#if l.potential}<span class="chip" style:background={potColour(l.potential.colour)} style:color={inkOn(potColour(l.potential.colour))}>{l.potential.name}</span>{:else}<span></span>{/if}
                  <span>{l.name}</span>
                  <span class="dim">{l.from ? `moves from ${l.from}` : ""}</span>
                </label>
              {/each}
            </div>
          {:else}
            <p class="hint">Nothing to generate: {gen.from === "picked" ? "none of the numbers picked takes a common block" : "every number's placed"}.</p>
          {/if}
          <div class="gacts">
            <button class="primary" disabled={!gen.ticked.length} onclick={takeGenerated}>Take {gen.ticked.length}</button>
            <button onclick={() => (gen = null)}>Cancel</button>
          </div>
        </div>
      {/if}
      {#if laying}
        <form class="lay" onsubmit={(e) => (e.preventDefault(), lay())}>
          {#if toLay.length}
            <!-- Only a strip that exists (v0.9 E545): each saying whether it moves here or begins here. -->
            <label>Strip <select bind:value={laying.name} aria-label="The strip to lay here">{#each toLay as t (t.name)}<option value={t.name}>{t.name} · {t.says}</option>{/each}</select></label>
            <label>from <input type="number" min="0" step="0.5" bind:value={laying.at} style="width:5em" /> mm along the rail</label>
          {:else}
            <span class="dim">{stripNames(project).length ? "Every strip the project has is on this rail" : "No strip to lay: a strip is named by its terminals in Draft (each terminal's Strip)"}</span>
          {/if}
          {#if firstStrip && toLay.length}
            <!-- The project's first strip asks (R9: nothing's built in); the next take the last one's settings. -->
            <label>Connection <select bind:value={laying.connection}><option value="push">Push-in</option><option value="screw">Screw</option></select></label>
            <label>Size <select bind:value={laying.size}>{#each TERM_SIZES as s (s)}<option value={s}>{sizeKey(s)} mm²</option>{/each}</select></label>
          {/if}
          <button type="submit" class="primary" disabled={!toLay.length}>{toLay.find((t) => t.name === laying?.name)?.moves ? "Move it here" : "Lay it"}</button>
          <button type="button" onclick={() => (laying = null)}>Cancel</button>
        </form>
      {/if}
      <div class="body">
        {#if strip}
          <aside class="nums" aria-label="{strip}'s numbers">
            <div class="nh">
              <strong>Terminals · {strip}</strong>
              <span class="sub">from the drawing, in number order · drag onto a cell</span>
            </div>
            <div class="nchips" role="group" aria-label="Which numbers">
              <button class:on={numsShow === "unplaced"} aria-pressed={numsShow === "unplaced"} onclick={() => (numsShow = "unplaced")}>Unplaced {unplacedN}</button>
              <button class:on={numsShow === "all"} aria-pressed={numsShow === "all"} onclick={() => (numsShow = "all")}>All {numbers.length}</button>
            </div>
            <input class="nfind" type="search" placeholder="Find a number…" aria-label="Find a number" bind:value={numsFind} />
            <div class="nlist" role="listbox" aria-multiselectable="true" aria-label="Numbers">
              {#each numsShown as n (n.id)}
                <div
                  class="nrow"
                  class:placed={!!n.at}
                  class:picked={numsPicked.includes(n.id)}
                  role="option"
                  aria-selected={numsPicked.includes(n.id)}
                  tabindex="-1"
                  draggable="true"
                  onclick={(e) => pickNumber(n, e)}
                  onkeydown={() => {}}
                  ondragstart={(e) => startNumDrag(n, e)}
                  ondragend={endNumDrag}
                  title={n.boundary ? "A boundary terminal: its field end, the rest its panel ends" : "A panel number: any number at its potential can share its block"}
                >
                  <span class="ntag">{n.tag}</span>
                  {#if n.potential}<span class="chip" style:background={potColour(n.potential.colour)} style:color={inkOn(potColour(n.potential.colour))}>{n.potential.name}</span>{:else}<span></span>{/if}
                  <span class="ndoes" title={n.doesAll ?? ""}>{n.does ?? ""}</span>
                  <span class="nat">{n.at ? n.at.said : "unplaced"}</span>
                </div>
              {:else}
                <p class="hint">{numbers.length ? "Every number's placed." : `No terminal in the drawing is on ${strip} yet.`}</p>
              {/each}
            </div>
            {#if numsNote}<p class="nnote" role="status">{numsNote}</p>{/if}
            <p class="nfoot"><strong>Shift-pick</strong> numbers and drop them on a cell: they fill on, in the order picked. Dim: placed, with its block and connection.</p>
          </aside>
        {/if}
        <section class="table">
          <div class="thead">
            <strong>{strip ? `${strip} · on rail ${railNo}` : "No strip on this rail yet"}</strong>
            <span class="sub">the one place it's edited · drag rows to reorder · + between rows, or keys: <kbd>↵</kbd> a copy, <kbd>D</kbd> its default, <kbd>G</kbd> a gap, <kbd>Del</kbd> to take out · <kbd>J</kbd> jumpers the picked rows</span>
            {#if strip}<button class="link" onclick={() => ((pageOf = "strip"), (picked = []))}>Strip Settings</button>{/if}
          </div>
          {#if !ps}
            <p class="hint">Lay a strip on this rail to start: <button onclick={startLaying}>Lay a strip here…</button></p>
          {:else}
            <div class="grid" bind:this={tableEl} tabindex="0" role="grid" aria-label="{strip}'s pieces, in rail order" onkeydown={onkey}>
              <div class="tr th" role="row">
                <span></span><span>Block</span><span>Kind</span>
                {#each CONNS as c (c)}<span>{CONN_LABELS[c]}</span>{/each}
                <span>Potential</span><span>Jumpers</span>
              </div>
              {#each rows as r, i (r.key)}
                {@const pc = pieceOf(r)}
                {@const isPicked = !!pc && picked.includes(pc)}
                <div
                  class="tr {r.kind}"
                  class:picked={isPicked}
                  class:over={over === r.key}
                  data-row={r.key}
                  role="row"
                  tabindex="-1"
                  draggable={!!pc}
                  onclick={(e) => pick(r, e)}
                  onkeydown={() => {}}
                  ondragstart={(e) => { if (!pc) return; dragging = picked.includes(pc) ? [...picked] : [pc]; e.dataTransfer?.setData("text/plain", dragging.join(",")); }}
                  ondragover={(e) => { if (dragging.length) { e.preventDefault(); over = r.key; } }}
                  ondragleave={() => over === r.key && (over = "")}
                  ondrop={(e) => { e.preventDefault(); drop(i); }}
                  ondragend={() => ((dragging = []), (over = ""))}
                >
                  <span class="grip" aria-hidden="true">{pc && r.kind !== "level" ? "⋮⋮" : ""}</span>
                  <span class="no">{r.no ?? ""}</span>
                  <span class="kind" class:lv={r.kind === "level"}>{r.what}{#if r.byItself}<span class="tag" title="Put in by a rule: it goes when what brought it goes">by itself</span>{/if}{#if r.notMade}<span class="spec" title="Speculative: {r.notMade}. Its figures are estimated; it may be in a catalogue we don't know">speculative</span>{/if}{#if r.impossible}<span class="spec imp" title="Impossible: {r.impossible}. Kept as it is; it can't be copied or made the default">impossible</span>{/if}{#if r.flash}<span class="tag cov" title="Its flash cover, the designer's (v0.9 E476)">flash cover</span>{/if}{#if r.noMarker}<span class="tag" title="No number markers on it: an earth block has none to start; its page's Marker turns them on (v0.9 E449)">no marker</span>{/if}{#if r.code}<wbr /><span class="code" title="{r.words} (v0.9 E490: its short code, worked out from its setup)">{r.code}</span>{/if}{#if r.forBuilder}<span class="said builder" title="Its note for the builder: its terminals' in Draft, or a spare's own, typed in its page (v0.9 E553); on its line in the build pack (v0.9 E484)">for the builder: {r.forBuilder}</span>{/if}</span>
                  {#if r.kind === "gap"}
                    <span class="span">
                      <input type="number" min="0" step="0.5" value={r.len} aria-label="The gap's length" onchange={(e) => apply((p) => setStripGap(p, at().page, at().rail, strip, r.key, Number(e.currentTarget.value)))} /> mm
                    </span>
                    {@render laneCell(r, i)}
                  {:else if r.cells}
                    {#each r.cells as c (c.conn)}
                      {@const t = targetOf(r, c.conn)}
                      {@const lit = !!numDrag.length && !!takes(t)}
                      <span
                        class="cell"
                        class:lit
                        class:dim={!!numDrag.length && !lit}
                        role="gridcell"
                        tabindex="-1"
                        onclick={(e) => { if (c.has) { e.stopPropagation(); pick(r); editCell(r, c.conn); } }}
                        onkeydown={() => {}}
                        ondragover={(e) => numDrag.length && overTarget(t, e)}
                        ondragleave={() => (dropTip = null)}
                        ondrop={(e) => numDrag.length && dropNumbers(takes(t) ? t : null, e)}
                        >{#if !c.has}<span class="no-conn" title="This block hasn't got this connection">🚫</span>{:else if editing && editing.key === r.key && editing.conn === c.conn}<span class="typing"
                            ><input use:focusIn bind:value={editing.text} oninput={() => editing && (editing.hi = 0)} onkeydown={cellKey} onblur={() => setTimeout(() => editing?.key === r.key && editing.conn === c.conn && (editing = null), 150)} aria-label="{CONN_LABELS[c.conn]}'s number" size="7" />
                            <span class="offers" role="listbox" aria-label="Numbers it takes">
                              <span class="oh">{r.potential ? `numbers at ${r.potential.name}, unplaced first` : "numbers that can go here, unplaced first"}</span>
                              {#each offers.slice(0, 8) as o, k (o.id)}
                                <button type="button" role="option" aria-selected={k === editing.hi} class:hi={k === editing.hi} title={o.doesAll ?? ""} onmousedown={(e) => { e.preventDefault(); if (editing) { editing.text = o.tag; editing.hi = k; commitCell("stay"); } }}>{o.tag}{o.does ? ` · ${o.does}` : ""}{!r.potential && o.potential ? ` · ${o.potential.name}` : ""}{o.at ? ` · ${o.at.said}` : ""}</button>
                              {:else}
                                <span class="oh">none at its potential</span>
                              {/each}
                              <span class="ok"><kbd>↵</kbd> places it · <kbd>Tab</kbd> to the next connection · empty takes it off</span>
                            </span></span
                          >{:else if c.tag}<span class="num" class:worked={c.worked} title={c.worked ? "Worked out: the boundary or earth terminal's panel end, the same number. Type over it to put a number of your own here; empty it and this comes back" : ""}>{c.tag}</span>{:else}<span class="free">free</span>{/if}</span
                      >
                    {/each}
                    <span class="pot">{#if r.potential}<span class="chip" style:background={potColour(r.potential.colour)} style:color={inkOn(potColour(r.potential.colour))}>{r.potential.name}</span>{/if}{#if r.mains}<span class="mains" title="Mains: its numbers reach a low-voltage supply. A flash cover is yours to fit, in its block's page: Flash cover">mains</span>{/if}</span>
                    {@render laneCell(r, i)}
                  {:else}
                    <span class="span note">{r.note ?? ""}</span>
                    {@render laneCell(r, i)}
                  {/if}
                  {#if pc && (r.kind === "gap" || (r.kind === "block" && r.cells) || (r.kind === "level" && rows[i + 1]?.block !== r.block))}
                    <button class="plus" title="Insert a row here" onclick={(e) => { e.stopPropagation(); menu = { after: pc, x: e.clientX, y: e.clientY }; }}>+</button>
                  {/if}
                </div>
              {/each}
              <div class="tr foot" class:lit={!!numDrag.length} role="row" tabindex="-1" ondragover={(e) => { if (dragging.length) e.preventDefault(); else if (numDrag.length) overFoot(e); }} ondragleave={() => (dropTip = null)} ondrop={(e) => { e.preventDefault(); if (numDrag.length) dropFoot(e); else drop(null); }}>
                <span></span>
                <span class="add">
                  <button class="link" onclick={() => insert("copy", lastPiece)} title="A block like the last, at the foot (Enter on the last row does the same)">+ Add a block{lastBlock ? `: a copy of block ${blocks.length}` : ""}</button>
                  <button class="link" onclick={(e) => (menu = { after: lastPiece, x: e.clientX, y: e.clientY })} aria-label="The strip's default, or a gap">▾</button>
                  <span class="fhint"><kbd>↵</kbd> on the last row does the same · ▾ the default or a gap · drop a run of numbers here: a block each, copies of the last</span>
                </span>
              </div>
            </div>
          {/if}
        </section>
        <!-- The rail under the table and the numbers list; the page runs the full height beside them (ruled in chat
             24 Dec 2026, 13:10 and 13:21, as v2-loose-b3 draws it), so a block's properties aren't cut short by the rail. -->
        <div class="lower">
          <section class="railpane">
            <div class="split" role="separator" aria-orientation="horizontal" aria-label="Drag to make the rail's pane taller or shorter" title="Drag: the rail's pane taller or shorter" onpointerdown={startSplit}></div>
            <div class="rh">
              <strong>Rail {railNo}, the whole length</strong>
              <span class="sub">what's on the rail, to scale, from the table · text only where it fits</span>
              <span class="toggles">
                <button class:on={overlays.markers} aria-pressed={overlays.markers} onclick={() => (overlays.markers = !overlays.markers)}>Markers</button>
                <button class:on={overlays.jumpers} aria-pressed={overlays.jumpers} onclick={() => (overlays.jumpers = !overlays.jumpers)}>Jumpers</button>
                <button class:on={overlays.potentials} aria-pressed={overlays.potentials} onclick={() => (overlays.potentials = !overlays.potentials)}>Potentials</button>
              </span>
              <span class="tabs" role="tablist">
                <button role="tab" aria-selected={tab === "2d"} class:on={tab === "2d"} onclick={() => (tab = "2d")}>2D</button>
                <button role="tab" aria-selected={tab === "3d"} class:on={tab === "3d"} onclick={() => (tab = "3d")}>3D</button>
              </span>
              <!-- The 3D tab's ▾ (v0.9 E544, as drafted): the panel's 3D view framed on this rail, as the bar's *3D…* opened it. -->
              <span class="more" use:dismiss={{ isOpen: () => menu3d, close: () => (menu3d = false) }}>
                <button class="dd3d" aria-haspopup="menu" aria-expanded={menu3d} aria-label="3D: more" title="More for 3D" onclick={() => (menu3d = !menu3d)}>▾</button>
                {#if menu3d}
                  <div class="menu" role="menu">
                    <button role="menuitem" onclick={() => ((menu3d = false), open3d())} title="The panel's 3D view, framed on this rail, the rest of the panel faint">Open the panel in 3D</button>
                  </div>
                {/if}
              </span>
              <!-- The picture's scales at the end of its row of view buttons (v0.9 E549, as drafted: at the window's foot before). -->
              <span class="zoom" role="group" aria-label="The rail's scale">
                {#each [[2, "2:1"], [4, "4:1"], [0, "Fit"]] as [z, l] (l)}<button class:on={zoom === z} onclick={() => (zoom = z as number)}>{l}</button>{/each}
              </span>
            </div>
            <div class="rv" style:height="{railH}px">
              {#if tab === "2d"}
                <TermRail {project} {view} {strip} picked={new Set(picked)} {overlays} {zoom} height={railH} onpick={pickKey} ongap={(key, x, y) => { const g = ps?.rs.pieces.find((p) => p.id === key); gapEdit = { key, x, y, text: g?.kind === "gap" ? String(g.len) : "" }; }} />
              {:else}
                <TermRail3d {project} {view} {strip} picked={picked[0] ?? ""} onpick={pickKey} />
              {/if}
            </div>
          </section>
          {#if view.strips.length}
            <details class="takes">
              <summary><strong>What this rail takes</strong> <span class="sub">every strip on it, counted, read only: the bill is in Schedules</span></summary>
              <div class="tl">
                {#each railTakesN as l (l.what)}<span class="tn">{l.n} ×</span><span>{l.what}</span>{/each}
              </div>
            </details>
          {/if}
        </div>
        <aside class="page">
          {#if strip}
            <div class="ph">
              <strong>{showStrip ? `Strip ${strip}` : one ? blockLabel(one.id) : `${pickedBlocks.length} blocks picked`}</strong>
              <span class="crumbs">Rail {railNo} › {strip}{!showStrip && one ? ` › Block ${noOf(one.id)}` : ""}</span>
            </div>
            <div class="pg">
              <PropGrid
                rows={gridRows}
                {marks}
                {notes}
                droppable={(r) => !!numDrag.length && !!takes(pageTarget(r))}
                ondragrow={(r, e) => overTarget(pageTarget(r), e)}
                ondroprow={(r, e) => dropNumbers(takes(pageTarget(r)) ? pageTarget(r) : null, e)}
                of={!showStrip && pickedBlocks.length > 1 ? { value: pickedBlocks[0]!.id, options: pickedBlocks.map((b) => ({ value: b.id, label: blockLabel(b.id) })) } : null}
                onstep={(id) => (picked = [id])}
                onchange={onGrid}
                onlink={(to) => to === "numberOrder" && apply((p) => stripInNumberOrder(p, at().page, at().rail, strip))}
                onreset={showStrip ? undefined : (id) => apply((p) => resetBlockRow(p, at().page, at().rail, strip, pickedBlocks.map((b) => b.id), id))}
                canReset={(r) => BLOCK_RESETS.has(r.id)}
                label={showStrip ? `Strip Settings, ${strip}` : "The block's page"}
              />
            </div>
            <div class="acts">
              <!-- No *Add cover* (v0.9 E444, ruled 16:54): a cover is set in the block's page, on every block picked. -->
              {#if !showStrip && one}
                <button onclick={() => apply((p) => setStripDefault(p, strip, one))} title="What + and D put in from now: this block's levels and setup, no numbers">Make it the strip's default</button>
                {#if splittable}<button onclick={() => apply((p) => void splitIntoCommon(p, at().page, at().rail, strip, one.id))} title="A common block a level, side by side in its place, each level's numbers with it">Split into common blocks</button>{/if}
              {:else if showStrip && project.strips?.[strip]?.dflt}
                <button onclick={() => apply((p) => setStripDefault(p, strip, null))}>Default back to a plain feed-through</button>
              {/if}
            </div>
          {/if}
        </aside>
      </div>
      <footer class="status">
        <!-- What it counts said (v0.9 E550, ruled 26 Dec 2026, 23:33): the rail's tally is the rail's select's (E544); the
             strip's here, in one line, its numbers Draft's, or none from Draft where Draft has none for it. -->
        {#if ps}
          {@const jumpers = (ps.rs.jumpers ?? []).length}
          <span>{strip}: {blocks.length} block{blocks.length === 1 ? "" : "s"}, {jumpers} jumper{jumpers === 1 ? "" : "s"}, {markers} marker{markers === 1 ? "" : "s"}, {allNumbers ? `${placedHere} of Draft's numbers placed` : "none from Draft"}</span>
        {/if}
      </footer>
    {/if}
  </div>
</Modal>
{#if dropTip}
  <div class="droptip" style:left="{dropTip.x + 14}px" style:top="{dropTip.y + 12}px" role="status">{dropTip.text}</div>
{/if}
{#if gapEdit}
  {@const g = gapEdit}
  <div class="backdrop" role="presentation" onclick={() => (gapEdit = null)}></div>
  <form class="insert gapedit" style:left="{g.x}px" style:top="{g.y + 10}px" onsubmit={(e) => { e.preventDefault(); const len = Number(g.text); gapEdit = null; if (Number.isFinite(len)) apply((p) => setStripGap(p, at().page, at().rail, strip, g.key, len)); }}>
    <label>The gap's length <input type="number" min="0" step="0.5" bind:value={g.text} use:focusIn onkeydown={(e) => { if (e.key === "Escape") { e.stopPropagation(); gapEdit = null; } }} /> mm</label>
    <span class="ok"><kbd>↵</kbd> sets it · <kbd>Esc</kbd> leaves it</span>
  </form>
{/if}
{#if laneDrag?.why}
  <div class="droptip stop" style:left="{laneDrag.x + 14}px" style:top="{laneDrag.y + 12}px" role="status"><strong>It stops here</strong><br />{laneDrag.why}</div>
{/if}
{#if laneMenu && menuOf}
  {@const mo = menuOf}
  <div class="backdrop" role="presentation" onclick={() => (laneMenu = null)}></div>
  <div class="insert" role="menu" aria-label={mo.label} style:left="{laneMenu.x}px" style:top="{laneMenu.y}px">
    <span class="mh">{mo.label}</span>
    {#if mo.channels > 1}
      {#each [1, 2] as const as ch (ch)}
        <button role="menuitemradio" aria-checked={(mo.j.channel ?? 1) === ch} onclick={() => setSlot({ channel: ch })}>Channel {ch}{(mo.j.channel ?? 1) === ch ? " ✓" : ""}</button>
      {/each}
    {/if}
    {#if mo.side}
      <button role="menuitemradio" aria-checked="true" disabled>{mo.side.now[0]!.toUpperCase()}{mo.side.now.slice(1)} ✓{mo.side.own ? "" : " (moved)"}</button>
      {#if mo.side.to}
        <button role="menuitemradio" aria-checked="false" disabled={!!mo.side.why} title={mo.side.why ?? `On the other side, where every block it bridges has a slot (V13)`} onclick={() => mo.side?.to && setSlot({ side: mo.side.to })}>{mo.side.other[0]!.toUpperCase()}{mo.side.other.slice(1)}{mo.side.why ? ": no slot there" : ""}</button>
      {/if}
    {/if}
    <button role="menuitem" onclick={() => takeOffJumper(mo.j.id)}>Take it off<kbd>Del</kbd></button>
  </div>
{/if}
{#if menu}
  {@const m = menu}
  {@const above = (() => { const i = ps?.rs.pieces.findIndex((p) => p.id === m.after) ?? -1; return ps ? [...ps.rs.pieces.slice(0, i + 1)].reverse().find((p) => p.kind === "block") : undefined; })()}
  {@const d = strip ? stripDefault(project, strip) : null}
  <div class="backdrop" role="presentation" onclick={() => (menu = null)}></div>
  <div class="insert" role="menu" style:left="{m.x}px" style:top="{m.y}px">
    <button role="menuitem" onclick={() => insert("copy", m.after)}>Insert a copy of {above ? `block ${noOf(above.id)}: the one above` : "the strip's default"}<kbd>↵</kbd></button>
    <button role="menuitem" onclick={() => insert("default", m.after)}>Insert the strip's default · {d ? defaultSaid(d) : ""}<kbd>D</kbd></button>
    <button role="menuitem" onclick={() => insert("gap", m.after)}>Insert a gap<kbd>G</kbd></button>
  </div>
{/if}

<style>
  .tw {
    display: flex;
    flex-direction: column;
    height: min(80vh, 880px);
    min-height: 420px;
    font-size: 12px;
  }
  /* Sized by its edges, or in a tile (v0.9 E445): its sections take the height it's given, the table and the page with
     it, where they stayed as they opened and left the rest blank. */
  :global(.window.sized) > :global(.body) > .tw {
    height: auto;
    flex: 1 1 0;
  }
  :global(.docked) > .tw {
    height: 100%;
  }
  .tw > * {
    flex: none;
  }
  .tw > .body {
    flex: 1 1 0;
    min-height: 0;
    grid-template-rows: minmax(110px, 1fr) auto;
  }
  /* The rail's pane and the fold under the numbers list and the table; the page runs the full height beside them. */
  .lower {
    grid-column: 1 / -2;
    grid-row: 2;
    min-width: 0;
    border-right: 1px solid var(--line);
  }
  .body > .page {
    grid-column: -2 / -1;
    grid-row: 1 / span 2;
  }
  .empty {
    padding: 16px;
  }
  .head {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 6px 4px 8px;
    border-bottom: 1px solid var(--line);
  }
  .ico {
    color: var(--text-2);
  }
  .title {
    display: flex;
    flex-direction: column;
    flex: 1;
    min-width: 0;
  }
  .title strong {
    font-size: 14px;
  }
  .sub {
    color: var(--text-3);
    font-size: 11px;
  }
  .more {
    position: relative;
  }
  .menu {
    position: absolute;
    right: 0;
    top: 100%;
    z-index: 5;
    display: flex;
    flex-direction: column;
    min-width: 200px;
    background: var(--panel);
    border: 1px solid var(--line-strong);
    box-shadow: var(--shadow);
    padding: 4px;
  }
  .menu button {
    text-align: left;
  }
  .lay {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px;
    padding: 6px 4px;
    border-bottom: 1px solid var(--line);
    background: var(--raised);
  }
  .body {
    display: grid;
    grid-template-columns: 1fr 330px;
    min-height: 0;
    border-bottom: 1px solid var(--line);
  }
  .body:has(.nums) {
    grid-template-columns: 240px 1fr 330px;
  }
  /* The numbers list down the left (v0.9 E401). */
  .nums {
    display: flex;
    flex-direction: column;
    min-height: 0;
    border-right: 1px solid var(--line);
    padding: 6px 6px 4px;
    gap: 5px;
  }
  .nh {
    display: flex;
    flex-direction: column;
  }
  .nchips {
    display: flex;
    gap: 4px;
  }
  .nchips button {
    border-radius: 10px;
    padding: 0 8px;
  }
  .nchips button.on {
    background: var(--fill);
    color: var(--on-fill);
    border-color: var(--fill);
  }
  .nfind {
    width: 100%;
    box-sizing: border-box;
  }
  .nlist {
    flex: 1;
    overflow: auto;
    min-height: 0;
    border-top: 1px solid var(--line);
  }
  .nrow {
    display: grid;
    grid-template-columns: 46px auto minmax(0, 1fr) auto;
    align-items: center;
    gap: 6px;
    min-height: 21px;
    padding: 0 4px;
    border-bottom: 1px solid var(--line);
    cursor: grab;
  }
  .nrow.placed {
    opacity: 0.55;
  }
  .nrow.picked {
    background: var(--picked);
    opacity: 1;
  }
  .ntag {
    font-variant-numeric: tabular-nums;
  }
  .nat {
    justify-self: end;
    color: var(--text-2);
    white-space: nowrap;
  }
  /* What a number does (v0.9 E101, kept by v2-loose-b3): its far ends, cut short, in full on hover. */
  .ndoes {
    overflow: hidden;
    color: var(--text-2);
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .nrow:not(.placed) .nat {
    color: var(--warn);
  }
  .nnote {
    margin: 0;
    color: var(--warn);
  }
  .nfoot {
    margin: 0;
    color: var(--text-2);
    font-size: 11px;
  }
  .cell.lit {
    box-shadow: inset 0 0 0 1px var(--accent);
    background: var(--picked);
  }
  .cell.dim {
    opacity: 0.45;
  }
  .num.worked {
    border-style: dashed;
    background: none;
    color: var(--text-2);
  }
  .typing {
    position: relative;
  }
  .typing input {
    width: 7em;
  }
  .offers {
    position: absolute;
    left: 0;
    top: calc(100% + 2px);
    z-index: 5;
    display: flex;
    flex-direction: column;
    min-width: 220px;
    border: 1px solid var(--line-strong);
    border-radius: 4px;
    background: var(--raised);
    box-shadow: 0 4px 12px var(--shadow);
  }
  .offers .oh,
  .offers .ok {
    padding: 3px 8px;
    color: var(--text-2);
    font-size: 11px;
  }
  .offers button {
    text-align: left;
    border: none;
    border-radius: 0;
    background: none;
    padding: 3px 8px;
  }
  .offers button.hi {
    background: var(--picked);
  }
  .mains {
    margin-left: 4px;
    padding: 0 4px;
    border-radius: 3px;
    background: var(--warn-bg);
    color: var(--warn);
    font-size: 10px;
  }
  .tag.cov {
    border-color: var(--warn);
    color: var(--warn);
  }
  .said {
    margin-left: 6px;
    color: var(--text-3);
    font-style: italic;
  }
  /* A block's short code (v0.9 E490), beside its kind, onto the next line whole where it doesn't fit: its words in its
     hover. */
  .code {
    display: inline-block;
    margin-left: 6px;
    padding: 0 4px;
    border: 1px solid var(--line);
    border-radius: 3px;
    color: var(--text-2);
    font-family: ui-monospace, Consolas, monospace;
    font-size: 10px;
    white-space: nowrap;
  }
  .takes {
    border-top: 1px solid var(--line);
    padding: 3px 6px;
  }
  .takes summary {
    cursor: pointer;
  }
  .tl {
    display: grid;
    grid-template-columns: max-content 1fr;
    gap: 1px 8px;
    max-height: 140px;
    overflow: auto;
    padding: 4px 0 2px 14px;
  }
  .tn {
    text-align: right;
    font-variant-numeric: tabular-nums;
    color: var(--text-2);
  }
  .genb .dim {
    color: var(--text-3);
    font-size: 11px;
  }
  .jumpb:not(:disabled) {
    border-color: var(--accent);
    color: var(--accent);
  }
  .gen {
    display: flex;
    flex-direction: column;
    gap: 6px;
    padding: 8px;
    border-bottom: 1px solid var(--line);
    background: var(--raised);
  }
  .gh {
    display: flex;
    flex-direction: column;
  }
  .glist {
    max-height: 180px;
    overflow: auto;
    border: 1px solid var(--line);
    border-radius: 3px;
  }
  .gline {
    display: grid;
    grid-template-columns: 18px 56px auto 1fr auto;
    align-items: center;
    gap: 6px;
    padding: 2px 6px;
    border-bottom: 1px solid var(--line);
  }
  .gacts {
    display: flex;
    gap: 6px;
  }
  .droptip {
    position: fixed;
    z-index: 100;
    pointer-events: none;
    padding: 2px 8px;
    border: 1px solid var(--line-strong);
    border-radius: 4px;
    background: var(--tip);
    color: var(--on-tip);
    font-size: 12px;
  }
  .table {
    display: flex;
    flex-direction: column;
    min-height: 0;
    border-right: 1px solid var(--line);
  }
  .thead {
    display: flex;
    align-items: baseline;
    gap: 8px;
    padding: 6px 6px 4px;
  }
  .thead .sub {
    flex: 1;
  }
  .grid {
    flex: 1;
    overflow: auto;
    min-height: 0;
    outline: none;
  }
  .grid:focus-visible {
    box-shadow: inset 0 0 0 2px var(--accent);
  }
  .tr {
    position: relative;
    display: grid;
    grid-template-columns: 18px 44px minmax(150px, 1.6fr) repeat(4, minmax(58px, 0.7fr)) minmax(64px, 0.7fr) minmax(90px, 1fr);
    align-items: center;
    min-height: 22px;
    padding: 0 4px;
    border-top: 1px solid var(--line);
    gap: 4px;
  }
  .tr.th {
    position: sticky;
    top: 0;
    z-index: 1;
    background: var(--raised);
    color: var(--text-2);
    font-weight: 600;
  }
  .tr.bracket,
  .tr.plate {
    color: var(--text-3);
    font-style: italic;
  }
  .tr.picked {
    background: var(--picked);
    box-shadow: inset 0 0 0 1px var(--accent);
  }
  .tr.over {
    box-shadow: inset 0 2px 0 var(--accent);
  }
  .grip {
    color: var(--text-3);
    cursor: grab;
    font-size: 10px;
  }
  .no {
    color: var(--text-2);
  }
  .kind.lv {
    padding-left: 14px;
    color: var(--text-2);
  }
  .tag {
    margin-left: 6px;
    padding: 0 4px;
    border: 1px dashed var(--line-strong);
    border-radius: 3px;
    font-size: 10px;
    font-style: normal;
    color: var(--text-3);
  }
  .spec {
    margin-left: 6px;
    padding: 0 5px;
    border-radius: 8px;
    background: var(--cyan-bg);
    color: var(--cyan);
    font-size: 10px;
    font-style: normal;
  }
  .spec.imp {
    background: var(--error-bg);
    color: var(--error);
  }
  .span {
    grid-column: 4 / span 5;
  }
  .note {
    color: var(--text-3);
  }
  .span input {
    width: 5em;
  }
  .num {
    display: inline-block;
    padding: 0 4px;
    border: 1px solid var(--line-strong);
    border-radius: 3px;
    background: var(--field);
  }
  .free {
    color: var(--text-3);
  }
  .no-conn {
    opacity: 0.7;
    font-size: 11px;
  }
  .chip {
    display: inline-block;
    padding: 0 5px;
    border-radius: 3px;
    font-size: 11px;
    font-weight: 600;
  }
  /* The Jumpers column's lanes (v0.9 E402): every lane the jumper's red, as the rail draws it. */
  .lanes {
    position: relative;
    align-self: stretch;
    display: flex;
    align-items: center;
    min-height: 22px;
  }
  .ln {
    position: absolute;
    width: 2px;
    pointer-events: none;
  }
  .ln.sel {
    width: 3px;
    box-shadow: 0 0 0 1px var(--accent);
  }
  .lmark {
    position: absolute;
    top: 50%;
    width: 10px;
    height: 10px;
    margin-top: -5px;
    padding: 0;
    border-radius: 50%;
    border: 2px solid;
    cursor: pointer;
  }
  .lmark.end {
    cursor: ns-resize;
  }
  .lmark.sel {
    box-shadow: 0 0 0 2px var(--accent);
  }
  .lnames {
    display: flex;
    flex-wrap: wrap;
    column-gap: 6px;
    padding: 1px 0;
    font-size: 11px;
    line-height: 1.25;
  }
  .lnames.dim {
    color: var(--text-3);
  }
  .lname {
    border: 0;
    background: none;
    padding: 0 2px;
    text-align: left;
    color: var(--error);
    font-weight: 600;
    font-size: 11px;
    cursor: pointer;
  }
  .lname.sel {
    outline: 1px solid var(--accent);
    border-radius: 3px;
  }
  .droptip.stop {
    border-color: var(--warn);
  }
  .gapedit {
    display: flex;
    flex-direction: column;
    gap: 4px;
    padding: 6px 8px;
  }
  .gapedit input {
    width: 6em;
  }
  .insert .mh {
    padding: 3px 8px;
    color: var(--text-2);
    font-size: 11px;
    font-weight: 600;
  }
  .plus {
    position: absolute;
    left: 2px;
    bottom: -8px;
    z-index: 2;
    width: 16px;
    height: 16px;
    padding: 0;
    border-radius: 50%;
    border: 1px solid var(--accent);
    background: var(--accent);
    color: var(--on-accent);
    font-size: 12px;
    line-height: 13px;
    opacity: 0;
  }
  .tr:hover .plus,
  .plus:focus-visible {
    opacity: 1;
  }
  .foot {
    border-top: 1px dashed var(--accent);
  }
  .foot.lit {
    background: var(--picked);
    box-shadow: inset 0 0 0 1px var(--accent);
  }
  .add > .link {
    white-space: nowrap;
  }
  .fhint {
    align-self: center;
    margin-left: 6px;
    color: var(--text-3);
    font-size: 11px;
  }
  .add {
    grid-column: 2 / -1;
    display: flex;
    gap: 4px;
  }
  .link {
    border: 0;
    background: none;
    padding: 0 2px;
    color: var(--accent);
    cursor: pointer;
  }
  .page {
    display: flex;
    flex-direction: column;
    min-height: 0;
  }
  .ph {
    display: flex;
    flex-direction: column;
    padding: 6px 8px 2px;
  }
  .ph strong {
    font-size: 13px;
  }
  .crumbs {
    color: var(--accent);
    font-size: 11px;
  }
  .pg {
    flex: 1;
    min-height: 0;
  }
  .acts {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    padding: 6px 8px;
  }
  .railpane {
    padding: 4px 4px 6px;
    border-top: 1px solid var(--line);
  }
  .rh {
    display: flex;
    align-items: baseline;
    gap: 8px;
    padding: 2px 2px 4px;
  }
  .rh .sub {
    flex: 1;
  }
  .toggles,
  .tabs,
  .zoom {
    display: inline-flex;
    gap: 2px;
  }
  .toggles button,
  .tabs button,
  .zoom button {
    padding: 1px 8px;
    border-radius: 10px;
    border: 1px solid var(--line-strong);
    background: var(--button);
    color: var(--text-2);
    font-size: 11px;
  }
  .toggles button.on,
  .tabs button.on,
  .zoom button.on {
    border-color: var(--accent);
    color: var(--accent);
    background: var(--picked);
  }
  /* The 3D tab's ▾ (v0.9 E544), small beside it as the tabs are. */
  .dd3d {
    padding: 1px 5px;
    border-radius: 10px;
    border: 1px solid var(--line-strong);
    background: var(--button);
    color: var(--text-2);
    font-size: 11px;
  }
  .split {
    height: 6px;
    margin: -4px 0 0;
    cursor: ns-resize;
    border-top: 2px solid transparent;
  }
  .split:hover {
    border-top-color: var(--accent);
  }
  .status {
    display: flex;
    align-items: center;
    gap: 18px;
    padding: 5px 6px;
    color: var(--text-2);
  }
  /* A gap before the picture's scales (v0.9 E549): after its view buttons. */
  .rh .zoom {
    margin-left: 10px;
  }
  .backdrop {
    position: fixed;
    inset: 0;
    z-index: 900;
  }
  .insert {
    position: fixed;
    z-index: 901;
    display: flex;
    flex-direction: column;
    min-width: 300px;
    background: var(--panel);
    border: 1px solid var(--accent);
    box-shadow: var(--shadow);
    padding: 3px;
  }
  .insert button {
    display: flex;
    justify-content: space-between;
    gap: 12px;
    text-align: left;
    border: 0;
    background: none;
    padding: 4px 8px;
    color: var(--text);
  }
  .insert button:hover {
    background: var(--hover);
  }
  kbd {
    padding: 0 4px;
    border: 1px solid var(--line-strong);
    border-radius: 3px;
    color: var(--text-3);
    font-size: 10px;
  }
</style>
