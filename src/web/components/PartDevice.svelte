<script lang="ts">
  /**
   * Parts' right section (v0.9 E473, ruled 25 Dec 2026, 16:58, on mock-up 09): the device of the part picked in its grid,
   * or of the several picked, given to them all at once. Its drop-down; what its drawing says narrowing the devices
   * offered, a column's value at a time (as the fly-out's *What it says* did, E348); the devices that fit, best first,
   * those that don't greyed with why; then its device's data, read only, and *Edit in Devices*. What's offered is what
   * Draft's *Device* box offers (v0.9 E225): the project's and the library's of its kind. A device is edited in the
   * Devices window alone (R12, R48).
   */
  import { deviceRows, rowNeedsDevice, rowsNeed, whyNot } from "../../core/devicerows";
  import { deviceAs } from "../../core/devicefrom";
  import { deviceCell, kindColumns, sizeText, DEVICE_COL_LABELS, type DeviceCol, type ProjectDevice } from "../../core/devices";
  import { drivenBy, drivenText } from "../../core/drives";
  import { narrowings, sharedNarrowing, type Narrowing } from "../../core/narrow";
  import { SUITS } from "../../core/ga";
  import { plantDiffersFromDevice, setDevices, takeDeviceTerminals, tookTerminalsText, useDevicePoint, type TookTerminals } from "../../core/ops";
  import { ioWord, pointsStand } from "../../core/devicepoints";
  import { giveOffer, newDevice, offersOf, type Offer } from "../newdevice";
  import { deviceLibrary } from "../devices.svelte";
  import type { Editor } from "../editor.svelte";
  import Icon from "./Icon.svelte";

  /**
   * `onuser`: what a part or plant that uses its device does clicked (v0.9 E531's *Used by*): Parts picks its row, a plant's
   * page picks that plant.
   */
  let { editor, keys, onuser }: { editor: Editor; keys: string[]; onuser?: (key: string) => void } = $props();

  const every = $derived(deviceRows(editor.project));
  const rows = $derived(every.filter((r) => keys.includes(r.key)));
  const useLib = $derived(editor.project.useDeviceLibrary !== false);
  $effect(() => {
    // Read when it's offered (R12), never as a project opens.
    if (useLib) void deviceLibrary.load();
  });
  /** An earth bar's size is worked out (v0.9 E213): a device only for one of a size of its own. */
  const bySize = $derived(rows.length > 0 && rows.every((r) => !rowNeedsDevice(r)));
  /** The kinds a device for every one of them can be; one picked where they could be more than one. */
  const kinds = $derived(rows.length ? rows.map((r) => r.suits.filter(Boolean)).reduce((a, b) => a.filter((k) => b.includes(k))) : []);
  let kindPick = $state("");
  const kind = $derived(kinds.includes(kindPick) ? kindPick : kinds.length === 1 ? kinds[0]! : "");
  const kindLabel = (k: string) => SUITS.find((s) => s.key === k)?.label ?? k;
  const need = $derived(rowsNeed(editor.project, rows));
  const all = $derived<Offer[]>(offersOf(editor.project, useLib && deviceLibrary.loaded ? deviceLibrary.list : [], kind));
  const cellText = (d: Partial<ProjectDevice>, c: DeviceCol) => {
    const t = deviceCell(d, c, kind);
    return t.unset ? "" : t.text;
  };
  /** What narrows the list: each setting whose devices say more than one thing (`narrow.ts`). */
  const narrows = $derived(kind ? narrowings(kind, all.map((c) => c.d)) : []);
  /**
   * Every setting its kind's devices have that tells them apart (v0.9 E526, as drafted: the list's columns alone): the
   * columns first, the rest (its current flow, what its kind sets on its part, its maker, its mounting) under *More*,
   * folded; a row only where the devices offered differ in it.
   */
  const shownNarrows = $derived(narrows.filter((n) => !n.more));
  const moreNarrows = $derived(narrows.filter((n) => n.more));
  let showMore = $state(false);
  /**
   * Each part's narrowing (v0.9 E524, as drafted: a new pick cleared the chips, so R1-57's was lost as R3-27 was picked
   * with it), kept by its key while Parts is open; it narrows the list and sets nothing on a part. Several picked show
   * a row as they share it, the value they agree on lit, none lit and *(mixed)* where they don't; a chip clicked narrows
   * for them all; one picked again shows its own.
   */
  let narrowBy: Record<string, Record<string, string>> = $state({});
  const eachNarrow = $derived(rows.map((r) => narrowBy[r.key] ?? {}));
  const shared = (key: string) => sharedNarrowing(eachNarrow, key);
  function narrowTo(key: string, value: string) {
    const next = { ...narrowBy };
    for (const r of rows) next[r.key] = { ...(next[r.key] ?? {}), [key]: value };
    narrowBy = next;
  }
  // A new pick starts its kind afresh, folded where it has a device; its narrowing is its own.
  $effect(() => {
    void keys.join(",");
    kindPick = "";
    changing = false;
  });
  const reason = (c: Offer): string | undefined => {
    const w = whyNot(editor.project, rows, c.d as ProjectDevice);
    if (w) return w;
    const off = narrows.find((n) => {
      const sh = shared(n.key);
      return !sh.mixed && !!sh.value && n.of(c.d) !== sh.value;
    });
    return off ? `${off.label} ${off.of(c.d) || "not set"}` : undefined;
  };
  /** How many parts use it: the best first are those most used, the project's before the library's. */
  const used = (c: Offer) => (c.lib ? -1 : every.filter((r) => r.device?.id === c.id).length);
  const offered = $derived(all.filter((c) => !reason(c)).sort((a, b) => used(b) - used(a) || a.d.name.localeCompare(b.d.name, undefined, { numeric: true })));
  const notOffered = $derived(all.filter((c) => !!reason(c)));
  /** Their device, where they share one. */
  const current = $derived.by(() => {
    const d = rows.length && rows.every((r) => r.device?.id === rows[0]!.device?.id) ? rows[0]!.device : undefined;
    return d && deviceAs(editor.project, d);
  });
  const mixed = $derived(rows.length > 1 && !rows.every((r) => r.device?.id === rows[0]!.device?.id));
  const give = (c: Offer | null) => giveOffer(editor, rows.map((r) => r.key), c, (id) => deviceLibrary.get(id));
  /** A plant's card (v0.9 E531): Parts' own on a plant's page, its words a plant's. */
  const ofPlant = $derived(rows.length > 0 && rows.every((r) => r.key.startsWith("plant:")));
  /**
   * Folded once it has a device (v0.9 E531, ruled 23:43: Parts' card folds the same way, so the two stay one card): its
   * drop-down, its data and what uses it; the kinds, the narrowing and the devices that fit behind *Change device ▸*.
   * Open in full while it has none, or several picked differ.
   */
  let changing = $state(false);
  const folded = $derived(!!current && !mixed && !changing);
  /** What uses its device, each a link (v0.9 E531, as E514's *What uses each*): this one marked. */
  const usedBy = $derived(current ? every.filter((r) => r.device?.id === current.id) : []);
  const onePlant = $derived(ofPlant && rows.length === 1 ? editor.project.plant.find((x) => `plant:${x.id}` === rows[0]!.key) : undefined);
  /** Its device's points this plant doesn't use. */
  const notUsed = $derived(new Set(onePlant && current ? pointsStand(onePlant, current).unused.map((q) => q.name) : []));
  const USERS = 6;
  let everyUser = $state(false);
  /** *New from part…* (v0.9 E225, E522): made from the part as it's drawn, given to it, and open to be named. */
  const newOne = () => void newDevice(editor, rows.map((r) => r.key));
  const says = (d: Partial<ProjectDevice>) => (kind ? kindColumns(kind, [d]).map((c) => `${DEVICE_COL_LABELS[c]} ${cellText(d, c) || "not set"}`).join(" · ") : "");
  /** Its device's data, read only (mock-up 09): what its kind says, then its size, maker and part. */
  const data = $derived(current ? kindColumns(current.kind, [current]).map((c) => ({ label: DEVICE_COL_LABELS[c], cell: deviceCell(current, c, current.kind) })) : []);
  /**
   * A device that doesn't fit, given after a warning (v0.9 E523, as drafted: its row couldn't be clicked): what doesn't
   * match, and what giving it changes, a setting it sets on its part taking the device's at once, one that changes
   * terminals kept as drawn till *Take the device's*, Check warning; *Give it* or *Cancel*, in place under its row.
   */
  let asking = $state("");
  const offerKey = (c: Offer) => c.id + (c.lib ? "L" : "");
  const elOf = (key: string) => (key.startsWith("el:") ? editor.project.pages.flatMap((pg) => pg.elements).find((e) => e.id === key.slice(3)) : undefined);
  function changesIf(c: Offer): string[] {
    const out = new Set<string>();
    for (const r of rows) {
      const el = elOf(r.key);
      if (!el) continue;
      for (const x of drivenBy(c.d as ProjectDevice, el)) {
        if (String(x.value) === String(x.own)) continue;
        out.add(x.drive.terminals ? `${x.drive.label}: ${drivenText(x.own)} drawn, the device's ${drivenText(x.value)}, kept as drawn till Take the device's, Check warning` : `its ${x.drive.label.toLowerCase()} takes the device's ${drivenText(x.value)}`);
      }
    }
    return [...out];
  }
  /** *Take the device's* on a plant whose terminals differ from its device's (v0.8 E267). */
  function takeTerminals(id: string) {
    let took: TookTerminals | undefined;
    if (editor.apply((p) => (took = takeDeviceTerminals(p, id))) && took) editor.flash(tookTerminalsText(took));
  }
  function picked(v: string) {
    if (!v) return editor.apply((p) => void setDevices(p, rows.map((r) => r.key), null));
    const c = offered.find((x) => x.id === v && !x.lib) ?? all.find((x) => x.id === v);
    if (c) give(c);
  }
</script>

<!-- A row of chips narrowing the list (v0.9 E524, E526): Any, then each value; several that differ read (mixed). -->
{#snippet narrowRow(n: Narrowing)}
  {@const sh = shared(n.key)}
  {@const vals = [...new Set(all.map((x) => n.of(x.d)).filter(Boolean))].sort((a, b) => a.localeCompare(b, undefined, { numeric: true }))}
  <div class="nrow">
    <span class="k">{n.label}</span>
    <span class="pt-chips">
      <button class="pt-chip" class:on={!sh.mixed && !sh.value} onclick={() => narrowTo(n.key, "")}>Any</button>
      {#each vals as v (v)}<button class="pt-chip" class:on={!sh.mixed && sh.value === v} onclick={() => narrowTo(n.key, v)}>{v}</button>{/each}
      {#if sh.mixed}<span class="mixed">(mixed)</span>{/if}
    </span>
  </div>
{/snippet}

<!-- Each device offered, fit or not, opened in Devices from the grid's ↗ (v0.9 E525): the library's on its Library tab. -->
{#snippet goIn(c: Offer)}
  <button class="go" title="Open it in Devices{c.lib ? ', on the Library tab' : ''}" aria-label="Open {c.d.name} in Devices" onclick={() => (c.lib ? editor.goToLibraryDevice(c.id) : editor.goToDevice(c.id))}>↗</button>
{/snippet}

<div class="pt-card">
  <div class="pt-chead">
    <span class="pt-tile sm"><Icon name="devices" size={14} /></span>
    <strong>Device</strong>
    <span class="pt-q" title="The real device it is: its size on the layout, what it takes and draws in Simulate, what it sets on the part">?</span>
    <span class="grow"></span>
    <!-- *New from part…* (v0.9 E522): said where it comes from; one part picked alone, as made from several it broke down. -->
    {#if !bySize && rows.length === 1}<button class="small" onclick={newOne} title={ofPlant ? "A device made from the plant as it's set up, given to it, open to be named" : "A device made from this part as it's drawn, given to it, open to be named"}>{ofPlant ? "New from plant…" : "New from part…"}</button>{/if}
  </div>
  <div class="cbody">
    {#if bySize}
      <p class="hint">Its size is worked out from its thread and its ways, and it's on the bill by it. Pick a device only for a bar of a size of its own, which it then takes.</p>
    {:else}
      {#if kinds.length > 1 && !folded}
        <!-- Parts that can take more than one kind of device: the kind picked first, as the fly-out's first step was. -->
        <div class="nrow"><span class="k">Kind</span><span class="pt-chips">{#each kinds as kd (kd)}<button class="pt-chip" class:on={kind === kd} onclick={() => (kindPick = kd)}>{kindLabel(kd)}</button>{/each}</span></div>
      {:else if !kinds.length}
        <p class="hint">These parts take no one kind of device: pick parts of one kind.</p>
      {/if}
      <select aria-label="Device" value={mixed ? "\u0000" : (current?.id ?? "")} onchange={(e) => picked(e.currentTarget.value)}>
        {#if mixed}<option value={"\u0000"} disabled>(mixed)</option>{/if}
        <option value="">none yet</option>
        {#each offered.filter((c) => !c.lib) as c (c.id)}<option value={c.id}>{c.d.name}</option>{/each}
        {#if current && !offered.some((c) => c.id === current.id)}<option value={current.id}>{current.name}</option>{/if}
      </select>
      {#if folded}
        <button class="more" aria-expanded="false" onclick={() => (changing = true)} title="The devices that fit and what narrows them, to give it another">▸ Change device</button>
      {/if}
      {#if kind && !folded}
      {#if current && changing}<button class="more" aria-expanded="true" onclick={() => (changing = false)} title="Fold the devices that fit away again">▾ Change device</button>{/if}
      {#if need.poles}<p class="note">At least {need.poles} pole{need.poles === 1 ? "" : "s"}: {need.by} uses {need.poles}.</p>{/if}
      {#if shownNarrows.length || moreNarrows.length}
        <p class="lead">Narrow the list:</p>
        {#each shownNarrows as n (n.key)}{@render narrowRow(n)}{/each}
        {#if moreNarrows.length}
          <button class="more" aria-expanded={showMore} onclick={() => (showMore = !showMore)} title="Its other settings that tell its devices apart">{showMore ? "▾" : "▸"} More <span class="mn">{moreNarrows.length}</span></button>
          {#if showMore}{#each moreNarrows as n (n.key)}{@render narrowRow(n)}{/each}{/if}
        {/if}
      {/if}
      {#if useLib && !deviceLibrary.loaded}<p class="hint">Reading the library…</p>{/if}
      <div class="fits" role="listbox" aria-label="The devices that fit">
        <div class="fhead">{offered.length} that fit{offered.length > 1 ? ", best first" : ""}</div>
        {#each offered as c (c.id + (c.lib ? "L" : ""))}
          <div class="frow">
            <button class="fit" role="option" aria-selected={!c.lib && current?.id === c.id} class:on={!c.lib && current?.id === c.id} onclick={() => give(c)}>
              <span class="name">{c.d.name}{#if c.lib}<span class="pill">library</span>{/if}</span>
              <span class="says">{[says(c.d), c.lib ? "" : `${used(c)} used`].filter(Boolean).join(" · ")}</span>
            </button>
            {@render goIn(c)}
          </div>
        {:else}
          <p class="hint pad">{ofPlant ? "None fits: New from plant… makes one from the plant as it's set up." : "None fits: New from part… makes one from the part as it's drawn."}</p>
        {/each}
        {#if notOffered.length}
          <div class="fhead off">Don't fit</div>
          {#each notOffered as c (offerKey(c))}
            <!-- A row that doesn't fit given after a warning (v0.9 E523): what doesn't match, what changes, then Give it. -->
            <div class="frow">
              <button class="fit off" aria-expanded={asking === offerKey(c)} onclick={() => (asking = asking === offerKey(c) ? "" : offerKey(c))} title="Give it anyway: it says first what doesn't match"><span class="name">{c.d.name}{#if c.lib}<span class="pill">library</span>{/if}</span><span class="says">{reason(c)}</span></button>
              {@render goIn(c)}
            </div>
            {#if asking === offerKey(c)}
              {@const ch = changesIf(c)}
              <div class="ask" role="alertdialog" aria-label="Give {c.d.name} though it doesn't fit">
                <p><strong>{c.d.name}</strong> doesn't fit: {reason(c)}.</p>
                <p>{ch.length ? `Given anyway, ${ch.join("; ")}.` : "Given anyway, nothing on its drawing changes."} What can't follow the device (its supply's voltage) is left as it is, and Check warns where they differ.</p>
                <div class="abtn"><button class="small" onclick={() => ((asking = ""), give(c))}>Give it</button><button class="small" onclick={() => (asking = "")}>Cancel</button></div>
              </div>
            {/if}
          {/each}
        {/if}
      </div>
      {/if}
      {#if current}
        <!-- Its data, read only (mock-up 09), edited in the Devices window alone (R48). -->
        <div class="data">
          {#if current.kind === "plant" && current.has}<div class="kv"><span class="k">It is</span><span>{[current.has.power === "none" ? "passive" : current.has.power === "gives" ? "powered, giving power" : current.has.power === "others" ? "powered by others" : "powered", current.has.panel ? "in the panel" : "in the field", ...(current.has.net ? ["on a network"] : [])].join(", ")}</span></div>{/if}
          {#each current.kind === "plant" && current.has ? data.filter((s) => s.cell.unset || (s.cell.text && s.cell.text !== "–" && s.cell.text !== "none")) : data as s (s.label)}<div class="kv"><span class="k">{s.label}</span><span class:unset={s.cell.unset}>{s.cell.text || "–"}</span></div>{/each}
          {#if !(current.kind === "plant" && current.has?.panel === false)}<div class="kv"><span class="k">Size mm</span><span>{sizeText(current)}</span></div>{/if}
          {#if current.points?.length}
            <!-- Its points (E719): those the plant uses, and the rest, each a press away. -->
            <div class="kv"><span class="k">Points</span><span class="dpts">{#each current.points as q (q.name)}{#if onePlant && notUsed.has(q.name)}<button class="dpt add" title="{current.name} has this too: use it on {onePlant.tag || 'this plant'}" onclick={() => editor.apply((p) => useDevicePoint(p, onePlant.id, q.name))}>+ {q.name}</button>{:else}<span class="dpt">{q.name} <span class="io">{ioWord(q.form)}</span></span>{/if}{/each}</span></div>
          {/if}
          {#if current.maker || current.part}<div class="kv"><span class="k">Maker · Part</span><span>{[current.maker, current.part].filter(Boolean).join(" · ")}</span></div>{/if}
        </div>
        <!-- What uses its device (v0.9 E531), each a link: a part's row in Parts, a plant on its page. -->
        <div class="kv used"><span class="k">Used by</span><span class="ulist">{#each everyUser ? usedBy : usedBy.slice(0, USERS) as r (r.key)}<button class="link" onclick={() => (onuser ? onuser(r.key) : (editor.designPick = { plant: [], row: r.key }))} title={keys.includes(r.key) ? "This one" : `Pick ${r.tag || r.what}`}>{r.tag || r.what}{keys.includes(r.key) ? " (this)" : ""}</button>{/each}{#if usedBy.length > USERS}<button class="link quiet" onclick={() => (everyUser = !everyUser)}>{everyUser ? "Fewer" : `and ${usedBy.length - USERS} more`}</button>{/if}</span></div>
        {#if onePlant && plantDiffersFromDevice(onePlant, current)}
          <!-- Its terminals against its device's (v0.8 E267), as the Set up's Device step had it till v0.9 E531. -->
          <p class="quiet differs">Its points or terminals aren't as its device has them. <button class="link" onclick={() => takeTerminals(onePlant.id)}>Take the device's</button></p>
        {/if}
        <p class="hint">Its data is its device's, read only here. <button class="link" onclick={() => editor.goToDevice(current.id)} title="The Devices window with this device picked, to edit it">Edit in Devices →</button></p>
      {:else}
        <p class="hint">Its data, read only once a device is picked: what it takes and draws, its poles and rating, its size, maker and part. A device is made with <em>{ofPlant ? "New from plant…" : "New from part…"}</em>, or in the Devices window: <!-- With no device, the Devices window itself (v0.8 E279). --><button class="link" onclick={() => editor.openDevices([])} title="The Devices window: make a device there, then pick it here">Devices →</button></p>
      {/if}
    {/if}
  </div>
</div>
{#if rows.length > 1}<p class="hint under">{ofPlant ? "Several plant picked" : "Several picked in the grid"}: one device given to them all here.</p>{/if}

<style>
  .dpts {
    display: flex;
    flex-wrap: wrap;
    gap: 4px;
  }
  .dpt {
    padding: 0 7px;
    border: 1px solid var(--line-strong);
    border-radius: 9px;
    background: none;
    font-size: 12px;
    line-height: 17px;
  }
  .dpt .io {
    font-size: 10px;
    color: var(--text-3);
  }
  .dpt.add {
    border-style: dashed;
    color: var(--accent);
  }
  .cbody {
    display: flex;
    flex-direction: column;
    gap: 8px;
    padding: 8px 10px;
  }
  .grow {
    flex: 1;
  }
  select {
    align-self: flex-start;
    min-width: 260px;
  }
  .lead {
    margin: 2px 0 0;
    font-size: 12px;
    color: var(--text-2);
  }
  .nrow {
    display: flex;
    align-items: center;
    gap: 8px;
  }
  .k {
    width: 90px;
    flex: none;
    color: var(--text-2);
    font-size: 12px;
  }
  .fits {
    display: flex;
    flex-direction: column;
    border: 1px solid var(--line);
    border-radius: 6px;
    overflow: hidden;
  }
  .fhead {
    padding: 5px 10px;
    font-size: 12px;
    color: var(--text-2);
    background: var(--raised);
    border-bottom: 1px solid var(--line);
  }
  .fhead.off {
    border-top: 1px solid var(--line);
  }
  .fit {
    display: flex;
    justify-content: space-between;
    gap: 12px;
    width: 100%;
    padding: 6px 10px;
    border: none;
    border-bottom: 1px solid var(--line);
    border-radius: 0;
    background: none;
    text-align: left;
    font-size: 13px;
  }
  button.fit:hover {
    background: var(--hover);
  }
  .fit.on {
    background: var(--picked);
    box-shadow: inset 3px 0 0 var(--accent);
  }
  .fit.off {
    color: var(--text-3);
  }
  .fit .says {
    font-size: 12px;
    color: var(--text-2);
    text-align: right;
  }
  .fit.off .says {
    color: var(--text-3);
  }
  /* What uses its device (v0.9 E531): its links in a row. */
  .ulist {
    display: flex;
    flex-wrap: wrap;
    gap: 2px 10px;
  }
  .differs {
    font-size: 12px;
    color: var(--warn);
  }
  /* The rest of what narrows the list, folded (v0.9 E526). */
  .more {
    align-self: flex-start;
    border: none;
    background: none;
    padding: 0;
    font-size: 12px;
    font-weight: 600;
    color: var(--text-2);
    cursor: pointer;
  }
  .more .mn {
    font-weight: 400;
    color: var(--text-3);
  }
  /* A device offered and its ↗ (v0.9 E525), side by side on one row. */
  .frow {
    display: flex;
    align-items: stretch;
  }
  .frow .fit {
    flex: 1;
    min-width: 0;
  }
  .go {
    flex: none;
    border: none;
    background: none;
    padding: 0 8px;
    color: var(--accent);
    font-size: 13px;
    cursor: pointer;
  }
  .go:hover {
    color: var(--text);
  }
  /* Several picked that differ on a row of chips (v0.9 E524). */
  .mixed {
    font-size: 12px;
    color: var(--text-3);
    align-self: center;
  }
  /* Giving one that doesn't fit (v0.9 E523): what doesn't match and what changes, under its row, with Give it. */
  .ask {
    margin: 0 10px 6px;
    padding: 6px 10px;
    border: 1px solid var(--warn);
    border-radius: 4px;
    background: var(--warn-bg);
    font-size: 12px;
  }
  .ask p {
    margin: 0 0 4px;
  }
  .abtn {
    display: flex;
    gap: 6px;
  }
  .pill {
    margin-left: 6px;
    border: 1px solid var(--line);
    border-radius: 9px;
    padding: 0 6px;
    font-size: 11px;
    color: var(--text-2);
  }
  .data {
    display: flex;
    flex-direction: column;
    gap: 3px;
  }
  .kv {
    display: flex;
    gap: 8px;
    font-size: 13px;
  }
  .unset {
    color: var(--warn);
  }
  /* What its drawing asks of its device (*At least 4 poles*), said as a line, as the step said it. */
  .note {
    margin: 0;
    color: var(--text-2);
    font-size: 12px;
  }
  .hint {
    font-size: 12px;
    color: var(--text-3);
    margin: 0;
  }
  .hint.pad {
    padding: 6px 10px;
  }
  .hint.under {
    margin: 8px 2px 0;
  }
  .link {
    border: none;
    background: none;
    padding: 0;
    color: var(--accent);
    cursor: pointer;
    font-size: 12px;
  }
</style>
