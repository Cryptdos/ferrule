<script lang="ts">
  import type { Snippet } from "svelte";
  import { AREA_MM, AREA_UNITS, SHEET_MM, UNIT_MM, lineUnits, textUnits } from "../../core/geometry";
  import type { Page, Project, Segment } from "../../core/model";
  import type { Vec } from "../../core/geometry";
  import { blockHalf, leftOf } from "../../core/blocks";
  import { earthPath } from "../../core/earthdash";
  import { BLOCK_INSET, blockLabels, connectionDots, fanIn, fannedTextAt, isDataCable, isEarthWire, isFieldWire, isScreenWire, routeOf } from "../../core/wires";
  import { resolveFields } from "../../core/fields";
  import { cloudsOn } from "../../core/ops";
  import { sheetWireTexts } from "../../core/wireroom";
  import { withElementIndex } from "../../core/elementindex";
  import { elementTexts } from "../../core/tags";
  import { contactTable, isMaster } from "../../core/xref";
  import { coreCss } from "../../core/wirecolours";
  import { LIVE_NO_COLOUR, liveColours } from "../livecolours";
  import { cloudPath } from "../../core/titleblock";
  import ElementView from "./ElementView.svelte";
  import { benchOf, isBar, localGeometry, sectionTitle } from "../../core/symbols";
  import GaLayer from "./GaLayer.svelte";
  import { GA_ORIGIN, gaFrame, mmToUnits } from "../../core/ga";
  import type { GaItem } from "../../core/model";
  import Frame from "./Frame.svelte";
  import TitleBlock from "./TitleBlock.svelte";

  let {
    project,
    page,
    grid = false,
    offset,
    routes,
    sectionRects = null,
    boundary,
    live = null,
    flow = null,
    ops = null,
    positions = null,
    colourCheck = false,
    gaNames = false,
    gaScreen = undefined,
    around = null,
    simParts = null,
    gaPreview = null,
    under,
    over,
    focus = null,
    faint = undefined,
    litLamps = null,
    textAt,
    colourTextAt,
    bare = false,
  }: {
    project: Project;
    page: Page;
    grid?: boolean;
    /** Temporary drag offset for an element, in grid units. */
    offset?: (id: string) => [number, number] | null;
    /** Temporary routes while dragging, by wire id. */
    routes?: Map<string, Vec[]> | null;
    /** Temporary section rectangles while dragging, by id. */
    sectionRects?: Map<string, [number, number, number, number]> | null;
    /** Temporary boundary height while dragging. */
    boundary?: number | null;
    /** Simulation: wires connected to the supply, by id (each by its node, v0.8 E80). */
    live?: Set<string> | null;
    /** Simulation: wires carrying current, 1 along their route, -1 against it (v0.6 E17). */
    flow?: Map<string, 1 | -1> | null;
    /** Simulation: elements drawn operated (contacts closed or opened, buttons pressed). */
    ops?: Record<string, boolean> | null;
    /** Simulate: the position each selector is in, to box its name in the legend. */
    positions?: Record<string, number> | null;
    /** Colour check: every wire and busbar drawn in its core colour (v0.2.1 note 31). */
    colourCheck?: boolean;
    /** A layout's devices by their names (v0.8 E381): on screen only. */
    gaNames?: boolean;
    /** On the panel's canvas (v0.9 E117): one screen pixel in units, so parts' tags and marks are one size on screen. */
    gaScreen?: number;
    /** The panel's other surfaces drawn round this one (v0.9 E8), each moved by `dx`, `dy` units, at `scale`. */
    around?: { page: Page; dx: number; dy: number; scale: number; w: number; h: number }[] | null;

    /** Simulate's coils and switching parts, live on a layout (v0.9 E11). */
    simParts?: { on: Set<string>; flags: Record<string, "run" | "now">; closed: Map<string, boolean> } | null;
    /** GA items being dragged or sized: where they'd go. */
    gaPreview?: Map<string, GaItem> | null;
    /** Extra drawing in grid units, under the elements (selection boxes). */
    under?: Snippet;
    /** Extra drawing in grid units, over the elements (ghosts, handles). */
    over?: Snippet;
    /**
     * On screen, the workbench being worked in: what can't be picked in it is
     * drawn grey (note 8). Unset for print and previews.
     */
    focus?: "draft" | "annotate" | null;
    /** Parts cut, not yet pasted (v0.9 E756): drawn faint, and the wires between them. */
    faint?: ReadonlySet<string>;
    /** Simulate: lamps lit, by schematic id, drawn lit on a door GA (design-v0.3 §4). */
    litLamps?: Set<string> | null;
    /** A wire's number being slid along it (v0.4.x T13): where it shows while dragged. */
    textAt?: (seg: Segment) => number | null;
    /** A wire's colour being slid on its own (v0.8 E276): where it shows while dragged. */
    colourTextAt?: (seg: Segment) => number | null;
    /** No title block (v0.8 E385) and no sheet's frame (v0.9 E148): printed by itself under an export's head and border, as the build pack's pages are. */
    bare?: boolean;
  } = $props();
  const dimDraft = $derived(focus === "annotate");
  const dimAnnotate = $derived(focus === "draft");
  /** A wire between two parts cut goes with them. */
  const going = (s: Segment): boolean => !!faint && faint.has(s.from[0]) && faint.has(s.to[0]);

  // Line weights and text sizes, in grid units, for the styles below.
  const STYLE_VARS = [
    `--thin: ${lineUnits("thin")}`,
    `--thick: ${lineUnits("thick")}`,
    `--detail: ${textUnits("detail")}px`,
    `--tag: ${textUnits("tag")}px`,
    `--wire: ${textUnits("wire")}px`,
    `--heading: ${textUnits("heading")}px`,
  ].join("; ");
  const dots = $derived(routes ? [] : connectionDots(page));
  const clouds = $derived(cloudsOn(project, page.id));
  const boundaryY = $derived(boundary !== undefined && boundary !== null ? boundary : page.boundaryY);

  /** Field wires (out to plant) are drawn dashed and don't print their number unless asked to. */
  const field = $derived(new Set(page.segments.filter((s) => isFieldWire(page, s)).map((s) => s.id)));

  /** Data cables, a wire to a port, are dotted (v0.8 E147): never taken for a field wire's dashes. */
  const data = $derived(new Set(page.segments.filter((s) => isDataCable(project, page, s)).map((s) => s.id)));
  /** Wires from a cable screen are dashed like the screen (26). */
  const screen = $derived(new Set(page.segments.filter((s) => isScreenWire(page, s)).map((s) => s.id)));

  /** Earth wires, in a dash of their own (E681). */
  const earth = $derived(new Set(page.segments.filter((s) => isEarthWire(project, page, s)).map((s) => s.id)));

  const condById = $derived(new Map(project.conductors.map((c) => [c.id, c])));
  /** What each wire prints: its leg's colour, and its number once per sheet or where its leg's colour differs (v0.6 E4). */
  // Every wire's text, upright and placed where it has room (v0.8 E153): clear of the wires, the parts and each other.
  // Parts found by an index while they're worked out (v0.8 E84, E213): each part's texts and contact table, and the
  // sheet's wire texts, look parts up by id (a wire's size and supply, a link's partner) and would search every sheet.
  // Kept from redraw to redraw while nothing is dragged (v0.8 E234): a drag's routes or a slid text work it out afresh.
  const sliding = $derived(page.segments.some((s) => (textAt?.(s) ?? colourTextAt?.(s)) != null));
  const wireTextMap = $derived(
    withElementIndex(project, () =>
      routes || sliding ? sheetWireTexts(project, page, (s) => routes?.get(s.id) ?? routeOf(page, s), (s) => textAt?.(s) ?? s.labelAt, (s) => colourTextAt?.(s) ?? s.colourAt) : sheetWireTexts(project, page),
    ),
  );
  const partTexts = $derived(
    withElementIndex(project, () => new Map(page.elements.map((el) => [el.id, { texts: elementTexts(el, project), rows: isMaster(el) ? contactTable(project, el) : undefined }]))),
  );
  /** Wires that share a terminal from the same side are drawn fanned in (v0.6 E46). */
  const fans = $derived(fanIn(page, (s) => routes?.get(s.id) ?? routeOf(page, s)));
  /** Terminal strip lines are drawn over the terminals they cross (v0.2.1 note 1). */
  /** A surface on the panel's canvas (v0.9 E12): its drawn size in units, for its own paper. */
  const onCanvas = $derived.by(() => {
    if (!page.surface || !page.ga || !around?.length) return null;
    const f = gaFrame(project, page);
    return { w: mmToUnits(page.ga, f.w), h: mmToUnits(page.ga, f.h) };
  });
  /** The boundary's block, either side of any plant's box over it, as a patch point's is (ruled 30 Dec 2026, 17:17). */
  const blockPieces = $derived.by(() => {
    if (boundaryY === null) return [];
    const half = blockHalf(page);
    const over = page.elements.flatMap((e): [number, number][] => {
      if (e.symbol !== "plant-view") return [];
      const b = localGeometry(e, "").body;
      const [dx, dy] = offset?.(e.id) ?? [0, 0];
      const top = e.pos[1] + dy + b.y;
      return top < boundaryY - half && top + b.h > boundaryY + half ? [[e.pos[0] + dx + b.x, e.pos[0] + dx + b.x + b.w]] : [];
    });
    return leftOf([BLOCK_INSET, AREA_UNITS.w - BLOCK_INSET], over);
  });
  const drawOrder = $derived([...page.elements.filter((e) => e.symbol !== "strip-line"), ...page.elements.filter((e) => e.symbol === "strip-line")]);
</script>

<!-- On the panel's canvas (v0.9 E12) a surface is on paper of its own size, as the others round it are: no sheet. -->
{#if !onCanvas}<rect class="paper" x="0" y="0" width={SHEET_MM.w} height={SHEET_MM.h} />{/if}
<!-- A panel's surface (v0.9 E1) isn't a sheet: no border and no title block; it's on paper only as a view on a layout sheet. -->
{#if !page.surface && !bare}<Frame />{/if}
{#if !bare && !page.surface}<TitleBlock {project} {page} />{/if}
<g transform="translate({AREA_MM.x} {AREA_MM.y}) scale({UNIT_MM})" style={STYLE_VARS}>
  {#if onCanvas}
    <rect class="paper" x={GA_ORIGIN[0] - 6} y={GA_ORIGIN[1] - 9} width={onCanvas.w + 12} height={onCanvas.h + 14} />
  {:else if grid}
    <rect class="grid" x="0" y="0" width={AREA_UNITS.w} height={AREA_UNITS.h} fill="url(#ferrule-grid)" />
  {/if}
  {#each page.sections as sec (sec.id)}
    {@const r = sectionRects?.get(sec.id) ?? sec.rect}
    <g class="section" class:dim={dimAnnotate} data-dxf="ANNOTATIONS">
      <rect x={r[0]} y={r[1]} width={r[2]} height={r[3]} />
      {#if sec.label}
        {@const words = resolveFields(sec.label, project, { page })}
        {@const at = sectionTitle(r, words).at}
        <text x={at[0]} y={at[1]}>{words}</text>
      {/if}
    </g>
  {/each}
  {#if boundaryY !== null}
    <!-- Panel boundary: the terminal block, full width; its terminals are cells in it. -->
    {#each blockPieces as [x0, x1] (x0)}<rect class="block" class:dim={dimDraft} x={x0} y={boundaryY - blockHalf(page)} width={x1 - x0} height={blockHalf(page) * 2} />{/each}
    {#each blockLabels(page) as l (l.x)}
      <text class="strip" class:dim={dimDraft} x={l.x} y={boundaryY + 0.42} text-anchor={l.anchor}>{l.text}</text>
    {/each}
  {/if}
  {@render under?.()}
  <g class="wires" class:dim={dimDraft} data-dxf="WIRES">
    {#if live}
      <!-- Live wires' pale glow (v0.8 E202), all under every wire, so no glow covers another wire. -->
      {#each page.segments.filter((x) => live.has(x.id)) as seg (seg.id)}
        {@const fan = fans.get(seg.id)}
        <polyline class="live-glow" points={(fan?.points ?? routes?.get(seg.id) ?? routeOf(page, seg)).map((p) => p.join(",")).join(" ")} />
      {/each}
    {/if}
    {#each page.segments as seg (seg.id)}
      {@const pts = routes?.get(seg.id) ?? routeOf(page, seg)}
      {@const fan = fans.get(seg.id)}
      {@const drawn = (fan?.points ?? pts).map((p) => p.join(",")).join(" ")}
      {@const c = condById.get(seg.conductor)}
      {@const isLive = !!live?.has(seg.id)}
      <!-- Simulate (v0.8 E202): a live wire thick, in its own colour as drafted, on a pale glow, so a black, grey or
           white one still reads as live; a light one edged dark; one with no colour the stand-in violet. Dead: thin
           and grey. Red is a fault's: nothing is red for being live. -->
      {@const lc = isLive ? liveColours(field.has(seg.id) && !seg.colourSet ? undefined : seg.colour) : null}
      {#if lc?.light}<polyline class="live-edge" points={drawn} />{/if}
      {#if earth.has(seg.id) && !isLive}<path class="earth" class:dead={!!live} class:faint={going(seg)} data-route={drawn} d={earthPath(fan?.points ?? pts)} />{:else}<polyline
        class:field={field.has(seg.id) && !flow?.has(seg.id)}
        class:data={data.has(seg.id) && !flow?.has(seg.id)}
        class:screen={screen.has(seg.id)}
        class:live={isLive}
        class:dead={!!live && !isLive}
        class:faint={going(seg)}
        style:stroke={lc?.css[0]}
        points={drawn}
      />{/if}
      {#if lc?.css[1]}<polyline class="live live-second" style:stroke={lc.css[1]} points={drawn} />{/if}
      {#if flow?.has(seg.id)}
        <!-- Current flowing: dashes moving from the live side round to the return (v0.6 E17), light on a dark wire and
             dark on a light one (v0.8 E202). A field wire carrying current is drawn solid under them, so they read
             as moving (v0.8 E105); dashed again when it carries none. -->
        <polyline class="flow" class:rev={flow.get(seg.id) === -1} class:on-light={!!lc?.light} points={drawn} />
      {/if}
      {#if colourCheck}
        <!-- A field wire shows only a colour set on it by hand (v0.8 E90): one left from before it was a field wire isn't used. -->
        {@const css = field.has(seg.id) && !seg.colourSet ? [] : coreCss(seg.colour)}
        {@const line = drawn}
        {#if !css.length}
          <!-- No colour set: drawn hatched grey, so it stands out. -->
          <polyline class="cc-none" points={line} />
        {:else}
          <polyline class="cc-edge" points={line} />
          <polyline class="cc" points={line} style:stroke={css[0]} />
          {#if css[1]}<polyline class="cc cc-second" points={line} style:stroke={css[1]} />{/if}
        {/if}
      {/if}
      {#if c}
        <!-- Shown by the usual rules, unless the wire says otherwise; the function doesn't print (A26). Too short for it,
             ending in a link end: the link end prints it (A27). Upright, placed where it has room (v0.8 E153). -->
        {#each wireTextMap.get(seg.id) ?? [] as t, i (i)}
          <!-- On a run drawn fanned in, it goes with the run (v0.6 E46). -->
          {@const tat = fannedTextAt(t.at, fan)}
          <text
            class="wirenum"
            data-wiretext={seg.id}
            data-role={t.role}
            class:tagsize={t.size === "tag"}
            class:wiresize={t.size === "wire"}
            x={tat[0]}
            y={tat[1]}
            text-anchor={t.anchor}
            transform={t.vertical ? `rotate(-90 ${tat[0]} ${tat[1]})` : undefined}>{t.text}</text
          >
        {/each}
      {/if}
    {/each}
    {#each dots as d, i (i)}
      <circle cx={d[0]} cy={d[1]} r="0.35" />
    {/each}
  </g>
  <!-- The panel's canvas (v0.9 E12; E8's views): its other surfaces round the one worked on, at 1 to 1, each where it
       sits; notes (a table beside a plate) are left off, this one's too, so they don't fall over the next: they're
       edited in Annotate, where a surface is drawn by itself at its own scale. -->
  {#each around ?? [] as a (a.page.id)}
    <g class="around" transform="translate({a.dx} {a.dy})">
      <!-- On paper, as the surface worked on is, with room for its title and sizes. -->
      <rect class="paper" x={GA_ORIGIN[0] - 6} y={GA_ORIGIN[1] - 9} width={a.w + 12} height={a.h + 14} />
      <GaLayer {project} page={a.page} zoomScale={a.scale} whole={{ plain: false }} lit={litLamps} {ops} {positions} live={simParts} names={gaNames} screen={gaScreen} />
    </g>
  {/each}
  {#if page.ga}<GaLayer {project} {page} preview={gaPreview} lit={litLamps} {ops} {positions} live={simParts} names={gaNames} screen={gaScreen} />{/if}
  {#each around?.length ? [] : drawOrder as el (el.id)}
    {@const o = offset?.(el.id)}
    <!-- Its DXF layer by what it is (v0.7 E20): a part, an annotation, or a layout item. -->
    <g class:dim={focus && benchOf(el) !== focus} class:faint={faint?.has(el.id)} data-dxf={benchOf(el) === "annotate" ? "ANNOTATIONS" : page.ga ? "LAYOUT" : "PARTS"}>
      <ElementView
        el={ops?.[el.id] || positions?.[el.id] !== undefined
          ? { ...el, params: { ...el.params, ...(ops?.[el.id] ? { __op: true } : {}), ...(positions?.[el.id] !== undefined ? { __pos: positions[el.id]! } : {}) } }
          : el}
        {project}
        texts={partTexts.get(el.id)?.texts}
        rows={partTexts.get(el.id)?.rows}
        dx={o?.[0] ?? 0}
        dy={o?.[1] ?? 0}
        aids={focus === "draft"}
      />
    </g>
  {/each}
  {#if colourCheck}
    <!-- Busbars in their colour: their own, else their distribution's. Drawn over the parts (v0.8 E133), so a rail is
         its colour, edged as a wire is, not black with a coloured border; its junction dots drawn again on top. -->
    {#each page.elements.filter((e) => isBar(e)) as el (el.id)}
      {@const len = el.params.drawsAs === "feed" ? 0 : Number(el.params.length) || 0}
      {@const own = String(el.params.colour ?? "")}
      {@const dist = project.distributions.find((d) => d.id === el.params.dist)}
      {@const css = coreCss(own || dist?.colour)}
      <!-- A block or rail is drawn across the sheet: it doesn't turn (v0.6 E5). -->
      {@const line = `${el.pos[0]},${el.pos[1]} ${el.pos[0] + len},${el.pos[1]}`}
      {#if !css.length}
        <polyline class="cc-none bar" points={line} />
      {:else}
        <polyline class="cc-edge bar" points={line} />
        <polyline class="cc bar" points={line} style:stroke={css[0]} />
        {#if css[1]}<polyline class="cc cc-second bar" points={line} style:stroke={css[1]} />{/if}
      {/if}
    {/each}
    <g class="wires">
      {#each dots as d, i (i)}
        <circle cx={d[0]} cy={d[1]} r="0.35" />
      {/each}
    </g>
  {/if}
  {#each clouds as c (c.id)}
    {@const [x, y, w] = c.rect}
    <g class="cloud" class:dim={dimAnnotate} data-dxf="ANNOTATIONS">
      <path d={cloudPath(c.rect)} />
      <polygon points="{x + w + 0.2},{y - 3.2} {x + w + 2.2},{y - 0.2} {x + w - 1.8},{y - 0.2}" />
      <text x={x + w + 0.2} y={y - 0.75} text-anchor="middle">{c.rev}</text>
    </g>
  {/each}
  {@render over?.()}
</g>

<style>
  /* Colour check (v0.2.1 note 31): cores drawn in their colours, a dark edge so white shows. */
  polyline.cc-edge {
    fill: none;
    stroke: #333;
    stroke-width: 0.62;
    stroke-linecap: round;
  }
  polyline.cc {
    fill: none;
    stroke-width: 0.45;
    stroke-linecap: round;
  }
  polyline.cc-second {
    stroke-dasharray: 1 1;
    stroke-linecap: butt;
  }
  polyline.cc-none {
    fill: none;
    stroke: #b0b0b0;
    stroke-width: 0.45;
    stroke-dasharray: 0.4 0.4;
  }
  polyline.bar {
    stroke-width: 0.8;
  }
  polyline.cc-edge.bar {
    stroke-width: 1;
  }

  .paper {
    fill: var(--paper, #fff);
  }
  /* Not pickable in this workbench: grey, about 55% black, still easy to read. */
  .dim {
    opacity: 0.55;
  }
  .faint {
    opacity: 0.3;
  }
  .wires polyline {
    fill: none;
    stroke: #000;
    stroke-width: var(--thin);
    stroke-linejoin: miter;
    stroke-linecap: square;
  }
  .wires polyline.live {
    stroke: #8a5cd6;
    stroke-width: var(--thick);
  }
  /* Simulate (v0.8 E202): dead is thin and grey; live sits on a pale glow, a light wire edged dark. */
  .wires polyline.dead {
    stroke: #a8a8a8;
  }
  /* E228: the glow fainter and narrower, so the wire's own colour reads first; a light wire's edge thin and mid-grey.
     The same values as SIM_LOOK (livecolours.ts), which the Simulate panel's key draws from. */
  .wires polyline.live-glow {
    stroke: #ffe27a;
    stroke-opacity: 0.4;
    stroke-width: calc(var(--thick) * 2.6);
    stroke-linecap: round;
  }
  .wires polyline.live-edge {
    stroke: #8c8c8c;
    stroke-width: calc(var(--thick) + 0.06);
  }
  .wires polyline.live-second {
    stroke-dasharray: 1 1;
    stroke-linecap: butt;
  }
  .wires polyline.flow.on-light {
    stroke: #222;
  }
  .wires polyline.flow {
    stroke: #fff;
    stroke-width: var(--thin);
    stroke-dasharray: 0.5 1;
    stroke-linecap: butt;
    animation: flow 0.6s linear infinite;
  }
  .wires polyline.flow.rev {
    animation-direction: reverse;
  }
  @keyframes flow {
    to {
      stroke-dashoffset: -1.5;
    }
  }
  .wires path.earth {
    fill: #000;
    stroke: none;
  }
  .wires path.earth.dead {
    fill: #a8a8a8;
  }
  .wires polyline.field {
    stroke-dasharray: 0.9 0.5;
  }
  .wires polyline.screen {
    stroke-dasharray: 0.6 0.4;
  }
  /* Round dots, evenly spaced (v0.8 E147): a data cable, plainly not a field wire's dashes. */
  .wires polyline.data {
    stroke-dasharray: 0.01 0.55;
    stroke-linecap: round;
    stroke-width: calc(var(--thin) * 1.6);
  }
  .section rect {
    fill: none;
    stroke: #000;
    stroke-width: var(--thin);
    stroke-dasharray: 1.2 0.6;
  }
  .section text {
    font-family: var(--drawing-font);
    font-size: var(--heading);
    fill: #000;
  }
  .cloud path,
  .cloud polygon {
    fill: none;
    stroke: #000;
    stroke-width: var(--thin);
  }
  .cloud text {
    font-family: var(--drawing-font);
    font-size: var(--tag);
    fill: #000;
  }
  /* Panel boundary: the terminal block. */
  .block {
    fill: none;
    stroke: #000;
    stroke-width: var(--thick);
  }
  .strip {
    font-family: var(--drawing-font);
    font-size: var(--tag);
    fill: #000;
  }
  .wires circle {
    fill: #000;
  }
  .wirenum {
    font-family: var(--drawing-font);
    font-size: var(--detail);
    fill: #000;
  }
  .wirenum.tagsize {
    font-size: var(--tag);
  }
  /* A sheet-column wire number (v0.8 E220). */
  .wirenum.wiresize {
    font-size: var(--wire);
  }
</style>
