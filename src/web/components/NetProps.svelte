<script lang="ts" module>
  /** What's picked on the concept (v0.9 E652): a network, a piece of equipment, a device on a network, a set, or the controller. */
  export type NetPick = { kind: "net"; id: string } | { kind: "equip"; id: string } | { kind: "dev"; id: string; net: string } | { kind: "set"; id: string; net: string } | { kind: "ctrl" };
</script>

<script lang="ts">
  /**
   * A row of Network's table as properties (v0.9 E652; on the table since E792): each of its columns a line, in the table's
   * order, set through the table's own rules (`setNetCell`), so a cell and its line are one thing; then what a cell can't
   * hold: its ports' roles, which can be bridged, a set's every tag. Several picked: what they share, one change setting
   * them all. The concept's *Properties* window and the table's *Details* are this. Each change one undo.
   */
  import type { Editor } from "../editor.svelte";
  import type { GridOption, GridRow } from "../../core/grid";
  import { choiceSays, protocolGroup } from "../../core/choicesays";
  import { NET_PORT_KINDS, type NetPortKind, type Network, type PlantItem } from "../../core/model";
  import { NET_COLS, drawnAt, netCell, netOptions, netWhy, setNetCell, typeOf, type NCol, type NRow } from "../../core/nettable";
  import type { NetDots } from "../netdots";
  import PropGrid from "./PropGrid.svelte";
  import { interfaceName, netName } from "../../core/network";
  import { deviceOfItem, takesDevicePorts } from "../../core/equipment";
  import { OpError, ethernetGroups, plantLabel, portGroups } from "../../core/ops";
  import { bridgeable, chainMostOf, controllerHost, lanTree, linkUpKind, plugPortNames, ringMostOf, setDevice, setPorts, type PlugNode } from "../../core/nettopo";
  import { setTagList, setTags, setWhat, takenTags } from "../../core/runs";

  let {
    editor,
    rows,
    order = NET_COLS.map((c) => c.key),
    col,
    moves = 0,
    dots,
    oninterfaces,
    onrow,
    onat,
  }: {
    editor: Editor;
    rows: NRow[];
    /** The table's columns as they stand, left to right. */
    order?: NCol[];
    /** The cell picked in the table, each time `moves` goes on. */
    col?: NCol;
    moves?: number;
    dots?: NetDots;
    /** A box's ports, in their window. */
    oninterfaces?: (id: string) => void;
    /** The row it is now, where an edit made it another's. */
    onrow?: (id: string) => void;
    onat?: (c: NCol) => void;
  } = $props();

  const project = $derived(editor.project);
  const one = $derived(rows.length === 1 ? rows[0] : undefined);
  const netById = (id: string) => (project.networks ?? []).find((n) => n.id === id);
  const plantById = (id: string | undefined) => project.plant.find((p) => p.id === id);
  /** By its name, its tag after it once it's given (v0.9 E672). */
  const named = (it: PlantItem) => {
    const t = plantLabel(it);
    const n = netName(project, it);
    return !t.endsWith("?") && t !== n ? `${n} · ${t}` : n;
  };
  const yes = (v: boolean) => (v ? "1" : "0");
  const short = (k: NetPortKind) => NET_PORT_KINDS.find((x) => x.value === k)?.short ?? k;
  const kindLabel = (k: NetPortKind) => NET_PORT_KINDS.find((x) => x.value === k)?.label ?? k;
  const opt = (v: string, says?: string, group?: string): GridOption => ({ value: v, label: v || "None", ...(says ? { says } : {}), ...(group ? { group } : {}) });

  /** What a column's called for the thing picked, where the table's one word for them all isn't its own. */
  function labelOf(c: NCol): string {
    const is = one?.kind;
    if (is === "net" && c === "network") return "Name";
    if (is === "net" && c === "plug") return "Leaves from";
    if (is === "net" && c === "count") return "Devices on it";
    if (is === "net" && c === "ul") return "Master's unit load";
    if (is === "set" && c === "tag") return "Tags";
    return NET_COLS.find((x) => x.key === c)!.label;
  }
  /** What sets a column, from its choices. */
  function editorOf(c: NCol, options: string[]): GridRow["editor"] {
    const list = options.map((v) => opt(v, c === "device" ? choiceSays(project, "device", v) : c === "network" ? choiceSays(project, "network", v) : undefined, c === "protocol" && v ? protocolGroup(v) : undefined));
    if (c === "ret") return { kind: "tick" };
    if (c === "count" || c === "uplinks") return { kind: "number", min: 1, step: 1 };
    if (c === "ul") return { kind: "number", unit: "UL", min: 0.001, step: 0.001, placeholder: "1" };
    if (c === "protocol" || c === "ifs" || (c === "network" && one?.kind !== "net") || (c === "plug" && one?.kind === "net" && netById(one.net)?.sitsOn) || (c === "device" && rows.every((r) => r.kind === "set"))) return { kind: "combo", options: list, placeholder: c === "plug" ? "nothing printed" : "None yet" };
    return list.length ? { kind: "select", options: list } : { kind: "text", ...(c === "tag" && one?.kind === "set" ? { placeholder: "VAV-N-001 to 015" } : {}) };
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
    const lock = dev ? { lock: { says: `${dev.name}'s, on the device.`, acts: [{ label: "Change it on the device", run: () => editor.goToDevice(dev.id) }] } } : {};
    const most = (id: string, label: string, v: number | undefined, why: string): GridRow => ({ id, category: "", label, value: String(v ?? ""), editor: dev ? { kind: "read" } : { kind: "number", min: 2, step: 1, placeholder: "not said" }, ...(dev ? { shown: String(v ?? "not said") } : {}), why, ...lock });
    return [
      ...(it.equipment !== "switch" && names.length > 1 ? names.map((n): GridRow => ({ id: `br:${n}`, category: "", label: `${n} can be bridged`, value: yes(b.includes(n)), editor: { kind: "tick" }, why: "Joined with its others into one LAN, as a built-in switch does: what's plugged into it is on the LAN it sits on", ...lock })) : []),
      ...(b.length >= 2 ? [most("rmost", "Most in an RSTP ring", ringMostOf(project, it), "The most an RSTP ring takes with it in, itself counted, as its data sheet gives it"), ...(it.equipment !== "switch" ? [most("cmost", "Most in a daisy chain", chainMostOf(project, it), "The most of it recommended in one daisy chain, as its data sheet gives it")] : [])] : []),
    ];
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
  /**
   * A port's role, said by what uses it (v0.9 E677 A): against each kind, *its link up*, *switched into Site LAN*, *LAN 1
   * leaves here*, the rest *free*. Counted, not mapped (v0.9 E665): which port is which is Draft's.
   */
  function roleRows(it: PlantItem): GridRow[] {
    const boxes = it.module ? project.plant.filter((p) => p.module) : [it];
    const on = it.network ? netById(it.network) : it.module ? (project.networks ?? []).find((n) => n.sitsOn) : undefined;
    const node = on?.kind === "lan" ? findBox(lanTree(project, on).top, it) : undefined;
    const uses: { kind: NetPortKind; says: string; what: string }[] = [];
    if (node && on) {
      const up = plantById(it.pluggedInto);
      const upKind = it.module ? "ethernet" : (linkUpKind(project, it) ?? "ethernet");
      for (let i = 0; i < node.links; i++) uses.push({ kind: upKind, says: "its link up", what: up ? named(up) : on.sitsOn ? `the site (${on.name})` : interfaceName(project, on) || "where it leaves from" });
      for (const k of node.kids) {
        if (k.kind === "set") {
          for (let i = 0; i < setPorts(k.set); i++) uses.push({ kind: "ethernet", says: `switched into ${on.name}`, what: `${k.set.count} × ${setWhat(k.set)}` });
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
      const line = (id: string, label: string, value: string, more: Partial<GridRow> = {}): GridRow => ({ id: `role:${k}:${id}`, category: "", label: `${short(k)} · ${label}`, value, editor: { kind: "read" }, why: "Counted, not named: which port it is, is Draft's", ...more });
      return {
        id: `roles:${k}`,
        category: "",
        label: kindLabel(k),
        value: `${mine.length} of ${total} used`,
        shown: `${mine.length} of ${total} used${free < 0 ? `: ${-free} short` : ""}`,
        ...(free < 0 ? { alert: true } : {}),
        editor: { kind: "collection" as const, rows: [...mine.map((u, i) => line(String(i), u.says, u.what)), ...(free > 0 ? [line("free", "free", free === 1 ? "1 port" : `${free} ports`)] : []), ...(free < 0 ? [line("short", "short", `${-free} more than it has`, { alert: true })] : [])] },
        why: "What uses each, in words: its link up, what's switched into its LAN through it, a LAN or a bus leaving it, the rest free. Counted, not named: which port is which is Draft's",
      };
    });
  }

  /** What one row has that a cell can't hold, under its columns. */
  function more(r: NRow): GridRow[] {
    const net = netById(r.net);
    const it = plantById(r.plant);
    if (r.kind === "net" && net?.sitsOn) {
      const straight = lanTree(project, net).top.map((k) => ({ what: k.kind === "set" ? `${k.set.count} × ${setWhat(k.set)}` : named(k.item), n: k.kind === "set" ? setPorts(k.set) : k.links }));
      return [{ id: "straight", category: "", label: "Plugged straight in", value: straight.map((x) => x.what).join(" · "), shown: straight.map((x) => x.what).join(" · ") || "nothing yet", editor: { kind: "collection", rows: straight.map((x, i) => ({ id: `straight:${i}`, category: "", label: x.what, value: `${x.n} link${x.n === 1 ? "" : "s"}`, editor: { kind: "read" as const }, why: "Plugged into the site's LAN itself, a link for each socket it takes" })) }, why: "What takes the site's uplinks" }];
    }
    if (r.kind === "set" && net) {
      const set = net.sets?.find((s) => s.id === r.set);
      if (!set) return [];
      const tags = setTagList(set);
      const taken = takenTags(project, set.id);
      const hit = tags.filter((t) => taken.has(t));
      const dev = setDevice(project, set);
      return [
        {
          id: "stagslist",
          category: "",
          label: "Every tag",
          value: String(tags.length),
          shown: `${setTags(set)} · ${tags.length}${hit.length ? ` · ${hit.length} taken already` : ""}`,
          ...(hit.length ? { warn: true } : {}),
          editor: { kind: "collection", rows: [...tags.slice(0, 200).map((t, k): GridRow => ({ id: `stag:${k}`, category: "", label: t, value: taken.has(t) ? "taken already" : "", editor: { kind: "read" }, why: taken.has(t) ? "Another plant or set has this tag" : "One of the set's tags", ...(taken.has(t) ? { alert: true } : {}) })), ...(tags.length > 200 ? [{ id: "stag:more", category: "", label: `and ${tags.length - 200} more`, value: "", editor: { kind: "read" as const }, why: "The first two hundred are listed" }] : [])] },
          why: "Every tag the set gives, a line each; one a plant or another set has already is marked",
        },
        ...(net.kind === "lan" && set.wiredAs
          ? [dev?.chainMost
              ? ({ id: "scmost", category: "", label: "Most in a daisy chain", value: String(dev.chainMost), editor: { kind: "read" }, why: "Its device's, set on the device" } as GridRow)
              : ({ id: "scmost", category: "", label: "Most in a daisy chain", value: String(set.chainMost ?? ""), editor: { kind: "number", min: 2, step: 1, placeholder: "not said" }, why: "The most of its devices recommended in one daisy chain, as their maker gives it" } as GridRow)]
          : []),
      ];
    }
    if (!it) return [];
    if (r.kind === "dev") return net?.kind === "lan" && plugPortNames(it).length > 1 ? [...roleRows(it), ...bridgeRows(it)] : [];
    if (it.equipment === "patch") return [];
    return [...roleRows(it), ...(r.kind === "ctrl" && !ethernetGroups(it).length ? [] : bridgeRows(it))];
  }
  /** A link at a line's right: to its device, its ports, its tags' ranges, or where it's drawn. */
  function afterOf(c: NCol): GridRow["after"] {
    if (!one) return undefined;
    const it = plantById(one.plant);
    const dev = one.kind === "set" ? setDevice(project, netById(one.net)!.sets!.find((s) => s.id === one.set)!) : it ? deviceOfItem(project, it) : undefined;
    if (c === "device") return dev ? { label: "Go to device", to: `dev:go:${dev.id}`, title: "The Devices window with its device picked, to edit it" } : { label: "Open Devices", to: "dev:open", title: "The Devices window, to make or find its device" };
    if (c === "ifs" && one.kind === "equip" && oninterfaces) return { label: "Each one…", to: "ifs", title: "Its ports, a row each: named, one marked its link up, one that powers it" };
    if (c === "tag" && one.kind === "set") return { label: "Ranges…", to: "set:dup", title: "Its tags by ranges in the Duplicate window: a part counted or changed, every tag listed to edit, split or drop" };
    if (c === "drawn" && drawnAt(project, one)) return { label: "Go to it", to: "drawn", title: "Where it is on the drawing" };
    return undefined;
  }

  const list: GridRow[] = $derived.by(() => {
    const out: GridRow[] = [];
    for (const c of order) {
      const them = rows.map((r) => ({ r, x: netCell(project, r, c) })).filter((t) => t.x.dead === undefined);
      if (!them.length || (them.length < rows.length && rows.length > 1)) continue;
      const free = them.filter((t) => t.x.held === undefined && !NET_COLS.find((k) => k.key === c)!.read);
      const texts = [...new Set(them.map((t) => t.x.text))];
      const options = free.length ? free.map((t) => netOptions(project, t.r, c)).reduce((a, b) => a.filter((v) => b.includes(v))) : [];
      const tick = c === "ret";
      const [x, d] = [them[0]!.x, one ? dots?.[c] : undefined];
      const flag = one && x.wrong ? { check: { level: "error" as const, why: x.wrong.says } } : d && d.level !== "later" ? { check: { level: d.level === "error" ? ("error" as const) : ("warning" as const), why: d.title } } : {};
      const after = afterOf(c);
      out.push({
        id: c,
        category: "",
        label: labelOf(c),
        value: texts.length > 1 ? "" : tick ? yes(texts[0] === "Yes") : texts[0]!,
        ...(texts.length > 1 ? { mixed: true as const } : {}),
        editor: free.length ? editorOf(c, options) : { kind: "read" },
        why: free.length || !x.held || NET_COLS.find((k) => k.key === c)!.read ? netWhy(project, them[0]!.r, c) : `${x.held}. ${netWhy(project, them[0]!.r, c)}`,
        ...(after ? { after } : {}),
        ...flag,
      });
    }
    return one ? [...out, ...more(one)] : out;
  });

  function link(to: string) {
    if (to.startsWith("dev:go:")) editor.goToDevice(to.slice(7));
    else if (to === "dev:open") editor.openDevices([]);
    else if (to === "ifs") oninterfaces?.(one!.plant!);
    else if (to === "drawn") {
      const at = one && drawnAt(project, one);
      if (at) editor.goTo(at.el);
    } else if (to === "set:dup" && one?.set) {
      editor.duplicateOf = [];
      editor.duplicateSet = { net: one.net, id: one.set };
      editor.open.designDuplicate = true;
    }
  }
  const isCol = (id: string): id is NCol => NET_COLS.some((c) => c.key === id);
  function change(id: string, value: string) {
    const at = rows;
    let [said, row] = ["", ""];
    const ok = editor.apply((p) => {
      if (isCol(id)) {
        const v = id === "ret" ? (value === "1" ? "Yes" : "No") : value;
        for (const r of at) {
          const x = netCell(p, r, id);
          if (x.dead !== undefined || x.held !== undefined) continue;
          const done = setNetCell(p, r, id, v);
          said ||= done.said ?? "";
          row = done.row ?? row;
        }
        return;
      }
      const r = at[0]!;
      const n = Math.round(Number(value));
      const most = <K extends string>(on: Partial<Record<K, number>>, key: K) => {
        if (!value.trim()) delete on[key];
        else if (Number.isFinite(n) && n >= 2) on[key] = n as never;
        else throw new OpError(`${value}: a ring or a chain takes 2 or more`);
      };
      if (id === "scmost") return void most(p.networks!.find((x) => x.id === r.net)!.sets!.find((s) => s.id === r.set)!, "chainMost");
      const it = r.kind === "ctrl" ? controllerHost(p) : p.plant.find((x) => x.id === r.plant);
      if (!it) return;
      if (id === "rmost" || id === "cmost") return void most(it, id === "rmost" ? "ringMost" : "chainMost");
      if (!id.startsWith("br:")) return;
      const names = plugPortNames(it);
      const now = bridgeable(p, it);
      const next = value === "1" ? [...new Set([...now, id.slice(3)])] : now.filter((x) => x !== id.slice(3));
      if (names.every((x) => next.includes(x))) delete it.bridges;
      else it.bridges = names.filter((x) => next.includes(x));
    });
    if (ok && said) editor.flash(said);
    if (ok && row) onrow?.(row);
  }

  const title = $derived.by(() => {
    if (!rows.length) return "";
    if (!one) return `${rows.length} rows`;
    const net = netById(one.net);
    const it = plantById(one.plant);
    if (one.kind === "net") return net?.name ?? "";
    if (one.kind === "set") {
      const s = net?.sets?.find((x) => x.id === one.set);
      return s ? `${s.count} × ${setWhat(s)}` : "";
    }
    return it ? named(it) : "";
  });
  const sub = $derived.by(() => {
    if (!one) return rows.length ? "What they share: one change sets them all" : "";
    const it = plantById(one.plant);
    const net: Network | undefined = one.kind === "net" ? undefined : netById(one.net);
    return [typeOf(project, one), net ? `on ${net.name}` : one.kind === "net" ? "" : "on no network yet", it && one.kind === "equip" && !takesDevicePorts(project, it) && it.device ? "its ports its own" : ""].filter(Boolean).join(" · ");
  });
</script>

<div class="nprops" aria-label="Its properties">
  {#if title}
    <div class="nhead">
      <strong>{title}</strong>
      <small>{sub}</small>
    </div>
    <div class="ngrid"><PropGrid rows={list} plain onchange={change} onlink={link} label={title} helpFloor={300} at={col} asked={moves} onat={(id) => isCol(id) && onat?.(id)} /></div>
  {:else}
    <p class="none">Pick a row to see it here: a network, a box on it, a device, a set or the controller.</p>
  {/if}
</div>

<style>
  /* A folded summary on one line, as every value is (v0.9 E652). */
  .ngrid :global(.coll) {
    min-width: 0;
    max-width: 100%;
    overflow: hidden;
    white-space: nowrap;
    text-overflow: ellipsis;
  }
  /* Filling its window, or the panel: its rows above, their help under them, nothing empty below. */
  .nprops {
    flex: 1 1 auto;
    display: flex;
    flex-direction: column;
    height: 100%;
    min-height: 0;
  }
  .nhead {
    display: flex;
    flex-direction: column;
    padding: 8px 10px 6px;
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
