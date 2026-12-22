<script lang="ts">
  /**
   * The Needs line (design-v0.4 §2), always along the bottom of Design:
   * what the points need, what the controller has, and what's spare, a
   * shortfall in red. Before there's a controller it says how many
   * channels of each kind the panel needs.
   */
  import { needsLine, spareShares, spareWanted } from "../../core/design";
  import type { Editor } from "../editor.svelte";

  let { editor }: { editor: Editor } = $props();
  const TYPES = ["DI", "DO", "AI", "AO"] as const;
  const n = $derived(needsLine(editor.project));
  const hasChannels = $derived(TYPES.some((t) => n.have[t]) || n.have.UI > 0 || n.have.UIO > 0);
  const comms = $derived(editor.project.plant.filter((p) => !p.module && (p.connects === "comms" || p.connects === "both")));
  const nets = $derived(new Set(comms.map((p) => p.network).filter(Boolean)).size);
  /**
   * *Spare IO wanted* (v0.9 E317): once it's set, each spare figure gains its share (*UIO 8 · 40 %*), amber where it's
   * below what's wanted. The figures stay here, along Design's foot, not repeated on the controller's page (B11).
   */
  const wanted = $derived(spareWanted(editor.project));
  const shares = $derived(new Map(spareShares(editor.project, n).map((s) => [s.type, s])));
  const pct = (t: string) => (wanted !== undefined && shares.get(t as never) ? ` · ${shares.get(t as never)!.share} %` : "");
  const below = (t: string) => wanted !== undefined && !!shares.get(t as never)?.below;
  const hint = (t: string) => (below(t) ? `Below the ${wanted} % of spare IO wanted (the controller's page)` : wanted !== undefined ? `Spare ${t}: ${wanted} % wanted` : undefined);
</script>

<div class="needs">
  <span class="k">Needs</span>
  <span>{TYPES.map((t) => `${t} ${n.needs[t]}`).join(" · ")}</span>
  {#if hasChannels}
    <span class="k">Have</span>
    <span>{TYPES.map((t) => `${t} ${n.have[t]}`).join(" · ")}{n.have.UI ? ` · UI ${n.have.UI}` : ""}{n.have.UIO ? ` · UIO ${n.have.UIO}` : ""}</span>
    <span class="k">Spare</span>
    {#each TYPES as t (t)}
      {#if n.spare[t] < 0}
        <span class="pill short" title="Not enough {t} channels for the points that need them">{t} short {-n.spare[t]}</span>
      {:else if n.have[t] || n.needs[t]}
        <span class="pill" class:zero={n.spare[t] === 0} class:below={below(t)} title={hint(t)}>{t} {n.spare[t]}{pct(t)}</span>
      {/if}
    {/each}
    {#if n.have.UI}<span class="pill uio" class:zero={n.spare.UI === 0} class:below={below("UI")} title={hint("UI") ?? "Universal inputs left after covering a shortfall of DI or AI"}>UI {n.spare.UI}{pct("UI")}</span>{/if}
    {#if n.have.UIO}<span class="pill uio" class:zero={n.spare.UIO === 0} class:below={below("UIO")} title={hint("UIO") ?? "Universal channels left after covering any shortfall"}>UIO {n.spare.UIO}{pct("UIO")}</span>{/if}
  {:else}
    <span class="hint">No controller yet: these are the channels the panel needs.</span>
  {/if}
  <span class="grow"></span>
  {#if comms.length}
    <span class="hint">Comms: {comms.length} device{comms.length === 1 ? "" : "s"}{nets ? ` on ${nets} network${nets === 1 ? "" : "s"}` : ""}</span>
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
  .pill {
    padding: 1px 8px;
    border-radius: 10px;
    background: var(--good-bg);
    color: var(--good);
  }
  /* Universal channels, in their own colour (v0.9 E198). */
  .pill.uio {
    background: var(--cyan-bg);
    color: var(--cyan);
  }
  /* None spare (v0.8 E348): grey, not green: colour carries meaning. */
  .pill.zero {
    background: var(--raised);
    color: var(--text-2);
  }
  /* Below the spare wanted (v0.9 E317): amber, a warning's colour. */
  .pill.below {
    background: var(--warn-bg);
    color: var(--warn);
  }
  .pill.short {
    background: var(--error-bg);
    color: var(--error);
    font-weight: 600;
  }
  .hint {
    color: var(--text-3);
  }
  .grow {
    flex: 1;
  }
</style>
