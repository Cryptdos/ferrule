<script lang="ts">
  /**
   * The Network view (v0.9 E639, as on the network board): no list (v0.9 E648; R49 and R54's P1 turned round for it), the
   * page its head and the concept, *Concept | Draft | Grid* at its top (the grid a view of its own since E792: every network
   * and what's on it as one table, as Equipment's is), *To add* pinned over the concept's left, a zoom bar at its foot. The concept is moved with a drag (v0.9 E624) and zoomed with the wheel about the pointer.
   * What's clicked on it opens in *Properties*, a property grid in a window (v0.9 E652); a box's interfaces in a window
   * of their own (v0.9 E653). Nothing under the concept (v0.9 E650); network
   * equipment is edited on its card, with no set-up of its own (v0.9 E651).
   */
  import { networkDrawn } from "../../core/nettopo";
  import { tick as settled, untrack } from "svelte";
  import type { Editor } from "../editor.svelte";
  import type { PlantItem } from "../../core/model";
  import { deleteNetwork, interfaceName, netName, protocolWords } from "../../core/network";
  import { draftDiagram } from "../../core/netdraft";
  import { UNIT_MM } from "../../core/geometry";
  import { NET_SHEET_H } from "../../core/networkdraw";
  import { equipmentLabel, equipmentOf, portsText } from "../../core/equipment";
  import { networkSideChecks, networkMembers } from "../../core/addresses";
  import { rowById, type NRow } from "../../core/nettable";
  import { plantFlags } from "../checkdots";
  import { placeOf, keepPlace } from "../places";
  import Prims from "./Prims.svelte";
  import NetTopo from "./NetTopo.svelte";
  import NetAddWindow from "./NetAddWindow.svelte";
  import NetProps, { type NetPick } from "./NetProps.svelte";
  import NetSheet from "./NetSheet.svelte";
  import IfaceGrid from "./IfaceGrid.svelte";
  import Modal from "./Modal.svelte";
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
  /** What's picked as the table's row, and a row picked in the table as the page's pick: one pick for the three views (E792). */
  const pickRow = $derived.by((): NRow | undefined => {
    const p = shownPick;
    if (!p) return undefined;
    return rowById(editor.project, p.kind === "net" ? `n:${p.id}` : p.kind === "set" ? `s:${p.id}` : p.kind === "ctrl" ? `c:${nets.find((n) => n.sitsOn)?.id ?? ""}` : `p:${p.id}`);
  });
  function pickFromTable(r: NRow | undefined) {
    if (!r) return;
    if (r.net) editor.networkPick = r.net;
    boardPick = r.kind === "ctrl" ? { kind: "ctrl" } : r.kind === "dev" ? { kind: "dev", id: r.plant!, net: r.net } : r.kind === "set" ? { kind: "set", id: r.set!, net: r.net } : null;
    equipPick = r.kind === "equip" ? r.plant! : null;
  }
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
    if (!propsOpen && view !== "grid") fitProps();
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

  /** *Concept | Draft | Grid* (v0.9 E639, E792): the concept to work in; the draft, as the sheet prints it; the same as a table. */
  const VIEW = "ferrule.network.view";
  type View = "concept" | "draft" | "grid";
  let view = $state<View>(
    ((): View => {
      try {
        const v = localStorage.getItem(VIEW);
        return v === "draft" || v === "grid" ? v : "concept";
      } catch {
        return "concept";
      }
    })(),
  );
  /** Where each view was left, to go back to; the draft opens at its top. */
  const left: Partial<Record<View, [number, number]>> = {};
  function setView(v: View) {
    if (picEl) left[view] = [picEl.scrollLeft, picEl.scrollTop];
    view = v;
    const at = left[v] ?? (v === "draft" ? [0, 0] : undefined);
    if (at) void settled().then(() => requestAnimationFrame(() => picEl?.scrollTo(at[0]!, at[1]!)));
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
  /**
   * The concept against the sheets (E773, ruled 30 Dec 2026, 16:19): on by itself once something of the network side is
   * drawn, so one only being planned stays plain; turned on or off by hand, kept so on this machine.
   */
  let compareSet: boolean | undefined = $state(untrack(() => { try { const v = localStorage.getItem("ferrule.net.compare"); return v === null ? undefined : v === "1"; } catch { return undefined; } }));
  const comparing = $derived(compareSet ?? networkDrawn(editor.project));
  function setCompare(on: boolean) {
    compareSet = on;
    try {
      localStorage.setItem("ferrule.net.compare", on ? "1" : "0");
    } catch {
      /* storage may be unavailable */
    }
  }
  /**
   * Each view's zoom, set the one way (v0.9 E648; the draft's with the concept's since E799: it went no further out than
   * its width, v0.9 E339): out to a tenth, by the wheel about the pointer or at its foot as the app's footer does; *Fit*
   * all of it. The draft's 100% is the size it prints at, and it opens with its width in view.
   */
  let tzoom = $state(1);
  let dzoom = $state<number | null>(null);
  const ZMIN = 0.1;
  let picEl = $state<HTMLElement | null>(null);
  let picW = $state(0);
  /** The draft's own size, px: as it prints, and the room round it. */
  const paper = $derived((n: number) => ((n + 4) * UNIT_MM * 96) / 25.4);
  const zoom = $derived(topoOn ? tzoom : (dzoom ?? Math.min(1, Math.max(ZMIN, (picW - 20) / paper(diagram.w)))));
  const ZMAX = $derived(topoOn ? 2 : 8);
  /** What's drawn: the concept's cards, or the draft's drawing. */
  const drawn = (el: HTMLElement | null): Element | null | undefined => (topoOn ? (el?.querySelector(".topo > ul") ?? el?.querySelector(".topo")) : el?.querySelector("svg"));
  /** To a zoom, what's at `x`, `y` on screen kept there (measured on what's drawn, the room round it being the same at any zoom). */
  function zoomAbout(z: number, x: number, y: number) {
    const next = Math.min(ZMAX, Math.max(ZMIN, z));
    const old = zoom;
    const el = picEl;
    const body = drawn(el);
    const set = () => (topoOn ? (tzoom = next) : (dzoom = next));
    if (!el || !body || Math.abs(next - old) < 1e-9) return void set();
    const was = body.getBoundingClientRect();
    set();
    void settled().then(() => {
      const q = body.getBoundingClientRect();
      el.scrollLeft += q.left + ((x - was.left) * next) / old - x;
      el.scrollTop += q.top + ((y - was.top) * next) / old - y;
    });
  }
  /** To a zoom about the view's middle: what's in the middle stays there. */
  function zoomTo(z: number) {
    const r = picEl?.getBoundingClientRect();
    zoomAbout(z, (r?.left ?? 0) + (picEl?.clientWidth ?? 0) / 2, (r?.top ?? 0) + (picEl?.clientHeight ?? 0) / 2);
  }
  function fitAll() {
    const body = drawn(picEl);
    if (!picEl || !body) return;
    // What's drawn, measured on screen and put back to its own size; the room round it isn't counted.
    const r = body.getBoundingClientRect();
    const w = r.width / zoom;
    const h = r.height / zoom;
    if (w <= 0 || h <= 0) return;
    // A small one no larger than twice its size.
    zoomTo(Math.min(2, Math.min(picEl.clientWidth / w, picEl.clientHeight / h) * (topoOn ? 0.92 : 0.95)));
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
      if (!e.deltaY || !drawn(node)) return;
      e.preventDefault();
      zoomAbout(zoom * (e.deltaY < 0 ? 1.1 : 1 / 1.1), e.clientX, e.clientY);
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
          {#if topoOn}<button class:on={comparing} aria-pressed={comparing} onclick={() => setCompare(!comparing)} title="Against what's drawn: yellow, still to draw or to wire on a sheet; red, wired another way than it's shown; plain, drawn as shown">Compare with the sheets</button>{/if}
        </div>
      {/if}
      <div class="viewsw" role="group" aria-label="The concept, the draft or the grid">
        <button class:on={view === "concept"} aria-pressed={view === "concept"} onclick={() => setView("concept")} title="The network concept, to work in: each network a bucket of what's on it, its switches its hubs, its ports counted">Concept</button>
        <button class:on={view === "draft"} aria-pressed={view === "draft"} onclick={() => setView("draft")} title="The network draft: the drawing the network sheet prints, read only; things are set up in the concept">Draft</button>
        <button class:on={view === "grid"} aria-pressed={view === "grid"} onclick={() => setView("grid")} title="Every network and what's on it as one table, a row each: what's set here redraws the concept, and what's set there this">Grid</button>
      </div>
      {#if view === "grid"}
        <div class="tablebox"><NetSheet {editor} pick={pickRow?.id ?? ""} onpick={pickFromTable} oninterfaces={(id) => (ifWin = id)} /></div>
      {:else}
      <div class="picture" class:topo={topoOn} class:spacing={space} use:wheelZoom use:dragPan bind:this={picEl} bind:clientWidth={picW}>
        {#if topoOn}
          <NetTopo {editor} picked={shownPick ? (shownPick.kind === "ctrl" ? "ctrl" : shownPick.id) : ""} zoom={tzoom} onpick={pickOn} onadded={added} {find} flagged={cardFlag} oninterfaces={(id) => (ifWin = id)} ondeletenet={deleteNet} compare={comparing} />
        {:else}
          <svg viewBox="-2 -2 {diagram.w + 4} {diagram.h + 4}" style:width="{paper(diagram.w) * zoom}px" style:height="{paper(diagram.h) * zoom}px" style="--prim-ink: var(--text); --paper: var(--raised)">
            <Prims prims={diagram.prims} pick={lit ?? undefined} onpick={(q) => (lit = q.net && q.net !== lit ? q.net : null)} canPick={(q) => !!q.net} />
          </svg>
        {/if}
      </div>
      {/if}
      {#if view !== "grid"}
        <!-- Its zoom at its foot, as the app's footer has it (v0.9 E648; the draft's too, E799): −, how far, +, 100% and Fit. -->
        <div class="zoombar" role="group" aria-label="Zoom">
          <button onclick={() => zoomTo(zoom / 1.2)} disabled={zoom <= ZMIN + 1e-6} title="Zoom out" aria-label="Zoom out">−</button>
          <span class="zpct">{Math.round(zoom * 100)}%</span>
          <button onclick={() => zoomTo(zoom * 1.2)} disabled={zoom >= ZMAX - 1e-6} title="Zoom in" aria-label="Zoom in">+</button>
          <button onclick={() => zoomTo(1)} title={topoOn ? "Back to 100%" : "The size it prints at"}>100%</button>
          <button onclick={fitAll} title="All of it in view">Fit</button>
        </div>
      {/if}
    </div>
  </div>
</div>

{#if pickRow && propsOpen && view !== "grid"}
  <!-- Properties (v0.9 E652): a window, moved and sized as every window is, its place kept; it follows the picks. -->
  <Modal title="Properties" store="network-props" width={400} onclose={() => (propsOpen = false)}>
    <NetProps {editor} rows={[pickRow]} oninterfaces={(id) => (ifWin = id)} />
  </Modal>
{/if}
{#if ifWin && eqById.get(ifWin)}
  {@const q = eqById.get(ifWin)!}
  <Modal title="Interfaces · {named(q)}" store="network-interfaces" width={720} onclose={() => (ifWin = null)}>
    <IfaceGrid {editor} id={q.id} />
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
    display: grid;
    padding: 10px;
    scrollbar-gutter: stable;
  }
  .picture svg {
    display: block;
    margin: auto;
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
  .viewsw button + button {
    margin-left: -1px;
  }
  .viewsw button:last-child {
    border-radius: 0 5px 5px 0;
  }
  .viewsw button.on {
    background: var(--accent);
    border-color: var(--accent);
    color: var(--on-accent);
  }
  .tablebox {
    flex: 1 1 auto;
    min-height: 0;
  }
  /* Beside To add, over the concept's top left. */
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
  .dtools button.on {
    background: var(--picked);
    border-color: var(--accent);
    color: var(--on-picked);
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
</style>
