<script lang="ts" module>
  /** What's picked on the concept (v0.9 E652): a network, a piece of equipment, a device on a network, a set, or the controller. */
  export type NetPick = { kind: "net"; id: string } | { kind: "equip"; id: string } | { kind: "dev"; id: string; net: string } | { kind: "set"; id: string; net: string } | { kind: "ctrl" };
</script>

<script lang="ts">
  /**
   * *Properties* (v0.9 E652, as on the network board): the picked thing's property grid, in a window, its categories
   * open (R54's P24), growing to its rows; what's still to set marked. Each change one undo. A port's role is said in
   * words against each interface (v0.9 E677 A), with no role to set; which ports can be bridged, the mosts a ring and a
   * chain take, a ring closed back and a set's *Wired as* (E677 B). No address or setting (R58).
   */
  import type { Editor } from "../editor.svelte";
  import type { GridOption, GridRow } from "../../core/grid";
  import { NET_PORT_KINDS, PROTOCOLS, type NetPortKind, type NetSet, type Network, type PlantItem } from "../../core/model";
  import PropGrid from "./PropGrid.svelte";
  import { interfaceName, netName, netOf, portDrawn, portShown, protocolsFor, setLeavesFrom, updateNetwork, wiredOn } from "../../core/network";
  import { EQUIPMENT_KINDS, deviceFits, deviceOfItem, kindShown, portsText, takesDevicePorts } from "../../core/equipment";
  import { OpError, ethernetGroups, plantLabel, portGroups, setDevices, updatePlant } from "../../core/ops";
  import { bridgeable, busCounts, busLoads, chainMostOf, controllerHost, figure, kindCounts, lanTree, linkUpKind, plugNodeOf, plugPortNames, ringMostOf, setDevice, setPorts, settlePorts, type PlugNode } from "../../core/nettopo";
  import { setSetPattern, setTagList, setTags, takenTags, updateNetSet } from "../../core/runs";
  import { controllerTag } from "../../core/modules";
  import { suitsKind } from "../../core/devices";

  let { editor, pick }: { editor: Editor; pick: NetPick | null } = $props();

  const project = $derived(editor.project);
  /** By its name, its tag after it once it's given (v0.9 E672). */
  const named = (it: PlantItem) => {
    const t = plantLabel(it);
    const n = netName(project, it);
    return !t.endsWith("?") && t !== n ? `${n} · ${t}` : n;
  };
  const netById = (id: string) => (project.networks ?? []).find((n) => n.id === id);
  const plantById = (id: string) => project.plant.find((p) => p.id === id);
  const yes = (v: boolean) => (v ? "1" : "0");
  const short = (k: NetPortKind) => NET_PORT_KINDS.find((x) => x.value === k)?.short ?? k;
  const kindLabel = (k: NetPortKind) => NET_PORT_KINDS.find((x) => x.value === k)?.label ?? k;

  /** The boxes a network can leave from: the controller and equipment with an interface of its kind, their free ones counted. */
  function boxOptions(net: Network): GridOption[] {
    const out: GridOption[] = [{ value: "", label: "Not set" }];
    const seen = new Set<string>();
    for (const it of project.plant) {
      const gs = net.kind === "lan" ? ethernetGroups(it) : portGroups(it);
      if (!gs.length || !(it.module || it.equipment)) continue;
      const key = it.module ? "ctrl" : it.id;
      if (seen.has(key)) continue;
      seen.add(key);
      const used = (project.networks ?? []).filter((n) => n.id !== net.id && n.port?.plant === it.id).length;
      out.push({ value: it.id, label: `${netName(project, it)} · ${Math.max(0, gs.length - used)} of ${gs.length} ${net.kind === "lan" ? "Ethernet" : "serial"} free`, group: it.module ? "Controller" : "Network equipment" });
    }
    return out;
  }
  /** What a thing on a LAN can be plugged into (v0.9 E668): the LAN's root, or a box on it with a port to spare, never itself or what's plugged into it. */
  function plugOptions(net: Network, self: string): GridOption[] {
    const boxes: (PlugNode & { kind: "box" })[] = [];
    const walk = (ks: PlugNode[], under: boolean) => {
      for (const k of ks)
        if (k.kind === "box") {
          const mine = under || k.item.id === self;
          if (!mine) boxes.push(k);
          walk(k.kids, mine);
        }
    };
    walk(lanTree(project, net).top, false);
    return [
      { value: "", label: net.sitsOn ? `Straight into the site (${net.name})` : `Straight into ${interfaceName(project, net) || "where it leaves from"}` },
      ...boxes.filter((b) => b.ports > 1).map((b) => ({ value: b.item.id, label: `${named(b.item)} · ${b.used} of ${b.ports} ports` })),
    ];
  }
  const plugRow = (net: Network, self: string, value: string, id: string): GridRow => ({
    id,
    category: `On ${net.name}`,
    label: "Plugged into",
    value,
    editor: { kind: "select", options: plugOptions(net, self) },
    why: "Where it's plugged in: a branch on the concept from what it's plugged into. Ports counted, not mapped: no interface is named.",
  });
  /** Beside a device row: *Go to device* where it has one, *Open Devices* where it has none. */
  const devLink = (id: string | undefined): GridRow["after"] =>
    id ? { label: "Go to device", to: `dev:go:${id}`, title: "The Devices window with its device picked, to edit it" } : { label: "Open Devices", to: "dev:open", title: "The Devices window, to make or find its device" };
  function link(to: string) {
    if (to.startsWith("dev:go:")) editor.goToDevice(to.slice(7));
    else if (to === "dev:open") editor.openDevices([]);
    else if (to === "set:dup" && pick?.kind === "set") {
      editor.duplicateOf = [];
      editor.duplicateSet = { net: pick.net, id: pick.id };
      editor.open.designDuplicate = true;
    }
  }

  /** A unit load typed (v0.9 E668): a decimal, as its data sheet gives it; empty or 1, a whole one, so none is kept. */
  function ulIn(value: string): number | undefined {
    if (!value.trim()) return undefined;
    const n = Number(value.trim().replace(",", "."));
    if (!(Number.isFinite(n) && n > 0)) throw new OpError(`${value} isn't a unit load: a figure above 0, as its data sheet gives it (0.18, say)`);
    return n === 1 ? undefined : n;
  }
  /** Why, with the standard it's from: the bus's own (?) words. */
  const ulWhy = (net: Network, lead: string) => {
    const ld = busLoads(project, net);
    return ld ? `${lead} ${ld.why} (From ${ld.cite}.)` : lead;
  };
  /** Its unit load on a bus that counts them (RS-485's, M-Bus's): its device's where it has one, read here; else set here. */
  function ulRows(net: Network, id: string, own: number | undefined, dev: { unitLoad?: number } | undefined, lead: string, category: string, label = "Unit load"): GridRow[] {
    const c = busCounts(project, net);
    if (c !== "rs485" && c !== "mbus") return [];
    const why = ulWhy(net, lead);
    if (dev?.unitLoad) return [{ id, category, label, value: String(dev.unitLoad), shown: `${figure(dev.unitLoad)} UL · its device's`, editor: { kind: "read" }, from: "its device's", why }];
    return [{ id, category, label, value: String(own ?? 1), editor: { kind: "number", unit: "UL", min: 0.001, step: 0.001, placeholder: "1" }, why }];
  }

  /**
   * Which of its Ethernet ports can be bridged into one LAN, a built-in switch, and the mosts a ring and a chain take
   * (v0.9 E677 B): its device's word, held on the thing where it has no device. A switch's ports are all switched.
   */
  function bridgeRows(it: PlantItem): GridRow[] {
    if (it.equipment === "patch") return [];
    const names = plugPortNames(it);
    const b = bridgeable(project, it);
    const dev = deviceOfItem(project, it);
    const whose = dev ? "Its device's word, set in Devices" : "Its own word, with no device to say it";
    const cat = "Its Ethernet ports";
    const rows: GridRow[] = [];
    if (it.equipment !== "switch" && names.length > 1)
      for (const n of names)
        rows.push({ id: `br:${n}`, category: cat, label: `${n} can be bridged`, value: yes(b.includes(n)), editor: dev ? { kind: "read" } : { kind: "tick" }, shown: dev ? (b.includes(n) ? "Yes" : "No") : undefined, ...(dev ? { from: "its device's" } : {}), why: `${whose}: ticked, what's plugged into it is switched into the LAN with its link up; unticked, it stands alone, so a LAN of its own can leave it but nothing plugged into it joins the LAN. With none said, all can be, as most products' can.` });
    if (b.length >= 2) {
      rows.push({ id: "rmost", category: cat, label: "Most in an RSTP ring", value: String(ringMostOf(project, it) ?? ""), editor: dev ? { kind: "read" } : { kind: "number", min: 2, step: 1, placeholder: "not said" }, ...(dev ? { shown: String(dev.ringMost ?? "not said"), from: "its device's" } : {}), why: "The most an RSTP ring closed back into it takes, itself among them, as its data sheet gives it: a ring off it, or one it's in, is counted against it." });
      if (it.equipment !== "switch")
        rows.push({ id: "cmost", category: cat, label: "Most in a daisy chain", value: String(chainMostOf(project, it) ?? ""), editor: dev ? { kind: "read" } : { kind: "number", min: 2, step: 1, placeholder: "not said" }, ...(dev ? { shown: String(dev.chainMost ?? "not said"), from: "its device's" } : {}), why: "The most of it recommended in one daisy chain, plugged one into the next, as its maker gives it: a chain of them is counted against the least any in it says." });
    }
    return rows;
  }
  /** A chain's first, closed back into what it hangs from by RSTP, a ring (v0.9 E677 B); offered where it starts a chain. */
  function ringRows(it: PlantItem, net: Network): GridRow[] {
    if (net.kind !== "lan") return [];
    const k = plugNodeOf(project, net, it.id);
    if (!k?.chain && !it.ringBack) return [];
    const head = it.pluggedInto ? plantById(it.pluggedInto) : net.port ? plantById(net.port.plant) : undefined;
    const hn = head ? named(head) : net.sitsOn ? "the site" : "where it leaves from";
    return [{ id: "ring", category: `On ${net.name}`, label: "A ring by RSTP", value: yes(!!it.ringBack), editor: { kind: "tick" }, why: `Its chain of ${k?.chain ?? 1} closed back into ${hn}: an RSTP ring, so an installer knows the IP network can be ringed. ${hn} takes a second port for it, and the ring's devices, ${hn} among them, are counted against the most it says a ring takes.` }];
  }

  /**
   * A port's role, said by what uses it (v0.9 E677 A, as drafted): against each interface, *ETH · its link up*,
   * *ETH · switched into Site LAN*, *ETH · LAN 1 leaves here*, a serial one's *COM A · MS/TP 1 leaves here*, the rest
   * *free*. Counted, not mapped (v0.9 E665): which port is which is the drawing's. A row a kind, opening to a line each.
   */
  function roleRows(it: PlantItem, category: string): GridRow[] {
    const boxes = it.module ? project.plant.filter((p) => p.module) : [it];
    const on = it.network ? netById(it.network) : it.module ? (project.networks ?? []).find((n) => n.sitsOn) : undefined;
    const node = on?.kind === "lan" ? findBox(lanTree(project, on).top, it) : undefined;
    const uses: { kind: NetPortKind; says: string; what: string }[] = [];
    if (node && on) {
      const up = it.pluggedInto ? plantById(it.pluggedInto) : undefined;
      const upKind = it.module ? "ethernet" : (linkUpKind(project, it) ?? "ethernet");
      for (let i = 0; i < node.links; i++) uses.push({ kind: upKind, says: "its link up", what: up ? named(up) : on.sitsOn ? `the site (${on.name})` : interfaceName(project, on) || "where it leaves from" });
      for (const k of node.kids) {
        if (k.kind === "set") {
          for (let i = 0; i < setPorts(k.set); i++) uses.push({ kind: "ethernet", says: `switched into ${on.name}`, what: `${k.set.count} × ${k.set.device || "device"}` });
          continue;
        }
        const kk = k.item.equipment ? (linkUpKind(project, k.item) ?? "ethernet") : "ethernet";
        for (let i = 0; i < k.links; i++) uses.push({ kind: kk, says: `switched into ${on.name}`, what: named(k.item) });
        if (k.item.ringBack) uses.push({ kind: "ethernet", says: `switched into ${on.name}`, what: `${named(k.item)}'s ring, closed back` });
      }
    } else if (on?.kind === "bus" && !it.module) {
      // On a bus by its upstream serial interface (v0.9 E663): that one its link up.
      const upPort = (it.ports ?? []).find((q) => q.upstream && !["ethernet", "fibre"].includes(q.kind));
      if (upPort) uses.push({ kind: upPort.kind, says: "its link up", what: `${upPort.name}, on ${on.name}` });
    }
    for (const n of project.networks ?? []) {
      if (n.sitsOn || !n.port || !boxes.some((b) => b.id === n.port!.plant)) continue;
      const box = boxes.find((b) => b.id === n.port!.plant)!;
      const kd = (box.ports ?? []).find((q) => q.name === n.port!.group)?.kind ?? (n.kind === "lan" ? "ethernet" : /232/.test(n.port.group) ? "rs232" : "rs485");
      uses.push({ kind: kd, says: `${n.name} leaves here`, what: n.kind === "bus" ? n.port.group : "" });
    }
    // Its interfaces by kind: equipment's ports, a device's or a module's Ethernet and serial groups.
    const totals = new Map<NetPortKind, number>();
    if (it.equipment) for (const q of it.ports ?? []) totals.set(q.kind, (totals.get(q.kind) ?? 0) + 1);
    else
      for (const b of boxes) {
        totals.set("ethernet", (totals.get("ethernet") ?? 0) + ethernetGroups(b).length);
        for (const g of portGroups(b)) {
          const k: NetPortKind = /232/.test(g) ? "rs232" : "rs485";
          totals.set(k, (totals.get(k) ?? 0) + 1);
        }
      }
    const kinds = [...new Set([...totals.keys(), ...uses.map((u) => u.kind)])].filter((k) => k !== "pulse");
    return kinds.map((k) => {
      const mine = uses.filter((u) => u.kind === k);
      const total = totals.get(k) ?? 0;
      const free = total - mine.length;
      const lines: GridRow[] = [
        ...mine.map((u, i) => ({ id: `role:${k}:${i}`, category, label: `${short(k)} · ${u.says}`, value: u.what, editor: { kind: "read" as const } })),
        ...(free > 0 ? [{ id: `role:${k}:free`, category, label: `${short(k)} · free`, value: free === 1 ? "1 port" : `${free} ports`, editor: { kind: "read" as const } }] : []),
        ...(free < 0 ? [{ id: `role:${k}:short`, category, label: `${short(k)} · short`, value: `${-free} more than it has`, editor: { kind: "read" as const }, alert: true }] : []),
      ];
      return {
        id: `roles:${k}`,
        category,
        label: kindLabel(k),
        value: `${mine.length} of ${total} used`,
        shown: `${mine.length} of ${total} used${free < 0 ? `: ${-free} short` : ""}`,
        ...(free < 0 ? { alert: true } : {}),
        editor: { kind: "collection" as const, rows: lines },
        why: "What uses each, in words (v0.9 E677 A): its link up, what's switched into its LAN through it, a LAN or a bus leaving it, the rest free. Counted, not mapped: which port is which is the drawing's. A port's role isn't set: it follows from what uses it.",
      };
    });
  }
  const findBox = (ks: PlugNode[], it: PlantItem): (PlugNode & { kind: "box" }) | undefined => {
    for (const k of ks) {
      if (k.kind !== "box") continue;
      if (k.item.id === it.id || (it.module && k.ctrl)) return k;
      const f = findBox(k.kids, it);
      if (f) return f;
    }
    return undefined;
  };

  /** The rows, by what's picked. */
  const rows: GridRow[] = $derived.by(() => {
    if (!pick) return [];
    if (pick.kind === "net") {
      const net = netById(pick.id);
      if (!net) return [];
      const protos: GridOption[] = [{ value: "", label: net.kind === "lan" ? "None: plain Ethernet" : "None" }, ...PROTOCOLS.filter((p) => protocolsFor(net.kind).includes(p) || p === net.protocol).map((p) => ({ value: p, label: p }))];
      const box = net.port ? plantById(net.port.plant) : undefined;
      const drawn = portDrawn(project, net);
      const r: GridRow[] = [
        { id: "name", category: "Network", label: "Name", value: net.name, editor: { kind: "text" } },
        { id: "kind", category: "Network", label: "Kind", value: net.kind, shown: net.kind === "lan" ? "LAN" : "Bus", editor: { kind: "read" }, why: "Set as it's made: a bus off a serial interface, a LAN of its own off an Ethernet one." },
        // The site's LAN has no protocol of its own (v0.9 E636).
        ...(net.sitsOn ? [] : [{ id: "protocol", category: "Network", label: "Protocol", value: net.protocol ?? "", editor: { kind: "combo" as const, options: protos, placeholder: "None" }, why: "Those that run on its kind; a protocol not listed can be typed. None on a LAN is plain Ethernet (v0.9 E636)." }]),
        // Where it leaves from (v0.9 E675): the box, its port the drawing's, counted, not mapped, till it's wired.
        ...(net.sitsOn
          ? []
          : [
              {
                id: "iface",
                category: "Where it is",
                label: "Leaves from",
                value: net.port ? (drawn ? `${net.port.plant}|${net.port.group}` : net.port.plant) : "",
                ...(box ? { shown: `${netName(project, box)} · ${drawn ? `${net.port!.group}, as drawn` : `${portShown(project, net)}, the drawing picks which`}` } : {}),
                editor: drawn ? { kind: "read" as const } : { kind: "select" as const, options: boxOptions(net) },
                why: drawn ? `Its port is the drawing's: ${net.port!.group}, wired. Moved on the drawing.` : "The box it leaves from. Which of its ports is the drawing's: till it's wired, the box's ports are counted, not mapped. A LAN's is optional, a bus's asked (v0.9 E637).",
                ...(net.kind === "bus" && !net.port ? { warn: true } : {}),
              } as GridRow,
            ]),
        ...(net.kind === "bus" ? [{ id: "returnInPanel", category: "Bus", label: "Return leg ends in the panel", value: yes(!!net.returnInPanel), editor: { kind: "tick" as const } }] : []),
        // Its master's own transceiver on RS-485; M-Bus's master supplies it rather than loading it.
        ...(net.kind === "bus" && net.port && busCounts(project, net) === "rs485" ? ulRows(net, "mul", net.masterUL, box ? deviceOfItem(project, box) : undefined, "Its master's unit load, counted with its devices'.", "Bus", "Master's unit load") : []),
        // The site's uplinks (v0.9 E635): how many the site gives the panel, what's plugged straight in, how many used.
        ...((): GridRow[] => {
          if (!(net.kind === "lan" && net.sitsOn)) return [];
          const lt = lanTree(project, net);
          const straight = lt.top.map((k) => ({ what: k.kind === "set" ? `${k.set.count} × ${k.set.device || "device"}` : named(k.item), n: k.kind === "set" ? setPorts(k.set) : k.links }));
          return [
            { id: "uplinks", category: "The site", label: "Uplinks", value: String(lt.uplinks), editor: { kind: "number", min: 1 }, why: "The links the site gives the panel: two for a redundant pair. A lone thing plugged straight in takes them all; else each takes one." },
            { id: "uplused", category: "The site", label: "Used", value: String(lt.links), shown: `${lt.links} of ${lt.uplinks}${lt.links > lt.uplinks ? `: ${lt.links - lt.uplinks} more than the site gives` : ""}`, editor: { kind: "read" }, ...(lt.links > lt.uplinks ? { alert: true } : {}) },
            {
              id: "straight",
              category: "The site",
              label: "Plugged straight in",
              value: straight.map((x) => x.what).join(" · "),
              shown: straight.map((x) => x.what).join(" · ") || "nothing yet",
              editor: { kind: "collection", rows: straight.map((x, i) => ({ id: `straight:${i}`, category: "The site", label: x.what, value: `${x.n} link${x.n === 1 ? "" : "s"}`, editor: { kind: "read" as const } })) },
            },
          ];
        })(),
      ];
      return r;
    }
    if (pick.kind === "equip") {
      const it = plantById(pick.id);
      if (!it) return [];
      const wired = wiredOn(project);
      const on = netOf(it, wired);
      const net = on ? netById(on) : undefined;
      const devs = (project.devices ?? []).filter((d) => suitsKind(d, "netEquipment") && (d.id === it.device || deviceFits(d, it.equipment)));
      return [
        { id: "desc", category: "Equipment", label: "Description", value: it.description, editor: { kind: "text" }, why: "Needed: Network names it by it (v0.9 E290); edited on its card too (v0.9 E651).", ...(it.description.trim() ? {} : { warn: true }) },
        { id: "ekind", category: "Equipment", label: "Kind", value: it.equipment ?? "", shown: EQUIPMENT_KINDS.find((k) => k.value === kindShown(it.equipment))?.label ?? "", editor: { kind: "read" }, why: "Chosen as it's added: the wrong kind's deleted and added again." },
        // Still to set till it's given (DE-122): a row's mark, as the list's row was before v0.9 E648.
        { id: "device", category: "Equipment", label: "Device", value: it.device ?? "", editor: { kind: "select", options: [{ value: "", label: "None yet" }, ...devs.map((d) => ({ value: d.id, label: d.name }))] }, why: "Its make, model and size: the panel and the bill of materials read it. Given one that holds interfaces, it takes them (v0.9 E669).", after: devLink(it.device), ...(it.device ? {} : { warn: true }) },
        {
          id: "eports",
          category: "Equipment",
          label: "Interfaces",
          value: portsText(it),
          shown: `${portsText(it) || "none yet"}${takesDevicePorts(project, it) ? " · its device's" : ""}`,
          editor: { kind: "collection", rows: (it.ports ?? []).map((q, i) => ({ id: `eport:${i}`, category: "Equipment", label: q.name, value: `${kindLabel(q.kind)}${q.upstream ? " · upstream" : ""}${q.powers ? " · powers it" : ""}`, editor: { kind: "read" as const } })) },
          why: "Its device's where it has one that holds them (v0.9 E669): edited in Devices. With no device, set in its Interfaces window, from the button on its card (v0.9 E653). Its upstream one (v0.9 E663) is the one it sits on a network by.",
        },
        // Which interface it links up by (v0.9 E663): its device's where the product fixes it; else this use's, else worked out.
        ...((): GridRow[] => {
          const links = (it.ports ?? []).filter((x) => x.kind === "ethernet" || x.kind === "fibre");
          if (links.length < 2 || it.equipment === "switch" || it.equipment === "patch") return [];
          const fixed = links.find((x) => x.upstream);
          const why = "The interface it links up by: its device's where the product fixes it (a gateway's Ethernet), set in Devices. A two-way product (a media converter) leaves it to each use: picked here, else worked out from what's plugged into it and the box above.";
          if (fixed) return [{ id: "eup", category: "Equipment", label: "Links up by", value: fixed.name, shown: `${fixed.name} · its device's`, editor: { kind: "read" }, why }];
          const worked = linkUpKind(project, it);
          return [{ id: "eup", category: "Equipment", label: "Links up by", value: it.upFrom ?? "", editor: { kind: "select", options: [{ value: "", label: `Worked out${worked ? `: ${kindLabel(worked)}` : ""}` }, ...links.map((x) => ({ value: x.name, label: `${x.name} · ${kindLabel(x.kind)}` }))] }, why }];
        })(),
        ...(it.equipment === "patch" ? [] : roleRows(it, "Its interfaces' roles")),
        ...bridgeRows(it),
        // Design follows Draft (v0.9 E376): on it by the drawing's wiring, or in Design only till it's wired (its card's ✕ takes it off).
        { id: "net", category: "On a network", label: "Network", value: net?.name ?? "", shown: net ? `${net.name} · ${wired.has(it.id) ? "from the drawing" : "in Design only"}` : "On no network yet: drag it onto one", editor: { kind: "read" }, ...(net ? { why: wired.has(it.id) ? "The drawing's wiring puts it on: moved or taken off on the drawing." : "Put on it in Design, not wired yet: its card's ✕ takes it off." } : {}) },
        ...(net && net.kind === "bus" ? ulRows(net, "eul", it.unitLoad, deviceOfItem(project, it), "What it puts on the bus.", `On ${net.name}`) : []),
        ...(net && net.kind === "lan" && !wired.has(it.id) ? [plugRow(net, it.id, it.pluggedInto ?? "", "plugged")] : []),
      ];
    }
    if (pick.kind === "dev") {
      const it = plantById(pick.id);
      const net = netById(pick.net);
      if (!it || !net) return [];
      const wired = wiredOn(project).has(it.id);
      return [
        // Its name first, its tag once it's given (v0.9 E672): tags come when it's drafted, and may never.
        { id: "ddesc", category: "Device", label: "Name", value: it.description, editor: { kind: "read" }, why: "Its description, set on its plant's page: the network side names it by it (v0.9 E672)." },
        { id: "tag", category: "Device", label: "Tag", value: plantLabel(it), ...(plantLabel(it).endsWith("?") ? { shown: "none yet: given once it's drafted" } : {}), editor: { kind: "read" } },
        {
          id: "ddevice",
          category: "Device",
          label: "Device",
          value: it.device ?? "",
          editor: { kind: "select", options: [{ value: "", label: "None yet" }, ...(project.devices ?? []).filter((d) => suitsKind(d, "plant") || d.id === it.device).map((d) => ({ value: d.id, label: d.name }))] },
          after: devLink(it.device),
          why: "What it is, made and sized: it says what it speaks and the unit load it puts on a bus. Set here or on its plant's page.",
        },
        // Design follows Draft (v0.9 E376): on it by the drawing's wiring, or in Design only till it's wired (its ✕ on the concept takes it off).
        { id: "don", category: "Device", label: "On it", value: wired ? "drawing" : "design", shown: `${net.name} · ${wired ? "from the drawing" : "in Design only"}`, editor: { kind: "read" }, why: wired ? "The drawing's wiring puts it on: moved or taken off on the drawing." : "Put on it in Design, not wired yet: its ✕ on the concept takes it off." },
        ...(net.kind === "lan" ? [wired ? { ...plugRow(net, it.id, it.pluggedInto ?? "", "dplugged"), editor: { kind: "read" as const }, shown: "By its wiring: moved on the drawing" } : plugRow(net, it.id, it.pluggedInto ?? "", "dplugged")] : []),
        // Its unit load on a bus (v0.9 E668): a whole one unless its device says less.
        ...(net.kind === "bus" ? ulRows(net, "dul", it.unitLoad, deviceOfItem(project, it), "What it puts on the bus.", `On ${net.name}`) : []),
        ...ringRows(it, net),
        ...(net.kind === "lan" && plugPortNames(it).length > 1 ? [...roleRows(it, "Its interfaces' roles"), ...bridgeRows(it)] : []),
      ];
    }
    if (pick.kind === "set") {
      const net = netById(pick.net);
      const set = net?.sets?.find((x) => x.id === pick.id);
      if (!net || !set) return [];
      const tags = setTagList(set);
      const taken = takenTags(project, set.id);
      const hit = tags.filter((t) => taken.has(t));
      const dev = setDevice(project, set);
      return [
        { id: "sdevice", category: "Set", label: "Device", value: set.device, editor: { kind: "text", placeholder: "e.g. VAV controller" } },
        { id: "scount", category: "Set", label: "How many", value: String(set.count), editor: set.names || set.pattern ? { kind: "read" } : { kind: "number", min: 1 }, why: set.pattern ? "As many as its tags' ranges give." : set.names ? "Its list's length." : "Its tags count on from the first by one." },
        // Its tags by ranges (v0.9 E671), as Duplicate ×n makes them, every one shown; the window's ranges.
        {
          id: "stags",
          category: "Set",
          label: "Tags",
          value: set.pattern ?? (set.names ? set.names.map((x) => x.tag).join("; ") : set.tagFrom),
          ...(set.names && !set.pattern ? { shown: `${setTags(set)} · ${set.names.length}, named` } : {}),
          editor: { kind: "text", placeholder: "VAV-N-[001..050] or VAV-[N|S]-[001..020]" },
          after: { label: "Ranges…", to: "set:dup", title: "Its tags by ranges in the Duplicate window: a part counted or changed, every tag listed to edit, split or drop" },
          why: "Its first tag, counting on by one; or its tags by ranges: a part in brackets is a range ([001..050], [01..20/2], [A..D]) or a list ([N|S]); several between semicolons. Ranges… opens the Duplicate window, a part of its tag counted or changed, every tag listed to edit, split or drop.",
        },
        {
          id: "stagslist",
          category: "Set",
          label: "Its tags",
          value: String(tags.length),
          shown: `${setTags(set)} · ${tags.length}${hit.length ? ` · ${hit.length} taken already` : ""}`,
          ...(hit.length ? { warn: true } : {}),
          editor: { kind: "collection", rows: [...tags.slice(0, 200).map((t, k) => ({ id: `stag:${k}`, category: "Set", label: t, value: taken.has(t) ? "taken already" : "", editor: { kind: "read" as const } })), ...(tags.length > 200 ? [{ id: "stag:more", category: "Set", label: `and ${tags.length - 200} more`, value: "", editor: { kind: "read" as const } }] : [])] },
          why: "Every tag the set gives, a line each; one a plant or another set has already is marked.",
        },
        ...(net.kind === "bus" ? ulRows(net, "sul", set.unitLoad, dev, "Each of its devices' unit load.", `On ${net.name}`) : []),
        ...(net.kind === "lan" ? [plugRow(net, "", set.pluggedInto ?? "", "splug")] : []),
        // A set daisy-chained, or that chain closed back by RSTP (v0.9 E677 B): one port of what it's plugged into, or two.
        ...(net.kind === "lan"
          ? [
              { id: "swired", category: `On ${net.name}`, label: "Wired as", value: set.wiredAs ?? "", editor: { kind: "select" as const, options: [{ value: "", label: "Each plugged in" }, { value: "chain", label: "A daisy chain" }, { value: "ring", label: "A ring by RSTP" }] }, why: "How its devices are plugged in: each into its own port of what it's plugged into; or daisy-chained, one into the next, taking one port; or that chain closed back by RSTP, taking two. Chained, its devices pass it on through ports that can be bridged." },
              ...(set.wiredAs
                ? [
                    dev?.chainMost
                      ? { id: "scmost", category: `On ${net.name}`, label: "Most in a daisy chain", value: String(dev.chainMost), shown: `${dev.chainMost} · its device's`, editor: { kind: "read" as const }, from: "its device's", why: "The most of its devices recommended in one daisy chain: its device's figure, set on the device." }
                      : { id: "scmost", category: `On ${net.name}`, label: "Most in a daisy chain", value: String(set.chainMost ?? ""), editor: { kind: "number" as const, min: 2, step: 1, placeholder: "not said" }, why: "The most of its devices recommended in one daisy chain, as their maker gives it: with no device of its name to say, the set's own." },
                  ]
                : []),
            ]
          : []),
      ];
    }
    const c = project.controllers?.[0];
    if (!c) return [];
    const nets = project.networks ?? [];
    const host = controllerHost(project);
    const site = nets.find((n) => n.sitsOn);
    return [
      { id: "ctag", category: "Controller", label: "Tag", value: controllerTag(project, c), ...(controllerTag(project, c).endsWith("?") ? { shown: "none yet: given once it's drafted" } : {}), editor: { kind: "read" }, why: "Its tag comes once it's drafted, and it may never be: the network side names it by its description (v0.9 E672)." },
      // Its name isn't the network side's to change (v0.9 E652): set on the controller's page, shown here.
      { id: "cdesc", category: "Controller", label: "Description", value: c.description, editor: { kind: "read" }, why: "The controller's name, set on its page: the network side shows it, as it shows a device's." },
      ...(host ? [{ id: "cdevice", category: "Controller", label: "Device", value: host.device ?? "", shown: (project.devices ?? []).find((d) => d.id === host.device)?.name ?? "none yet", editor: { kind: "read" as const }, after: devLink(host.device), why: "Its host module's device, given on the controller's page." }] : []),
      ...(host ? roleRows(host, "Its interfaces' roles") : []),
      ...(host && ethernetGroups(host).length ? bridgeRows(host) : []),
      ...(site && host ? [{ ...plugRow(site, host.id, host.pluggedInto ?? "", "cplug"), category: "Sits on" }] : []),
      { id: "csits", category: "Sits on", label: "Network", value: site?.id ?? "", editor: { kind: "select", options: [{ value: "", label: "None" }, ...nets.filter((n) => n.kind === "lan").map((n) => ({ value: n.id, label: n.name }))] } },
    ];
  });

  function change(id: string, value: string) {
    if (!pick) return;
    let note: string | undefined;
    const at = pick;
    if (id.startsWith("br:") || id === "rmost" || id === "cmost" || id === "ring") {
      editor.apply((p) => {
        const it = at.kind === "ctrl" ? controllerHost(p) : at.kind === "equip" || at.kind === "dev" ? p.plant.find((x) => x.id === at.id) : undefined;
        if (!it) return;
        if (id === "ring") return void (value === "1" ? (it.ringBack = true) : delete it.ringBack);
        // The thing's own, where it has no device to say it (a device's is set in Devices).
        if (id === "rmost" || id === "cmost") {
          const key = id === "rmost" ? "ringMost" : "chainMost";
          const n = Math.round(Number(value));
          if (!value.trim()) delete it[key];
          else if (Number.isFinite(n) && n >= 2) it[key] = n;
          else throw new OpError(`${value}: a ring or a chain takes 2 or more`);
          return;
        }
        const names = plugPortNames(it);
        const port = id.slice(3);
        const now = bridgeable(p, it);
        const next = value === "1" ? [...new Set([...now, port])] : now.filter((x) => x !== port);
        if (names.every((x) => next.includes(x))) delete it.bridges;
        else it.bridges = names.filter((x) => next.includes(x));
      });
      return;
    }
    const ok = editor.apply((p) => {
      if (at.kind === "net") {
        const n = at.id;
        if (id === "name") updateNetwork(p, n, { name: value });
        else if (id === "protocol") note = updateNetwork(p, n, { protocol: value });
        // The box it leaves from (v0.9 E675): a free port of its kind on it, or the one it has; the drawing's once wired.
        else if (id === "iface") setLeavesFrom(p, n, value);
        else if (id === "returnInPanel") updateNetwork(p, n, { returnInPanel: value === "1" });
        else if (id === "mul") {
          const x = p.networks?.find((y) => y.id === n);
          const u = ulIn(value);
          if (x) u === undefined ? delete x.masterUL : (x.masterUL = u);
        } else if (id === "uplinks") {
          const x = p.networks?.find((y) => y.id === n);
          const u = Math.max(1, Math.floor(Number(value)) || 1);
          if (x) u > 1 ? (x.uplinks = u) : delete x.uplinks;
        }
      } else if (at.kind === "equip") {
        const it = at.id;
        // Never left empty (v0.9 E290): Network names it by it, as its card does (v0.9 E651).
        if (id === "desc") {
          if (!value.trim()) throw new OpError("Network equipment needs a description: Network names it by it");
          updatePlant(p, it, { description: value.trim() });
        } else if (id === "device") {
          // Given a device, it takes the device's interfaces (v0.9 E669); what's on a network it can't be on comes off.
          setDevices(p, [`plant:${it}`], value || null);
          note = settlePorts(p, it, true) || undefined;
        } else if (id === "eup") {
          const x = p.plant.find((y) => y.id === it);
          if (x) value ? (x.upFrom = value) : delete x.upFrom;
        } else if (id === "eul") {
          const x = p.plant.find((y) => y.id === it);
          const u = ulIn(value);
          if (x) u === undefined ? delete x.unitLoad : (x.unitLoad = u);
        } else if (id === "plugged") {
          const x = p.plant.find((y) => y.id === it);
          if (x) value ? (x.pluggedInto = value) : delete x.pluggedInto;
        }
      } else if (at.kind === "dev") {
        if (id === "ddevice") setDevices(p, [`plant:${at.id}`], value || null);
        else if (id === "dul") {
          const x = p.plant.find((y) => y.id === at.id);
          const u = ulIn(value);
          if (x) u === undefined ? delete x.unitLoad : (x.unitLoad = u);
        } else if (id === "dplugged") {
          const x = p.plant.find((y) => y.id === at.id);
          if (x) value ? (x.pluggedInto = value) : delete x.pluggedInto;
        }
      } else if (at.kind === "set") {
        const st = p.networks?.find((n) => n.id === at.net)?.sets?.find((x) => x.id === at.id);
        if (!st) return;
        if (id === "stags") setSetPattern(p, at.net, at.id, value);
        else if (id === "sul") {
          const u = ulIn(value);
          u === undefined ? delete st.unitLoad : (st.unitLoad = u);
        } else if (id === "swired") value === "chain" || value === "ring" ? (st.wiredAs = value) : delete st.wiredAs;
        else if (id === "scmost") {
          const n = Math.round(Number(value));
          if (!value.trim()) delete st.chainMost;
          else if (Number.isFinite(n) && n >= 2) st.chainMost = n;
          else throw new OpError(`${value}: a chain takes 2 or more`);
        } else if (id === "splug") value ? (st.pluggedInto = value) : delete st.pluggedInto;
        else if (id === "sdevice") updateNetSet(p, at.net, at.id, { device: value });
        else if (id === "scount") updateNetSet(p, at.net, at.id, { count: Math.max(1, Number(value) || 1) });
      } else {
        if (id === "cplug") {
          const h = controllerHost(p);
          if (h) value ? (h.pluggedInto = value) : delete h.pluggedInto;
        } else if (id === "csits") {
          if (value) updateNetwork(p, value, { sitsOn: true });
          else for (const n of p.networks ?? []) if (n.sitsOn) updateNetwork(p, n.id, { sitsOn: false });
        }
      }
    });
    if (ok && note) editor.flash(note);
  }

  const title = $derived.by(() => {
    if (!pick) return "";
    if (pick.kind === "net") return `Network: ${netById(pick.id)?.name ?? ""}`;
    if (pick.kind === "equip") {
      const it = plantById(pick.id);
      return it ? `Equipment: ${named(it)}` : "";
    }
    if (pick.kind === "dev") {
      const it = plantById(pick.id);
      return it ? `Device: ${named(it)}` : "";
    }
    if (pick.kind === "set") {
      const set = netById(pick.net)?.sets?.find((x) => x.id === pick.id);
      return set ? `Set: ${set.count} × ${set.device || "device"}` : "";
    }
    return "The controller";
  });
  const sub = $derived.by(() => {
    if (!pick) return "";
    if (pick.kind === "net") {
      const n = netById(pick.id);
      return n ? [n.kind === "lan" && (n.sitsOn || !n.protocol) ? "plain Ethernet" : n.protocol, n.kind === "lan" ? "LAN" : "Bus", n.sitsOn ? "" : interfaceName(project, n)].filter(Boolean).join(" · ") : "";
    }
    if (pick.kind === "dev" || pick.kind === "set") return `on ${netById(pick.net)?.name ?? ""}`;
    return "";
  });
</script>

<div class="nprops" aria-label="Its properties">
  {#if pick && title}
    <div class="nhead">
      <strong>{title}</strong>
      {#if sub}<small>{sub}</small>{/if}
    </div>
    <div class="ngrid"><PropGrid {rows} onchange={change} onlink={link} label={title} helpFloor={360} /></div>
  {:else}
    <p class="none">Click a network, a device, a set, a piece of equipment or the controller to see it here.</p>
  {/if}
</div>

<style>
  /* A folded summary on one line, as every value is (v0.9 E652, the network board's): a long one wrapped past its row
     set the rows scrolling. Here alone, so the grid's other users are as they were. */
  .ngrid :global(.coll) {
    min-width: 0;
    max-width: 100%;
    overflow: hidden;
    white-space: nowrap;
    text-overflow: ellipsis;
  }
  /* Filling its window (v0.9 E652): its rows above, their help under them, nothing empty below. */
  .nprops {
    flex: 1 1 auto;
    display: flex;
    flex-direction: column;
    min-height: 0;
  }
  .nhead {
    display: flex;
    flex-direction: column;
    padding: 4px 2px 6px;
    border-bottom: 1px solid var(--line);
  }
  .nhead small {
    font-size: 12px;
    color: var(--text-3);
  }
  .ngrid {
    flex: 1 1 auto;
    display: flex;
    flex-direction: column;
    min-height: 120px;
  }
  .ngrid > :global(.grid) {
    flex: 1 1 auto;
    height: auto;
  }
  .ngrid > :global(.grid > .body) {
    flex: 1 1 auto;
  }
  .none {
    padding: 16px;
    color: var(--text-3);
    font-size: 13px;
  }
</style>
