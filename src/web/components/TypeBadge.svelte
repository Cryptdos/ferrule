<script lang="ts">
  /**
   * What the controller needs for a point (design-v0.4 §2): DI, DO, AI or AO, each its own colour; or a channel that can
   * be more than one, universal, in one of its own (v0.9 E198); *PWR* and *COMMS* grey, as the plant list's (v0.9 E319).
   */
  let { type }: { type: "DI" | "DO" | "AI" | "AO" | "UI" | "UIO" | "PWR" | "COMMS" } = $props();
  const UNIVERSAL: Record<string, string> = { UI: "A universal input: takes a DI or an AI", UIO: "A universal channel: takes any of the four" };
</script>

<span class="badge {type.toLowerCase()}" title={UNIVERSAL[type]}>{type}</span>

<style>
  .badge {
    display: inline-block;
    min-width: 2.4em;
    text-align: center;
    font-size: 11px;
    padding: 0 5px;
    border-radius: 3px;
    border: 1px solid;
  }
  .di {
    color: var(--on-picked);
    background: var(--picked);
    border-color: var(--accent);
  }
  .do {
    color: var(--warn);
    background: var(--warn-bg);
    border-color: var(--warn);
  }
  .ai {
    color: var(--good);
    background: var(--good-bg);
    border-color: var(--good);
  }
  .ao {
    color: var(--violet);
    background: var(--violet-bg);
    border-color: var(--violet);
  }
  .pwr,
  .comms {
    color: var(--text-2);
    background: var(--panel);
    border-color: var(--line-strong);
  }
  .ui,
  .uio {
    color: var(--cyan);
    background: var(--cyan-bg);
    border-color: var(--cyan);
  }
</style>
