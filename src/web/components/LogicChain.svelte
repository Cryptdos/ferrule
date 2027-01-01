<script lang="ts" module>
  import type { ChainNode } from "../logicchain";
  /** The room a sheet's chains share: how wide a cause is, a relay, and what they work; and how many relays each leaves room for, so what they work is in line. */
  export interface ChainCols { cause: number; relay: number; works: number; least: number }
  /** Past a cause, and past a relay, its contact's name on the wire. */
  const [STRAIGHT, THROUGH] = [22, 62];
  /** A relay, or a timer: it works others, by its contacts. */
  export const isRelay = (n: ChainNode): boolean => n.out?.kind === "relay" || n.out?.kind === "timer";
  const relaysIn = (nodes: readonly ChainNode[]): number => Math.max(0, ...nodes.filter(isRelay).map((n) => n.depth));
  const lastAt = (cols: ChainCols, relays: number): number => cols.cause + STRAIGHT + Math.max(relays, cols.least) * (cols.relay + THROUGH);
  /** How wide a chain is, all of it. */
  export const chainWidth = (nodes: readonly ChainNode[], cols: ChainCols): number => lastAt(cols, relaysIn(nodes)) + cols.works;
</script>

<script lang="ts">
  /**
   * What works by one thing alone, drawn as the chain it is (v0.9 E863, ruled 31 Dec 2026, 18:44): the cause, the relay in, its
   * contact named on the wire with a ring where it turns it round, what that works. In Simulate what's so is lit, as a line's
   * blocks are. Its columns are the sheet's chains' own, as wide as their words, so they're in line down the sheet.
   */
  import type { Chip } from "../../core/logicsaid";
  import { CHIP_H } from "../logiclayout";
  import LogicChip from "./LogicChip.svelte";

  let {
    nodes,
    chip,
    contact,
    cols,
    lit,
    rung,
    small,
    goes,
    ongo,
    ontip,
    onpress,
    oncontact,
  }: {
    nodes: ChainNode[];
    /** How each is said. */
    chip: (n: ChainNode) => Pick<Chip, "main" | "state" | "has" | "not">;
    /** A contact as it's printed, `/1`, and whether it's closed at rest. */
    contact: (id: string) => { name: string; nc: boolean };
    /** How wide its first column is, a relay's, and what they work's. */
    cols: ChainCols;
    /** Whether a thing's on now, while Simulate runs. */
    lit?: (n: ChainNode) => boolean;
    rung?: (n: ChainNode) => boolean;
    small: (n: ChainNode) => string;
    goes: (n: ChainNode) => { page: number; away: boolean } | undefined;
    ongo: (n: ChainNode) => void;
    onpress: (n: ChainNode) => void;
    ontip: (n: ChainNode | null, el?: HTMLElement) => void;
    oncontact: (id: string) => void;
  } = $props();

  const last = $derived(lastAt(cols, relaysIn(nodes)));
  const x = (n: ChainNode): number => (n.depth === 0 ? 0 : isRelay(n) ? cols.cause + STRAIGHT + (n.depth - 1) * (cols.relay + THROUGH) : last);
  const w = (n: ChainNode): number => (n.depth === 0 ? cols.cause : isRelay(n) ? cols.relay : cols.works);
  const y = (row: number): number => row * (CHIP_H + 5);
  const by = $derived(new Map(nodes.map((n) => [n.id, n])));
  const h = $derived(Math.max(...nodes.map((n) => y(n.row))) + CHIP_H);
</script>

<div class="chain" style:height="{h}px" style:width="{last + cols.works}px">
  <svg width={last + cols.works} height={h} aria-hidden="true">
    {#each nodes.filter((n) => n.from !== undefined) as n (n.id)}
      {@const p = by.get(n.from!)!}
      {@const [x1, x2, y1, y2] = [x(p) + w(p), x(n), y(p.row) + CHIP_H / 2, y(n.row) + CHIP_H / 2]}
      {@const not = n.on !== p.on}
      <path class:lit={lit?.(n)} d={y1 === y2 ? `M${x1} ${y1}H${x2 - (not ? 8 : 0)}` : `M${x1 + 8} ${y1}V${y2}H${x2 - (not ? 8 : 0)}`} />
      {#if not}<circle class:lit={lit?.(n)} cx={x2 - 4} cy={y2} r="4" />{/if}
    {/each}
  </svg>
  {#each nodes as n (n.id)}
    {#if n.contact}
      {@const c = contact(n.contact)}
      {@const p = by.get(n.from!)!}
      <button class="ct" style:left="{x(p) + w(p) + 12}px" style:top="{y(n.row) - 4}px" style:width="{THROUGH - 22}px" onclick={() => oncontact(n.contact!)} title="Its contact {c.name}, {c.nc ? "normally closed: it opens as the relay goes in" : "normally open: it closes as the relay goes in"}. Press to light it on the sheet">{c.name} {c.nc ? "NC" : "NO"}</button>
    {/if}
    <LogicChip k={chip(n)} small={small(n)} at={{ x: x(n), y: y(n.row), w: w(n), h: CHIP_H }} goes={goes(n)} lit={lit?.(n)} rung={rung?.(n)} onpress={() => onpress(n)} ongo={() => ongo(n)} onpoint={(el) => ontip(el && n, el ?? undefined)} />
  {/each}
</div>

<style>
  .chain {
    position: relative;
  }
  svg {
    position: absolute;
    inset: 0;
    overflow: visible;
  }
  path,
  circle {
    stroke: var(--text-3);
    stroke-width: 1.4;
  }
  path {
    fill: none;
  }
  circle {
    fill: var(--panel);
  }
  .lit {
    stroke: var(--sim-pin-edge);
    stroke-width: 2.4;
  }
  .ct {
    position: absolute;
    height: 15px;
    padding: 0;
    border: 0;
    background: none;
    color: var(--text-2);
    font-size: 11px;
    line-height: 15px;
    text-align: center;
    white-space: nowrap;
  }
  .ct:hover {
    color: var(--accent);
    text-decoration: underline;
  }
</style>
