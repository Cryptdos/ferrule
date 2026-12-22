<script lang="ts">
  /**
   * A part's device as steps (v0.8 E348), for one part or all those ticked: ***Kind***, then ***What it says*** (what that
   * kind's devices say, narrowed a chip at a time; a coil's at least the poles its parts use), then ***Device***, from the
   * project's and the library's that fit, or ***+ New device***. What isn't offered is listed greyed with why. The
   * library is read when this step offers it (R12), never as a project opens.
   */
  import { deviceRows, rowsNeed, whyNot } from "../../core/devicerows";
  import { deviceCell, kindColumns, DEVICE_COL_LABELS, type DeviceCol, type ProjectDevice } from "../../core/devices";
  import { SUITS } from "../../core/ga";
  import { setDevices } from "../../core/ops";
  import { giveOffer, newDevice, offersOf, type Offer as Cand } from "../newdevice";
  import { deviceLibrary } from "../devices.svelte";
  import type { Editor } from "../editor.svelte";
  import Steps, { type StepDef } from "./Steps.svelte";
  import { picked } from "../stepnext";

  let { editor, keys }: { editor: Editor; keys: string[] } = $props();

  const rows = $derived(deviceRows(editor.project).filter((r) => keys.includes(r.key)));
  const useLib = $derived(editor.project.useDeviceLibrary !== false);
  $effect(() => {
    if (useLib) void deviceLibrary.load();
  });
  /** The kinds a device for every one of them can be. */
  const kinds = $derived(rows.length ? rows.map((r) => r.suits.filter(Boolean)).reduce((a, b) => a.filter((k) => b.includes(k))) : []);
  let kindPick = $state("");
  const kind = $derived(kinds.includes(kindPick) ? kindPick : kinds.length === 1 ? kinds[0]! : "");
  const kindLabel = (k: string) => SUITS.find((s) => s.key === k)?.label ?? k;
  const need = $derived(rowsNeed(editor.project, rows));

  /** The one list of what's offered, Draft's *Device* box's too (v0.9 E225). */
  const all = $derived<Cand[]>(offersOf(editor.project, useLib && deviceLibrary.loaded ? deviceLibrary.list : [], kind));
  const cols = $derived(kind ? kindColumns(kind, all.map((c) => c.d)).filter((c) => new Set(all.map((x) => cellText(x.d, c)).filter(Boolean)).size > 1) : []);
  const cellText = (d: Partial<ProjectDevice>, c: DeviceCol) => {
    const t = deviceCell(d, c, kind);
    return t.unset ? "" : t.text;
  };
  /** What's narrowed: a column's value picked. */
  let filters: Partial<Record<DeviceCol, string>> = $state({});
  let saidAny = $state(false);
  const passes = (c: Cand) => Object.entries(filters).every(([col, v]) => !v || cellText(c.d, col as DeviceCol) === v);
  const reason = (c: Cand): string | undefined => {
    const w = whyNot(editor.project, rows, c.d as ProjectDevice);
    if (w) return w;
    const off = Object.entries(filters).find(([col, v]) => v && cellText(c.d, col as DeviceCol) !== v);
    return off ? `${DEVICE_COL_LABELS[off[0] as DeviceCol]} ${cellText(c.d, off[0] as DeviceCol) || "not set"}` : undefined;
  };
  const offered = $derived(all.filter((c) => !reason(c)));
  const notOffered = $derived(all.filter((c) => !!reason(c)));
  /** Their device, where they share one. */
  const current = $derived(rows.length && rows.every((r) => r.device?.id === rows[0]!.device?.id) ? rows[0]!.device : undefined);

  function give(c: Cand) {
    giveOffer(editor, rows.map((r) => r.key), c, (id) => deviceLibrary.get(id));
  }
  /** Made from the first of them as it's drawn (v0.9 E225), given to them all, and open to be named. */
  const newOne = () => void newDevice(editor, rows.map((r) => r.key));
  const says = (d: Partial<ProjectDevice>) => (kind ? kindColumns(kind, [d]).map((c) => cellText(d, c)).filter(Boolean).join(" · ") : "");

  let open = $state("");
  const steps: StepDef[] = $derived([
    { key: "kind", label: "Kind", hint: "the kind of device it is", answer: kind ? kindLabel(kind) : undefined, auto: kinds.length === 1, ...(kinds.length > 1 ? { clear: () => void (kindPick = "") } : {}) },
    {
      key: "says",
      label: "What it says",
      hint: cols.length ? cols.map((c) => DEVICE_COL_LABELS[c]).join(", ") : "nothing to narrow",
      answer: Object.values(filters).some(Boolean) ? Object.entries(filters).filter(([, v]) => v).map(([c, v]) => `${DEVICE_COL_LABELS[c as DeviceCol]} ${v}`).join(" · ") : saidAny || !cols.length || current ? "Any" : undefined,
      ...(Object.values(filters).some(Boolean) || saidAny ? { clear: () => ((filters = {}), (saidAny = false)) } : {}),
    },
    { key: "device", label: "Device", hint: `${offered.length} that fit`, answer: current?.name, clear: () => { const ks = rows.map((r) => r.key); editor.apply((p) => void setDevices(p, ks, null)); } },
  ]);
</script>

<Steps {steps} bind:open {body} />

{#snippet body(k: string)}
  {#if k === "kind"}
    {#if kinds.length}
      <div class="chips">{#each kinds as kd (kd)}<button class="chip" class:on={kind === kd} onclick={(e) => ((kindPick = kd), picked(e))}>{kindLabel(kd)}</button>{/each}</div>
    {:else}
      <p class="hint">These parts take no one kind of device: tick parts of one kind.</p>
    {/if}
  {:else if k === "says"}
    {#if need.poles}<p class="note">At least {need.poles} pole{need.poles === 1 ? "" : "s"}: {need.by} uses {need.poles}.</p>{/if}
    {#each cols as c (c)}
      {@const vals = [...new Set(all.map((x) => cellText(x.d, c)).filter(Boolean))].sort()}
      <div class="lbl">{DEVICE_COL_LABELS[c]}</div>
      <div class="chips">
        <button class="chip" class:on={!filters[c]} onclick={() => ((filters = { ...filters, [c]: "" }), (saidAny = true))}>Any</button>
        {#each vals as v (v)}<button class="chip" class:on={filters[c] === v} onclick={() => (filters = { ...filters, [c]: v })}>{v}</button>{/each}
      </div>
    {:else}
      <p class="hint">Nothing to narrow: its devices don't differ in what they say.</p>
    {/each}
    <!-- A pick that ends the step (v0.9 E289, R54's P14); a column's chips only narrow, so it's kept open for more. -->
    <button class="link" onclick={(e) => ((saidAny = true), picked(e))}>Any will do</button>
  {:else if k === "device"}
    {#if useLib && !deviceLibrary.loaded}<p class="hint">Reading the library…</p>{/if}
    {#each offered as c (c.id + (c.lib ? "L" : ""))}
      <button class="dev" class:on={!c.lib && current?.id === c.id} onclick={(e) => (give(c), picked(e))}>
        <span class="name">{c.d.name}{#if c.lib}<span class="pill">library</span>{/if}</span>
        <span class="says">{says(c.d) || "says nothing yet"}</span>
      </button>
    {:else}
      <p class="hint">None fits: + New device makes one.</p>
    {/each}
    <button onclick={newOne}>+ New device</button>
    {#if notOffered.length}
      <div class="lbl">Not offered</div>
      {#each notOffered as c (c.id + (c.lib ? "L" : ""))}<div class="dev off"><span class="name">{c.d.name}{#if c.lib}<span class="pill">library</span>{/if}</span><span class="says">{reason(c)}</span></div>{/each}
    {/if}
  {/if}
{/snippet}

<style>
  .chips {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
  }
  .chip {
    border: 1px solid var(--line-strong);
    border-radius: 14px;
    padding: 3px 12px;
    background: var(--panel);
  }
  .chip.on {
    border-color: var(--accent);
    background: var(--picked);
    color: var(--accent);
  }
  .lbl {
    font-size: 12px;
    color: var(--text-2);
    margin: 8px 0 4px;
  }
  .dev {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    width: 100%;
    padding: 6px 10px;
    margin-bottom: 4px;
    border: 1px solid var(--line);
    border-radius: 6px;
    background: var(--panel);
    text-align: left;
  }
  button.dev:hover {
    background: var(--hover);
  }
  .dev.on {
    border-color: var(--accent);
    background: var(--picked);
  }
  .dev.off {
    color: var(--text-3);
  }
  .dev .says {
    font-size: 12px;
    color: var(--text-2);
  }
  .dev.off .says {
    color: var(--text-3);
  }
  .pill {
    margin-left: 6px;
    border: 1px solid var(--line);
    border-radius: 9px;
    padding: 0 6px;
    font-size: 11px;
    color: var(--text-2);
  }
  .note {
    margin: 0 0 6px;
    padding: 6px 8px;
    border-radius: 5px;
    background: var(--picked);
    color: var(--accent);
    font-size: 12px;
  }
  .hint {
    font-size: 12px;
    color: var(--text-3);
    margin: 4px 0;
  }
  .link {
    border: none;
    background: none;
    padding: 0;
    margin-top: 6px;
    color: var(--accent);
    cursor: pointer;
  }
</style>
