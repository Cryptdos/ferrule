<script lang="ts">
  /**
   * A date picked from a month (E776, ruled 30 Dec 2026, 16:44): a small calendar on a box that prints a date, which is
   * still typed as anything is. It writes a date as the set's are written, 30/12/2026.
   */
  import { exportDate } from "../../core/titleblock";
  import { dismiss } from "../dismiss";
  import { portal } from "../portal";

  let { value, onpick, label = "the date" }: { value: string; onpick: (v: string) => void; label?: string } = $props();

  let open = $state(false);
  let cal: HTMLElement | undefined = $state();
  let at = $state({ x: 0, y: 0 });
  /** The month shown: the box's date's, else this one. */
  let year = $state(0);
  let month = $state(0);
  const read = (v: string): Date | undefined => {
    const m = /^\s*(\d{1,2})[/.\- ](\d{1,2})[/.\- ](\d{2,4})\s*$/.exec(v);
    if (!m) return undefined;
    const y = Number(m[3]) < 100 ? 2000 + Number(m[3]) : Number(m[3]);
    const d = new Date(y, Number(m[2]) - 1, Number(m[1]));
    return d.getMonth() === Number(m[2]) - 1 ? d : undefined;
  };
  const same = (a: Date | undefined, b: Date) => !!a && a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
  const now = new Date();
  const mine = $derived(read(value));
  function show(e: MouseEvent) {
    const d = mine ?? now;
    year = d.getFullYear();
    month = d.getMonth();
    const b = (e.currentTarget as HTMLElement).getBoundingClientRect();
    at = { x: Math.max(8, Math.min(window.innerWidth - 236, b.right - 228)), y: b.bottom + 258 > window.innerHeight ? Math.max(8, b.top - 256) : b.bottom + 4 };
    open = !open;
  }
  function step(n: number) {
    const d = new Date(year, month + n, 1);
    year = d.getFullYear();
    month = d.getMonth();
  }
  /** Six weeks from the Monday before the first. */
  const days = $derived(Array.from({ length: 42 }, (_, i) => new Date(year, month, 1 - ((new Date(year, month, 1).getDay() + 6) % 7) + i)));
  /** Written as Ferrule writes one, or as the box has it already where that's with a short year (29/11/26). */
  const short = $derived(/[/.\- ]\d{2}\s*$/.test(value));
  const pick = (d: Date) => ((open = false), onpick(short ? exportDate(d).replace(/\d\d(\d\d)$/, "$1") : exportDate(d)));
</script>

<span class="dp" use:dismiss={{ isOpen: () => open, close: () => (open = false), also: () => [cal] }}>
  <button type="button" class="icon" class:active={open} title="Pick {label}" aria-label="Pick {label}" aria-expanded={open} onclick={show}>
    <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path d="M2.5 4h11v9.5h-11zM2.5 7h11M5 2.5V5M11 2.5V5" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round" /></svg>
  </button>
  {#if open}
    <div class="cal" bind:this={cal} role="dialog" aria-label="Pick {label}" use:portal style:left="{at.x}px" style:top="{at.y}px" onpointerdown={(e) => e.stopPropagation()}>
      <div class="ch">
        <button type="button" aria-label="The month before" onclick={() => step(-1)}>‹</button>
        <strong>{new Date(year, month, 1).toLocaleDateString("en-GB", { month: "long", year: "numeric" })}</strong>
        <button type="button" aria-label="The month after" onclick={() => step(1)}>›</button>
      </div>
      <div class="days">
        {#each ["M", "T", "W", "T", "F", "S", "S"] as d, i (i)}<span class="dow">{d}</span>{/each}
        {#each days as d (d.getTime())}
          <button type="button" class:out={d.getMonth() !== month} class:today={same(now, d)} class:on={same(mine, d)} aria-pressed={same(mine, d)} aria-label={d.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })} onclick={() => pick(d)}>{d.getDate()}</button>
        {/each}
      </div>
      <div class="cf">
        <button type="button" onclick={() => pick(new Date())}>Today</button>
        <button type="button" disabled={!value} onclick={() => ((open = false), onpick(""))}>Clear</button>
      </div>
    </div>
  {/if}
</span>

<style>
  .dp {
    flex: none;
  }
  .icon {
    border: none;
    background: none;
    padding: 4px;
    color: var(--text-2);
    border-radius: 3px;
    display: grid;
    place-items: center;
  }
  .icon:hover,
  .icon.active {
    background: var(--hover);
    color: var(--text);
  }
  .cal {
    position: fixed;
    z-index: 900;
    width: 228px;
    padding: 8px;
    border: 1px solid var(--line-strong);
    border-radius: 6px;
    background: var(--panel);
    color: var(--text);
    box-shadow: 0 6px 24px var(--shadow);
    font-size: 12px;
  }
  .ch,
  .cf {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 6px;
  }
  .ch button {
    width: 26px;
    padding: 0;
    line-height: 22px;
  }
  .cf {
    margin-top: 6px;
  }
  .days {
    display: grid;
    grid-template-columns: repeat(7, 1fr);
    gap: 1px;
    margin-top: 6px;
  }
  .dow {
    text-align: center;
    color: var(--text-3);
    line-height: 20px;
  }
  .days button {
    border: 1px solid transparent;
    background: none;
    padding: 0;
    line-height: 22px;
    border-radius: 3px;
    color: var(--text);
  }
  .days button:hover {
    background: var(--hover);
  }
  .days .out {
    color: var(--text-3);
  }
  .days .today {
    border-color: var(--line-strong);
  }
  .days .on {
    background: var(--fill);
    color: var(--on-fill);
  }
</style>
