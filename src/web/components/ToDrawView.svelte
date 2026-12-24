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
  import { channelText, channelTypes, goesTo, needsPins, pointOnChannel, pointType, suggestPins, toDraw, type ToDraw } from "../../core/design";
  import { channelsDrawn, makerModel, moduleOnRail, moduleTypeName, pointsDrawn, SECTION_NAMES, sectionLeft, type DrawnAt } from "../../core/modules";
  import { plantLabel, setQuickEntry } from "../../core/ops";
  import { isPowerForm } from "../../core/points";
  import { startPlacing, startPlacingSets } from "../placing";
  import { allGroups, blockSheets, setTags, setsCount } from "../../core/runs";
  import { portsText } from "../../core/equipment";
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
  const eqLeft = $derived(lists.equipment.filter((x) => !x.sheets.length));
  const panelLeft = $derived(lists.panel.filter((x) => x.left));
  /** Comms-only plant is left while it's on no network (v0.9 E418): it's drawn on the network sheet, or nowhere. */
  const netLeft = $derived(lists.network.filter((x) => !x.net));
  const total = $derived(lists.plant.length + lists.panel.length + lists.modules.length + runs.length + lists.network.length + lists.equipment.length);
  const left = $derived(plantLeft.length + panelLeft.length + modsLeft.length + runsLeft.length + netLeft.length + eqLeft.length);

  /** The plant whose pins are being given, and the line being edited. */
  let pinning: { id: string; spec: string } | null = $state(null);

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

  function place(t: ToDraw) {
    if (!t.item.module && needsPins(t.item)) {
      pinning = { id: t.item.id, spec: suggestPins(t.item) };
      picked = t.item.id;
      return;
    }
    // The window folds away while you place (v0.8 E280), and comes back as it was once placed or cancelled.
    if (startPlacing(editor, t.item)) editor.todrawAway = true;
  }

  function pinAndPlace(e: SubmitEvent) {
    e.preventDefault();
    if (!pinning) return;
    const { id, spec } = pinning;
    if (!editor.apply((p) => setQuickEntry(p, id, spec))) return;
    pinning = null;
    const item = editor.project.plant.find((p) => p.id === id);
    if (!item) return;
    if (needsPins(item)) {
      editor.flash("Every point needs a terminal: give the ones left out their terminals");
      pinning = { id, spec: suggestPins(item) };
      return;
    }
    if (startPlacing(editor, item)) editor.todrawAway = true;
  }

  // ---------------------------------------------------------------------------------------------------------------
  // The list (v0.9 E418): its groups in the ruling's order, a row each, found by its tag or what it is, by All, Left
  // or Drawn; a group folds by its head.

  type GroupKey = "field" | "panel" | "modules" | "runs" | "network" | "equipment";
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
    net?: { item: PlantItem; net?: string };
  }
  const GROUPS: { key: GroupKey; name: string; hint?: string; empty?: string }[] = [
    { key: "field", name: "Field plant", empty: "No field plant in Design yet." },
    { key: "panel", name: "Panel plant", hint: "in the panel: place above the boundary" },
    { key: "modules", name: "Modules", empty: "No controller modules yet." },
    { key: "runs", name: "Network runs", hint: "a block each" },
    { key: "network", name: "On the network", hint: "comms only: drawn on the network sheet, not a schematic" },
    { key: "equipment", name: "Equipment", hint: "a block each" },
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
    return ss.length > 1 ? `${setTags(ss[0]!).split(" to ")[0]} to ${setTags(ss[ss.length - 1]!).split(" to ").at(-1)}` : setTags(ss[0]!);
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
    })),
  ]);

  let q = $state("");
  let chip: "all" | "left" | "drawn" = $state("all");
  let folded = $state(new Set<GroupKey>());
  let picked: string | null = $state(null);
  const found = $derived.by(() => {
    const k = q.trim().toLowerCase();
    return k ? rows.filter((r) => `${r.tag} ${r.what}`.toLowerCase().includes(k)) : rows;
  });
  const shown = $derived(found.filter((r) => chip === "all" || (chip === "left") === r.left));
  /** The picked row: the one clicked, else the first left in sight, else the first. */
  const page = $derived(rows.find((r) => r.key === picked) ?? shown.find((r) => r.left) ?? shown[0] ?? null);
  function fold(g: GroupKey) {
    const next = new Set(folded);
    if (next.has(g)) next.delete(g);
    else next.add(g);
    folded = next;
  }
  function placeRow(r: Row) {
    picked = r.key;
    if (r.run) {
      if (startPlacingSets(editor, r.run.group.id)) editor.todrawAway = true;
    } else if (r.t) place(r.t);
  }
  const placeTitle = (r: Row) =>
    r.run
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
  const chanBadge = (m: PlantItem, c: IoPoint) => {
    const ts = channelTypes(m, c);
    return ts.length === 1 ? ts[0] : ts.length === 2 ? "UI" : ts.length > 2 ? "UIO" : undefined;
  };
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
  <div class="split">
    <div class="pt-slist list">
      <div class="pt-lhead find">
        <input type="search" bind:value={q} placeholder="Find plant, a network or equipment…" aria-label="Find" />
        <div class="pt-chips">
          <button class="pt-chip" class:on={chip === "all"} onclick={() => (chip = "all")}>All {found.length}</button>
          <button class="pt-chip" class:on={chip === "left"} onclick={() => (chip = "left")}>Left {found.filter((r) => r.left).length}</button>
          <button class="pt-chip" class:on={chip === "drawn"} onclick={() => (chip = "drawn")}>Drawn {found.filter((r) => !r.left).length}</button>
        </div>
      </div>
      {#each GROUPS as g (g.key)}
        {@const all = rows.filter((r) => r.group === g.key)}
        {@const mine = shown.filter((r) => r.group === g.key)}
        <!-- A group shows while it has a row in sight; Field plant and Modules say they're empty, unfiltered. -->
        {#if mine.length || (!q.trim() && chip === "all" && (all.length || g.empty))}
          <button class="ghead" onclick={() => fold(g.key)} aria-expanded={!folded.has(g.key)} title={g.hint ?? ""}>
            <span class="caret">{folded.has(g.key) ? "▸" : "▾"}</span>
            <strong>{g.name}</strong>
            <span class="hint">{all.filter((r) => r.left).length} of {all.length} left</span>
          </button>
          {#if !folded.has(g.key)}
            {#each mine as r (r.key)}
              <div class="pt-srow trow" class:picked={page?.key === r.key} role="button" tabindex="0" title={r.title} onclick={() => (picked = r.key)} onkeydown={(e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), (picked = r.key))}>
                {#if r.left}<span class="dot">●</span>{:else}<span class="tick">✓</span>{/if}
                <strong class="tag">{r.tag}</strong>
                <span class="what">{r.what}</span>
                <span class="count" class:dim={!r.left}>{r.count}</span>
                {#if r.left && r.group !== "network"}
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
          {#if t.left}<button disabled={editor.simulating} onclick={() => place(t)} title={needsPins(t.item) ? "Give it terminals, then place it on a sheet in Draft" : half(t) ? `Place its ${SECTION_NAMES[sectionLeft(editor.project, t.item)!]} on the open sheet in Draft` : "Place it on the open sheet in Draft"}>Place on sheet</button>{/if}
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
                      {#if d.at}<span class="tick">✓</span> {atText(d.at)}{:else}<span class="dot">●</span> <span class="amber">not yet</span>{#if t.left}<button class="small" disabled={editor.simulating} onclick={() => place(t)} title={needsPins(t.item) ? "Give it terminals, then place it" : "Place the view that holds it on the open sheet in Draft"}>Place</button>{/if}{/if}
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
        <p class="hint foot">Place puts the view that holds a point on the open sheet in Draft, as the list's place does for the whole plant: a plant is drawn once, a section at a time.</p>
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
  @container (max-width: 640px) {
    .split {
      grid-template-columns: minmax(0, 1fr);
      grid-auto-rows: minmax(200px, auto);
    }
  }
  .list {
    min-height: 0;
  }
  .find {
    flex-direction: column;
    align-items: stretch;
    gap: 6px;
  }
  .find input {
    width: 100%;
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
