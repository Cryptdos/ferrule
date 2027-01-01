<script lang="ts">
  /**
   * *Export build pack…* (v0.8 E383, as steps since E386): A4 landscape, laid out by `buildpack.ts`. The first page is
   * what's in the box; then a step a page: its box of what to take at the top left, and the plate or door as it stands
   * by then beside it, what's fitted already light, the step's things heavy and numbered, each placed by dimension lines
   * beside what they measure, a level further out where a figure would touch another (`dimLevels`). Each device's
   * arrow, the way up it's fitted (E378), is drawn here as on screen.
   */
  import { CAP_HEIGHT, textWidth } from "../../core/textwidth";
  import { blockLine, lowerFirst } from "../../core/stripnums";
  import type { TermShape } from "../../core/termdraw";
  import { cornersIn, platePath } from "../../core/plateshape";
  import type { Project } from "../../core/model";
  import { DRILL_LIST, FIT_ROW, FIT_TABLE, fitLines, fitTable, PIECE_LIST, RAIL_LIST, type FitLine } from "../../core/packfit";
  import { LAYOUT_COLOURS } from "../../core/models3d";
  import { buildPack, cellLines, dimLevels, ovalCentres, placeNumbers, PACK_NO_R, PACK_ROW, DIM_GAP, DIM_STEP, type PackDim, type PackItem, type PackMark, type PackPage, type PackRun, type StripStep, STRIP_PAGE, PICK_SUB, DO_IN } from "../../core/buildpack";
  import { PIC_BAND, PIC_CALL, PIC_NOTE, PIC_RAIL, picLayout } from "../../core/strippic";
  import { INV } from "../../core/inventory";
  import { FINISH, thisPack, TOGETHER, type BondPicture } from "../../core/packend";
  import { exportDetails } from "../../core/titleblock";
  import ExportHead from "./ExportHead.svelte";
  import { PLATES_BOTTOM, PLATES_PAGE, PLATES_TOP } from "../../core/platesheet";
  import { footOf, sideKey, SIDE_KEY, listColumns, listRoom, listTall, LIST_ROW, wherePlace, WHERE_CUT, WHERE_IN, markFrame, plainFrame, roundOf, packLegend, pageKey, placeLetters, oddSizes, runNumbers, wideFrame, wrapWords, railDrawn, RAIL_PAGE, EDGE, edgeFigures, DATUM_SIDE, EDGE_WORD, topPlace, markBox, writeFirst, LETTER_T, PACK_LIST, PACK_MARKS, PACK_WHERE, RUN_NO_R, WIDE, type EdgeFigure, type ListRow, type MarkFrame, type PackGlyph, type PackWhere, type ShortForm } from "../../core/packpages";

  /** `shots`: the finished panel, its door shut and open (v0.9 E160); none, and there's no front page. */
  let { project, shots = [] }: { project: Project; shots?: string[] } = $props();
  const front = $derived(shots.length ? 1 : 0);
  /** Their places on it: side by side under the head, the open one wider, as the door stands out beside it. */
  const SHOTS = [{ x: 10, w: 112, says: "Door shut" }, { x: 127, w: 160, says: "Door open" }];
  const pages = $derived(buildPack(project));
  const T = 2.4;
  const LINE = T * 1.35;
  /** The step's list: what to take for it, at the left, each with its box to tick (v0.9 E236); set out by the core (E907). */
  const BOX = { x: FIT_TABLE.x, y: PLATES_TOP };
  /** The drawing's room (v0.9 E22): to the right of the step's list, from the top down to the foot; a margin round it
   *  for numbers and dimensions that stand out past the plate's edges. */
  const ROOM = { gap: 4, r: PLATES_PAGE.w - 10, margin: 12 };
  const DIM_T = 2;
  /** A strip's page (v0.9 E73, E578): its left column (the pick list, where it goes, where you are), the fitting list in
   *  two columns at its right, the strip's picture under them along the foot. Held in the core, which wraps and pages by
   *  them (v0.9 E478). */
  const STRIP_L = STRIP_PAGE.left;
  /** A fitting list column's box, number, marker (its pill) and what to do, from its left edge; a row's pitch. */
  const STRIP_C = STRIP_PAGE.col;
  const STRIP_ROW = STRIP_PAGE.row;
  /** A marker's words in its pill (v0.9 E578). */
  const MARK_T = 2.2;
  /** The picture's band (v0.9 E578): under the two columns, from their left edge to the page's right margin. */
  const STRIP_PIC = { x: STRIP_PAGE.pic.x, w: STRIP_PAGE.pic.w };
  /** Room at the band's left for the strip's tag (v0.9 E413, B), in line with the columns' start: its name and *field*, pointing to its field side. */
  const STRIP_TAG = PIC_BAND.tag;
  /**
   * A strip page's band for its picture (v0.9 E413, E578): along the page's foot, under the fitting list's two columns,
   * as tall as its picture takes at its scale (v0.9 E571), the columns over it as deep as that leaves.
   */
  function stripBand(pg: PackPage): { y: number; h: number } {
    const h = pg.strip?.band ?? 0;
    return { y: STRIP_PAGE.pic.foot - h, h };
  }
  function overFrame(area: { w: number; h: number }, top: number, foot: number): { x: number; y: number; k: number; top: number } {
    const y0 = top + LINE * 1.2;
    const h = foot - 8 - y0;
    // Beside it, where the plate is on the panel (v0.9 E172).
    const k = Math.min((STRIP_L.w - PACK_WHERE.w - 3) / area.w, h / area.h);
    return { x: STRIP_L.x, y: y0, k, top };
  }
  /**
   * A piece's line in the strip's picture (v0.9 E361), its jumpers beside its levels' numbers (v0.9 E375): its levels the
   * lower first (09:45), so `lvl` gives a jumper's place in that order.
   */
  function packLine(st: StripStep, i: number, w: number, bandH: number) {
    const q = st.pic[i]!;
    const n0 = q.kinds.length;
    const level = (j: { from: number; foot: number }) => Math.max(0, Math.round(j.foot * (st.pic[j.from]?.levels ?? 1)) - 1);
    const lvl = (j: { from: number; foot: number }) => n0 - 1 - level(j);
    const words = lowerFirst(q.kinds.map((_, n) => q.tags[n] ?? ""));
    const room = words.reduce((a, t) => a + textWidth(t, 1), 0) + 0.6 * Math.max(0, words.length - 1);
    const size = Math.min(T, w * 0.8, (bandH * 0.5) / Math.max(0.1, room));
    const jumped = lowerFirst(q.kinds.map((_, n) => st.jumpers.some((j) => i >= j.from && i <= j.to && level(j) === n)));
    return { size, bl: blockLine({ words, kinds: lowerFirst(q.kinds), along: Math.min(w, 4.5), jumped, deep: bandH }, size, true, textWidth), lvl };
  }
  /** The rail's body behind a strip (v0.9 E572), its broken ends following their zigzag, so its fill stops where it does. */
  function railBody(r: { x0: number; x1: number; breakLeft: boolean; breakRight: boolean }, top: number, mid: number, foot: number): string {
    const right = r.breakRight ? `L ${r.x1} ${top} L ${r.x1 + 1} ${mid - 1.6} L ${r.x1 - 1} ${mid + 1.6} L ${r.x1} ${foot}` : `L ${r.x1} ${top} L ${r.x1} ${foot}`;
    const left = r.breakLeft ? `L ${r.x0} ${foot} L ${r.x0 - 1} ${mid + 1.6} L ${r.x0 + 1} ${mid - 1.6} Z` : `L ${r.x0} ${foot} Z`;
    return `M ${r.x0} ${top} ${right} ${left}`;
  }
  /** A strip picture's callouts (v0.9 E486; 3 mm since v0.9 E571) and its notes for the builder (v0.9 E554): the core's, which lays them out. */
  const CALL = PIC_CALL;
  const NOTE = PIC_NOTE;

  /** The drawing's place and scale, and each dimension's level. */
  function frame(pg: PackPage): { x: number; y: number; k: number; levels: number[] } | null {
    if (!pg.area) return null;
    const top = BOX.y - LINE;
    // Where its figures from the datum are (v0.9 E111), no more round it than they and *DATUM* take, so a wide plate's as
    // large as it can be (v0.9 E907).
    const up = pg.runs ? figureFar(pg.runs, "h", true) : ROOM.margin;
    const left = BOX.x + fitTable(pg.rows).w + ROOM.gap + (pg.runs ? Math.max(pg.datum === "right" ? 0 : DATUM_SIDE, figureFar(pg.runs, "v", true)) : ROOM.margin);
    const w = ROOM.r - left - (pg.runs ? (pg.datum === "right" ? DATUM_SIDE : 2 * PACK_NO_R + 2.5) : ROOM.margin);
    const h = footOf(pg) - top - up;
    const k = Math.min(w / pg.area.w, h / pg.area.h);
    return { x: left + (w - pg.area.w * k) / 2, y: top + up, k, levels: dimLevels(pg.dims, k) };
  }
  const keyLen = (key: { marks: PackGlyph[]; forms: ShortForm[] }) => key.marks.length + key.forms.length;
  /** A key down the side of a page, each mark over its words; and how much it takes, mm, with a gap under it. */
  const keyRows = (key: { marks: PackGlyph[]; forms: ShortForm[] }) => [...key.marks.map((g) => ({ g, short: "", words: wrapWords(PACK_MARKS[g][0], WIDE.sideW) })), ...key.forms.map((f) => ({ g: undefined, short: f.short, words: wrapWords(f.says, WIDE.sideW) }))];
  const legendTall = (key: { marks: PackGlyph[]; forms: ShortForm[] }) => (keyLen(key) ? 7 + keyRows(key).reduce((n, q) => n + 4.6 + q.words.length * 2.9, 0) : 0);
  /** The lines from a mark to the edges its figures are at (v0.9 E171): each column's to its furthest mark down, each row's across. */
  function rules(pg: PackPage, f: MarkFrame): { x1: number; y1: number; x2: number; y2: number }[] {
    const named = (pg.marks ?? []).filter((m) => m.letter);
    const cols = new Map<number, number>();
    const rows = new Map<number, number>();
    const far = (m: Map<number, number>, at: number, to: number) => m.set(at, Math.max(m.get(at) ?? -Infinity, to));
    for (const m of named) {
      far(cols, m.x, m.y);
      far(rows, m.y, m.x);
      if (m.kind === "rect") {
        far(cols, m.x + m.w!, m.y);
        far(rows, m.y + m.h!, m.x);
      }
      // An oval by its two end centres (v0.9 E279).
      if (m.kind === "oval") for (const [x, y] of ovalCentres(m)) {
        far(cols, x, y);
        far(rows, y, x);
      }
    }
    const X = (x: number) => f.x + (x - f.view.x) * f.k;
    const Y = (y: number) => f.y + (y - f.view.y) * f.k;
    return [...[...cols].map(([x, y]) => ({ x1: X(x), y1: f.y, x2: X(x), y2: Y(y) })), ...[...rows].map(([y, x]) => ({ x1: f.x, y1: Y(y), x2: X(x), y2: Y(y) }))];
  }
  /** How large a lamp, a button or a switch is drawn on its door (v0.9 E905), mm: its own size, never too small to tell its colour. */
  const lensR = (it: PackItem, k: number) => Math.max(1.25, (Math.min(it.w, it.h) / 2) * k * 1.15);
  /** The front edge's word's place, inside the piece: kept clear of by the letters. */
  const frontBox = (front: PackPage["front"], w: number, h: number) => {
    const { w: long, h: deep, in: gap } = EDGE_WORD;
    return front === "left" ? { x: gap, y: (h - long) / 2, w: deep, h: long } : front === "right" ? { x: w - gap - deep, y: (h - long) / 2, w: deep, h: long } : { x: (w - long) / 2, y: front === "top" ? gap : h - gap - deep, w: long, h: deep };
  };
  /** *TOP*'s place on a page's piece (v0.9 E930), clear of what's drawn on it; none where the piece goes by its front, or its top edge isn't on the page. */
  const topBox = (pg: PackPage, w: number, boxes: readonly { x: number; y: number; w: number; h: number }[]) => (pg.top && !(pg.view && pg.view.y > 0.5) ? topPlace(w, boxes) : undefined);
  /** A thing's box on a piece drawn at `k`, page mm from its corner. */
  const boxOn = (b: { x: number; y: number; w: number; h: number }, k: number) => ({ x: b.x * k, y: b.y * k, w: b.w * k, h: b.h * k });
  /** The figures on a screw-down step (v0.9 E111), each with its check figure; whose each is, its number in a ring (v0.9 E907) or a label plate's tag (v0.9 E905). */
  const WHOSE = { r: 1.55, t: 2.2, step: 3.3 };
  /** Half what's by a figure takes across, and how far it is from one to the next, out from the edge and along it. */
  const whoseOf = (runs: PackRun[]) => {
    const half = Math.max(WHOSE.r, ...runs.flatMap((r) => r.nos ?? []).map((n) => (typeof n === "string" ? textWidth(n, LETTER_T) / 2 : 0)));
    const across = 2 * half + WHOSE.step - 2 * WHOSE.r;
    return { h: { half: WHOSE.r, out: WHOSE.step, along: across }, v: { half, out: across, along: WHOSE.step } };
  };
  /** How far out from the edge the first ring stands, past the longest of its figures; or (`all`) how far out the last one's edge is. */
  const figureFar = (runs: PackRun[], dir: "h" | "v", all = false): number => {
    const mine = runs.filter((r) => r.dir === dir);
    const o = whoseOf(runs)[dir];
    return EDGE.text + Math.max(0, ...mine.map((r) => textWidth(runText(r), EDGE.t))) + o.half + 0.9 + (all ? o.half + 0.4 + (Math.max(1, ...mine.map((r) => r.nos?.length ?? 1)) - 1) * o.out : 0);
  };
  /** What's round a piece on its page (v0.9 E905, E906). */
  const round = (pg: PackPage) => roundOf(pg, pg.runs ? { h: figureFar(pg.runs, "h", true), v: figureFar(pg.runs, "v", true) } : { h: 0, v: 0 });
  /** A piece's box on a wide page's plate (v0.9 E242), in page mm. */
  const boxAt = (b: { x: number; y: number; w: number; h: number }, f: { x: number; y: number; k: number }) => ({ x: f.x + b.x * f.k, y: f.y + b.y * f.k, w: b.w * f.k, h: b.h * f.k });
  const runText = (r: PackRun) => `${r.text}${r.check ? ` (${r.check})` : ""}`;
  /** What's over a page (v0.9 E242): the operation and the piece, with *(continued)* where it is. */
  const headOf = (pg: PackPage) => (pg.head ? `${pg.head}${pg.title.endsWith(" (continued)") && !pg.head.endsWith(" (continued)") ? " (continued)" : ""}` : pg.title);
  const clip = (s: string, w: number, t = T) => (s.length * t * 0.55 > w - 1 ? s.slice(0, Math.max(1, Math.floor((w - 1) / (t * 0.55)) - 1)) + "…" : s);
  /**
   * A dimension in page mm (v0.8 E386): its line beside what it measures, above it (`h`) or left of it (`v`), a level
   * further out for each `level`; its extension lines from the two points; its figure over the line's middle (a third of
   * the way down an upright one, clear of the figures over a row at its foot), or past its end where it's too short.
   */
  function drawn(d: PackDim, level: number, f: { x: number; y: number; k: number }) {
    const X = (x: number) => f.x + x * f.k;
    const Y = (y: number) => f.y + y * f.k;
    const tw = d.text.length * DIM_T * 0.55;
    if (d.dir === "h") {
      const y = Y(d.b[1]) - DIM_GAP - level * DIM_STEP;
      const [x1, x2] = [X(d.a[0]), X(d.b[0])].sort((p, q) => p - q) as [number, number];
      const short = x2 - x1 < tw + 2;
      return { line: [x1, y, x2, y], ext: [[X(d.a[0]), Y(d.a[1]), X(d.a[0]), y - 0.8], [X(d.b[0]), Y(d.b[1]), X(d.b[0]), y - 0.8]], text: { x: short ? x2 + 1 + tw / 2 : (x1 + x2) / 2, y: y - 0.7, rot: 0 }, h: true };
    }
    const x = X(d.b[0]) - DIM_GAP - level * DIM_STEP;
    const [y1, y2] = [Y(d.a[1]), Y(d.b[1])].sort((p, q) => p - q) as [number, number];
    const short = y2 - y1 < tw + 2;
    return { line: [x, y1, x, y2], ext: [[X(d.a[0]), Y(d.a[1]), x - 0.8, Y(d.a[1])], [X(d.b[0]), Y(d.b[1]), x - 0.8, Y(d.b[1])]], text: { x: x - 0.7, y: short ? y2 + 1 + tw / 2 : y1 + Math.max(tw / 2 + 1, (y2 - y1) * 0.35), rot: -90 }, h: false };
  }
  /** An arrowhead at (x, y) pointing along +1 or -1 of its axis. */
  const arrow = (x: number, y: number, h: boolean, s: 1 | -1) => (h ? `${x},${y} ${x - s * 1.2},${y - 0.4} ${x - s * 1.2},${y + 0.4}` : `${x},${y} ${x - 0.4},${y - s * 1.2} ${x + 0.4},${y - s * 1.2}`);
</script>

{#snippet pshape(s: TermShape, k: number, at: "done" | "now" | "later")}
  <!-- One of the one geometry's shapes (v0.9 E413), in mm under its piece's scale: no line thinner than a print shows;
       a piece still to come its outline alone. -->
  {@const thin = 0.05 / k}
  {#if at === "later"}
    {#if s.t === "rect" && (s.role === "body" || s.role === "bracket" || s.role === "plate" || s.role === "partition")}
      <rect class="sp-outline" x={s.x} y={s.y} width={s.w} height={s.h} rx={s.rx ?? 0} stroke-width={0.2 / k} />
    {/if}
  {:else if s.t === "rect"}
    <rect x={s.x} y={s.y} width={s.w} height={s.h} fill={s.fill === "url(#gnye)" ? "url(#sp-gnye)" : s.fill} stroke={s.stroke ?? "none"} stroke-width={s.stroke ? Math.max(s.sw ?? 0, thin) : 0} rx={s.rx ?? 0} />
  {:else if s.t === "circle"}
    <circle cx={s.cx} cy={s.cy} r={s.r} fill={s.fill} stroke={s.stroke ?? "none"} stroke-width={s.stroke ? Math.max(s.sw ?? 0, thin) : 0} />
  {:else if s.t === "line"}
    <line x1={s.x1} y1={s.y1} x2={s.x2} y2={s.y2} stroke={s.stroke} stroke-width={Math.max(s.sw, thin)} />
  {:else if s.t === "poly"}
    <polygon points={s.pts.map(([x, y]) => `${x},${y}`).join(" ")} fill={s.fill} stroke={s.stroke ?? "none"} stroke-width={s.stroke ? Math.max(s.sw ?? 0, thin) : 0} />
  {/if}
{/snippet}

<!-- A part's number in its ring (v0.9 E907): in the list as it's on the part, and small by each of its figures. -->
{#snippet ringed(no: number, x: number, y: number, r = PACK_NO_R, t = 2.6)}
  <circle class="noc" cx={x} cy={y} {r} style:stroke-width={r < 2 ? 0.15 : 0.2} />
  <text class="no" {x} y={y + (t * CAP_HEIGHT) / 2} font-size={t} text-anchor="middle">{no}</text>
{/snippet}
<!-- The running figures from a piece's datum (v0.9 E10) on a step that screws things down (v0.9 E111): across along its
     top, down its left side, each at its tick, with the number of the part it's an edge of and a dashed line in to it
     (v0.9 E907). -->
<!-- The figures along a piece's top and its side, each at its tick or a jog from it: the same on every page (v0.9 E907). -->
{#snippet edges(across: EdgeFigure[], down: EdgeFigure[], f: { x: number; y: number }, say: (r: PackRun) => string)}
  {#each across as a, i (i)}
    <polyline class="ext" points="{f.x + a.at},{f.y} {f.x + a.at},{f.y - EDGE.tick} {f.x + a.label},{f.y - EDGE.jog}" />
    <text class="fig" x={f.x + a.label + EDGE.t * 0.37} y={f.y - EDGE.text} transform="rotate(-90 {f.x + a.label + EDGE.t * 0.37} {f.y - EDGE.text})" font-size={EDGE.t}>{say(a.run)}</text>
  {/each}
  {#each down as a, i (i)}
    <polyline class="ext" points="{f.x},{f.y + a.at} {f.x - EDGE.tick},{f.y + a.at} {f.x - EDGE.jog},{f.y + a.label}" />
    <text class="fig" x={f.x - EDGE.text} y={f.y + a.label + EDGE.t * 0.37} text-anchor="end" font-size={EDGE.t}>{say(a.run)}</text>
  {/each}
{/snippet}
{#snippet whose(no: number | string, x: number, y: number)}
  {#if typeof no === "number"}{@render ringed(no, x, y, WHOSE.r, WHOSE.t)}{:else}<text class="letter" {x} y={y + LETTER_T * 0.37} font-size={LETTER_T} text-anchor="middle">{no}</text>{/if}
{/snippet}
{#snippet figures(runs: PackRun[], f: { x: number; y: number; k: number }, area: { w: number; h: number })}
  {@const step = whoseOf(runs)}
  {@const across = edgeFigures(runs, f.k, "h", 0, { step: step.h.along, lo: 1.6, hi: area.w * f.k + 1 })}
  {@const down = edgeFigures(runs, f.k, "v", 0, { step: step.v.along, lo: 0.8, hi: area.h * f.k + 1 })}
  {#each across as a, i (i)}<line class="guideline" x1={f.x + a.at} y1={f.y} x2={f.x + a.at} y2={f.y + (a.run.to ?? 0) * f.k} />{/each}
  {#each down as a, i (i)}<line class="guideline" x1={f.x} y1={f.y + a.at} x2={f.x + (a.run.to ?? 0) * f.k} y2={f.y + a.at} />{/each}
  {@render edges(across, down, f, runText)}
  {#each across as a, i (i)}{#each a.run.nos ?? [] as no, n (no)}{@render whose(no, f.x + a.label, f.y - figureFar(runs, "h") - n * step.h.out)}{/each}{/each}
  {#each down as a, i (i)}{#each [...(a.run.nos ?? [])].reverse() as no, n (no)}{@render whose(no, f.x - figureFar(runs, "v") - n * step.v.out, f.y + a.label)}{/each}{/each}
{/snippet}

<!-- Where you are (v0.9 E172): the panel from the front, the page's piece filled in; a side, the top or the bottom as a
     strip beside it, an internal wall as a heavy line, an arrow to the side of it the page is of. -->
{#snippet whereBox(w: PackWhere, x: number, y: number)}
  {@const q = wherePlace(w)}
  {@const k = q.k}
  {@const x0 = x + 4}
  {@const y0 = y + PACK_WHERE.head + 2}
  <text class="cell b" {x} {y}>Where you are</text>
  {#each w.cells as c, i (i)}
    {@const at = { x: x0 + c.x * k, y: y0 + c.y * k, w: c.w * k, h: c.h * k }}
    {#if w.look === "plate"}
      <!-- A plate, set in from the enclosure's edge, its corners cut off (v0.9 E239, E260). -->
      {#if w.cells.length > 1}<rect class="wcell" x={at.x} y={at.y} width={at.w} height={at.h} />{/if}
      <path class="wcell" class:on={c.on} d={platePath(at.x + WHERE_IN, at.y + WHERE_IN, at.w - 2 * WHERE_IN, at.h - 2 * WHERE_IN, { x: WHERE_CUT, y: WHERE_CUT })} />
    {:else}
      <rect class="wcell" class:on={c.on} x={at.x} y={at.y} width={at.w} height={at.h} />
    {/if}
    {#if c.name && c.w * k > 5}<text class="cell" class:wname={!c.on} class:won={c.on} x={at.x + at.w / 2} y={at.y + at.h / 2 + 0.9} text-anchor="middle">{c.name}</text>{/if}
  {/each}
  {#if w.part}
    {@const inset = w.look === "plate" ? WHERE_IN : 0}
    {@const l = Math.max(w.part.x * k, inset)}
    {@const t = Math.max(w.part.y * k, inset)}
    <rect class="wcell on" x={x0 + l} y={y0 + t} width={Math.min((w.part.x + w.part.w) * k, q.w - inset) - l} height={Math.min((w.part.y + w.part.h) * k, q.h - inset) - t} />
  {/if}
  <rect class="area" x={x0} y={y0} width={q.w} height={q.h} />
  {#if w.look === "door"}
    <!-- Its hinges and its handle, as that side of it has them. -->
    {#each w.cells as c, i (i)}
      {@const s = c.hinge === "right" ? -1 : 1}
      {@const hx = x0 + (c.hinge === "right" ? c.x + c.w : c.x) * k}
      {@const ox = x0 + (c.hinge === "right" ? c.x : c.x + c.w) * k}
      {#each [0.14, 0.86] as f (f)}<rect class="wmetal" x={hx - (s > 0 ? 1 : 0)} y={y0 + (c.y + c.h * f) * k - 1.2} width="1" height="2.4" />{/each}
      <rect class="wmetal" x={ox - s * 1.4 - 0.4} y={y0 + (c.y + c.h / 2) * k - 1.7} width="0.8" height="3.4" rx="0.4" />
    {/each}
  {/if}
  {#if q.on}{#each q.on.lines as l, i (i)}<text class="cell won" x={x0 + q.on.x} y={y0 + q.on.y + i * LINE} text-anchor="middle">{l}</text>{/each}{/if}
  {#if q.under}<text class="cell won" {x} y={y0 + q.h + (w.strip === "bottom" ? 7 : 3.8)}>{q.under}</text>{/if}
  {#if w.strip}
    {@const up = w.strip === "left" || w.strip === "right"}
    <rect class="wcell on" x={w.strip === "left" ? x0 - 3.2 : w.strip === "right" ? x0 + q.w + 0.7 : x0} y={w.strip === "top" ? y0 - 3.2 : w.strip === "bottom" ? y0 + q.h + 0.7 : y0} width={up ? 2.5 : q.w} height={up ? q.h : 2.5} />
  {/if}
  {#if w.wall}
    {@const a = w.wall}
    {@const at = a.at * k}
    {@const mid = ((a.from + a.to) / 2) * k}
    <line class="wwall" x1={x0 + (a.upright ? at : a.from * k)} y1={y0 + (a.upright ? a.from * k : at)} x2={x0 + (a.upright ? at : a.to * k)} y2={y0 + (a.upright ? a.to * k : at)} />
    {@const s = a.face === "left" || a.face === "above" ? -1 : 1}
    {#if a.upright}
      <polygon class="wto" points="{x0 + at + s * 0.8},{y0 + mid} {x0 + at + s * 2.6},{y0 + mid - 1} {x0 + at + s * 2.6},{y0 + mid + 1}" />
    {:else}
      <polygon class="wto" points="{x0 + mid},{y0 + at + s * 0.8} {x0 + mid - 1},{y0 + at + s * 2.6} {x0 + mid + 1},{y0 + at + s * 2.6}" />
    {/if}
  {/if}
{/snippet}

<!-- The datum (v0.9 E10): its square corner on it and its edges in line with the piece's, as the corner they'd make (v0.9
     E912: it touched the datum with a point); to its right inside the door, where the datum is the top right. -->
{#snippet datumAt(x: number, y: number, right = false, size = 3)}
  <polygon class="datum" points="{x},{y} {right ? x + size : x - size},{y} {x},{y - size}" />
{/snippet}
<!-- It on a page, its word over it: in the one place on every page (v0.9 E907). From it, along the piece's own edges, an
     arrow each way its figures go (v0.9 E930): across, to the left inside the door, and down. -->
{#snippet datumOf(x: number, y: number, right: boolean, w: number, h: number)}
  {@const s = right ? -1 : 1}
  {@const a = Math.min(7, w / 3)}
  {@const d = Math.min(7, h / 3)}
  {@render datumAt(x, y, right)}
  <text class="cell" {x} y={y - 3.9} text-anchor={right ? "start" : "end"}>DATUM</text>
  <line class="waythick" x1={x} y1={y} x2={x + s * (a - 1.6)} y2={y} /><polygon class="wayhead" points="{x + s * a},{y} {x + s * (a - 2.2)},{y - 0.95} {x + s * (a - 2.2)},{y + 0.95}" />
  <line class="waythick" x1={x} y1={y} x2={x} y2={y + d - 1.6} /><polygon class="wayhead" points="{x},{y + d} {x - 0.95},{y + d - 2.2} {x + 0.95},{y + d - 2.2}" />
{/snippet}
<!-- The way a column's figures go from the datum (v0.9 E930), by its heading: across is to the left inside the door. -->
{#snippet wayAt(x: number, y: number, to: "right" | "left" | "down")}
  {#if to === "down"}
    <line class="way" x1={x + 0.7} y1={y - 1.9} x2={x + 0.7} y2={y - 0.6} /><polygon class="wayhead" points="{x + 0.7},{y + 0.2} {x},{y - 0.9} {x + 1.4},{y - 0.9}" />
  {:else}
    {@const [from, tip, s] = to === "right" ? [x, x + 2.5, 1] : [x + 2.5, x, -1]}
    <line class="way" x1={from} y1={y - 0.85} x2={tip - s * 0.9} y2={y - 0.85} /><polygon class="wayhead" points="{tip},{y - 0.85} {tip - s * 1.1},{y - 1.55} {tip - s * 1.1},{y - 0.15}" />
  {/if}
{/snippet}
{#snippet headOfCol(words: string, x: number, y: number, right: boolean)}
  <text class="cell b" {x} {y}>{words}</text>
  {#if words === "Across, mm"}{@render wayAt(x + textWidth(words, T) + 0.8, y, right ? "left" : "right")}{:else if words === "Down, mm"}{@render wayAt(x + textWidth(words, T) + 0.8, y, "down")}{/if}
{/snippet}

<!-- A mark as the pages draw it, small, for a key (v0.9 E173): its middle at (x, y). -->
{#snippet glyph(g: PackGlyph, x: number, y: number)}
  {#if g === "hole"}
    <g class="mark"><circle cx={x} cy={y} r="1" /><line x1={x - 1.4} y1={y} x2={x + 1.4} y2={y} /><line x1={x} y1={y - 1.4} x2={x} y2={y + 1.4} /></g>
  {:else if g === "line"}
    <g class="cline"><line x1={x - 2.6} y1={y} x2={x + 2.6} y2={y} /><line x1={x - 1.6} y1={y - 1.3} x2={x - 1.6} y2={y + 1.3} /><line x1={x + 1.6} y1={y - 1.3} x2={x + 1.6} y2={y + 1.3} /></g>
  {:else if g === "trunking" || g === "rail" || g === "next"}
    <rect class="run {g}" x={x - 2.6} y={y - 1.1} width="5.2" height="2.2" />
  {:else if g === "corner"}
    <g class="mark"><polyline points="{x + 1.6},{y - 1} {x - 1},{y - 1} {x - 1},{y + 1.6}" /></g>
  {:else if g === "shaft"}
    <g class="mark"><circle cx={x} cy={y} r="1.1" /><line x1={x - 1.6} y1={y} x2={x + 1.6} y2={y} /><line x1={x} y1={y - 1.6} x2={x} y2={y + 1.6} /></g>
  {:else if g === "rect"}
    <g class="mark"><rect class="face" x={x - 2} y={y - 1.5} width="4" height="3" /><rect class="dash" x={x - 1.6} y={y - 1.1} width="3.2" height="2.2" /></g>
  {:else if g === "oval"}
    <g class="mark"><rect class="dash" x={x - 2.2} y={y - 1.1} width="4.4" height="2.2" rx="1.1" ry="1.1" /><line x1={x - 1.6} y1={y} x2={x - 0.6} y2={y} /><line x1={x + 0.6} y1={y} x2={x + 1.6} y2={y} /></g>
  {:else if g === "unset"}
    <g class="mark"><line x1={x - 1.2} y1={y - 1.2} x2={x + 1.2} y2={y + 1.2} /><line x1={x - 1.2} y1={y + 1.2} x2={x + 1.2} y2={y - 1.2} /></g>
  {:else if g === "row"}
    <line class="centres" x1={x - 2.4} y1={y} x2={x + 2.4} y2={y} />
  {:else if g === "light"}
    <g class="mark light"><circle cx={x} cy={y} r="1" /><line x1={x - 1.4} y1={y} x2={x + 1.4} y2={y} /><line x1={x} y1={y - 1.4} x2={x} y2={y + 1.4} /></g>
  {:else if g === "datum" || g === "edges" || g === "place" || g === "nearest" || g === "middle"}
    {@render datumAt(x + 1.2, y + 1.2, false, 2.4)}
  {:else if g === "top"}
    <text class="frontword" {x} y={y + 0.9} text-anchor="middle">TOP</text>
  {:else if g === "front"}
    <line class="frontline" x1={x} y1={y - 1.5} x2={x} y2={y + 1.5} />
  {:else if g === "now"}
    <rect class="item heavy" x={x - 2.2} y={y - 1.4} width="4.4" height="2.8" stroke-width="0.35" />
  {:else if g === "fitted"}
    <rect class="item" x={x - 2.2} y={y - 1.4} width="4.4" height="2.8" stroke-width="0.15" />
  {:else if g === "up"}
    <polygon class="up" points="{x},{y - 1} {x - 1},{y + 0.8} {x + 1},{y + 0.8}" />
  {:else if g === "fixing"}
    <circle class="fix" cx={x} cy={y} r="0.6" />
  {:else if g === "phole"}
    <circle class="item heavy" cx={x} cy={y} r="0.6" stroke-width="0.2" />
  {:else if g === "stuck"}
    <rect class="item heavy" x={x - 2.2} y={y - 1.4} width="4.4" height="2.8" stroke-width="0.35" stroke-dasharray="1 0.6" />
  {:else if g === "where"}
    <rect class="wcell on" x={x - 2.2} y={y - 1.4} width="4.4" height="2.8" />
  {/if}
{/snippet}

<!-- The key of a page (v0.9 E173): the marks and short forms on it, its foot at the content's. -->
{#snippet keyAt(key: { marks: PackGlyph[]; forms: ShortForm[] }, x: number, foot: number)}
  {@const top = foot - (keyLen(key) - 1) * LINE}
  {#if keyLen(key)}<text class="cell b" {x} y={top - 1.7 * LINE}>Legend</text>{/if}
  {#each key.marks as g, i (g)}
    {@render glyph(g, x + 3, top + i * LINE - 0.9)}
    <text class="cell" x={x + 12} y={top + i * LINE}>{PACK_MARKS[g][0]}</text>
  {/each}
  {#each key.forms as s, i (s.short)}
    <text class="cell b" {x} y={top + (key.marks.length + i) * LINE}>{s.short}</text>
    <text class="cell" x={x + 12} y={top + (key.marks.length + i) * LINE}>{s.says}</text>
  {/each}
{/snippet}

<!-- What bonds to what (v0.9 E254), small: the enclosure from the front, its plates in it, its doors open at their hinges,
     a gland plate at its top or its foot, where it's set (v0.9 E259), and a green and yellow lead for each bond. -->
{#snippet bond(x1: number, y1: number, x2: number, y2: number)}
  {@const d = `M${x1} ${y1}Q${(x1 + x2) / 2} ${Math.max(y1, y2) + 6} ${x2} ${y2}`}
  <path class="bond" {d} /><path class="bond dash" {d} />
  <circle class="stud" cx={x1} cy={y1} r="0.8" /><circle class="stud" cx={x2} cy={y2} r="0.8" />
{/snippet}
{#snippet bonds(q: BondPicture)}
  {@const B = TOGETHER.pic}
  {@const door = 18}
  {@const left = q.hinges.includes("left")}
  {@const right = q.hinges.includes("right")}
  {@const k = Math.min((B.w - (left ? door : 0) - (right ? door : 0)) / q.w, (B.h - 14) / q.h)}
  {@const [w, h] = [q.w * k, q.h * k]}
  {@const x = B.x + (left ? door : 0) + (B.w - (left ? door : 0) - (right ? door : 0) - w) / 2}
  {@const up = q.glands === "top"}
  {@const y = B.y + (up ? 4 : 0)}
  <text class="cell b" x={B.x} y={PLATES_TOP + 7}>What bonds to what</text>
  {#each q.plates as p, i (i)}
    {@const over = up && p.y < 1 ? 9.5 : 2.5}
    <rect class="wcell on" x={x + p.x * k + 2.5} y={y + p.y * k + over} width={Math.max(1, p.w * k - 5)} height={Math.max(1, p.h * k - over - (!up && p.y + p.h > q.h - 1 ? 9.5 : 2.5))} />
    <text class="cell b thisword" x={x + (p.x + p.w / 2) * k} y={y + (p.y + p.h * 0.36) * k} text-anchor="middle" font-size="1.9" style:font-size="1.9px">{p.name}</text>
  {/each}
  <rect class="area" {x} {y} width={w} height={h} />
  {#each q.hinges as side (side)}
    {@const s = side === "left" ? -1 : 1}
    {@const x0 = side === "left" ? x : x + w}
    <polygon class="wcell on" points="{x0},{y} {x0 + s * (door - 2)},{y + 6} {x0 + s * (door - 2)},{y + h + 6} {x0},{y + h}" />
    <text class="cell b thisword" x={x0 + (s * (door - 2)) / 2} y={y + h * 0.42} text-anchor="middle" style:font-size="1.9px">DOOR</text>
    {@render bond(x0 - s * 1.6, y + h * 0.74, x0 + s * 6, y + h * 0.86)}
  {/each}
  <rect class="wcell on" x={x + w * 0.16} y={up ? y + 2.6 : y + h - 5.4} width={w * 0.68} height="2.8" />
  <text class="cell b thisword" x={x + w / 2} y={up ? y - 1.4 : y + h + 3.4} text-anchor="middle" style:font-size="1.9px">GLAND PLATE</text>
  {#if up}{@render bond(x + 1.4, y + 8, x + w * 0.3, y + 4)}{:else}{@render bond(x + 1.4, y + h - 9, x + w * 0.3, y + h - 4)}{/if}
  <!-- The enclosure to the plate, and the plate to the incoming earth. -->
  {@render bond(x + 1.4, y + h * 0.56, x + 8, y + h * 0.62)}
  {#if q.plates[0]}
    {@const p = q.plates[0]}
    {@const ex = x + (p.x + p.w * 0.66) * k}
    <rect class="earthin" x={ex} y={y + h * 0.58} width="3" height="5" />
    <text class="cell" x={ex + 1.5} y={y + h * 0.58 - 1.2} text-anchor="middle" style:font-size="1.9px">incoming earth</text>
    {@render bond(ex - 7, y + h * 0.6, ex + 0.6, y + h * 0.63)}
  {/if}
  <path class="bond" d="M{B.x} {y + h + 12}h5" /><path class="bond dash" d="M{B.x} {y + h + 12}h5" />
  <text class="cell" x={B.x + 7} y={y + h + 12.8}>a bond</text>
{/snippet}
<!-- A list at the left of a wide page (v0.9 E242): what to do, its columns' names over a rule. -->
{#snippet tableHead(say: string, y: number, cols: [number, string][], right = false)}
  <text class="cell b say" x={WIDE.x} {y}>{say}</text>
  {#each cols as [x, c] (c)}{@render headOfCol(c, WIDE.x + x, y + 5.4, right)}{/each}
  <line class="rule" x1={WIDE.x} y1={y + 7} x2={WIDE.x + WIDE.w} y2={y + 7} />
{/snippet}
<!-- A row of one: its box to tick, its number in a ring, a rule under it. -->
{#snippet rowAt(y: number, no?: number, more = 0)}
  <rect class="tick" x={WIDE.x + 1} y={y - 2.4} width="3" height="3" />
  {#if no !== undefined}
    <circle class="noc" cx={WIDE.x + 12} cy={y - 0.9} r="2.3" style:stroke-width="0.2" />
    <text class="no" x={WIDE.x + 12} y={y - 0.9 + (2.5 * CAP_HEIGHT) / 2} font-size="2.5" text-anchor="middle">{no}</text>
  {/if}
  <line class="rule light" x1={WIDE.x} y1={y + 2.2 + more} x2={WIDE.x + WIDE.w} y2={y + 2.2 + more} />
{/snippet}
<!-- A piece's number on the steel. -->
{#snippet numberAt(q: { at: [number, number]; to?: [number, number] }, f: { x: number; y: number; k: number }, no: number, light: boolean)}
  {@const x = f.x + q.at[0] * f.k}
  {@const y = f.y + q.at[1] * f.k}
  {#if q.to}<line class="lead" x1={x} y1={y} x2={f.x + q.to[0] * f.k} y2={f.y + q.to[1] * f.k} />{/if}
  <circle class="noc" class:light cx={x} cy={y} r={RUN_NO_R} style:stroke-width="0.2" />
  <text class="no" class:light {x} y={y + (2.6 * CAP_HEIGHT) / 2} font-size="2.6" text-anchor="middle">{no}</text>
{/snippet}
<!-- A page's key down the side of a wide page: each mark over its words. -->
{#snippet legendAt(key: { marks: PackGlyph[]; forms: ShortForm[] }, x: number, y: number)}
  {@const rows = keyRows(key)}
  {#if rows.length}<text class="cell b" {x} {y}>Legend</text>{/if}
  {#each rows as r, i (i)}
    {@const at = y + 5 + rows.slice(0, i).reduce((n, q) => n + 4.6 + q.words.length * 2.9, 0)}
    {#if r.g}{@render glyph(r.g, x + 3, at - 0.6)}{:else}<text class="cell b" {x} y={at}>{r.short}</text>{/if}
    {#each r.words as w, n (n)}<text class="note" {x} y={at + 3.4 + n * 2.9}>{w}</text>{/each}
  {/each}
{/snippet}

<!-- A mark-out's list (v0.9 E171), a column of it: each mark's letter, across, down and what it's for. -->
{#snippet listAt(rows: ListRow[], x: number, top: number, right: boolean)}
  <text class="cell b" {x} y={top + 4.6}>Done</text>
  {#each ["Mark", "Across, mm", "Down, mm", "For"] as c, j (j)}{@render headOfCol(c, x + PACK_LIST.cols[j]!, top + 4.6, right)}{/each}
  <line class="rule" x1={x} y1={top + 5.8} x2={x + PACK_LIST.w} y2={top + 5.8} />
  {#each rows as r, i (i)}
    {@const at = top + 5.8 + rows.slice(0, i).reduce((a, q) => a + listTall(q), 0)}
    {#if !r.note}<rect class="tick" x={x + 1} y={at + (LIST_ROW.one - LIST_ROW.box) / 2} width={LIST_ROW.box} height={LIST_ROW.box} />{/if}
    {#each r.lines as l, n (n)}
      {@const y = at + (r.note ? 2.6 : LIST_ROW.one / 2 + 0.9) + n * LINE}
      {#if r.note}<text class="cell note" {x} {y}>{l.what}</text>
      {:else if r.first}<text class="cell b" x={x + PACK_LIST.cols[0]!} {y}>{l.what}</text>
      {:else}
        {#if l.letter}<text class="cell letter" x={x + PACK_LIST.cols[0]!} {y}>{l.letter}</text>{/if}
        {#if l.across}<text class="cell" x={x + PACK_LIST.cols[1]!} {y}>{l.across}</text>{/if}
        {#if l.down}<text class="cell" x={x + PACK_LIST.cols[2]!} {y}>{l.down}</text>{/if}
        <text class="cell" x={x + PACK_LIST.cols[3]!} {y}>{l.what}</text>
      {/if}
    {/each}
    <line class="rule light" x1={x} y1={at + listTall(r)} x2={x + PACK_LIST.w} y2={at + listTall(r)} />
  {/each}
{/snippet}

<!-- What's under a part's name (v0.9 E907): its tag in bold, then what it's for, on as many lines as they take. -->
{#snippet underIt(lines: string[], tag: string, x: number, y: number, step: number)}
  {#each lines as ln, n (n)}
    {@const bold = n ? 0 : tag.length}
    <text class="why" {x} y={y + n * step}>{#if bold}<tspan class="whytag">{ln.slice(0, bold)}</tspan>{/if}{ln.slice(bold)}</text>
  {/each}
{/snippet}
<!-- What's fitted, a line a part in the order it goes on (v0.9 E907): a box to tick, its number, what to pick up, and under
     it its tag and what it's for; on a rail, how far along. A door's by its letter, a lamp's colour by it (v0.9 E905). -->
{#snippet fitList(lines: { col: number; line: FitLine }[], xs: number[], at: { mark: number; what: number }, w: number, letters = false)}
  {#each lines as q, i (i)}
    {@const x = xs[q.col]!}
    {@const l = q.line}
    {@const n = fitLines(l)}
    {@const y = l.y + (n === 1 ? FIT_ROW.one / 2 + 0.9 : 2.45)}
    {@const dx = l.row.colour ? PIECE_LIST.lens : 0}
    {@const far = / mm$/.test(l.row.along ?? "")}
    <rect class="tick" x={x + 1} y={l.y + (l.tall - LIST_ROW.box) / 2} width={LIST_ROW.box} height={LIST_ROW.box} />
    <text class="cell {letters ? 'letter' : 'b'}" x={x + at.mark} y={l.y + l.tall / 2 + 0.9} text-anchor={letters ? "start" : "middle"}>{l.row.mark}</text>
    {#if l.row.colour}<circle class="lens" cx={x + at.what + 1.2} cy={y - 0.85} r="1.15" style:fill={LAYOUT_COLOURS.lit(l.row.colour)} />{/if}
    {#each l.what as s, k (k)}<text class="cell" x={x + at.what + dx} y={y + k * FIT_ROW.line}>{s}</text>{/each}
    {@render underIt(l.words, l.row.tag, x + at.what + dx, y + l.what.length * FIT_ROW.line, FIT_ROW.line)}
    {#if l.row.at}
      <text class="cell b" x={x + PIECE_LIST.across} {y} text-anchor="end">{l.row.at.across}</text>
      <text class="cell b" x={x + PIECE_LIST.down} {y} text-anchor="end">{l.row.at.down}</text>
    {/if}
    {#if far}<text class="figure" x={x + w} y={y + 0.2} text-anchor="end">{l.row.along}</text>
    {:else if l.row.along}<text class="note" x={x + w} y={y + (n - 1) * FIT_ROW.line} text-anchor="end">{l.row.along}</text>{/if}
    <line class="rule light" x1={x} y1={l.y + l.tall} x2={x + w} y2={l.y + l.tall} />
  {/each}
{/snippet}

<!-- Which edge is at the panel's front (v0.9 E172): a heavy line along it, the word inside. -->
{#snippet frontAt(front: NonNullable<PackPage["front"]>, x: number, y: number, w: number, h: number)}
  {@const up = front === "left" || front === "right"}
  {@const b = frontBox(front, w, h)}
  <line class="frontline" x1={front === "right" ? x + w : x} y1={front === "bottom" ? y + h : y} x2={front === "left" ? x : x + w} y2={front === "top" ? y : y + h} />
  <text class="frontword" x={x + b.x + b.w / 2} y={y + b.y + b.h / 2} text-anchor="middle" dominant-baseline="central" transform={up ? `rotate(-90 ${x + b.x + b.w / 2} ${y + b.y + b.h / 2})` : undefined}>FRONT</text>
{/snippet}
<!-- Which edge is its top (v0.9 E930): the word inside it. -->
{#snippet topAt(b: { x: number; y: number; w: number; h: number } | undefined, x: number, y: number)}
  {#if b}<text class="frontword" x={x + b.x + b.w / 2} y={y + b.y + b.h / 2} text-anchor="middle" dominant-baseline="central">TOP</text>{/if}
{/snippet}

{#if front}
  <!-- The front page (v0.9 E160): what's being built, before any step of it. -->
  <svg class="sheet" xmlns="http://www.w3.org/2000/svg" width="{PLATES_PAGE.w}mm" height="{PLATES_PAGE.h}mm" viewBox="0 0 {PLATES_PAGE.w} {PLATES_PAGE.h}">
    <rect class="border" x="5" y="5" width={PLATES_PAGE.w - 10} height={PLATES_PAGE.h - 10} />
    <ExportHead {project} title="The finished panel" sub="Build pack · page 1 of {pages.length + front}" width={PLATES_PAGE.w} />
    {#each shots.slice(0, SHOTS.length) as src, i (i)}
      {@const s = SHOTS[i]!}
      <image href={src} x={s.x} y={PLATES_TOP} width={s.w} height={PLATES_BOTTOM - PLATES_TOP - 12} preserveAspectRatio="xMidYMid meet" />
      <text class="cell b" x={s.x + s.w / 2} y={PLATES_BOTTOM - 6} text-anchor="middle">{s.says}</text>
    {/each}
  </svg>
{/if}
{#each pages as pg, n (n)}
  {@const f = frame(pg)}
  <svg class="sheet" xmlns="http://www.w3.org/2000/svg" width="{PLATES_PAGE.w}mm" height="{PLATES_PAGE.h}mm" viewBox="0 0 {PLATES_PAGE.w} {PLATES_PAGE.h}">
    <rect class="border" x="5" y="5" width={PLATES_PAGE.w - 10} height={PLATES_PAGE.h - 10} />
    <!-- The head (v0.8 E385): the step and its stage, the build pack and where it is, the set's details at the right. -->
    <!-- *Initial when done* in its top right corner on every page a builder works through (v0.9 E578). -->
    <ExportHead {project} title={pg.step ? `Step ${pg.step} · ${headOf(pg)}` : headOf(pg)} sub="Build pack{pg.of ? ` · ${pg.of}` : ''} · page {n + 1 + front} of {pages.length + front}" width={PLATES_PAGE.w} initial={!!pg.step || !!pg.inventory} />

    {#if pg.inventory}
      <!-- *Build inventory* (v0.9 E235): how many first, and a box to tick: a piece by its number as it's cut, a fixing or a
           part as it's got. -->
      {#each pg.inventory as l, i (i)}
        {#if l.t === "title"}<text class="ttitle" x={INV.x} y={l.y}>{l.text}</text>
        {:else if l.t === "head"}
          {#each l.cells as [x, c] (c)}<text class="cell b" {x} y={l.y}>{c}</text>{/each}
          <line class="rule" x1={INV.x} y1={l.y + 1.2} x2={INV.r} y2={l.y + 1.2} />
        {:else if l.t === "cut"}
          {#if l.section}<text class="cell b" x={INV.x} y={l.y}>{l.section}</text>{/if}
          <text class="many" x={INV.long.n} y={l.y} text-anchor="end">{l.n} ×</text>
          <text class="many" x={INV.long.at} y={l.y}>{l.long} mm</text>
          {#each l.pieces as line, k (k)}{#each line as no, j (no)}
            <rect class="tick" x={INV.piece.x + j * INV.piece.step} y={l.y + k * 5 - 2.6} width="3" height="3" />
            <text class="cell" x={INV.piece.x + 4 + j * INV.piece.step} y={l.y + k * 5 - 0.2}>{no}</text>
          {/each}{/each}
        {:else if l.t === "total"}<text class="note" x={INV.long.at} y={l.y}>{l.text}</text>
        {:else if l.t === "rule"}<line class="rule light" x1={INV.x} y1={l.y} x2={INV.r} y2={l.y} />
        {:else}
          <rect class="tick" x={INV.x} y={l.y - 2.4} width="3" height="3" />
          <text class="cell b" x={INV.got.n} y={l.y} text-anchor="end">{l.n}</text>
          <text class="cell b" x={INV.got.by} y={l.y}>×</text>
          {#each l.what as w, n (n)}<text class="cell" x={INV.got.what} y={l.y + n * LINE}>{w}</text>{/each}
          {#each l.b as w, n (n)}<text class="cell" class:quiet={l.quiet} x={INV.got.b} y={l.y + n * LINE}>{w}</text>{/each}
          {#each l.c as w, n (n)}<text class="cell" x={INV.got.c} y={l.y + n * LINE}>{w}</text>{/each}
        {/if}
      {/each}
    {:else if pg.legend}
      <!-- The legend: the marks and the abbreviations (v0.9 E173, E234), at the pack's front. -->
      {@const words = packLegend(project)}
      <!-- Every one of them above the page's foot, however many there come to be. -->
      {@const step = Math.min(8.2, (198 - PLATES_TOP - 10) / (Math.max(words.marks.length, words.forms.length) - 1))}
      <text class="ttitle" x="10" y={PLATES_TOP + LINE * 0.6}>Marks</text>
      {#each words.marks as g, i (g)}
        {@const y = PLATES_TOP + 10 + i * step}
        {@render glyph(g, 15, y - 0.9)}
        {#each cellLines(PACK_MARKS[g][1], 112) as ln, n (n)}<text class="cell" x="24" y={y + n * LINE}>{ln}</text>{/each}
      {/each}
      <text class="ttitle" x="152" y={PLATES_TOP + LINE * 0.6}>Abbreviations</text>
      {#each words.forms as s, i (s.short)}
        {@const y = PLATES_TOP + 10 + i * step}
        <text class="cell b" x="152" {y}>{s.short}</text>
        {#each cellLines(s.says.replace(/\*/g, ""), 108) as ln, n (n)}<text class="cell" x="176" y={y + n * LINE}>{ln}</text>{/each}
      {/each}
    {:else if pg.area && (pg.drawn || pg.fitRuns)}
      <!-- Rail and trunking, and what's screwed down (v0.9 E242): marked out by a centre line each, past both its ends with
           a tick where it starts and stops, and an outline by its corners; then fitted, in the order they butt up. Each in
           a row of its own at the left, the piece at the right with the same numbers on it. -->
      {@const wf = wideFrame(pg.area, footOf(pg), pg.drawn && pg.datum)}
      {@const key = pageKey(pg)}
      {@const R = PACK_ROW.row}
      {@const top = PLATES_TOP}
      <!-- What's written on it first is its first table's first line (v0.9 E930). -->
      {@const over = pg.first ? 1 : 0}
      {@const nLines = pg.lines?.length ? pg.lines.length + over : 0}
      {@const nOut = pg.outlines?.length ? pg.outlines.length + (nLines ? 0 : over) : 0}
      {@const yOut = top + (nLines ? PACK_ROW.head + nLines * R + PACK_ROW.gap : 0)}
      {@const yList = yOut + (nOut ? PACK_ROW.head + nOut * R + PACK_ROW.gap : 0)}
      {#if nLines}
        {@render tableHead(pg.say ?? "", top, [[0, "Done"], [9.5, "No."], [18, "What"], [64, "Centre line, mm"], [98, "From and to, mm"]])}
        {#each pg.lines ?? [] as l, i (l.id)}
          {@const y = top + PACK_ROW.head + (i + over) * R}
          {@render rowAt(y, l.no)}
          <text class="cell" x={WIDE.x + 18} {y}>{l.what}</text>
          <text class="figure" x={WIDE.x + 73} {y} text-anchor="end">{l.at}</text>
          <text class="cell" x={WIDE.x + 74} {y}>({l.check})</text>
          <text class="cell" x={WIDE.x + 84.5} {y}>{l.up ? "across" : "down"}</text>
          <text class="figure" x={WIDE.x + 117} {y} text-anchor="end">{l.from} to {l.to}</text>
          <text class="cell" x={WIDE.x + 118.2} {y}>{l.up ? "down" : "across"}</text>
        {/each}
      {/if}
      {#if nOut}
        {@render tableHead("Mark the outline of these: hold each to its corners, and mark through its own holes", yOut, [[0, "Done"], [9.5, "What"], [52, "Size, mm"], [74, "Across, mm"], [102, "Down, mm"]], pg.datum === "right")}
        {#each pg.outlines ?? [] as o, i (o.id)}
          {@const y = yOut + PACK_ROW.head + (i + (nLines ? 0 : over)) * R}
          {@const words = wrapWords(o.what, 41)}
          {@render rowAt(y)}
          {#each words.slice(0, 2) as w, n (n)}<text class="cell" x={WIDE.x + 9.5} y={y + (n - (Math.min(2, words.length) - 1) / 2) * 2.7}>{n === 1 && words.length > 2 ? `${w}…` : w}</text>{/each}
          <text class="cell" x={WIDE.x + 52} {y}>{o.size}</text>
          <text class="cell" x={WIDE.x + 74} {y}><tspan class="figure">{o.across[0]} to {o.across[1]}</tspan> ({o.acrossCheck})</text>
          <text class="cell" x={WIDE.x + 102} {y}><tspan class="figure">{o.down[0]} to {o.down[1]}</tspan> ({o.downCheck})</text>
        {/each}
      {/if}
      {#if pg.first && pg.drawn}
        {@render rowAt(top + PACK_ROW.head)}
        <text class="cell b" x={WIDE.x + 9.5} y={top + PACK_ROW.head}>{writeFirst(pg.first)}</text>
      {/if}
      {#if pg.list?.length}
        {@render tableHead("Mark these", yList, [[0, "Done"], [9.5, "Mark"], [18, "Across, mm"], [42, "Down, mm"], [66, "For"]], pg.datum === "right")}
        {#each pg.list as r, i (i)}
          {@const y = yList + PACK_ROW.head + pg.list.slice(0, i).reduce((n, q) => n + R + (q.lines.length - 1) * PACK_ROW.line, 0)}
          {@render rowAt(y, undefined, (r.lines.length - 1) * PACK_ROW.line)}
          {#each r.lines as l, n (n)}
            {#if l.letter}<text class="cell letter" x={WIDE.x + 9.5} y={y + n * PACK_ROW.line}>{l.letter}</text>{/if}
            {#if l.across}<text class="cell" x={WIDE.x + 18} y={y + n * PACK_ROW.line}>{l.across}</text>{/if}
            {#if l.down}<text class="cell" x={WIDE.x + 42} y={y + n * PACK_ROW.line}>{l.down}</text>{/if}
            <text class="cell" x={WIDE.x + 66} y={y + n * PACK_ROW.line}>{l.what}</text>
          {/each}
        {/each}
      {/if}
      {#if pg.rows.length}
        <!-- No count of its fixings (v0.9 E342): how many and where are the builder's. -->
        {@render tableHead(pg.say ?? "", top, [[0, "Done"], [9.5, "No."], [18, "What"], [66, "Length"], [84, "Butts up to"]])}
        {#each pg.rows as r, i (r.no)}
          {@const y = top + PACK_ROW.head + i * R}
          {@render rowAt(y, r.no)}
          <text class="cell" x={WIDE.x + 18} {y}>{r.what}</text>
          <text class="cell" x={WIDE.x + 66} {y}>{r.size}</text>
          <text class="cell" x={WIDE.x + 84} {y}>{r.butts ?? ""}</text>
        {/each}
        {#each wrapWords(pg.foot ?? "", WIDE.w, 2.2) as w, n (n)}<text class="note" x={WIDE.x} y={top + PACK_ROW.head + pg.rows.length * R + n * 3}>{w}</text>{/each}
      {/if}

      {#if pg.where}{@render whereBox(pg.where, WIDE.side, top + 12)}{/if}
      {@render legendAt(key, WIDE.side, top + 12 + PACK_WHERE.h + PACK_WHERE.head + 8)}

      <!-- The piece. -->
      <path class="area" d={platePath(wf.x, wf.y, pg.area.w * wf.k, pg.area.h * wf.k, pg.area.cut, undefined, wf.k)} />
      {#if pg.front}{@render frontAt(pg.front, wf.x, wf.y, pg.area.w * wf.k, pg.area.h * wf.k)}{/if}
      {@render topAt(topBox(pg, pg.area.w * wf.k, [...(pg.drawn ? [...pg.drawn.lines, ...pg.drawn.outlines].map((q) => boxOn(q.box, wf.k)) : pg.items.map((it) => boxOn(it, wf.k)))]), wf.x, wf.y)}
      {#if pg.drawn}
        {@const mine = new Set((pg.lines ?? []).map((l) => l.id))}
        {@const nos = runNumbers(pg.drawn.lines, wf.k)}
        {#each [...pg.drawn.lines, ...pg.drawn.outlines] as q (q.id)}
          {@const b = boxAt(q.box, wf)}
          <rect class="faint" x={b.x} y={b.y} width={b.w} height={b.h} />
        {/each}
        {#each pg.drawn.outlines as o (o.id)}
          {@const b = boxAt(o.box, wf)}
          {@const c = Math.min(4, b.w * 0.3, b.h * 0.3)}
          <g class="cline" class:light={!(pg.outlines ?? []).includes(o)}>
            {#each [[b.x, b.y, 1, 1], [b.x + b.w, b.y, -1, 1], [b.x, b.y + b.h, 1, -1], [b.x + b.w, b.y + b.h, -1, -1]] as const as [x, y, sx, sy], i (i)}<polyline points="{x + sx * c},{y} {x},{y} {x},{y + sy * c}" />{/each}
          </g>
          {#each o.fixings ?? [] as q, i (i)}<circle class="faint" cx={wf.x + q[0] * wf.k} cy={wf.y + q[1] * wf.k} r="0.8" />{/each}
          <!-- Its name, but where a mark's at its middle, which the list names. -->
          {#if (b.w > 8 || b.h > 8) && !(pg.marks ?? []).some((m) => Math.hypot(m.x - o.box.x - o.box.w / 2, m.y - o.box.y - o.box.h / 2) * wf.k < 5)}
            {@const up = b.h > b.w * 1.4}
            {@const name = clip(o.what.split(" · ")[0]!, Math.max(b.w, b.h) - 1, 2)}
            <text class="partname" x={b.x + b.w / 2} y={b.y + b.h / 2 + 0.74} font-size="2" text-anchor="middle" transform={up ? `rotate(-90 ${b.x + b.w / 2} ${b.y + b.h / 2})` : undefined}>{name}</text>
          {/if}
        {/each}
        {#each pg.drawn.lines as l (l.id)}
          {@const b = boxAt(l.box, wf)}
          {@const light = !mine.has(l.id)}
          <g class="cline" class:light>
            {#if l.up}
              {@const x = b.x + b.w / 2}
              <line x1={x} y1={b.y - 2} x2={x} y2={b.y + b.h + 2} />
              {#each [b.y, b.y + b.h] as y, i (i)}<line class="tickend" x1={x - 1.7} y1={y} x2={x + 1.7} y2={y} />{/each}
            {:else}
              {@const y = b.y + b.h / 2}
              <line x1={b.x - 2} y1={y} x2={b.x + b.w + 2} y2={y} />
              {#each [b.x, b.x + b.w] as x, i (i)}<line class="tickend" x1={x} y1={y - 1.7} x2={x} y2={y + 1.7} />{/each}
            {/if}
          </g>
        {/each}
        {#each pg.marks ?? [] as m, i (i)}
          <g class="mark" transform="translate({wf.x + m.x * wf.k} {wf.y + m.y * wf.k})">
            {#if m.kind === "rect"}<rect class="dash" x="0" y="0" width={m.w! * wf.k} height={m.h! * wf.k} />
            {:else if m.kind === "oval"}{@const r = Math.min(m.w!, m.h!) * wf.k / 2}<rect class="dash" x="0" y="0" width={m.w! * wf.k} height={m.h! * wf.k} rx={r} ry={r} />
            {:else if m.kind === "unset"}<line x1="-2" y1="-2" x2="2" y2="2" /><line x1="-2" y1="2" x2="2" y2="-2" />
            {:else}{@const r = m.kind === "shaft" ? 1.6 : Math.max(0.5, ((m.d ?? 2) / 2) * wf.k)}<circle {r} /><line x1={-r - 0.8} y1="0" x2={r + 0.8} y2="0" /><line x1="0" y1={-r - 0.8} x2="0" y2={r + 0.8} />{/if}
          </g>
        {/each}
        {#each pg.drawn.lines as l (l.id)}
          {@const q = nos.get(l.no)!}
          {@render numberAt(q, wf, l.no, !mine.has(l.id))}
        {/each}
        {#if pg.marks?.length}
          {#each placeLetters(pg.marks, wf.k, { x: 0, y: 0, w: pg.area.w, h: pg.area.h }, []) as l (l.letter)}
            {#if l.to}<line class="lead" x1={wf.x + l.at[0]} y1={wf.y + l.at[1]} x2={wf.x + l.to[0]} y2={wf.y + l.to[1]} />{/if}
            <text class="letter onplate" x={wf.x + l.at[0]} y={wf.y + l.at[1] + LETTER_T * 0.37} text-anchor="middle" font-size={LETTER_T}>{l.letter}</text>
          {/each}
        {/if}
        {@const right = pg.datum === "right"}
        {@render datumOf(right ? wf.x + pg.area.w * wf.k : wf.x, wf.y, right, pg.area.w * wf.k, pg.area.h * wf.k)}
        {#if pg.area.cut}<text class="note" x={WIDE.r} y={wf.y + pg.area.h * wf.k + 3.4} text-anchor="end">Measured from its top and left edges, not from its cut corner</text>{/if}
      {:else}
        {@const runs = pg.items.filter((it) => it.heavy)}
        {@const nos = runNumbers(runs.map((it) => ({ no: it.no!, up: it.h > it.w, box: it })), wf.k)}
        {#each pg.items.filter((it) => !it.heavy) as it (it.id)}
          {@const b = boxAt(it, wf)}
          <rect class={it.next === undefined ? "faint" : "run next"} x={b.x} y={b.y} width={b.w} height={b.h} />
          {#if it.next && (b.w > 8 || b.h > 8)}
            {@const up = b.h > b.w * 1.4}
            <text class="partname light" x={b.x + b.w / 2} y={b.y + b.h / 2 + 0.74} font-size="2" text-anchor="middle" transform={up ? `rotate(-90 ${b.x + b.w / 2} ${b.y + b.h / 2})` : undefined}>{clip(it.next, Math.max(b.w, b.h) - 1, 2)}</text>
          {/if}
        {/each}
        {#each runs as it (it.id)}
          {@const b = boxAt(it, wf)}
          <rect class="run {it.kind}" x={b.x} y={b.y} width={b.w} height={b.h} />
        {/each}
        {#each runs as it (it.id)}
          {@const q = nos.get(it.no!)!}
          {@render numberAt(q, wf, it.no!, false)}
        {/each}
      {/if}
    {:else if pg.fit && pg.area}
      <!-- A door, or any piece with label plates or cut-outs, fitted whole (v0.9 E905): its lines at the left, and the piece
           at the right as large as they leave it, each thing where it goes, by its letter, a lamp in its colour. -->
      {@const L = PIECE_LIST}
      {@const col2 = PACK_LIST.x + PACK_LIST.w + PACK_LIST.gap}
      {@const two = pg.fit.lines.some((q) => q.col === 1)}
      {@const right = pg.datum === "right"}
      <!-- Round it, its datum's word and corner, and the figures of a plate that's stuck on (ruled 1 Jan 2027, 20:09). -->
      {@const mf = plainFrame(pg.area, two ? col2 + PACK_LIST.w + 4 : col2 + PACK_WHERE.w + 10, round(pg))}
      {@const X = (x: number) => mf.x + x * mf.k}
      {@const Y = (y: number) => mf.y + y * mf.k}
      <text class="cell b say" x={PACK_LIST.x} y={PLATES_TOP}>{pg.say}</text>
      {#if pg.fit.held}<text class="cell todo" x={PACK_LIST.x + L.w} y={PLATES_TOP} text-anchor="end">{pg.fit.held}</text>{/if}
      <!-- Its heading over both its columns (v0.9 E905, ruled 19:53). -->
      {#each two ? [[PACK_LIST.x, L.top], [col2, L.second]] : [[PACK_LIST.x, L.top]] as const as [x, y] (x)}
        {#each [[0, "Done"], [L.mark + 0.8, "Mark"], [L.what + 1.4, "What, and what it says"]] as const as [dx, w] (w)}<text class="cell b" x={x + dx} y={y - 1.2}>{w}</text>{/each}
        {#each [[L.across - 3.3, "Across, mm"], [L.down - 2.2, "Down, mm"]] as const as [dx, w] (w)}{@render headOfCol(w, x + dx - textWidth(w, T), y - 1.2, right)}{/each}
        <line class="rule" x1={x} y1={y} x2={x + L.w} y2={y} />
      {/each}
      {@render fitList(pg.fit.lines, [PACK_LIST.x, col2], L, L.w, true)}
      {#if pg.where}{@render whereBox(pg.where, col2, PLATES_TOP)}{/if}
      <!-- Its key, then what's said at its foot: beside *Where you are*, or under it where the list is one column. -->
      {@const side = two ? { x: col2 + PACK_WHERE.w + 6, y: PLATES_TOP } : { x: col2, y: PLATES_TOP + PACK_WHERE.h + PACK_WHERE.head + 9 }}
      {@const key = sideKey(pageKey(pg), L.w - PACK_WHERE.w - 6)}
      <text class="cell b" x={side.x} y={side.y}>Legend</text>
      {#each key.rows as q, i (i)}
        {#if q.g}{@render glyph(q.g, side.x + 2.6, side.y + q.y - 0.9)}{:else}<text class="cell b" x={side.x} y={side.y + q.y}>{q.short}</text>{/if}
        {#each q.lines as w, n (n)}<text class="cell" x={side.x + SIDE_KEY.words} y={side.y + q.y + n * SIDE_KEY.line}>{w}</text>{/each}
      {/each}
      {#each wrapWords(pg.fit.foot ?? "", L.w - PACK_WHERE.w - 6) as w, n (n)}<text class="cell todo" x={side.x} y={side.y + key.tall + 1 + n * SIDE_KEY.line}>{w}</text>{/each}
      {#if pg.runs}{@render figures(pg.runs, mf, pg.area)}{/if}
      <path class="area" d={platePath(mf.x, mf.y, pg.area.w * mf.k, pg.area.h * mf.k, pg.area.cut, undefined, mf.k)} />
      {#if pg.front}{@render frontAt(pg.front, mf.x, mf.y, pg.area.w * mf.k, pg.area.h * mf.k)}{/if}
      {@render datumOf(right ? X(pg.area.w) : mf.x, mf.y, right, pg.area.w * mf.k, pg.area.h * mf.k)}
      {@const top = topBox(pg, pg.area.w * mf.k, pg.items.map((it) => boxOn(it, mf.k)))}
      <!-- What's on it already first, and its plates, so what goes through a plate is over it. -->
      {#each [...pg.items].sort((a, b) => Number(a.heavy) - Number(b.heavy) || Number(b.kind === "label") - Number(a.kind === "label")) as it (it.id)}
        {@const [cx, cy] = [X(it.x + it.w / 2), Y(it.y + it.h / 2)]}
        {@const r = lensR(it, mf.k)}
        {#if it.heavy && it.look}
          <circle class="lens" {cx} {cy} {r} style:fill={it.look === "lamp" ? LAYOUT_COLOURS.lit(it.colour) : undefined} />
          {#if it.look === "button"}<circle class="lens" {cx} {cy} r={r * 0.6} />{:else if it.look === "selector"}<line class="knob" x1={cx} y1={cy - r * 0.8} x2={cx} y2={cy + r * 0.8} />{/if}
        {:else if it.kind === "cutout" && it.d}
          <circle class="item heavy" {cx} {cy} r={Math.max(0.8, (it.d / 2) * mf.k)} stroke-width="0.3" />
        {:else}
          <rect class={it.next === undefined ? "item" : "run next"} class:heavy={it.heavy} class:rail={it.kind === "rail"} class:trunking={it.kind === "trunking"} x={X(it.x)} y={Y(it.y)} width={it.w * mf.k} height={it.h * mf.k} rx={it.oval ? (Math.min(it.w, it.h) / 2) * mf.k : 0} stroke-width={it.heavy ? 0.3 : 0.15} stroke-dasharray={it.stuck ? "1.6 1" : undefined} />
          {#each it.holes ?? [] as h, i (i)}<circle class="item heavy" cx={X(h[0])} cy={Y(h[1])} r="0.5" stroke-width="0.2" />{/each}
        {/if}
      {/each}
      <!-- Each letter in its plate or its part, or by it, clear of a plate's own fixings. -->
      {@const named = pg.items.filter((it) => it.mark).map((it): PackMark => (it.look || it.d ? { kind: "hole", x: it.x + it.w / 2, y: it.y + it.h / 2, d: it.look ? (2 * lensR(it, mf.k) + 0.4) / mf.k : it.d!, letter: it.mark! } : { kind: "rect", x: it.x, y: it.y, w: it.w, h: it.h, letter: it.mark! }))}
      {@const fixings = pg.items.flatMap((it) => it.holes ?? []).map((h) => ({ x: h[0] * mf.k - 0.6, y: h[1] * mf.k - 0.6, w: 1.2, h: 1.2 }))}
      {#each placeLetters(named, mf.k, { x: 0, y: 0, w: pg.area.w, h: pg.area.h }, [...fixings, ...(top ? [top] : []), ...(pg.front ? [frontBox(pg.front, pg.area.w * mf.k, pg.area.h * mf.k)] : [])]) as l, i (i)}
        {#if l.to}<line class="lead" x1={mf.x + l.at[0]} y1={mf.y + l.at[1]} x2={mf.x + l.to[0]} y2={mf.y + l.to[1]} />{/if}
        <text class="letter onplate" x={mf.x + l.at[0]} y={mf.y + l.at[1] + LETTER_T * 0.37} text-anchor="middle" font-size={LETTER_T}>{l.letter}</text>
      {/each}
      {@render topAt(top, mf.x, mf.y)}
    {:else if pg.drill && pg.area}
      <!-- Drilled and cut (v0.9 E906): its holes a size at a time, a box a hole by the letter it was marked out with, then its
           cut-outs; the piece at the right, as large as the page has room for, every one with its letter. -->
      {@const L = DRILL_LIST}
      {@const right = pg.datum === "right"}
      {@const mf = plainFrame(pg.area, L.x + L.w + 5, round(pg))}
      {@const X = (x: number) => mf.x + x * mf.k}
      {@const Y = (y: number) => mf.y + y * mf.k}
      {@const heavy = (pg.marks ?? []).filter((m) => m.heavy)}
      <text class="cell b say" x={L.x} y={PLATES_TOP}>{pg.drill.some((g) => g.rows[0]!.each[0]!.says === undefined) ? "A size at a time, each by the letter it was marked with" : "Each by the letter it was marked with"}</text>
      {#each pg.drill as g, i (i)}
        <text class="many" x={L.x} y={g.y}>{g.what}</text>
        {#if g.rows[0]!.each[0]!.across !== undefined}{#each ["Across, mm", "Down, mm"] as w, j (w)}{@render headOfCol(w, L.x + L.at[j]!, g.y, right)}{/each}{/if}
        {#each g.rows as r, j (j)}
          {#each r.each as e (e.letter)}
            <rect class="tick" x={e.x + 1} y={r.y - LIST_ROW.box / 2} width={LIST_ROW.box} height={LIST_ROW.box} />
            <text class="cell letter" x={e.x + 5} y={r.y + 0.9}>{e.letter}</text>
            {#if e.says}<text class="cell" x={e.x + 12} y={r.y + 0.9}>{e.says}</text>{/if}
            {#if e.across !== undefined}<text class="cell b" x={L.x + L.at[0]} y={r.y + 0.9}>{e.across}</text><text class="cell b" x={L.x + L.at[1]} y={r.y + 0.9}>{e.down}</text>{/if}
          {/each}
        {/each}
        <line class="rule light" x1={L.x} y1={g.foot} x2={L.x + L.w} y2={g.foot} />
      {/each}
      {#if pg.where}{@render whereBox(pg.where, L.x, footOf(pg) - PACK_WHERE.h - PACK_WHERE.head + 2)}{/if}
      {@render keyAt(pageKey(pg), L.x + PACK_WHERE.w + 8, footOf(pg))}
      {#if pg.runs}{@render figures(pg.runs, mf, pg.area)}{/if}
      <path class="area" d={platePath(mf.x, mf.y, pg.area.w * mf.k, pg.area.h * mf.k, pg.area.cut, undefined, mf.k)} />
      {#if pg.front}{@render frontAt(pg.front, mf.x, mf.y, pg.area.w * mf.k, pg.area.h * mf.k)}{/if}
      {@const top = topBox(pg, pg.area.w * mf.k, (pg.marks ?? []).map((m) => ((b) => ({ x: m.x * mf.k + b.x, y: m.y * mf.k + b.y, w: b.w, h: b.h }))(markBox(m, mf.k))))}
      {@render topAt(top, mf.x, mf.y)}
      {#if pg.datum}{@render datumOf(right ? X(pg.area.w) : mf.x, mf.y, right, pg.area.w * mf.k, pg.area.h * mf.k)}{/if}
      {#each pg.marks ?? [] as m, i (i)}
        {@const [cx, cy] = [X(m.x), Y(m.y)]}
        <g class="mark" class:light={!m.heavy}>
          {#if m.kind === "hole"}
            {@const r = Math.max(0.5, ((m.d ?? 2) / 2) * mf.k)}
            {@const arm = Math.max(1.1, r + 0.4)}
            <circle {cx} {cy} {r} /><line x1={cx - arm} y1={cy} x2={cx + arm} y2={cy} /><line x1={cx} y1={cy - arm} x2={cx} y2={cy + arm} />
          {:else if m.kind === "rect" || m.kind === "oval"}
            <rect class="dash" x={cx} y={cy} width={m.w! * mf.k} height={m.h! * mf.k} rx={m.kind === "oval" ? (Math.min(m.w!, m.h!) * mf.k) / 2 : 0} />
          {:else}<line x1={cx - 2} y1={cy - 2} x2={cx + 2} y2={cy + 2} /><line x1={cx - 2} y1={cy + 2} x2={cx + 2} y2={cy - 2} />{/if}
        </g>
      {/each}
      {#each placeLetters(oddSizes(heavy), mf.k, { x: 0, y: 0, w: pg.area.w, h: pg.area.h }, [...(top ? [top] : []), ...(pg.front ? [frontBox(pg.front, pg.area.w * mf.k, pg.area.h * mf.k)] : [])]) as l (l.letter)}
        {#if l.to}<line class="lead" x1={mf.x + l.at[0]} y1={mf.y + l.at[1]} x2={mf.x + l.to[0]} y2={mf.y + l.to[1]} />{/if}
        <text class="letter onplate" x={mf.x + l.at[0]} y={mf.y + l.at[1] + LETTER_T * 0.37} text-anchor="middle" font-size={LETTER_T}>{l.letter}</text>
      {/each}
    {:else if pg.marks && pg.area}
      <!-- Marked out (v0.9 E10, E171): the piece at the right, each mark with its letter; the list of them
           at its left, each across and down from the datum; round the edge, the figures from the datum alone. -->
      {@const mf = markFrame(pg)}
      {@const v = mf.view}
      {@const right = pg.datum === "right"}
      {@const X = (x: number) => mf.x + (x - v.x) * mf.k}
      {@const Y = (y: number) => mf.y + (y - v.y) * mf.k}
      {@const key = pageKey(pg)}
      {@const list = listColumns(pg.list ?? [], keyLen(key), footOf(pg))}
      {@const col2 = PACK_LIST.x + PACK_LIST.w + PACK_LIST.gap}
      <text class="cell b" x={PACK_LIST.x} y={PLATES_TOP}>Mark these</text>
      {@render listAt(list.cols[0], PACK_LIST.x, PLATES_TOP, right)}
      {#if pg.where}{@render whereBox(pg.where, col2, PLATES_TOP)}{/if}
      {#if list.cols[1].length}{@render listAt(list.cols[1], col2, listRoom(keyLen(key)).secondTop, right)}{/if}
      {@render keyAt(key, list.keyIn ? col2 : PACK_LIST.x, footOf(pg))}
      {#each rules(pg, mf) as l, i (i)}<line class="guide" x1={l.x1} y1={l.y1} x2={l.x2} y2={l.y2} />{/each}
      <path class="area" class:part={!!pg.view} d={platePath(mf.x, mf.y, v.w * mf.k, v.h * mf.k, pg.area.cut, cornersIn(pg.area.w, pg.area.h, v), mf.k)} />
      {#if pg.front}{@render frontAt(pg.front, mf.x, mf.y, v.w * mf.k, v.h * mf.k)}{/if}
      <!-- The datum: the piece's top left (inside the door, its top right as seen from inside), where this part has it. -->
      {#if v.y < 0.5 && (right ? v.x + v.w > pg.area.w - 0.5 : v.x < 0.5)}
        {@render datumOf(right ? X(pg.area.w) : mf.x, mf.y, right, v.w * mf.k, v.h * mf.k)}
      {/if}
      {@render edges(mf.across, mf.down, mf, (r) => r.text)}
      {@const top = topBox(pg, v.w * mf.k, pg.marks.map((m) => ((b) => ({ x: (m.x - v.x) * mf.k + b.x, y: (m.y - v.y) * mf.k + b.y, w: b.w, h: b.h }))(markBox(m, mf.k))))}
      {@render topAt(top, mf.x, mf.y)}
      {#each pg.marks as m, i (i)}
        {@const cx = X(m.x)}
        {@const cy = Y(m.y)}
        <!-- A mark made on an earlier pass (v0.9 E20): greyed, its figures on its own pass. -->
        <g class="mark" class:light={m.done} class:done={m.done}>
          {#if m.kind === "hole"}
            <circle cx={cx} cy={cy} r={Math.max(0.5, (m.d ?? 2) / 2 * mf.k)} />
            <line x1={cx - 1.2} y1={cy} x2={cx + 1.2} y2={cy} /><line x1={cx} y1={cy - 1.2} x2={cx} y2={cy + 1.2} />
          {:else if m.kind === "corner"}
            {@const s = m.corner === "tl" ? 1 : -1}
            <polyline points="{cx + s * 3},{cy} {cx},{cy} {cx},{cy + s * 3}" />
          {:else if m.kind === "shaft"}
            <circle cx={cx} cy={cy} r="1.6" />
            <line x1={cx - 2.4} y1={cy} x2={cx + 2.4} y2={cy} /><line x1={cx} y1={cy - 2.4} x2={cx} y2={cy + 2.4} />
          {:else if m.kind === "rect"}
            {#if m.face}<rect class="face" x={X(m.face.x)} y={Y(m.face.y)} width={m.face.w * mf.k} height={m.face.h * mf.k} />{/if}
            <rect class="dash" x={cx} y={cy} width={m.w! * mf.k} height={m.h! * mf.k} />
          {:else if m.kind === "oval"}
            <!-- An oval (v0.9 E279): its outline, its ends round, and a cross at each end's centre, which it's marked by. -->
            {@const r = (Math.min(m.w!, m.h!) * mf.k) / 2}
            <rect class="dash" x={cx} y={cy} width={m.w! * mf.k} height={m.h! * mf.k} rx={r} ry={r} />
            {#each ovalCentres(m) as [ex, ey], j (j)}<line x1={X(ex) - 1.2} y1={Y(ey)} x2={X(ex) + 1.2} y2={Y(ey)} /><line x1={X(ex)} y1={Y(ey) - 1.2} x2={X(ex)} y2={Y(ey) + 1.2} />{/each}
          {:else if m.kind === "unset"}
            <line x1={cx - 2} y1={cy - 2} x2={cx + 2} y2={cy + 2} /><line x1={cx - 2} y1={cy + 2} x2={cx + 2} y2={cy - 2} />
          {/if}
        </g>
      {/each}
      {#each pg.centres ?? [] as c, i (i)}
        <!-- A row at even centres as one (v0.9 E110): its marks joined, the list saying how many and how far apart. -->
        <line class="centres" x1={X(c.x1)} y1={Y(c.y)} x2={X(c.x2)} y2={Y(c.y)} />
      {/each}
      {#each placeLetters(pg.marks, mf.k, v, [...(top ? [top] : []), ...(pg.front ? [frontBox(pg.front, v.w * mf.k, v.h * mf.k)] : [])]) as l (l.letter)}
        {#if l.to}<line class="lead" x1={mf.x + l.at[0]} y1={mf.y + l.at[1]} x2={mf.x + l.to[0]} y2={mf.y + l.to[1]} />{/if}
        <text class="letter onplate" x={mf.x + l.at[0]} y={mf.y + l.at[1] + LETTER_T * 0.37} text-anchor="middle" font-size={LETTER_T}>{l.letter}</text>
      {/each}
    {:else if pg.together}
      <!-- *Put together* (v0.9 E254): what goes into the enclosure and what's bonded to what, a line to tick for each. A
           bond that isn't needed is ticked *N/A*, as one left blank can't be told from one missed. -->
      {@const G = TOGETHER}
      <text class="cell b say" x={G.x} y={PLATES_TOP}>{pg.say}</text>
      {#each [[G.x, "Done"], [G.na, "N/A"], [G.what, "What"], [G.to, "Bonded to"]] as const as [x, c] (c)}<text class="cell b" {x} y={PLATES_TOP + 7}>{c}</text>{/each}
      <line class="rule" x1={G.x} y1={PLATES_TOP + 8.8} x2={G.r} y2={PLATES_TOP + 8.8} />
      {#each pg.together.lines as l, i (i)}
        {#if l.t === "sub"}<text class="cell b" x={G.x} y={l.y}>{l.text}</text>
        {:else if l.t === "foot"}<text class="note" x={G.x} y={l.y}>{l.text}</text>
        {:else}
          {@const more = l.more ?? []}
          <rect class="tick" x={G.x + 1} y={l.y - 2.4} width="3" height="3" />
          {#if l.na}<rect class="tick" x={G.na + 1} y={l.y - 2.4} width="3" height="3" />{/if}
          <text class="cell" x={G.what} y={l.y}>{l.what}</text>
          {#each more as m, n (n)}<text class="cell" x={G.what} y={l.y + (n + 1) * LINE}>{m}</text>{/each}
          {#if l.to}<text class="cell" x={G.to} y={l.y}>{l.to}</text>{/if}
          <line class="rule light" x1={G.x} y1={l.y + 2.4 + more.length * LINE} x2={G.r} y2={l.y + 2.4 + more.length * LINE} />
        {/if}
      {/each}
      {#if pg.together.picture}{@render bonds(pg.together.picture)}{/if}
    {:else if pg.finish}
      <!-- *Finish and sign off* (v0.9 E256): what was ticked at each step's end, checked over, what was built otherwise, and
           who built it and checked it. -->
      {@const F = FINISH}
      {@const rx = F.right.x}
      {@const more = pg.title.endsWith("(continued)")}
      <text class="cell b say" x={F.x} y={PLATES_TOP}>{pg.say}</text>
      {#each pg.finish as l, i (i)}
        {#if l.t === "sub"}<text class="cell b" x={F.x} y={l.y}>{l.text}</text>
        {:else}
          <rect class="tick" x={F.x + 1} y={l.y - 2.4} width="3" height="3" />
          {#each l.words as w, n (n)}<text class="cell" x={F.what} y={l.y + n * LINE}>{w}</text>{/each}
          <line class="rule light" x1={F.x} y1={l.y + (l.words.length - 1) * LINE + 2.3} x2={F.r} y2={l.y + (l.words.length - 1) * LINE + 2.3} />
        {/if}
      {/each}
      {#if !more}
        <text class="cell b" x={rx} y={PLATES_TOP + 7}>Built otherwise than this pack says</text>
        <text class="note" x={rx} y={PLATES_TOP + 11.5}>what, and why: or None</text>
        {#each Array.from({ length: F.lines }) as _, i (i)}<line class="rule light" x1={rx} y1={PLATES_TOP + 22 + i * 8} x2={F.right.r} y2={PLATES_TOP + 22 + i * 8} />{/each}
        {#each ["Built by", "Checked by"] as who, n (who)}
          {@const y = PLATES_TOP + 81 + n * 28}
          <text class="cell b" x={rx} {y}>{who}</text>
          {#each ["Name", "Signed", "Date"] as what, i (what)}
            <line class="rule" x1={rx + F.sign[i]![0]} y1={y + 15} x2={rx + F.sign[i]![0] + F.sign[i]![1]} y2={y + 15} />
            <text class="note" x={rx + F.sign[i]![0]} y={y + 18.5}>{what}</text>
          {/each}
        {/each}
        <rect class="thispack" x={rx} y={PLATES_TOP + 142} width={F.right.r - rx} height="20" />
        <text class="cell b" x={rx + 4} y={PLATES_TOP + 148}>This pack</text>
        <text class="cell" x={rx + 4} y={PLATES_TOP + 153}>{thisPack(exportDetails(project, new Date()))}</text>
        <text class="note" x={rx + 4} y={PLATES_TOP + 158}>A pack from another revision isn't the record for this panel.</text>
      {/if}
    {:else if pg.rail && pg.area}
      <!-- What goes on one rail (v0.9 E238, E241), the whole of it on a page: each part by its number with how far along it
           starts, the plate small beside them with the rail picked out, and the rail itself along the foot, everything on
           it with its label and the same figures. -->
      {@const colW = RAIL_LIST.w}
      {@const xs = [RAIL_PAGE.x, RAIL_PAGE.x + colW + RAIL_LIST.gap]}
      <text class="cell b say" x={RAIL_PAGE.x} y={PLATES_TOP}>{pg.say}</text>
      {#each xs.filter((_, c) => pg.rail!.lines.some((q) => q.col === c)) as x (x)}
        <text class="cell b" {x} y={PLATES_TOP + 5.4}>Done</text>
        <text class="cell b" x={x + RAIL_LIST.mark} y={PLATES_TOP + 5.4} text-anchor="middle">No.</text>
        <text class="cell b" x={x + RAIL_LIST.what} y={PLATES_TOP + 5.4}>What, and what it's for</text>
        {#each ["From the", pg.rail.up ? "top" : "left end"] as w, i (w)}<text class="cell b" x={x + colW} y={PLATES_TOP + 2.5 + i * 2.9} text-anchor="end">{w}</text>{/each}
        <line class="rule" x1={x} y1={PLATES_TOP + 7} x2={x + colW} y2={PLATES_TOP + 7} />
      {/each}
      {@render fitList(pg.rail.lines, xs, RAIL_LIST, colW)}

      {#if pg.where}{@render whereBox(pg.where, RAIL_PAGE.side, RAIL_PAGE.plate.y + 2)}{/if}
      {@const key = pageKey(pg)}
      {@render legendAt(key, RAIL_PAGE.side, RAIL_PAGE.plate.y + 2 + PACK_WHERE.h + PACK_WHERE.head + 8)}
      <!-- The plate, small: its frame, and this rail in blue. -->
      {@const P = RAIL_PAGE.plate}
      {@const k = Math.min(P.w / pg.area.w, P.h / pg.area.h)}
      {@const pf = { x: P.x + P.w - pg.area.w * k, y: P.y, k }}
      {#each pg.items.filter((it) => !it.heavy && (it.kind === "trunking" || it.kind === "rail" || it.kind === "assembly")) as it (it.id)}
        {@const b = boxAt(it, pf)}
        <rect class={it.id === pg.rail.id ? "thisrail" : "frame"} x={b.x} y={b.y} width={b.w} height={b.h} />
        {#if it.id === pg.rail.id}<text class="cell b thisword" x={pf.x - 1.5} y={Math.min(b.y + b.h / 2 + 0.9, pf.y + pg.area.h * k)} text-anchor="end">this rail</text>{/if}
      {/each}
      <path class="area" d={platePath(pf.x, pf.y, pg.area.w * k, pg.area.h * k, pg.area.cut, undefined, k)} />
      {#if pg.front}{@render frontAt(pg.front, pf.x, pf.y, pg.area.w * k, pg.area.h * k)}{/if}

      <!-- The rail, along the foot. -->
      {@const down = pg.rail.down ?? 0}
      {@const R = railDrawn(pg.rail, { ...RAIL_PAGE.foot, y: RAIL_PAGE.foot.y + down })}
      <text class="cell b say" x={RAIL_PAGE.x} y={RAIL_PAGE.foot.title + down}>The rail, as fitted, with its labels{pg.rail.up ? ": turned, its top at the left" : ""}</text>
      <rect class="frame" x={R.rail.x} y={R.rail.y} width={R.rail.w} height={R.rail.h} />
      {#each Array.from({ length: Math.max(0, Math.floor((pg.rail.long - 8) / 25)) }) as _, i (i)}<rect class="slot" x={R.rail.x + (8 + i * 25) * R.k} y={R.rail.y + (17.5 - 3) * R.k} width={18 * R.k} height={6 * R.k} />{/each}
      <line class="lead" x1={R.rail.x} y1={R.rail.y + R.rail.h} x2={R.rail.x} y2={R.low + 2} />
      {#each R.parts as q (q.part.id)}
        {@const light = !q.part.here}
        {#if q.fig}<line class="lead" x1={q.fig.x} y1={q.box.y + q.box.h} x2={q.fig.x} y2={q.fig.y - 2.2} />{/if}
        <rect class="onrail" class:light class:later={q.part.later} x={q.box.x} y={q.box.y} width={q.box.w} height={q.box.h} />
        {#if !light && !q.part.strip && q.part.tag}
          {#each q.second ? [q.tag, q.second] : [q.tag] as t, n (n)}
            <rect class="devlabel" x={t.x - t.w / 2} y={t.y} width={t.w} height={t.h} />
            <text class="devtag" x={t.x} y={t.y + t.h / 2} font-size={RAIL_PAGE.tag} text-anchor="middle" dominant-baseline="central" transform={t.up ? `rotate(-90 ${t.x} ${t.y + t.h / 2})` : undefined}>{q.part.tag}</text>
          {/each}
        {:else if q.part.strip}<text class="cell b" x={q.box.x + q.box.w / 2} y={q.box.y + 3} text-anchor="middle">{q.part.tag}</text>{/if}
        <text class="no" class:light x={q.no.x} y={q.no.y + (q.no.size * CAP_HEIGHT) / 2} font-size={q.no.size} text-anchor="middle" transform={q.no.up ? `rotate(-90 ${q.no.x} ${q.no.y})` : undefined}>{q.part.no}</text>
      {/each}
      {#each R.parts as q (q.part.id)}{#if q.fig}<text class="figure" x={q.fig.x} y={q.fig.y} font-size={RAIL_PAGE.fig} style:font-size="{RAIL_PAGE.fig}px" text-anchor="middle">{q.fig.text}</text>{/if}{/each}
      <text class="note" x={RAIL_PAGE.x} y={R.low + 4.2 + R.levels * 3.3}>0: the rail's {pg.rail.up ? "top" : "left end"}</text>
    {:else if pg.strip && pg.area}
      <!-- A terminal strip built up piece by piece, numbered as it goes (v0.9 E73): the pick list (its first page), the
           whole backplate small under it in the left column, the fitting list at the right (a marker before each
           terminal's clicked on, a jumper straight after the last terminal it joins), the strip across the foot. -->
      {@const st = pg.strip}
      {@const pickRows = st.pick ? st.pick.reduce((a, r) => a + Math.max(1, r.rows.length), 0) : 0}
      {@const pickH = st.pick ? (pickRows + 2.4) * LINE : 0}
      {#if st.pick}
        <!-- By setup (v0.9 E413), a block's colour in its words, as an end plate's (a column of its own before, v0.9 E273);
             each line wrapped onto as many rows as it takes (v0.9 E478). -->
        <text class="b cell" x={STRIP_L.x} y={PLATES_TOP}>Pick list</text>
        {#each st.pick.map((r, i) => ({ r, at: st.pick!.slice(0, i).reduce((a, q) => a + Math.max(1, q.rows.length), 0) })) as q, i (i)}
          <!-- A sub-item set in under its block (v0.9 E575, E579: its markers and end plates). -->
          {@const sx = q.r.sub ? PICK_SUB : 0}
          <text class="cell b" x={STRIP_L.x + sx} y={PLATES_TOP + (q.at + 1.4) * LINE}>{q.r.n} ×</text>
          {#each q.r.rows as row, k (k)}<text class="cell" x={STRIP_L.x + sx + STRIP_PAGE.pickAt} y={PLATES_TOP + (q.at + k + 1.4) * LINE}>{row}</text>{/each}
        {/each}
      {/if}
      <!-- Where it goes, down to the page's foot, as large as its room takes (v0.9 E578): the whole backplate, the strip
           heavy, what's fitted already light; where you are beside it. -->
      {@const ov = overFrame(pg.area, PLATES_TOP + pickH - LINE * 0.4, footOf(pg))}
      <text class="b cell" x={STRIP_L.x} y={ov.top}>Where it goes</text>
      <g transform="translate({ov.x} {ov.y}) scale({ov.k})">
        <path class="area" d={platePath(0, 0, pg.area.w, pg.area.h, pg.area.cut)} style:stroke-width={0.3 / ov.k} />
        {#each pg.items as it (it.id)}
          {#if !(it.kind === "cutout")}
            <rect class="item" class:heavy={it.heavy} class:rail={it.kind === "rail"} class:trunking={it.kind === "trunking"} x={it.x} y={it.y} width={it.w} height={it.h} style:stroke-width={(it.heavy ? 0.4 : 0.15) / ov.k} />
          {/if}
        {/each}
      </g>
      {#if pg.where}{@render whereBox(pg.where, STRIP_L.x + STRIP_L.w - PACK_WHERE.w, ov.top)}{/if}
      <!-- The fitting list in two columns (v0.9 E578), each its box, #, marker and what to do; a step kept whole in a
           column, the column ended short where it won't fit at its foot. -->
      {#each [0, 1].filter((c) => c === 0 || st.lines.some((l) => l.col === 1)) as c (c)}
        {@const x0 = STRIP_PAGE.cols[c]!}
        {#each [["Done", STRIP_C.box - 1], ["#", STRIP_C.no], ["Marker", STRIP_C.marker], ["Do", STRIP_C.text]] as [w, dx] (w)}<text class="cell b" x={x0 + Number(dx)} y={PLATES_TOP + STRIP_PAGE.head}>{w}</text>{/each}
        <line class="rule" x1={x0} y1={PLATES_TOP + STRIP_PAGE.head + 1.3} x2={x0 + STRIP_C.w} y2={PLATES_TOP + STRIP_PAGE.head + 1.3} />
      {/each}
      {#each st.lines as l, i (i)}
        {@const x0 = STRIP_PAGE.cols[l.col]!}
        {@const y = PLATES_TOP + STRIP_PAGE.first + l.at * STRIP_ROW}
        <rect class="tick" x={x0 + STRIP_C.box} y={y - 2.6} width="3" height="3" />
        <text class="cell b" x={x0 + STRIP_C.no} {y}>{l.no}</text>
        {#if l.marker}
          <!-- Its marker in a pill, a dashed outline round it (v0.9 E578): a marker to pick up. -->
          {@const mw = Math.min(STRIP_C.markerW, textWidth(l.marker, MARK_T) + 2)}
          <rect class="pill" x={x0 + STRIP_C.marker - 0.6} y={y - 2.55} width={mw} height="3.4" rx="1.7" ry="1.7" />
          <text class="mark" x={x0 + STRIP_C.marker + 0.4} {y} font-size={MARK_T} style:font-size="{MARK_T}px">{clip(l.marker, STRIP_C.markerW - 1, MARK_T)}</text>
        {/if}
        <!-- Its part in bold black, then what to do with it set in under it, in blue (v0.9 E576), a jumper's red; wrapped by
             the core to its column (v0.9 E478), so nothing's cut short. -->
        {#each l.rows as row, k (k)}<text class="cell" class:b={k < l.partRows} class:todo={k >= l.partRows && !l.jumper} class:jump={l.jumper} x={x0 + STRIP_C.text + (k < l.partRows ? 0 : DO_IN)} y={y + k * STRIP_ROW}>{row}</text>{/each}
      {/each}
      <!-- The strip along the foot, under the two columns: fitted on earlier pages grey, this page's solid, still to come
           outlined. Laid out by the core (v0.9 E571): a third of full size, the next scale down only where it won't fit
           the band's width; its callouts over it (v0.9 E486) and its notes under it (v0.9 E554), its band as tall as they
           take. -->
      {@const lay = picLayout(st, STRIP_PAGE.pic)}
      {@const whole = stripBand(pg)}
      {@const sp = { xs: lay.xs, k: lay.k, w: lay.w }}
      {@const band = { y: whole.y + lay.over, h: lay.tall * lay.k }}
      {@const py = band.y}
      {@const co = lay.co}
      {@const stripTop = py}
      <defs>
        <!-- Green-yellow stripes for an earth block, in its own mm (v0.9 E413), as the window draws them. -->
        <pattern id="sp-gnye" width="2.4" height="2.4" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <rect width="2.4" height="2.4" fill="#4f9a3c" /><rect width="1.2" height="2.4" fill="#e2c21e" />
        </pattern>
      </defs>
      {#if lay.rail}
        <!-- The rail behind the strip (v0.9 E572, ruled 08:43; a grey bar under it before), to the picture's scale and
             outlined, so it reads in black and white: a short stretch past the strip's right end, and at its left a
             stretch broken off where the rest of the rail isn't drawn, an arrow from the break to the strip's first piece
             and where that is written over it, not to scale. Square at an end the strip reaches. -->
        {@const r = lay.rail}
        {@const mid = py + band.h / 2}
        {@const top = mid - r.across / 2}
        {@const foot = mid + r.across / 2}
        {@const zig = (x: number) => `${x},${top - 1.2} ${x + 1},${mid - 1.6} ${x - 1},${mid + 1.6} ${x},${foot + 1.2}`}
        <path class="sp-railbody" d={railBody(r, top, mid, foot)} />
        <line class="sp-raillip" x1={r.x0} y1={top + 5 * sp.k} x2={r.x1} y2={top + 5 * sp.k} />
        <line class="sp-raillip" x1={r.x0} y1={foot - 5 * sp.k} x2={r.x1} y2={foot - 5 * sp.k} />
        <line class="sp-railedge" x1={r.x0} y1={top} x2={r.x1} y2={top} />
        <line class="sp-railedge" x1={r.x0} y1={foot} x2={r.x1} y2={foot} />
        {#if r.breakLeft}<polyline class="sp-railbreak" points={zig(r.x0)} />{:else}<line class="sp-railedge" x1={r.x0} y1={top} x2={r.x0} y2={foot} />{/if}
        {#if r.breakRight}<polyline class="sp-railbreak" points={zig(r.x1)} />{:else}<line class="sp-railedge" x1={r.x1} y1={top} x2={r.x1} y2={foot} />{/if}
        {#each r.words as t, n (n)}
          <text class="sp-railsays" x={r.x0 + PIC_RAIL.gap + 1} y={top - PIC_RAIL.gap - (r.words.length - 1 - n) * PIC_RAIL.row} font-size={PIC_RAIL.t} style:font-size="{PIC_RAIL.t}px">{t}</text>
        {/each}
        {#if r.breakLeft}
          {@const ay = foot + 1.6}
          <line class="sp-railarrow" x1={r.x0 + 1} y1={ay} x2={r.to - 0.3} y2={ay} />
          <polygon class="sp-railhead" points="{r.to},{ay} {r.to - 1.4},{ay - 0.7} {r.to - 1.4},{ay + 0.7}" />
        {/if}
      {/if}
      <!-- Turned on its rail (v0.9 E479): each piece end for end where it is, what's across it the other side of its middle. -->
      {@const s1 = st.turned ? -1 : 1}
      {#each st.pic as q, i (i)}
        {@const x = sp.xs[i]!}
        {@const w = q.w * sp.k}
        <g class="sp {q.at}">
          <!-- Each piece from the one geometry (v0.9 E413), as the window and the layouts draw it: fitted on an earlier
               page faint, on this one whole, still to come its outline. -->
          {#if q.kind !== "gap"}
            <g class="sp-shapes" transform="translate({x} {py + band.h / 2}) scale({sp.k}){st.turned ? ` rotate(180 ${q.w / 2} 0)` : ''}">
              {#each q.shapes as s, n (n)}{@render pshape(s, sp.k, q.at)}{/each}
            </g>
          {/if}
          {#if q.named && w > T * 0.9}
            <!-- Its name on its end bracket's group marker (v0.9 E405), turned to read up it. -->
            <text class="sp-tag" x={x + w / 2} y={py + band.h / 2} transform="rotate(-90 {x + w / 2} {py + band.h / 2})" font-size={Math.min(T, w * 0.7)} text-anchor="middle" dominant-baseline="central">{st.name}</text>
          {/if}
          <!-- No numbers on its blocks' faces since v0.9 E571: too small to read at its scale; its callouts say them. -->
        </g>
      {/each}
      {#each st.jumpers as j, i (i)}
        {@const pl = packLine(st, j.from, st.pic[j.from]!.w * sp.k, band.h)}
        {@const jy = py + band.h / 2 + (st.turned ? -1 : 1) * (pl.bl.jumps.find((x) => x.level === pl.lvl(j))?.at ?? 0)}
        <rect class="sp-jumper {j.at}" x={sp.xs[j.from]! + (st.pic[j.from]!.w * sp.k) / 2 - 0.6} y={jy - 0.8} width={sp.xs[j.to]! - sp.xs[j.from]! + ((st.pic[j.to]!.w - st.pic[j.from]!.w) * sp.k) / 2 + 1.2} height="1.6" />
      {/each}
      <!-- Each block's callout over the strip (v0.9 E486), a bracket's the strip's name: up a dashed leader from its top,
           written along it, staggered where neighbours' would touch; faint as its piece is where it's fitted earlier. -->
      {#each co.items as c, n (n)}
        {@const q = st.pic[c.i]!}
        {@const ty = stripTop - co.rowAt[c.row]!}
        <g class="sp-call {q.at}">
          <line class="sp-leader" x1={c.from} y1={py + band.h / 2 - (q.h * sp.k) / 2} x2={c.x} y2={ty + 0.3} />
          <text class="sp-callout" x={c.x} y={ty} transform="rotate(-90 {c.x} {ty})" font-size={CALL.t} text-anchor="start" dominant-baseline="central">{c.text}</text>
        </g>
      {/each}
      <!-- A block's note for the builder under the strip and its rail (v0.9 E554), in blue: out from the foot of a dashed leader from
           its block, neighbours with the same note joined by a line to share it; faint as its piece is where it's fitted
           on another page. -->
      {@const nu = lay.nu}
      {#each nu.items as c, n (n)}
        {@const at = st.pic.slice(c.first, c.last + 1).some((q) => q.at === "now") ? "now" : st.pic[c.first]!.at}
        {@const ny = py + band.h + 3 + NOTE.lead + c.row * NOTE.row + NOTE.t / 2}
        <g class="sp-note {at}">
          {#each c.from as fx, m (m)}
            {@const q = st.pic[c.first + m]!}
            <line class="sp-nleader" x1={fx} y1={py + band.h / 2 + (q.h * sp.k) / 2} x2={fx} y2={ny} />
          {/each}
          <line class="sp-nleader" x1={c.anchor === "start" ? Math.min(...c.from) : c.x} y1={ny} x2={c.anchor === "start" ? c.x : Math.max(...c.from)} y2={ny} />
          <text class="sp-nwords" x={c.anchor === "start" ? c.x + 0.4 : c.x - 0.4} y={ny} font-size={NOTE.t} text-anchor={c.anchor} dominant-baseline="central">{c.text}</text>
        </g>
      {/each}
      <!-- Its scale as a scale is said (v0.9 E571, ruled 08:43), small in the picture's bottom right corner. -->
      <text class="sp-scale" x={STRIP_PAGE.pic.x + STRIP_PAGE.pic.w} y={STRIP_PAGE.pic.foot - 1} text-anchor="end" font-size={PIC_BAND.scale} style:font-size="{PIC_BAND.scale}px">Scale 1:{lay.n}</text>
      <!-- Its tag at the band's left (v0.9 E413, B): its name and *field* over it, pointing up to its field side, as
           on the layouts. Every strip's since v0.9 E581, one with no field terminal too (its name alone before, and
           the plain up arrow any part has). -->
      {@const small = Math.max(1.8, T * 0.78)}
      {@const tw = Math.max(textWidth(st.name, T), textWidth("field", small)) + T * 0.8}
      {@const th = T * (CAP_HEIGHT + 0.5) + small * (CAP_HEIGHT + 0.4)}
      {@const pt = Math.min(th, tw) * 0.34}
      {@const tx = STRIP_PIC.x + STRIP_TAG / 2}
      {@const ty = py + band.h / 2 + (st.turned ? -pt / 2 : pt / 2)}
      <g class="sp-label">
        {#if st.turned}
          <!-- Turned (v0.9 E479): pointing down to its field side, *field* under its name, next to it. -->
          <polygon class="sp-plate" points="{tx - tw / 2},{ty - th / 2} {tx - tw / 2},{ty + th / 2} {tx},{ty + th / 2 + pt} {tx + tw / 2},{ty + th / 2} {tx + tw / 2},{ty - th / 2}" />
          <text class="sp-name" x={tx} y={ty - th / 2 + (T * (CAP_HEIGHT + 0.5)) / 2 + (T * CAP_HEIGHT) / 2} font-size={T} text-anchor="middle">{st.name}</text>
          <text class="sp-field" x={tx} y={ty + th / 2 - (small * (CAP_HEIGHT + 0.4)) / 2 - T * 0.12 + (small * CAP_HEIGHT) / 2} font-size={small} text-anchor="middle">field</text>
        {:else}
          <polygon class="sp-plate" points="{tx - tw / 2},{ty + th / 2} {tx - tw / 2},{ty - th / 2} {tx},{ty - th / 2 - pt} {tx + tw / 2},{ty - th / 2} {tx + tw / 2},{ty + th / 2}" />
          <text class="sp-field" x={tx} y={ty - th / 2 + (small * (CAP_HEIGHT + 0.4)) / 2 + T * 0.12 + (small * CAP_HEIGHT) / 2} font-size={small} text-anchor="middle">field</text>
          <text class="sp-name" x={tx} y={ty + th / 2 - (T * (CAP_HEIGHT + 0.5)) / 2 + (T * CAP_HEIGHT) / 2} font-size={T} text-anchor="middle">{st.name}</text>
        {/if}
      </g>
    {:else if f && pg.area}
      <!-- What to take for this step (v0.8 E386): its box to tick (v0.9 E236), its number, what it is and what it's for, its
           tag, its size, and where its corners are from the datum (v0.9 E907); what holds them, once over the list. -->
      {@const table = fitTable(pg.rows)}
      {@const nos = placeNumbers(pg.items, f.k, pg.area, pg.runs ? { left: 0, top: 0, right: 6, bottom: 3 } : undefined)}
      <text class="cell b say" x={BOX.x} y={BOX.y}>{pg.say ?? "Fit these"}</text>
      {#if table.held && !pg.say}<text class="cell todo" x={BOX.x + table.w} y={BOX.y} text-anchor="end">Each with {table.held.replace(",", "")}</text>{/if}
      <text class="cell b" x={BOX.x} y={BOX.y + 5.4}>Done</text>
      {#each table.cols as col, j (j)}{@render headOfCol(col.title, BOX.x + col.x, BOX.y + 5.4, pg.datum === "right")}{/each}
      <line class="rule" x1={BOX.x} y1={BOX.y + FIT_TABLE.head} x2={BOX.x + table.w} y2={BOX.y + FIT_TABLE.head} />
      {#each pg.rows as r, i (i)}
        {@const cells = table.cells[i]!}
        {@const top = BOX.y + FIT_TABLE.head + table.talls.slice(0, i).reduce((a, q) => a + q, 0)}
        {@const tall = table.talls[i]!}
        {@const said = Math.max(...cells.map((c, j) => c.length + (j === 1 ? table.notes[i]!.length : 0)))}
        {@const y = top + (tall - (said - 1) * LINE) / 2 + 0.9}
        <rect class="tick" x={BOX.x + 1} y={top + tall / 2 - 1.5} width="3" height="3" />
        <!-- Its number in a ring, as it is on the part and by its figures (v0.9 E907). -->
        {@render ringed(r.no, BOX.x + table.cols[0]!.x + PACK_NO_R, top + tall / 2)}
        {#each cells as lines, j (j)}
          {#each j ? lines : [] as ln, n (n)}<text class="cell" class:b={["Across, mm", "Down, mm"].includes(table.cols[j]!.title)} x={BOX.x + table.cols[j]!.x} y={y + n * LINE}>{ln}</text>{/each}
        {/each}
        {@render underIt(table.notes[i]!, r.tag ?? "", BOX.x + table.cols[1]!.x, y + cells[1]!.length * LINE, LINE)}
        <line class="rule light" x1={BOX.x} y1={top + tall} x2={BOX.x + table.w} y2={top + tall} />
      {/each}

      {#if pg.where}{@render whereBox(pg.where, BOX.x, footOf(pg) - PACK_WHERE.h - PACK_WHERE.head + 2)}{/if}
      {@render keyAt(pageKey(pg), BOX.x + PACK_WHERE.w + 8, footOf(pg))}

      {#if pg.runs}{@render figures(pg.runs, f, pg.area)}{/if}
      <!-- The plate or the door as it stands by now. -->
      <g transform="translate({f.x} {f.y}) scale({f.k})">
        <path class="area" d={platePath(0, 0, pg.area.w, pg.area.h, pg.area.cut)} style:stroke-width={0.35 / f.k} />
        {#each pg.items as it (it.id)}
          {#if it.kind === "cutout" && it.unset}
            <!-- No cut-out set (v0.9 E6): a cross at its centre and the words, in place of a hole. -->
            {@const c = 2.5 / f.k}
            <line class="item" class:heavy={it.heavy} x1={it.x - c} y1={it.y - c} x2={it.x + c} y2={it.y + c} style:stroke-width={0.25 / f.k} />
            <line class="item" class:heavy={it.heavy} x1={it.x - c} y1={it.y + c} x2={it.x + c} y2={it.y - c} style:stroke-width={0.25 / f.k} />
            {#if it.heavy}<text class="unset" x={it.x} y={it.y + c + 3.2 / f.k} font-size={2.6 / f.k} text-anchor="middle">cut-out not set</text>{/if}
            {#if it.no !== undefined}
              <circle class="noc" cx={it.x} cy={it.y - c - 2.6 / f.k} r={2.2 / f.k} style:stroke-width={0.2 / f.k} />
              <text class="no" x={it.x} y={it.y - c - 2.6 / f.k + (2.6 * CAP_HEIGHT) / 2 / f.k} font-size={2.6 / f.k} text-anchor="middle">{it.no}</text>
            {/if}
          {:else if it.kind === "cutout" && it.d}
            <circle class="item" class:heavy={it.heavy} cx={it.x + it.w / 2} cy={it.y + it.h / 2} r={it.d / 2} style:stroke-width={(it.heavy ? 0.35 : 0.15) / f.k} />
          {:else}
            <rect class="item" class:heavy={it.heavy} class:rail={it.kind === "rail"} class:trunking={it.kind === "trunking"} x={it.x} y={it.y} width={it.w} height={it.h} style:stroke-width={(it.heavy ? 0.35 : 0.15) / f.k} stroke-dasharray={it.stuck ? `${1.6 / f.k} ${1 / f.k}` : undefined} />
          {/if}
          {#if (it.kind === "device" || it.kind === "assembly") && it.heavy}
            <!-- The way up it's fitted (E378). -->
            {@const ah = Math.min(it.w, it.h) * 0.25}
            {#if it.top === "down"}
              <!-- A strip turned on a level rail (v0.9 E479): its field side, its up, at its foot. -->
              <polygon class="up" points="{it.x + it.w / 2},{it.y + it.h - ah * 0.2} {it.x + it.w / 2 - ah * 0.5},{it.y + it.h - ah} {it.x + it.w / 2 + ah * 0.5},{it.y + it.h - ah}" />
            {:else if it.top}
              {@const [ex, s] = it.top === "left" ? [it.x, 1] : [it.x + it.w, -1]}
              <polygon class="up" points="{ex + s * ah * 0.2},{it.y + it.h / 2} {ex + s * ah},{it.y + it.h / 2 - ah * 0.5} {ex + s * ah},{it.y + it.h / 2 + ah * 0.5}" />
            {:else}
              <polygon class="up" points="{it.x + it.w / 2},{it.y + ah * 0.2} {it.x + it.w / 2 - ah * 0.5},{it.y + ah} {it.x + it.w / 2 + ah * 0.5},{it.y + ah}" />
            {/if}
          {/if}
          {#each it.fixings ?? [] as q, i (i)}
            <!-- Each fixing where its pilot or its stud is (v0.9 E168). -->
            <circle class="fix" cx={q[0]} cy={q[1]} r={0.6 / f.k} />
          {/each}
          <!-- A plate's fixing holes (v0.9 E169); a plate with none is dashed, stuck on. -->
          {#each it.holes ?? [] as q, i (i)}<circle class="item heavy" cx={q[0]} cy={q[1]} r={Math.max(q[2] / 2, 0.5 / f.k)} style:stroke-width={0.2 / f.k} />{/each}
        {/each}
        <!-- The numbers over them all, each on its part or clear beside it with an arrow to it (v0.9 E170). -->
        {#each pg.items as it (it.id)}
          {@const n = nos.get(it.id)}
          {#if n}
            {#if n.arrow}
              {@const a = n.arrow}
              {@const l = Math.hypot(a.to[0] - a.from[0], a.to[1] - a.from[1]) || 1}
              {@const ux = (a.to[0] - a.from[0]) / l}
              {@const uy = (a.to[1] - a.from[1]) / l}
              {@const s = 1.2 / f.k}
              <line class="noline" x1={a.from[0]} y1={a.from[1]} x2={a.to[0] - ux * s} y2={a.to[1] - uy * s} style:stroke-width={0.2 / f.k} />
              <polygon class="up" points="{a.to[0]},{a.to[1]} {a.to[0] - ux * s - uy * s * 0.4},{a.to[1] - uy * s + ux * s * 0.4} {a.to[0] - ux * s + uy * s * 0.4},{a.to[1] - uy * s - ux * s * 0.4}" />
            {/if}
            <circle class="noc" cx={n.at[0]} cy={n.at[1]} r={PACK_NO_R / f.k} style:stroke-width={0.2 / f.k} />
            <text class="no" x={n.at[0]} y={n.at[1] + (2.6 * CAP_HEIGHT) / 2 / f.k} font-size={2.6 / f.k} text-anchor="middle">{it.no}</text>
          {/if}
        {/each}
      </g>

      {#if pg.front}{@render frontAt(pg.front, f.x, f.y, pg.area.w * f.k, pg.area.h * f.k)}{/if}
      {@render topAt(topBox(pg, pg.area.w * f.k, pg.items.map((it) => boxOn(it, f.k))), f.x, f.y)}
      {#if pg.runs}
        <!-- The datum: inside the door its top right, as it was marked out (v0.9 E164). -->
        {@const right = pg.datum === "right"}
        {@render datumOf(right ? f.x + pg.area.w * f.k : f.x, f.y, right, pg.area.w * f.k, pg.area.h * f.k)}
      {/if}

      <!-- Each of the step's things placed by dimension lines (v0.8 E386), in mm. -->
      {#each pg.dims as d, i (i)}
        {@const g = drawn(d, f.levels[i]!, f)}
        {#each g.ext as e, j (j)}<line class="ext" x1={e[0]} y1={e[1]} x2={e[2]} y2={e[3]} />{/each}
        <line class="dim" x1={g.line[0]} y1={g.line[1]} x2={g.line[2]} y2={g.line[3]} />
        <polygon class="arrow" points={arrow(g.line[0]!, g.line[1]!, g.h, -1)} />
        <polygon class="arrow" points={arrow(g.line[2]!, g.line[3]!, g.h, 1)} />
        <text class="fig" x={g.text.x} y={g.text.y} text-anchor="middle" transform={g.text.rot ? `rotate(${g.text.rot} ${g.text.x} ${g.text.y})` : undefined} font-size={DIM_T}>{d.text}</text>
      {/each}
    {/if}
  </svg>
{/each}

<style>
  .sheet {
    display: block;
    margin: 8mm auto;
    background: #fff;
    box-shadow: 0 1px 6px rgba(0, 0, 0, 0.4);
    font-family: var(--drawing-font);
  }
  .border,
  .area,
  .box {
    fill: none;
    stroke: #000;
    stroke-width: 0.25;
  }
  text {
    fill: #000;
  }
  /* A checklist table's heading (v0.9 E19): larger, a title. */
  .ttitle {
    font-size: 4.2px;
    font-weight: bold;
  }
  .cell {
    font-size: 2.4px;
  }
  .note {
    font-size: 2px;
    fill: #555;
  }
  /* What a part's for, under what it is (v0.9 E907). */
  .why {
    font-size: 2.1px;
    fill: #444;
  }
  .knob {
    stroke: #000;
    stroke-width: 0.6;
  }
  .whytag {
    font-weight: bold;
    fill: #000;
  }
  .lens {
    fill: #fff;
    stroke: #000;
    stroke-width: 0.25;
  }
  .b {
    font-weight: bold;
  }
  .rule {
    stroke: #000;
    stroke-width: 0.2;
  }
  .rule.light {
    stroke: #999;
    stroke-width: 0.15;
  }
  .centres {
    stroke: #000;
    stroke-width: 0.18;
    stroke-dasharray: 1.6 1;
  }
  .quiet {
    fill: #777;
  }
  /* The plate small beside a rail's list, the rail in blue, and the rail along the foot (v0.9 E238, E241). */
  .frame {
    fill: #f0f0f0;
    stroke: #999;
    stroke-width: 0.15;
  }
  .slot {
    fill: #fff;
    stroke: #bbb;
    stroke-width: 0.1;
  }
  .thisrail {
    fill: #cfe0f7;
    stroke: #1f5fa8;
    stroke-width: 0.35;
  }
  .thisword {
    fill: #1f5fa8;
  }
  .onrail {
    fill: #fff;
    stroke: #000;
    stroke-width: 0.25;
  }
  .onrail.later {
    stroke-dasharray: 1.2 0.8;
  }
  .onrail.light {
    stroke: #bbb;
    stroke-width: 0.15;
  }
  .devlabel {
    fill: #fff3c4;
    stroke: #c9a300;
    stroke-width: 0.12;
  }
  .devtag {
    fill: #000;
  }
  .many {
    font-size: 3.6px;
    font-weight: bold;
  }
  .guide {
    fill: #f5f5f5;
    stroke: #999;
    stroke-width: 0.15;
  }
  .thispack {
    fill: #f5f5f5;
    stroke: #999;
    stroke-width: 0.15;
  }
  .bond {
    fill: none;
    stroke: #f0d000;
    stroke-width: 0.9;
  }
  .bond.dash {
    stroke: #2a8c3c;
    stroke-dasharray: 1.2 1.2;
  }
  .stud {
    fill: #000;
  }
  .earthin {
    fill: #f0d000;
    stroke: #2a8c3c;
    stroke-width: 0.4;
  }
  .say {
    font-size: 2.7px;
  }
  .figure {
    font-size: 3px;
    font-weight: bold;
  }
  /* A line to draw, and the corners of an outline (v0.9 E242). */
  .cline {
    fill: none;
    stroke: #1f5fa8;
    stroke-width: 0.35;
  }
  .cline.light {
    stroke: #b9cbe6;
    stroke-width: 0.2;
  }
  .faint {
    fill: none;
    stroke: #bbb;
    stroke-width: 0.15;
  }
  .run {
    fill: #fff;
    stroke: #000;
    stroke-width: 0.3;
  }
  .run.rail {
    fill: #ececec;
  }
  .run.next {
    fill: none;
    stroke: #999;
    stroke-width: 0.2;
    stroke-dasharray: 1.4 0.9;
  }
  .partname.light,
  .no.light {
    fill: #999;
  }
  .noc.light {
    stroke: #bbb;
  }
  .tick {
    fill: none;
    stroke: #000;
    stroke-width: 0.2;
  }
  .cell.jump {
    fill: #8a2a20;
  }
  /* What to do with a part, under it (v0.9 E576): blue, set apart from its part's bold black. */
  .cell.todo {
    fill: #1f5fa8;
  }
  /* A marker to pick up (v0.9 E578): its words in a pill, a dashed outline round them. */
  .sp-scale {
    fill: #333;
  }
  .pill {
    fill: none;
    stroke: #000;
    stroke-width: 0.2;
    stroke-dasharray: 0.8 0.5;
  }
  .mark {
    font-weight: bold;
  }
  /* A strip's pieces from the one geometry (v0.9 E413): fitted on an earlier page faint, still to come outlined. */
  .done .sp-shapes {
    opacity: 0.38;
  }
  .sp-outline {
    fill: none;
    stroke: #9a9ea3;
  }
  /* Its tag (v0.9 E413, B). */
  .sp-plate {
    fill: #fff;
    stroke: #000;
    stroke-width: 0.25;
  }
  .sp-name,
  .sp-field {
    fill: #000;
  }
  .sp-name {
    font-weight: 700;
  }
  .sp-level {
    stroke: #000;
    stroke-width: 0.15;
  }
  .sp-tag {
    font-family: inherit;
    fill: #000;
  }
  .done .sp-tag,
  .later .sp-tag {
    fill: #8a8f94;
  }
  /* A block's callout over the strip (v0.9 E486): a thin dashed leader, its number along it. */
  .sp-leader {
    stroke: #000;
    stroke-width: 0.15;
    stroke-dasharray: 0.8 0.6;
  }
  .sp-callout {
    font-family: inherit;
    fill: #000;
  }
  .sp-call.done .sp-leader,
  .sp-call.later .sp-leader {
    stroke: #8a8f94;
  }
  .sp-call.done .sp-callout,
  .sp-call.later .sp-callout {
    fill: #8a8f94;
  }
  /* A block's note for the builder under the strip (v0.9 E554): blue, as the jumpers are red, its leader dashed. */
  .sp-nleader {
    stroke: #1f5fa8;
    stroke-width: 0.15;
    stroke-dasharray: 0.8 0.6;
  }
  .sp-nwords {
    font-family: inherit;
    fill: #1f5fa8;
  }
  .sp-note.done .sp-nleader,
  .sp-note.later .sp-nleader {
    stroke: #9db8dc;
  }
  .sp-note.done .sp-nwords,
  .sp-note.later .sp-nwords {
    fill: #9db8dc;
  }
  .sp-jumper {
    fill: #b03a2e;
  }
  .sp-jumper.later,
  .sp-jumper.done {
    fill: #dba39c;
  }
  /* The rail behind the strip (v0.9 E572): light, outlined, so it reads in black and white; its lips thin. */
  .sp-railbody {
    fill: #f2f2f2;
    stroke: none;
  }
  .sp-railedge,
  .sp-railbreak {
    fill: none;
    stroke: #000;
    stroke-width: 0.25;
  }
  .sp-raillip {
    stroke: #777;
    stroke-width: 0.15;
  }
  .sp-railarrow {
    stroke: #1f5fa8;
    stroke-width: 0.25;
  }
  .sp-railhead,
  .sp-railsays {
    fill: #1f5fa8;
  }
  .item {
    fill: none;
    stroke: #999;
  }
  .item.heavy {
    fill: #fff;
    stroke: #000;
  }
  .item.rail:not(.heavy),
  .item.trunking:not(.heavy) {
    fill: #f2f2f2;
  }
  .up {
    fill: #000;
  }
  .unset {
    fill: #000;
    font-style: italic;
  }
  .noc {
    fill: #fff;
    stroke: #000;
  }
  .no {
    font-weight: bold;
  }
  .letter {
    fill: #1f5fa8;
    font-weight: bold;
  }
  .onplate,
  .edge,
  .frontword {
    paint-order: stroke;
    stroke: #fff;
    stroke-width: 0.5;
  }
  .guide {
    stroke: #b9cbe6;
    stroke-width: 0.12;
  }
  .lead {
    stroke: #1f5fa8;
    stroke-width: 0.12;
  }
  .wcell {
    fill: none;
    stroke: #999;
    stroke-width: 0.15;
  }
  .wcell.on {
    fill: #cfe0f5;
    stroke: #1f5fa8;
    stroke-width: 0.3;
  }
  .wname {
    fill: #777;
  }
  .won {
    fill: #1f5fa8;
    font-weight: bold;
  }
  .wmetal {
    fill: #333;
  }
  .wwall {
    stroke: #1f5fa8;
    stroke-width: 0.9;
  }
  .wto {
    fill: #1f5fa8;
  }
  .frontline {
    stroke: #000;
    stroke-width: 0.9;
  }
  .frontword {
    font-size: 2.6px;
    font-weight: bold;
  }
  .noline {
    stroke: #000;
  }
  .fix {
    fill: #000;
  }
  /* From a figure in to the part it's an edge of (v0.9 E907): pale, as a marking-out page's are. */
  .guideline {
    stroke: #b9cbe6;
    stroke-width: 0.15;
    stroke-dasharray: 1.2 0.9;
  }
  .ext {
    fill: none;
    stroke: #777;
    stroke-width: 0.12;
  }
  .dim {
    stroke: #000;
    stroke-width: 0.18;
  }
  .arrow {
    fill: #000;
  }
  .mark :global(*) {
    fill: none;
    stroke: #000;
    stroke-width: 0.22;
  }
  .mark.light :global(*) {
    stroke: #aaa;
  }
  .mark .unset {
    fill: #000;
    stroke: none;
  }
  .mark .dash {
    stroke-dasharray: 1 0.6;
  }
  .mark .face {
    stroke: #bbb;
  }
  .datum,
  .wayhead {
    fill: #000;
  }
  /* The way the figures go from a datum (v0.9 E930): by a heading, and along the piece's edge. */
  .way {
    stroke: #000;
    stroke-width: 0.25;
  }
  .waythick {
    stroke: #000;
    stroke-width: 0.6;
  }
  .area.part {
    stroke-dasharray: 2 1;
  }
  @media print {
    .sheet {
      margin: 0;
      box-shadow: none;
      break-after: page;
    }
    .sheet:last-child {
      break-after: auto;
    }
  }
</style>
