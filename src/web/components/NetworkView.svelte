<script lang="ts">
  /**
   * The Network view (v0.9 E639, as on the network board): no list (v0.9 E648; R49 and R54's P1 turned round for it), the
   * page its head and the concept, *Concept | Draft* at its top, *To add* pinned over the concept's left and *Grid* beside
   * it, a zoom bar at its foot. The concept is moved with a drag (v0.9 E624) and zoomed with the wheel about the pointer.
   * What's clicked on it opens in *Properties*, a property grid in a window (v0.9 E652); a box's interfaces in a window
   * of their own (v0.9 E653); the network grid a window too (v0.9 E649). Nothing under the concept (v0.9 E650); network
   * equipment is edited on its card, with no set-up of its own (v0.9 E651).
   */
  import { tick as settled, untrack } from "svelte";
  import type { Editor } from "../editor.svelte";
  import type { PlantItem } from "../../core/model";
  import { deleteNetwork, interfaceName, netName, protocolWords } from "../../core/network";
  import { draftDiagram } from "../../core/netdraft";
  import { NET_SHEET_H } from "../../core/networkdraw";
  import { equipmentLabel, equipmentOf, portsText } from "../../core/equipment";
  import { networkSideChecks, networkMembers } from "../../core/addresses";
  import { netCounts } from "../../core/netgrid";
  import { plantFlags } from "../checkdots";
  import { Opened } from "../opened.svelte";
  import { placeOf, keepPlace } from "../places";
  import Prims from "./Prims.svelte";
  import NetworkGrid from "./NetworkGrid.svelte";
  import NetTable from "./NetTable.svelte";
  import { equipRows } from "../../core/nettables";
  import NetTopo from "./NetTopo.svelte";
  import NetAddWindow from "./NetAddWindow.svelte";
  import NetProps, { type NetPick } from "./NetProps.svelte";
  import IfaceGrid from "./IfaceGrid.svelte";
  import Modal from "./Modal.svelte";
  import FoldAllButton from "./FoldAllButton.svelte";
  import Icon from "./Icon.svelte";

  let { editor }: { editor: Editor } = $props();

  const nets = $derived(editor.project.networks ?? []);
  const net = $derived(nets.find((n) => n.id === editor.networkPick) ?? nets[0]);
  const equipment = $derived(equipmentOf(editor.project));
  const eqById = $derived(new Map(equipment.map((q) => [q.id, q])));
  let equipPick: string | null = $state(null);
  const eqPick = $derived(equipPick ? eqById.get(equipPick) : undefined);
  /** A device, a set or the controller picked on the concept; a network or equipment is the view's own pick. */
  let boardPick = $state<NetPick | null>(null);
  const shownPick: NetPick | null = $derived.by(() =>
    boardPick && (boardPick.kind === "dev" || boardPick.kind === "set" || boardPick.kind === "ctrl") ? boardPick : eqPick ? { kind: "equip", id: eqPick.id } : net ? { kind: "net", id: net.id } : null,
  );
  /** *Properties* (v0.9 E652): opened by a pick, following the picks, shut by its ✕. */
  let propsOpen = $state(false);
  /** Brought into view as it opens: a place kept from a wider window put back inside this one. */
  function fitProps() {
    const k = "win.network-props";
    const at = placeOf(k);
    const maxX = Math.max(24, window.innerWidth - 424);
    if (!at || at.x === undefined || at.x > maxX || at.x < 0 || (at.y ?? 0) > window.innerHeight - 120) keepPlace(k, { ...(at ?? {}), x: maxX, y: Math.min(Math.max(at?.y ?? 150, 60), window.innerHeight - 200) });
  }
  /** A click on the concept: whatever's clicked opens its properties (v0.9 E652), the window brought into view. */
  function pickOn(q: { net?: string; of?: string; dev?: string; set?: string; ctrl?: boolean }) {
    if (!propsOpen) fitProps();
    propsOpen = true;
    if (q.ctrl) return void ((boardPick = { kind: "ctrl" }), (equipPick = null));
    if (q.dev && q.net) return void ((boardPick = { kind: "dev", id: q.dev, net: q.net }), (editor.networkPick = q.net), (equipPick = null));
    if (q.set && q.net) return void ((boardPick = { kind: "set", id: q.set, net: q.net }), (editor.networkPick = q.net), (equipPick = null));
    boardPick = null;
    if (q.of && eqById.has(q.of)) return void (equipPick = q.of);
    if (q.net) {
      editor.networkPick = q.net;
      equipPick = null;
    }
  }
  // Picked from outside (v0.9 E676: Design's page for a piece of equipment, *Set it up in Network*).
  $effect(() => {
    const id = editor.networkEquip;
    if (!id) return;
    untrack(() => {
      editor.networkEquip = "";
      pickOn({ of: id });
    });
  });
  // *Go to network* (v0.9 E368): a device on its network, picked and shown.
  $effect(() => {
    const dev = editor.networkRow;
    if (!dev) return;
    untrack(() => {
      editor.networkRow = "";
      if (editor.networkPick) pickOn({ dev, net: editor.networkPick });
    });
  });

  /** Check's marks on the concept's cards (v0.9 E648: the list's marks, on the cards). */
  const flags = $derived(plantFlags(editor.project, editor.findings));
  function netFlag(id: string): "error" | "warning" | undefined {
    const n = nets.find((x) => x.id === id);
    if (!n) return undefined;
    const on = networkMembers(editor.project, n);
    const fs = networkSideChecks(editor.project, (it) => editor.project.devices?.find((d) => d.id === it.device)?.comms).filter(
      (f) => f.level !== "info" && (f.message.includes(n.name) || f.plant.some((pid) => on.some((m) => m.item.id === pid))),
    );
    const theirs = editor.findings.filter((f) => f.level !== "info" && !!f.design?.plant && on.some((m) => m.item.id === f.design!.plant));
    const all = [...fs, ...theirs];
    return all.length ? (all.some((f) => f.level === "error") ? "error" : "warning") : undefined;
  }
  function cardFlag(id: string): "error" | "warning" | undefined {
    if (nets.some((n) => n.id === id)) return netFlag(id);
    const f = flags.get(id);
    return f ? (f.level === "error" ? "error" : "warning") : undefined;
  }
  /** What's found in *To add* (v0.9 E648), lit on the concept too. */
  let find = $state("");
  /** The width *To add* takes over the concept's left, its tools beside it. */
  let addW = $state(0);
  /** A network deleted from its corner ✕ (v0.9 E651): its devices stay, on no network. */
  function deleteNet(id: string) {
    const n = nets.find((x) => x.id === id);
    if (n && confirm(`Delete ${n.name}? Its devices stay, on no network.`)) editor.apply((p) => deleteNetwork(p, n.id));
  }
  /** Added from a + (v0.9 E641): picked, its properties opened. */
  const added = (q: { net?: string; of?: string }) => pickOn(q);

  /** *Concept | Draft* (v0.9 E639): one to work in, the concept; one to check against, the draft, as the sheet prints it. */
  const VIEW = "ferrule.network.view";
  type View = "concept" | "draft";
  let view = $state<View>(
    ((): View => {
      try {
        return localStorage.getItem(VIEW) === "draft" ? "draft" : "concept";
      } catch {
        return "concept";
      }
    })(),
  );
  function setView(v: View) {
    view = v;
    try {
      localStorage.setItem(VIEW, v);
    } catch {
      /* storage may be unavailable */
    }
  }
  const topoOn = $derived(view === "concept");
  /**
   * The Draft (v0.9 E666): drawn from the concept, every sheet of it one under the other, each in a dashed outline and
   * marked *k of N* where there's more than one, as the network sheet prints it, a sheet at a time.
   */
  const diagram = $derived(draftDiagram(editor.project, 146, { height: NET_SHEET_H, part: 0 }));
  /** Read only (v0.9 E666, turning E420's picks round): a click lights a network and picks nothing. */
  let lit = $state<string | null>(null);
  /** The draft zoomed by the wheel round the pointer (v0.9 E339), 1 to 8 times its fit. */
  let zoom = $state(1);
  /** The concept's zoom (v0.9 E648): out to a tenth, shown and set at its foot as the app's footer does; *Fit* all of it. */
  let tzoom = $state(1);
  const ZMIN = 0.1;
  let picEl = $state<HTMLElement | null>(null);
  /** To a zoom about the view's middle: what's in the middle stays there. */
  function zoomTo(z: number) {
    const next = Math.min(2, Math.max(ZMIN, z));
    const t = picEl?.querySelector<HTMLElement>(".topo");
    const old = tzoom;
    if (!picEl || !t || Math.abs(next - old) < 1e-9) return void (tzoom = next);
    const r = picEl.getBoundingClientRect();
    const cx = r.left + picEl.clientWidth / 2;
    const cy = r.top + picEl.clientHeight / 2;
    const body = t.querySelector<HTMLElement>(":scope > ul") ?? t;
    const tr = body.getBoundingClientRect();
    const dx = cx - tr.left;
    const dy = cy - tr.top;
    tzoom = next;
    void settled().then(() => {
      if (!picEl) return;
      const q = body.getBoundingClientRect();
      picEl.scrollLeft += q.left + (dx * next) / old - cx;
      picEl.scrollTop += q.top + (dy * next) / old - cy;
    });
  }
  function fitTree() {
    const body = picEl?.querySelector<HTMLElement>(".topo > ul");
    if (!picEl || !body) return;
    // What's drawn, measured on screen and put back to its own size; the room round it isn't counted.
    const r = body.getBoundingClientRect();
    const w = r.width / tzoom;
    const h = r.height / tzoom;
    if (w <= 0 || h <= 0) return;
    zoomTo(Math.min(picEl.clientWidth / w, picEl.clientHeight / h) * 0.92);
    void settled().then(() => {
      if (!picEl) return;
      const q = body.getBoundingClientRect();
      const p = picEl.getBoundingClientRect();
      picEl.scrollLeft += q.left + q.width / 2 - (p.left + picEl.clientWidth / 2);
      picEl.scrollTop += q.top + q.height / 2 - (p.top + picEl.clientHeight / 2);
    });
  }
  /** The wheel zooms about the pointer (v0.9 E624, E648): what's under it kept there; over an open menu, the menu's. */
  function wheelZoom(node: HTMLElement) {
    const on = (e: WheelEvent) => {
      if ((e.target as HTMLElement).closest(".menu, [role=menu], [role=listbox], .tapanel")) return;
      const tree = node.querySelector<HTMLElement>(".topo");
      if (tree && e.deltaY) {
        e.preventDefault();
        const old = tzoom;
        const next = Math.min(2, Math.max(ZMIN, old * (e.deltaY < 0 ? 1.1 : 1 / 1.1)));
        if (Math.abs(next - old) < 1e-9) return;
        // Measured on what's drawn, the room round it being the same on screen at any zoom.
        const body = tree.querySelector<HTMLElement>(":scope > ul") ?? tree;
        const t = body.getBoundingClientRect();
        const dx = e.clientX - t.left;
        const dy = e.clientY - t.top;
        tzoom = next;
        void settled().then(() => {
          const q = body.getBoundingClientRect();
          node.scrollLeft += q.left + (dx * next) / old - e.clientX;
          node.scrollTop += q.top + (dy * next) / old - e.clientY;
        });
        return;
      }
      const svg = node.querySelector("svg");
      if (!e.deltaY || !svg) return;
      e.preventDefault();
      const next = Math.min(8, Math.max(1, zoom * (e.deltaY < 0 ? 1.2 : 1 / 1.2)));
      if (Math.abs(next - zoom) < 1e-6) return;
      const r = svg.getBoundingClientRect();
      const u = (e.clientX - r.left) / r.width;
      const v = (e.clientY - r.top) / r.height;
      zoom = next;
      void settled().then(() => {
        const q = svg.getBoundingClientRect();
        node.scrollLeft += q.left + u * q.width - e.clientX;
        node.scrollTop += q.top + v * q.height - e.clientY;
      });
    };
    node.addEventListener("wheel", on, { passive: false });
    return { destroy: () => node.removeEventListener("wheel", on) };
  }
  /**
   * The picture moved with a drag (v0.9 E624, as a sheet is): the left button held and moved, or the middle, or Space
   * with the left over a card too, its scroll following the pointer. A press that moves under 4 px still picks; a drag
   * picks nothing as it's let go. Its words are never picked as text.
   */
  let space = $state(false);
  function dragPan(node: HTMLElement) {
    let start: { x: number; y: number; l: number; t: number; id: number } | null = null;
    let moved = false;
    const down = (e: PointerEvent) => {
      if (e.button !== 0 && e.button !== 1) return;
      const t = e.target as HTMLElement;
      if (t.closest(".tapanel, .tatab, .dtools, .viewsw, .zoombar, input, select, textarea, [contenteditable='plaintext-only']")) return;
      if (!space && e.button === 0 && t.closest(".menu, .plus, .ulq, .ulwhy, [draggable='true']")) return;
      if (e.button === 1 || space) e.preventDefault();
      start = { x: e.clientX, y: e.clientY, l: node.scrollLeft, t: node.scrollTop, id: e.pointerId };
      moved = false;
    };
    const move = (e: PointerEvent) => {
      // A grab cursor only where there's somewhere to move it to (v0.9 E624): at its fit, shown whole, none.
      if (!start) return void node.classList.toggle("canmove", node.scrollWidth > node.clientWidth + 1 || node.scrollHeight > node.clientHeight + 1);
      if (e.pointerId !== start.id) return;
      const dx = e.clientX - start.x;
      const dy = e.clientY - start.y;
      if (!moved && Math.hypot(dx, dy) < 4) return;
      if (!moved) {
        moved = true;
        node.setPointerCapture(e.pointerId);
        node.classList.add("panning");
      }
      node.scrollLeft = start.l - dx;
      node.scrollTop = start.t - dy;
    };
    const up = (e: PointerEvent) => {
      if (!start || e.pointerId !== start.id) return;
      if (moved) {
        node.classList.remove("panning");
        try {
          node.releasePointerCapture(e.pointerId);
        } catch {
          /* already let go */
        }
        // A drag picks nothing as it's let go.
        const stop = (c: Event) => (c.stopPropagation(), c.preventDefault());
        node.addEventListener("click", stop, { capture: true, once: true });
        setTimeout(() => node.removeEventListener("click", stop, { capture: true }), 0);
      }
      start = null;
    };
    // With Space held a card isn't dragged: the concept is.
    const noDrag = (e: DragEvent) => {
      if (space) e.preventDefault();
    };
    node.addEventListener("pointerdown", down);
    node.addEventListener("pointermove", move);
    node.addEventListener("pointerup", up);
    node.addEventListener("pointercancel", up);
    node.addEventListener("dragstart", noDrag, { capture: true });
    return {
      destroy() {
        node.removeEventListener("pointerdown", down);
        node.removeEventListener("pointermove", move);
        node.removeEventListener("pointerup", up);
        node.removeEventListener("pointercancel", up);
        node.removeEventListener("dragstart", noDrag, { capture: true });
      },
    };
  }
  function spaceKey(e: KeyboardEvent, on: boolean) {
    if (e.key !== " " && e.code !== "Space") return;
    const t = e.target as HTMLElement | null;
    if (t && (t.closest("input, textarea, select, [contenteditable='plaintext-only'], button") || t.isContentEditable)) return;
    space = on;
  }

  /** A box's interfaces, in a window from its card (v0.9 E653). */
  let ifWin = $state<string | null>(null);
  /** The network grid, a window (v0.9 E649): the data that drives the concept, redrawn as it's edited. */
  let gridWin = $state(false);
  let gridQ = $state("");
  /** The grid's tables (v0.9 E655, R59): its networks, its devices, its switches and its converters; patch points have none. */
  let gridTab: "networks" | "devices" | "switch" | "converter" = $state("devices");
  const gridTabs = $derived(
    gridWin
      ? [
          { key: "networks" as const, label: "Networks", n: nets.length },
          { key: "devices" as const, label: "Devices", n: nets.reduce((a, n) => a + networkMembers(editor.project, n).filter((m) => !m.host && !m.switch && !m.item.equipment).length + (n.sets ?? []).length, 0) },
          { key: "switch" as const, label: "Switches", n: equipRows(editor.project, "switch").length },
          { key: "converter" as const, label: "Converters", n: equipRows(editor.project, "converter").length },
        ]
      : [],
  );
  let gridFilter: "" | "drawing" | "design" = $state("");
  /** Its grid's networks opened (v0.9 E469, P24): each folded as the grid opens. */
  const gridOpen = new Opened();
  const gridCounts = $derived(gridWin ? netCounts(editor.project) : { drawing: 0, design: 0 });
  const allFolded = $derived(gridOpen.allFolded(nets.map((n) => n.id)));
  /** *Duplicate ×n…* in the grid's head (v0.9 E421): the picked devices, or the picked plant. */
  function duplicateFromHead() {
    const ids = editor.duplicateOf.length ? editor.duplicateOf : editor.designPick.plant;
    if (!ids.length) return editor.flash("Pick a device's row first, then Duplicate ×n… (or Ctrl+D in the grid)");
    editor.duplicateOf = ids;
    editor.open.designDuplicate = true;
  }
  /** An item as Network names it (v0.9 E672): its name, its tag after it once it's given. */
  const named = (it: PlantItem) => {
    const t = netName(editor.project, it);
    const tag = it.tag && !it.tag.endsWith("?") && it.tag !== t ? it.tag : "";
    return tag ? `${t} · ${tag}` : t;
  };
</script>

<svelte:window onkeydown={(e) => spaceKey(e, true)} onkeyup={(e) => spaceKey(e, false)} onblur={() => (space = false)} />

{#snippet netCount()}<span class="netcount">{nets.length} {nets.length === 1 ? "network" : "networks"}</span> <span class="q" title="Every network as the network sheet draws it, the picked network or equipment in the accent: click a card to see it in Properties. A drag moves it (the middle button, or Space with the left, over a card too); the wheel over it zooms in and out round the pointer. Place as sheet and Export PDF are on Design's bar">?</span>{/snippet}

<div class="nview">
  <div class="npage">
    <!-- Its head (v0.9 E640): the picked network's or equipment's name, its line ending with how many networks and the ?. -->
    {#if eqPick}
      <div class="phead">
        <span class="pt-tile"><Icon name="network" size={18} /></span>
        <div class="pt-ptitle">
          <strong class="tag">{named(eqPick)}</strong>
          <span class="pt-sub">{[equipmentLabel(eqPick.equipment!), portsText(eqPick)].filter(Boolean).join(" · ")}{" · "}{@render netCount()}</span>
        </div>
      </div>
    {:else if net}
      <div class="phead">
        <span class="pt-tile"><Icon name="network" size={18} /></span>
        <div class="pt-ptitle">
          <strong class="tag">{net.name}</strong>
          <span class="pt-sub">{[protocolWords(net), net.kind === "lan" ? "LAN" : "Bus", net.sitsOn ? "" : interfaceName(editor.project, net)].filter(Boolean).join(" · ")}{" · "}{@render netCount()}</span>
        </div>
      </div>
    {:else}
      <div class="phead"><div class="pt-ptitle"><strong>Networks</strong><span class="pt-sub">{@render netCount()}</span></div></div>
    {/if}
    <!-- The concept, the page's whole height, with nothing under it (v0.9 E650); no head of its own (v0.9 E640). -->
    <div class="pt-card diagram">
      {#if topoOn}
        <!-- What's to add, pinned over the concept's left as the browser is over the drawing (v0.9 E648); Grid beside it. -->
        <NetAddWindow {editor} bind:find bind:width={addW} oninterfaces={(id) => (ifWin = id)} />
        <div class="dtools" style:left="{addW + 10}px">
          <button onclick={() => (gridWin = true)} title="Every network's devices as a grid, a row a device: its changes redraw the concept">Grid</button>
        </div>
      {/if}
      <div class="viewsw" role="group" aria-label="The concept or the draft">
        <button class:on={view === "concept"} aria-pressed={view === "concept"} onclick={() => setView("concept")} title="The network concept, to work in: each network a bucket of what's on it, its switches its hubs, its ports counted">Concept</button>
        <button class:on={view === "draft"} aria-pressed={view === "draft"} onclick={() => setView("draft")} title="The network draft: the drawing the network sheet prints, read only; things are set up in the concept">Draft</button>
      </div>
      <div class="picture" class:topo={topoOn} class:spacing={space} use:wheelZoom use:dragPan bind:this={picEl}>
        {#if topoOn}
          <NetTopo {editor} picked={shownPick ? (shownPick.kind === "ctrl" ? "ctrl" : shownPick.id) : ""} zoom={tzoom} onpick={pickOn} onadded={added} {find} flagged={cardFlag} oninterfaces={(id) => (ifWin = id)} ondeletenet={deleteNet} />
        {:else}
          <svg viewBox="-2 -2 {diagram.w + 4} {diagram.h + 4}" style:aspect-ratio="{diagram.w + 4} / {diagram.h + 4}" style:width="{zoom * 100}%" style:max-width="{980 * zoom}px" style="--prim-ink: var(--text); --paper: var(--raised)">
            <Prims prims={diagram.prims} pick={lit ?? undefined} onpick={(q) => (lit = q.net && q.net !== lit ? q.net : null)} canPick={(q) => !!q.net} />
          </svg>
        {/if}
      </div>
      {#if topoOn}
        <!-- Its zoom at its foot, as the app's footer has it (v0.9 E648): −, how far, +, 100% and Fit. -->
        <div class="zoombar" role="group" aria-label="Zoom">
          <button onclick={() => zoomTo(tzoom / 1.2)} disabled={tzoom <= ZMIN + 1e-6} title="Zoom out" aria-label="Zoom out">−</button>
          <span class="zpct">{Math.round(tzoom * 100)}%</span>
          <button onclick={() => zoomTo(tzoom * 1.2)} disabled={tzoom >= 2 - 1e-6} title="Zoom in" aria-label="Zoom in">+</button>
          <button onclick={() => zoomTo(1)} title="Back to 100%">100%</button>
          <button onclick={fitTree} title="All of it in view">Fit</button>
        </div>
      {/if}
    </div>
  </div>
</div>

{#if shownPick && propsOpen}
  <!-- Properties (v0.9 E652): a window, moved and sized as every window is, its place kept; it follows the picks. -->
  <Modal title="Properties" store="network-props" width={400} onclose={() => (propsOpen = false)}>
    <NetProps {editor} pick={shownPick} />
  </Modal>
{/if}
{#if ifWin && eqById.get(ifWin)}
  {@const q = eqById.get(ifWin)!}
  <Modal title="Interfaces · {named(q)}" store="network-interfaces" width={720} onclose={() => (ifWin = null)}>
    <IfaceGrid {editor} id={q.id} />
  </Modal>
{/if}
{#if gridWin}
  <!-- The network grid (v0.9 E649): 90% of the screen's width, never under 1100 px; once dragged, as dragged. -->
  <Modal title="Network grid" store="network-grid" vw={90} width={1100} onclose={() => (gridWin = false)}>
    <div class="gwin">
      <!-- A table for each kind of thing (v0.9 E655, R59): all a network is, as rows and columns. -->
      <div class="gtabs" role="tablist" aria-label="Tables">
        {#each gridTabs as t (t.key)}<button role="tab" aria-selected={gridTab === t.key} class:on={gridTab === t.key} onclick={() => (gridTab = t.key)}>{t.label} <span class="tn">{t.n}</span></button>{/each}
      </div>
      <div class="chiprow" role="group" aria-label="Show">
        <input type="search" class="gfind" placeholder={gridTab === "devices" ? "Find a device…" : gridTab === "networks" ? "Find a network…" : "Find equipment…"} bind:value={gridQ} aria-label="Find in the table" />
        {#if gridTab === "devices"}
          <button class="lchip" class:on={gridFilter === ""} onclick={() => (gridFilter = "")}>All</button>
          <button class="lchip" class:on={gridFilter === "drawing"} onclick={() => (gridFilter = "drawing")} title="On their network by the drawing's wiring">From the drawing {gridCounts.drawing}</button>
          <button class="lchip" class:on={gridFilter === "design"} onclick={() => (gridFilter = "design")} title="On their network in Design only, not wired yet">Design only {gridCounts.design}</button>
          <span class="grow"></span>
          <FoldAllButton expands={allFolded} disabled={!nets.length} onclick={() => gridOpen.all(nets.map((n) => n.id), !allFolded)} />
          <button onclick={duplicateFromHead} title="Copies of the picked devices, their tags counting on (Ctrl+D in the grid)">Duplicate ×n…</button>
        {/if}
      </div>
      {#if gridTab === "devices"}
        <NetworkGrid {editor} filter={gridFilter} q={gridQ} folded={gridOpen.folded} onfold={gridOpen.toggle} />
      {:else}
        {#key gridTab}<NetTable {editor} table={gridTab} q={gridQ} />{/key}
      {/if}
    </div>
  </Modal>
{/if}

<style>
  .nview {
    height: 100%;
    min-height: 0;
    display: flex;
  }
  .npage {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 8px;
    padding: 10px 12px;
    min-height: 0;
  }
  .phead {
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 2px 2px 4px;
  }
  .pt-tile {
    display: grid;
    place-items: center;
    width: 30px;
    height: 30px;
    border-radius: 6px;
    background: var(--raised);
    color: var(--accent);
  }
  .pt-ptitle {
    display: flex;
    flex-direction: column;
    min-width: 0;
  }
  .pt-ptitle strong {
    font-size: 15px;
  }
  .pt-sub {
    color: var(--text-3);
    font-size: 12px;
  }
  .netcount {
    color: var(--text-2);
  }
  .q {
    display: inline-grid;
    place-items: center;
    width: 15px;
    height: 15px;
    border: 1px solid var(--line-strong);
    border-radius: 50%;
    font-size: 10px;
    color: var(--text-2);
    cursor: help;
  }
  /* The concept the page's whole height (v0.9 E650): nothing under it. */
  .pt-card.diagram {
    position: relative;
    flex: 1 1 auto;
    min-height: 0;
    display: flex;
    flex-direction: column;
    border: 1px solid var(--line);
    border-radius: 6px;
    background: var(--panel);
    overflow: hidden;
  }
  .picture {
    flex: 1 1 auto;
    min-height: 0;
    overflow: auto;
    user-select: none;
    -webkit-user-select: none;
  }
  .picture:global(.canmove) {
    cursor: grab;
  }
  .picture:global(.panning),
  .picture.spacing {
    cursor: grabbing;
  }
  .picture:not(.topo) {
    padding: 10px;
  }
  .picture svg {
    display: block;
    margin: 0 auto;
  }
  /* Concept | Draft at its top (v0.9 E639), over the picture. */
  .viewsw {
    position: absolute;
    top: 8px;
    left: 50%;
    transform: translateX(-50%);
    z-index: 19;
    display: flex;
    box-shadow: 0 2px 8px var(--shadow);
    border-radius: 5px;
  }
  .viewsw button {
    border-radius: 0;
    padding: 3px 12px;
    font-size: 12px;
  }
  .viewsw button:first-child {
    border-radius: 5px 0 0 5px;
  }
  .viewsw button:last-child {
    border-radius: 0 5px 5px 0;
    margin-left: -1px;
  }
  .viewsw button.on {
    background: var(--accent);
    border-color: var(--accent);
    color: var(--on-accent);
  }
  /* Grid beside To add, over the concept's top left (v0.9 E649). */
  .dtools {
    position: absolute;
    top: 8px;
    z-index: 18;
    display: flex;
    gap: 6px;
  }
  .dtools button {
    box-shadow: 0 2px 8px var(--shadow);
  }
  /* Its zoom at its foot (v0.9 E648). */
  .zoombar {
    position: absolute;
    right: 10px;
    bottom: 10px;
    z-index: 18;
    display: flex;
    align-items: center;
    gap: 4px;
    padding: 3px 6px;
    border: 1px solid var(--line);
    border-radius: 6px;
    background: var(--panel);
    box-shadow: 0 2px 8px var(--shadow);
    font-size: 12px;
  }
  .zoombar button {
    padding: 1px 8px;
    font-size: 12px;
  }
  .zpct {
    min-width: 40px;
    text-align: center;
    color: var(--text-2);
  }
  .gwin {
    display: flex;
    flex-direction: column;
    gap: 8px;
    height: min(78vh, 760px);
    min-height: 0;
  }
  /* The grid's tables as tabs (v0.9 E655), each with its count. */
  .gtabs {
    display: inline-flex;
    align-self: flex-start;
  }
  .gtabs button {
    border-radius: 0;
    padding: 3px 12px;
  }
  .gtabs button:first-child {
    border-radius: 4px 0 0 4px;
  }
  .gtabs button:last-child {
    border-radius: 0 4px 4px 0;
  }
  .gtabs button + button {
    margin-left: -1px;
  }
  .gtabs button.on {
    background: var(--picked);
    color: var(--accent);
    border-color: var(--accent);
    position: relative;
  }
  .gtabs .tn {
    color: var(--text-3);
    font-size: 11px;
    margin-left: 2px;
  }
  .chiprow {
    display: flex;
    align-items: center;
    gap: 6px;
    flex-wrap: wrap;
  }
  .gfind {
    width: 220px;
  }
  .grow {
    flex: 1;
  }
  .lchip {
    padding: 1px 9px;
    border-radius: 10px;
    font-size: 12px;
  }
  .lchip.on {
    background: var(--accent);
    border-color: var(--accent);
    color: var(--on-accent);
  }
</style>
