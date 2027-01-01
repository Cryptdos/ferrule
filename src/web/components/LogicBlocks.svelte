<script lang="ts">
  /**
   * A line of the drawing's logic as blocks (v0.9 E863): what it asks about down the left, *AND* for contacts one after another,
   * *OR* for contacts side by side, a ring where it's asked to be off, and what it works at the right. In Simulate what's so is
   * filled in blue, as a point that's on is on the sheet, and what's holding it off is ringed in amber. A press lights a block,
   * or everything into a gate, on the sheet.
   */
  import type { Logic, Term } from "../../core/logic";
  import type { Chip } from "../../core/logicsaid";
  import { layBlocks, pieceAt } from "../logiclayout";
  import { blockWidth, textWidth } from "../logicwidth";
  import LogicChip from "./LogicChip.svelte";

  let {
    x,
    chip,
    out,
    lit,
    outLit = false,
    holding,
    rung,
    round,
    fresh,
    colour,
    small,
    wants,
    goes,
    ongo,
    onchip,
    ongate,
    onout,
    onhover,
    ontip,
  }: {
    x: Logic;
    chip: (t: Term) => Chip;
    /** What it works, at the end. */
    out: { main: string; sub: string };
    /** Whether a piece is so now, by its place, while Simulate runs. */
    lit?: (path: string) => boolean;
    /** Whether what it works is on now: as the sheet has it. */
    outLit?: boolean;
    holding?: ReadonlySet<string>;
    /** Whether a block's one that was pressed, or one of the parts picked on the sheet. */
    rung?: (t: Term, path: string) => boolean;
    /** What lets it on where it was never to be: the way round. */
    round?: (t: Term) => boolean;
    /** Come since it was marked right. */
    fresh?: (t: Term) => boolean;
    /** A block's edge: the rail's own colour, a channel's IO colour. */
    colour: (t: Term) => string;
    /** What's small beside a block's name: the contact it's by, and whether that's NO or NC. */
    small: (t: Term) => string;
    /** In Simulate, what a rail or a relay that's off is waiting on, or that it's flagged by hand: said in place of its contact, and a press does it. */
    wants?: (t: Term) => string;
    /** Where the contact is: its sheet, and whether that's another than the one that's open. */
    goes: (t: Term, path: string) => { page: number; away: boolean } | undefined;
    ongo: (path: string) => void;
    onchip: (t: Term, path: string) => void;
    ongate: (path: string) => void;
    onout: () => void;
    onhover: (t: Term | null) => void;
    /** What a block is, on a card by it as it's pointed at (ruled 31 Dec 2026, 19:00). */
    ontip: (t: Term | null, path: string, el?: HTMLElement) => void;
  } = $props();
  /** With no contact to name: a selector's tag, a channel; the rest is on its card. */
  const brief = (k: Chip, t: Term) => (t.kind === "switch" ? k.sub.split(" ")[0]! : t.kind === "point" && !/^BMS /.test(k.sub) ? "" : k.sub.replace(/^BMS (output|input|channel) /, ""));
  const beside = (t: Term) => (t.missing ? "not wired" : wants?.(t) || small(t) || brief(chip(t), t));
  const every = (q: Logic, path: string): { t: Term; path: string }[] => (q.op === "and" || q.op === "or" ? q.of.flatMap((y, i) => every(y, `${path}.${i}`)) : q.op === "is" ? [{ t: q, path }] : []);
  /** Its blocks as wide as the longest of them needs. */
  const chipW = $derived(Math.max(120, ...every(x, "0").map(({ t, path }) => blockWidth(chip(t), beside(t), goes(t, path)))));
  const at = $derived(layBlocks(x, chipW));
  /** As wide as it is with what it works said at its end, so it's scrolled only where that's more than there is. */
  const outW = $derived(Math.ceil(textWidth(out.main, "600 12px") + (out.sub ? 7 + textWidth(out.sub, "11px") : 0)) + 2);
  const on = (p: string) => (p === "0" && lit ? outLit : !!lit?.(p));
  /** A piece that's asked for and not wired, or there and wrong, all of it. */
  const gone = (p: string, k: "missing" | "stray") => { const all = (y: Logic | undefined): boolean => !!y && (y.op === "is" ? !!y[k] : (y.op === "and" || y.op === "or") && y.of.every(all)); return all(pieceAt(x, p)); };
</script>

<div class="blocks" style:width="{at.w + 8 + outW}px" style:height="{at.h}px">
  <svg width={at.w + 6} height={at.h} aria-hidden="true">
    {#each at.wires as w (w.path)}
      <line class:lit={on(w.path)} class:back={w.back} class:missing={gone(w.path, "missing")} class:stray={gone(w.path, "stray")} x1={w.x1} x2={w.x2 - (w.not ? 8 : 0)} y1={w.y} y2={w.y} />
      {#if w.not}<circle class:lit={on(w.path)} cx={w.x2 - 4} cy={w.y} r="4" />{/if}
    {/each}
    <path class="arrow" class:lit={on("0")} d="M{at.w - 1},{at.out - 4}l6,4l-6,4z" />
  </svg>
  {#each at.gates as g (g.path)}
    <button class="gate" class:lit={!!lit?.(g.path)} class:back={g.back} style:left="{g.x}px" style:top="{g.y}px" style:width="{g.w}px" style:height="{g.h}px" onclick={() => ongate(g.path)} title="{g.op === "and" ? "All of them: contacts one after another" : "Any of them: contacts side by side"}. Press to light them all on the sheet">{g.op === "and" ? "AND" : "OR"}</button>
  {/each}
  {#each at.chips as c (c.path)}
    {@const t = c.term}
    <LogicChip k={chip(t)} small={beside(t)} at={c} goes={goes(t, c.path)} edge={colour(t)} lit={!!lit?.(c.path)} hold={holding?.has(c.path)} rung={rung?.(t, c.path)} fresh={fresh?.(t)} missing={t.missing} stray={t.stray} round={round?.(t)} want={!t.missing && !!wants?.(t)} onpress={() => onchip(t, c.path)} ongo={() => ongo(c.path)} onpoint={(el) => (onhover(el && t), ontip(el && t, c.path, el ?? undefined))} />
  {/each}
  <button class="out" class:lit={on("0")} style:left="{at.w + 8}px" style:top="{at.out - 12}px" onclick={onout}><span class="main">{out.main}</span><span class="sub">{out.sub}</span></button>
</div>

<style>
  .blocks {
    position: relative;
  }
  svg {
    position: absolute;
    inset: 0;
    overflow: visible;
  }
  line,
  circle {
    stroke: var(--text-3);
    stroke-width: 1.4;
  }
  circle {
    fill: var(--panel);
  }
  .arrow {
    fill: var(--text-3);
  }
  line.back {
    stroke: var(--warn);
    stroke-dasharray: 5 3;
  }
  line.missing {
    stroke: var(--error);
    stroke-dasharray: 5 3;
  }
  line.stray {
    stroke: var(--error);
    stroke-width: 2;
  }
  line.lit,
  circle.lit {
    stroke: var(--sim-pin-edge);
    stroke-width: 2.4;
    stroke-dasharray: none;
  }
  .arrow.lit {
    fill: var(--sim-pin-edge);
  }
  .gate {
    position: absolute;
    padding: 0;
    border: 1.4px solid var(--text-3);
    border-radius: 3px;
    background: var(--panel);
    color: var(--text);
    font-size: 11px;
    font-weight: 700;
    line-height: 1;
  }
  .gate:hover {
    border-color: var(--accent);
  }
  .gate.back {
    border-color: var(--warn);
    color: var(--warn);
  }
  .gate.lit {
    border-color: var(--sim-pin-edge);
    background: color-mix(in srgb, var(--sim-pin-edge) 22%, var(--panel));
  }
  .out {
    position: absolute;
    display: flex;
    align-items: center;
    gap: 7px;
    width: max-content;
    height: 24px;
    padding: 0;
    border: 0;
    background: none;
    color: inherit;
    line-height: 1.2;
  }
  .out .main {
    font-size: 12px;
    font-weight: 600;
  }
  .out .sub {
    font-size: 11px;
    color: var(--text-3);
  }
  .out:hover .main {
    text-decoration: underline;
  }
  .out.lit .main {
    color: color-mix(in srgb, var(--sim-pin-edge) 55%, var(--text));
  }
</style>
