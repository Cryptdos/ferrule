<script lang="ts">
  /**
   * One thing the logic asks about, or works, as its block (v0.9 E863): its name, small beside it the contact it's by, and its ↗.
   * In a line's blocks and in a chain alike. A press lights it on the sheet; its ↗, under the pointer or always where it's on
   * another sheet, goes there.
   */
  import type { Chip } from "../../core/logicsaid";
  import { gotoWidth } from "../logicwidth";

  let {
    k,
    small,
    at,
    goes,
    edge,
    lit = false,
    hold = false,
    rung = false,
    fresh = false,
    missing = false,
    stray = false,
    round = false,
    want = false,
    onpress,
    ongo,
    onpoint,
  }: {
    k: Pick<Chip, "main" | "state" | "has" | "not">;
    small: string;
    at: { x: number; y: number; w: number; h: number };
    /** Where it is: its sheet, and whether that's another than the one that's open. */
    goes: { page: number; away: boolean } | undefined;
    /** Its left edge: a rail's own colour, a channel's IO colour. */
    edge?: string;
    /** So now, while Simulate runs; and what's holding its line off. */
    lit?: boolean;
    hold?: boolean;
    /** Pressed, or one of the parts picked on the sheet. */
    rung?: boolean;
    /** Come since its line was marked right. */
    fresh?: boolean;
    /** Asked for, and not wired. */
    missing?: boolean;
    /** There, and shouldn't be. */
    stray?: boolean;
    /** The way round what was never to be. */
    round?: boolean;
    /** What's small beside it is what it's waiting on: a press does it. */
    want?: boolean;
    onpress: () => void;
    ongo: () => void;
    /** Pointed at, for its card; null, left. */
    onpoint: (el: HTMLElement | null) => void;
  } = $props();
</script>

<button class="chip" class:edged={!!edge} class:lit class:hold class:rung class:fresh class:missing class:stray class:round style:left="{at.x}px" style:top="{at.y}px" style:width="{at.w}px" style:height="{at.h}px" style:padding-right="{gotoWidth(goes) + 5}px" style:--edge={edge} onclick={onpress} onpointerenter={(e) => onpoint(e.currentTarget)} onpointerleave={() => onpoint(null)}>
  <span class="main">{#if k.state}{k.main}{#if k.not}<i class="mid">{k.has ? "no" : "not"}</i>{:else}{" "}{/if}{k.state}{:else}{#if k.not}<i>not</i>{/if}{k.main}{/if}</span>
  {#if small}<span class="sub" class:want>{small}</span>{/if}
</button>
{#if goes}<button class="goto" class:away={goes.away} style:left="{at.x + at.w - 4}px" style:top="{at.y + 2}px" onclick={ongo} title={goes.away ? `Go to it, on sheet ${goes.page}` : "Go to it"} aria-label="Go to it">↗{goes.away ? goes.page : ""}</button>{/if}

<style>
  .chip {
    position: absolute;
    display: flex;
    align-items: center;
    gap: 7px;
    min-width: 0;
    padding: 0 7px 0 9px;
    text-align: left;
    border: 1px solid var(--line);
    border-radius: 4px;
    background: var(--raised);
    line-height: 1.2;
    overflow: hidden;
  }
  .edged {
    box-shadow: inset 3px 0 0 var(--edge);
  }
  .chip:hover {
    border-color: var(--accent);
  }
  .main {
    flex: 0 1 auto;
    min-width: 0;
    font-size: 12px;
    font-weight: 600;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .main i {
    margin-right: 4px;
    font-style: normal;
    font-weight: 700;
    color: var(--error);
  }
  .main i.mid {
    margin: 0 4px;
  }
  .sub {
    flex: 0 1000 auto;
    min-width: 0;
    margin-left: auto;
    font-size: 11px;
    color: var(--text-3);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .sub.want {
    color: var(--accent);
    text-decoration: underline dotted;
    text-underline-offset: 2px;
  }
  .lit {
    background: color-mix(in srgb, var(--sim-pin-edge) 24%, var(--panel));
    border-color: var(--sim-pin-edge);
  }
  .fresh {
    background: var(--good-bg);
    border-color: var(--good);
  }
  .missing {
    background: none;
    border: 1.5px dashed var(--error);
    box-shadow: none;
  }
  .missing .sub {
    font-weight: 600;
    color: var(--error);
  }
  .stray {
    border-color: var(--error);
    background: var(--error-bg);
  }
  .hold {
    outline: 2px solid var(--sim-ring);
    outline-offset: 1px;
  }
  .rung {
    outline: 2px solid var(--accent);
    outline-offset: 1px;
  }
  .round {
    outline: 2px solid var(--error);
    outline-offset: 1px;
  }
  /* Its ↗, over its right end: under the pointer, or always where it's on another sheet. */
  .goto {
    position: absolute;
    transform: translateX(-100%);
    height: 19px;
    padding: 0 4px;
    border: 0;
    border-radius: 3px;
    background: var(--raised);
    color: var(--accent);
    font-size: 11.5px;
    line-height: 19px;
    opacity: 0;
  }
  .goto.away,
  .chip:hover + .goto,
  .goto:hover,
  .goto:focus-visible {
    opacity: 1;
  }
  .goto.away {
    color: var(--text-3);
  }
  .goto:hover {
    background: var(--picked);
    color: var(--on-picked);
  }
</style>
