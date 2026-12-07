<script lang="ts">
  import { setContext, type Snippet } from "svelte";
  import { AREA_MM, AREA_UNITS, SHEET_MM, UNIT_MM, lineUnits, textUnits } from "../../core/geometry";
  import type { Page, Project, Segment } from "../../core/model";
  import type { Vec } from "../../core/geometry";
  import { blockHalf } from "../../core/blocks";
  import { BLOCK_INSET, blockLabels, connectionDots, fanIn, fannedTextAt, isFieldWire, isScreenWire, labelOnLinkEnd, legLabels, routeOf, wireTexts } from "../../core/wires";
  import { resolveFields } from "../../core/fields";
  import { cloudsOn } from "../../core/ops";
  import { coreCss } from "../../core/wirecolours";
  import { cloudPath } from "../../core/titleblock";
  import ElementView from "./ElementView.svelte";
  import { benchOf, isBar, streamlinedHidesWire } from "../../core/symbols";
  import GaLayer from "./GaLayer.svelte";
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
    colourPrint = false,
    streamlined = false,
    gaPreview = null,
    under,
    over,
    focus = null,
    litLamps = null,
    textAt,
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
    /** Printed in colour (v0.8 E131): wires and busbars in their colours as Colour check has them, black where none, no hatching. */
    colourPrint?: boolean;
    /** A streamlined view (v0.8 E127): the small print hidden, nothing moved. Not on a layout sheet. */
    streamlined?: boolean;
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
    /** Simulate: lamps lit, by schematic id, drawn lit on a door GA (design-v0.3 §4). */
    litLamps?: Set<string> | null;
    /** A wire's number or colour being slid along it (v0.4.x T13): where it shows while dragged. */
    textAt?: (seg: Segment) => number | null;
  } = $props();
  // One rule read where text is drawn (v0.8 E127): Prims reads it for parts' text, this sheet for wires'. A layout
  // sheet is left as it is.
  const simple = $derived(streamlined && !page.ga);
  setContext("streamlined", () => simple);
  const dimDraft = $derived(focus === "annotate");
  const dimAnnotate = $derived(focus === "draft");

  // Line weights and text sizes, in grid units, for the styles below.
  const STYLE_VARS = [
    `--thin: ${lineUnits("thin")}`,
    `--thick: ${lineUnits("thick")}`,
    `--detail: ${textUnits("detail")}px`,
    `--tag: ${textUnits("tag")}px`,
    `--heading: ${textUnits("heading")}px`,
  ].join("; ");
  const dots = $derived(routes ? [] : connectionDots(page));
  const clouds = $derived(cloudsOn(project, page.id));
  const boundaryY = $derived(boundary !== undefined && boundary !== null ? boundary : page.boundaryY);

  /** Field wires (out to plant) are drawn dashed and don't print their number unless asked to. */
  const field = $derived(new Set(page.segments.filter((s) => isFieldWire(page, s)).map((s) => s.id)));

  const onBusbar = (ref: [string, string]) => isBar(page.elements.find((e) => e.id === ref[0]));
  /** Wires from a cable screen are dashed like the screen (26). */
  const screen = $derived(new Set(page.segments.filter((s) => isScreenWire(page, s)).map((s) => s.id)));

  const condById = $derived(new Map(project.conductors.map((c) => [c.id, c])));
  /** What each wire prints: its leg's colour, and its number once per sheet or where its leg's colour differs (v0.6 E4). */
  const labels = $derived(legLabels(project, page, (s) => routes?.get(s.id) ?? routeOf(page, s)));
  /** Wires that share a terminal from the same side are drawn fanned in (v0.6 E46). */
  const fans = $derived(fanIn(page, (s) => routes?.get(s.id) ?? routeOf(page, s)));
  /** Terminal strip lines are drawn over the terminals they cross (v0.2.1 note 1). */
  const drawOrder = $derived([...page.elements.filter((e) => e.symbol !== "strip-line"), ...page.elements.filter((e) => e.symbol === "strip-line")]);
</script>

<rect class="paper" x="0" y="0" width={SHEET_MM.w} height={SHEET_MM.h} />
<Frame />
<TitleBlock {project} {page} streamlined={simple} />
<g transform="translate({AREA_MM.x} {AREA_MM.y}) scale({UNIT_MM})" style={STYLE_VARS}>
  {#if grid}
    <rect class="grid" x="0" y="0" width={AREA_UNITS.w} height={AREA_UNITS.h} fill="url(#ferrule-grid)" />
  {/if}
  {#each page.sections as sec (sec.id)}
    {@const r = sectionRects?.get(sec.id) ?? sec.rect}
    <g class="section" class:dim={dimAnnotate} data-dxf="ANNOTATIONS">
      <rect x={r[0]} y={r[1]} width={r[2]} height={r[3]} />
      {#if sec.label}
        <text x={r[0] + 0.8} y={r[1] + 2}>{resolveFields(sec.label, project)}</text>
      {/if}
    </g>
  {/each}
  {#if boundaryY !== null}
    <!-- Panel boundary: the terminal block, full width; its terminals are cells in it. -->
    <rect class="block" class:dim={dimDraft} x={BLOCK_INSET} y={boundaryY - blockHalf(page)} width={AREA_UNITS.w - BLOCK_INSET * 2} height={blockHalf(page) * 2} />
    {#each blockLabels(page) as l (l.x)}
      <text class="strip" class:dim={dimDraft} x={l.x} y={boundaryY + 0.42} text-anchor={l.anchor}>{l.text}</text>
    {/each}
  {/if}
  {@render under?.()}
  <g class="wires" class:dim={dimDraft} data-dxf="WIRES">
    {#each page.segments as seg (seg.id)}
      {@const pts = routes?.get(seg.id) ?? routeOf(page, seg)}
      {@const fan = fans.get(seg.id)}
      {@const drawn = (fan?.points ?? pts).map((p) => p.join(",")).join(" ")}
      {@const c = condById.get(seg.conductor)}
      <!-- Live wires are red, whatever their core colour: a black or grey core would hide it. -->
      <polyline class:field={field.has(seg.id) && !flow?.has(seg.id)} class:screen={screen.has(seg.id)} class:live={!!live?.has(seg.id)} points={drawn} />
      {#if flow?.has(seg.id)}
        <!-- Current flowing: dashes moving from the live side round to the return (v0.6 E17). A field wire carrying
             current is drawn solid under them, so they read as moving (v0.8 E105); dashed again when it carries none. -->
        <polyline class="flow" class:rev={flow.get(seg.id) === -1} points={drawn} />
      {/if}
      {#if colourCheck || colourPrint}
        <!-- A field wire shows only a colour set on it by hand (v0.8 E90): one left from before it was a field wire isn't used. -->
        {@const css = field.has(seg.id) && !seg.colourSet ? [] : coreCss(seg.colour)}
        {@const line = drawn}
        {#if !css.length}
          <!-- No colour set: drawn hatched grey, so it stands out. -->
          {#if colourCheck}<polyline class="cc-none" points={line} />{/if}
        {:else}
          <polyline class="cc-edge" points={line} />
          <polyline class="cc" points={line} style:stroke={css[0]} />
          {#if css[1]}<polyline class="cc cc-second" points={line} style:stroke={css[1]} />{/if}
        {/if}
      {/if}
      {#if c}
        {@const at = textAt?.(seg) ?? seg.labelAt}
        <!-- Shown by the usual rules, unless the wire says otherwise. The function doesn't print (A26). -->
        {@const label = labels.get(seg.id) ?? {}}
        <!-- Too short for it, ending in a link end: the link end prints it (A27). -->
        {@const carried = at === undefined && labelOnLinkEnd(page, seg, pts, label)}
        {#each carried ? [] : wireTexts(pts, {
          ...label,
          railFrom: onBusbar(seg.from),
          railTo: onBusbar(seg.to),
          ...(at !== undefined ? { labelAt: at } : {}),
        }).filter((t) => !(simple && streamlinedHidesWire(t.role, !!(onBusbar(seg.from) || onBusbar(seg.to))))) as t, i (i)}
          <!-- On a run drawn fanned in, it goes with the run (v0.6 E46). -->
          {@const tat = fannedTextAt(t.at, fan)}
          <text
            class="wirenum"
            data-wiretext={seg.id}
            data-role={t.role}
            class:tagsize={t.size === "tag"}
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
  {#if page.ga}<GaLayer {project} {page} preview={gaPreview} lit={litLamps} />{/if}
  {#each drawOrder as el (el.id)}
    {@const o = offset?.(el.id)}
    <!-- Its DXF layer by what it is (v0.7 E20): a part, an annotation, or a layout item. -->
    <g class:dim={focus && benchOf(el) !== focus} data-dxf={benchOf(el) === "annotate" ? "ANNOTATIONS" : page.ga ? "LAYOUT" : "PARTS"}>
      <ElementView
        el={ops?.[el.id] || positions?.[el.id] !== undefined
          ? { ...el, params: { ...el.params, ...(ops?.[el.id] ? { __op: true } : {}), ...(positions?.[el.id] !== undefined ? { __pos: positions[el.id]! } : {}) } }
          : el}
        {project}
        dx={o?.[0] ?? 0}
        dy={o?.[1] ?? 0}
      />
    </g>
  {/each}
  {#if colourCheck || colourPrint}
    <!-- Busbars in their colour: their own, else their distribution's. Drawn over the parts (v0.8 E133), so a rail is
         its colour, edged as a wire is, not black with a coloured border; its junction dots drawn again on top. -->
    {#each page.elements.filter((e) => isBar(e)) as el (el.id)}
      {@const len = Number(el.params.length) || 0}
      {@const own = String(el.params.colour ?? "")}
      {@const dist = project.distributions.find((d) => d.id === el.params.dist)}
      {@const css = coreCss(own || dist?.colour)}
      <!-- A block or rail is drawn across the sheet: it doesn't turn (v0.6 E5). -->
      {@const line = `${el.pos[0]},${el.pos[1]} ${el.pos[0] + len},${el.pos[1]}`}
      {#if !css.length}
        {#if colourCheck}<polyline class="cc-none bar" points={line} />{/if}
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
  .wires polyline {
    fill: none;
    stroke: #000;
    stroke-width: var(--thin);
    stroke-linejoin: miter;
    stroke-linecap: square;
  }
  .wires polyline.live {
    stroke: #d42020;
    stroke-width: var(--thick);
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
  .wires polyline.field {
    stroke-dasharray: 0.9 0.5;
  }
  .wires polyline.screen {
    stroke-dasharray: 0.6 0.4;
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
</style>
