<script lang="ts">
  /**
   * *Export build pack…* (v0.8 E383, as steps since E386): A4 landscape, laid out by `buildpack.ts`. The first page is
   * what's in the box; then a step a page: its box of what to take at the top left, and the plate or door as it stands
   * by then beside it, what's fitted already light, the step's things heavy and numbered, each placed by dimension lines
   * beside what they measure, a level further out where a figure would touch another (`dimLevels`). Each device's
   * arrow, the way up it's fitted (E378), is drawn here as on screen.
   */
  import { CAP_HEIGHT, textWidth } from "../../core/textwidth";
  import { blockLine } from "../../core/stripnums";
  import { inLevelOrder, upperFirst } from "../../core/panelsays";
  import type { TermShape } from "../../core/termdraw";
  import { platePath } from "../../core/plateshape";
  import type { Project } from "../../core/model";
  import { layTable, lineAt, PICK, pickOn, RAIL_TABLES, railTables, TABLE, UNDER_PICK, type Span } from "../../core/packtable";
  import { buildPack, cellLines, type PackPage, type StripStep, STRIP_PAGE, DO_IN } from "../../core/buildpack";
  import { PIC_BAND, PIC_CALL, PIC_NOTE, PIC_RAIL, picLayout } from "../../core/strippic";
  import { INV, INV_PLATE } from "../../core/inventory";
  import { FINISH, thisPack, TOGETHER, type BondPicture } from "../../core/packend";
  import { exportDetails } from "../../core/titleblock";
  import MadePlate from "./MadePlate.svelte";
  import PackHead from "./PackHead.svelte";
  import PackPiece from "./PackPiece.svelte";
  import PackTable from "./PackTable.svelte";
  import { carriesOn, KEY_AT, pageSplit, pieceFrame, tableFoot } from "../../core/packplace";
  import { PLATES_PAGE, PLATES_TOP } from "../../core/platesheet";
  import { footOf, PACK_BOTTOM, sideKey, SIDE_KEY, whereAtFoot, wherePlace, WHERE_CUT, WHERE_IN, packLegend, pageKey, railDrawn, RAIL_PAGE, PACK_MARKS, PACK_NO_R, PACK_T, PACK_TOP, PACK_WHERE, type PackGlyph, type PackWhere, type ShortForm } from "../../core/packpages";

  /** `shots`: the finished panel, its door shut and open (v0.9 E160); none, and there's no front page. */
  let { project, shots = [] }: { project: Project; shots?: string[] } = $props();
  const front = $derived(shots.length ? 1 : 0);
  /** Their places on it: side by side under the head, the open one wider, as the door stands out beside it. */
  const SHOTS = [{ x: 10, w: 112, says: "Door shut" }, { x: 127, w: 160, says: "Door open" }];
  const pages = $derived(buildPack(project));
  const T = 2.4;
  const LINE = T * 1.35;
  /** A strip's page (v0.9 E73, E578): its left column (the pick list, where it goes, where you are), the fitting list in
   *  two columns at its right, the strip's picture under them along the foot. Held in the core, which wraps and pages by
   *  them (v0.9 E478). */
  const STRIP_L = STRIP_PAGE.left;
  /** A fitting list column's box, number, marker (its pill) and what to do, from its left edge; a row's pitch. */
  const STRIP_C = STRIP_PAGE.col;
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
   * lower first (09:45), or the upper where the panel's data says so (E947), so `lvl` gives a jumper's place in that order.
   */
  function packLine(st: StripStep, i: number, w: number, bandH: number) {
    const q = st.pic[i]!;
    const n0 = q.kinds.length;
    const level = (j: { from: number; foot: number }) => Math.max(0, Math.round(j.foot * (st.pic[j.from]?.levels ?? 1)) - 1);
    const lvl = (j: { from: number; foot: number }) => (upperFirst(project) ? level(j) : n0 - 1 - level(j));
    const words = inLevelOrder(project, q.kinds.map((_, n) => q.tags[n] ?? ""));
    const room = words.reduce((a, t) => a + textWidth(t, 1), 0) + 0.6 * Math.max(0, words.length - 1);
    const size = Math.min(T, w * 0.8, (bandH * 0.5) / Math.max(0.1, room));
    const jumped = inLevelOrder(project, q.kinds.map((_, n) => st.jumpers.some((j) => i >= j.from && i <= j.to && level(j) === n)));
    return { size, bl: blockLine({ words, kinds: inLevelOrder(project, q.kinds), along: Math.min(w, 4.5), jumped, deep: bandH }, size, true, textWidth), lvl };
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

  /** A piece's box on a page's small plate, in page mm. */
  const boxAt = (b: { x: number; y: number; w: number; h: number }, f: { x: number; y: number; k: number }) => ({ x: f.x + b.x * f.k, y: f.y + b.y * f.k, w: b.w * f.k, h: b.h * f.k });
  /** What's over a page (v0.9 E242): the operation and the piece, with *(continued)* where it is. */
  const headOf = (pg: PackPage) => (pg.head ? `${pg.head}${pg.title.endsWith(" (continued)") && !pg.head.endsWith(" (continued)") ? " (continued)" : ""}` : pg.title);
  const clip = (s: string, w: number, t = T) => (s.length * t * 0.55 > w - 1 ? s.slice(0, Math.max(1, Math.floor((w - 1) / (t * 0.55)) - 1)) + "…" : s);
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

<!-- Where a step carries on (v0.9 E945): said by what carries on, not left to the next page's title. -->
<!-- A line of a table, its bold and its plain. -->
{#snippet words(line: Span[], x: number, y: number)}
  <text class="cell" {x} {y}>{#each line as s, i (i)}<tspan class:b={s.b}>{s.text}</tspan>{/each}</text>
{/snippet}
{#snippet carried(on: number | undefined, x: number, y: number)}
  {#if on}<text class="cell b" {x} {y} text-anchor="end">Continued on page {on}</text>{/if}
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
    <!-- Its name at its middle; over a door's handle where the two would meet. -->
    {#if c.name && c.w * k > 5}<text class="cell" class:wname={!c.on} class:won={c.on} x={at.x + at.w / 2} y={at.y + at.h / 2 + (w.look === "door" && textWidth(c.name, T) > at.w - 4.4 ? -2.6 : 0.9)} text-anchor="middle">{c.name}</text>{/if}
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

<!-- The datum (v0.9 E10): its square corner on it and its edges in line with the piece's (v0.9 E912). -->
{#snippet datumAt(x: number, y: number, size = 3)}
  <polygon class="datum" points="{x},{y} {x - size},{y} {x},{y - size}" />
{/snippet}

<!-- A mark as the pages draw it, small, for a key (v0.9 E173): its middle at (x, y). -->
{#snippet glyph(g: PackGlyph, x: number, y: number)}
  {#if g === "hole"}
    <g class="mark"><circle cx={x} cy={y} r="1" /><line x1={x - 1.4} y1={y} x2={x + 1.4} y2={y} /><line x1={x} y1={y - 1.4} x2={x} y2={y + 1.4} /></g>
  {:else if g === "line"}
    <g class="cline"><line x1={x - 2.6} y1={y} x2={x + 2.6} y2={y} /><line x1={x - 1.6} y1={y - 1.3} x2={x - 1.6} y2={y + 1.3} /><line x1={x + 1.6} y1={y - 1.3} x2={x + 1.6} y2={y + 1.3} /></g>
  {:else if g === "trunking" || g === "rail" || g === "next"}
    <!-- A rail with its slots (v0.9 E940), or it's a box as trunking is. -->
    <rect class="run {g}" x={x - 3.4} y={y - 1.2} width="6.8" height="2.4" />
    {#if g === "rail"}{#each [-2.2, 0, 2.2] as dx (dx)}<rect class="slotin" x={x + dx - 0.75} y={y - 0.3} width="1.5" height="0.6" rx="0.3" />{/each}{/if}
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
  {:else if g === "datum" || g === "edges"}
    {@render datumAt(x + 1.2, y + 1.2, 2.4)}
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

<!-- The key of a page (v0.9 E173): the marks and short forms on it, each with its words at its right, `w` wide; down from
     `y`, or with its foot at the page's (v0.9 E932: on one line each, whatever was beside it, before). -->
{#snippet keyIn(key: { marks: PackGlyph[]; forms: ShortForm[] }, x: number, w: number, at: { y?: number; foot?: number })}
  {@const q = sideKey(key, w)}
  {@const y = at.y ?? at.foot! + SIDE_KEY.line + SIDE_KEY.gap - q.tall}
  {#if q.rows.length}<text class="cell b" {x} {y}>Legend</text>{/if}
  {#each q.rows as r, i (i)}
    {#if r.g}{@render glyph(r.g, x + 2.6, y + r.y - 0.9)}{:else}<text class="cell b" {x} y={y + r.y}>{r.short}</text>{/if}
    {#each r.lines as s, n (n)}<text class="cell" x={x + SIDE_KEY.words} y={y + r.y + n * SIDE_KEY.line}>{s}</text>{/each}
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
  <text class="cell b" x={B.x} y={PACK_TOP + TABLE.heads}>What bonds to what</text>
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
<!-- Which edge is at the panel's front (v0.9 E172), on a rail's small plate: a heavy line along it. -->
{#snippet frontAt(front: NonNullable<PackPage["front"]>, x: number, y: number, w: number, h: number)}
  <line class="frontline" x1={front === "right" ? x + w : x} y1={front === "bottom" ? y + h : y} x2={front === "left" ? x : x + w} y2={front === "top" ? y : y + h} />
{/snippet}

{#if front}
  <!-- The front page (v0.9 E160): what's being built, before any step of it. The head every other page has, titled with the
       panel's name, as it's the page on top of the pile (v0.9 E958; the other exports' head before). -->
  {@const panel = project.project.panelName.trim()}
  <svg class="sheet" xmlns="http://www.w3.org/2000/svg" width="{PLATES_PAGE.w}mm" height="{PLATES_PAGE.h}mm" viewBox="0 0 {PLATES_PAGE.w} {PLATES_PAGE.h}">
    <rect class="border" x="5" y="5" width={PLATES_PAGE.w - 10} height={PLATES_PAGE.h - 10} />
    <PackHead {project} title={panel || "The finished panel"} sub="Build pack{panel ? ' · the finished panel' : ''} · page 1 of {pages.length + front}" width={PLATES_PAGE.w} />
    {#each shots.slice(0, SHOTS.length) as src, i (i)}
      {@const s = SHOTS[i]!}
      <image href={src} x={s.x} y={PLATES_TOP} width={s.w} height={PACK_BOTTOM - PLATES_TOP - 12} preserveAspectRatio="xMidYMid meet" />
      <text class="cell b" x={s.x + s.w / 2} y={PACK_BOTTOM - 6} text-anchor="middle">{s.says}</text>
    {/each}
  </svg>
{/if}
{#each pages as pg, n (n)}
  <!-- Where its piece is, on a page that draws one (v0.9 E932), and where its lists end. -->
  {@const split = pageSplit(pg)}
  {@const pf = split ? pieceFrame(pg) : undefined}
  {@const next = carriesOn(pages, n) ? n + 2 + front : undefined}
  <svg class="sheet" xmlns="http://www.w3.org/2000/svg" width="{PLATES_PAGE.w}mm" height="{PLATES_PAGE.h}mm" viewBox="0 0 {PLATES_PAGE.w} {PLATES_PAGE.h}">
    <rect class="border" x="5" y="5" width={PLATES_PAGE.w - 10} height={PLATES_PAGE.h - 10} />
    <!-- The head (v0.9 E932; v0.8 E385's before): the step, the page, *Initial when done* on every page a builder works
         through (v0.9 E578), and the set's details along the foot. -->
    <PackHead {project} title={pg.step ? `Step ${pg.step} · ${headOf(pg)}` : headOf(pg)} sub="Build pack{pg.of ? ` · ${pg.of}` : ''} · page {n + 1 + front} of {pages.length + front}" width={PLATES_PAGE.w} {split} initial={!!pg.step || !!pg.inventory} />

    {#if pg.inventory}
      <!-- *Build inventory* (v0.9 E235): how many first, and a box to tick: a piece by its number as it's cut, a fixing or a
           part as it's got. -->
      {#each pg.inventory as l, i (i)}
        {#if l.t === "title"}<text class="cell b" x={l.x} y={l.y}>{l.text}</text>
        {:else if l.t === "head"}
          {#each l.cells as [dx, c] (c)}<text class="cell b" x={l.x + dx} y={l.y}>{c}</text>{/each}
          <line class="rule" x1={l.x} y1={l.y + TABLE.rule} x2={l.x + INV.w} y2={l.y + TABLE.rule} />
        {:else if l.t === "plate"}
          <!-- A plate by what it looks like (v0.9 E933): its picture, the tag it goes by and its size under it. -->
          {@const px = l.x + INV_PLATE.tick}
          <rect class="tick" x={l.x + TABLE.done} y={l.y} width={TABLE.box} height={TABLE.box} />
          {#if l.n > 1}<text class="cell b" x={l.x + TABLE.done + TABLE.box / 2} y={l.y + 6.4} text-anchor="middle">{l.n}</text>{/if}
          <MadePlate p={l.plate} x={px} y={l.y} k={l.k} />
          {#each l.under as u, n (n)}
            {@const uy = l.y + l.plate.h * l.k + 0.3 + (n + 1) * INV_PLATE.line}
            {#if u.b}<text class="b" x={px} y={uy} style:font-size="{INV_PLATE.t}px">{u.b}</text>{/if}
            {#if u.text}<text class="quiet" x={px + u.at} y={uy} style:font-size="{INV_PLATE.t}px">{u.text}</text>{/if}
          {/each}
        {:else}
          {#if l.t === "group"}
            {#each l.lines as row, k (k)}{@render words(row, l.x, lineAt(l, l.lines.length, k))}{/each}
          {:else if l.t === "cut"}
            <!-- A length, how many of it, and a box a piece by the number it has from its marking out to its fixing (v0.9 E937). -->
            {@const y = lineAt({ y: l.y, tall: TABLE.row }, 1)}
            <text class="cell b" x={l.x + TABLE.mark} {y} text-anchor="middle">{l.n}</text>
            <text class="cell" x={l.x + TABLE.what} {y}><tspan class="b">{l.long}</tspan> mm</text>
            {#each l.pieces as line, k (k)}{#each line as no, j (no)}
              {@const cy = l.y + TABLE.row / 2 + k * INV.piece.line}
              {@const bx = l.x + INV.piece.x + j * INV.piece.step}
              <rect class="tick" x={bx} y={cy - TABLE.box / 2} width={TABLE.box} height={TABLE.box} />
              {@const t = Math.min(PACK_T, (2 * TABLE.ring - 0.9) / Math.max(0.1, textWidth(String(no), 1) * 1.06))}
              <circle class="noc" cx={bx + TABLE.box + 0.9 + TABLE.ring} {cy} r={TABLE.ring} />
              <text class="no" x={bx + TABLE.box + 0.9 + TABLE.ring} y={cy + (t * CAP_HEIGHT) / 2} font-size={t} text-anchor="middle">{no}</text>
            {/each}{/each}
          {:else}
            {@const n = Math.max(l.what.length, l.b.length)}
            <rect class="tick" x={l.x + TABLE.done} y={l.y + l.tall / 2 - TABLE.box / 2} width={TABLE.box} height={TABLE.box} />
            <text class="cell b" x={l.x + TABLE.mark} y={lineAt(l, n)} text-anchor="middle">{l.n}</text>
            {#each l.what as row, k (k)}{@render words(row, l.x + TABLE.what, lineAt(l, n, k))}{/each}
            <g class:quiet={l.quiet}>{#each l.b as row, k (k)}{@render words(row, l.x + INV.b, lineAt(l, n, k))}{/each}</g>
          {/if}
          <line class="rule light" x1={l.x} y1={l.y + l.tall} x2={l.x + INV.w} y2={l.y + l.tall} />
        {/if}
      {/each}
      {@render carried(next, INV.xs[1] + INV.w, PACK_BOTTOM - 0.6)}
    {:else if pg.legend}
      <!-- The legend: the marks and the abbreviations (v0.9 E173, E234), at the pack's front. -->
      {@const words = packLegend(project)}
      <!-- Every one of them above the page's foot, however many there come to be. -->
      {@const step = Math.min(8.2, (PACK_BOTTOM - 2 - PLATES_TOP - 10) / (Math.max(words.marks.length, words.forms.length) - 1))}
      <text class="cell b" x="10" y={PACK_TOP}>Marks</text>
      {#each words.marks as g, i (g)}
        {@const y = PLATES_TOP + 10 + i * step}
        {@render glyph(g, 15, y - 0.9)}
        {#each cellLines(PACK_MARKS[g][1], 112) as ln, n (n)}<text class="cell" x="24" y={y + n * LINE}>{ln}</text>{/each}
      {/each}
      <text class="cell b" x="152" y={PACK_TOP}>Abbreviations</text>
      {#each words.forms as s, i (s.short)}
        {@const y = PLATES_TOP + 10 + i * step}
        <text class="cell b" x="152" {y}>{s.short}</text>
        {#each cellLines(s.says.replace(/\*/g, ""), 108) as ln, n (n)}<text class="cell" x="176" y={y + n * LINE}>{ln}</text>{/each}
      {/each}
    {:else if pg.together}
      <!-- *Put together* (v0.9 E254): what goes into the enclosure and what's bonded to what, a line to tick for each. A
           bond that isn't needed is ticked *N/A*, as one left blank can't be told from one missed. -->
      {@const G = TOGETHER}
      <text class="cell b" x={G.x} y={PACK_TOP}>{pg.say}</text>
      {#each [[0, "Done"], [G.na - textWidth("N/A", PACK_T) / 2, "N/A"], [G.what, "What"], [G.to, "Bonded to"]] as const as [dx, c] (c)}<text class="cell b" x={G.x + dx} y={PACK_TOP + TABLE.heads}>{c}</text>{/each}
      <line class="rule" x1={G.x} y1={PACK_TOP + TABLE.heads + TABLE.rule} x2={G.x + G.w} y2={PACK_TOP + TABLE.heads + TABLE.rule} />
      {#each pg.together.lines as l, i (i)}
        {@const box = l.y + l.tall / 2 - TABLE.box / 2}
        {#if l.t === "sub"}<text class="cell b" x={G.x} y={lineAt(l, 1)}>{l.text}</text>
        {:else if l.t === "foot"}<text class="cell" x={G.x} y={lineAt(l, 1)}>{l.text}</text>
        {:else}
          <rect class="tick" x={G.x + TABLE.done} y={box} width={TABLE.box} height={TABLE.box} />
          {#if l.na}<rect class="tick" x={G.x + G.na - TABLE.box / 2} y={box} width={TABLE.box} height={TABLE.box} />{/if}
          {#each l.what as w, k (k)}<text class="cell" x={G.x + G.what} y={lineAt(l, l.what.length, k)}>{w}</text>{/each}
          {#if l.to}<text class="cell" x={G.x + G.to} y={lineAt(l, l.what.length)}>{l.to}</text>{/if}
        {/if}
        {#if l.t !== "foot"}<line class="rule light" x1={G.x} y1={l.y + l.tall} x2={G.x + G.w} y2={l.y + l.tall} />{/if}
      {/each}
      {#if pg.together.picture}{@render bonds(pg.together.picture)}{/if}
    {:else if pg.finish}
      <!-- *Finish and sign off* (v0.9 E256): what was ticked at each step's end, checked over, what was built otherwise, and
           who built it and checked it. -->
      {@const F = FINISH}
      {@const rx = F.right.x}
      {@const more = pg.title.endsWith("(continued)")}
      <text class="cell b" x={F.x} y={PACK_TOP}>{pg.say}</text>
      {#each [[0, "Done"], [F.what, "What"]] as const as [dx, c] (c)}<text class="cell b" x={F.x + dx} y={PACK_TOP + TABLE.heads}>{c}</text>{/each}
      <line class="rule" x1={F.x} y1={PACK_TOP + TABLE.heads + TABLE.rule} x2={F.x + F.w} y2={PACK_TOP + TABLE.heads + TABLE.rule} />
      {#each pg.finish as l, i (i)}
        {#if l.t === "sub"}<text class="cell b" x={F.x} y={lineAt(l, 1)}>{l.text}</text>
        {:else}
          <rect class="tick" x={F.x + TABLE.done} y={l.y + l.tall / 2 - TABLE.box / 2} width={TABLE.box} height={TABLE.box} />
          {#each l.words as w, k (k)}<text class="cell" x={F.x + F.what} y={lineAt(l, l.words.length, k)}>{w}</text>{/each}
        {/if}
        <line class="rule light" x1={F.x} y1={l.y + l.tall} x2={F.x + F.w} y2={l.y + l.tall} />
      {/each}
      {#if !more}
        <text class="cell b" x={rx} y={PACK_TOP + TABLE.heads}>Built otherwise than this pack says</text>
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
      {#each railTables(pg, pg.rail.down ?? 0).tables as table, c (c)}<PackTable {table} x={RAIL_TABLES.xs[c]!} w={TABLE.short} />{/each}
      {@render carried(next, RAIL_TABLES.xs[1] + TABLE.short, RAIL_TABLES.foot + (pg.rail.down ?? 0) + 3.2)}
      {#if pg.where}{@render whereBox(pg.where, RAIL_PAGE.side, RAIL_PAGE.plate.y + 2)}{/if}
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
      <text class="cell b" x={RAIL_PAGE.x} y={RAIL_PAGE.foot.title + down}>The rail, as fitted, with its labels{pg.rail.up ? ": turned, its top at the left" : ""}</text>
      <rect class="frame" x={R.rail.x} y={R.rail.y} width={R.rail.w} height={R.rail.h} />
      {#each Array.from({ length: Math.max(0, Math.floor((pg.rail.long - 8) / 25)) }) as _, i (i)}<rect class="slot" x={R.rail.x + (8 + i * 25) * R.k} y={R.rail.y + (17.5 - 3) * R.k} width={18 * R.k} height={6 * R.k} />{/each}
      <line class="lead" x1={R.rail.x} y1={R.rail.y + R.rail.h} x2={R.rail.x} y2={R.low + 2} />
      {#each R.parts as q (q.part.id)}
        {@const light = !q.part.here}
        {#if q.fig}<line class="lead" x1={q.fig.x} y1={q.box.y + q.box.h} x2={q.fig.x} y2={q.fig.y - 2.2} />{/if}
        <rect class="onrail" class:light class:later={q.part.later} x={q.box.x} y={q.box.y} width={q.box.w} height={q.box.h} />
        {#if q.label && (!light || pg.rail.labelled)}
          <!-- Its label (v0.9 E345), where it goes: on the trunking above it, or the backplate; and one on it, where the
               panel has them (v0.9 E950). -->
          {#each [q.label, ...(q.own ? [q.own] : [])] as t, i (i)}
            <rect class="devlabel" x={t.x - t.w / 2} y={t.y} width={t.w} height={t.h} />
            <text class="devtag" x={t.x} y={t.y + t.h / 2} font-size={RAIL_PAGE.tag} text-anchor="middle" dominant-baseline="central" transform={t.up ? `rotate(-90 ${t.x} ${t.y + t.h / 2})` : undefined}>{q.part.tag}</text>
          {/each}
        {:else if q.part.strip}<text class="cell b" x={q.box.x + q.box.w / 2} y={q.box.y + 3} text-anchor="middle">{q.part.tag}</text>{/if}
      {/each}
      <!-- Each one's number in its ring over them all, as it's numbered in the table (v0.9 E935). -->
      {#each R.parts as q (q.part.id)}
        {@const light = !q.part.here}
        <circle class="noc" class:light cx={q.no.x} cy={q.no.y} r={PACK_NO_R} />
        <text class="no" class:light x={q.no.x} y={q.no.y + (PACK_T * CAP_HEIGHT) / 2} font-size={PACK_T} text-anchor="middle">{q.part.no}</text>
      {/each}
      {#each R.parts as q (q.part.id)}{#if q.fig}<text class="cell" x={q.fig.x} y={q.fig.y} text-anchor="middle">{q.fig.text}</text>{/if}{/each}
      <text class="note" x={RAIL_PAGE.x} y={R.low + 4.2 + R.levels * 3.3}>0: the rail's {pg.rail.up ? "top" : "left end"}</text>
    {:else if pg.strip && pg.area}
      <!-- A terminal strip built up piece by piece, numbered as it goes (v0.9 E73): the pick list (its first page), the
           whole backplate small under it in the left column, the fitting list at the right (a marker before each
           terminal's clicked on, a jumper straight after the last terminal it joins), the strip across the foot. -->
      {@const st = pg.strip}
      {@const pick = st.pick ? pickOn(st.pick) : undefined}
      {#if pick}
        <!-- What to pick up (v0.9 E413, E944): a table like the rest, what goes with a block under it behind an arrow. -->
        {@const at = (dx: number) => STRIP_L.x + dx}
        <text class="cell b" x={STRIP_L.x} y={PLATES_TOP}>Pick these up</text>
        {#each [["Qty", 0], ["Pick list", PICK.what], ["Details", PICK.details]] as [w, dx] (w)}<text class="cell b" x={at(Number(dx))} y={pick.heads}>{w}</text>{/each}
        <line class="rule" x1={STRIP_L.x} y1={pick.heads + TABLE.rule} x2={at(PICK.w)} y2={pick.heads + TABLE.rule} />
        {#each pick.lines as l, i (i)}
          {@const n = Math.max(l.what.length, l.details.length)}
          {@const y = lineAt(l, n)}
          {#if l.row.sub}
            <polyline class="under" points="{at(PICK.arrow)},{y - 2.6} {at(PICK.arrow)},{y - 0.9} {at(PICK.arrow + 2)},{y - 0.9}" />
            <polygon class="underhead" points="{at(PICK.arrow + 2.9)},{y - 0.9} {at(PICK.arrow + 1.8)},{y - 1.5} {at(PICK.arrow + 1.8)},{y - 0.3}" />
          {/if}
          <text class="cell b" x={at(l.row.sub ? PICK.own : 0)} {y}>{l.row.n}</text>
          {#each l.what as row, k (k)}<text class="cell" x={at(PICK.what)} y={lineAt(l, n, k)}>{#each row as s, j (j)}<tspan class:b={s.b}>{s.text}</tspan>{/each}</text>{/each}
          {#each l.details as row, k (k)}<text class="cell" x={at(PICK.details)} y={lineAt(l, n, k)}>{row.map((s) => s.text).join("")}</text>{/each}
          {#if l.last}<line class="rule light" x1={STRIP_L.x} y1={l.y + l.tall} x2={at(PICK.w)} y2={l.y + l.tall} />{/if}
        {/each}
      {/if}
      <!-- Where it goes, down to the page's foot, as large as its room takes (v0.9 E578): the whole backplate, the strip
           heavy, what's fitted already light; where you are beside it. -->
      {#if !pick || pick.pictures}
        {@const ov = overFrame(pg.area, pick ? pick.foot + UNDER_PICK.gap : PLATES_TOP, footOf(pg))}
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
      {/if}
      <!-- The fitting list in two columns (v0.9 E578), each its box, its number, its marker and what it is, with what to do
           under it; a step kept whole in a column, the column ended short where it won't fit at its foot. In the one table's
           way (v0.9 E935): what's done over it, its columns' names over a rule, a light one under each, its words plain. -->
      <text class="cell b" x={STRIP_PAGE.cols[0]} y={PLATES_TOP}>{st.say}</text>
      {#each [0, 1].filter((c) => c === 0 || st.lines.some((l) => l.col === 1)) as c (c)}
        {@const x0 = STRIP_PAGE.cols[c]!}
        {#each [["Done", 0], ["#", STRIP_C.no + 1], ["Marker", STRIP_C.marker], ["What", STRIP_C.text]] as [w, dx] (w)}<text class="cell b" x={x0 + Number(dx)} y={PLATES_TOP + STRIP_PAGE.head}>{w}</text>{/each}
        <line class="rule" x1={x0} y1={PLATES_TOP + STRIP_PAGE.head + TABLE.rule} x2={x0 + STRIP_C.w} y2={PLATES_TOP + STRIP_PAGE.head + TABLE.rule} />
      {/each}
      {#each st.lines as l, i (i)}
        {@const x0 = STRIP_PAGE.cols[l.col]!}
        {@const pitch = st.row ?? STRIP_PAGE.row}
        {@const y = PLATES_TOP + STRIP_PAGE.first + l.at * pitch}
        {@const foot = y - 0.9 + (l.rows.length - 0.5) * pitch}
        <rect class="tick" x={x0 + STRIP_C.box} y={y - 0.9 - TABLE.box / 2} width={TABLE.box} height={TABLE.box} />
        <text class="cell b" x={x0 + STRIP_C.no} {y}>{l.no}</text>
        {#if l.unmarked}<text class="cell quiet" x={x0 + STRIP_C.marker + 0.4} {y}>none</text>{/if}
        <!-- Its marker in a pill, a dashed outline round it (v0.9 E578): a marker to pick up; a block of levels has each
             level's in full by the row that says which level it goes on (v0.9 E910). -->
        {#each (l.levels ?? [{ marker: l.marker, row: 0 }]).filter((q) => q.marker) as q (q.row)}
          {@const my = y + q.row * pitch}
          {@const mw = Math.min(STRIP_C.markerW, textWidth(q.marker, MARK_T) + 2)}
          <rect class="pill" x={x0 + STRIP_C.marker - 0.6} y={my - 0.9 - Math.min(3.2, pitch - 0.6) / 2} width={mw} height={Math.min(3.2, pitch - 0.6)} rx="1.6" ry="1.6" />
          <text class="mark" x={x0 + STRIP_C.marker + 0.4} y={my} font-size={MARK_T} style:font-size="{MARK_T}px">{clip(q.marker, STRIP_C.markerW - 1, MARK_T)}</text>
        {/each}
        <!-- Its part, then what to do with it set in under it, in blue (v0.9 E576), a jumper's red; wrapped by the core to its
             column (v0.9 E478), so nothing's cut short. -->
        {#each l.rows as row, k (k)}<text class="cell" class:todo={k >= l.partRows && !l.jumper} class:jump={l.jumper} x={x0 + STRIP_C.text + (k < l.partRows ? 0 : DO_IN)} y={y + k * pitch}>{row}</text>{/each}
        <line class="rule light" x1={x0} y1={foot} x2={x0 + STRIP_C.w} y2={foot} />
      {/each}
      <!-- The strip along the foot, under the two columns: fitted on earlier pages grey, this page's solid, still to come
           outlined. Laid out by the core (v0.9 E571): a third of full size, the next scale down only where it won't fit
           the band's width; its numbers on their markers' side (v0.9 E486, E909) and its notes on from them (v0.9 E554), its band
           as tall as they take. -->
      {@const lay = picLayout(st, STRIP_PAGE.pic)}
      {@const whole = stripBand(pg)}
      {@const sp = { xs: lay.xs, k: lay.k, w: lay.w }}
      {@const band = { y: whole.y + lay.over, h: lay.tall * lay.k }}
      {@const py = band.y}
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
      <!-- Each block's number (v0.9 E486), a bracket's the strip's name, on the side its marker's on (v0.9 E909): its line
           from just into its marker, solid to the block's edge, then dashed, slanting to its number's place and straight on
           to it, its number written along it; its note for the builder (v0.9 E554) on from that in blue, neighbours with the
           same note sharing it. Faint as its piece is where it's fitted on another page. -->
      {#each [{ calls: lay.co, notes: lay.no, way: -1 }, { calls: lay.cu, notes: lay.nu, way: 1 }] as side (side.way)}
        {@const mid = py + band.h / 2}
        {@const edge = mid + (side.way * band.h) / 2}
        {#each side.calls.items as c, n (n)}
          {@const q = st.pic[c.i]!}
          {@const own = mid + side.way * c.edge * sp.k}
          {@const ty = edge + side.way * side.calls.rowAt[c.row]!}
          {@const tx = c.x + (CALL.t * CAP_HEIGHT) / 2}
          <g class="sp-call {q.at}" class:noted={!c.text}>
            {#if c.to !== undefined}{#each ["case", ""] as cls (cls)}<line class="sp-own {cls}" x1={c.from} y1={own} x2={c.from} y2={mid + side.way * c.to * sp.k} />{/each}{/if}
            <polyline class="sp-leader" points="{c.from},{own} {c.from},{edge + side.way * side.calls.clear} {c.x},{edge + side.way * side.calls.lead} {c.x},{ty - side.way * 0.3}" />
            <!-- Its digits' middle on its line, so a line beside it is as far from it either way. -->
            {#if c.text}<text class="sp-callout" x={tx} y={ty} transform="rotate(-90 {tx} {ty})" font-size={CALL.t} text-anchor={side.way < 0 ? "start" : "end"}>{c.text}</text>{/if}
          </g>
        {/each}
        {#each side.notes.items as c, n (n)}
          {@const at = st.pic.slice(c.first, c.last + 1).some((q) => q.at === "now") ? "now" : st.pic[c.first]!.at}
          {@const ny = edge + side.way * (side.calls.h + NOTE.lead + c.row * NOTE.row + NOTE.t / 2)}
          <g class="sp-note {at}">
            {#each c.from as fx, m (m)}
              {@const from = side.calls.items.find((q) => q.i === c.first + m)!}
              <line class="sp-nleader" x1={fx} y1={edge + side.way * (side.calls.rowAt[from.row]! + (from.text ? from.len + 0.5 : -0.3))} x2={fx} y2={ny} />
            {/each}
            <line class="sp-nleader" x1={c.anchor === "start" ? Math.min(...c.from) : c.x} y1={ny} x2={c.anchor === "start" ? c.x : Math.max(...c.from)} y2={ny} />
            <text class="sp-nwords" x={c.anchor === "start" ? c.x + 0.4 : c.x - 0.4} y={ny} font-size={NOTE.t} text-anchor={c.anchor} dominant-baseline="central">{c.text}</text>
          </g>
        {/each}
      {/each}
      <!-- The part of it that's fitted on another page, by the picture (v0.9 E945, ruled 2 Jan 2027, 06:32): a bracket under
           it, and the page it's on. -->
      {#each [{ at: "done", words: `Continued from page ${n + front}` }, { at: "later", words: `Continued on page ${n + 2 + front}` }] as side (side.at)}
        {@const those = st.pic.map((q, i) => ({ q, i })).filter(({ q }) => q.at === side.at)}
        {#if those.length}
          {@const [x1, x2] = [sp.xs[those[0]!.i]! + 0.4, sp.xs[those.at(-1)!.i]! + those.at(-1)!.q.w * sp.k - 0.4]}
          {@const y = STRIP_PAGE.pic.foot - 3.6}
          <polyline class="carry" points="{x1},{y - 0.9} {x1},{y} {x2},{y} {x2},{y - 0.9}" />
          <text class="cell b" x={side.at === "done" ? x2 : x1} y={y + 2.8} text-anchor={side.at === "done" ? "end" : "start"}>{side.words}</text>
        {/if}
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
    {:else if pf}
      <!-- A piece marked out, drilled or fitted to (v0.9 E935): its table, where you are and the key at its foot, and the piece
           at the right, each in the one place on every page, as the core sets them out. -->
      {@const table = layTable(pg)}
      <PackTable {table} x={TABLE.x} w={TABLE.w} right={pg.datum === "right"} />
      {@render carried(next, TABLE.x + TABLE.w, tableFoot(pg) + 2.6)}
      {#if pg.where}{@render whereBox(pg.where, TABLE.x, whereAtFoot(pg.where))}{/if}
      {@render keyIn(pageKey(pg), KEY_AT.x, KEY_AT.w, { foot: footOf() })}
      <PackPiece {pg} f={pf} />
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
  .run.trunking {
    fill: #e4e4e4;
  }
  .run.next {
    fill: none;
    stroke: #999;
    stroke-width: 0.2;
    stroke-dasharray: 1.4 0.9;
  }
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
  /* What goes with a block in the pick list (v0.9 E944), and a strip's part that's on another page (E945). */
  .under,
  .carry {
    fill: none;
    stroke: #000;
    stroke-width: 0.2;
  }
  .underhead {
    fill: #000;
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
  .sp-tag {
    font-family: inherit;
    fill: #000;
  }
  .done .sp-tag,
  .later .sp-tag {
    fill: #8a8f94;
  }
  /* A block's callout over the strip (v0.9 E486): a thin dashed leader, its number along it. */
  /* A number's line over its own block (v0.9 E909), a white edge to it, so it's read across what's drawn there. */
  .sp-own {
    stroke: #000;
    stroke-width: 0.2;
  }
  .sp-own.case {
    stroke: #fff;
    stroke-width: 0.6;
  }
  .sp-leader {
    fill: none;
    stroke: #000;
    stroke-width: 0.15;
    stroke-dasharray: 0.8 0.6;
  }
  .sp-callout {
    font-family: inherit;
    fill: #000;
  }
  .sp-call.noted .sp-leader {
    stroke: #1f5fa8;
  }
  .sp-call.done .sp-own:not(.case),
  .sp-call.later .sp-own:not(.case),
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
    stroke-width: 0.2;
  }
  .no {
    font-weight: bold;
  }
  .edge,
  .frontword {
    paint-order: stroke;
    stroke: #fff;
    stroke-width: 0.5;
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
  .fix {
    fill: #000;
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
  .datum {
    fill: #000;
  }
  /* The way the figures go from a datum (v0.9 E930): by a heading, and along the piece's edge. */
  .way {
    stroke: #000;
    stroke-width: 0.25;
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
