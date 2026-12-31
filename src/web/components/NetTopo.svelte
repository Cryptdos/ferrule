<script lang="ts">
  /**
   * The network concept (v0.9 E661, E665, E667, E668, E635, E641, E647, E677; as on the network board): the networks as
   * buckets, each holding what's on it; a LAN one bucket of what's switched together, what's plugged into what from its
   * root (the site's cloud, or the interface it leaves from), each box's ports counted by kind, red where short; a bus
   * its master at its head and its load against what its kind allows; the networks off a box hung under it. A click
   * picks; a + offers new things only, each with the interface it needs; a card dragged where it goes is a move, its
   * refusal said at the pointer. Not printed: the network sheet draws the Draft (`draftDiagram`, v0.9 E666) from it.
   */
  import { tick } from "svelte";
  import type { Editor } from "../editor.svelte";
  import type { NetSet, Network, PlantItem } from "../../core/model";
  import {
    addEquipmentOn,
    addNetworkOff,
    addSiteNetwork,
    busLoads,
    controllerHost,
    dropOn,
    dropRefusal,
    hungNets,
    kindCounts,
    lanTree,
    moveNetBefore,
    netRoom,
    netSiblings,
    netsOffBox,
    onlyOnCanvas,
    plugOn,
    settlePorts,
    takeOff,
    againstSheets,
    topology,
    type AgainstSheets,
    type Dragged,
    type DropAt,
    type PlugNode,
    type TopoNode,
  } from "../../core/nettopo";
  import { givenTag, hostsFor, setLeavesFrom, interfaceName, netName, offeredFor, portShown, protocolWords, wiredOn } from "../../core/network";
  import { networkMembers } from "../../core/addresses";
  import { addNetSet, removeNetSet, setTags, setWhat } from "../../core/runs";
  import { deviceFits, equipmentIcon, equipmentLabel, portsText } from "../../core/equipment";
  import { suitsKind } from "../../core/devices";
  import { deletePlant, setDevices, updatePlant } from "../../core/ops";
  import ContextMenu, { type MenuItem } from "./ContextMenu.svelte";
  import { dismiss } from "../dismiss";
  import { controllerTag } from "../../core/modules";
  import { drag } from "./netdrag.svelte";
  import Icon from "./Icon.svelte";

  let {
    editor,
    picked,
    zoom = 1,
    onpick,
    onadded,
    find = "",
    flagged,
    oninterfaces,
    ondeletenet,
    compare = false,
  }: {
    editor: Editor;
    /** The picked network's, box's, device's or set's id; `ctrl` the controller. */
    picked: string;
    zoom?: number;
    onpick: (q: { net?: string; of?: string; dev?: string; set?: string; ctrl?: boolean }) => void;
    /** Something new made by a +, picked as it's made. */
    onadded: (q: { net?: string; of?: string }) => void;
    /** Words found in *To add* (v0.9 E648): what they're in lit on the concept too. */
    find?: string;
    /** Check's level on a card, by its id (v0.9 E648: the list's marks, on the cards). */
    flagged?: (id: string) => "error" | "warning" | undefined;
    /** A box's *Interfaces* (v0.9 E653): its interfaces in a window. */
    oninterfaces?: (id: string) => void;
    /** A network's corner ✕ (v0.9 E651): the network deleted. */
    ondeletenet?: (id: string) => void;
    /** Set against the sheets (E773, ruled 30 Dec 2026, 16:19): yellow, still to draw or wire; red, wired another way. */
    compare?: boolean;
  } = $props();
  const sheets = $derived.by(() => {
    const m = new Map<string, AgainstSheets>();
    if (compare) for (const n of editor.project.networks ?? []) for (const [id, a] of againstSheets(editor.project, n)) if (!m.has(id) || a.level === "wrong") m.set(id, a);
    return m;
  });

  const topo = $derived(topology(editor.project));
  const ctrl = $derived(editor.project.controllers?.[0]);
  /** Room round the concept, the same on screen at any zoom, so a zoom about the pointer keeps what's under it there. */
  const PADX = 2000;
  const PADY = 1000;
  /** Each network's node from the tree, or one made for it. */
  const netNodes = $derived.by(() => {
    const m = new Map<string, TopoNode & { kind: "net" }>();
    const walk = (k: TopoNode) => {
      if (k.kind === "net") m.set(k.net.id, k);
      for (const c of k.kids) walk(c);
    };
    if (topo.site) walk(topo.site);
    walk(topo.controller);
    for (const l of topo.loose) walk(l);
    return m;
  });
  const mkNet = (net: Network): TopoNode & { kind: "net" } => {
    const ms = networkMembers(editor.project, net)
      .filter((m) => !m.host && !m.item.module)
      .map((m) => m.item);
    return { kind: "net", net, kids: ms.filter((x) => x.equipment).map((item) => ({ kind: "equip" as const, item, kids: [], devices: [] })), devices: ms.filter((x) => !x.equipment), sets: net.sets ?? [] };
  };
  const nodeOf = (net: Network) => netNodes.get(net.id) ?? mkNet(net);
  const eqNode = (item: PlantItem): TopoNode => ({ kind: "equip", item, kids: [], devices: [] });
  const hung = $derived(hungNets(editor.project));
  /** Networks hung off no box, drawn at the top beside the site's. */
  const orphans = $derived((editor.project.networks ?? []).filter((n) => !n.sitsOn && !hung.has(n.id)));
  const ctrlNets = $derived.by(() => {
    const h = controllerHost(editor.project);
    return h ? netsOffBox(editor.project, h) : [];
  });
  const boxName = (it: PlantItem) => netName(editor.project, it);
  /** By its name, its tag after it once it's given (v0.9 E672). */
  const named = (it: PlantItem) => {
    const t = givenTag(it);
    const n = netName(editor.project, it);
    return t && t !== n ? `${n} · ${t}` : n;
  };
  /** A network's line under its name: its protocol (plain Ethernet on a LAN with none, v0.9 E636), the interface it leaves from. */
  const netMeta = (n: Network) => [protocolWords(n), n.sitsOn ? "" : interfaceName(editor.project, n)].filter(Boolean).join(" · ");

  /** What's picked, scrolled into sight where it's out of it, once drawn; not on the first draw. */
  let root: HTMLElement | undefined = $state();
  let firstPick = true;
  $effect(() => {
    void picked;
    if (firstPick) return void (firstPick = false);
    void tick().then(() => root?.querySelector(".on")?.scrollIntoView({ block: "nearest", inline: "nearest" }));
  });

  /** The + open (its card's key), and the devices' list in it where that's open. */
  let menu = $state("");
  let sub = $state("");
  type Opt = { label: string; hint?: string; run?: () => void; devices?: string; remark?: true };
  function done(what: { net?: string; of?: string; set?: string }) {
    menu = "";
    sub = "";
    // A new set is picked, as its network's would be.
    if (what.set && what.net) return void onpick({ set: what.set, net: what.net });
    onadded(what);
  }
  function act(f: (p: typeof editor.project) => { net?: string; of?: string; set?: string }) {
    let what: { net?: string; of?: string; set?: string } = {};
    if (editor.apply((p) => void (what = f(p)))) done(what);
  }
  /** What a + offers (E641): new things only, where they fit, each with the interface it needs; none where there's no room. */
  function optsFor(n: TopoNode): Opt[] {
    const room = (id: string) => netRoom(editor.project, id);
    const bus = (from: string, r: { serial: number }): Opt =>
      r.serial > 0 ? { label: "A bus off it", hint: `from a serial interface it has free (${r.serial})`, run: () => act((p) => ({ net: addNetworkOff(p, from, "bus").id })) } : { label: "No serial interface free", hint: "for a bus off it", remark: true };
    const lan = (from: string, r: { eth: number }, hint = "another subnet, apart from the LAN it's on"): Opt =>
      r.eth > 0 ? { label: "A LAN of its own", hint: `${hint} (${r.eth} Ethernet free)`, run: () => act((p) => ({ net: addNetworkOff(p, from, "lan").id })) } : { label: "No Ethernet port free", hint: "for a LAN of its own", remark: true };
    if (n.kind === "controller") {
      const host = controllerHost(editor.project);
      const r = host ? room(host.id) : { serial: 0, eth: 0 };
      return [bus("", r), lan("", r), ...(topo.site ? [] : [{ label: "The network it sits on", hint: "the site's LAN, the panel's kit on it with it", run: () => act((p) => ({ net: addSiteNetwork(p).id })) }])];
    }
    if (n.kind === "net")
      return [
        { label: "A set", hint: "many of one kind, counted", run: () => act((p) => ({ set: addNetSet(p, n.net.id).id, net: n.net.id })) },
        ...(n.net.kind === "lan" ? [{ label: "A switch on it", run: () => act((p) => ({ of: addEquipmentOn(p, n.net.id, "switch").id })) }] : []),
        { label: "A converter on it", hint: "a gateway, a media or a level converter…", run: () => act((p) => ({ of: addEquipmentOn(p, n.net.id, "converter").id })) },
        ...(candidates(n.net.id).length ? [{ label: "A device on it…", hint: "from the plant that can go on it", devices: n.net.id }] : []),
      ];
    const r = room(n.item.id);
    return n.item.equipment === "switch" ? [lan(n.item.id, r, "a VLAN or another subnet: what's plugged into it is on its LAN already")] : [bus(n.item.id, r), lan(n.item.id, r)];
  }
  /** What can go on a network and isn't on it (v0.8 E328's filter), equipment apart. */
  function candidates(netId: string): PlantItem[] {
    const net = editor.project.networks?.find((x) => x.id === netId);
    if (!net) return [];
    const on = new Set(networkMembers(editor.project, net).map((m) => m.item.id));
    return offeredFor(editor.project, net).filter((x) => !on.has(x.id) && !x.equipment);
  }
  function toggle(key: string) {
    menu = menu === key ? "" : key;
    sub = "";
  }
  /** Opened with its top in sight, scrolled to its middle once (not on every change). */
  function centred(el: HTMLElement) {
    const pic = el.closest<HTMLElement>(".picture");
    if (pic)
      requestAnimationFrame(() => {
        pic.scrollLeft = Math.max(0, (pic.scrollWidth - pic.clientWidth) / 2);
        pic.scrollTop = Math.max(0, PADY - 40);
      });
  }

  // Drag and drop (E647): what's dragged, what it's over, and why it can't go there where it can't, said at the pointer.
  let over = $state("");
  let refused = $state("");
  let pointer = $state({ x: 0, y: 0 });
  const keyOf = (at: DropAt) => ("id" in at ? `${at.kind}:${at.id}` : at.kind);
  function dragStart(e: DragEvent, what: Dragged) {
    e.stopPropagation();
    drag.what = what;
    menu = "";
    e.dataTransfer?.setData("text/plain", JSON.stringify(what));
    if (e.dataTransfer) e.dataTransfer.effectAllowed = "move";
  }
  function dragOver(e: DragEvent, at: DropAt) {
    if (!drag.what) return;
    e.stopPropagation();
    pointer = { x: e.clientX, y: e.clientY };
    const why = dropRefusal(editor.project, drag.what, at);
    refused = why;
    over = keyOf(at);
    if (!why) {
      e.preventDefault();
      if (e.dataTransfer) e.dataTransfer.dropEffect = "move";
    }
  }
  function dragLeave(at: DropAt) {
    if (over === keyOf(at)) ((over = ""), (refused = ""));
  }
  function drop(e: DragEvent, at: DropAt) {
    e.preventDefault();
    e.stopPropagation();
    const what = drag.what;
    drag.what = null;
    over = "";
    refused = "";
    if (!what || dropRefusal(editor.project, what, at)) return;
    let made: string | void = undefined;
    editor.apply((p) => void (made = dropOn(p, what, at)));
    // A set made where it's let go, picked to set it up, on whichever network it went on.
    if (what.kind === "newset" && made) {
      const on = (editor.project.networks ?? []).find((n) => (n.sets ?? []).some((st) => st.id === made));
      if (on) onpick({ set: made, net: on.id });
    }
  }
  /**
   * A network dragged along its row (E647): anywhere along the row of the networks off the same box it goes where the
   * pointer is, a marker showing the place. Above or below the row, a drop does what it does on what's under it.
   */
  let rowAt = $state<{ before: string | null; x: number; top: number; height: number } | null>(null);
  function rowOver(e: DragEvent) {
    rowAt = null;
    const w = drag.what;
    if (!w || w.kind !== "net") return;
    const sibs = netSiblings(editor.project, w.id);
    const els = sibs.map((id) => ({ id, el: root?.querySelector<HTMLElement>(`.bucket[data-net="${id}"]`) })).filter((x): x is { id: string; el: HTMLElement } => !!x.el);
    if (els.length < 2) return;
    const rs = els.map((x) => ({ id: x.id, r: x.el.getBoundingClientRect() }));
    const top = Math.min(...rs.map((x) => x.r.top)) - 28;
    const bottom = Math.max(...rs.map((x) => x.r.top + Math.min(x.r.height, 160)));
    if (e.clientY < top || e.clientY > bottom) return;
    const others = rs.filter((x) => x.id !== w.id).sort((a, b) => a.r.left - b.r.left);
    const next = others.find((x) => x.r.left + x.r.width / 2 > e.clientX);
    const prev = [...others].reverse().find((x) => x.r.left + x.r.width / 2 <= e.clientX);
    const x = next && prev ? (prev.r.right + next.r.left) / 2 : next ? next.r.left - 8 : prev ? prev.r.right + 8 : e.clientX;
    e.preventDefault();
    e.stopPropagation();
    if (e.dataTransfer) e.dataTransfer.dropEffect = "move";
    over = "";
    refused = "";
    pointer = { x: e.clientX, y: e.clientY };
    rowAt = { before: next?.id ?? null, x, top: top + 20, height: bottom - top - 20 };
  }
  function rowDrop(e: DragEvent) {
    const w = drag.what;
    const at = rowAt;
    rowAt = null;
    if (!w || w.kind !== "net" || !at) return;
    e.preventDefault();
    e.stopPropagation();
    drag.what = null;
    editor.apply((p) => moveNetBefore(p, w.id, at.before));
  }
  function dragEnd() {
    rowAt = null;
    drag.what = null;
    over = "";
    refused = "";
  }
  /** A bus whose load's (?) is open: why it's counted so, and the standard it's from. */
  let ulOpen = $state("");
  const deviceName = (it: PlantItem) => (it.device ? ((editor.project.devices ?? []).find((d) => d.id === it.device)?.name ?? "A device not in the project") : undefined);
  const ctrlName = $derived(ctrl?.description?.trim() || "Controller");
  /** What's wired on a network: taken off on the drawing, so no ✕ (v0.9 E376). */
  const wiredNow = $derived(wiredOn(editor.project));
  /** Found in *To add* (v0.9 E648): lit on the concept, the controller by its tag, its description or *Controller*. */
  const hit = (...words: string[]) => !!find.trim() && words.join(" ").toLowerCase().includes(find.trim().toLowerCase());

  /**
   * Network equipment edited on its card (v0.9 E651): its name in place, the same element made editable so the card
   * keeps its shape and size, Enter keeping it and Esc going back, never left empty (v0.9 E290).
   */
  let naming = $state("");
  let nameKey = $state(0);
  const nameEl = (id: string) => root?.querySelector<HTMLElement>(`[data-nm="${CSS.escape(id)}"]`) ?? null;
  async function startNaming(it: PlantItem) {
    naming = it.id;
    devMenu = "";
    await tick();
    const el = nameEl(it.id);
    if (!el) return;
    el.focus();
    const r = document.createRange();
    r.selectNodeContents(el);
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
    const v = (nameEl(id)?.textContent ?? "").replace(/\s+/g, " ").trim();
    naming = "";
    nameKey++;
    const it = editor.project.plant.find((x) => x.id === id);
    if (!keep || !it || v === it.description || (!it.description && v === boxName(it))) return;
    if (!v) return void editor.flash("Network equipment needs a description: Network names it by it");
    editor.apply((p) => updatePlant(p, id, { description: v }));
  }
  /** Its device, a line under its name (v0.9 E651): the devices that suit it, its kind's (v0.9 E669), and *None*. */
  let devMenu = $state("");
  const eqDevices = $derived((editor.project.devices ?? []).filter((d) => suitsKind(d, "netEquipment")));
  function setDevice(id: string, deviceId: string) {
    devMenu = "";
    // Given a device, it takes the device's interfaces (v0.9 E669); what's on a network it can't be on now comes off.
    editor.apply((p) => {
      setDevices(p, [`plant:${id}`], deviceId || null);
      const said = settlePorts(p, id, true);
      if (said) editor.flash(said);
    });
  }
  /** Its right-click (v0.9 E651): rename it, take it off its network, delete it where it's on the network side alone. */
  let ctx = $state<{ at: { x: number; y: number }; items: MenuItem[] } | null>(null);
  function equipMenu(e: MouseEvent, it: PlantItem) {
    e.preventDefault();
    e.stopPropagation();
    const on = it.network ? editor.project.networks?.find((x) => x.id === it.network) : undefined;
    ctx = {
      at: { x: e.clientX, y: e.clientY },
      items: [
        { label: "Rename", run: () => void startNaming(it) },
        ...(on && !wiredNow.has(it.id) ? [{ label: `Take it off ${on.name}`, run: () => void editor.apply((p) => takeOff(p, it.id)) }] : []),
        ...(onlyOnCanvas(editor.project, it.id) ? [{ label: "Delete", sep: true, run: () => void editor.apply((p) => deletePlant(p, it.id)) }] : []),
      ],
    };
  }
  /**
   * What a network with no host could leave from (ruled 30 Dec 2026, 12:46 and 12:47): each box with its interfaces of its
   * kind free, picked and it's hung there; the controller's interfaces, where it has none of them.
   */
  function hostMenu(e: MouseEvent, net: Network) {
    e.stopPropagation();
    const kind = net.kind === "lan" ? "Ethernet" : "serial";
    const b = (e.currentTarget as HTMLElement).getBoundingClientRect();
    const hosts = hostsFor(editor.project, net);
    const host = controllerHost(editor.project);
    const items: MenuItem[] = hosts.map((h) => ({ label: `${h.name}: ${h.free} of ${h.of} ${kind} free`, off: !h.free, title: h.free ? `${net.name} leaves from it` : `No ${kind} interface free on it`, run: () => void editor.apply((p) => setLeavesFrom(p, net.id, h.id)) }));
    if (!hosts.some((h) => h.controller)) items.push(host ? { label: `Give ${boxName(host)} a ${kind} interface…`, sep: items.length > 0, title: "Its interfaces, in a window: then pick it here", run: () => oninterfaces?.(host.id) } : { label: "No controller in this project yet", off: true, sep: items.length > 0, run: () => {} });
    ctx = { at: { x: b.left, y: b.bottom + 4 }, items };
  }
  const ctrlTag = $derived(ctrl ? controllerTag(editor.project, ctrl) : "");
</script>


{#snippet plus(key: string, n: TopoNode)}
  <!-- Closes as every menu Ferrule draws does (v0.8 E304): a press outside it, Escape or a pick. -->
  <span class="plusat" use:dismiss={{ isOpen: () => menu === key, close: () => ((menu = ""), (sub = "")) }}>
    <button class="plus" class:open={menu === key} title="Add here" aria-label="Add here" onclick={(e) => (e.stopPropagation(), toggle(key))}>+</button>
    {#if menu === key}
      <div class="menu" role="menu" tabindex="-1" onclick={(e) => e.stopPropagation()} onkeydown={() => {}}>
        {#if sub}
          {@const list = candidates(sub)}
          <button class="back" onclick={() => (sub = "")}>‹ Back</button>
          {#each list.slice(0, 40) as c (c.id)}<button role="menuitem" onclick={() => act((p) => (plugOn(p, sub, c.id), { net: sub }))}>{named(c)}</button>{:else}<p class="none">Nothing in the plant can go on it.</p>{/each}
        {:else}
          {#each optsFor(n) as o (o.label)}{#if o.remark}<p class="remark">{o.label}{#if o.hint}<small>{o.hint}</small>{/if}</p>{:else}<button role="menuitem" onclick={() => (o.devices ? (sub = o.devices) : o.run?.())}>{o.label}{#if o.hint}<small>{o.hint}</small>{/if}</button>{/if}{/each}
        {/if}
      </div>
    {/if}
  </span>
{/snippet}

<!-- Against the sheets (E773): a word on the card, in full on hover; what's wrong in full on it. -->
{#snippet against(id: string)}
  {@const a = sheets.get(id)}
  {#if a}<span class="vs {a.level}" title={a.says}>{a.level === "wrong" ? a.says : a.word}</span>{/if}
{/snippet}
{#snippet lineTo(id: string)}
  {@const a = sheets.get(id)}
  {#if a?.line}<span class="lnk {a.line}" aria-hidden="true"></span>{/if}
{/snippet}

{#snippet card(n: TopoNode)}
  {#if n.kind === "equip"}
    {@const at = { kind: "equip", id: n.item.id } as DropAt}
    <!-- A box with interfaces (E661), edited on its card (v0.9 E651): its kind's icon, its name in place, its device under
         it, its interfaces opening in a window (v0.9 E653), its ✕ in its corner. -->
    <div role="group" class="card equip {sheets.has(n.item.id) ? `vs-${sheets.get(n.item.id)!.level}` : ""}" class:loose={n.loose} class:on={picked === n.item.id} class:hit={hit(named(n.item), equipmentLabel(n.item.equipment!))} class:drop={over === keyOf(at) && !refused} class:nodrop={over === keyOf(at) && !!refused}
      draggable={naming !== n.item.id} ondragstart={(e) => dragStart(e, { kind: "item", id: n.item.id })} ondragend={dragEnd}
      ondragover={(e) => dragOver(e, at)} ondragleave={() => dragLeave(at)} ondrop={(e) => drop(e, at)} oncontextmenu={(e) => equipMenu(e, n.item)}>
      <span class="kindico" title="{equipmentLabel(n.item.equipment!)}: its kind, chosen as it's added" aria-label="Its kind, {equipmentLabel(n.item.equipment!)}"><Icon name={equipmentIcon(n.item.equipment)} size={16} /></span>
      {#if n.item.network && !wiredNow.has(n.item.id)}
        <button class="cardx" title="Take {boxName(n.item)} off its network, back to To add" aria-label="Take it off its network" onclick={(e) => (e.stopPropagation(), editor.apply((p) => takeOff(p, n.item.id)))}>✕</button>
      {:else if !n.item.network && onlyOnCanvas(editor.project, n.item.id)}
        <button class="cardx" title="Delete {boxName(n.item)}: it's on no sheet and in no panel" aria-label="Delete it" onclick={(e) => (e.stopPropagation(), editor.apply((p) => deletePlant(p, n.item.id)))}>✕</button>
      {/if}
      <div class="head eqhead" role="button" tabindex="0" onclick={() => naming !== n.item.id && (picked === n.item.id ? startNaming(n.item) : onpick({ of: n.item.id }))} ondblclick={() => naming !== n.item.id && startNaming(n.item)}
        onkeydown={(e) => { if (naming !== n.item.id && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); onpick({ of: n.item.id }); } }} title="Click to pick it; click its name again (or double-click) to rename it">
        {#if flagged?.(n.item.id)}<span class="flag {flagged(n.item.id)}" title="Check has something on it"></span>{/if}
        <span class="txt"><strong>{#key nameKey}<span class="nm" class:editing={naming === n.item.id} data-nm={n.item.id} contenteditable={naming === n.item.id ? "plaintext-only" : "false"} role={naming === n.item.id ? "textbox" : undefined} aria-label="Its description" tabindex="-1" onkeydown={nameKeys} onblur={() => endNaming(true)}>{netName(editor.project, n.item)}</span>{/key}{#if givenTag(n.item) && givenTag(n.item) !== netName(editor.project, n.item)}<span class="tg">{` · ${givenTag(n.item)}`}</span>{/if}</strong></span>
      </div>
      <div class="eqsub">
        <span class="devat" use:dismiss={{ isOpen: () => devMenu === n.item.id, close: () => (devMenu = "") }}>
          <button class="devline" class:none={!n.item.device} onclick={(e) => (e.stopPropagation(), (devMenu = devMenu === n.item.id ? "" : n.item.id))} title="Its device: its make, model and size, read by the panel and the bill of materials">{deviceName(n.item) ?? "No device yet"}</button>
          {#if devMenu === n.item.id}
            <div class="menu devmenu" role="menu">
              {#each eqDevices.filter((d) => d.id === n.item.device || deviceFits(d, n.item.equipment)) as d (d.id)}<button role="menuitemradio" aria-checked={n.item.device === d.id} class:cur={n.item.device === d.id} onclick={() => setDevice(n.item.id, d.id)}>{d.name}</button>{:else}<p class="nodev">No devices suit network equipment yet</p>{/each}
              <button role="menuitemradio" aria-checked={!n.item.device} class="nonedev" onclick={() => setDevice(n.item.id, "")}>None</button>
            </div>
          {/if}
        </span>
        <button class="ifs" onclick={(e) => (e.stopPropagation(), oninterfaces?.(n.item.id))} title="Its interfaces, in a window">Interfaces · {portsText(n.item)}</button>
      </div>
      {@render against(n.item.id)}
      {@render plus(`eq:${n.item.id}`, n)}
    </div>
  {:else if n.kind === "controller"}
    {@const hid = controllerHost(editor.project)?.id ?? ""}
    <div role="group" class="card ctrl {sheets.has(hid) ? `vs-${sheets.get(hid)!.level}` : ""}" class:on={picked === "ctrl"} class:hit={hit(ctrlTag, ctrlName, "Controller")} class:drop={over === "controller" && !refused} class:nodrop={over === "controller" && !!refused}
      draggable="true" ondragstart={(e) => dragStart(e, { kind: "ctrl" })} ondragend={dragEnd}
      ondragover={(e) => dragOver(e, { kind: "controller" })} ondragleave={() => dragLeave({ kind: "controller" })} ondrop={(e) => drop(e, { kind: "controller" })}>
      <button class="head" onclick={() => onpick({ ctrl: true })} title="The controller: its interfaces and what's on each">
        <span class="badge ct">Controller</span>
        <span class="txt"><strong>{ctrlName}</strong>{#if ctrlTag && !ctrlTag.endsWith("?")}<small>{ctrlTag}</small>{/if}</span>
      </button>
      {@render against(hid)}
      {@render plus("ctrl", n)}
    </div>
  {/if}
{/snippet}

{#snippet member(it: PlantItem, netId: string)}
  {@const at = { kind: "equip", id: it.id } as DropAt}
  <span class="chipat">
    <!-- A device takes what's dropped on it where it has a port to spare (E677 B): a chain, plugged one into the next. -->
    <button class="bkm {sheets.has(it.id) ? `vs-${sheets.get(it.id)!.level}` : ""}" class:eq={!!it.equipment} class:on={picked === it.id} class:hit={hit(named(it))} class:drop={over === keyOf(at) && !refused} class:nodrop={over === keyOf(at) && !!refused} draggable="true" ondragstart={(e) => dragStart(e, { kind: "item", id: it.id })} ondragend={dragEnd}
      ondragover={(e) => dragOver(e, at)} ondragleave={() => dragLeave(at)} ondrop={(e) => drop(e, at)}
      onclick={() => (it.equipment ? onpick({ of: it.id }) : onpick({ dev: it.id, net: netId }))} title="{named(it)}: click to pick it, drag it to another network or box">
      {#if it.equipment}<Icon name={equipmentIcon(it.equipment)} size={16} />{/if}
      <span class="bt"><strong>{netName(editor.project, it)}</strong><small>{it.equipment ? portsText(it) : givenTag(it)}</small>{@render against(it.id)}</span>
    </button>
    {#if !wiredNow.has(it.id)}<button class="chipx" title="Take it off its network" aria-label="Take it off its network" onclick={(e) => (e.stopPropagation(), editor.apply((p) => takeOff(p, it.id)))}>✕</button>{/if}
  </span>
{/snippet}

{#snippet setchip(st: NetSet, netId: string)}
  <span class="chipat"><button class="bkm set {sheets.has(st.id) ? `vs-${sheets.get(st.id)!.level}` : ""}" class:on={picked === st.id} class:hit={hit(st.device ?? "", setTags(st), st.description ?? "")} draggable="true" ondragstart={(e) => dragStart(e, { kind: "set", id: st.id, net: netId })} ondragend={dragEnd} onclick={() => onpick({ set: st.id, net: netId })} title="A set: click to pick it; drag it to plug it in elsewhere"><span class="bt"><strong>{st.count} × {setWhat(st)}</strong><small>{setTags(st)}</small>{@render against(st.id)}</span></button><button class="chipx" title="Delete the set" aria-label="Delete the set" onclick={(e) => (e.stopPropagation(), editor.apply((p) => removeNetSet(p, netId, st.id)))}>✕</button></span>
{/snippet}

<!-- A counter for each kind of interface (E668), stacked, opening on hover or focus: the short one on top. -->
{#snippet kstack(it: PlantItem, node: PlugNode)}
  {@const ks = kindCounts(editor.project, it, node)}
  {@const order = [...ks].sort((a, b) => Number(b.used > b.total) - Number(a.used > a.total))}
  {#if order.length && (order.length > 1 || order[0]!.total > 1 || order[0]!.used > order[0]!.total)}
    {@const used = order.reduce((a, x) => a + x.used, 0)}
    {@const total = order.reduce((a, x) => a + x.total, 0)}
    <span class="kstack" class:many={order.length > 1} role="group" aria-label="Its interfaces in use, by kind" tabindex="-1">
      {#if order.length > 1}<span class="kpill ksum" class:short={order.some((x) => x.used > x.total)} title="{used} of its {total} ports in use: {order.map((x) => `${x.used} of ${x.total} ${x.label}`).join(', ')}">{used} of {total} ports</span>{/if}
      {#each order as x, i (x.kind)}<span class="kpill" class:top={i === 0 && order.length === 1} class:short={x.used > x.total} title="{x.used} of its {x.total} {x.label} in use{x.used > x.total ? `: ${x.used - x.total} short` : ''}">{x.used} of {x.total} {x.label}</span>{/each}
    </span>
  {/if}
{/snippet}

{#snippet plugli(k: PlugNode, n: TopoNode & { kind: "net" })}
  {#if k.kind === "set"}
    <!-- A set daisy-chained, or closed back into a ring by RSTP (E677 B): its count said over it, as a chain's is. -->
    <li>
      {@render lineTo(k.set.id)}
      {#if k.chain}<span class="chainpill" class:short={!k.ring && !!k.chainMost && k.chain > k.chainMost} title="Its {k.chain} devices daisy-chained, one into the next{k.chainMost ? `: ${k.chainMost} the most recommended in one` : ''}">chain · {k.chain}{k.chainMost && !k.ring ? ` of ${k.chainMost}` : ""}</span>{/if}
      {#if k.ring}<span class="ringpill" class:short={!!k.ring.most && k.ring.n > k.ring.most} title="Its chain closed back into {k.ring.head} by RSTP: {k.ring.n} in the ring, {k.ring.head} among them{k.ring.most ? `, of the ${k.ring.most} it takes` : ''}">RSTP ring · {k.ring.n}{k.ring.most ? ` of ${k.ring.most}` : ""}</span>{/if}
      {@render setchip(k.set, n.net.id)}
    </li>
  {:else}
    <li class:two={k.links > 1} class:ringli={!!k.ring}>
      {@render lineTo(k.item.id)}
      {#if k.links > 1}<span class="lk" title="{k.links} links up, for redundancy">×{k.links}</span>{/if}
      <!-- A chain of devices plugged one into the next (E677 B), counted at its first; closed back by RSTP, a ring. -->
      {#if k.chain}<span class="chainpill" class:short={!k.ring && !!k.chainMost && k.chain > k.chainMost} title="{k.chain} devices plugged one into the next, through ports that can be bridged{k.chainMost ? `: ${k.chainMost} the most its devices are recommended in one daisy chain` : ': an open chain best kept short'}">chain · {k.chain}{k.chainMost && !k.ring ? ` of ${k.chainMost}` : ""}</span>{/if}
      {#if k.ring}<span class="ringline" aria-hidden="true"></span><span class="ringpill" class:short={!!k.ring.most && k.ring.n > k.ring.most} title="Its chain closed back into {k.ring.head} by RSTP: {k.ring.n} in the ring, {k.ring.head} among them{k.ring.most ? `, of the ${k.ring.most} it takes` : ''}">RSTP ring · {k.ring.n}{k.ring.most ? ` of ${k.ring.most}` : ""}</span>{/if}
      <span class="plugat">
        {#if k.kind === "box" && k.ctrl}{@render card(topo.controller)}{:else if k.item.equipment}{@render card(eqNode(k.item))}{:else}{@render member(k.item, n.net.id)}{/if}
        {#if k.kind === "box"}{@render kstack(k.item, k)}{/if}
      </span>
      {#if (k.kind === "box" && k.kids.length) || k.nets.length}
        <ul>
          {#if k.kind === "box"}{#each k.kids as c, i (i)}{@render plugli(c, n)}{/each}{/if}
          {#each k.nets as x (x.id)}<li class="busl" class:lanl={x.kind === "lan"}>{@render bucket(nodeOf(x))}</li>{/each}
        </ul>
      {/if}
    </li>
  {/if}
{/snippet}

{#snippet bucket(n: TopoNode & { kind: "net" })}
  {@const at = { kind: "net", id: n.net.id } as DropAt}
  {@const rootAt = { kind: "site", id: n.net.id } as DropAt}
  {@const lt = n.net.kind === "lan" ? lanTree(editor.project, n.net) : null}
  {@const boxes = n.kids.filter((k) => k.kind === "equip")}
  {@const nohost = !n.net.port && !n.net.sitsOn}
  <div role="group" class="bucket" class:nohost={nohost && n.net.kind === "bus"} data-net={n.net.id} class:lanb={!!lt} class:bus={n.net.kind === "bus"} class:on={picked === n.net.id} class:hit={hit(n.net.name, n.net.protocol ?? "")}
    class:drop={over === keyOf(at) && !refused} class:nodrop={over === keyOf(at) && !!refused}
    ondragover={(e) => dragOver(e, at)} ondragleave={() => dragLeave(at)} ondrop={(e) => drop(e, at)}>
    <!-- Its delete in its corner (v0.9 E651), shown as it's hovered. -->
    {#if ondeletenet}<button class="cardx" title="Delete {n.net.name}" aria-label="Delete the network" onclick={(e) => (e.stopPropagation(), ondeletenet?.(n.net.id))}>✕</button>{/if}
    <!-- With no host it goes nowhere: a stub up and a chevron, never a line to a box nobody's said it leaves from. -->
    {#if nohost}<button class="orph" class:lan={n.net.kind === "lan"} onclick={(e) => hostMenu(e, n.net)} title="It leaves from nothing yet. Press to pick what, or drag it onto the box"><svg viewBox="0 0 14 20" width="14" height="20" aria-hidden="true"><path d="M2 7 7 2l5 5M2 12l5-5 5 5M7 9v11" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" /></svg><span>{n.net.kind === "lan" ? "No host" : "No host yet"} ▾</span></button>{/if}
    <button class="bhead" onclick={() => onpick({ net: n.net.id })} title={n.net.sitsOn ? "Pick it: its properties" : "Pick it: its properties; drag it onto a network beside it to put it in its place"} draggable={!n.net.sitsOn} ondragstart={(e) => dragStart(e, { kind: "net", id: n.net.id })} ondragend={dragEnd}>
      <span class="badge" class:bus={n.net.kind === "bus"}>{n.net.kind === "lan" ? "LAN" : "Bus"}</span>
      {#if flagged?.(n.net.id)}<span class="flag {flagged(n.net.id)}" title="Check has something on it"></span>{/if}
      <span class="txt"><strong>{n.net.name}</strong><small>{netMeta(n.net)}</small></span>
    </button>
    {#if lt}
      <!-- A LAN of its own (E668): where it leaves from at its entry, on its top edge, its port the drawing's (v0.9 E675). -->
      {#if !lt.cloud && n.net.port}<span class="master entry lanentry" title="Where it leaves from: a LAN of its own, its upstream end; which port is the drawing's">{portShown(editor.project, n.net)} · {boxName(editor.project.plant.find((x) => x.id === n.net.port!.plant) ?? ({ description: "" } as PlantItem))}</span>{/if}
      <!-- Its one port takes one thing: more straight in is short till a switch takes the port. -->
      {#if !lt.cloud && n.net.port && lt.links > lt.uplinks}<p class="ports short" title="Its one port, from where it leaves, takes one thing: put a switch there and what's plugged straight in is plugged into it">{lt.links} straight into its one port: {lt.links - lt.uplinks} short</p>{/if}
      {#if lt.short.length}<p class="ports short">{lt.short.map((x) => `${boxName(x.item)}: ${x.by} ${x.kind} short`).join(" · ")}</p>{/if}
      <!-- What its boxes' ports can't do as they're used (E677 B): bridged where they can't be, a ring with no way round. -->
      {#if lt.said.length}<p class="ports short">{lt.said.join(" · ")}</p>{/if}
      <!-- What's plugged into what (E668): from the site's cloud, or the interface it leaves from, down through its boxes. -->
      <ul class="ptree">
        <li>
          <div class="root {sheets.has(n.net.id) ? `vs-${sheets.get(n.net.id)!.level}` : ""}" class:cloud={lt.cloud} class:hide={!lt.cloud && !!n.net.port} class:on={picked === n.net.id} class:drop={over === keyOf(rootAt) && !refused} class:nodrop={over === keyOf(rootAt) && !!refused}
            ondragover={(e) => dragOver(e, rootAt)} ondragleave={() => dragLeave(rootAt)} ondrop={(e) => drop(e, rootAt)} onclick={() => onpick({ net: n.net.id })} onkeydown={(e) => e.key === "Enter" && onpick({ net: n.net.id })} role="button" tabindex="0"
            title={lt.cloud ? "The site's LAN beyond the panel: what's let go here is plugged straight into it" : "Where it leaves from: what's let go here is plugged straight in"}>
            {#if lt.cloud}<svg class="cloudic" viewBox="0 0 26 16" width="30" height="19" aria-hidden="true"><path d="M7 15h12.5a4.5 4.5 0 0 0 .4-9 6.5 6.5 0 0 0-12.4-1.6A5.3 5.3 0 0 0 7 15z" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round" /></svg>{/if}
            <span class="txt"><strong>{lt.cloud ? n.net.name : n.net.port ? `From ${interfaceName(editor.project, n.net)}` : "Not plugged in yet"}</strong><small class:short={lt.links > lt.uplinks}>{#if lt.cloud}beyond the panel · {lt.uplinks} uplink{lt.uplinks === 1 ? "" : "s"}, {lt.links} used{:else}{lt.links} link{lt.links === 1 ? "" : "s"} into it{/if}</small>{@render against(n.net.id)}</span>
          </div>
          {#if lt.cloud && !controllerHost(editor.project)}<p class="bempty">No controller in this project yet: it stands here once there is one</p>{/if}
          {#if lt.top.length}<ul>{#each lt.top as k, i (i)}{@render plugli(k, n)}{/each}</ul>{:else}<p class="bempty">Nothing on it yet: its + makes something new, or put plant on it</p>{/if}
        </li>
      </ul>
    {:else}
      {@const ld = busLoads(editor.project, n.net)}
      <!-- Its master at its entry (E668): on the bucket's top edge, where the line from the box comes in. -->
      {#if ld?.master}<span class="master entry" title="The interface it leaves from: the bus's master, its upstream end, on it">{ld.master}</span>{/if}
      {#if ld}<p class="ports" class:short={ld.over}>{ld.said}<button class="ulq" class:on={ulOpen === n.net.id} title="{ld.why} ({ld.cite})" aria-label="Why it's counted so" aria-expanded={ulOpen === n.net.id} onclick={(e) => { e.stopPropagation(); ulOpen = ulOpen === n.net.id ? "" : n.net.id; }}>?</button></p>
        {#if ulOpen === n.net.id}<p class="ulwhy">{ld.why} <cite>{ld.cite}</cite></p>{/if}{/if}
      <div class="bbody">
        {#if boxes.length || n.devices.length || n.sets.length}
          <div class="spokes chain">
            {#each boxes as b, i (i)}<span class="chipat">{@render card(b)}</span>{/each}
            {#each n.devices as d (d.id)}{@render member(d, n.net.id)}{/each}
            {#each n.sets as st (st.id)}{@render setchip(st, n.net.id)}{/each}
          </div>
        {:else}
          <p class="bempty">Nothing on it yet: its + makes something new, or put plant on it</p>
        {/if}
      </div>
    {/if}
    {@render plus(`net:${n.net.id}`, n)}
  </div>
  {#if !lt && n.kids.some((k) => k.kind === "equip" && k.kids.length)}
    <ul>{#each n.kids.flatMap((k) => (k.kind === "equip" ? k.kids.filter((x): x is TopoNode & { kind: "net" } => x.kind === "net") : [])) as k (k.net.id)}<li class="busl" class:lanl={k.net.kind === "lan"}>{@render bucket(k)}</li>{/each}</ul>
  {/if}
{/snippet}

<!-- Outside the zoomed concept, so what's said beside the pointer is beside it at any zoom. -->
{#if drag.what && rowAt}<span class="rowmark" style:left="{rowAt.x - 2}px" style:top="{rowAt.top}px" style:height="{rowAt.height}px" aria-hidden="true"></span>{/if}
{#if ctx}<ContextMenu at={ctx.at} items={ctx.items} onclose={() => (ctx = null)} />{/if}
{#if drag.what && refused}<p class="why" role="status" style:left="{pointer.x + 16}px" style:top="{pointer.y + 18}px">{refused}</p>{/if}
<div class="topo" ondragovercapture={rowOver} ondropcapture={rowDrop} role="presentation" style:zoom style:padding="{PADY / (zoom || 1)}px {PADX / (zoom || 1)}px" use:centred bind:this={root}>
  <!-- The LAN the controller sits on, the networks off its boxes hung under them; any off no box at the top beside it. -->
  <ul class="tree bk">
    {#if topo.site}
      <li>{@render bucket(topo.site)}</li>
    {:else}
      <li>
        <button class="ghost" onclick={() => act((p) => ({ net: addSiteNetwork(p).id }))} title="The site's LAN the controller sits on, the panel's Ethernet kit on it with it">+ The network the controller sits on</button>
        <div class="bkctrl">{@render card(topo.controller)}</div>
        {#if ctrlNets.length}<ul>{#each ctrlNets as x (x.id)}<li class="busl" class:lanl={x.kind === "lan"}>{@render bucket(nodeOf(x))}</li>{/each}</ul>{/if}
      </li>
    {/if}
    {#each orphans as x (x.id)}<li class="lone">{@render bucket(nodeOf(x))}</li>{/each}
  </ul>
</div>

<style>
  .topo {
    width: max-content;
  }
  /* A tree read down (E668): a line down from each card to a rail over its children, a line down to each. */
  ul {
    display: flex;
    justify-content: safe center;
    padding: 18px 0 0;
    margin: 0;
    position: relative;
  }
  .tree {
    padding-top: 0;
  }
  li {
    flex-shrink: 0;
    list-style: none;
    position: relative;
    padding: 18px 8px 0;
    display: flex;
    flex-direction: column;
    align-items: center;
  }
  li::before,
  li::after {
    content: "";
    position: absolute;
    top: 0;
    right: 50%;
    width: 50%;
    height: 18px;
    border-top: 1px solid var(--line-strong);
  }
  li::after {
    right: auto;
    left: 50%;
    border-left: 1px solid var(--line-strong);
  }
  li:only-child::before,
  li:only-child::after {
    display: none;
  }
  /* The tree's lines are drawn, never hit: a line's box over a bucket's corner would take the pointer off it. */
  li::before,
  li::after,
  ul::before,
  .spokes::before,
  .chipat::before {
    pointer-events: none;
  }
  li:only-child {
    padding-top: 0;
  }
  li:first-child::before,
  li:last-child::after {
    border: 0 none;
  }
  li:last-child::before {
    border-right: 1px solid var(--line-strong);
    border-radius: 0 6px 0 0;
  }
  li:first-child::after {
    border-radius: 6px 0 0 0;
  }
  ul ul::before {
    content: "";
    position: absolute;
    top: 0;
    left: 50%;
    height: 18px;
    border-left: 1px solid var(--line-strong);
  }
  .tree > li {
    padding-top: 0;
  }
  /* Side by side at the top, each stands by itself: no line runs from one to the next. */
  .tree > li::before,
  .tree > li::after {
    display: none;
  }
  .tree > li.lone {
    padding-top: 26px;
  }
  .card {
    position: relative;
    min-width: 170px;
    max-width: 300px;
    background: var(--panel);
    border: 1px solid var(--line-strong);
    border-radius: 6px;
    text-align: left;
    padding-bottom: 10px;
  }
  /* Drag and drop (E647): where it can go lit, where it can't struck; why, beside the pointer. */
  .card.drop,
  .bkm.drop {
    outline: 2px solid var(--good);
    outline-offset: 2px;
  }
  .card.nodrop,
  .bkm.nodrop {
    outline: 2px dashed var(--error);
    outline-offset: 2px;
  }
  .why {
    position: fixed;
    margin: 0;
    pointer-events: none;
    padding: 4px 8px;
    width: max-content;
    max-width: 520px;
    font-size: 12px;
    color: var(--error);
    background: var(--panel);
    border: 1px solid var(--error);
    border-radius: 4px;
    z-index: 60;
  }
  .card.equip {
    padding-left: 34px;
  }
  /* Against the sheets (E773): yellow, still to draw or to wire; red, wired another way than it's shown. */
  .card.vs-todo,
  .bkm.vs-todo,
  .root.vs-todo {
    border-color: var(--warn);
  }
  .card.vs-wrong,
  .bkm.vs-wrong,
  .root.vs-wrong {
    border-color: var(--error);
    box-shadow: 0 0 0 1px var(--error);
  }
  .vs {
    display: block;
    font-size: 11px;
    line-height: 1.35;
    color: var(--warn);
    max-width: 230px;
    white-space: normal;
  }
  .card .vs {
    padding: 0 10px 2px;
  }
  .card.equip .vs {
    padding-left: 0;
  }
  .vs.wrong {
    color: var(--error);
  }
  .lnk {
    position: absolute;
    top: 0;
    left: 50%;
    height: 18px;
    border-left: 2px dashed var(--warn);
    transform: translateX(-1px);
    pointer-events: none;
    z-index: 1;
  }
  .lnk.wrong {
    border-left: 2px solid var(--error);
  }
  li:only-child > .lnk {
    top: -18px;
  }
  .kindico {
    position: absolute;
    left: 6px;
    top: 6px;
    display: grid;
    place-items: center;
    width: 24px;
    height: 24px;
    border: 1px solid var(--line-strong);
    border-radius: 5px;
    background: var(--raised);
    color: var(--text-2);
  }
  .card.on {
    border-color: var(--accent);
    box-shadow: 0 0 0 2px var(--picked);
  }
  .card.loose {
    border-style: dashed;
  }
  .card[draggable="true"] {
    cursor: grab;
  }
  .head {
    display: flex;
    align-items: flex-start;
    gap: 8px;
    width: 100%;
    padding: 7px 9px 4px;
    background: none;
    border: none;
    color: var(--text);
    text-align: left;
    cursor: pointer;
    font: inherit;
  }
  .txt {
    display: flex;
    flex-direction: column;
    min-width: 0;
  }
  .txt strong {
    font-size: 13px;
    line-height: 1.25;
  }
  .txt small {
    font-size: 11px;
    color: var(--text-3);
    line-height: 1.3;
  }
  .tg {
    font-weight: 400;
    color: var(--text-3);
  }
  .badge {
    flex: none;
    font-size: 10px;
    font-weight: 700;
    letter-spacing: 0.02em;
    padding: 1px 6px;
    border-radius: 9px;
    border: 1px solid var(--accent);
    color: var(--accent);
    margin-top: 1px;
  }
  .badge.bus {
    border-color: var(--warn);
    color: var(--warn);
  }
  .badge.ct {
    border-color: var(--good);
    color: var(--good);
  }
  .eqsub {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 4px 8px;
    padding: 0 9px 8px;
  }
  .devline {
    max-width: 230px;
    color: var(--text-2);
    font-size: 11.5px;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .devline.none {
    color: var(--text-3);
    font-style: italic;
  }
  .ifs {
    padding: 1px 8px;
    border: 1px solid var(--line-strong);
    border-radius: 10px;
    background: var(--raised);
    color: var(--text-2);
    font-size: 11px;
    cursor: pointer;
  }
  .ifs:hover {
    color: var(--accent);
    border-color: var(--accent);
  }
  /* A LAN's bucket (E668): what's plugged into what from its root; a network off a box hung under it by a dashed line. */
  .bucket {
    position: relative;
    display: inline-flex;
    flex-direction: column;
    min-width: 240px;
    max-width: 640px;
    margin: 0 auto;
    padding: 0 10px 14px;
    border: 2px solid var(--accent);
    border-radius: 12px;
    background: color-mix(in srgb, var(--accent) 5%, var(--panel));
    text-align: left;
  }
  .bucket.lanb {
    max-width: none;
  }
  .bucket.bus {
    border-color: var(--warn);
    background: color-mix(in srgb, var(--warn) 5%, var(--panel));
  }
  .bucket.on {
    box-shadow: 0 0 0 3px var(--picked);
  }
  /* A bus with no host isn't live: its edge dashed, a faint hatch behind its words. */
  .bucket.nohost {
    border-style: dashed;
    background: repeating-linear-gradient(135deg, transparent 0 11px, color-mix(in srgb, var(--warn) 20%, transparent) 11px 12px), color-mix(in srgb, var(--warn) 3%, var(--panel));
  }
  .orph {
    position: absolute;
    top: -31px;
    left: 50%;
    z-index: 3;
    display: inline-flex;
    flex-direction: column;
    align-items: center;
    padding: 0;
    border: 0;
    background: none;
    color: var(--warn);
    transform: translateX(-50%);
    cursor: pointer;
  }
  .orph.lan {
    color: var(--text-2);
  }
  .orph span {
    margin-top: -1px;
    padding: 2px 9px;
    border: 1.5px dashed currentColor;
    border-radius: 999px;
    background: var(--panel);
    font-size: 11.5px;
    font-weight: 600;
    white-space: nowrap;
  }
  .orph:hover span {
    border-style: solid;
  }
  .bucket:has(> .orph) {
    padding-top: 12px;
  }
  .bucket.drop {
    outline: 2px solid var(--good);
    outline-offset: 3px;
  }
  .bucket.nodrop {
    outline: 2px dashed var(--error);
    outline-offset: 3px;
  }
  .bhead {
    display: flex;
    align-items: flex-start;
    gap: 8px;
    padding: 8px 2px 4px;
    border: 0;
    background: none;
    color: var(--text);
    font: inherit;
    text-align: left;
    cursor: pointer;
  }
  .bhead .txt {
    display: flex;
    flex-direction: column;
  }
  .bhead small {
    color: var(--text-3);
    font-size: 11px;
  }
  .ports {
    margin: 0 2px 6px;
    color: var(--text-2);
    font-size: 11.5px;
  }
  .ports.short {
    color: var(--error);
    font-weight: 600;
  }
  ul.ptree {
    padding-top: 8px;
    padding-bottom: 10px;
  }
  ul.ptree::before {
    display: none;
  }
  .ptree > li {
    padding-top: 0;
  }
  .root {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 6px 14px;
    border: 1px dashed var(--line-strong);
    border-radius: 6px;
    background: var(--panel);
    text-align: left;
    cursor: pointer;
  }
  .root.cloud {
    padding: 6px 20px 6px 14px;
    border: 1.5px solid var(--accent);
    border-radius: 999px;
    color: var(--accent);
  }
  .root.hide {
    display: none;
  }
  .root.on {
    box-shadow: 0 0 0 3px var(--picked);
  }
  .root .txt {
    display: flex;
    flex-direction: column;
  }
  .root strong {
    font-size: 12.5px;
    color: var(--text);
  }
  .root small {
    font-size: 11px;
    color: var(--text-3);
  }
  .root small.short {
    color: var(--error);
    font-weight: 600;
  }
  .root.drop {
    outline: 2px solid var(--good);
    outline-offset: 3px;
  }
  .root.nodrop {
    outline: 2px dashed var(--error);
    outline-offset: 3px;
  }
  .plugat {
    position: relative;
    display: inline-flex;
  }
  li.busl::before,
  li.busl::after {
    border-top-style: dashed;
  }
  li.busl::after {
    border-left-style: dashed;
  }
  li.busl:not(.lanl)::before,
  li.busl:not(.lanl)::after,
  ul:has(> li.busl:not(.lanl):only-child)::before {
    border-color: var(--warn);
  }
  ul:has(> li.busl:only-child)::before {
    border-left-style: dashed;
  }
  /* Links up as a count on the link (E668): ×2 beside its line. */
  li > .lk {
    position: absolute;
    top: 1px;
    left: calc(50% + 5px);
    z-index: 2;
    padding: 0 5px;
    border: 1px solid var(--accent);
    border-radius: 8px;
    background: var(--panel);
    color: var(--accent);
    font-size: 10.5px;
    font-weight: 600;
    line-height: 15px;
  }
  li:only-child > .lk {
    top: -17px;
  }
  /* A chain counted at its first (E677 B): on the other side of its line from a link's ×2. */
  li > .chainpill {
    position: absolute;
    top: 1px;
    right: calc(50% + 5px);
    z-index: 2;
    padding: 0 5px;
    border: 1px solid var(--line-strong);
    border-radius: 8px;
    background: var(--panel);
    color: var(--text-2);
    font-size: 10.5px;
    line-height: 15px;
    white-space: nowrap;
  }
  li:only-child > .chainpill {
    top: -17px;
  }
  li > .chainpill.short {
    color: var(--error);
    border-color: var(--error);
    font-weight: 600;
  }
  /* A ring (E677 B): its chain bracketed at the right, from its first to its last, the bracket the link closing it. */
  li > .ringline {
    position: absolute;
    top: 38px;
    right: 0;
    bottom: 20px;
    width: 14px;
    border: 1.5px dashed var(--accent);
    border-left: 0;
    border-radius: 0 10px 10px 0;
    pointer-events: none;
  }
  li:only-child > .ringline {
    top: 20px;
  }
  li > .ringpill {
    position: absolute;
    top: 1px;
    left: calc(50% + 5px);
    z-index: 2;
    padding: 1px 7px;
    border: 1.5px solid var(--accent);
    border-radius: 999px;
    background: var(--panel);
    color: var(--accent);
    font-size: 11px;
    font-weight: 600;
    white-space: nowrap;
  }
  li:only-child > .ringpill {
    top: -17px;
  }
  li > .ringpill.short {
    color: var(--error);
    border-color: var(--error);
  }
  li.ringli {
    align-self: flex-start;
    padding-right: 22px;
  }
  .master.entry {
    position: absolute;
    top: -12px;
    left: 50%;
    z-index: 3;
    transform: translateX(-50%);
  }
  .bucket.bus:has(> .master.entry),
  .bucket.lanb:has(.lanentry) {
    padding-top: 10px;
  }
  .master {
    display: inline-flex;
    align-items: center;
    padding: 3px 8px;
    border: 1.5px solid var(--warn);
    border-radius: 999px;
    background: var(--panel);
    color: var(--text);
    font-size: 11.5px;
    font-weight: 600;
    white-space: nowrap;
  }
  .master.lanentry {
    border-color: var(--accent);
  }
  .bbody {
    display: flex;
    flex-direction: column;
    align-items: center;
  }
  .bkctrl {
    display: flex;
    justify-content: center;
    margin: 4px 0;
  }
  .spokes {
    position: relative;
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    gap: 14px 8px;
    padding-top: 14px;
  }
  .spokes.chain::before {
    content: "";
    position: absolute;
    top: 0;
    left: 8%;
    right: 8%;
    border-top: 2px dashed var(--warn);
  }
  .spokes > .chipat::before {
    content: "";
    position: absolute;
    left: 50%;
    top: -14px;
    height: 14px;
    border-left: 2px solid var(--line-strong);
  }
  .bkm {
    display: flex;
    align-items: center;
    gap: 6px;
    padding: 4px 8px;
    border: 1px solid var(--line-strong);
    border-radius: 6px;
    background: var(--raised);
    color: var(--text);
    font: inherit;
    text-align: left;
    cursor: pointer;
  }
  .bkm.set {
    border-style: double;
    border-width: 3px;
  }
  .bkm.on {
    border-color: var(--accent);
    box-shadow: 0 0 0 2px var(--picked);
  }
  .bkm .bt {
    display: flex;
    flex-direction: column;
  }
  .bkm strong {
    font-size: 12.5px;
  }
  .bkm small {
    color: var(--text-3);
    font-size: 11px;
  }
  .bempty {
    margin: 6px 0 0;
    color: var(--text-3);
    font-size: 12px;
  }
  .chipat {
    position: relative;
    display: flex;
    flex-direction: column;
  }
  /* A + where something can go (E641): at the card's foot, its menu under it; a network's at its foot's left end. */
  .plusat {
    position: absolute;
    left: 50%;
    bottom: -11px;
    transform: translateX(-50%);
    z-index: 2;
  }
  .bucket > .plusat {
    left: 20px;
    transform: none;
  }
  .bucket > .plusat > .menu {
    left: 0;
    transform: none;
  }
  .card:has(.menu),
  .plusat:has(.menu) {
    z-index: 40;
  }
  .plus {
    width: 22px;
    height: 22px;
    padding: 0;
    border-radius: 50%;
    border: 1px solid var(--accent);
    background: var(--panel);
    color: var(--accent);
    font-size: 15px;
    line-height: 18px;
    cursor: pointer;
  }
  .plus:hover,
  .plus.open {
    background: var(--accent);
    color: var(--on-accent);
  }
  .menu {
    position: absolute;
    top: 26px;
    left: 50%;
    transform: translateX(-50%);
    min-width: 220px;
    max-height: 260px;
    overflow: auto;
    overscroll-behavior: contain;
    display: flex;
    flex-direction: column;
    padding: 4px;
    background: var(--panel);
    border: 1px solid var(--line-strong);
    border-radius: 6px;
    box-shadow: 0 6px 18px var(--shadow);
    z-index: 5;
  }
  .menu button {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    padding: 5px 8px;
    background: none;
    border: none;
    border-radius: 4px;
    color: var(--text);
    font-size: 13px;
    text-align: left;
    cursor: pointer;
  }
  .menu button:hover {
    background: var(--picked);
  }
  .menu small {
    font-size: 11px;
    color: var(--text-3);
  }
  .menu .back {
    color: var(--text-3);
    font-size: 12px;
  }
  .menu .remark {
    margin: 0;
    padding: 5px 8px;
    color: var(--text-3);
    font-size: 12px;
    font-style: italic;
  }
  .menu .remark small {
    display: block;
    font-style: normal;
  }
  .none {
    margin: 4px 8px;
    font-size: 12px;
    color: var(--text-3);
  }
  .ghost {
    padding: 6px 12px;
    border: 1px dashed var(--accent);
    border-radius: 6px;
    background: none;
    color: var(--accent);
    font-size: 12px;
    cursor: pointer;
  }
  /* A bus's load and its (?) (E668). */
  .ulq {
    display: inline-grid;
    place-items: center;
    width: 15px;
    height: 15px;
    margin-left: 6px;
    padding: 0;
    border: 1px solid currentColor;
    border-radius: 50%;
    background: none;
    color: inherit;
    font-size: 10px;
    font-weight: 700;
    line-height: 1;
    vertical-align: 1px;
    cursor: pointer;
    opacity: 0.75;
  }
  .ulq:hover,
  .ulq.on {
    opacity: 1;
    color: var(--accent);
  }
  .ulwhy {
    margin: 2px 0 6px;
    max-width: 46ch;
    padding: 6px 8px;
    font-size: 11.5px;
    line-height: 1.4;
    color: var(--text-2);
    background: var(--panel);
    border: 1px solid var(--line);
    border-radius: 5px;
  }
  .ulwhy cite {
    display: block;
    margin-top: 3px;
    font-style: normal;
    color: var(--text-3);
  }
  .ulwhy cite::before {
    content: "From ";
  }
  /* Each kind's counter (E668): stacked, the short one on top; hover or focus opens the stack under the card's edge. */
  .kstack {
    position: absolute;
    left: 8px;
    top: calc(100% - 9px);
    z-index: 2;
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 3px;
  }
  .kpill {
    padding: 0 6px;
    border: 1px solid var(--line-strong);
    border-radius: 9px;
    background: var(--panel);
    color: var(--text-3);
    font-size: 10.5px;
    line-height: 16px;
    white-space: nowrap;
  }
  .kpill.short {
    color: var(--error);
    border-color: var(--error);
    font-weight: 600;
  }
  .kstack .kpill:not(.top):not(.ksum) {
    display: none;
  }
  .kstack.many .kpill.ksum {
    box-shadow:
      3px -3px 0 -1px var(--panel),
      3px -3px 0 0 var(--line-strong);
  }
  .kstack.many:hover .kpill.ksum,
  .kstack.many:focus .kpill.ksum {
    display: none;
  }
  .kstack.many:hover,
  .kstack.many:focus {
    z-index: 30;
    outline: none;
  }
  .kstack.many:hover .kpill,
  .kstack.many:focus .kpill {
    display: block;
    box-shadow: 0 2px 6px var(--shadow);
  }
  /* Where a network dragged along its row goes (E647): a line in the gap. */
  .rowmark {
    position: fixed;
    z-index: 60;
    width: 4px;
    border-radius: 2px;
    background: var(--accent);
    pointer-events: none;
  }
  /* Its delete and its chips' ✕ (v0.9 E651), shown as they're hovered. */
  .cardx {
    position: absolute;
    top: -9px;
    right: -9px;
    z-index: 5;
    display: grid;
    place-items: center;
    width: 20px;
    height: 20px;
    padding: 0;
    border: 1px solid var(--line-strong);
    border-radius: 50%;
    background: var(--raised);
    color: var(--error);
    font-size: 11px;
    line-height: 1;
    cursor: pointer;
    opacity: 0;
    pointer-events: none;
    transition: opacity 0.12s;
  }
  .card:hover > .cardx,
  .bucket:hover:not(:has(.bucket:hover)) > .cardx,
  .cardx:focus-visible {
    opacity: 1;
    pointer-events: auto;
  }
  .cardx:hover,
  .chipx:hover {
    background: var(--error);
    border-color: var(--error);
    color: var(--on-accent);
  }
  .chipx {
    position: absolute;
    top: -7px;
    right: -7px;
    z-index: 5;
    display: grid;
    place-items: center;
    width: 16px;
    height: 16px;
    padding: 0;
    border: 1px solid var(--line-strong);
    border-radius: 50%;
    background: var(--raised);
    color: var(--error);
    font-size: 9px;
    line-height: 1;
    cursor: pointer;
    opacity: 0;
    pointer-events: none;
  }
  .chipat:hover > .chipx,
  .chipx:focus-visible {
    opacity: 1;
    pointer-events: auto;
  }
  /* Its name edited where it's shown (v0.9 E651), looking it at rest: a faint dashed line under it (v0.9 E596). */
  .nm {
    border-radius: 3px;
    outline: 1px solid transparent;
    outline-offset: 1px;
    text-decoration-line: underline;
    text-decoration-style: dashed;
    text-decoration-color: var(--text-3);
    text-decoration-thickness: 1px;
    text-underline-offset: 3px;
    cursor: text;
  }
  .eqhead:hover .nm:not(.editing) {
    text-decoration-color: var(--accent);
  }
  .nm.editing {
    text-decoration: none;
    outline-color: var(--accent);
    background: var(--raised);
    user-select: text;
    -webkit-user-select: text;
  }
  .devat {
    position: relative;
  }
  .eqsub .devline {
    margin: 0;
    max-width: 230px;
    padding: 0;
    border: 0;
    background: none;
    color: var(--text-2);
    font-size: 11.5px;
    text-align: left;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    cursor: pointer;
  }
  .devline.none {
    color: var(--accent);
    text-decoration: underline dotted;
  }
  .devline:hover {
    color: var(--accent);
  }
  .menu.devmenu {
    top: 18px;
    left: 0;
    transform: none;
    min-width: 230px;
  }
  .menu.devmenu .cur {
    color: var(--accent);
  }
  .menu.devmenu .nonedev {
    border-top: 1px solid var(--line);
  }
  .nodev {
    margin: 0;
    padding: 6px 10px;
    color: var(--text-3);
    font-size: 12px;
  }
  /* Found in To add (v0.9 E648): lit in a colour no network uses, ringed and glowing. */
  .card.hit,
  .bkm.hit,
  .bucket.hit {
    box-shadow:
      0 0 0 3px var(--violet),
      0 0 14px 2px color-mix(in srgb, var(--violet) 55%, transparent);
  }
  /* Check's mark on a card (v0.9 E648: the list's marks, on the cards). */
  .flag {
    flex: none;
    width: 8px;
    height: 8px;
    margin-top: 5px;
    border-radius: 50%;
    background: var(--warn);
  }
  .flag.error {
    background: var(--error);
  }
</style>
