<script lang="ts">
  /**
   * The Needs line (design-v0.4 §2), always along the bottom of Design:
   * what the points need, what the controller has, and what's spare, a
   * shortfall in red. Before there's a controller it says how many
   * channels of each kind the panel needs.
   */
  import { needsLine, spareLevel, spareShares, spareWanted } from "../../core/design";
  import { devicesOnIt, netRows } from "../../core/nettable";
  import type { Editor } from "../editor.svelte";
  import TypeBadge from "./TypeBadge.svelte";

  let { editor }: { editor: Editor } = $props();
  const TYPES = ["DI", "DO", "AI", "AO"] as const;
  const n = $derived(needsLine(editor.project));
  const hasChannels = $derived(TYPES.some((t) => n.have[t]) || n.have.UI > 0 || n.have.UIO > 0);
  /** Every device on a network, a set's each counted, and those to be on one (E792: as Network's table counts them). */
  const comms = $derived((editor.project.networks ?? []).reduce((a, x) => a + devicesOnIt(editor.project, x), 0) + netRows(editor.project).filter((r) => r.kind === "dev" && !r.net).length);
  const nets = $derived((editor.project.networks ?? []).length);
  /**
   * *Spare IO wanted* (v0.9 E317): once it's set, each spare figure gains its share (*UIO 8 · 40 %*), amber where it's
   * below what's wanted. The figures stay here, along Design's foot, not repeated on the controller's page (B11).
   */
  const wanted = $derived(spareWanted(editor.project));
  const shares = $derived(new Map(spareShares(editor.project, n).map((s) => [s.type, s])));
  const below = (t: string) => wanted !== undefined && !!shares.get(t as never)?.below;
  /**
   * The spare numbers carry the warning (v0.9 E359): amber once three quarters of what can be used before the spare
   * wanted is used, red past it, fewer spare than wanted. The badges keep their IO colours, so amber on a number never
   * means DO.
   */
  function level(t: string): "" | "near" | "past" {
    const sh = shares.get(t as never);
    return sh ? spareLevel(sh, wanted) : "";
  }
  /** The bar's spare %, the same way: the least share of the kinds there are, amber or red by the worst. */
  const worst = $derived([...shares.keys()].map((t) => level(t)).reduce<"" | "near" | "past">((a, b) => (a === "past" || b === "past" ? "past" : a || b), ""));
  const least = $derived(shares.size ? Math.min(...[...shares.values()].map((x) => x.share)) : 0);
  const hint = (t: string) => (wanted === undefined ? undefined : `${n.have[t as never]} channels, ${(n.have[t as never] as number) - (n.spare[t as never] as number)} needed, ${n.spare[t as never]} spare; ${Math.ceil(((n.have[t as never] as number) * wanted) / 100)} wanted${level(t) ? ": below what's wanted" : ""}`);
</script>

<div class="needs">
  <!-- Each kind's badge in its IO colour all along the bar (v0.9 E359, mock-up x8-needs-line): Needs, Have and Spare. -->
  <span class="k">Needs</span>
  {#each TYPES as t (t)}<span class="kv"><TypeBadge type={t} /> {n.needs[t]}</span>{/each}
  {#if hasChannels}
    <span class="k">Have</span>
    {#each TYPES as t (t)}{#if n.have[t]}<span class="kv"><TypeBadge type={t} /> {n.have[t]}</span>{/if}{/each}
    {#if n.have.UI}<span class="kv"><TypeBadge type="UI" /> {n.have.UI}</span>{/if}
    {#if n.have.UIO}<span class="kv"><TypeBadge type="UIO" /> {n.have.UIO}</span>{/if}
    <span class="k">Spare</span>
    {#each TYPES as t (t)}
      {#if n.spare[t] < 0}
        <span class="kv"><TypeBadge type={t} /> <span class="num past" title="Not enough {t} channels for the points that need them">short {-n.spare[t]}</span></span>
      {:else if n.have[t]}
        <span class="kv"><TypeBadge type={t} /> <span class="num {level(t)}" title={hint(t)}>{n.spare[t]}</span></span>
      {/if}
    {/each}
    {#if n.have.UI}<span class="kv"><TypeBadge type="UI" /> <span class="num {level('UI')}" title={hint("UI") ?? "Universal inputs left after covering a shortfall of DI or AI"}>{n.spare.UI}</span></span>{/if}
    {#if n.have.UIO}<span class="kv"><TypeBadge type="UIO" /> <span class="num {level('UIO')}" title={hint("UIO") ?? "Universal channels left after covering any shortfall"}>{n.spare.UIO}</span></span>{/if}
    {#if wanted !== undefined && shares.size}<span class="pct"> · <span class="num {worst}">{least} %</span>, {wanted} % wanted</span>{/if}
  {:else}
    <span class="hint">No controller yet: these are the channels the panel needs.</span>
  {/if}
  <span class="grow"></span>
  {#if comms}
    <span class="hint">Comms: {comms} device{comms === 1 ? "" : "s"}{nets ? ` on ${nets} network${nets === 1 ? "" : "s"}` : ""}</span>
  {/if}
</div>

<style>
  .needs {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 6px 14px;
    border-top: 1px solid var(--line);
    background: var(--raised);
    font-size: 13px;
    white-space: nowrap;
    overflow-x: auto;
  }
  .k {
    color: var(--text-3);
    margin-left: 10px;
  }
  .k:first-child {
    margin-left: 0;
  }
  .kv {
    display: inline-flex;
    align-items: center;
    gap: 4px;
  }
  /* The warning is the number's (v0.9 E359), never its badge's. */
  .num.near {
    color: var(--warn);
    font-weight: 600;
  }
  .num.past {
    color: var(--error);
    font-weight: 600;
  }
  .pct,
  .hint {
    color: var(--text-3);
  }
  .grow {
    flex: 1;
  }
</style>
