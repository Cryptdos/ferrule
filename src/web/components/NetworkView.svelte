<script lang="ts">
  import { Opened } from "../opened.svelte";
  import { listKeys, onHead, foldOnClick, revealPicked } from "../listkeys";
  import { asTag } from "../tagbox";
  import { suitsKind } from "../../core/devices";
  import { tick as settled, untrack, type Snippet } from "svelte";
  /**
   * The Network view (design-v0.4 §7; v0.8 E348): a list, a page and its fly-out, as every Design view. The list is its
   * networks, then its network equipment. A network's page is its head, the picture (drawn from the comms rows of the
   * table, as the network sheet prints it) and *Devices on it*, each row with its address, dragged to reorder and taken
   * off by its ✕, with its sets as rows (v0.9 E321: the one place for them); its settings are its fly-out. A piece of
   * equipment's page is its head and its ports; its settings its fly-out.
   */
  import { deletePlant, ethernetGroups, portGroups, setDevices, updatePlant } from "../../core/ops";
  import { EQUIPMENT_KINDS, NET_PORT_KINDS, SWITCH_PORT_KINDS, kindShown, addEquipment, addEquipmentPorts, asksUpFrom, asksUpstream, deviceFits, deviceOfItem, linkInterfaces, setUpFrom, takesDevicePorts, equipmentLabel, equipmentOf, moveEquipmentPort, portsText, removeEquipmentPort, setEquipmentKind, updateEquipmentPort } from "../../core/equipment";
  import { FIBRE_CONNECTORS, type EquipmentKind, type FibreConnector, type NetPortKind } from "../../core/model";
  import { asksProtocol, deleteNetwork, devicesOn, givenTag, interfaceName, kindsFor, netName, leavesFromOptions, leavesFromValue, portDrawn, setLeavesFrom, protocolAnswer, protocolWords, protocolsFor, networkData, networkOrder, networkDiagram, offeredFor, onNetworkList, orderNetwork, putOnNetwork, setGroupPlaces, updateNetwork, wiredOn, netOf, isNetSwitch } from "../../core/network";
  import { NET_SHEET_H } from "../../core/networkdraw";
  import { plantLabel } from "../../core/ops";
  import type { Editor } from "../editor.svelte";
  import Prims from "./Prims.svelte";
  import NetworkGrid from "./NetworkGrid.svelte";
  import { netCounts } from "../../core/netgrid";
  import Flyout from "./Flyout.svelte";
  import Steps, { type StepDef } from "./Steps.svelte";
  import { picked as stepPicked } from "../stepnext";
  import Icon from "./Icon.svelte";
  import NetTopo from "./NetTopo.svelte";
  import { linkUpKind } from "../../core/nettopo";
  import MenuButton from "./MenuButton.svelte";
  import { markOf, plantFlags, type Mark } from "../checkdots";
  import ProtocolSelect from "./ProtocolSelect.svelte";
  import { networkSideChecks, networkMembers } from "../../core/addresses";
  import { addNetSet, addNetSetName, devicesOfSets, moveNetSetName, netSetDevices, pasteNetSetNames, removeNetSet, removeNetSetName, setDeviceNames, setNetSetTags, setSetPattern, setTagList, setTags, takenTags, updateNetSet, updateNetSetName } from "../../core/runs";
  import type { NetSet, Network, PlantItem } from "../../core/model";
  import FoldAllButton from "./FoldAllButton.svelte";

  let { editor, listActions, pageActions }: { editor: Editor; listActions?: Snippet; pageActions?: Snippet } = $props();

  // Network equipment (v0.8 E324): made and kept here.
  const equipment = $derived(equipmentOf(editor.project));
  let equipPick: string | null = $state(null);
  const eqPick = $derived(equipment.find((q) => q.id === equipPick));
  // Picked from outside (v0.9 E676: Design's page for it, *Set it up in Network*).
  $effect(() => {
    const id = editor.networkEquip;
    if (!id) return;
    untrack(() => {
      equipPick = id;
      editor.networkEquip = "";
    });
  });
  /** Network equipment by the item on the diagram (v0.9 E69, E70; by its id since E290, never its tag, two *U?* not one). */
  const eqById = $derived(new Map(equipment.map((q) => [q.id, q])));
  /** An item as Network names it (v0.9 E290): its description first, its tag after it once it has one (not *U?*). */
  const named = (it: { description?: string; tag: string; prefix?: string }) => {
    const tag = plantLabel(it as never);
    return it.description ? `${it.description}${tag.endsWith("?") ? "" : ` · ${tag}`}` : tag;
  };
  /**
   * A click on the diagram (v0.9 E70): a piece of network equipment's box picks it; a network's line or words, or a
   * device's box on it, pick the network. The controller's box isn't Network's to pick.
   */
  function diagramPick(q: { net?: string; of?: string }) {
    const eq = q.of ? eqById.get(q.of) : undefined;
    if (eq) {
      equipPick = eq.id;
      return;
    }
    if (q.net) {
      editor.networkPick = q.net;
      equipPick = null;
    }
  }
  const diagramCanPick = (q: { net?: string; of?: string }) => (q.of ? eqById.has(q.of) : false) || !!q.net;
  const eqDevices = $derived((editor.project.devices ?? []).filter((d) => suitsKind(d, "netEquipment")));
  let dragPort: string | undefined = $state();
  let addCount = $state(1);
  let addKind: NetPortKind = $state("ethernet");

  /**
   * The diagram zoomed by the wheel round the pointer (v0.9 E339): the same drawing drawn bigger, 1 (fitting its card, as
   * before) to 8 times; bigger than its card, the card's own scrollbars move round it. Kept as it is when another network
   * is picked: no refitting, no buttons.
   */
  /**
   * *Concept* (v0.9 E661): the network concept in the diagram's place, kept on this machine; its own zoom, and what's
   * picked on it (a device or a set lit as well as its network).
   */
  let concept = $state(loadConcept());
  function loadConcept(): boolean {
    try {
      return localStorage.getItem("ferrule.netConcept") === "1";
    } catch {
      return false;
    }
  }
  function setConcept(on: boolean) {
    concept = on;
    try {
      localStorage.setItem("ferrule.netConcept", on ? "1" : "0");
    } catch {
      /* storage may be unavailable */
    }
  }
  let conceptZoom = $state(1);
  let conceptItem = $state("");
  const conceptPicked = $derived(equipPick ?? (conceptItem || editor.networkPick));
  /** A pick on the concept: a network, a box, or a device or a set lit on its network's page. */
  function conceptPick(q: { net?: string; of?: string; dev?: string; set?: string; ctrl?: boolean }) {
    conceptItem = q.ctrl ? "ctrl" : (q.dev ?? q.set ?? "");
    if (q.of) {
      equipPick = q.of;
      return;
    }
    if (q.net) {
      editor.networkPick = q.net;
      equipPick = null;
    }
    if (q.dev) editor.networkRow = q.dev;
  }
  /** The wheel over the concept zooms round the pointer, as over the diagram. */
  function conceptWheel(node: HTMLElement) {
    const on = (e: WheelEvent) => {
      if (!e.deltaY) return;
      e.preventDefault();
      const next = Math.min(2, Math.max(0.4, conceptZoom * (e.deltaY < 0 ? 1.1 : 1 / 1.1)));
      if (Math.abs(next - conceptZoom) < 1e-6) return;
      const r = node.getBoundingClientRect();
      const x = node.scrollLeft + e.clientX - r.left;
      const y = node.scrollTop + e.clientY - r.top;
      const k = next / conceptZoom;
      conceptZoom = next;
      void settled().then(() => {
        node.scrollLeft = x * k - (e.clientX - r.left);
        node.scrollTop = y * k - (e.clientY - r.top);
      });
    };
    node.addEventListener("wheel", on, { passive: false });
    return { destroy: () => node.removeEventListener("wheel", on) };
  }
  let zoom = $state(1);
  function wheelZoom(node: HTMLElement) {
    const on = (e: WheelEvent) => {
      const svg = node.querySelector("svg");
      if (!e.deltaY || !svg) return;
      e.preventDefault();
      const next = Math.min(8, Math.max(1, zoom * (e.deltaY < 0 ? 1.2 : 1 / 1.2)));
      if (Math.abs(next - zoom) < 1e-6) return;
      // Where the pointer is across the drawing, kept under it once it's redrawn at its new size.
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
  /** Every part of the diagram as its sheets have it (v0.8 E325), one under the other. */
  const diagram = $derived(networkDiagram(networkData(editor.project), 146, { height: NET_SHEET_H, part: 0 }));
  const nets = $derived(editor.project.networks ?? []);
  const net = $derived(nets.find((n) => n.id === editor.networkPick) ?? nets[0]);
  /** In order: from the drawing when its serial port is wired (v0.4.x M7), else Design's row order. */
  const order = $derived(net ? networkOrder(editor.project, net) : { drawn: false, devices: [], switches: [], via: new Map<string, string>() });
  const devices = $derived(order.devices);
  /** On it in Design but not reached by the wiring from its port. */
  // A switch on it in Design not reached by the wiring is listed as unreached too (v0.9 E291). Design follows Draft (v0.9
  // E376): a device on it in Design only is a row of *Devices on it*, marked so; only a switch is listed apart.
  const unreached = $derived(net && order.drawn ? onNetworkList(editor.project, net.id).filter((d) => isNetSwitch(editor.project, d) && !order.switches.some((s) => s.item === d)) : []);
  /** Where each plant's network comes from (v0.9 E376). */
  const wired = $derived(wiredOn(editor.project));
  /** Its devices, each by its port, its port's owner first (their addresses with them till v0.9 E678, R58). */
  const members = $derived(net ? networkMembers(editor.project, net) : []);
  /** A network's sets' devices (v0.8 E295, E299), set by set; and which sets are open in the table (folded to start). */
  const runDevs = $derived(net ? netSetDevices(editor.project, net) : []);
  let opened: string[] = $state([]);
  /** The set whose *Paste a column…* box is open (v0.8 E329), and what's in it. */
  let pasting: string | null = $state(null);
  let pasteText = $state("");
  /** What's been typed for the project's sets (v0.8 E302): offered as one is typed. */
  const setNames = $derived(setDeviceNames(editor.project));
  /** Each group of sets with how many of the network's devices come before it (v0.8 E299). */
  const places = $derived(net ? setGroupPlaces(editor.project, net, order) : []);
  /** The sets that sit after the k-th device (0: before them all). */
  const setsAfter = (k: number): NetSet[] => places.filter((p) => p.at === k).flatMap((p) => p.group.sets);
  /** The table's rows in the network's order (v0.8 E299): its port's owner and switches, its devices with its sets where they fall. */
  const rows = $derived.by(() => {
    const out: ({ kind: "m"; m: (typeof members)[number] } | { kind: "s"; set: NetSet })[] = [];
    let k = 0;
    let lead = true;
    for (const m of members) {
      if (lead && !m.host && !m.switch) {
        lead = false;
        for (const set of setsAfter(0)) out.push({ kind: "s", set });
      }
      out.push({ kind: "m", m });
      if (!m.host && !m.switch) for (const set of setsAfter(++k)) out.push({ kind: "s", set });
    }
    if (lead) for (const set of setsAfter(0)) out.push({ kind: "s", set });
    return out;
  });
  /**
   * The rows dragged by their handles (v0.9 E321): its devices, its switches among them (E291) and its sets, in the table's
   * order, its port's owner not among them. A row dropped on another takes that row's place, as a port's does on an
   * equipment's card; dropped on the owner's, it goes first. None while the order is the drawing's.
   */
  const canOrder = $derived(!!net && !order.drawn);
  type OrderRow = { kind: "d" | "s"; id: string };
  const orderRows: OrderRow[] = $derived(rows.flatMap((r): OrderRow[] => (r.kind === "m" ? (r.m.host ? [] : [{ kind: "d", id: r.m.item.id }]) : [{ kind: "s", id: r.set.id }])));
  const rowKey = (x: OrderRow) => `${x.kind}:${x.id}`;
  let dragRow: string | undefined = $state();
  function dropOn(to: string) {
    const from = dragRow;
    dragRow = undefined;
    if (!net || !from || from === to) return;
    const seq = [...orderRows];
    const i = seq.findIndex((x) => rowKey(x) === from);
    const j = to === "owner" ? 0 : seq.findIndex((x) => rowKey(x) === to);
    if (i < 0 || j < 0) return;
    const [x] = seq.splice(i, 1);
    seq.splice(j, 0, x!);
    const id = net.id;
    editor.apply((p) => orderNetwork(p, id, seq));
  }
  /** A row a drag can be dropped on: the port's owner's, a device's, a switch's or a set's. */
  function dropZone(node: HTMLElement, key: () => string) {
    const over = (e: DragEvent) => {
      if (dragRow) e.preventDefault();
    };
    const drop = (e: DragEvent) => {
      if (!dragRow) return;
      e.preventDefault();
      dropOn(key());
    };
    node.addEventListener("dragover", over);
    node.addEventListener("drop", drop);
    return {
      destroy() {
        node.removeEventListener("dragover", over);
        node.removeEventListener("drop", drop);
      },
    };
  }
  /** *+ Set* (v0.9 E321): a set added at the foot of the order and opened, its fields to fill. */
  function newSet() {
    if (!net) return;
    const nid = net.id;
    let id = "";
    editor.apply((p) => void (id = addNetSet(p, nid).id));
    if (id) opened = [...opened, id];
  }
  /** What Check says of this network: the network side's own findings (its addresses' went with v0.9 E678). */
  const said = $derived(
    net
      ? networkSideChecks(editor.project, (it) => editor.project.devices?.find((d) => d.id === it.device)?.comms).filter(
          (f) => f.level !== "info" && (f.message.includes(net.name) || f.plant.some((id) => members.some((m) => m.item.id === id))),
        )
      : [],
  );
  const hostComms = $derived(net?.port ? editor.project.devices?.find((d) => d.id === editor.project.plant.find((p) => p.id === net.port!.plant)?.device)?.comms : undefined);
  /** What can go on it (v0.8 E328): only plant and equipment the network can take. */
  const candidates = $derived(net ? offeredFor(editor.project, net) : []);
  let netOpen = $state("");
  const netSteps: StepDef[] = $derived(
    net
      ? [
          // Its kind first (v0.9 E309): set when it was made, from + Network ▾'s pick, and changeable; then only the
          // protocols that run on it.
          { key: "kind", label: "Kind", hint: "a LAN or a bus", answer: net.kind === "lan" ? "LAN" : "Bus" },
          // *None* is an answer (v0.9 E636), a LAN's *None: plain Ethernet*; the site's LAN has no protocol of its own.
          ...(asksProtocol(net) ? [{ key: "protocol", label: "Protocol", hint: net.kind === "lan" ? "those that run on a LAN" : "those that run on a bus", answer: protocolAnswer(net) }] : []),
          // Optional (v0.9 E637): a network asks only what the panel needs, and marks nothing it doesn't. Where it leaves
          // from (v0.9 E675: the box, its port the drawing's; E643's *Interface*, its *Port* before), none on the site's LAN.
          ...(net.sitsOn ? [] : [{ key: "port", label: "Leaves from", hint: "the box it leaves from: the drawing picks its port", answer: portName(net) || undefined, optional: true }]),
          // Its settings and addresses went with v0.9 E678 (R58): where it is stays, the controller on it or not (v0.8 E323).
          { key: "where", label: "Where it is", hint: "the controller sits on it, or not", answer: net.sitsOn ? "The controller sits on it" : "Not the controller's" },
          ...(net.kind === "bus" ? [{ key: "return", label: "Return leg", hint: "ends in the panel, or not", answer: net.returnInPanel ? "Ends in the panel" : "Not in the panel" }] : []),
        ]
      : [],
  );
  /**
   * A piece of equipment's set-up as steps (v0.9 E333): *Kind*, *Device* (none yet is still to set, as its row's *1*
   * says, E326), *Description*, needed (E290): Network names it by it.
   */
  let eqOpen = $state("");
  const eqSteps: StepDef[] = $derived(
    eqPick
      ? [
          { key: "kind", label: "Kind", answer: equipmentLabel(eqPick.equipment!) },
          { key: "device", label: "Device", hint: "its make, model and size", answer: eqDevices.find((d) => d.id === eqPick.device)?.name },
          { key: "description", label: "Description", hint: "needed: Network names it by it", answer: eqPick.description.trim() || undefined },
        ]
      : [],
  );
  /** Its fly-out (v0.8 E348): open by *Set up* on the page's head; a network's is its *Set up* only (v0.9 E321). */
  let setUp = $state(false);
  let onlyCheck = $state(false);
  /** Its list's headings opened (v0.9 E307, E469): *nets*, *equipment*, both folded as it opens (P24). */
  const listOpen = new Opened();
  const foldList = listOpen.toggle;
  /** The pick in sight (v0.9 E336): a network or equipment picked from outside the list unfolds its heading and is scrolled to. */
  let scrollBox: HTMLElement | undefined = $state();
  $effect(() => {
    const k = equipPick ? "equipment" : editor.networkPick ? "nets" : "";
    untrack(() => {
      if (k) listOpen.open(k);
      // *Check* hiding its row is cleared, saying so (v0.9 E336, ruled 22 Dec 2026).
      const hidden = equipPick ? !flags.has(equipPick) : editor.networkPick ? !netFlag(editor.networkPick) : false;
      if (k && onlyCheck && hidden) {
        onlyCheck = false;
        editor.flash("Filter cleared to show it");
      }
      void settled().then(() => revealPicked(scrollBox));
    });
  });
  const flaggedNets = $derived(nets.filter((n) => !!netFlag(n.id)).length + equipment.filter((q) => flags.has(q.id)).length);
  const flags = $derived(plantFlags(editor.project, editor.findings));
  /** A network's Check dot (v0.8 E348): what Check says of it, as *Devices on it* lists it (no address, v0.9 E678). */
  function netFlag(id: string): { level: "error" | "warning"; n: number; said: string } | undefined {
    const n = nets.find((x) => x.id === id);
    if (!n) return undefined;
    const on = networkMembers(editor.project, n);
    const fs = networkSideChecks(editor.project, (it) => editor.project.devices?.find((d) => d.id === it.device)?.comms).filter(
      (f) => f.level !== "info" && (f.message.includes(n.name) || f.plant.some((pid) => on.some((m) => m.item.id === pid))),
    );
    // Its devices' own Check findings too (v0.9 E63), so a warning on one is followed down from the network's row.
    const theirs = editor.findings.filter((f) => f.level !== "info" && !!f.design?.plant && on.some((m) => m.item.id === f.design!.plant));
    const all = [...fs, ...theirs];
    return all.length ? { level: all.some((f) => f.level === "error") ? "error" : "warning", n: all.length, said: all.map((f) => f.message).join("\n") } : undefined;
  }
  /**
   * A network's row's mark (v0.9 E326): Check's alone since v0.9 E637, a network asking only what the panel needs and
   * marking nothing it doesn't (its port and its protocol's settings counted as left to set before it).
   */
  function netMark(n: (typeof nets)[number]): Mark | undefined {
    const f = netFlag(n.id);
    return markOf(0, [], f ? { level: f.level, said: f.said } : undefined);
  }
  /** Network equipment's mark (v0.9 E326), as a part's in Parts: *1*, amber, with no device yet; Check's finding in its colour. */
  function equipMark(q: PlantItem): Mark | undefined {
    const f = flags.get(q.id);
    return markOf(q.device ? 0 : 1, q.device ? [] : ["No device yet: pick one in its Set up"], f ? { level: f.level, said: f.said } : undefined);
  }
  /** The kinds of port it can have (v0.9 E662): a switch's Ethernet and fibre alone; any on anything else. */
  const portKindsOffered = (q: PlantItem) => (q.equipment === "switch" ? NET_PORT_KINDS.filter((k) => SWITCH_PORT_KINDS.includes(k.value)) : NET_PORT_KINDS);
  /** Its interface, as its head says it (v0.9 E643): whose it is, the controller's as the controller's, and its port. */
  function portName(n: Network): string {
    return interfaceName(editor.project, n);
  }
  const plural = (n: number, w: string) => `${n} ${w}${n === 1 ? "" : "s"}`;
  /** The folded line's count: its devices, and its sets with how many they hold. */
  const devSaid = $derived(
    net ? [plural(devices.length + unreached.length, "device"), ...(net.sets?.length ? [`${plural(net.sets.length, "set")} of ${runDevs.length}`] : [])].join(" · ") : "",
  );
  /** Its kind changed (v0.9 E321): one undo, and a note where it's taken off a port it can't be on. */
  function kindTo(id: string, kind: "lan" | "bus") {
    let note: string | undefined;
    editor.apply((p) => void (note = updateNetwork(p, id, { kind })));
    if (note) editor.flash(note);
  }
  // *Go to network* (v0.9 E368): its row picked and scrolled to.
  $effect(() => {
    if (!editor.networkRow) return;
    void settled().then(() => document.querySelector(".nview .addr tr.picked")?.scrollIntoView({ block: "nearest" }));
  });
  /**
   * *Diagram | Grid* in Network's head (v0.9 E420): the grid a view of its own, the whole width, kept on this machine;
   * its search, its chips with counts (board 2: *From the drawing*, *Design only*, *Check*) and its groups folding.
   */
  const GRID = "ferrule.netView.grid";
  let netGrid = $state(((): boolean => {
    try {
      return localStorage.getItem(GRID) === "1";
    } catch {
      return false;
    }
  })());
  function setGrid(on: boolean) {
    netGrid = on;
    try {
      localStorage.setItem(GRID, on ? "1" : "0");
    } catch {
      /* kept for this session only */
    }
  }
  let gridQ = $state("");
  let gridFilter: "" | "drawing" | "design" = $state("");
  /** Its grid's networks opened (v0.9 E469, P24): each folded as the grid opens. */
  const gridOpen = new Opened();
  const gridCounts = $derived(netGrid ? netCounts(editor.project) : { drawing: 0, design: 0 });
  const allFolded = $derived(gridOpen.allFolded(nets.map((n) => n.id)));
  /** *Duplicate ×n…* in its head (v0.9 E421), in place of the board's *Make a set…*: the picked devices, or the picked plant. */
  function duplicateFromHead() {
    const ids = editor.duplicateOf.length ? editor.duplicateOf : editor.designPick.plant;
    if (!ids.length) return editor.flash("Pick a device's row first, then Duplicate ×n… (or Ctrl+D in the grid)");
    editor.duplicateOf = ids;
    editor.open.designDuplicate = true;
  }
</script>

{#snippet viewSwitch()}
  <!-- *Diagram | Grid* (v0.9 E420): two buttons as one, the one shown lit. -->
  <span class="seg" role="group" aria-label="Networks as a diagram or a grid">
    <button class:on={!netGrid} aria-pressed={!netGrid} onclick={() => setGrid(false)} title="Each network's page, its diagram and its devices">Diagram</button>
    <button class:on={netGrid} aria-pressed={netGrid} onclick={() => setGrid(true)} title="Every network's devices as a grid, a row a device">Grid</button>
  </span>
{/snippet}

{#if netGrid}
<div class="nview wide">
  <div class="panel list">
    <div class="acts">{#if listActions}{@render listActions()}{/if}
      <MenuButton
        label="+ Equipment ▾"
        title="Network equipment in the panel: pick its kind first"
        items={EQUIPMENT_KINDS.map((k) => ({ key: k.value, label: k.label, icon: k.icon }))}
        onpick={(k) => { let id = ""; editor.apply((p) => void (id = addEquipment(p, k as EquipmentKind).id)); if (id) ((equipPick = id), (setUp = true), setGrid(false)); }} />
      <button onclick={duplicateFromHead} title="Copies of the picked devices, their tags counting on (Ctrl+D in the grid)">Duplicate ×n…</button>
      <span class="grow"></span>
      {@render viewSwitch()}
      <FoldAllButton expands={allFolded} disabled={!nets.length} onclick={() => gridOpen.all(nets.map((n) => n.id), !allFolded)} />
    </div>
    <div class="chiprow" role="group" aria-label="Show">
      <input type="search" class="gfind" placeholder="Find a device…" bind:value={gridQ} aria-label="Find a device" />
      <button class="lchip" class:on={gridFilter === ""} onclick={() => (gridFilter = "")}>All</button>
      <button class="lchip" class:on={gridFilter === "drawing"} onclick={() => (gridFilter = "drawing")} title="On their network by the drawing's wiring">From the drawing {gridCounts.drawing}</button>
      <button class="lchip" class:on={gridFilter === "design"} onclick={() => (gridFilter = "design")} title="On their network in Design only, not wired yet">Design only {gridCounts.design}</button>
    </div>
    <NetworkGrid {editor} filter={gridFilter} q={gridQ} folded={gridOpen.folded} onfold={gridOpen.toggle} />
  </div>
</div>
{:else}

<div class="nview">
  <!-- Its list (v0.8 E348): its networks, then its network equipment (E324). -->
  <div class="panel list">
    <!-- Network's own, from the bar (v0.8 E348): + Network, with its list. -->
    <!-- + Network, and + Equipment ▾ beside it at the list's head (v0.9 E52, review P2; it was at the list's foot): a menu
         button as + Network ▾ is (v0.9 E324, P23), not a list box. A kind picked adds one, described *Gateway 3* to
         start (E290), and opens its set-up. -->
    <div class="acts">{#if listActions}{@render listActions()}{/if}
      <MenuButton
        label="+ Equipment ▾"
        title="Network equipment in the panel: pick its kind first"
        items={EQUIPMENT_KINDS.map((k) => ({ key: k.value, label: k.label, icon: k.icon }))}
        onpick={(k) => { let id = ""; editor.apply((p) => void (id = addEquipment(p, k as EquipmentKind).id)); if (id) ((equipPick = id), (setUp = true)); }} />
      <span class="grow"></span>
      {@render viewSwitch()}
    </div>
    <!-- A row on one line where the list is wide enough, two where it's narrow, as Equipment's (v0.9 E428, ruled 25 Dec
         2026, 08:51; once E367's *Compact*, a toggle). -->
    <div class="scroll" use:listKeys={{ editor, name: "Networks" }} bind:this={scrollBox}>
      <!-- Its Check chip (v0.8 E348): only what Check flags. -->
      <div class="chiprow" role="group" aria-label="Show">
        <button class="lchip" class:on={!onlyCheck} onclick={() => (onlyCheck = false)}>All</button>
        <button class="lchip" class:on={onlyCheck} onclick={() => (onlyCheck = true)} title="The networks and equipment Check flags">Check {flaggedNets}</button>
        <!-- *Expand all* at its head (v0.9 E469, P24): both headings fold away as it opens. -->
        <span class="grow"></span><FoldAllButton expands={listOpen.allFolded(["nets", "equipment"])} onclick={() => listOpen.all(["nets", "equipment"], !listOpen.allFolded(["nets", "equipment"]))} />
      </div>
      <!-- Its headings fold as every list's (v0.9 E307, R54's P3 and P16): a click anywhere on one, lit on hover. -->
      <div class="ghead" role="button" tabindex="-1" aria-expanded={!listOpen.folded("nets")} title={listOpen.folded("nets") ? "Show them" : "Fold it away"} onclick={onHead(() => foldList("nets"))} onkeydown={() => {}}><span class="fold" aria-hidden="true">{listOpen.folded("nets") ? "▸" : "▾"}</span> Networks · {nets.length}</div>
      {#each listOpen.folded("nets") ? [] : nets.filter((x) => !onlyCheck || netFlag(x.id)) as n (n.id)}
        {@const nf = netMark(n)}
        <div class="row" class:picked={!eqPick && n.id === net?.id} role="button" tabindex="-1" onclick={() => ((editor.networkPick = n.id), (equipPick = null))} onkeydown={() => {}}>
          <strong>{n.name}</strong>
          <span class="dim n" title="Its plant and its sets' devices">{plural(devicesOn(editor.project, n.id).length + netSetDevices(editor.project, n).length, "device")}</span>
          <span class="dim">{[protocolWords(n), n.kind === "lan" ? "LAN" : "Bus", portName(n)].filter(Boolean).join(" · ")}</span>
          {#if nf}<span class="pt-dot {nf.level}" title={nf.said}>{nf.text}</span>{/if}
        </div>
      {:else}
        {#if !listOpen.folded("nets")}<p class="hint pad">No networks yet. <strong>+ Network</strong> adds one; then put comms plant on it, here or in the plant's Set up.</p>{/if}
      {/each}
      <div class="ghead" role="button" tabindex="-1" aria-expanded={!listOpen.folded("equipment")} title={listOpen.folded("equipment") ? "Show them" : "Fold it away"} onclick={onHead(() => foldList("equipment"))} onkeydown={() => {}}><span class="fold" aria-hidden="true">{listOpen.folded("equipment") ? "▸" : "▾"}</span> Network equipment · {equipment.length}</div>
      {#each listOpen.folded("equipment") ? [] : equipment.filter((x) => !onlyCheck || flags.has(x.id)) as q (q.id)}
        {@const qf = equipMark(q)}
        <div class="row" class:picked={q.id === eqPick?.id} role="button" tabindex="-1" onclick={() => (equipPick = q.id)} onkeydown={() => {}}>
          <strong>{q.description || plantLabel(q)}</strong>
          <span class="dim n">{[equipmentLabel(q.equipment!), q.description && !plantLabel(q).endsWith("?") ? plantLabel(q) : ""].filter(Boolean).join(" · ")}</span>
          <span class="dim">{portsText(q)}</span>
          {#if qf}<span class="pt-dot {qf.level}" title={qf.said}>{qf.text}</span>{/if}
        </div>
      {:else}
        {#if !listOpen.folded("equipment")}<p class="hint pad">None yet: a switch, a gateway, a converter or a patch point in the panel, with its ports.</p>{/if}
      {/each}
    </div>
  </div>

  <div class="prow">
    <div class="npage">
      {#if eqPick}
        {@const q = eqPick}
        <!-- A piece of equipment's page (v0.8 E348): its head and its ports; its settings are its Set up. -->
        <div class="phead">
          <span class="pt-tile"><Icon name="network" size={18} /></span>
          <div class="pt-ptitle">
            <strong class="tag">{q.description || plantLabel(q)}</strong>
            <span class="pt-sub">{[equipmentLabel(q.equipment!), q.description && !plantLabel(q).endsWith("?") ? plantLabel(q) : "", portsText(q)].filter(Boolean).join(" · ")}{#if netOf(q, wired) && nets.some((n) => n.id === netOf(q, wired))}
                <!-- Which network it's on (v0.9 E291), wherever it's wired on one (v0.9 E376); the ✕ takes it off one it's on in
                     Design only. -->
                {" · on "}{nets.find((n) => n.id === netOf(q, wired))!.name}{#if wired.has(q.id)}{" "}<span class="by">from the drawing</span>{:else}<button class="x onnet" title="Take it off {nets.find((n) => n.id === q.network)!.name}" aria-label="Take it off its network" onclick={() => editor.apply((p) => putOnNetwork(p, [q.id], ""))}>✕</button>{/if}{/if}</span>
          </div>
          <span class="grow"></span>
          <button class="icon" class:active={setUp} onclick={() => (setUp = !setUp)} title="Set up: its kind, device and description"><Icon name="setup" /></button>
        </div>
      {:else if net}
        <!-- A network's page (v0.8 E348): its head, the picture, then Devices on it (no address, v0.9 E678). -->
        <div class="phead">
          <span class="pt-tile"><Icon name="network" size={18} /></span>
          <div class="pt-ptitle">
            <strong class="tag">{net.name}</strong>
            <span class="pt-sub">{[protocolWords(net), net.kind === "lan" ? "LAN" : "Bus", portName(net)].filter(Boolean).join(" · ")}</span>
          </div>
          <span class="grow"></span>
          <!-- Its page's own (v0.8 E348): Place as sheet, Export PDF. -->
          {#if pageActions}{@render pageActions()}{/if}
          <button class="icon" class:active={setUp} onclick={() => (setUp = !setUp)} title="Set up: its protocol, kind, port and where it is"><Icon name="setup" /></button>
        </div>
      {:else if pageActions}
        <div class="phead"><span class="grow"></span>{@render pageActions()}</div>
      {/if}
      <!-- Interface, not sheet (v0.8 E275): its lines and text in the theme's text on its panel. *Place as sheet* still makes ink on paper.
           The picked network's prims in the accent (v0.8 E326). -->
      <!-- The diagram a titled card (v0.9 E57, P6): its icon, title, how many networks and its ?; placed and exported from
           Design's bar (E42). -->
      <div class="pt-card diagram">
        <div class="pt-chead"><span class="pt-tile sm"><Icon name="network" size={14} /></span><strong>{concept ? "Concept" : "Diagram"}</strong><span class="dim">{nets.length} {nets.length === 1 ? "network" : "networks"}</span>
          {#if !concept}<span class="q" title="Every network as the network sheet draws it, the picked network or equipment in the accent; click a box or a network's line to pick it. The wheel over it zooms in and out round the pointer, its scrollbars moving round it. Place as sheet and Export PDF are on Design's bar">?</span>{:else}<span class="q" title="The networks as buckets (v0.9 E661): a LAN what's switched together, what's plugged into what from its root, each box's ports counted by kind, red where short; a bus its master and its load. A click picks; a + makes something new; a card dragged where it goes moves it, why not said at the pointer. The wheel zooms round the pointer">?</span>{/if}
          <span class="grow"></span>
          <!-- *Diagram | Concept* (v0.9 E661): the concept beside today's drawing, till the view's reshaped round it (PR 11). -->
          <span class="seg" role="group" aria-label="The networks as the drawing or the concept">
            <button class:on={!concept} aria-pressed={!concept} onclick={() => setConcept(false)} title="The networks as the network sheet draws them">Diagram</button>
            <button class:on={concept} aria-pressed={concept} onclick={() => setConcept(true)} title="The networks as buckets: what's on each, what's plugged into what, ports counted">Concept</button>
          </span>
        </div>
        {#if concept}
          <div class="picture concept" use:conceptWheel>
            <NetTopo {editor} picked={conceptPicked} zoom={conceptZoom} onpick={conceptPick} onadded={conceptPick} />
          </div>
        {:else}
        <div class="picture" use:wheelZoom>
          <svg viewBox="-2 -2 {diagram.w + 4} {diagram.h + 4}" style:aspect-ratio="{diagram.w + 4} / {diagram.h + 4}" style:width="{zoom * 100}%" style:max-width="{980 * zoom}px" style="--prim-ink: var(--text); --paper: var(--raised)">
            <Prims prims={diagram.prims} pick={eqPick ? undefined : net?.id} pickOf={eqPick ? eqPick.id : undefined} onpick={diagramPick} canPick={diagramCanPick} />
          </svg>
        </div>
        {/if}
      </div>
      {#if eqPick}
        {@const q = eqPick}
        <!-- Its ports, a card under the diagram as Devices on it is, edited in place (v0.9 E54, turning R49 round in part: no fly-out for them): a row a port, its
             kind, name, a fibre's connector or an Ethernet port's *Powers it*, ✕; *Add* at its foot. -->
        <div class="pt-card ports">
          <div class="pt-chead"><span class="pt-tile sm"><Icon name="network" size={14} /></span><strong>Ports</strong><span class="dim">{(q.ports ?? []).length}</span>
            <span class="q" title="Its ports, as a module's terminals are named: drag a row by its handle to reorder; PoE on one Ethernet port at most. Given a device that holds its interfaces, they're its device's, edited in Devices">?</span></div>
          <div class="pbody">
            {#if takesDevicePorts(editor.project, q)}
              <!-- Its device's (v0.9 E669): read here, a line each, edited in Devices. -->
              <p class="hint">Its device's, {deviceOfItem(editor.project, q)?.name}: edited in Devices. <button class="link" onclick={() => editor.goToDevice(q.device!)} title="The Devices window with its device picked, where its interfaces are set">Open in Devices</button></p>
              {#each q.ports ?? [] as port (port.key)}
                <div class="portrow ro"><span>{NET_PORT_KINDS.find((k) => k.value === port.kind)?.label}</span><span>{port.name}</span>{#if port.kind === "fibre" && port.connector}<span class="dim">{FIBRE_CONNECTORS.find((c) => c.value === port.connector)?.label}</span>{:else if port.powers}<span class="dim">Powers it</span>{/if}{#if port.upstream && asksUpstream(q)}<span class="dim">Upstream</span>{/if}</div>
              {/each}
            {:else}
            {#if !q.ports?.length}<p class="hint">No ports yet: add them below.</p>{/if}
            <!-- A row a port (E324): its kind and its name, as a module's terminal is named; dragged by its handle (E303). -->
            {#each q.ports ?? [] as port, i (port.key)}
              <div class="portrow" role="listitem" class:over={dragPort && dragPort !== port.key}
                ondragover={(e) => { if (dragPort) e.preventDefault(); }}
                ondrop={(e) => { e.preventDefault(); const d = dragPort; dragPort = undefined; if (d && d !== port.key) editor.apply((p) => moveEquipmentPort(p, q.id, d, i)); }}>
                <span class="grip" role="button" tabindex="-1" title="Drag to reorder" draggable="true" ondragstart={(e) => { dragPort = port.key; e.dataTransfer?.setData("text/plain", "port"); }} ondragend={() => (dragPort = undefined)}>⋮⋮</span>
                <select value={port.kind} onchange={(e) => editor.apply((p) => updateEquipmentPort(p, q.id, port.key, { kind: e.currentTarget.value as NetPortKind }))}>
                  {#each portKindsOffered(q) as k (k.value)}<option value={k.value}>{k.label}</option>{/each}
                </select>
                <input value={port.name} onchange={(e) => editor.apply((p) => updateEquipmentPort(p, q.id, port.key, { name: e.currentTarget.value }))} />
                {#if port.kind === "fibre"}
                  <!-- A fibre port's connector (v0.8 E330): how it's drawn and what's written by it, nothing else. -->
                  <select class="conn" aria-label="Connector" title="Connector: how the port is drawn and what's written by it" value={port.connector ?? "sfp"} onchange={(e) => editor.apply((p) => updateEquipmentPort(p, q.id, port.key, { connector: e.currentTarget.value as FibreConnector }))}>
                    {#each FIBRE_CONNECTORS as c (c.value)}<option value={c.value}>{c.label}</option>{/each}
                  </select>
                {:else if port.kind === "ethernet" && q.equipment !== "patch"}
                  <!-- PoE (v0.8 E330): one port of an item at most; ticked, its + and − go. -->
                  <label class="tick poe" title="Powered over this port (PoE): no + and − of its own. One port at most"><input type="checkbox" checked={port.powers === true} onchange={(e) => editor.apply((p) => updateEquipmentPort(p, q.id, port.key, { powers: e.currentTarget.checked }))} /> Powers it</label>
                {/if}
                {#if asksUpstream(q)}
                  <!-- A converter's upstream interface (v0.9 E663): the one it sits on a network by, one at most. -->
                  <label class="tick poe" title="The one it sits on a network by, where the product fixes it (a gateway's Ethernet): networks leave from its others. One at most"><input type="checkbox" checked={port.upstream === true} onchange={(e) => editor.apply((p) => updateEquipmentPort(p, q.id, port.key, { upstream: e.currentTarget.checked }))} /> Upstream</label>
                {/if}
                <button class="x" title="Remove the port" onclick={() => editor.apply((p) => removeEquipmentPort(p, q.id, port.key))}>✕</button>
              </div>
            {/each}
            <div class="portadd">
              <input type="number" min="1" max="48" bind:value={addCount} aria-label="How many" />
              <span>×</span>
              <select bind:value={addKind} aria-label="Kind of port">
                {#each portKindsOffered(q) as k (k.value)}<option value={k.value}>{k.label}</option>{/each}
              </select>
              <button onclick={() => editor.apply((p) => void addEquipmentPorts(p, q.id, addKind, addCount))}>Add</button>
            </div>
            {/if}
            {#if asksUpFrom(q)}
              {@const worked = linkUpKind(editor.project, q)}
              <!-- What a two-way converter links up by (v0.9 E663, the board's 21:28): picked for this use, else worked out. -->
              <div class="portadd" title="The interface it links up by: its device's where the product fixes it (Upstream, set in Devices); a two-way product's picked here for this use, else worked out from what's plugged into it">
                <span>Links up by</span>
                <select value={q.upFrom ?? ""} aria-label="Links up by" onchange={(e) => editor.apply((p) => setUpFrom(p, q.id, e.currentTarget.value))}>
                  <!-- Worked out from what it's plugged into on the concept (v0.9 E668): *Worked out: Fibre*. -->
                  <option value="">Worked out{worked ? `: ${NET_PORT_KINDS.find((k) => k.value === worked)?.label ?? worked}` : ""}</option>
                  {#each linkInterfaces(q) as port (port.key)}<option value={port.name}>{port.name} · {NET_PORT_KINDS.find((k) => k.value === port.kind)?.label}</option>{/each}
                </select>
              </div>
            {/if}

          </div>
        </div>
      {/if}
      {#if net && !eqPick}
        <!-- Devices on it (v0.7 E22; their addresses with them till v0.9 E678), a card under the picture (v0.8 E348; E327's fold went); it fits
             its rows, with a least height (v0.9 E51). -->
        <div class="pt-card fits">
          <div class="pt-chead">
            <span class="pt-tile sm"><Icon name="points" size={14} /></span>
            <strong>Devices on it</strong><span class="dim">{devSaid}{order.drawn ? ", in order from the drawing" : net.kind === "bus" ? ", along the bus" : ""}</span>
            <span class="q" title="Its devices in order, its port's owner first; its sets as rows that open. The one place they're put on, ordered and taken off (v0.9 E321)">?</span>
            <span class="grow"></span>
            <!-- The card's own actions at its right (v0.9 E321, P6): put a device on it, add a set. -->
            <MenuButton
              label="Put a device on it…"
              title={candidates.length ? "Plant or equipment that can go on it, by its description" : "Nothing in the plant list can go on it: plant with a port this network can take"}
              disabled={!candidates.length}
              items={candidates.map((c) => ({ key: c.id, label: c.description || plantLabel(c), sub: c.description && !plantLabel(c).endsWith("?") ? plantLabel(c) : undefined }))}
              onpick={(id) => editor.apply((p) => putOnNetwork(p, [id], net.id))} />
            <button title="Many field devices of one kind on it, tagged counting on, with no plant made for each" onclick={newSet}>+ Set</button>
          </div>
          <div class="addresses">
            <p class="hint">Its devices in order, its port's owner first. {#if order.drawn}Its port is wired, so its devices and their order come from the drawing: followed from the port to each device's {net.kind === "lan" ? "Ethernet or serial" : "serial"} port and on.{:else}Drag a row by its handle to reorder; ✕ takes it off.{/if}</p>
            <datalist id="set-names">{#each setNames as n (n)}<option value={n}></option>{/each}</datalist>
            {#if members.length || net.sets?.length}
              <table class="addr">
                <thead>
                  <tr>
                    <th class="gripcol" aria-label="Order"></th>
                    <!-- Its name first, its tag once it's given (v0.9 E672). -->
                    <th>Name</th><th>Tag</th><th>Port</th>
                    <th class="xcol" aria-label="Take off"></th>
                  </tr>
                </thead>
                <tbody>
                  {#each rows as row (row.kind === "m" ? row.m.item.id + row.m.port : row.set.id)}
                    {#if row.kind === "m"}
                    {@const m = row.m}
                    {@const key = m.host ? "owner" : `d:${m.item.id}`}
                    <tr class:dragged={dragRow === key} class:over={!!dragRow && dragRow !== key} class:picked={!m.host && editor.networkRow === m.item.id} use:dropZone={() => key}>
                      <td class="gripcol">{#if canOrder && !m.host}<span class="grip" role="button" tabindex="-1" title="Drag to reorder" draggable="true" ondragstart={(e) => { dragRow = key; e.dataTransfer?.setData("text/plain", key); }} ondragend={() => (dragRow = undefined)}>⋮⋮</span>{/if}</td>
                      <td class="name">{netName(editor.project, m.item)}{m.host ? " (its port's owner)" : m.switch ? " (a network switch)" : ""}{#if !m.host && m.by}{" "}<span class="by" class:design={m.by === "design"} title={m.by === "drawing" ? "The wiring puts it on this network: it's on it in Design by itself" : "Put on it in Design; it isn't wired on it yet"}>{m.by === "drawing" ? "from the drawing" : "in Design only"}</span>{/if}</td>
                      <td class="tag">{givenTag(m.item)}</td>
                      <td>{m.port || "–"}</td>
                      <!-- Taken off here (v0.9 E321): one in Design only. One from the drawing is on it by its wiring (v0.9 E376), so
                           there's nothing to take off or put on: no ✕ and no +. The owner's is its port. -->
                      <td class="xcol">
                        {#if !m.host && m.by === "design" && m.item.network === net.id}<button class="x" title="Take it off this network" onclick={() => editor.apply((p) => putOnNetwork(p, [m.item.id], ""))}>✕</button>{/if}
                      </td>
                    </tr>
                    {:else}
                    <!-- A set (v0.8 E299): where it falls in the order, folded to one line; opened, its fields and a row a device. -->
                    {@const set = row.set}
                    {@const open = opened.includes(set.id)}
                    {@const devs = runDevs.filter((d) => d.set.id === set.id)}
                    <!-- A click anywhere on it folds it (v0.9 E307); its box and its arrow do their own. -->
                    {@const skey = `s:${set.id}`}
                    <tr class="group" class:dragged={dragRow === skey} class:over={!!dragRow && dragRow !== skey} use:dropZone={() => skey} use:foldOnClick={() => (opened = open ? opened.filter((x) => x !== set.id) : [...opened, set.id])}>
                      <td class="gripcol">{#if canOrder}<span class="grip" role="button" tabindex="-1" title="Drag to reorder" draggable="true" onclick={(e) => e.stopPropagation()} onkeydown={() => {}} ondragstart={(e) => { dragRow = skey; e.dataTransfer?.setData("text/plain", skey); }} ondragend={() => (dragRow = undefined)}>⋮⋮</span>{/if}</td>
                      <td colspan="3">
                        <button class="fold" title={open ? "Fold the set" : "Open the set: its fields and its devices"} onclick={() => (opened = open ? opened.filter((x) => x !== set.id) : [...opened, set.id])}>{open ? "▾" : "▸"}</button>
                        <strong>{setTags(set)}</strong> · {set.count}{set.device ? ` · ${set.device}` : ""}{set.description ? ` · ${set.description}` : ""}
                      </td>
                      <td class="xcol"><button class="x" title="Remove the set" onclick={() => editor.apply((p) => removeNetSet(p, net.id, set.id))}>✕</button></td>
                    </tr>
                    {#if open}
                      {@const named = !!set.names && !set.pattern}
                      {@const tags = setTagList(set)}
                      {@const takenHere = takenTags(editor.project, set.id)}
                      {@const hit = tags.filter((t) => takenHere.has(t)).length}
                      <tr class="inrun setedit">
                        <td></td>
                        <td colspan="3">
                          <div class="setgrid">
                            <label>Device <input value={set.device} list="set-names" placeholder="e.g. VAV controller" title="What it is, typed: the diagram, its block and this table call it this" onchange={(e) => editor.apply((p) => updateNetSet(p, net.id, set.id, { device: e.currentTarget.value }))} /></label>
                            <label>How many <input type="number" min="1" value={set.count} disabled={!!set.names || !!set.pattern} title={set.pattern ? "As many as its tags' ranges give" : set.names ? "Its list's length" : "Its tags count on from the first by one"} onchange={(e) => editor.apply((p) => updateNetSet(p, net.id, set.id, { count: Number(e.currentTarget.value) }))} /></label>
                            <!-- Its tags (v0.8 E329): counted on from the first, or by ranges (v0.9 E671), or named one by one in the rows under it. -->
                            <div class="tagsmode" role="group" aria-label="Tags">
                              <span class="lbl">Tags</span>
                              <div class="tagsline">
                                <div class="seg">
                                  <button class:on={!named} aria-pressed={!named} title="Counted on from its first, or by ranges" onclick={() => named && editor.apply((p) => setNetSetTags(p, net.id, set.id, false))}>Counted</button>
                                  <button class:on={named} aria-pressed={named} title="A tag typed for each device, a row each" onclick={() => !named && editor.apply((p) => setNetSetTags(p, net.id, set.id, true))}>Named</button>
                                </div>
                                {#if !named}
                                  <!-- Its first tag, or its tags by ranges (v0.9 E671), as Duplicate ×n's; Ranges… opens that window for the set. -->
                                  <input
                                    class="settags"
                                    aria-label="Its first tag, or its tags by ranges"
                                    value={set.pattern ?? set.tagFrom}
                                    placeholder="VAV-N-[001..050] or VAV-[N|S]-[001..020]"
                                    title="Its first tag, counting on by one; or its tags by ranges: a part in brackets is a range ([001..050], [01..20/2], [A..D]) or a list ([N|S]); several between semicolons. Ranges… opens the Duplicate window, a part of its tag counted or changed, every tag listed to edit, split or drop"
                                    onchange={(e) => editor.apply((p) => setSetPattern(p, net.id, set.id, e.currentTarget.value))}
                                  />
                                  <button title="Its tags by ranges in the Duplicate window: a part counted or changed, every tag listed to edit, split or drop" onclick={() => ((editor.duplicateOf = []), (editor.duplicateSet = { net: net.id, id: set.id }), (editor.open.designDuplicate = true))}>Ranges…</button>
                                {/if}
                              </div>
                            </div>
                            <!-- Every tag it gives (v0.9 E671), a row each under it; one a plant or another set has is marked. -->
                            <span class="wide itstags"><span class="lbl">Its tags</span> {setTags(set)} · {tags.length}{#if hit}<span class="taken"> · {hit} taken already</span>{/if}</span>
                            <label class="wide">Description <input value={set.description ?? ""} onchange={(e) => editor.apply((p) => updateNetSet(p, net.id, set.id, { description: e.currentTarget.value }))} /></label>
                            </div>
                            <!-- *List each on its block* is the block's now, in its Properties in Draft (v0.8 E337). -->
                            {#if set.names && !set.pattern}
                              <div class="setgrid">
                                <button onclick={() => editor.apply((p) => addNetSetName(p, net.id, set.id))}>Add row</button>
                                <button onclick={() => { pasting = pasting === set.id ? null : set.id; pasteText = ""; }}>Paste a column…</button>
                              </div>
                            {/if}
                            {#if set.names && pasting === set.id}
                              <div class="paste">
                                <textarea rows="5" bind:value={pasteText} placeholder="A tag a line, e.g. from a schedule: HM-CHW-01, HM-CHW-02…" aria-label="Tags to paste"></textarea>
                                <button disabled={!pasteText.trim()} onclick={() => { const t = pasteText; editor.apply((p) => pasteNetSetNames(p, net.id, set.id, t)); pasting = null; }}>Fill the list</button>
                              </div>
                            {/if}
                        </td>
                        <td></td>
                      </tr>
                      {#each devs as d (d.key)}
                        <tr class="inrun">
                          <td></td>
                          {#if set.names && !set.pattern}
                            <!-- A named set's row (v0.8 E329): its tag typed, moved and removed here. -->
                            <td class="desc">{d.description}</td>
                            <td class="tag"><input class="nametag" value={d.tag} aria-label="Tag" oninput={asTag} onchange={(e) => editor.apply((p) => updateNetSetName(p, net.id, set.id, d.index, { tag: e.currentTarget.value }))} /></td>
                            <td class="rowbtns">
                              <button disabled={d.index === 0} title="Earlier" onclick={() => editor.apply((p) => moveNetSetName(p, net.id, set.id, d.index, -1))}>↑</button>
                              <button disabled={d.index === set.names.length - 1} title="Later" onclick={() => editor.apply((p) => moveNetSetName(p, net.id, set.id, d.index, 1))}>↓</button>
                              <button class="x" disabled={set.names.length === 1} title="Remove the row" onclick={() => editor.apply((p) => removeNetSetName(p, net.id, set.id, d.index))}>✕</button>
                            </td>
                          {:else}
                            <td class="desc">{d.description}</td>
                            <td class="tag">{d.tag}{#if takenHere.has(d.tag)}<span class="taken"> · taken already</span>{/if}</td>
                            <td>–</td>
                          {/if}
                          <td></td>
                        </tr>
                      {/each}
                    {/if}
                    {/if}
                  {/each}
                </tbody>
              </table>
              {#each said as f, i (i)}<p class="said {f.level}">{f.level === "error" ? "✕" : "⚠"} {f.message}</p>{/each}
            {:else}
              <p class="hint">No devices on it yet: <strong>Put a device on it…</strong> or <strong>+ Set</strong>, at the card's right.</p>
            {/if}
            <!-- On it in Design but not reached by the wiring (its port wired): listed here, the card the one place (v0.9 E321). -->
            {#if unreached.length}
              <div class="pt-sub">On it in Design, not reached by the wiring</div>
              <ul class="unreached">
                {#each unreached as d (d.id)}
                  <li><span class="tag">{plantLabel(d)}</span><span class="desc">{d.description}{#if d.equipment === "switch"} <em>a network switch</em>{/if}</span><button class="x" title="Take it off this network" onclick={() => editor.apply((p) => putOnNetwork(p, [d.id], ""))}>✕</button></li>
                {/each}
              </ul>
            {/if}
          </div>
        </div>
      {/if}
    </div>
    {#if setUp && eqPick}
      {@const q = eqPick}
      <!-- Network equipment must have a description (v0.9 E290): its set-up can't be finished without one, only thrown
           away (Delete); Done is greyed, and ✕ or Esc says so. -->
      <Flyout
        title="Equipment: {q.description || plantLabel(q)}"
        hint="{equipmentLabel(q.equipment!)} · Esc closes it"
        icon="setup"
        onclose={() => {
          if (!q.description.trim()) return void editor.flash("Network equipment needs a description: give it one, or Delete it");
          setUp = false;
        }}
        done
        doneOff={q.description.trim() ? undefined : "Give it a description first: network equipment always has one"}
        remove={{ label: "Delete equipment", run: () => { if (confirm(`Delete ${q.description || plantLabel(q)}? Its block on a sheet goes with it.`)) { editor.apply((p) => deletePlant(p, q.id)); equipPick = null; setUp = false; } } }}>
        <div class="sel eqsel">
          <!-- Its set-up as steps, as every other (v0.9 E333, P9): Kind, Device, Description (needed, E290), with its
               progress; Done and Delete at its foot (E335). -->
          <Steps steps={eqSteps} bind:open={eqOpen} body={eqBody} />
          {#if q.equipment === "patch"}<p class="hint">A patch point has no power: it passes a cable straight through, port to port.</p>
          {:else if q.ports?.some((x) => x.powers)}<p class="hint">Powered over {q.ports.find((x) => x.powers)!.name} (PoE): no + and − of its own.</p>
          {:else}<p class="hint">Power: its + and − terminals, drafted and checked as any part's.</p>{/if}
          <!-- Its ports are edited in place on its page (v0.9 E54), not here; its Delete is at the foot (v0.9 E335). -->
        </div>
      </Flyout>
    {:else if setUp && net}
      <!-- A network's fly-out (v0.8 E348): its settings only, with no tabs (v0.9 E321); its devices and sets are the card's. -->
      <Flyout title="Network: {net.name}" hint="{[protocolWords(net), net.kind === 'lan' ? 'LAN' : 'Bus', portName(net)].filter(Boolean).join(' · ')} · Esc closes it" icon="network" onclose={() => (setUp = false)} done remove={{ label: "Delete network", run: () => { if (confirm(`Delete ${net.name}? Its devices stay, on no network.`)) editor.apply((p) => deleteNetwork(p, net.id)); } }}>
        <div class="sel">
          <label>Name <input value={net.name} onchange={(e) => editor.apply((p) => updateNetwork(p, net.id, { name: e.currentTarget.value }))} /></label>
          <!-- Its settings as steps (v0.8 E348): Kind, then Protocol (v0.9 E309), Port, its protocol's fields (Baud rate, Parity and stop
               bits…), Addresses, Return leg on a bus. -->
          <Steps steps={netSteps} bind:open={netOpen} body={netBody} />
        </div>
      </Flyout>
    {/if}
  </div>
</div>
{/if}

{#snippet eqBody(k: string)}
  {#if eqPick}
    {@const q = eqPick}
    {#if k === "kind"}
      <div class="pt-chips">
        <!-- Three kinds, each with its icon (v0.9 E662); an older kind reads as a converter. -->
        {#each EQUIPMENT_KINDS as kind (kind.value)}<button class="pt-chip" class:on={kindShown(q.equipment) === kind.value} onclick={(e) => (editor.apply((p) => setEquipmentKind(p, q.id, kind.value)), stepPicked(e))}><Icon name={kind.icon} size={14} /> {kind.label}</button>{/each}
      </div>
    {:else if k === "device"}
      <select value={q.device ?? ""} aria-label="Device" title="Its make, model and size: the panel and the bill of materials read it" onchange={(e) => { const v = e.currentTarget.value; editor.apply((p) => setDevices(p, [`plant:${q.id}`], v || null)); if (v) stepPicked(e); }}>
        <option value="">None yet</option>
        <!-- Its own kind's devices (v0.9 E669), one whose kind isn't known among them; the one it has stays offered. -->
        {#each eqDevices.filter((d) => d.id === q.device || deviceFits(d, q.equipment)) as d (d.id)}<option value={d.id}>{d.name}</option>{/each}
      </select>
      <p>{#if q.device}<button class="link" onclick={() => editor.goToDevice(q.device!)} title="The Devices window with its device picked, to edit it">Go to device</button>{:else}<button class="link" onclick={() => editor.openDevices([])} title="The Devices window: make a device there, then pick it here">Devices →</button>{/if}</p>
    {:else if k === "description"}
      <input value={q.description} aria-label="Description" placeholder="e.g. Gateway to the meters" onchange={(e) => editor.apply((p) => updatePlant(p, q.id, { description: e.currentTarget.value }))} />
    {/if}
  {/if}
{/snippet}

{#snippet netBody(k: string)}
  {#if net}
    {#if k === "protocol"}
      <!-- Only the protocols that run on its kind (v0.9 E309); Other… typed fits either. -->
      <ProtocolSelect value={net.protocol} only={protocolsFor(net.kind)} noneLabel={net.kind === "lan" ? "None: plain Ethernet" : "None"} onchange={(v, e) => (editor.apply((p) => updateNetwork(p, net.id, { protocol: v })), e && stepPicked(e))} />
    {:else if k === "kind"}
      <!-- A LAN or a bus (v0.8 E293), asked first (v0.9 E309): a LAN is drawn as it's wired, through any network switch it
           passes. Changed to one its protocol doesn't run on, the protocol is cleared and its step opens. -->
      <div class="pt-chips">
        <button class="pt-chip" class:on={net.kind === "lan"} onclick={(e) => (kindTo(net.id, "lan"), stepPicked(e))}>LAN</button>
        <button class="pt-chip" class:on={net.kind === "bus"} onclick={(e) => (kindTo(net.id, "bus"), stepPicked(e))}>Bus</button>
      </div>
      {#if net.protocol && kindsFor(net.protocol).length === 1}<p class="hint">{net.protocol} runs only on a {net.kind === "lan" ? "LAN" : "bus"}: changing the kind clears it, to pick one that runs on the other.</p>{/if}
    {:else if k === "port"}
          {#if portDrawn(editor.project, net)}
            <!-- Its port wired (v0.9 E675): the drawing's, read here, moved on the drawing. -->
            <p class="hint">{portName(net)}, as drawn: its port is the drawing's, moved on the drawing.</p>
          {:else}
            <label>
              <select value={leavesFromValue(editor.project, net)} onchange={(e) => { const v = e.currentTarget.value; editor.apply((p) => setLeavesFrom(p, net.id, v)); stepPicked(e); }}
                title="The box it leaves from: the controller or a piece of network equipment with an interface of its kind. The drawing picks which of its ports.">
                <option value="">Not set</option>
                <!-- The box, not its port (v0.9 E675): the controller first, then network equipment, each with how many of
                     its interfaces of the kind are free; which is the drawing's once it's wired. -->
                {#each ["Controller", "Network equipment"] as gname (gname)}
                  {@const opts = leavesFromOptions(editor.project, net).filter((o) => o.group === gname)}
                  {#if opts.length}<optgroup label={gname}>{#each opts as o (o.value)}<option value={o.value}>{o.label}</option>{/each}</optgroup>{/if}
                {/each}
                {#if net.port && !leavesFromOptions(editor.project, net).some((o) => o.value === leavesFromValue(editor.project, net))}<option value={leavesFromValue(editor.project, net)}>{portName(net)}</option>{/if}
              </select>
            </label>
            <p class="hint">Its ports are counted, not mapped: the drawing picks which once it's wired.</p>
          {/if}
    {:else if k === "where"}
          <!-- The network the controller sits on (v0.8 E323): drawn above it on the diagram; one network at most. -->
          <label class="tick" title="Drawn above the controller on the diagram, the controller hanging from it. One network at most"><input type="checkbox" checked={net.sitsOn === true} onchange={(e) => editor.apply((p) => updateNetwork(p, net.id, { sitsOn: e.currentTarget.checked }))} /> The controller sits on this</label>
          {#if hostComms}
            <p class="hint">
              {#if net.kind === "lan" && hostComms.ethernet?.length}Its port speaks {hostComms.ethernet.join(", ")}.{/if}
              {#if net.kind === "bus" && hostComms.serial?.length}Its port speaks {hostComms.serial.join(", ")}.{/if}
              {#if net.kind === "bus" && hostComms.busMax} It takes {hostComms.busMax} devices.{/if}
              (From its port's owner's device.)
            </p>
          {/if}
    {:else if k === "return"}
          {#if net.kind === "bus"}
            <!-- The network's (v0.8 E299): its sets' blocks on a sheet take RETURN terminals. -->
            <label class="tick"><input type="checkbox" checked={net.returnInPanel === true} onchange={(e) => editor.apply((p) => updateNetwork(p, net.id, { returnInPanel: e.currentTarget.checked }))} /> Its return leg ends in the panel</label>
          {/if}
    {/if}
  {/if}
{/snippet}

<style>
  .chiprow {
    display: flex;
    align-items: center;
    gap: 4px;
    padding: 6px 12px;
    border-bottom: 1px solid var(--line);
  }
  .lchip {
    border: 1px solid var(--line);
    border-radius: 10px;
    padding: 0 8px;
    font-size: 12px;
    background: none;
  }
  .lchip.on {
    border-color: var(--accent);
    background: var(--picked);
    color: var(--accent);
  }
  /* The grid (v0.9 E420): a view of its own, the whole width. */
  .nview.wide {
    grid-template-columns: minmax(0, 1fr);
  }
  .nview.wide .panel.list {
    display: flex;
    flex-direction: column;
    min-height: 0;
  }
  .gfind {
    flex: 1 1 200px;
    min-width: 140px;
  }
  .seg {
    display: inline-flex;
  }
  .seg button {
    border-radius: 0;
    padding: 2px 10px;
  }
  .seg button:first-child {
    border-radius: 4px 0 0 4px;
  }
  .seg button:last-child {
    border-radius: 0 4px 4px 0;
    margin-left: -1px;
  }
  .seg button.on {
    background: var(--fill);
    border-color: var(--fill);
    color: var(--on-fill);
  }
  .nview {
    display: grid;
    /* One width across Design's views, Equipment's (v0.9 E57). */
    grid-template-columns: var(--design-list, 360px) minmax(0, 1fr);
    gap: 10px;
    height: 100%;
    min-height: 0;
  }
  .panel {
    display: flex;
    flex-direction: column;
    min-height: 0;
    background: var(--panel);
    border: 1px solid var(--line);
    border-radius: 6px;
    overflow: hidden;
  }
  /* Its list's own (v0.8 E348): + Network. */
  .acts {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    padding: 8px 12px;
    border-bottom: 1px solid var(--line);
  }
  .scroll {
    background: color-mix(in srgb, var(--raised) 60%, var(--panel)); /* reads as one scroll area (v0.9 E46): a tint off its panel */
    flex: 1;
    min-height: 0;
    overflow: auto;
  }
  .ghead {
    padding: 8px 12px 6px;
    border-bottom: 1px solid var(--line);
    font-size: 11px;
    font-weight: 600;
    letter-spacing: 0.06em;
    text-transform: uppercase;
    color: var(--text-2);
    cursor: pointer;
  }
  /* Lit on hover as one button (v0.9 E307). */
  .ghead:hover {
    background: var(--hover);
  }
  .ghead .fold {
    display: inline-block;
    width: 12px;
  }
  /* A row (v0.8 E348): its name and count on top, what it is under; the picked one tinted, an accent edge. */
  /* Wide enough, a row on one line: its name, what it is, its count, its mark (v0.9 E428, as E367's *Compact* was);
     narrower, its name and count on top, what it is under, as Equipment's rows go (v0.9 E318). */
  .scroll {
    container-type: inline-size;
  }
  @container (min-width: 320px) {
    .scroll .row {
      grid-template-columns: auto minmax(0, 1fr) auto auto;
      padding-top: 3px;
      padding-bottom: 3px;
    }
    .scroll .row > strong {
      grid-column: 1;
      grid-row: 1;
      white-space: nowrap;
    }
    .scroll .row > .dim:not(.n) {
      grid-column: 2 !important;
      grid-row: 1;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .scroll .row > .dim.n {
      grid-column: 3;
      grid-row: 1;
      white-space: nowrap;
    }
    .scroll .row > .pt-dot {
      grid-column: 4;
      grid-row: 1;
    }
  }
  .row {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto auto;
    gap: 1px 8px;
    padding: 6px 10px 6px 20px;
    border-bottom: 1px solid var(--line);
    font-size: 13px;
    cursor: pointer;
  }
  .row > .dim:not(.n) {
    grid-column: 1 / 3;
    font-size: 12px;
  }
  .row .n {
    font-size: 12px;
    grid-column: 2;
    grid-row: 1;
  }
  .row .pt-dot {
    grid-column: 3;
    grid-row: 1 / 3;
  }
  .row:hover {
    background: var(--hover);
  }
  .row.picked {
    background: var(--picked);
    box-shadow: inset 3px 0 0 var(--accent);
  }
  .pt-dot {
    align-self: start;
    min-width: 16px;
    height: 16px;
    border-radius: 8px;
    padding: 0 4px;
    font-size: 10px;
    line-height: 16px;
    text-align: center;
    color: var(--on-accent);
  }
  .dim {
    color: var(--text-3);
  }
  .pad {
    padding: 10px 12px;
    margin: 0;
  }
  /* The page and its fly-out (v0.8 E348). */
  .prow {
    position: relative;
    display: flex;
    height: 100%;
    min-height: 0;
  }
  .npage {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 10px;
    padding: 0 2px 10px;
    overflow: auto;
    min-height: 0;
  }
  .phead {
    display: flex;
    align-items: center;
    gap: 8px;
    flex-wrap: wrap;
  }
  .phead .tag {
    font-size: 16px;
  }
  .phead .pt-sub {
    font-size: 12px;
    color: var(--text-2);
    margin: 0;
    font-weight: normal;
    letter-spacing: 0;
    text-transform: none;
  }
  .grow {
    flex: 1;
  }
  button.icon {
    display: grid;
    place-items: center;
    width: 30px;
    height: 30px;
    padding: 0;
  }
  button.icon.active {
    border-color: var(--accent);
    color: var(--accent);
    background: var(--picked);
  }
  /* The picture (v0.8 E348): the whole diagram, on the theme's raised panel; it scrolls in its own box. */
  .pt-card.diagram {
    flex: none;
  }
  /* The concept in the diagram's place (v0.9 E661): taller, as it reads down. */
  .picture.concept {
    max-height: 70vh;
    padding: 0;
  }
  .picture {
    max-height: 52vh;
    overflow: auto;
    padding: 12px;
    background: var(--raised);
    border-top: 1px solid var(--line);
  }
  svg {
    display: block;
    width: 100%;
    max-width: 980px;
    height: auto;
    margin: 0 auto;
  }
  /* A card that fits its rows (v0.9 E51): never shrunk to a set height in the page's column, never under 96 px. */
  .pt-card.fits {
    flex: none;
    min-height: 96px;
  }
  .pt-card .addresses {
    padding: 8px 10px;
  }
  .portrow,
  .portadd {
    display: flex;
    gap: 6px;
    align-items: center;
  }
  /* The Ports card's body (v0.9 E54): its rows edited in place, Add at its foot. */
  .ports .pbody {
    display: flex;
    flex-direction: column;
    gap: 4px;
    padding: 8px 12px 10px;
  }
  .portrow.over {
    border-top: 2px solid var(--accent);
  }
  /* Its device's (v0.9 E669): a line each, read only; its kind in the width a kind's box has. */
  .portrow.ro > span:first-child {
    flex: none;
    width: 8em;
    color: var(--text-3);
  }
  .ports .portrow input:not([type="checkbox"]) {
    max-width: 260px;
  }
  .portrow input:not([type="checkbox"]) {
    flex: 1;
    min-width: 4.5em;
  }
  /* A port's kind beside its name (v0.8 E330): the name keeps room with a connector or Powers it beside it. */
  .portrow select:not(.conn) {
    flex: none;
    width: 8em;
  }
  .portadd input {
    width: 4em;
  }
  .portrow select.conn {
    flex: none;
    width: 7.6em;
  }
  label.poe {
    flex: none;
    white-space: nowrap;
  }
  .grip {
    cursor: grab;
    color: var(--text-3);
    user-select: none;
  }
  /* *Devices on it*'s handle and ✕ columns (v0.9 E321): narrow, the handle first and the ✕ last, as a port's row has them. */
  th.gripcol,
  td.gripcol,
  th.xcol,
  td.xcol {
    width: 1%;
    padding-left: 2px;
    padding-right: 2px;
    text-align: center;
  }
  tr.dragged {
    opacity: 0.5;
  }
  tr.over:hover {
    box-shadow: inset 0 2px 0 var(--accent);
  }
  .put {
    padding: 0 6px;
    font-size: 12px;
  }
  table {
    border-collapse: collapse;
    width: 100%;
    font-size: 13px;
  }
  th {
    text-align: left;
    font-weight: normal;
    color: var(--text-2);
    border-bottom: 1px solid var(--line);
    padding: 3px 4px;
  }
  td {
    padding: 4px;
    border-bottom: 1px solid var(--line);
    cursor: default;
  }
  .n {
    text-align: right;
  }
  .sel {
    display: flex;
    flex-direction: column;
    gap: 6px;
  }
  label {
    display: flex;
    flex-direction: column;
    font-size: 12px;
    color: var(--text-2);
    gap: 2px;
    flex: 1;
  }
  .addr tr.picked td {
    background: var(--picked);
  }
  .by {
    font-size: 11px;
    color: var(--text-3);
    border: 1px solid var(--line);
    border-radius: 8px;
    padding: 0 6px;
    white-space: nowrap;
  }
  .by.design {
    border-style: dashed;
  }
  .unreached {
    margin: 0;
    padding-left: 22px;
    font-size: 13px;
    max-height: 320px;
    overflow: auto;
  }
  li {
    display: flex;
    gap: 6px;
    align-items: center;
    padding: 1px 0;
  }
  .tag {
    font-weight: 600;
    min-width: 5em;
  }
  .desc {
    flex: 1;
    color: var(--text-3);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  li button {
    padding: 0 6px;
    font-size: 12px;
  }
  .unreached {
    color: var(--warn);
  }
  .warn {
    color: var(--warn);
    font-style: normal;
  }
  .x {
    border: none;
    background: none;
    color: var(--error);
  }
  .hint {
    font-size: 12px;
    color: var(--text-3);
    margin: 0;
  }
  .addresses {
    display: flex;
    flex-direction: column;
    gap: 6px;
  }
  table.addr td {
    padding: 2px 4px;
  }
  table.addr input:not([type="checkbox"]) {
    width: 100%;
    min-width: 6em;
    box-sizing: border-box;
  }
  /* Its name first and bold, its tag after it faint (v0.9 E672: its tag led before). */
  table.addr .name {
    font-weight: 600;
  }
  table.addr .tag {
    color: var(--text-3);
    white-space: nowrap;
  }
  table.addr .desc {
    color: var(--text-3);
  }
  .said {
    margin: 0;
    font-size: 12px;
  }
  .said.error {
    color: var(--error);
  }
  .said.warning {
    color: var(--warn);
  }
  label.tick {
    flex-direction: row;
    align-items: center;
    gap: 6px;
  }
  /* A set opened in the address table (v0.8 E299): its fields in one row, then its devices. */
  .setgrid {
    display: flex;
    flex-wrap: wrap;
    gap: 4px 10px;
    align-items: end;
    padding: 4px 0;
  }
  .setgrid label {
    font-size: 11px;
    color: var(--text-3);
  }
  .setgrid input {
    display: block;
    width: 8em;
  }
  .setgrid input[type="number"] {
    width: 5em;
  }
  .setgrid .wide input {
    width: 16em;
  }
  /* A set's tags by ranges (v0.9 E671): its box wide enough for a range or two, Ranges… beside it. */
  .tagsline {
    display: flex;
    gap: 6px;
    align-items: center;
  }
  .setgrid input.settags {
    width: 18em;
  }
  .setgrid .itstags {
    font-size: 12px;
    color: var(--text-2);
    align-self: center;
  }
  .setgrid .itstags .lbl {
    font-size: 11px;
    color: var(--text-3);
  }
  .taken {
    color: var(--warn);
  }
  .netbtns {
    display: flex;
    gap: 6px;
  }
  tr.group td {
    background: var(--raised);
    font-size: 12px;
  }
  button.fold {
    border: none;
    background: none;
    padding: 0 4px 0 0;
    color: var(--text-2);
  }
  /* A set's tags (v0.8 E329): Counted or Named, a two-way switch. */
  .tagsmode .lbl {
    display: block;
    font-size: 11px;
    color: var(--text-3);
  }
  .seg {
    display: flex;
  }
  .seg button {
    border-radius: 0;
    padding: 2px 8px;
    font-size: 12px;
  }
  .seg button:first-child {
    border-radius: 4px 0 0 4px;
  }
  .seg button:last-child {
    border-radius: 0 4px 4px 0;
    border-left: none;
  }
  .seg button.on {
    background: var(--fill);
    color: var(--on-fill);
  }
  .paste {
    display: flex;
    gap: 6px;
    align-items: flex-end;
    padding-bottom: 4px;
  }
  .paste textarea {
    flex: 1;
    max-width: 30em;
    font-size: 12px;
  }
  td.rowbtns {
    white-space: nowrap;
  }
  td.rowbtns button {
    padding: 0 5px;
    font-size: 11px;
  }
  table.addr input.nametag {
    min-width: 8em;
    font-weight: 600;
  }
</style>
