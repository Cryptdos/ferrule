<script lang="ts">
  /** What the controller needs for a point (design-v0.4 §2): DI, DO, AI or AO, each its own colour. */
  let { type }: { type: "DI" | "DO" | "AI" | "AO" } = $props();
</script>

<span class="badge {type.toLowerCase()}">{type}</span>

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
    color: var(--accent);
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
</style>
