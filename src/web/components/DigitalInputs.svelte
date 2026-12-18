<script lang="ts">
  /**
   * A digital input's voltages (v0.9 E133), a device's and a module's alike (R8): what it wets a volt-free contact at,
   * typed with AC or DC (*12 V DC*), the common ones offered; and what it reads, ticked, others typed. The voltage it
   * wets at it reads, ticked and not taken off. A voltage with no AC or DC, or not a voltage, is refused and said so.
   */
  import { DIGITAL_COMMON, digitalVoltage, sortDigital } from "../../core/model";

  let { wets, reads = [], wetsSaid, readsSaid, onwets, onreads }: {
    wets?: string;
    reads?: string[];
    /** Where its device says one, what it says, in place of the box (R46). */
    wetsSaid?: string;
    readsSaid?: string;
    onwets: (v: string | null) => void;
    onreads: (v: string[]) => void;
  } = $props();

  let bad = $state("");
  const listed = $derived(sortDigital([...DIGITAL_COMMON, ...reads, ...(wets ? [wets] : [])]));
  const why = (t: string) => `${t} isn't a voltage with AC or DC: type it as 12 V DC`;
  function setWets(el: HTMLInputElement) {
    const t = el.value.trim();
    bad = "";
    if (!t) return onwets(null);
    const v = digitalVoltage(t);
    if (!v) {
      bad = why(t);
      el.value = wets ?? "";
      return;
    }
    el.value = v;
    onwets(v);
  }
  function add(el: HTMLInputElement) {
    const t = el.value.trim();
    bad = "";
    if (!t) return;
    const v = digitalVoltage(t);
    if (!v) bad = why(t);
    else onreads(sortDigital([...reads, v]));
    el.value = "";
  }
  const id = `di-${Math.random().toString(36).slice(2, 8)}`;
</script>

<datalist {id}>{#each DIGITAL_COMMON as v (v)}<option value={v}></option>{/each}</datalist>
<div class="di">
  {#if wetsSaid}
    <p class="hint">{wetsSaid}</p>
  {:else}
    <label class="row" title="The voltage it wets a volt-free contact at: typed with AC or DC, the common ones offered">Volt-free, wets at
      <input list={id} value={wets ?? ""} placeholder="e.g. 24 V DC" onchange={(e) => setWets(e.currentTarget)} />
    </label>
  {/if}
  {#if readsSaid}
    <p class="hint">{readsSaid}</p>
  {:else}
    <div class="lbl" title="The voltages its digital inputs read: a plant's digital voltage point on one is offered only these">Reads</div>
    <div class="chips">
      {#each listed as v (v)}
        {@const own = v === wets}
        <label class:on={own || reads.includes(v)} title={own ? "It wets at this, so it reads it" : undefined}><input type="checkbox" checked={own || reads.includes(v)} disabled={own} onchange={(e) => onreads(e.currentTarget.checked ? sortDigital([...reads, v]) : reads.filter((x) => x !== v))} /> {v}</label>
      {/each}
      <input class="other" placeholder="another…" aria-label="Another voltage it reads" onchange={(e) => add(e.currentTarget)} />
    </div>
  {/if}
  {#if bad}<p class="bad">{bad}</p>{/if}
</div>

<style>
  .di {
    display: flex;
    flex-direction: column;
    gap: 6px;
    font-size: 13px;
  }
  .row {
    display: flex;
    align-items: center;
    gap: 8px;
  }
  .row input {
    width: 8em;
  }
  .lbl {
    font-size: 12px;
    color: var(--text-2);
  }
  .chips {
    display: flex;
    flex-wrap: wrap;
    gap: 4px 12px;
    align-items: center;
  }
  .chips label {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    white-space: nowrap;
  }
  .other {
    width: 7em;
  }
  .hint {
    margin: 0;
    font-size: 12px;
    color: var(--text-3);
  }
  .bad {
    margin: 0;
    font-size: 12px;
    color: var(--error);
  }
</style>
