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
  import { EQUIPMENT_KINDS, NET_PORT_KINDS, addEquipment, addEquipmentPorts, equipmentLabel, equipmentOf, moveEquipmentPort, portsText, removeEquipmentPort, setEquipmentKind, updateEquipmentPort } from "../../core/equipment";
  import { FIBRE_CONNECTORS, type EquipmentKind, type FibreConnector, type NetPortKind } from "../../core/model";
  import { deleteNetwork, devicesOn, kindsFor, protocolsFor, networkData, networkOrder, networkDiagram, offeredFor, onNetworkList, orderNetwork, putOnNetwork, setGroupPlaces, updateNetwork, wiredOn, netOf, isNetSwitch } from "../../core/network";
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
  import MenuButton from "./MenuButton.svelte";
  import { leftSaid, markOf, plantFlags, type Mark } from "../checkdots";
  import ProtocolSelect from "./ProtocolSelect.svelte";
  import { addressChecks, addressOf, fieldProblem, fillDown, networkFields, networkMembers, protocolFields, setAddress, setNetworkAddressing, setNetworkSetting, settingsText } from "../../core/addresses";
  import { addNetSet, addNetSetName, countedField, devicesOfSets, moveNetSetName, netSetDevices, pasteNetSetNames, removeNetSet, removeNetSetName, setAddresses, setDeviceNames, setNetSetAddress, setNetSetTags, setTags, updateNetSet, updateNetSetName } from "../../core/runs";
  import type { NetSet, PlantItem } from "../../core/model";

  let { editor, listActions, pageActions }: { editor: Editor; listActions?: Snippet; pageActions?: Snippet } = $props();

  // Network equipment (v0.8 E324): made and kept here.
  const equipment = $derived(equipmentOf(editor.project));
  let equipPick: string | null = $state(null);
  const eqPick = $derived(equipment.find((q) => q.id === equipPick));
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
  /** Its devices, each by its port, its port's owner first, with their addresses (v0.7 E22). */
  const members = $derived(net ? networkMembers(editor.project, net) : []);
  const fields = $derived(net ? { ...protocolFields(net.protocol), network: networkFields(net) } : { network: [], device: [] });
  /** *Addresses by others* (v0.8 E305): an empty address cell says so, greyed; one typed is kept and shown. */
  const hintOf = (f: { usual?: string; kind: string; max?: number; min?: number }) => (net?.byOthers ? "by others" : (f.usual ?? (f.kind === "int" && f.max ? `${f.min ?? 0} to ${f.max}` : "")));
  /** Rows picked for Fill down: a plant's id, or a run's device's key (v0.8 E295). */
  let picked: string[] = $state([]);
  /** A network's sets' devices (v0.8 E295, E299), set by set; and which sets are open in the table (folded to start). */
  const runDevs = $derived(net ? netSetDevices(editor.project, net) : []);
  let opened: string[] = $state([]);
  /** The set whose *Paste a column…* box is open (v0.8 E329), and what's in it. */
  let pasting: string | null = $state(null);
  let pasteText = $state("");
  const counted = $derived(net ? countedField(net.protocol) : undefined);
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
  const allKeys = $derived([...members.map((m) => m.item.id), ...runDevs.map((d) => d.key)]);
  /** What Check says of this network's addresses. */
  const said = $derived(
    net
      ? addressChecks(editor.project, (it) => editor.project.devices?.find((d) => d.id === it.device)?.comms).filter(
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
          { key: "protocol", label: "Protocol", hint: net.kind === "lan" ? "those that run on a LAN" : "those that run on a bus", answer: net.protocol },
          { key: "port", label: "Port", hint: "the port it leaves from", answer: portName(net) || undefined },
          ...fields.network.map((f) => ({
            key: `f:${f.key}`,
            label: f.label,
            hint: f.kind === "pick" ? (f.options ?? []).join(", ") : (f.usual ?? ""),
            answer: net.settings?.[f.key] || undefined,
            ...(fieldProblem(f, net.settings?.[f.key] ?? "") ? { flag: { level: "warning" as const, text: fieldProblem(f, net.settings?.[f.key] ?? "")! } } : {}),
          })),
          { key: "addresses", label: "Addresses", hint: "ours, or by others; used elsewhere", answer: [net.byOthers ? "By others" : "Ours", net.sitsOn ? "the controller sits on it" : "", net.usedElsewhere ? `used elsewhere ${net.usedElsewhere}` : ""].filter(Boolean).join(" · ") },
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
  /** A network's Check dot (v0.8 E348): what Check says of its addresses, as *Devices on it* lists it. */
  function netFlag(id: string): { level: "error" | "warning"; n: number; said: string } | undefined {
    const n = nets.find((x) => x.id === id);
    if (!n) return undefined;
    const on = networkMembers(editor.project, n);
    const fs = addressChecks(editor.project, (it) => editor.project.devices?.find((d) => d.id === it.device)?.comms).filter(
      (f) => f.level !== "info" && (f.message.includes(n.name) || f.plant.some((pid) => on.some((m) => m.item.id === pid))),
    );
    // Its devices' own Check findings too (v0.9 E63), so a warning on one is followed down from the network's row.
    const theirs = editor.findings.filter((f) => f.level !== "info" && !!f.design?.plant && on.some((m) => m.item.id === f.design!.plant));
    const all = [...fs, ...theirs];
    return all.length ? { level: all.some((f) => f.level === "error") ? "error" : "warning", n: all.length, said: all.map((f) => f.message).join("\n") } : undefined;
  }
  /**
   * A network's steps still to set (v0.9 E326), as its fly-out's Steps count them: its port, and its protocol's settings
   * with nothing in them. Its row's mark is their count, in Check's colour, or *!* where Check is all that's left.
   */
  function netLeft(n: (typeof nets)[number]): string[] {
    return [...(portName(n) ? [] : ["Port"]), ...networkFields(n).filter((f) => !n.settings?.[f.key]).map((f) => f.label)];
  }
  function netMark(n: (typeof nets)[number]): Mark | undefined {
    const left = netLeft(n);
    const f = netFlag(n.id);
    return markOf(left.length, left.length ? [leftSaid(left)] : [], f ? { level: f.level, said: f.said } : undefined);
  }
  /** Network equipment's mark (v0.9 E326), as a part's in Parts: *1*, amber, with no device yet; Check's finding in its colour. */
  function equipMark(q: PlantItem): Mark | undefined {
    const f = flags.get(q.id);
    return markOf(q.device ? 0 : 1, q.device ? [] : ["No device yet: pick one in its Set up"], f ? { level: f.level, said: f.said } : undefined);
  }
  /** Its port, as its head says it: the port's owner and group. */
  function portName(n: { port?: { plant: string; group: string } }): string {
    const o = n.port ? editor.project.plant.find((x) => x.id === n.port!.plant) : undefined;
    return o && n.port ? `${plantLabel(o)} ${n.port.group}` : "";
  }
  /** How many of its devices have an address (its head's *n of m addressed*). */
  const addressed = $derived(net ? members.filter((m) => !m.host && !m.switch && Object.values(addressOf(m.item, net.id)).some((v) => !!v)).length : 0);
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
  let gridFilter: "" | "drawing" | "design" | "check" = $state("");
  /** Its grid's networks opened (v0.9 E469, P24): each folded as the grid opens. */
  const gridOpen = new Opened();
  const gridCounts = $derived(netGrid ? netCounts(editor.project) : { drawing: 0, design: 0, check: 0 });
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
        items={EQUIPMENT_KINDS.map((k) => ({ key: k.value, label: k.label }))}
        onpick={(k) => { let id = ""; editor.apply((p) => void (id = addEquipment(p, k as EquipmentKind).id)); if (id) ((equipPick = id), (setUp = true), setGrid(false)); }} />
      <button onclick={duplicateFromHead} title="Copies of the picked devices, their tags and addresses counting on (Ctrl+D in the grid)">Duplicate ×n…</button>
      <span class="grow"></span>
      {@render viewSwitch()}
      <button class="small" disabled={!nets.length} onclick={() => gridOpen.all(nets.map((n) => n.id), !allFolded)} title="Fold every network away, or open them all again">{allFolded ? "Expand all" : "Collapse all"}</button>
    </div>
    <div class="chiprow" role="group" aria-label="Show">
      <input type="search" class="gfind" placeholder="Find a device or address…" bind:value={gridQ} aria-label="Find a device or address" />
      <button class="lchip" class:on={gridFilter === ""} onclick={() => (gridFilter = "")}>All</button>
      <button class="lchip" class:on={gridFilter === "drawing"} onclick={() => (gridFilter = "drawing")} title="On their network by the drawing's wiring">From the drawing {gridCounts.drawing}</button>
      <button class="lchip" class:on={gridFilter === "design"} onclick={() => (gridFilter = "design")} title="On their network in Design only, not wired yet">Design only {gridCounts.design}</button>
      <button class="lchip" class:on={gridFilter === "check"} onclick={() => (gridFilter = "check")} title="An address clashing or not right">Check {gridCounts.check}</button>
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
        items={EQUIPMENT_KINDS.map((k) => ({ key: k.value, label: k.label }))}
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
        <span class="grow"></span><button class="small" onclick={() => listOpen.all(["nets", "equipment"], !listOpen.allFolded(["nets", "equipment"]))} title="Open both headings, or fold them away">{listOpen.allFolded(["nets", "equipment"]) ? "Expand all" : "Collapse all"}</button>
      </div>
      <!-- Its headings fold as every list's (v0.9 E307, R54's P3 and P16): a click anywhere on one, lit on hover. -->
      <div class="ghead" role="button" tabindex="-1" aria-expanded={!listOpen.folded("nets")} title={listOpen.folded("nets") ? "Show them" : "Fold it away"} onclick={onHead(() => foldList("nets"))} onkeydown={() => {}}><span class="fold" aria-hidden="true">{listOpen.folded("nets") ? "▸" : "▾"}</span> Networks · {nets.length}</div>
      {#each listOpen.folded("nets") ? [] : nets.filter((x) => !onlyCheck || netFlag(x.id)) as n (n.id)}
        {@const nf = netMark(n)}
        <div class="row" class:picked={!eqPick && n.id === net?.id} role="button" tabindex="-1" onclick={() => ((editor.networkPick = n.id), (equipPick = null))} onkeydown={() => {}}>
          <strong>{n.name}</strong>
          <span class="dim n" title="Its plant and its sets' devices">{plural(devicesOn(editor.project, n.id).length + netSetDevices(editor.project, n).length, "device")}</span>
          <span class="dim">{[n.protocol, n.kind === "lan" ? "LAN" : "Bus", portName(n)].filter(Boolean).join(" · ")}</span>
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
        <!-- A network's page (v0.8 E348): its head, the picture, then Devices on it, each row with its address. -->
        <div class="phead">
          <span class="pt-tile"><Icon name="network" size={18} /></span>
          <div class="pt-ptitle">
            <strong class="tag">{net.name}</strong>
            <span class="pt-sub">{[net.protocol, net.kind === "lan" ? "LAN" : "Bus", portName(net), settingsText(net), net.byOthers ? "addresses by others" : `${addressed} of ${members.filter((m) => !m.host && !m.switch).length} addressed`].filter(Boolean).join(" · ")}</span>
          </div>
          <span class="grow"></span>
          <!-- Its page's own (v0.8 E348): Place as sheet, Export PDF. -->
          {#if pageActions}{@render pageActions()}{/if}
          <button class="icon" class:active={setUp} onclick={() => (setUp = !setUp)} title="Set up: its protocol, kind, port, settings, devices and sets"><Icon name="setup" /></button>
        </div>
      {:else if pageActions}
        <div class="phead"><span class="grow"></span>{@render pageActions()}</div>
      {/if}
      <!-- Interface, not sheet (v0.8 E275): its lines and text in the theme's text on its panel. *Place as sheet* still makes ink on paper.
           The picked network's prims in the accent (v0.8 E326). -->
      <!-- The diagram a titled card (v0.9 E57, P6): its icon, title, how many networks and its ?; placed and exported from
           Design's bar (E42). -->
      <div class="pt-card diagram">
        <div class="pt-chead"><span class="pt-tile sm"><Icon name="network" size={14} /></span><strong>Diagram</strong><span class="dim">{nets.length} {nets.length === 1 ? "network" : "networks"}</span>
          <span class="q" title="Every network as the network sheet draws it, the picked network or equipment in the accent; click a box or a network's line to pick it. The wheel over it zooms in and out round the pointer, its scrollbars moving round it. Place as sheet and Export PDF are on Design's bar">?</span></div>
        <div class="picture" use:wheelZoom>
          <svg viewBox="-2 -2 {diagram.w + 4} {diagram.h + 4}" style:aspect-ratio="{diagram.w + 4} / {diagram.h + 4}" style:width="{zoom * 100}%" style:max-width="{980 * zoom}px" style="--prim-ink: var(--text); --paper: var(--raised)">
            <Prims prims={diagram.prims} pick={eqPick ? undefined : net?.id} pickOf={eqPick ? eqPick.id : undefined} onpick={diagramPick} canPick={diagramCanPick} />
          </svg>
        </div>
      </div>
      {#if eqPick}
        {@const q = eqPick}
        <!-- Its ports, a card under the diagram as Devices on it is, edited in place (v0.9 E54, turning R49 round in part: no fly-out for them): a row a port, its
             kind, name, a fibre's connector or an Ethernet port's *Powers it*, ✕; *Add* at its foot. -->
        <div class="pt-card ports">
          <div class="pt-chead"><span class="pt-tile sm"><Icon name="network" size={14} /></span><strong>Ports</strong><span class="dim">{(q.ports ?? []).length}</span>
            <span class="q" title="Its ports, as a module's terminals are named: drag a row by its handle to reorder; PoE on one Ethernet port at most">?</span></div>
          <div class="pbody">
            {#if !q.ports?.length}<p class="hint">No ports yet: add them below.</p>{/if}
            <!-- A row a port (E324): its kind and its name, as a module's terminal is named; dragged by its handle (E303). -->
            {#each q.ports ?? [] as port, i (port.key)}
              <div class="portrow" role="listitem" class:over={dragPort && dragPort !== port.key}
                ondragover={(e) => { if (dragPort) e.preventDefault(); }}
                ondrop={(e) => { e.preventDefault(); const d = dragPort; dragPort = undefined; if (d && d !== port.key) editor.apply((p) => moveEquipmentPort(p, q.id, d, i)); }}>
                <span class="grip" role="button" tabindex="-1" title="Drag to reorder" draggable="true" ondragstart={(e) => { dragPort = port.key; e.dataTransfer?.setData("text/plain", "port"); }} ondragend={() => (dragPort = undefined)}>⋮⋮</span>
                <select value={port.kind} onchange={(e) => editor.apply((p) => updateEquipmentPort(p, q.id, port.key, { kind: e.currentTarget.value as NetPortKind }))}>
                  {#each NET_PORT_KINDS as k (k.value)}<option value={k.value}>{k.label}</option>{/each}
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
                <button class="x" title="Remove the port" onclick={() => editor.apply((p) => removeEquipmentPort(p, q.id, port.key))}>✕</button>
              </div>
            {/each}
            <div class="portadd">
              <input type="number" min="1" max="48" bind:value={addCount} aria-label="How many" />
              <span>×</span>
              <select bind:value={addKind} aria-label="Kind of port">
                {#each NET_PORT_KINDS as k (k.value)}<option value={k.value}>{k.label}</option>{/each}
              </select>
              <button onclick={() => editor.apply((p) => void addEquipmentPorts(p, q.id, addKind, addCount))}>Add</button>
            </div>

          </div>
        </div>
      {/if}
      {#if net && !eqPick}
        <!-- Devices on it and their addresses (v0.7 E22), a card under the picture (v0.8 E348; E327's fold went); it fits
             its rows, with a least height (v0.9 E51). -->
        <div class="pt-card fits">
          <div class="pt-chead">
            <span class="pt-tile sm"><Icon name="points" size={14} /></span>
            <strong>Devices on it</strong><span class="dim">{devSaid}{order.drawn ? ", in order from the drawing" : net.kind === "bus" ? ", along the bus" : ""}</span>
            <span class="q" title="Its devices in order, its port's owner first, each with its address; its sets as rows that open. The one place they're put on, ordered and taken off (v0.9 E321)">?</span>
            <span class="grow"></span>
            <!-- The card's own actions at its right (v0.9 E321, P6): put a device on it, add a set. -->
            <MenuButton
              label="Put a device on it…"
              title={candidates.length ? "Plant or equipment that can go on it, by its description" : "Nothing in the plant list can go on it: plant with a port this network can take"}
              disabled={!candidates.length}
              items={candidates.map((c) => ({ key: c.id, label: c.description || plantLabel(c), sub: c.description && !plantLabel(c).endsWith("?") ? plantLabel(c) : undefined }))}
              onpick={(id) => editor.apply((p) => putOnNetwork(p, [id], net.id))} />
            <button title="Many field devices of one kind on it, tagged and addressed counting on, with no plant made for each" onclick={newSet}>+ Set</button>
          </div>
          <div class="addresses">
            {#if net.byOthers}
              <p class="hint">Addresses by others: none is asked for here.</p>
            {:else}
              <p class="hint">Its devices in order, its port's owner first. {#if order.drawn}Its port is wired, so its devices and their order come from the drawing: followed from the port to each device's {net.kind === "lan" ? "Ethernet or serial" : "serial"} port and on.{:else}Drag a row by its handle to reorder; ✕ takes it off.{/if} Type an address; tick rows and <strong>Fill down</strong> a column to count on from the first.</p>
            {/if}
            <datalist id="set-names">{#each setNames as n (n)}<option value={n}></option>{/each}</datalist>
            {#if members.length || net.sets?.length}
              <table class="addr">
                <thead>
                  <tr>
                    <th class="gripcol" aria-label="Order"></th>
                    <th><input type="checkbox" title="Pick them all" checked={picked.length === allKeys.length} onchange={(e) => (picked = e.currentTarget.checked ? [...allKeys] : [])} /></th>
                    <th>Device</th><th>Description</th><th>Port</th>
                    {#each fields.device as f (f.key)}
                      <th>
                        {f.label}
                        {#if f.kind !== "text" || f.key === "address"}
                          <button class="fill" disabled={picked.length < 2} title="Count on from the first picked row's {f.label.toLowerCase()} down the rest picked" onclick={() => editor.apply((p) => fillDown(p, net.id, picked, f.key))}>Fill down</button>
                        {/if}
                      </th>
                    {/each}
                    <th class="xcol" aria-label="Take off"></th>
                  </tr>
                </thead>
                <tbody>
                  {#each rows as row (row.kind === "m" ? row.m.item.id + row.m.port : row.set.id)}
                    {#if row.kind === "m"}
                    {@const m = row.m}
                    {@const a = addressOf(m.item, net.id)}
                    {@const key = m.host ? "owner" : `d:${m.item.id}`}
                    <tr class:dragged={dragRow === key} class:over={!!dragRow && dragRow !== key} class:picked={!m.host && editor.networkRow === m.item.id} use:dropZone={() => key}>
                      <td class="gripcol">{#if canOrder && !m.host}<span class="grip" role="button" tabindex="-1" title="Drag to reorder" draggable="true" ondragstart={(e) => { dragRow = key; e.dataTransfer?.setData("text/plain", key); }} ondragend={() => (dragRow = undefined)}>⋮⋮</span>{/if}</td>
                      <td><input type="checkbox" checked={picked.includes(m.item.id)} onchange={(e) => (picked = e.currentTarget.checked ? [...picked, m.item.id] : picked.filter((x) => x !== m.item.id))} /></td>
                      <td class="tag">{plantLabel(m.item)}</td>
                      <td class="desc">{m.item.description}{m.host ? " (its port's owner)" : m.switch ? " (a network switch)" : ""}{#if !m.host && m.by}{" "}<span class="by" class:design={m.by === "design"} title={m.by === "drawing" ? "The wiring puts it on this network: it's on it in Design by itself" : "Put on it in Design; it isn't wired on it yet"}>{m.by === "drawing" ? "from the drawing" : "in Design only"}</span>{/if}</td>
                      <td>{m.port || "–"}</td>
                      {#each fields.device as f (f.key)}
                        {@const v = a[f.key] ?? ""}
                        {#if m.host && fields.masterHasNone}
                          <td class="master" title="The bus's master: it has no address of its own">master</td>
                        {:else if m.switch && f.kind !== "ip"}
                          <!-- A switch (v0.8 E293): its IP can be typed, nothing else is its. -->
                          <td class="master" title="A network switch: it has no {f.label.toLowerCase()}">–</td>
                        {:else if m.switch}
                          <td><input class:bad={!!fieldProblem(f, v)} title={fieldProblem(f, v) ?? "A network switch: its IP can be typed, and isn't asked for (an unmanaged switch has none)"} value={v} placeholder="none" onchange={(e) => editor.apply((p) => setAddress(p, m.item.id, net.id, f.key, e.currentTarget.value))} /></td>
                        {:else}
                        <td><input class:bad={!!fieldProblem(f, v)} class:others={net.byOthers && !v} title={fieldProblem(f, v) ?? ""} value={v} placeholder={hintOf(f)} onchange={(e) => editor.apply((p) => setAddress(p, m.item.id, net.id, f.key, e.currentTarget.value))} /></td>
                        {/if}
                      {/each}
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
                    {@const addr = setAddresses(net, set)}
                    {@const devs = runDevs.filter((d) => d.set.id === set.id)}
                    <!-- A click anywhere on it folds it (v0.9 E307); its box and its arrow do their own. -->
                    {@const skey = `s:${set.id}`}
                    <tr class="group" class:dragged={dragRow === skey} class:over={!!dragRow && dragRow !== skey} use:dropZone={() => skey} use:foldOnClick={() => (opened = open ? opened.filter((x) => x !== set.id) : [...opened, set.id])}>
                      <td class="gripcol">{#if canOrder}<span class="grip" role="button" tabindex="-1" title="Drag to reorder" draggable="true" onclick={(e) => e.stopPropagation()} onkeydown={() => {}} ondragstart={(e) => { dragRow = skey; e.dataTransfer?.setData("text/plain", skey); }} ondragend={() => (dragRow = undefined)}>⋮⋮</span>{/if}</td>
                      <td><input type="checkbox" title="Pick the set" checked={devs.every((d) => picked.includes(d.key))} onchange={(e) => (picked = e.currentTarget.checked ? [...new Set([...picked, ...devs.map((d) => d.key)])] : picked.filter((k) => !devs.some((d) => d.key === k)))} /></td>
                      <td colspan={3 + fields.device.length}>
                        <button class="fold" title={open ? "Fold the set" : "Open the set: its fields and its devices"} onclick={() => (opened = open ? opened.filter((x) => x !== set.id) : [...opened, set.id])}>{open ? "▾" : "▸"}</button>
                        <strong>{setTags(set)}</strong> · {set.count}{set.device ? ` · ${set.device}` : ""}{addr ? ` · ${addr}` : ""}{set.description ? ` · ${set.description}` : ""}
                      </td>
                      <td class="xcol"><button class="x" title="Remove the set" onclick={() => editor.apply((p) => removeNetSet(p, net.id, set.id))}>✕</button></td>
                    </tr>
                    {#if open}
                      <tr class="inrun setedit">
                        <td colspan="2"></td>
                        <td colspan={3 + fields.device.length}>
                          <div class="setgrid">
                            <label>Device <input value={set.device} list="set-names" placeholder="e.g. VAV controller" title="What it is, typed: the diagram, its block and this table call it this" onchange={(e) => editor.apply((p) => updateNetSet(p, net.id, set.id, { device: e.currentTarget.value }))} /></label>
                            <label>How many <input type="number" min="1" value={set.count} disabled={!!set.names} title={set.names ? "Its list's length" : ""} onchange={(e) => editor.apply((p) => updateNetSet(p, net.id, set.id, { count: Number(e.currentTarget.value) }))} /></label>
                            <!-- Its tags (v0.8 E329): counted on from the first, or named one by one in the rows under it. -->
                            <div class="tagsmode" role="group" aria-label="Tags">
                              <span class="lbl">Tags</span>
                              <div class="seg">
                                <button class:on={!set.names} aria-pressed={!set.names} title="Counted on from Tags from" onclick={() => editor.apply((p) => setNetSetTags(p, net.id, set.id, false))}>Counted</button>
                                <button class:on={!!set.names} aria-pressed={!!set.names} title="A tag typed for each device, a row each" onclick={() => editor.apply((p) => setNetSetTags(p, net.id, set.id, true))}>Named</button>
                              </div>
                            </div>
                            {#if !set.names}
                              <label>Tags from <input value={set.tagFrom} oninput={asTag} title="Counted on in its last digits: {setTags(set)}" onchange={(e) => editor.apply((p) => updateNetSet(p, net.id, set.id, { tagFrom: e.currentTarget.value }))} /></label>
                            {/if}
                            <label>First address <input value={set.firstAddress ?? ""} placeholder={counted?.label ?? ""} title="Its {counted?.label.toLowerCase() ?? "address"}, counted on by Step" onchange={(e) => editor.apply((p) => updateNetSet(p, net.id, set.id, { firstAddress: e.currentTarget.value }))} /></label>
                            <label>Step <input type="number" min="1" value={set.step ?? 1} onchange={(e) => editor.apply((p) => updateNetSet(p, net.id, set.id, { step: Number(e.currentTarget.value) }))} /></label>
                            <label class="wide">Description <input value={set.description ?? ""} onchange={(e) => editor.apply((p) => updateNetSet(p, net.id, set.id, { description: e.currentTarget.value }))} /></label>
                            </div>
                            <!-- *List each on its block* is the block's now, in its Properties in Draft (v0.8 E337). -->
                            {#if set.names}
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
                          <td><input type="checkbox" checked={picked.includes(d.key)} onchange={(e) => (picked = e.currentTarget.checked ? [...picked, d.key] : picked.filter((x) => x !== d.key))} /></td>
                          {#if set.names}
                            <!-- A named set's row (v0.8 E329): its tag typed, moved and removed here. -->
                            <td class="tag"><input class="nametag" value={d.tag} aria-label="Tag" oninput={asTag} onchange={(e) => editor.apply((p) => updateNetSetName(p, net.id, set.id, d.index, { tag: e.currentTarget.value }))} /></td>
                            <td class="desc">{d.description}</td>
                            <td class="rowbtns">
                              <button disabled={d.index === 0} title="Earlier" onclick={() => editor.apply((p) => moveNetSetName(p, net.id, set.id, d.index, -1))}>↑</button>
                              <button disabled={d.index === set.names.length - 1} title="Later" onclick={() => editor.apply((p) => moveNetSetName(p, net.id, set.id, d.index, 1))}>↓</button>
                              <button class="x" disabled={set.names.length === 1} title="Remove the row" onclick={() => editor.apply((p) => removeNetSetName(p, net.id, set.id, d.index))}>✕</button>
                            </td>
                          {:else}
                            <td class="tag">{d.tag}</td>
                            <td class="desc">{d.description}</td>
                            <td>–</td>
                          {/if}
                          {#each fields.device as f (f.key)}
                            {@const v = d.address[f.key] ?? ""}
                            <td><input class:bad={!!fieldProblem(f, v)} class:others={net.byOthers && !v} class:typed={d.typed.includes(f.key)} title={fieldProblem(f, v) ?? (d.typed.includes(f.key) ? "Typed over on this one" : f.key === counted?.key ? "Counted on from the set's first address" : "")} value={v} placeholder={hintOf(f)} onchange={(e) => editor.apply((p) => setNetSetAddress(p, net.id, d.key, f.key, e.currentTarget.value))} /></td>
                          {/each}
                          <td></td>
                        </tr>
                      {/each}
                    {/if}
                    {/if}
                  {/each}
                </tbody>
              </table>
              {#each said as f, i (i)}<p class="said {f.level}">{f.level === "error" ? "✕" : "⚠"} {f.message}</p>{/each}
              {#if net.usedElsewhere}<p class="hint">Used elsewhere on the job: {net.usedElsewhere}</p>{/if}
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
      <Flyout title="Network: {net.name}" hint="{[net.protocol, net.kind === 'lan' ? 'LAN' : 'Bus', portName(net)].filter(Boolean).join(' · ')} · Esc closes it" icon="network" onclose={() => (setUp = false)} done remove={{ label: "Delete network", run: () => { if (confirm(`Delete ${net.name}? Its devices stay, on no network.`)) editor.apply((p) => deleteNetwork(p, net.id)); } }}>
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
        {#each EQUIPMENT_KINDS as kind (kind.value)}<button class="pt-chip" class:on={q.equipment === kind.value} onclick={(e) => (editor.apply((p) => setEquipmentKind(p, q.id, kind.value)), stepPicked(e))}>{kind.label}</button>{/each}
      </div>
    {:else if k === "device"}
      <select value={q.device ?? ""} aria-label="Device" title="Its make, model and size: the panel and the bill of materials read it" onchange={(e) => { const v = e.currentTarget.value; editor.apply((p) => setDevices(p, [`plant:${q.id}`], v || null)); if (v) stepPicked(e); }}>
        <option value="">None yet</option>
        {#each eqDevices as d (d.id)}<option value={d.id}>{d.name}</option>{/each}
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
      <ProtocolSelect value={net.protocol} only={protocolsFor(net.kind)} onchange={(v, e) => (editor.apply((p) => updateNetwork(p, net.id, { protocol: v })), v && e && stepPicked(e))} />
    {:else if k === "kind"}
      <!-- A LAN or a bus (v0.8 E293), asked first (v0.9 E309): a LAN is drawn as it's wired, through any network switch it
           passes. Changed to one its protocol doesn't run on, the protocol is cleared and its step opens. -->
      <div class="pt-chips">
        <button class="pt-chip" class:on={net.kind === "lan"} onclick={(e) => (kindTo(net.id, "lan"), stepPicked(e))}>LAN</button>
        <button class="pt-chip" class:on={net.kind === "bus"} onclick={(e) => (kindTo(net.id, "bus"), stepPicked(e))}>Bus</button>
      </div>
      {#if net.protocol && kindsFor(net.protocol).length === 1}<p class="hint">{net.protocol} runs only on a {net.kind === "lan" ? "LAN" : "bus"}: changing the kind clears it, to pick one that runs on the other.</p>{/if}
    {:else if k === "port"}
          <label>
            <select value={net.port ? `${net.port.plant}|${net.port.group}` : ""} onchange={(e) => { const v = e.currentTarget.value; const [plant, group] = v.split("|"); editor.apply((p) => updateNetwork(p, net.id, { port: v ? { plant: plant!, group: group! } : null })); stepPicked(e); }}
              title={net.kind === "lan" ? "The switch's (or a device's) ports it's on: a group of Ethernet ports, or of terminals marked as a serial port, in Terminals…" : "The controller's (or a device's) serial port it's on: a group of terminals marked as a serial port in Terminals…"}>
              <option value="">Not set</option>
              <!-- A LAN can be on a group of Ethernet ports, a switch's (v0.6 E48). By the item (v0.9 E290), grouped by device,
                   each reading its description first: *Media Converter 2 · COM A*. -->
              {#each editor.project.plant.map((it) => ({ it, gs: [...new Set([...portGroups(it), ...(net.kind === "lan" ? ethernetGroups(it) : [])])] })).filter((x) => x.gs.length) as o (o.it.id)}
                <optgroup label={named(o.it)}>
                  {#each o.gs as g (g)}<option value="{o.it.id}|{g}">{o.it.description || plantLabel(o.it)} · {g}</option>{/each}
                </optgroup>
              {/each}
            </select>
          </label>
    {:else if k.startsWith("f:")}
      {@const f = fields.network.find((x) => `f:${x.key}` === k)}
      {#if f}
        {@const v = net.settings?.[f.key] ?? ""}
        {#if f.kind === "pick"}
          <div class="pt-chips">
            {#each f.options ?? [] as o (o)}<button class="pt-chip" class:on={v === o} onclick={(e) => (editor.apply((p) => setNetworkSetting(p, net.id, f.key, o)), stepPicked(e))}>{o}</button>{/each}
            <button class="pt-chip" class:on={!v} onclick={(e) => (editor.apply((p) => setNetworkSetting(p, net.id, f.key, "")), stepPicked(e))}>Not set</button>
          </div>
        {:else}
          <input class:bad={!!fieldProblem(f, v)} title={fieldProblem(f, v) ?? ""} value={v} placeholder={f.usual ?? (f.kind === "subnet" ? "e.g. 192.168.10.0/24" : f.kind === "ip" ? "e.g. 192.168.10.1" : "")} onchange={(e) => editor.apply((p) => setNetworkSetting(p, net.id, f.key, e.currentTarget.value))} />
        {/if}
      {/if}
    {:else if k === "addresses"}
          <label class="tick"><input type="checkbox" checked={net.byOthers === true} onchange={(e) => editor.apply((p) => setNetworkAddressing(p, net.id, { byOthers: e.currentTarget.checked }))} /> Addresses by others</label>
          <!-- The network the controller sits on (v0.8 E323): drawn above it on the diagram; one network at most. -->
          <label class="tick" title="Drawn above the controller on the diagram, the controller hanging from it, dashed where its addresses are by others. One network at most"><input type="checkbox" checked={net.sitsOn === true} onchange={(e) => editor.apply((p) => updateNetwork(p, net.id, { sitsOn: e.currentTarget.checked }))} /> The controller sits on this</label>
          {#if net.sitsOn}
            <label title="Typed: nothing past this network is drawn">Beyond it <input value={net.beyond ?? ""} placeholder="e.g. to the site WAN, by others" onchange={(e) => editor.apply((p) => updateNetwork(p, net.id, { beyond: e.currentTarget.value }))} /></label>
          {/if}
          <label title="On the job's other panels: a list or ranges, which Check treats as taken">Addresses used elsewhere
            <input value={net.usedElsewhere ?? ""} placeholder="e.g. 192.168.10.1 to .20, 10000 to 10020" onchange={(e) => editor.apply((p) => setNetworkAddressing(p, net.id, { usedElsewhere: e.currentTarget.value }))} />
          </label>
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
  input.others::placeholder {
    color: var(--text-3);
    font-style: italic;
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
  table.addr .tag {
    font-weight: 600;
    white-space: nowrap;
  }
  table.addr .desc {
    color: var(--text-3);
  }
  button.fill {
    margin-left: 4px;
    padding: 0 5px;
    font-size: 11px;
  }
  td.master {
    color: var(--text-3);
    font-style: italic;
  }
  input.bad {
    color: var(--error);
    border-color: var(--error);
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
  input.typed {
    font-style: italic;
    font-weight: 600;
  }
</style>
