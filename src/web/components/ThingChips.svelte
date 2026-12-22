<script lang="ts">
  /**
   * What a condition names (v0.8 E347): a search and chips, grouped *Points*, *Coils*, *Contacts*, *Push buttons* and
   * the rest, only what can be on or off and never what's excluded (the point itself, one already in it). A group shows
   * its first dozen until the search narrows it.
   */
  import type { Project } from "../../core/model";
  import type { Thing } from "../../core/points";

  let { project, list, value = "", exclude = [], onpick }: { project: Project; list: Thing[]; value?: string; exclude?: string[]; onpick: (ref: string, e?: Event) => void } = $props();

  let q = $state("");
  const symbolOf = $derived.by(() => {
    const m = new Map<string, string>();
    for (const pg of project.pages) for (const el of pg.elements) m.set(el.id, el.symbol);
    return m;
  });
  const GROUPS: [string, string][] = [
    ["point", "Points"],
    ["coil", "Coils"],
    ["contact", "Contacts"],
    ["pushbutton", "Push buttons"],
    ["selector", "Selectors"],
    ["lamp", "Lamps"],
    ["isolator", "Isolators"],
    ["fuse", "Fuses"],
  ];
  const groupOf = (t: Thing) => (t.kind === "part" ? (symbolOf.get(t.ref) ?? "other") : "point");
  const hit = (t: Thing) => {
    const s = q.trim().toLowerCase();
    return !s || [t.name, t.tag, t.desc, t.point].filter(Boolean).join(" ").toLowerCase().includes(s);
  };
  const shown = $derived(list.filter((t) => !exclude.includes(t.ref) && hit(t)));
  const groups = $derived(GROUPS.map(([k, label]) => ({ k, label, items: shown.filter((t) => groupOf(t) === k) })).filter((g) => g.items.length));
  const MAX = 12;
</script>

<input class="search" type="search" placeholder="Search: a tag, a name" bind:value={q} aria-label="Search what it names" />
{#each groups as g (g.k)}
  <div class="lbl">{g.label} <span class="n">{g.items.length}</span></div>
  <div class="chips">
    {#each g.items.slice(0, q.trim() ? 60 : MAX) as t (t.ref)}<button class="chip" class:on={value === t.ref} title={t.page ? `Sheet ${t.page}` : "Not on a sheet"} onclick={(e) => onpick(t.ref, e)}>{t.name}</button>{/each}
    {#if g.items.length > (q.trim() ? 60 : MAX)}<span class="more">+{g.items.length - (q.trim() ? 60 : MAX)}: search to narrow</span>{/if}
  </div>
{:else}
  <p class="hint">Nothing that can be on or off matches.</p>
{/each}

<style>
  .search {
    width: 100%;
    margin-bottom: 4px;
  }
  .lbl {
    font-size: 12px;
    color: var(--text-2);
    margin: 6px 0 4px;
  }
  .n {
    color: var(--text-3);
  }
  .chips {
    display: flex;
    flex-wrap: wrap;
    gap: 5px;
  }
  .chip {
    border: 1px solid var(--line-strong);
    border-radius: 14px;
    padding: 2px 10px;
    font-size: 12px;
    background: var(--panel);
  }
  .chip.on {
    border-color: var(--accent);
    background: var(--picked);
    color: var(--accent);
  }
  .more,
  .hint {
    font-size: 12px;
    color: var(--text-3);
  }
  .hint {
    margin: 4px 0 0;
  }
</style>
