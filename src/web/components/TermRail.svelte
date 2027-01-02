<script lang="ts">
  /**
   * The whole rail, to scale, under the Terminals window's table (v0.9 E403, ruled 23 Dec 2026): drawn from the table
   * only, nothing edited on it; a click picks the row (16:48). Only what's physically there (16:59), each block drawn as
   * its anatomy (`termdraw.ts`: its wire entries and releases or screws, its markers in their carriers, its levels
   * stepped, its fuse or knife, its plug-in points and jumper channel), end brackets and plates; the other parts and
   * strips on the rail faint where they stand, and the space left dimensioned. *Markers*, *Jumpers* and *Potentials* are
   * overlays, potentials as bands in their colours under the blocks (17:01). A small arrow at the rail's start says which
   * side is which, *field* ↑ and *panel* ↓ (17:08): every strip is drawn field side up, an upright rail laid flat (V6).
   * Paper white in both themes (R47); text only where it fits, the rest on hover. It opens with the whole rail in view
   * (*Fit*), and is zoomed with the wheel and moved with a drag as the Network's picture is (v0.9 E903, ruled 1 Jan 2027,
   * 07:24; *2:1* and *4:1* before), in as far as a block's as wide as the pane is high.
   */
  import { dragPan, keepAbout, spaceHeld, wheelZoom } from "../panzoom";
  import type { Project } from "../../core/model";
  import type { BuiltPiece } from "../../core/strips";
  import { jumperLabel } from "../../core/jumpers";
  import { blockSetup, jumperName, jumperSpan, levelName, levelOrder } from "../../core/strips";
  import { FN_WORDS } from "../../core/termrules";
  import { potentials, type RailView } from "../../core/termtable";
  import { channelY, inkOn, stripPieceShapes, TERM_INK, type TermShape } from "../../core/termdraw";
  import { displayTag } from "../../core/tags";
  import { CONDUCTOR_CSS } from "../../core/models3d";

  let {
    project,
    view,
    strip,
    picked,
    overlays,
    zoom = $bindable(0),
    height = 200,
    onpick,
    ongap,
  }: {
    project: Project;
    view: RailView;
    /** The strip being edited; the rest are drawn faint. */
    strip: string;
    /** The rows picked, by block or gap id. */
    picked: ReadonlySet<string>;
    overlays: { markers: boolean; jumpers: boolean; potentials: boolean };
    /** Pixels a mm, or 0 with the whole rail in view. */
    zoom?: number;
    /** The pane's height, px. */
    height?: number;
    onpick: (key: string, strip: string) => void;
    /** A gap's dimension clicked (v0.9 E400): its length typed there, as in its row; where on the screen. */
    ongap?: (key: string, x: number, y: number) => void;
  } = $props();

  const LEFT = 26;
  const RIGHT = 10;
  const TOP = 9;
  /** Text size on the rail, mm: nothing's written where it won't fit. */
  const T = 2.8;

  const els = $derived(new Map(project.pages.flatMap((pg) => (pg.ga ? [] : pg.elements.map((e) => [e.id, e] as const)))));
  const pot = $derived(potentials(project));
  const tall = $derived(Math.max(50, ...view.strips.flatMap((s) => s.pieces.map((p) => p.h + 2 * Math.abs(p.off ?? 0)))));
  const cy = $derived(TOP + tall / 2);
  const bandY = $derived(TOP + tall + 1.5);
  const H = $derived(TOP + tall + (overlays.potentials ? 9 : 3));
  const W = $derived(LEFT + view.length + RIGHT);
  let wrap = $state<HTMLElement | null>(null);
  let pane = $state(0);
  /** The whole rail in view, along and across; and in till a block 6 mm wide is as wide as the pane is high (v0.9 E903). */
  const fit = $derived(Math.max(0.2, Math.min((height - 6) / H, pane ? (pane - 6) / W : Infinity)));
  const most = $derived(Math.max(fit, height / 6));
  const scale = $derived(zoom > 0 ? Math.min(most, Math.max(fit, zoom)) : fit);
  /** Room round it once it's zoomed, as round a sheet: any of it can be anywhere in the pane, so what's under the pointer stays there. */
  const room = $derived(zoom > 0 ? `${Math.max(0, height - 20)}px ${Math.max(0, pane - 20)}px` : "0");
  function zoomBy(times: number, x: number, y: number) {
    const to = Math.min(most, scale * times);
    const all = to <= fit * 1.001;
    keepAbout(wrap, wrap?.querySelector("svg"), scale, all ? fit : to, () => void (zoom = all ? 0 : to), x, y);
  }
  /** Space with the left button moves it too, as the sheet's does; over the picture it's the picture's, never the table's (it ticks a box there). */
  let over = false;
  let space = $state(false);
  function spaceDown(e: KeyboardEvent) {
    if (!over || !spaceHeld(e)) return;
    e.preventDefault();
    e.stopPropagation();
    space = true;
  }
  const X = (along: number) => LEFT + along;

  const tagOf = (id: string | undefined) => {
    const el = id ? els.get(id) : undefined;
    return el ? displayTag(el, project) : "";
  };
  const potFill = (code: string | undefined) => (code ? (CONDUCTOR_CSS[code] ?? "#9aa0a6") : "#b9bec4");
  const fitsAcross = (w: number, text: string, size = T) => text.length * size * 0.62 <= w;

  /** A piece's shapes, in its own place: the one geometry (v0.9 E413), as the layouts and the pack draw it. */
  function shapesOf(s: RailView["strips"][number], p: BuiltPiece): TermShape[] {
    const nums = p.piece?.kind === "block" ? p.piece.levels.map((l) => tagOf(l.on)) : [];
    const all = stripPieceShapes(project, s, p, { numbers: nums, tall });
    return overlays.markers ? all : all.filter((x) => !(x.t === "text" && x.role === "number"));
  }
  const what = (p: BuiltPiece) => {
    if (p.kind !== "block" || p.piece?.kind !== "block") return p.kind === "gap" ? `Gap · ${p.w} mm` : p.kind === "plate" ? (p.partition ? `Partition plate, by itself: ${p.partition.left === "lv" ? "mains" : "extra-low voltage"} to ${p.partition.right === "lv" ? "mains" : "extra-low voltage"}` : "End plate, by itself") : "End bracket, by itself";
    // Its levels in the order they're numbered (09:45; v0.9 E947), each by its place.
    const lv = p.piece.levels;
    const nums = levelOrder(project, lv.length).map((k) => `${lv.length > 1 ? levelName(lv.length, k) : "Level"}: ${tagOf(lv[k]!.on) || "no number"}`);
    return `Block ${p.no} · ${p.fns.map((f) => FN_WORDS[f]).join(" / ")}\n${nums.join("\n")}`;
  };
</script>

{#snippet shape(s: TermShape)}
  {#if s.t === "rect"}
    <rect x={s.x} y={s.y} width={s.w} height={s.h} fill={s.fill} stroke={s.stroke ?? "none"} stroke-width={s.sw ?? 0} rx={s.rx ?? 0} />
  {:else if s.t === "circle"}
    <circle cx={s.cx} cy={s.cy} r={s.r} fill={s.fill} stroke={s.stroke ?? "none"} stroke-width={s.sw ?? 0} />
  {:else if s.t === "line"}
    <line x1={s.x1} y1={s.y1} x2={s.x2} y2={s.y2} stroke={s.stroke} stroke-width={s.sw} />
  {:else if s.t === "poly"}
    <polygon points={s.pts.map(([x, y]) => `${x},${y}`).join(" ")} fill={s.fill} stroke={s.stroke ?? "none"} stroke-width={s.sw ?? 0} />
  {:else}
    <text x={s.x} y={s.y} font-size={s.size} fill={s.fill} text-anchor="middle" dominant-baseline="central" transform={s.turn ? `rotate(-90 ${s.x} ${s.y})` : undefined}>{s.text}</text>
  {/if}
{/snippet}

<svelte:window onkeydowncapture={spaceDown} onkeyup={(e) => spaceHeld(e) && (space = false)} onblur={() => (space = false)} />
<!-- svelte-ignore a11y_no_static_element_interactions -->
<div
  class="wrap"
  class:spacing={space}
  style:height="{height}px"
  bind:this={wrap}
  bind:clientWidth={pane}
  use:wheelZoom={{ by: zoomBy }}
  use:dragPan={{ space: () => space }}
  onpointerenter={() => (over = true)}
  onpointerleave={() => ((over = false), (space = false))}
>
  <div class="room" style:padding={room}>
  <svg class="rail" viewBox="0 0 {W} {H}" width={W * scale} height={H * scale} role="img" aria-label="{view.name}: the whole length, to scale">
    <defs>
      <pattern id="gnye" width="2.4" height="2.4" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
        <rect width="2.4" height="2.4" fill="#4f9a3c" /><rect width="1.2" height="2.4" fill="#e2c21e" />
      </pattern>
      <marker id="dimarr" viewBox="0 0 6 6" refX="6" refY="3" markerWidth="4" markerHeight="4" orient="auto-start-reverse"><path d="M0 0 L6 3 L0 6 z" fill="#1f5fd0" /></marker>
    </defs>
    <rect x="0" y="0" width={W} height={H} fill="#fff" />
    <!-- The rail itself: its flanges, and its slots at 25 mm. -->
    <rect x={X(0)} y={cy - 17.5} width={view.length} height="35" fill="#d5d9dd" stroke="#9aa0a6" stroke-width="0.3" />
    <line x1={X(0)} x2={X(view.length)} y1={cy - 15.5} y2={cy - 15.5} stroke="#b4b9be" stroke-width="0.4" />
    <line x1={X(0)} x2={X(view.length)} y1={cy + 15.5} y2={cy + 15.5} stroke="#b4b9be" stroke-width="0.4" />
    {#each Array.from({ length: Math.max(0, Math.floor((view.length - 5) / 25)) }, (_, i) => i) as i (i)}
      <rect x={X(i * 25 + 5)} y={cy - 2.6} width="15" height="5.2" rx="2.6" fill="#f7f8f9" stroke="#a7acb2" stroke-width="0.25" />
    {/each}
    <!-- The field side's arrow at the rail's start (17:08). -->
    <g class="side">
      <line x1="8" y1={cy - 3} x2="8" y2={TOP + 1.5} stroke="#1f5fd0" stroke-width="0.6" marker-end="url(#dimarr)" />
      <text x="10.5" y={TOP + 4} font-size={T} fill="#1f5fd0">field</text>
      <line x1="8" y1={cy + 3} x2="8" y2={TOP + tall - 1.5} stroke="#1f5fd0" stroke-width="0.6" marker-end="url(#dimarr)" />
      <text x="10.5" y={TOP + tall - 2} font-size={T} fill="#1f5fd0">panel</text>
    </g>
    <!-- The other parts on the rail, faint where they stand. -->
    {#each view.others as o (o.id)}
      {@const h = Math.min(tall, 60)}
      <g class="other">
        <rect x={X(o.from)} y={cy - h / 2} width={o.to - o.from} height={h} fill="#f3f4f6" stroke="#a3a9b0" stroke-width="0.35" stroke-dasharray="2 1.5" />
        {#if o.label}
          <text x={X((o.from + o.to) / 2)} y={cy} font-size={T} fill="#6b7177" text-anchor="middle" dominant-baseline="central" transform={fitsAcross(o.to - o.from, o.label) ? undefined : `rotate(-90 ${X((o.from + o.to) / 2)} ${cy})`}>{o.label}</text>
        {/if}
        <title>{o.label || "A part"}: {Math.round((o.to - o.from) * 10) / 10} mm</title>
      </g>
    {/each}
    <!-- The strips: the one being edited as it's built, the others faint. -->
    {#each view.strips as s (s.rs.strip)}
      {@const mine = s.rs.strip === strip}
      <g class="strip" class:faint={!mine}>
        {#each s.pieces as p, i (i)}
          {#if p.kind === "gap" && p.piece}
            {@const id = p.piece.id}
            {@const len = `${Math.round(p.w * 10) / 10} mm`}
            <g class="pick" onclick={() => onpick(id, s.rs.strip)} role="button" tabindex="-1" onkeydown={() => {}}>
              <rect x={X(p.at)} y={cy - 22} width={Math.max(1, p.w)} height="44" fill={picked.has(id) && mine ? "rgba(43,123,255,0.12)" : "rgba(0,0,0,0)"} stroke={picked.has(id) && mine ? "#2b7bff" : "none"} stroke-width="0.5" />
              {#if mine && p.w >= 3}
                <!-- Its dimension, clicked: its length typed there, as in its row (v0.9 E400: the rail's one edit). -->
                <g class="gapdim" role="button" tabindex="-1" onclick={(e) => { e.stopPropagation(); onpick(id, s.rs.strip); ongap?.(id, e.clientX, e.clientY); }} onkeydown={() => {}}>
                  <rect x={X(p.at)} y={cy - 23.5} width={Math.max(1, p.w)} height="5.5" fill="rgba(0,0,0,0)" />
                  <line x1={X(p.at) + 0.4} x2={X(p.at + p.w) - 0.4} y1={cy - 19} y2={cy - 19} stroke="#1f5fd0" stroke-width="0.3" marker-start="url(#dimarr)" marker-end="url(#dimarr)" />
                  {#if fitsAcross(p.w - 1, len, T * 0.85)}<text x={X(p.at + p.w / 2)} y={cy - 20.6} font-size={T * 0.85} fill="#1f5fd0" text-anchor="middle">{len}</text>{/if}
                  <title>Gap · {len}: click its dimension to type its length, or type it in its row</title>
                </g>
              {/if}
              <title>Gap · {len}: its length typed in its row, or on its dimension</title>
            </g>
          {:else if p.kind !== "gap"}
            {@const blk = p.piece?.kind === "block" ? p.piece : null}
            {#if blk}
              <g class="block" transform="translate({X(p.at)} {cy})" onclick={() => onpick(blk.id, s.rs.strip)} role="button" tabindex="-1" onkeydown={() => {}}>
                {#each shapesOf(s, p) as sh, k (k)}{@render shape(sh)}{/each}
                {#if picked.has(blk.id) && mine}<rect x="-0.35" y={(p.off ?? 0) - p.h / 2 - 0.35} width={p.w + 0.7} height={p.h + 0.7} fill="rgba(43,123,255,0.14)" stroke="#2b7bff" stroke-width="0.6" />{/if}
                <title>{what(p)}</title>
              </g>
            {:else}
              <g transform="translate({X(p.at)} {cy})">
                {#each shapesOf(s, p) as sh, k (k)}{@render shape(sh)}{/each}
                <title>{what(p)}</title>
              </g>
            {/if}
            {#if blk && overlays.potentials && mine}
              {@const pp = pot(blk.levels[0]!.on)}
              {#if pp}
                <g class="band">
                  <rect x={X(p.at)} y={bandY} width={p.w} height="5.5" fill={potFill(pp.colour)} />
                  {#if fitsAcross(p.w, pp.name, T * 0.8)}<text x={X(p.at + p.w / 2)} y={bandY + 2.75} font-size={T * 0.8} fill={inkOn(potFill(pp.colour))} text-anchor="middle" dominant-baseline="central">{pp.name}</text>{/if}
                  <title>{pp.name}</title>
                </g>
              {/if}
            {/if}
          {/if}
        {/each}
        <!-- Jumpers in their channel (drawn from the strip; made as lanes by v0.9 E402): a tooth where one bridges, a gap where its tooth is out. -->
        {#if overlays.jumpers && mine}
          {#each s.rs.jumpers ?? [] as j (j.id)}
            {@const span = jumperSpan(s.rs, j)}
            {@const xs = span.blocks.map((blk) => s.pieces.find((q) => q.piece?.id === blk.id)).filter((q): q is BuiltPiece => !!q)}
            {#if xs.length > 1}
              {@const first = xs[0]!}
              {@const lv = first.piece?.kind === "block" ? first.piece.levels : [{ fn: "feed" as const }]}
              {@const ly = cy + channelY(first.h, lv, j.level, first.piece?.kind === "block" ? blockSetup(project, s.rs.strip, first.piece).connection : "push", j.channel === 2 ? 2 : undefined) + (first.off ?? 0)}
              <!-- Down in its slot (v0.9 E455: every jumper slot is a recess, ruled 20:10), the slot's width, across each
                   block it bridges end to end; a tooth taken out shows as a gap where it is. -->
              <g class="jumper">
                <rect x={X(first.at + 0.15)} y={ly - 0.7} width={X(xs.at(-1)!.at + xs.at(-1)!.w - 0.15) - X(first.at + 0.15)} height="1.4" fill={TERM_INK.jumper} stroke="#8e1d1d" stroke-width="0.12" />
                {#each xs as q (q.at)}
                  {#if (j.out ?? []).includes(q.piece?.id ?? "")}
                    <rect x={X(q.at + q.w * 0.3)} y={ly - 0.7} width={q.w * 0.4} height="1.4" fill="#fff" stroke="#8e1d1d" stroke-width="0.12" />
                  {/if}
                {/each}
                <title>{jumperLabel(project, s.rs, j)}: {jumperName(s.rs, j)}</title>
              </g>
            {/if}
          {/each}
        {/if}
      </g>
    {/each}
    <!-- The space left, dimensioned. -->
    {#each view.free.filter((f) => f.to - f.from >= 8) as f (f.from)}
      {@const len = Math.round((f.to - f.from) * 10) / 10}
      {@const label = `${len} mm free`}
      <g class="dim">
        <line x1={X(f.from) + 0.5} x2={X(f.to) - 0.5} y1={TOP - 5} y2={TOP - 5} stroke="#1f5fd0" stroke-width="0.35" marker-start="url(#dimarr)" marker-end="url(#dimarr)" />
        {#if fitsAcross(f.to - f.from - 4, label)}<text x={X((f.from + f.to) / 2)} y={TOP - 6.4} font-size={T} fill="#1f5fd0" text-anchor="middle">{label}</text>{/if}
        <title>{label}</title>
      </g>
    {/each}
  </svg>
  </div>
</div>

<style>
  .wrap {
    /* In the pane's middle, top to bottom, where it's less high than it. */
    display: grid;
    align-content: safe center;
    justify-content: safe start;
    background: #fff;
    border-radius: 3px;
    overflow: auto;
    /* Moved by a drag and the wheel, as a sheet is, with no bars. */
    scrollbar-width: none;
    color: #111;
    user-select: none;
    -webkit-user-select: none;
  }
  .wrap:global(.canmove) {
    cursor: grab;
  }
  .wrap:global(.panning),
  .wrap:global(.panning) :is(.block, .pick, .gapdim),
  .wrap.spacing,
  .wrap.spacing :is(.block, .pick, .gapdim) {
    cursor: grabbing;
  }
  .room {
    display: inline-block;
    vertical-align: top;
  }
  .rail {
    display: block;
    font-family: var(--drawing-font, osifont, sans-serif);
  }
  .rail text {
    pointer-events: none;
  }
  .faint {
    opacity: 0.35;
  }
  .block,
  .pick {
    cursor: pointer;
  }
  .gapdim {
    cursor: text;
  }
</style>
