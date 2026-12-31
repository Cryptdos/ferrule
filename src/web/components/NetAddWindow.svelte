<script lang="ts">
  /**
   * *To add* (v0.9 E648, as on the network board): what's to add to a network, pinned over the concept's left as the
   * browser is over the drawing, folding away to a tab (*To add · n*), its own scroll. Its network equipment on no
   * network (each named in place, its interfaces opening in a window, v0.9 E651, E653), then every device and set by
   * protocol, groups folded to start and a search opening them: what's to add first and lit, what's on a network
   * greyed with its network named. Each dragged onto a network; what's dropped on it comes off its network. Its search
   * lights what it finds on the concept too. *+ Equipment ▾* under its search, and *+ A set*, dragged onto a network.
   */
  import type { Editor } from "../editor.svelte";
  import { PROTOCOLS, type EquipmentKind, type NetSet, type PlantItem } from "../../core/model";
  import { EQUIPMENT_KINDS, addEquipment, equipmentIcon, portsText } from "../../core/equipment";
  import { dropOn, dropRefusal, onlyOnCanvas, topology, type Dragged } from "../../core/nettopo";
  import { deletePlant, updatePlant } from "../../core/ops";
  import { tick, untrack } from "svelte";
  import { setTags, setWhat } from "../../core/runs";
  import { drag } from "./netdrag.svelte";
  import FoldAllButton from "./FoldAllButton.svelte";
  import Icon from "./Icon.svelte";
  import MenuButton from "./MenuButton.svelte";
  import { givenTag, netName, netOf, wiredOn } from "../../core/network";

  let {
    editor,
    find = $bindable(""),
    width = $bindable(0),
    oninterfaces,
  }: { editor: Editor; find?: string; width?: number; oninterfaces?: (id: string) => void } = $props();

  const KEY = "ferrule.network.toAdd";
  let shown = $state(
    ((): boolean => {
      try {
        return localStorage.getItem(KEY) !== "0";
      } catch {
        return true;
      }
    })(),
  );
  function show(on: boolean) {
    shown = on;
    try {
      localStorage.setItem(KEY, on ? "1" : "0");
    } catch {
      /* storage may be unavailable */
    }
  }
  let el: HTMLDivElement | undefined = $state();
  let tab: HTMLButtonElement | undefined = $state();
  // Open, its panel's width; folded, its tab's (20:02): the tools over the canvas sit right of whichever is shown.
  $effect(() => {
    const box = shown ? el : tab;
    if (!box) return void (width = 0);
    const ro = new ResizeObserver(() => (width = box.offsetWidth + 8));
    ro.observe(box);
    return () => ro.disconnect();
  });

  /** Network equipment named where it's listed (19:59), before it's placed: double-click its name, or ✎. */
  let naming = $state("");
  let nameKey = $state(0);
  async function startNaming(id: string) {
    naming = id;
    await tick();
    const n = document.querySelector<HTMLElement>(`.tapanel [data-nm="${id}"]`);
    if (!n) return;
    n.focus();
    const r = document.createRange();
    r.selectNodeContents(n);
    const sel = getSelection();
    sel?.removeAllRanges();
    sel?.addRange(r);
  }
  function nameKeys(e: KeyboardEvent) {
    if (e.key === "Enter") {
      e.preventDefault();
      endNaming(true);
    } else if (e.key === "Escape") {
      e.preventDefault();
      e.stopPropagation();
      endNaming(false);
    }
  }
  function endNaming(keep: boolean) {
    const id = naming;
    if (!id) return;
    const v = (document.querySelector<HTMLElement>(`.tapanel [data-nm="${id}"]`)?.textContent ?? "").replace(/\s+/g, " ").trim();
    naming = "";
    nameKey++;
    const it = editor.project.plant.find((x) => x.id === id);
    if (!keep || !it || v === it.description || (!it.description && v === netName(editor.project, it))) return;
    if (!v) return void editor.flash("Network equipment needs a description: Network names it by it");
    editor.apply((p) => updatePlant(p, id, { description: v }));
  }

  const topo = $derived(topology(editor.project));
  const equipment = $derived(topo.loose.flatMap((n) => (n.kind === "equip" ? [n.item] : [])));
  const wired = $derived(wiredOn(editor.project));
  /** Every device that can go on a network (17:55), on one or not. */
  const allDevices = $derived(
    editor.project.plant.filter((it) => {
      if (it.module || it.equipment) return false;
      const c = (editor.project.devices ?? []).find((d) => d.id === it.device)?.comms;
      return c && (c.ethernet?.length || c.serial?.length) ? true : it.connects === "comms" || it.connects === "both";
    }),
  );
  const nets = $derived(editor.project.networks ?? []);
  const onNet = (it: PlantItem) => {
    const id = netOf(it, wired);
    return id ? nets.find((n) => n.id === id)?.name : undefined;
  };
  const q = $derived(find.trim().toLowerCase());
  const hitIt = (it: PlantItem) => !q || `${it.description} ${givenTag(it)}`.toLowerCase().includes(q);
  const hitSet = (s: NetSet) => !q || `${s.device} ${setTags(s)} ${s.description ?? ""}`.toLowerCase().includes(q);

  /** A row: a device or a set, on a network or not (18:46: sets listed with the devices). */
  type Row = { key: string; kind: "dev"; it: PlantItem; on?: string } | { key: string; kind: "set"; set: NetSet; net: string; on?: string };
  const groups = $derived.by(() => {
    const by = new Map<string, Row[]>();
    const put = (k: string, r: Row) => by.set(k, [...(by.get(k) ?? []), r]);
    for (const d of allDevices.filter(hitIt)) put(d.protocol || "Other comms", { key: d.id, kind: "dev", it: d, on: onNet(d) });
    for (const n of nets) for (const s of (n.sets ?? []).filter(hitSet)) put(n.protocol || "Other comms", { key: s.id, kind: "set", set: s, net: n.id, on: n.name });
    const rank = (k: string) => (PROTOCOLS.indexOf(k) < 0 ? 99 : PROTOCOLS.indexOf(k));
    return [...by.entries()]
      .sort((a, b) => rank(a[0]) - rank(b[0]))
      .map(([key, rows]) => ({ key, rows: [...rows.filter((r) => !r.on), ...rows.filter((r) => r.on)], toAdd: rows.filter((r) => !r.on).length }));
  });
  const totalToAdd = $derived(groups.reduce((a, g) => a + g.toAdd, 0));
  const totalPlaced = $derived(groups.reduce((a, g) => a + g.rows.length - g.toAdd, 0));
  const tabCount = $derived(equipment.length + (q ? totalToAdd : groups.reduce((a, g) => a + g.toAdd, 0)));
  // Folded to start (21:07), as every grouped list: each group shut as it first appears; a search opens what it finds.
  let shut = $state<Set<string>>(new Set());
  const known = new Set<string>();
  $effect(() => {
    const ks = groups.map((g) => g.key);
    untrack(() => {
      const fresh = ks.filter((k) => !known.has(k));
      if (!fresh.length) return;
      for (const k of fresh) known.add(k);
      shut = new Set([...shut, ...fresh]);
    });
  });
  const isShut = (k: string) => shut.has(k) && !q;
  const toggle = (k: string) => {
    const s = new Set(shut);
    if (s.has(k)) s.delete(k);
    else s.add(k);
    shut = s;
  };

  /** Dragged out to a network, or back in off one. */
  let over = $state(false);
  let refused = $state("");
  function start(e: DragEvent, what: Dragged) {
    drag.what = what;
    e.dataTransfer?.setData("text/plain", JSON.stringify(what));
    if (e.dataTransfer) e.dataTransfer.effectAllowed = "move";
  }
  function end() {
    drag.what = null;
    over = false;
    refused = "";
  }
  function dragOver(e: DragEvent) {
    if (!drag.what) return;
    const why = dropRefusal(editor.project, drag.what, { kind: "loose" });
    // Let go where it came from, on no network already: no drop, and nothing said (17:56).
    if (drag.what.kind === "newset" || why === "It's on no network already" || (!why && drag.what.kind !== "item")) {
      over = false;
      refused = "";
      return;
    }
    refused = why;
    over = true;
    if (!why) {
      e.preventDefault();
      if (e.dataTransfer) e.dataTransfer.dropEffect = "move";
    }
  }
  function dropHere(e: DragEvent) {
    e.preventDefault();
    const what = drag.what;
    end();
    if (!what || dropRefusal(editor.project, what, { kind: "loose" })) return;
    editor.apply((p) => void dropOn(p, what, { kind: "loose" }));
  }

  // Added to *To add* as on no network yet, its kind picked first (v0.9 E662), each with its icon.
  function addEq(k: EquipmentKind) {
    editor.apply((p) => void addEquipment(p, k));
  }
</script>

{#if shown}
  <div class="tapanel" bind:this={el} class:over={over && !refused} class:nodrop={over && !!refused} ondragover={dragOver} ondragleave={() => ((over = false), (refused = ""))} ondrop={dropHere} role="group" aria-label="To add to a network">
    <div class="head">
      <span>To add</span>
      <button class="icon" title="Fold it away" onclick={() => show(false)}><Icon name="collapse" size={14} /></button>
    </div>
    {#if over && refused}<p class="why">{refused}</p>{/if}
    <div class="tools">
      <input type="search" placeholder="Find, here and on the concept…" bind:value={find} aria-label="Find kit, lit on the concept too" />
      <div class="adds">
        <MenuButton
          label="+ Equipment ▾"
          title="Network equipment in the panel: pick its kind"
          items={EQUIPMENT_KINDS.map((k) => ({ key: k.value, label: k.label, icon: k.icon }))}
          onpick={(k) => addEq(k as EquipmentKind)} />
        <span class="setchip" draggable="true" ondragstart={(e) => start(e, { kind: "newset" })} ondragend={end} role="button" tabindex="-1" title="Drag it onto a network, or into a box on a LAN: a set is made there, its properties opening to set it up">⠿ + A set</span>
      </div>

    </div>
    <div class="body">
      <h4>Network equipment <span class:lit={equipment.length > 0}>{equipment.length} to add</span></h4>
      <ul class="eqs">
        {#each equipment.filter(hitIt) as it (it.id)}
          <li draggable={naming !== it.id} ondragstart={(e) => start(e, { kind: "item", id: it.id })} ondragend={end} title="Drag it onto a network, or into a box on one; double-click its name to rename it">
            <span class="grip" aria-hidden="true">⠿</span>
            <Icon name={equipmentIcon(it.equipment)} size={16} />
            {#key nameKey}<span class="nm" class:editing={naming === it.id} data-nm={it.id} contenteditable={naming === it.id ? "plaintext-only" : "false"} role={naming === it.id ? "textbox" : undefined} aria-label="Its description" tabindex="-1" ondblclick={() => startNaming(it.id)} onkeydown={nameKeys} onblur={() => endNaming(true)}>{netName(editor.project, it)}</span>{/key}
            {#if naming !== it.id}<button class="ren" title="Rename it" aria-label="Rename it" onclick={() => startNaming(it.id)}>✎</button>{/if}
            <button class="ifs" onclick={() => oninterfaces?.(it.id)} title="Its interfaces">{portsText(it)}</button>
            {#if onlyOnCanvas(editor.project, it.id)}<button class="x" title="Delete {netName(editor.project, it)}: it's on no sheet and in no panel" aria-label="Delete it" onclick={() => editor.apply((p) => deletePlant(p, it.id))}>✕</button>{/if}
          </li>
        {:else}
          <!-- None at all is said so (23:17): *all of it on a network* read wrong with every piece deleted. -->
          <li class="none">{find ? "None found" : editor.project.plant.some((x) => !!x.equipment) ? "All of it is on a network" : "None yet: + Equipment ▾ adds a switch, a converter or a patch point"}</li>
        {/each}
      </ul>
      <div class="dhead">
        <h4>Devices and sets <span class:lit={totalToAdd > 0}>{totalToAdd} to add</span> <span>· {totalPlaced} on a network</span></h4>
        <FoldAllButton compact expands={groups.length > 0 && groups.every((g) => shut.has(g.key))} disabled={!groups.length} onclick={() => (shut = groups.every((g) => shut.has(g.key)) ? new Set() : new Set(groups.map((g) => g.key)))} />
      </div>
      <div class="wpf" role="list" aria-label="Devices and sets">
        {#each groups as g (g.key)}
          <button class="cat" aria-expanded={!isShut(g.key)} onclick={() => toggle(g.key)}>
            <span class="tw">{isShut(g.key) ? "▸" : "▾"}</span>{g.key}
            <span class="n">{#if g.toAdd}<b>{g.toAdd} to add</b>{" · "}{/if}{g.rows.length}</span>
          </button>
          {#if !isShut(g.key)}
            {#each g.rows as r (r.key)}
              {#if r.kind === "dev"}
                <div class="row" class:placed={!!r.on} role="listitem" draggable="true" ondragstart={(e) => start(e, { kind: "item", id: r.it.id })} ondragend={end} title={r.on ? `On ${r.on}: drag it onto another network to move it` : "To add: drag it onto a network, or into a box on one"}>
                  <span class="grip" aria-hidden="true">{r.on ? "✓" : "⠿"}</span><span class="k">{netName(editor.project, r.it)}</span><span class="v">{givenTag(r.it) !== netName(editor.project, r.it) ? givenTag(r.it) : ""}</span>{#if r.on}<span class="o">{r.on}</span>{/if}
                </div>
              {:else}
                <div class="row set" class:placed={!!r.on} role="listitem" draggable="true" ondragstart={(e) => start(e, { kind: "set", id: r.set.id, net: r.net })} ondragend={end} title={r.on ? `A set on ${r.on}: drag it onto another network to move it` : "A set to add: drag it onto a network, or into a box on one"}>
                  <span class="grip" aria-hidden="true">{r.on ? "✓" : "⠿"}</span><span class="k">{r.set.count} × {setWhat(r.set)}</span><span class="v">{setTags(r.set)}</span>{#if r.on}<span class="o">{r.on}</span>{/if}
                </div>
              {/if}
            {/each}
          {/if}
        {:else}
          <p class="none">{find ? "None found" : "No devices that talk on a network yet"}</p>
        {/each}
      </div>
    </div>
  </div>
{:else}
  <button class="tatab" bind:this={tab} title="Show what's to add: drag it onto a network" onclick={() => show(true)}><Icon name="expand" size={14} /> To add · {tabCount}</button>
{/if}

<style>
  /* Pinned over the left of the concept, as the browser is over the drawing (18:46). */
  .tapanel {
    position: absolute;
    top: 8px;
    left: 8px;
    bottom: 8px;
    width: 360px;
    z-index: 18;
    display: flex;
    flex-direction: column;
    background: var(--panel);
    backdrop-filter: blur(6px);
    border: 1px solid var(--line);
    border-radius: 6px;
    box-shadow: 0 4px 16px var(--shadow);
    outline: 2px dashed transparent;
    outline-offset: 2px;
    min-height: 0;
  }
  .tapanel.over {
    outline-color: var(--good);
  }
  .tapanel.nodrop {
    outline-color: var(--error);
  }
  .head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 4px 4px 4px 10px;
    font-size: 11px;
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: 0.05em;
    color: var(--text-2);
    border-bottom: 1px solid var(--line);
  }
  button.icon {
    border: none;
    background: none;
    padding: 3px;
    color: var(--text-2);
    border-radius: 3px;
  }
  button.icon:hover {
    background: var(--hover);
  }
  .tatab {
    position: absolute;
    top: 8px;
    left: 8px;
    z-index: 18;
    display: flex;
    align-items: center;
    gap: 4px;
    font-size: 11px;
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: 0.05em;
    color: var(--text-2);
    background: var(--panel);
    border: 1px solid var(--line);
    border-radius: 5px;
    padding: 5px 9px;
    box-shadow: 0 3px 10px var(--shadow);
  }
  .tools {
    display: flex;
    flex-direction: column;
    gap: 6px;
    padding: 8px 8px 6px;
    border-bottom: 1px solid var(--line);
  }
  .tools input[type="search"] {
    width: 100%;
  }
  .adds {
    display: flex;
    gap: 6px;
  }
  /* Its own scroll (18:46): what doesn't fit scrolls inside it. */
  .body {
    flex: 1;
    min-height: 0;
    overflow-y: auto;
    display: flex;
    flex-direction: column;
    gap: 8px;
    padding: 6px 8px 10px;
  }
  /* Said over it, never in its flow, so nothing moves under the pointer (17:56). */
  .why {
    position: absolute;
    top: 30px;
    left: 8px;
    right: 8px;
    z-index: 5;
    margin: 0;
    padding: 3px 8px;
    border: 1px solid var(--error);
    border-radius: 4px;
    background: var(--panel);
    color: var(--error);
    font-size: 12px;
    pointer-events: none;
  }
  .dhead {
    display: flex;
    align-items: center;
    justify-content: space-between;
  }
  h4 {
    margin: 4px 0 0;
    font-size: 12px;
    font-weight: 600;
    color: var(--text-2);
  }
  h4 span {
    font-weight: 400;
    color: var(--text-3);
  }
  h4 span.lit {
    color: var(--accent);
    font-weight: 600;
  }
  .eqs {
    list-style: none;
    margin: 0;
    padding: 0;
    display: flex;
    flex-direction: column;
    gap: 4px;
  }
  .eqs li {
    display: flex;
    align-items: center;
    gap: 6px;
    padding: 4px 6px;
    border: 1px solid color-mix(in srgb, var(--accent) 45%, var(--line));
    border-left: 3px solid var(--accent);
    border-radius: 5px;
    background: color-mix(in srgb, var(--accent) 7%, var(--raised));
    font-size: 12.5px;
    cursor: grab;
  }
  .eqs li.none {
    border: 0;
    background: none;
    color: var(--text-3);
    cursor: default;
  }
  .nm {
    flex: 1;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  /* E596 tried on the board (01:10): a name edited where it's shown looks editable at rest, a faint dashed line under
     what it says; the accent's on hover and while it's edited. */
  .nm:not(.editing) {
    flex: 0 1 auto;
    margin-right: auto;
    text-decoration-line: underline;
    text-decoration-style: dashed;
    text-decoration-color: var(--text-3);
    text-decoration-thickness: 1px;
    text-underline-offset: 3px;
    cursor: text;
  }
  li:hover .nm:not(.editing) {
    text-decoration-color: var(--accent);
  }
  .nm.editing {
    white-space: normal;
    overflow: visible;
    cursor: text;
    outline: 1px solid var(--accent);
    outline-offset: 1px;
    border-radius: 3px;
    background: var(--panel);
    padding: 0 3px;
  }
  .ren {
    padding: 0 4px;
    border: 0;
    background: none;
    color: var(--text-3);
    font-size: 12px;
    line-height: 1;
    cursor: pointer;
    opacity: 0;
  }
  .eqs li:hover .ren,
  .ren:focus-visible {
    opacity: 1;
  }
  .ren:hover {
    color: var(--accent);
  }
  .ifs {
    padding: 0 6px;
    border: 1px solid var(--line-strong);
    border-radius: 9px;
    background: var(--panel);
    color: var(--text-2);
    font-size: 11px;
    cursor: pointer;
    white-space: nowrap;
  }
  .x {
    padding: 0 4px;
    border: 0;
    background: none;
    color: var(--error);
    cursor: pointer;
  }
  .grip {
    width: 12px;
    color: var(--accent);
    text-align: center;
    flex: none;
  }
  /* As the property grid lays out (17:47): a category a protocol, a row a device or a set. */
  .wpf {
    display: flex;
    flex-direction: column;
    border: 1px solid var(--line);
    border-radius: 4px;
  }
  .cat {
    display: flex;
    align-items: center;
    gap: 6px;
    padding: 4px 8px;
    border: 0;
    border-bottom: 1px solid var(--line);
    background: var(--raised);
    color: var(--text);
    font: inherit;
    font-size: 12.5px;
    font-weight: 600;
    text-align: left;
    cursor: pointer;
  }
  /* Lit on hover as every list's heading is (v0.9 E307). */
  .cat:hover {
    background-image: linear-gradient(var(--hover), var(--hover));
  }
  .cat .tw {
    width: 10px;
    color: var(--text-3);
    font-weight: 400;
  }
  .cat .n {
    margin-left: auto;
    color: var(--text-3);
    font-weight: 400;
  }
  .cat .n b {
    color: var(--accent);
    font-weight: 600;
  }
  /* What's to add, lit; what's on a network already, faded with a tick and its network (18:46). */
  .row {
    display: grid;
    grid-template-columns: 12px minmax(88px, max-content) minmax(0, 1fr) auto;
    align-items: center;
    gap: 6px;
    padding: 3px 8px 3px 6px;
    border-bottom: 1px solid var(--line);
    border-left: 3px solid var(--accent);
    background: color-mix(in srgb, var(--accent) 8%, transparent);
    font-size: 12.5px;
    cursor: grab;
  }
  .row:hover {
    background: color-mix(in srgb, var(--accent) 16%, transparent);
  }
  .row .k {
    color: var(--text);
    font-weight: 600;
    white-space: nowrap;
  }
  .row .v {
    color: var(--text-2);
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .row.placed {
    border-left-color: transparent;
    background: none;
    opacity: 0.5;
  }
  .row.placed:hover {
    opacity: 0.85;
    background: var(--raised);
  }
  .row.placed .k {
    font-weight: 400;
  }
  .row.placed .grip {
    color: var(--good);
  }
  .row .o {
    color: var(--text-3);
    font-size: 11px;
    white-space: nowrap;
  }
  .wpf .none {
    margin: 0;
    padding: 6px 8px;
    color: var(--text-3);
    font-size: 12px;
  }
  .setchip {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    padding: 3px 10px;
    border: 1px dashed var(--accent);
    border-radius: 5px;
    color: var(--accent);
    font-size: 12.5px;
    cursor: grab;
    user-select: none;
  }
</style>
