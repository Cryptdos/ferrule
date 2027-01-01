<script lang="ts">
  /**
   * The picked supply, drawn over its settings (v0.9 E868, as on the board of 31 Dec 2026): what it's made at and what feeds
   * that at the top; its conductors as rails in their own colours with their numbers and sizes, what each comes through where it
   * leaves what it comes from; and the supplies made from it at the foot. A press on a rail picks its row, on another supply
   * picks that, and on a part goes to it.
   */
  import { runs } from "../../core/modules";
  import type { PicLine, PicPart, SupplyPic } from "../../core/supplypicture";
  import { colourName, swatchCss } from "../../core/wirecolours";

  let {
    pic,
    picked = [],
    onpick,
    onsupply,
    onpart,
  }: { pic: SupplyPic; picked?: readonly string[]; onpick: (id: string) => void; onsupply: (id: string) => void; onpart: (ref: string) => void } = $props();

  /** How far in a switched one stands, and how tall each is: with room over it for what it comes through. */
  const STEP = 20;
  const tall = (l: PicLine) => (l.parts.length || l.warn ? 44 : 30);
  const at = $derived.by(() => {
    let y = 8;
    const rows = pic.lines.map((l) => {
      const r = { l, x: 14 + l.depth * STEP, top: y, h: tall(l), y: y + tall(l) - 13 };
      y += r.h;
      return r;
    });
    return { rows, h: y + 4, by: new Map(rows.map((r) => [r.l.id, r])) };
  });
  /** Down from the source to its own conductors. */
  const own = $derived(at.rows.filter((r) => !r.l.from));
  let el: HTMLElement | undefined = $state();
  /** The one that's picked brought into sight, where there are more than the room's for. */
  $effect(() => {
    void picked;
    void pic;
    el?.querySelector(".line.on")?.scrollIntoView({ block: "nearest" });
  });
  const words = (p: PicPart) => [p.tag, p.what].filter(Boolean).join(" ");
  const said = (l: PicLine) =>
    [
      l.name,
      ...(l.number ? [`wire number ${l.number}${l.marked ? ", not printed: its wires are marked with its name" : ""}`] : []),
      ...(l.colour ? [colourName(l.colour)] : []),
      ...(l.size ? [`${l.size} mm²`] : []),
      l.sheets.length ? `on sheet${l.sheets.length === 1 ? "" : "s"} ${runs(l.sheets.map((n) => [n, String(n)] as const))}` : "on no sheet",
    ].join(", ");
</script>

{#snippet part(p: PicPart)}<button class="part" onclick={() => onpart(p.ref)} title="Go to it">{words(p)}</button>{/snippet}

<div class="pic" bind:this={el}>
  <div class="head"><strong>{pic.supply.name}</strong><span>{pic.supply.voltage ? `${pic.supply.voltage} V` : "no voltage yet"}</span></div>
  {#if pic.source}
    {@const s = pic.source}
    <div class="from">
      {#if s.of}
        <button class="sup" onclick={() => onsupply(s.of!.id)} title="Pick it">{s.of.name}{#if s.of.volts}{" "}<small>{s.of.volts} V</small>{/if}</button>
        {#each s.parts as p (p.ref)}<i>→</i>{@render part(p)}{/each}
        <i>→</i>
      {/if}
      <button class="src" onclick={() => onpart(s.part.ref)} title="Go to it"><b>{s.part.tag}</b>{#if s.part.what}<span>{s.part.what}</span>{/if}</button>
    </div>
  {:else}
    <p class="none">Nothing on the drawing feeds it yet.</p>
  {/if}
  <div class="lines" style:height="{at.h}px">
    <svg width="100%" height={at.h} aria-hidden="true">
      {#if pic.source && own.length}<path class="drop" d="M6,0V{Math.max(...own.map((r) => r.y))}" />{/if}
      {#each at.rows as r (r.l.id)}
        {@const p = r.l.from ? at.by.get(r.l.from) : undefined}
        {#if p}<path class="drop" d="M{p.x + 10},{p.y + 3}V{r.y}H{r.x}" />{:else if pic.source}<path class="drop" d="M6,{r.y}H{r.x}" />{/if}
      {/each}
    </svg>
    {#each at.rows as { l, x, top, h } (l.id)}
      <button class="line" class:on={picked.includes(l.id)} aria-pressed={picked.includes(l.id)} style:top="{top}px" style:height="{h}px" style:padding-left="{x}px" onclick={() => onpick(l.id)} title={said(l)}>
        <span class="rail">
          <span class="num">{l.marked ? l.name : l.number || "–"}</span>
          {#if !l.marked}<span class="name">{l.name}</span>{/if}
          <span class="bar" class:bare={!l.colour} style:background={swatchCss(l.colour) ?? undefined}></span>
          <span class="size">{l.size ? `${l.size} mm²` : "no size"}</span>
          <span class="on-sheets">{l.sheets.length ? `${l.sheets.length} sheet${l.sheets.length === 1 ? "" : "s"}` : "on no sheet"}</span>
        </span>
      </button>
      {#if l.parts.length || l.warn}
        <span class="through" style:top="{top + 3}px" style:left="{x + 4}px">
          {#each l.parts as p, i (p.ref)}{#if i}<i>then</i>{/if}{@render part(p)}{/each}
          {#if l.warn}<em>{l.warn}</em>{/if}
        </span>
      {/if}
    {/each}
  </div>
  {#if pic.feeds.length}
    <div class="feeds">
      <span>Feeds</span>
      {#each pic.feeds as f (f.id)}<span class="f"><button class="part" onclick={() => onpart(f.by.ref)} title="Go to it">{f.by.tag}</button><i>→</i><button class="sup" onclick={() => onsupply(f.id)} title="Pick it">{f.name}</button></span>{/each}
    </div>
  {/if}
</div>

<style>
  /* Never so much of it that there's no room for the settings. */
  .pic {
    flex: none;
    max-height: 56%;
    overflow: auto;
    padding: 10px 12px;
    border-bottom: 1px solid var(--line);
  }
  .head {
    display: flex;
    align-items: baseline;
    gap: 8px;
    margin-bottom: 8px;
  }
  .head strong {
    font-size: 15px;
  }
  .head span {
    color: var(--text-2);
    font-size: 12.5px;
  }
  button {
    font-size: 12px;
  }
  i {
    font-style: normal;
    color: var(--text-3);
    font-size: 11.5px;
  }
  .from {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 4px 6px;
  }
  .sup {
    padding: 2px 8px;
    border-radius: 10px;
    font-weight: 600;
  }
  .sup small {
    font-weight: 400;
    color: var(--text-3);
  }
  .part {
    border: 0;
    background: none;
    padding: 0;
    color: var(--text-2);
    text-align: left;
  }
  .part:hover,
  .src:hover b {
    text-decoration: underline;
    color: var(--accent);
  }
  .src {
    display: inline-flex;
    align-items: baseline;
    gap: 6px;
    max-width: 100%;
    padding: 3px 8px;
    border-color: var(--text-3);
    border-radius: 3px;
  }
  .src span {
    max-width: 190px;
    color: var(--text-3);
    font-size: 11.5px;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .none {
    margin: 0 0 4px;
    font-size: 12px;
    color: var(--text-3);
  }
  .lines {
    position: relative;
    margin: 0 -6px;
  }
  svg {
    position: absolute;
    inset: 0;
    z-index: 1;
    pointer-events: none;
  }
  .drop {
    fill: none;
    stroke: var(--text-3);
    stroke-width: 1.3;
  }
  .line {
    position: absolute;
    left: 0;
    right: 0;
    display: flex;
    align-items: flex-end;
    padding: 0 6px 0 0;
    border: 0;
    border-radius: 4px;
    background: none;
  }
  .line:hover {
    background: var(--hover);
  }
  .line.on {
    background: var(--picked);
    color: var(--on-picked);
  }
  .rail {
    flex: 1;
    display: flex;
    align-items: center;
    gap: 6px;
    height: 26px;
    min-width: 0;
  }
  .num {
    z-index: 2;
    min-width: 24px;
    padding: 0 5px;
    border: 1px solid var(--line-strong);
    border-radius: 3px;
    background: var(--panel);
    color: var(--text);
    text-align: center;
    font-weight: 600;
    font-variant-numeric: tabular-nums;
  }
  .name {
    min-width: 34px;
    font-weight: 600;
  }
  .bar {
    flex: 1;
    min-width: 20px;
    height: 5px;
    border-radius: 3px;
    outline: 1px solid color-mix(in srgb, var(--text) 22%, transparent);
  }
  .bar.bare {
    background: repeating-linear-gradient(90deg, var(--line-strong) 0 6px, transparent 6px 10px);
    outline: 0;
  }
  .size {
    width: 56px;
    text-align: right;
    white-space: nowrap;
  }
  .on-sheets {
    width: 62px;
    text-align: right;
    font-size: 11px;
    white-space: nowrap;
  }
  .line:not(.on) .size {
    color: var(--text-2);
  }
  .line:not(.on) .on-sheets {
    color: var(--text-3);
  }
  .through {
    position: absolute;
    right: 6px;
    z-index: 2;
    display: flex;
    gap: 5px;
    overflow: hidden;
    white-space: nowrap;
  }
  .through .part,
  .through em {
    font-size: 11.5px;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .through em {
    font-style: normal;
    color: var(--warn);
  }
  .feeds {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 5px 12px;
    margin-top: 6px;
    font-size: 12px;
    color: var(--text-3);
  }
  .f {
    display: inline-flex;
    align-items: center;
    gap: 5px;
  }
</style>
