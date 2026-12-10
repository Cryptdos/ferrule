<script lang="ts">
  /**
   * A follow's delay (v0.6 E18): how long, and whether it holds back the
   * point coming on, going off, or both. It starts at *Coming on*.
   */
  import type { IoPoint } from "../../core/model";

  let { point, onchange }: { point: IoPoint; onchange: (patch: { delay?: number; delayFor?: "on" | "off" | "both" }) => void } = $props();
</script>

<span class="delay">
  <label>after <input type="number" min="0" step="0.5" value={point.delay ?? 0} aria-label="Delay, seconds" onchange={(e) => onchange({ delay: Number(e.currentTarget.value) || 0 })} /> s</label>
  <select value={point.delayFor ?? "on"} aria-label="What the delay holds back" title="What the delay holds back: the point coming on (a fan spinning up), going off, or both" onchange={(e) => onchange({ delayFor: e.currentTarget.value as "on" | "off" | "both" })}>
    <option value="on">Coming on</option>
    <option value="off">Going off</option>
    <option value="both">Both</option>
  </select>
</span>

<style>
  .delay {
    display: flex;
    gap: 6px;
    align-items: center;
    font-size: 12px;
    color: var(--text-2);
  }
  label {
    display: flex;
    gap: 4px;
    align-items: center;
  }
  input {
    width: 4.5em;
  }
</style>
