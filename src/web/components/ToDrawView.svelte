<script lang="ts">
  /**
   * To draw (design-v0.4 §8): what Design has that isn't on a sheet yet,
   * field plant and modules. Pick a line and place it on the open sheet in
   * Draft: its tag, pins and channel labels come from the data. A point
   * with no pins gets them first, from a suggestion you edit.
   *
   * A list and a page, as Supplies has them (v0.9 E418): the list by plant, network and equipment, each row ● left or
   * ✓ drawn with what's left and its *Place*; the page, the picked row's points, channels or sets, with where each is
   * drawn and *Place* for what's left.
   */
  import { untrack } from "svelte";
  import { channelText, goesTo, needsPins, pointOnChannel, pointType, suggestPins, toDraw, type ToDraw } from "../../core/design";
  import { channelsDrawn, goesWith, makerModel, moduleOnRail, moduleTypeName, pointsDrawn, SECTION_NAMES, sectionLeft, type DrawnAt } from "../../core/modules";
  import { plantLabel, setQuickEntry } from "../../core/ops";
  import { isPowerForm } from "../../core/points";
  import { netCables, type NetCable } from "../../core/nettopo";
  import { startPlacing, startPlacingSets, startPlacingSite } from "../placing";
  import { allGroups, blockSheets, setTags, setsCount, siteBlock, siteFrom, uplinksOf } from "../../core/runs";
  import { portsText } from "../../core/equipment";
  import { channelBadge, channelsSaid, DRAWS_WITH, drawsWith, GROUPINGS, IO_BADGES, ioTypesOf, ownSheet, piecesOn, plantGroups, POWER_FIRST, powerFirstKey, type DrawGrouping, type DrawsWith, type IoBadge } from "../../core/todraworder";
  import SortMenu from "./SortMenu.svelte";
  import FoldAllButton from "./FoldAllButton.svelte";
  import type { Editor } from "../editor.svelte";
  import type { IoPoint, PlantItem } from "../../core/model";
  import Icon from "./Icon.svelte";
  import TypeBadge from "./TypeBadge.svelte";

  let { editor }: { editor: Editor } = $props();

  const lists = $derived(toDraw(editor.project));
  const plantLeft = $derived(lists.plant.filter((x) => x.left));
  /** A module reads as its title row does, its place on the rail first (v0.8 E62): `Module 3 · UIO-16`. */
  const moduleLine = (item: PlantItem) => [moduleOnRail(editor.project, item), moduleTypeName(item.module!)].filter(Boolean).join(" · ");
  const modsLeft = $derived(lists.modules.filter((x) => x.left));
  /** Networked Devices (v0.8 E295, E299): a network's sets next to each other in its order, one block on a sheet. */
  const runs = $derived(allGroups(editor.project).map((r) => ({ ...r, sheets: blockSheets(editor.project, r.group.id) })));
  type RunRow = (typeof runs)[number];
  const runsLeft = $derived(runs.filter((r) => !r.sheets.length));
  /** The site's LAN (E772): drawn once, for the panel's uplinks. */
  const site = $derived((editor.project.networks ?? []).filter((n) => n.sitsOn).map((net) => ({ net, on: siteBlock(editor.project, net.id) })));
  const eqLeft = $derived(lists.equipment.filter((x) => !x.sheets.length));
  const panelLeft = $derived(lists.panel.filter((x) => x.left));
  /** Comms-only plant is left while it's on no network (v0.9 E418): it's drawn on the network sheet, or nowhere. */
  const netLeft = $derived(lists.network.filter((x) => !x.net));
  /** The networks' cables between what's on a sheet (E773): left until they're wired. */
  const cables = $derived(netCables(editor.project));
  const total = $derived(lists.plant.length + lists.panel.length + lists.modules.length + runs.length + site.length + lists.network.length + lists.equipment.length + cables.length);
  const left = $derived(plantLeft.length + panelLeft.length + modsLeft.length + runsLeft.length + site.filter((s) => !s.on).length + netLeft.length + eqLeft.length + cables.filter((c) => !c.wired).length);

  /** The plant whose pins are being given, and the line being edited. */
  let pinning: { id: string; spec: string; points?: string[] } | null = $state(null);

  const channels = (t: ToDraw) =>
    (t.item.points ?? [])
      .filter((p) => p.channel)
      .map((p) => channelText(editor.project, p.channel))
      .join(", ");
  const unallocated = (t: ToDraw) => (t.item.points ?? []).some((p) => !p.channel && p.goesTo !== "panel" && ["contact", "powered-out", "dry-in", "powered-in", "analogue-in", "analogue-out"].includes(p.form));
  const sheets = (n: number[]) => (n.length === 1 ? `sheet ${n[0]}` : `sheets ${n.join(", ")}`);
  /** A plant with a section drawn and the other not (v0.9 E221): *Power on sheet 2, Controls not drawn*. */
  const half = (t: ToDraw) => {
    const left = sectionLeft(editor.project, t.item);
    return left ? `${SECTION_NAMES[left === "power" ? "controls" : "power"]} on ${sheets(t.sheets)}, ${t.left}` : "";
  };

  /** `points`, those of it to draw here (E744): a module's piece; none said, all that's left of it. */
  function place(t: ToDraw, points?: string[]) {
    if (!t.item.module && needsPins(t.item)) {
      pinning = { id: t.item.id, spec: suggestPins(t.item), ...(points ? { points } : {}) };
      if (!points) picked = t.item.id;
      return;
    }
    // The window folds away while you place (v0.8 E280), and comes back as it was once placed or cancelled.
    if (startPlacing(editor, t.item, points)) editor.todrawAway = true;
  }

  function pinAndPlace(e: SubmitEvent) {
    e.preventDefault();
    if (!pinning) return;
    const { id, spec, points } = pinning;
    if (!editor.apply((p) => setQuickEntry(p, id, spec))) return;
    pinning = null;
    const item = editor.project.plant.find((p) => p.id === id);
    if (!item) return;
    if (needsPins(item)) {
      editor.flash("Every point needs a terminal: give the ones left out their terminals");
      pinning = { id, spec: suggestPins(item) };
      return;
    }
    if (startPlacing(editor, item, points)) editor.todrawAway = true;
  }

  // ---------------------------------------------------------------------------------------------------------------
  // The list (v0.9 E418): its groups in the ruling's order, a row each, found by its tag or what it is, by All, Left
  // or Drawn; a group folds by its head.

  type GroupKey = "field" | "panel" | "modules" | "runs" | "network" | "equipment" | "cables";
  interface Row {
    key: string;
    group: GroupKey;
    tag: string;
    what: string;
    left: boolean;
    /** What's left, at the row's right: *2 of 6 points*, *drawn*, *sheet 4*. */
    count: string;
    title: string;
    t?: ToDraw;
    run?: RunRow;
    site?: string;
    net?: { item: PlantItem; net?: string };
    /** A cable between things drawn (E773): wired or still to be, and where to go to wire it. */
    cable?: NetCable;
    /** What a plant has (v0.9 E533): supply points only, IO points only, or both. */
    has?: DrawsWith;
    /** The IO types a plant's points have, or a module's channels give (v0.9 E533). */
    io: IoBadge[];
    /** Its group by *Power first* (v0.9 E533); runs, network and equipment keep their own. */
    pf?: string;
    /** By *IO module* (E744): the channels it's on, first in its row; its points, where it's a piece of its plant; and what it can't come away from. */
    lead?: string;
    points?: string[];
    held?: string;
  }
  const GROUPS: { key: GroupKey; name: string; hint?: string; empty?: string }[] = [
    { key: "field", name: "Field plant", empty: "No field plant in Design yet." },
    { key: "panel", name: "Panel plant", hint: "in the panel: place above the boundary" },
    { key: "modules", name: "Modules", empty: "No controller modules yet." },
    { key: "runs", name: "Networks", hint: "a block each" },
    { key: "network", name: "On the network", hint: "comms only: drawn on the network sheet, not a schematic" },
    { key: "equipment", name: "Equipment", hint: "a block each" },
    { key: "cables", name: "Cables", hint: "a network's, where both its ends are on a sheet: wired with the wire tool" },
  ];

  /** A plant's points left and drawn (v0.9 E418): drawn where the view of its section is on a sheet. */
  const pointCount = (t: ToDraw) => {
    const all = pointsDrawn(editor.project, t.item);
    return { all: all.length, left: all.filter((d) => !d.at).length };
  };
  const plantCount = (t: ToDraw) => {
    if (!t.left) return "drawn";
    const n = pointCount(t);
    return n.all && n.left ? `${n.left} of ${n.all} point${n.all === 1 ? "" : "s"}` : t.left;
  };
  const chanCount = (t: ToDraw) => {
    const all = channelsDrawn(editor.project, t.item);
    const n = all.filter((c) => !c.at).length;
    return t.left ? `${n} of ${all.length} channel${all.length === 1 ? "" : "s"}` : "drawn";
  };
  const runTag = (r: RunRow) => {
    const ss = r.group.sets;
    return ss.map(setTags).join("; ");
  };
  const plantRow = (group: GroupKey) => (t: ToDraw): Row => ({
    key: t.item.id,
    group,
    tag: plantLabel(t.item),
    what: t.item.description || "—",
    left: !!t.left,
    count: plantCount(t),
    title: half(t) || (t.left ? "Not drawn yet" : `Drawn on ${sheets(t.sheets)}`),
    t,
    has: drawsWith(t.item),
    io: ioTypesOf(t.item),
    pf: powerFirstKey(t.item, group === "panel" ? "panel" : "field"),
  });
  const rows = $derived<Row[]>([
    ...lists.plant.map(plantRow("field")),
    ...lists.panel.map(plantRow("panel")),
    ...lists.modules.map((t) => ({
      key: t.item.id,
      group: "modules" as const,
      tag: plantLabel(t.item),
      what: moduleLine(t.item),
      left: !!t.left,
      count: chanCount(t),
      title: t.left ? (t.sheets.length ? `On ${sheets(t.sheets)}; ${t.left}` : "Not drawn yet") : `Drawn on ${sheets(t.sheets)}`,
      t,
      io: ioTypesOf(t.item),
      pf: "pf-controller",
    })),
    ...runs.map((r) => ({
      key: r.group.id,
      group: "runs" as const,
      tag: runTag(r),
      what: `${setsCount(r.group.sets)} devices on ${r.net.name}`,
      left: !r.sheets.length,
      count: r.sheets.length ? sheets(r.sheets) : "not drawn",
      title: r.sheets.length ? `Drawn on ${sheets(r.sheets)}` : "Not drawn yet",
      run: r,
      io: [],
    })),
    ...site.map(({ net, on }) => ({
      key: net.id,
      group: "runs" as const,
      tag: net.name,
      what: [`${uplinksOf(net)} uplink${uplinksOf(net) === 1 ? "" : "s"}`, siteFrom(net)].filter(Boolean).join(", "),
      left: !on,
      count: on ? sheets([on.n]) : "not drawn",
      title: on ? `Drawn on ${sheets([on.n])}` : "Not drawn yet: its box, a socket for each uplink",
      site: net.id,
      io: [],
    })),
    ...lists.network.map((n) => ({
      key: n.item.id,
      group: "network" as const,
      tag: plantLabel(n.item),
      what: n.item.description || "—",
      left: !n.net,
      count: n.net ?? "not on a network",
      title: n.net ? `On ${n.net}` : "Not on a network",
      net: n,
      io: [],
    })),
    ...lists.equipment.map((t) => ({
      key: t.item.id,
      group: "equipment" as const,
      tag: plantLabel(t.item),
      what: `${t.item.description || "—"} · ${portsText(t.item)}`,
      left: !t.sheets.length,
      count: t.sheets.length ? sheets(t.sheets) : "not drawn",
      title: t.sheets.length ? `Drawn on ${sheets(t.sheets)}` : "Not drawn yet",
      t,
      io: [],
    })),
    ...cables.map((c) => ({
      key: `cable ${c.key}`,
      group: "cables" as const,
      tag: c.name,
      what: `to ${c.to}${c.to === c.net.name ? "" : ` · ${c.net.name}`}`,
      left: !c.wired,
      count: c.word,
      title: c.says,
      cable: c,
      io: [],
    })),
  ]);

  let q = $state("");
  let chip: "all" | "left" | "drawn" = $state("all");
  /**
   * Filtered for laying out a schematic (v0.9 E533, as drafted; not a rule): what a plant has and an IO type, a chip each,
   * picked to narrow the list and picked again to let go, one of each row at a time; and grouped by *Group by* (v0.9
   * E567, ruled 06:50, in place of E533's *Sort by*): *Type*, *System*, *Prefix*, *Device*, *IO type* or *Power first*.
   */
  let has: DrawsWith | "" = $state("");
  let io: IoBadge | "" = $state("");
  /** Kept on this machine: laid out by IO module, it's still so the next time (E744). */
  const BY_KEY = "ferrule.todraw.by";
  let grouping: DrawGrouping = $state(untrack(() => { try { const k = localStorage.getItem(BY_KEY); return GROUPINGS.some((g) => g.key === k) ? (k as DrawGrouping) : "type"; } catch { return "type"; } }));
  /** Placed one after another (E744): the next in the list follows the pointer as each lands, down its group; Esc stops. */
  let running = $state(untrack(() => { try { return localStorage.getItem(`${BY_KEY}.run`) === "1"; } catch { return false; } }));
  $effect(() => {
    const [k, r] = [grouping, running ? "1" : "0"];
    try {
      localStorage.setItem(BY_KEY, k);
      localStorage.setItem(`${BY_KEY}.run`, r);
    } catch {
      /* storage may be unavailable */
    }
  });
  /**
   * By *IO module* (E744, ruled 30 Dec 2026, 13:38 to 13:43): each module in rail order, itself first, then what goes
   * straight to it in channel order, a plant on two modules in each one's; then the plant that wants a sheet of its own,
   * with why; then what has no channel yet.
   */
  const moduleGroups = $derived.by((): { key: string; name: string; hint?: string; all: Row[] }[] => {
    if (grouping !== "module") return [];
    const of = new Map([...lists.plant, ...lists.panel].map((t) => [t.item.id, t] as const));
    const base = new Map(rows.map((r) => [r.key, r] as const));
    const seen = new Set<string>();
    const mods = lists.modules.map((m) => {
      const pieces = piecesOn(editor.project, m.item).flatMap((p): Row[] => {
        const t = of.get(p.plant.id);
        const plain = base.get(p.plant.id);
        if (!t || !plain) return [];
        if (!p.held) seen.add(p.plant.id);
        const names = p.points.map((q) => q.name);
        const drawn = pointsDrawn(editor.project, p.plant).filter((d) => names.includes(d.point.name));
        const left = drawn.some((d) => !d.at);
        const at = drawn.find((d) => d.at)?.at;
        const why = p.held && left ? `on a sheet of its own: shares ${p.held}` : "";
        return [{
          ...plain,
          key: `${p.plant.id}|${names.join("|")}`,
          tag: p.whole ? plain.tag : `${plain.tag} ${names.join(", ")}`,
          left: left && !p.held,
          count: left ? "" : at ? `${at.sheet}-${at.column}` : "drawn",
          title: why ? `It's drawn ${why}` : left ? "Not drawn yet" : `Drawn on sheet ${at?.sheet}, column ${at?.column}`,
          what: why || plain.what,
          io: [...new Set(p.points.map((q) => pointType(q.form)))].filter((x): x is NonNullable<typeof x> => !!x),
          has: "controls",
          lead: channelsSaid(m.item, p.channels),
          ...(p.whole ? {} : { points: names }),
          ...(p.held && left ? { held: p.held } : {}),
        }];
      });
      const itself = base.get(m.item.id)!;
      return { key: `mod:${m.item.id}`, name: m.item.tag ? `${m.item.tag} · ${moduleLine(m.item)}` : moduleLine(m.item), hint: "itself, then what goes straight to it, in channel order", all: [{ ...itself, lead: "module" }, ...pieces] };
    });
    const plant = rows.filter((r) => r.group === "field" || r.group === "panel");
    const own = plant.flatMap((r) => { const why = ownSheet(r.t!.item); return why ? [{ ...r, what: [`has ${why}`, r.what === "—" ? "" : r.what].filter(Boolean).join(" · ") }] : []; });
    const rest = plant.filter((r) => !seen.has(r.key) && !ownSheet(r.t!.item));
    const waits = rest.filter((r) => (r.t!.item.points ?? []).some((q) => pointType(q.form)));
    return [
      ...mods,
      { key: "mod|own", name: "A sheet of its own", hint: "it has more than goes straight to a channel: drawn together, with any point of it left here linked, or taken under its channel from its module's list", all: own },
      { key: "mod|none", name: "On no channel yet", hint: "its points have no channel: Suggest, in Controller, gives them one", all: waits },
      { key: "mod|other", name: "Other plant", all: rest.filter((r) => !waits.includes(r)) },
    ];
  });
  /** The rows listed: a grouping's own where it has them. */
  const listed = $derived(grouping === "module" ? [...moduleGroups.flatMap((g) => g.all), ...rows.filter((r) => r.group === "runs" || r.group === "network" || r.group === "equipment" || r.group === "cables")] : rows);
  let folded = $state(new Set<string>());
  let picked: string | null = $state(null);
  const found = $derived.by(() => {
    const k = q.trim().toLowerCase();
    return k ? listed.filter((r) => `${r.tag} ${r.what} ${r.lead ?? ""}`.toLowerCase().includes(k)) : listed;
  });
  const shown = $derived(found.filter((r) => (chip === "all" || (chip === "left" ? r.left : !r.left && !r.held)) && (!has || r.has === has) && (!io || r.io.includes(io))));
  /**
   * The list's groups by its grouping: *Type*, as listed (v0.9 E533's *As listed*); *Power first*, runs, network and
   * equipment after as they are (v0.9 E533); *System*, *Prefix*, *Device* or *IO type*, the plant grouped by it and the
   * modules, runs, network and equipment after as *Type* has them (v0.9 E567).
   */
  const groups = $derived.by((): { key: string; name: string; hint?: string; empty?: string; all: Row[] }[] => {
    if (grouping === "module") return [...moduleGroups, ...GROUPS.filter((g) => g.key === "runs" || g.key === "network" || g.key === "equipment" || g.key === "cables").map((g) => ({ ...g, empty: undefined, all: listed.filter((r) => r.group === g.key) }))];
    if (grouping === "type") return GROUPS.map((g) => ({ ...g, all: rows.filter((r) => r.group === g.key) }));
    if (grouping === "power") return [...POWER_FIRST.map((g) => ({ ...g, all: rows.filter((r) => r.pf === g.key) })), ...GROUPS.filter((g) => !powerFirstTakes(g.key)).map((g) => ({ ...g, empty: undefined, all: rows.filter((r) => r.group === g.key) }))];
    const plant = rows.filter((r) => r.group === "field" || r.group === "panel");
    const by = plantGroups(editor.project, grouping, plant.map((r) => r.t!.item));
    return [...by.groups.map((g) => ({ ...g, all: plant.filter((r) => by.keyOf(r.t!.item) === g.key) })), ...GROUPS.filter((g) => g.key !== "field" && g.key !== "panel").map((g) => ({ ...g, empty: undefined, all: rows.filter((r) => r.group === g.key) }))];
  });
  /** Whether a group shows: while it has a row in sight; Field plant and Modules say they're empty, unfiltered. */
  const showsGroup = (g: (typeof groups)[number]) => shown.some((r) => g.all.includes(r)) || (!q.trim() && chip === "all" && !has && !io && (g.all.length > 0 || !!g.empty));
  /**
   * *Expand all* at the list's head, *Collapse all* once every group in sight is open (v0.9 E567): the groups shown, each
   * folded or opened at once, as each folds by its head.
   */
  const visibleGroups = $derived(groups.filter(showsGroup));
  const allOpen = $derived(visibleGroups.length > 0 && visibleGroups.every((g) => !folded.has(g.key)));
  function foldAll() {
    const keys = visibleGroups.map((g) => g.key);
    folded = allOpen ? new Set([...folded, ...keys]) : new Set([...folded].filter((k) => !keys.includes(k)));
  }
  /** A group Power first takes its rows from (v0.9 E533): plant and modules. */
  function powerFirstTakes(g: GroupKey): boolean {
    return g === "field" || g === "panel" || g === "modules";
  }
  /** The rows in sight in the list's order. */
  const inOrder = $derived(groups.flatMap((g) => shown.filter((r) => g.all.includes(r))));
  /** The picked row: the one clicked, else the first left in sight, else the first. */
  const page = $derived(listed.find((r) => r.key === picked) ?? rows.find((r) => r.key === picked) ?? inOrder.find((r) => r.left) ?? inOrder[0] ?? null);
  function fold(g: string) {
    const next = new Set(folded);
    if (next.has(g)) next.delete(g);
    else next.add(g);
    folded = next;
  }
  /** To what's at a cable's far end, on its sheet, the window folded out of the way. */
  function goCable(c: NetCable) {
    if (!c.el) return;
    editor.open.todraw = false;
    editor.goTo(c.el);
  }
  function placeRow(r: Row) {
    picked = r.key;
    if (r.site) {
      if (startPlacingSite(editor, r.site)) editor.todrawAway = true;
      return;
    }
    if (r.run) {
      if (startPlacingSets(editor, r.run.group.id)) editor.todrawAway = true;
    } else if (r.t) {
      place(r.t, r.points);
      // Landed, the next left in its group follows the pointer, in the list's order; else it's the one picked as the window comes back.
      const its = groups.find((g) => g.all.some((x) => x.key === r.key));
      const after = inOrder.filter((x) => its?.all.includes(x)).map((x) => x.key);
      const on = after.slice(after.indexOf(r.key) + 1);
      if (editor.todrawAway)
        editor.afterPlaced = () => {
          const next = on.map((k) => inOrder.find((x) => x.key === k)).find((x) => x?.left && !x.held && !x.net);
          if (!next) return running ? editor.flash(`That's the last of ${its?.name ?? "them"}`) : undefined;
          if (running) placeRow(next);
          else picked = next.key;
        };
    }
  }
  const placeTitle = (r: Row) =>
    r.site
      ? "Place it on the open sheet in Draft: a box with a socket for each uplink"
      : r.run
      ? "Place its block on the open sheet in Draft"
      : r.group === "equipment"
        ? "Place its block on the open sheet in Draft: its power terminals and its ports along its edge"
        : r.group === "modules"
          ? r.t!.sheets.length
            ? "Another view of it, with the channels not drawn yet"
            : "Place it at the top of a sheet in Draft, with every channel"
          : needsPins(r.t!.item)
            ? "Give it terminals, then place it on a sheet in Draft"
            : r.group === "panel"
              ? "Place a view of it on the open sheet in Draft, above the boundary"
              : "Place it on the open sheet in Draft";

  // ---------------------------------------------------------------------------------------------------------------
  // The page (v0.9 E418): a plant's points, their IO badges in their colours, channels and ways, what each needs
  // placing and where it's been placed; a module's channels; a run's sets; a piece of equipment's ports.

  /** A point's badge from the controller's side, as the plant list's (v0.8 E348): the channel's type, PWR or COMMS. */
  const badgeOf = (p: IoPoint) => pointType(p.form) ?? (isPowerForm(p.form) ? "PWR" : p.form === "comms" ? "COMMS" : undefined);
  /** A channel's badge: its type, or UI or UIO where it takes more than one (v0.9 E198). */
  const chanBadge = channelBadge;
  /** Its terminals as the one-line entry writes them (v0.7 E4): its id, else its number. */
  const pinText = (item: PlantItem, t: string) => (t.startsWith("~") && !t.startsWith("~#") ? t : item.pins?.[t]?.id?.trim() || t);
  const ways = (item: PlantItem, p: IoPoint) => (p.pins.length ? `${p.pins.length} · ${p.pins.map((t) => pinText(item, t)).join(", ")}` : "");
  const atText = (a: DrawnAt) => `Sheet ${a.sheet} · column ${a.column}`;
  const modOf = (id: string) => lists.modules.find((t) => t.item.id === id);
  const pagePoints = $derived(page?.t && (page.group === "field" || page.group === "panel") ? pointsDrawn(editor.project, page.t.item) : []);
  const pageChannels = $derived(page?.t && page.group === "modules" ? channelsDrawn(editor.project, page.t.item) : []);
</script>

<div class="todraw">
  <div class="head"><span class="title">To draw</span><span class="hint">{left} left of {total} · ● left · ✓ drawn</span></div>
  <!-- Its head in two lines (v0.9 E582, ruled 27 Dec 2026, 08:34: five down the list before), across the window over
       the list and the plant: the search, *Group by* and the fold button of *Expand all*, *Collapse all* once every group's open
       (v0.9 E567, E583); under it every chip on one line, set apart by a thin line, wrapping onto the next only where
       the window's too narrow (tiled skinny). -->
  <div class="pt-lhead find">
    <div class="findline">
      <input type="search" bind:value={q} placeholder="Find plant, a network or equipment…" aria-label="Find" />
      <SortMenu word="Group by" tip="How the list is grouped" options={GROUPINGS} sort={grouping} desc={false} reverses={false} onpick={(k) => (grouping = k as DrawGrouping)} />
      <FoldAllButton expands={!allOpen} disabled={!visibleGroups.length} onclick={foldAll} />
      <label class="run" title="As each one lands, the next in its group follows the pointer, in the list's order. Esc stops"><input type="checkbox" bind:checked={running} /> One after another</label>
    </div>
    <div class="pt-chips chipline">
      <button class="pt-chip" class:on={chip === "all"} onclick={() => (chip = "all")}>All {found.length}</button>
      <button class="pt-chip" class:on={chip === "left"} onclick={() => (chip = "left")}>Left {found.filter((r) => r.left).length}</button>
      <button class="pt-chip" class:on={chip === "drawn"} onclick={() => (chip = "drawn")}>Drawn {found.filter((r) => !r.left && !r.held).length}</button>
      <!-- What a plant has, and the IO types, each a chip (v0.9 E533): picked, it narrows the list; again, it lets go. -->
      <span class="chipsep" aria-hidden="true"></span>
      <span class="chipset" role="group" aria-label="What it has">
        {#each DRAWS_WITH as d (d.value)}
          {@const n = found.filter((r) => r.has === d.value).length}
          <button class="pt-chip" class:on={has === d.value} disabled={!n && has !== d.value} title={d.hint} onclick={() => (has = has === d.value ? "" : d.value)}>{d.label} {n}</button>
        {/each}
      </span>
      <span class="chipsep" aria-hidden="true"></span>
      <span class="chipset" role="group" aria-label="IO types">
        {#each IO_BADGES as t (t)}
          {@const n = found.filter((r) => r.io.includes(t)).length}
          <button class="pt-chip io {t.toLowerCase()}" class:on={io === t} disabled={!n && io !== t} title={t === "UI" || t === "UIO" ? `Modules giving ${t} channels` : `Plant with a ${t} point, modules giving ${t} channels`} onclick={() => (io = io === t ? "" : t)}>{t} {n}</button>
        {/each}
      </span>
    </div>
  </div>
  <div class="split" class:led={grouping === "module"}>
    <div class="pt-slist list">
      {#each groups as g (g.key)}
        {@const all = g.all}
        {@const mine = shown.filter((r) => all.includes(r))}
        <!-- A group shows while it has a row in sight; Field plant and Modules say they're empty, unfiltered. -->
        {#if showsGroup(g)}
          <button class="ghead" onclick={() => fold(g.key)} aria-expanded={!folded.has(g.key)} title={g.hint ?? ""}>
            <span class="caret">{folded.has(g.key) ? "▸" : "▾"}</span>
            <strong>{g.name}</strong>
            <span class="hint">{all.filter((r) => r.left).length} of {all.length} left</span>
          </button>
          {#if !folded.has(g.key)}
            {#each mine as r (r.key)}
              <div class="pt-srow trow" class:led={grouping === "module"} class:held={!!r.held} class:picked={page?.key === r.key} role="button" tabindex="0" title={r.title} onclick={() => (picked = r.key)} onkeydown={(e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), (picked = r.key))}>
                {#if r.left}<span class="dot">●</span>{:else if r.held}<span></span>{:else}<span class="tick">✓</span>{/if}
                {#if grouping === "module"}<span class="lead">{r.lead ?? ""}</span>{/if}
                <strong class="tag" title={grouping === "module" ? r.tag : undefined}>{r.tag}</strong>
                <span class="what">{r.what}</span>
                <span class="count" class:dim={!r.left}>{r.count}</span>
                {#if r.cable}
                  <button class="icon place" disabled={!r.cable.el} onclick={(e) => (e.stopPropagation(), goCable(r.cable!))} title={r.left ? "Go to it on its sheet, to wire it" : "Go to it on its sheet"} aria-label="Go to it">↗</button>
                {:else if r.left && r.group !== "network"}
                  <button class="icon place" disabled={editor.simulating || (r.group === "modules" && !r.t!.item.terminals.length)} onclick={(e) => (e.stopPropagation(), placeRow(r))} title={placeTitle(r)} aria-label="Place"><Icon name="place" size={14} /></button>
                {:else}<span></span>{/if}
              </div>
            {/each}
            {#if !all.length && g.empty}<p class="hint pad">{g.empty}</p>{/if}
          {/if}
        {/if}
      {/each}
      {#if !shown.length && rows.length}<p class="hint pad">Nothing found.</p>{/if}
    </div>

    <div class="page">
      {#if !page}
        <p class="hint pad">Nothing to draw: Design has no plant, modules, network runs or equipment yet.</p>
      {:else if page.t && (page.group === "field" || page.group === "panel")}
        {@const t = page.t}
        {@const drawnN = pagePoints.filter((d) => d.at).length}
        <div class="pt-phead phead">
          <span class="pt-tile"><Icon name="plant" /></span>
          <div class="pt-ptitle">
            <strong class="pt-tag">{plantLabel(t.item)}{t.item.description ? ` · ${t.item.description}` : ""}</strong>
            <span class="pt-sub">its points, the channels they're on, and what each still needs on a sheet{page.group === "panel" ? " · in the panel: place above the boundary" : ""}</span>
          </div>
          <span class="grow"></span>
          <span class="hint">{pagePoints.length ? `${drawnN} of ${pagePoints.length} points drawn${pagePoints.length - drawnN ? ` · ${pagePoints.length - drawnN} left` : ""}` : t.left || "drawn"}</span>
          <!-- Plant is drawn once (v0.8 E88), a section at a time: with both placed, it's done (v0.9 E221). -->
          {#if page.left}<button disabled={editor.simulating} onclick={() => placeRow(page!)} title={needsPins(t.item) ? "Give it terminals, then place it on a sheet in Draft" : page.points ? `Place its ${page.points.join(", ")} on the open sheet in Draft` : half(t) ? `Place its ${SECTION_NAMES[sectionLeft(editor.project, t.item)!]} on the open sheet in Draft` : "Place it on the open sheet in Draft"}>Place on sheet</button>{/if}
        </div>
        {#if half(t) || unallocated(t) || channels(t)}
          <p class="pline">
            {#if half(t)}<span class="amber">{half(t)}</span>{/if}{#if unallocated(t)}<span class="dim">{half(t) ? " · " : ""}not all allocated: give each point a channel in Design</span>{/if}
          </p>
        {/if}
        {#if pinning?.id === t.item.id}
          <form class="pins" onsubmit={pinAndPlace}>
            <label>Terminals for {plantLabel(t.item)}, from its datasheet
              <!-- svelte-ignore a11y_autofocus -->
              <input bind:value={pinning.spec} autofocus />
            </label>
            <p class="hint">Each point and its terminal numbers, <code>|</code> between: <code>enable: 1 2 | fault: 11 14</code>. These are numbered for you only as a start; the same number can be in two points (a shared common).</p>
            <div class="buttons"><button type="submit" class="primary">Give terminals, then place</button><button type="button" onclick={() => (pinning = null)}>Cancel</button></div>
          </form>
        {/if}
        {#if pagePoints.length}
          <table class="pts">
            <thead><tr><th>Point</th><th>IO</th><th>Channel</th><th>Ways</th><th>Needs placing</th><th>Placed</th></tr></thead>
            <tbody>
              {#each pagePoints as d (d.point.name)}
                {@const b = badgeOf(d.point)}
                {@const mod = d.channel ? modOf(d.channel.module.id) : undefined}
                <tr>
                  <td class="name">{d.point.name}</td>
                  <td>{#if b}<span title={goesTo(d.point) === "panel" ? "Panel only" : ""}><TypeBadge type={b} /></span>{/if}</td>
                  <td>{#if d.channel}{channelText(editor.project, d.point.channel)}{:else if goesTo(d.point) === "panel"}<span class="dim">panel only</span>{:else if pointType(d.point.form)}<span class="amber">not on a channel</span>{:else}<span class="dim">—</span>{/if}</td>
                  <td>{#if d.point.pins.length}{ways(t.item, d.point)}{:else}<span class="amber">no terminals yet</span>{/if}</td>
                  <td>
                    <div class="line">{d.section ? `its ${SECTION_NAMES[d.section]} view` : "its view"}</div>
                    {#if d.channel}<div class="line">{plantLabel(d.channel.module)}'s {d.channel.name}</div>{/if}
                  </td>
                  <td>
                    <div class="line">
                      {#if d.at}<span class="tick">✓</span> {atText(d.at)}{:else}<span class="dot">●</span> <span class="amber">not yet</span>{#if t.left}<button class="small" disabled={editor.simulating || !d.point.pins.length} onclick={() => place(t, goesWith(t.item, d.point).map((q) => q.name))} title={goesWith(t.item, d.point).length > 1 ? `Place it with ${goesWith(t.item, d.point).filter((q) => q !== d.point).map((q) => q.name).join(", ")}, as they share a terminal` : "Place it by itself: the rest of its plant stays to draw, and each says where the other is"}>Place</button>{/if}{/if}
                    </div>
                    {#if d.channel}
                      <div class="line">
                        {#if d.channel.at}<span class="tick">✓</span> {atText(d.channel.at)}{:else}<span class="dot">●</span> <span class="amber">not yet</span>{#if mod?.left}<button class="small" disabled={editor.simulating || !mod.item.terminals.length} onclick={() => place(mod)} title="Place a view of {plantLabel(mod.item)} with its channels not drawn yet">Place</button>{/if}{/if}
                      </div>
                    {/if}
                  </td>
                </tr>
              {/each}
            </tbody>
          </table>
        {:else}
          <p class="hint pad">No points yet: {t.left ? "it's placed by its terminals" : `drawn on ${sheets(t.sheets)}`}.</p>
        {/if}
        <p class="hint foot">Place on sheet draws all that's left of it. A point's own Place draws that one by itself, with any that share a terminal with it, and each view says where the others are.</p>
      {:else if page.t && page.group === "modules"}
        <!-- A module's left while it has a channel on no sheet (v0.8 E94, v0.9 E227), as plant is with a section on none. -->
        {@const t = page.t}
        {@const drawnN = pageChannels.filter((c) => c.at).length}
        <div class="pt-phead phead">
          <span class="pt-tile"><Icon name="controllers" /></span>
          <div class="pt-ptitle">
            <strong class="pt-tag">{plantLabel(t.item)} · {moduleLine(t.item)}</strong>
            <span class="pt-sub">its channels, what's on each, and where each is drawn{makerModel(editor.project, t.item) ? ` · ${makerModel(editor.project, t.item)}` : ""}</span>
          </div>
          <span class="grow"></span>
          <span class="hint">{drawnN} of {pageChannels.length} channels drawn{pageChannels.length - drawnN ? ` · ${pageChannels.length - drawnN} left` : ""}</span>
          {#if t.left}<button disabled={!t.item.terminals.length || editor.simulating} onclick={() => place(t)} title={t.sheets.length ? "Another view of it, with the channels not drawn yet" : "Place it at the top of a sheet in Draft, with every channel"}>{t.sheets.length ? "Place another view" : "Place on sheet"}</button>{/if}
        </div>
        <table class="pts">
          <thead><tr><th>Channel</th><th>IO</th><th>On it</th><th>Ways</th><th>Placed</th></tr></thead>
          <tbody>
            {#each pageChannels as c (c.channel.name)}
              {@const b = chanBadge(t.item, c.channel)}
              {@const on = pointOnChannel(editor.project, { module: t.item.id, point: c.channel.name })}
              <tr>
                <td class="name">{c.channel.name}</td>
                <td>{#if b}<TypeBadge type={b} />{/if}</td>
                <td>{#if on}{plantLabel(on.plant)} {on.point.name}{:else if c.channel.label}{c.channel.label}{:else}<span class="dim">spare</span>{/if}</td>
                <td>{ways(t.item, c.channel)}</td>
                <td>
                  <div class="line">
                    {#if c.at}<span class="tick">✓</span> {atText(c.at)}{:else}<span class="dot">●</span> <span class="amber">not yet</span>{#if t.left}<button class="small" disabled={!t.item.terminals.length || editor.simulating} onclick={() => place(t)} title="Another view of it, with the channels not drawn yet">Place</button>{/if}{/if}
                  </div>
                </td>
              </tr>
            {/each}
          </tbody>
        </table>
        {#if !t.item.terminals.length}<p class="hint pad">It has no terminals yet: give its channels terminals in Design first.</p>{/if}
      {:else if page.cable}
        {@const c = page.cable}
        <div class="pt-phead phead">
          <span class="pt-tile"><Icon name="network" /></span>
          <div class="pt-ptitle">
            <strong class="pt-tag">{c.name} to {c.to}</strong>
            <span class="pt-sub">{c.net.name}{c.net.protocol ? ` · ${c.net.protocol}` : ""} · {c.word}</span>
          </div>
          <span class="grow"></span>
          <button disabled={!c.el} onclick={() => goCable(c)}>Go to it</button>
        </div>
        <p class="hint pad">{c.word === "to wire" ? "Both ends are on a sheet. Draw the wire between them and it's ticked here." : `${c.says}.`}</p>
      {:else if page.site}
        {@const s = site.find((x) => x.net.id === page!.site)}
        <div class="pt-phead phead">
          <span class="pt-tile"><Icon name="network" /></span>
          <div class="pt-ptitle">
            <strong class="pt-tag">{page.tag}</strong>
            <span class="pt-sub">{page.what} · a box with a socket for each uplink, to wire the panel's own to</span>
          </div>
          <span class="grow"></span>
          {#if s?.on}<span class="hint"><span class="tick">✓</span> {sheets([s.on.n])}</span>{:else}<button disabled={editor.simulating} onclick={() => placeRow(page!)}>Place on sheet</button>{/if}
        </div>
        <p class="hint pad">How many uplinks it has is set on Network. One added there adds its socket here.</p>
      {:else if page.run}
        {@const r = page.run}
        <div class="pt-phead phead">
          <span class="pt-tile"><Icon name="network" /></span>
          <div class="pt-ptitle">
            <strong class="pt-tag">{runTag(r)}</strong>
            <span class="pt-sub">{setsCount(r.group.sets)} devices on {r.net.name} · one block on a sheet, its sets next to each other in their order</span>
          </div>
          <span class="grow"></span>
          {#if r.sheets.length}<span class="hint"><span class="tick">✓</span> {sheets(r.sheets)}</span>{:else}<button disabled={editor.simulating} onclick={() => placeRow(page!)} title="Place its block on the open sheet in Draft">Place on sheet</button>{/if}
        </div>
        <table class="pts">
          <thead><tr><th>Its tags</th><th>What it is</th><th>How many</th></tr></thead>
          <tbody>
            {#each r.group.sets as s (s.id)}
              <tr><td class="name">{setTags(s)}</td><td>{s.device}{s.description ? ` · ${s.description}` : ""}</td><td>{s.count}</td></tr>
            {/each}
          </tbody>
        </table>
      {:else if page.net}
        {@const n = page.net}
        <div class="pt-phead phead">
          <span class="pt-tile"><Icon name="network" /></span>
          <div class="pt-ptitle">
            <strong class="pt-tag">{plantLabel(n.item)}{n.item.description ? ` · ${n.item.description}` : ""}</strong>
            <span class="pt-sub">comms only: drawn on the network sheet, not a schematic</span>
          </div>
          <span class="grow"></span>
          <button onclick={() => ((editor.mode = "design"), (editor.designView = "network"), (editor.designPick = { plant: [n.item.id] }))} title="Design's Network view">Show</button>
        </div>
        <p class="pline">{#if n.net}<span class="tick">✓</span> on {n.net}{:else}<span class="dot">●</span> <span class="amber">not on a network</span>{/if}</p>
      {:else if page.t}
        {@const t = page.t}
        <div class="pt-phead phead">
          <span class="pt-tile"><Icon name="devices" /></span>
          <div class="pt-ptitle">
            <strong class="pt-tag">{plantLabel(t.item)}{t.item.description ? ` · ${t.item.description}` : ""}</strong>
            <span class="pt-sub">a block on a sheet: its power terminals and its ports along its edge</span>
          </div>
          <span class="grow"></span>
          {#if t.sheets.length}<span class="hint"><span class="tick">✓</span> {sheets(t.sheets)}</span>{:else}<button disabled={editor.simulating} onclick={() => place(t)} title="Place its block on the open sheet in Draft: its power terminals and its ports along its edge">Place on sheet</button>{/if}
        </div>
        <p class="pline">Its ports: {portsText(t.item)}</p>
      {/if}
    </div>
  </div>
</div>

<style>
  .pt-chip:disabled {
    opacity: 0.45;
    cursor: default;
  }
  /* The IO types' chips each in its IO colour, as their badges are (TypeBadge). */
  .pt-chip.io.di {
    color: var(--accent);
    border-color: var(--accent);
  }
  .pt-chip.io.do {
    color: var(--warn);
    border-color: var(--warn);
  }
  .pt-chip.io.ai {
    color: var(--good);
    border-color: var(--good);
  }
  .pt-chip.io.ao {
    color: var(--violet);
    border-color: var(--violet);
  }
  .pt-chip.io.ui,
  .pt-chip.io.uio {
    color: var(--cyan);
    border-color: var(--cyan);
  }
  .pt-chip.io.di.on {
    background: var(--picked);
  }
  .pt-chip.io.do.on {
    background: var(--warn-bg);
  }
  .pt-chip.io.ai.on {
    background: var(--good-bg);
  }
  .pt-chip.io.ao.on {
    background: var(--violet-bg);
  }
  .pt-chip.io.ui.on,
  .pt-chip.io.uio.on {
    background: var(--cyan-bg);
  }
  .pt-chip.io.on {
    font-weight: 600;
  }
  /* Its head's first line (v0.9 E582): the search, then Group by and the fold button of Expand all at its right. */
  .findline {
    display: flex;
    align-items: center;
    gap: 8px;
    width: 100%;
  }
  .findline input {
    min-width: 0;
  }
  /* Group by stays one piece however narrow the window. */
  .findline > :global(.sortby) {
    flex: none;
    white-space: nowrap;
  }
  /* Every chip on one line (v0.9 E582), each set apart by a thin line, wrapping only where the list is too narrow. */
  .chipline {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
  }
  .chipset {
    display: contents;
  }
  .chipsep {
    align-self: stretch;
    width: 1px;
    margin: 2px 3px;
    background: var(--line);
  }
  .todraw {
    display: flex;
    flex-direction: column;
    height: 100%;
    min-height: 0;
    background: var(--panel);
    border: 1px solid var(--line);
    border-radius: 6px;
    container-type: inline-size;
  }
  .head {
    display: flex;
    justify-content: space-between;
    padding: 8px 12px;
    border-bottom: 1px solid var(--line);
  }
  .title {
    font-size: 12px;
    font-weight: 600;
    letter-spacing: 0.06em;
    text-transform: uppercase;
    color: var(--text);
  }
  /* A list and a page (v0.9 E418), as Supplies has them; one under the other where it's docked narrow. */
  .split {
    flex: 1;
    min-height: 0;
    display: grid;
    grid-template-columns: minmax(260px, 340px) minmax(0, 1fr);
    gap: 10px;
    padding: 10px;
  }
  .split.led {
    grid-template-columns: minmax(300px, 500px) minmax(0, 1fr);
  }
  @container (max-width: 640px) {
    .split,
    .split.led {
      grid-template-columns: minmax(0, 1fr);
      grid-auto-rows: minmax(200px, auto);
    }
  }
  .list {
    min-height: 0;
  }
  /* Across the window over both panes (v0.9 E582): the search as wide as the list under it, its controls beside it; its
     lines from the left, the chips under the search (10:28), not centred as a list head's one line is (pattern.css). */
  .todraw .find {
    flex-direction: column;
    align-items: stretch;
    gap: 6px;
    margin: 0 10px;
    padding: 8px 0;
  }
  .find .findline input {
    flex: 0 1 340px;
    width: auto;
  }
  .find .pt-chip {
    padding: 1px 10px;
    font-size: 12px;
  }
  .ghead {
    display: flex;
    align-items: baseline;
    gap: 6px;
    width: 100%;
    padding: 6px 10px;
    border: none;
    border-bottom: 1px solid var(--line);
    border-radius: 0;
    background: var(--raised);
    text-align: left;
    font-size: 13px;
  }
  .caret {
    width: 1em;
    color: var(--text-3);
  }
  .trow {
    display: grid;
    grid-template-columns: 1.2em 6.5em minmax(0, 1fr) auto 26px;
    align-items: center;
    gap: 6px;
    padding: 4px 8px 4px 12px;
    border-bottom: 1px solid var(--line);
    font-size: 13px;
    min-height: 32px;
    cursor: pointer;
  }
  /* By IO module: the channel first, its plant and points in full. */
  .trow.led {
    grid-template-columns: 1.2em 5.2em minmax(0, 13.6em) minmax(0, 1fr) auto 26px;
  }
  .trow .lead {
    font-size: 12px;
    color: var(--text-2);
    white-space: nowrap;
  }
  .trow.held .tag,
  .trow.held .what,
  .trow.held .lead {
    color: var(--text-3);
    font-weight: 400;
  }
  .run {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    font-size: 12.5px;
    white-space: nowrap;
  }
  .trow .tag {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .trow .what {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    font-size: 12px;
  }
  .count {
    font-size: 12px;
    color: var(--text-2);
    white-space: nowrap;
  }
  .place {
    padding: 3px;
  }
  .page {
    min-height: 0;
    overflow: auto;
    border: 1px solid var(--line);
    border-radius: 6px;
    background: var(--panel);
  }
  .phead {
    padding: 10px 12px;
    border-bottom: 1px solid var(--line);
  }
  .grow {
    flex: 1;
  }
  .pline {
    margin: 0;
    padding: 6px 12px;
    font-size: 12px;
    border-bottom: 1px solid var(--line);
  }
  .pts {
    width: 100%;
    border-collapse: collapse;
    font-size: 13px;
  }
  .pts th {
    text-align: left;
    font-size: 12px;
    font-weight: 600;
    color: var(--text-2);
    padding: 6px 8px;
    border-bottom: 1px solid var(--line);
  }
  .pts td {
    padding: 5px 8px;
    border-bottom: 1px solid var(--line);
    vertical-align: top;
  }
  .pts td.name {
    font-weight: 600;
  }
  .pts .line {
    display: flex;
    align-items: center;
    gap: 5px;
    min-height: 22px;
    white-space: nowrap;
  }
  .small {
    padding: 0 8px;
    font-size: 12px;
    margin-left: 4px;
  }
  .foot {
    padding: 8px 12px;
  }
  .dot {
    color: var(--error);
    font-size: 11px;
  }
  .tick {
    color: var(--good);
  }
  .amber {
    color: var(--warn);
  }
  .what {
    color: var(--text-2);
  }
  .dim {
    color: var(--text-3);
  }
  .pins {
    padding: 8px 12px 10px;
    background: var(--raised);
    border-bottom: 1px solid var(--line);
    display: flex;
    flex-direction: column;
    gap: 6px;
  }
  .pins label {
    display: flex;
    flex-direction: column;
    gap: 3px;
    font-size: 12px;
    color: var(--text-2);
  }
  .pins input {
    font-family: ui-monospace, Consolas, monospace;
  }
  .buttons {
    display: flex;
    gap: 6px;
  }
  .primary {
    background: var(--fill);
    border-color: var(--fill);
    color: var(--on-fill);
  }
  .hint {
    font-size: 12px;
    color: var(--text-3);
    font-weight: normal;
    margin: 0;
  }
  .hint.pad {
    padding: 10px 12px;
  }
</style>
