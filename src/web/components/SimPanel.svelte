<script lang="ts">
  /**
   * Simulate's panel (v0.8 E113, docs/design-simulate-panel.md). Always in view at the top: the clock bar
   * (time, Run/Pause, speed, Next timer, Reset) with *Amps / VA* at its end, then faults in red and warnings
   * in amber. Under them the tabs: Operate (what's clicked), Watch (what responds), Power (each supply and
   * what it feeds, as a tree) and Expectations. On every tab: *This sheet / All sheets*, a search, and a
   * sort. Where it was left is the editor's while the project is open (`editor.simPanel`).
   */
  import { held } from "../keys";
  import { LIVE_NO_COLOUR, SIM_LOOK } from "../livecolours";
  import { describeExpectation, things } from "../../core/points";
  import type { Editor } from "../editor.svelte";
  import type { Simulator } from "../sim.svelte";
  import { deviceFigureLines, deviceOver, highestPole, loadFigureLines, loadText, noDrawLoads, noDrawText, overRating, overText, supplyFigureLines, ampsText, type LoadFigure } from "../../core/supplyload";
  import { ampsRating } from "../../core/devices";
  import { unsupplied } from "../../core/sim";
  import { panelRows, pointView, powerRows, type PanelRow, type PowerRow } from "../../core/simpanel";
  import { doorSheetParts } from "../../core/ga";

  let { editor, sim, onexpectations }: { editor: Editor; sim: Simulator; onexpectations?: () => void } = $props();

  const place = $derived(editor.simPanel);
  const s = $derived(sim.state);
  const exps = $derived(editor.project.expectations);
  const judged = $derived.by(() => {
    void s;
    return sim.judged(exps);
  });
  const rows = $derived(panelRows(editor.project, sim.circuit));
  const loadsOn = $derived(sim.loads);
  const power = $derived(loadsOn ? powerRows(editor.project, sim.circuit, loadsOn.tree) : []);
  const sheetNow = $derived(editor.page.number);
  const sheetName = (n: number | undefined) => {
    const pg = editor.project.pages.find((p) => p.number === n);
    return pg ? `Sheet ${pg.number}${pg.title ? ` · ${pg.title}` : ""}` : "Not on a sheet";
  };

  // --- What each row says now --------------------------------------------------------------------------
  type Tone = "on" | "lit" | "idle" | "timing" | "none" | "ok" | "bad" | "wait";
  function stateOf(r: PanelRow): { text: string; tone: Tone } {
    void s;
    switch (r.kind) {
      case "toggle":
      case "select":
      case "press": {
        const v = sim.value(r.ref);
        const i = sim.circuit.inputs.find((x) => x.el === r.ref);
        const text = r.kind === "press" ? (v ? "Held" : "Press") : r.kind === "select" ? (i?.positions?.[v] ?? `Pos ${v + 1}`) : v ? "On" : "Off";
        return { text, tone: v ? "on" : "idle" };
      }
      case "flag": {
        const f = sim.flagOf(r.ref);
        return { text: f === "now" ? "Over at once" : f ? "Flagged" : "Flag", tone: f ? "on" : "idle" };
      }
      case "coil":
      case "timer": {
        const left = sim.remaining(r.ref);
        if (r.kind === "timer" && left !== null) return { text: `${left.toFixed(1)} s left`, tone: "timing" };
        if (r.kind === "timer" && s.timed[r.ref]) return { text: "Timed out", tone: "on" };
        if (s.flags[r.ref]) return { text: "Flagged", tone: "on" };
        return s.energised[r.ref] ? { text: "On", tone: "on" } : { text: "Off", tone: "idle" };
      }
      case "lamp":
        return s.lamps[r.ref] ? { text: "Lit", tone: "lit" } : { text: "Off", tone: "idle" };
      case "input": {
        const c = sim.inputColour(r.ref, exps, judged);
        const on = sim.isOn(r.ref);
        return { text: r.runs ? (on ? "Running" : "Off") : on ? "Sees on" : "Sees off", tone: c === "ok" ? "ok" : c === "bad" ? "bad" : c === "wait" ? "wait" : on ? "on" : "idle" };
      }
      case "backup":
        // A power in/out (v0.8 E174): giving while it backs its wires up, taking while something else feeds them.
        return s.energised[`${r.ref}:backup`] ? { text: "Giving", tone: "on" } : s.energised[r.ref] ? { text: "Taking", tone: "idle" } : { text: "Off", tone: "idle" };
      case "unset":
        return { text: "Not set up", tone: "none" };
      case "expect": {
        const j = judged.get(r.ref);
        // Waiting on a delay the drawing sets (v0.8 E203), amber, with the seconds left: Held or Broken once it's up.
        const e = j === "wait" ? exps.find((x) => x.id === r.ref) : undefined;
        const left = e ? sim.waitLeft(e) : null;
        return j === "ok" ? { text: "Held", tone: "ok" } : j === "bad" ? { text: "Broken", tone: "bad" } : { text: left !== null ? `Waiting, ${Math.ceil(left)} s` : "Waiting", tone: "wait" };
      }
    }
  }
  /** Operate rows are clicked: a push button held while the mouse is down, Shift+click holding it. */
  const operable = (r: PanelRow) => r.tab === "operate";
  /** What a switch, breaker or isolator feeds (v0.9 E396), as things start: a line under its name, or one a position. */
  const feedsOf = (r: PanelRow) => (operable(r) && r.kind !== "flag" ? (sim.feeds?.get(r.ref) ?? []) : []);

  // --- When each row last changed, for *Changed first*: in real seconds, as the clock stands still with no timer
  let changed: Record<string, number> = $state({});
  let last: Record<string, string> = {};
  let tick = $state(0);
  $effect(() => {
    const id = setInterval(() => (tick = performance.now()), 1000);
    return () => clearInterval(id);
  });
  $effect(() => {
    void s;
    const t = performance.now();
    const now: Record<string, string> = {};
    for (const r of rows) if (r.tab !== "expect") now[r.key] = stateOf(r).text;
    // Reset forgets what changed.
    if (!sim.log.length && Object.keys(changed).length) changed = {};
    const next = { ...changed };
    let moved = false;
    for (const [k, v] of Object.entries(now)) {
      if (k in last && last[k] !== v) {
        next[k] = t;
        moved = true;
      }
    }
    last = now;
    if (moved) changed = next;
  });
  const ago = (k: string) => {
    if (!(k in changed)) return "not changed yet";
    const secs = Math.round((Math.max(tick, performance.now()) - changed[k]!) / 1000);
    return secs < 2 ? "changed just now" : secs < 120 ? `changed ${secs} s ago` : `changed ${Math.round(secs / 60)} min ago`;
  };

  // --- Finding -----------------------------------------------------------------------------------------
  const match = (r: { tag: string; label: string }) => {
    const q = place.q.trim().toLowerCase();
    return !q || `${r.tag} ${r.label}`.toLowerCase().includes(q);
  };
  /** On a layout sheet, what its door works (v0.8 E259): *This sheet* lists those, through its details too. */
  const doorParts = $derived(doorSheetParts(editor.project, editor.page));
  const here = (sheet: number | undefined, r?: { ref: string; at?: string }) =>
    place.scope === "all" || (doorParts ? !!r && doorParts.has(r.at ?? r.ref) : sheet === sheetNow);
  const inTab = (r: PanelRow, tab: string) => r.tab === tab && here(r.sheet, r) && match(r);
  /** The Power tab's rows: on *This sheet*, those on it and what feeds them; each says how many under it are elsewhere. */
  const powerShown = $derived.by(() => {
    const keep = new Set<string>();
    const by = new Map(power.map((r) => [r.ref, r] as const));
    for (const r of power) {
      if (!here(r.sheet, r) || !match(r)) continue;
      for (let x: PowerRow | undefined = r; x && !keep.has(x.ref); x = x.parent ? by.get(x.parent) : undefined) keep.add(x.ref);
    }
    return power.filter((r) => keep.has(r.ref)).map((r) => ({ ...r, off: !here(r.sheet, r), elsewhere: power.filter((k) => !keep.has(k.ref) && nearestShown(k, keep, by) === r.ref).length }));
  });
  function nearestShown(r: PowerRow, keep: Set<string>, by: Map<string, PowerRow>): string | undefined {
    for (let x = r.parent ? by.get(r.parent) : undefined; x; x = x.parent ? by.get(x.parent) : undefined) if (keep.has(x.ref)) return x.ref;
    return undefined;
  }
  const TABS = [
    ["pinned", "★ Pinned"],
    ["operate", "Operate"],
    ["watch", "Watch"],
    ["power", "Power"],
    ["expect", "Expectations"],
  ] as const;
  // --- Pins (v0.8 E113): kept in the file, in the order pinned; a pin saves and isn't an undo step ------
  const pins = $derived(editor.project.simPins ?? []);
  const pinned = (key: string) => pins.includes(key);
  /** What's pinned, whichever tab it's from and whatever sheet it's on, found by the search. */
  const pinnedRows = $derived.by(() => {
    const byKey = new Map<string, { row?: PanelRow; power?: PowerRow }>();
    for (const r of rows) byKey.set(r.key, { row: r });
    for (const r of power) byKey.set(r.key, { power: r });
    return pins.map((k) => byKey.get(k)).filter((x): x is { row?: PanelRow; power?: PowerRow } => !!x && match((x.row ?? x.power)!));
  });
  const count = (tab: string) => (tab === "pinned" ? pinnedRows.length : tab === "power" ? powerShown.filter((r) => !r.off).length : rows.filter((r) => inTab(r, tab)).length);

  // --- Sorting and grouping ----------------------------------------------------------------------------
  const listed = $derived.by(() => {
    void changed;
    const list = rows.filter((r) => inTab(r, place.tab));
    if (place.sort === "name") return [{ key: "", name: "", rows: list.sort((a, b) => `${a.tag} ${a.label}`.localeCompare(`${b.tag} ${b.label}`, undefined, { numeric: true })) }];
    if (place.sort === "changed") return [{ key: "", name: "", rows: list.sort((a, b) => (changed[b.key] ?? -1) - (changed[a.key] ?? -1) || a.order - b.order) }];
    list.sort((a, b) => a.order - b.order);
    const groups: { key: string; name: string; rows: PanelRow[] }[] = [];
    for (const r of list) {
      const key = `sheet:${r.sheet ?? "-"}`;
      let g = groups.find((x) => x.key === key);
      if (!g) groups.push((g = { key, name: sheetName(r.sheet), rows: [] }));
      g.rows.push(r);
    }
    return groups;
  });
  const fold = (k: string) => (place.folded = place.folded.includes(k) ? place.folded.filter((x) => x !== k) : [...place.folded, k]);
  const isFolded = (k: string) => place.folded.includes(k);
  /** A Power row is hidden while anything above it is folded. */
  const powerVisible = $derived.by(() => {
    const by = new Map(power.map((r) => [r.ref, r] as const));
    return powerShown.filter((r) => {
      for (let x = r.parent ? by.get(r.parent) : undefined; x; x = x.parent ? by.get(x.parent) : undefined) if (isFolded(`power:${x.ref}`)) return false;
      return true;
    });
  });

  // --- Figures -----------------------------------------------------------------------------------------
  const unit = $derived(editor.simUnit);
  const loadLine = (l: LoadFigure) => (l.drawn ? loadFigureLines(l, unit)[0]! : "No draw set: it counts as 0");
  function figure(r: PowerRow): { lines: string[]; pill?: string; tone: Tone | "warn"; bar?: number; why?: string } {
    if (!loadsOn) return { lines: [], tone: "idle" };
    if (r.kind === "supply") {
      const x = loadsOn.supplies.find((y) => y.id === r.ref);
      if (!x) return { lines: [], tone: "idle" };
      if (x.dead) return { lines: ["Nothing feeds it"], pill: "Dead", tone: "none" };
      const o = overRating(x);
      return { lines: supplyFigureLines(x, unit), tone: o.live || o.max ? "warn" : "idle", ...(x.ratingVa ? { bar: x.worstVa / x.ratingVa } : {}), ...(x.ratingVa ? {} : { pill: "Site" }), ...(x.why ? { why: x.why } : {}) };
    }
    if (r.kind === "device") {
      const d = loadsOn.devices.find((y) => y.id === r.ref);
      if (!d) return { lines: [], tone: "idle" };
      const o = deviceOver(d);
      const hi = highestPole(d.poles.worst);
      return { lines: deviceFigureLines(d, unit), tone: o.live || o.max ? "warn" : "idle", ...(d.ratedA && !Number.isNaN(hi) ? { bar: hi / d.ratedA } : {}), ...(d.ratedA ? {} : { pill: "No rating" }), ...(d.why ? { why: d.why } : {}) };
    }
    const l = loadsOn.loads.find((y) => y.id === r.ref);
    if (!l) return { lines: [], tone: "idle" };
    return { lines: [loadLine(l)], tone: l.drawn ? "idle" : "none", pill: l.drawn ? "Load" : "No draw", ...(l.why ? { why: l.why } : {}) };
  }

  // --- Faults and warnings, above the tabs -------------------------------------------------------------
  const list = $derived(things(editor.project));
  const alerts = $derived.by(() => {
    const out: { key: string; red: boolean; text: string; at?: string; ids?: string[]; devices?: string[] }[] = [];
    if (unsupplied(sim.circuit)) out.push({ key: "unsupplied", red: true, text: "Nothing supplies this project: draw an Incoming supply." });
    if (s.short) out.push({ key: "short", red: true, text: "Short circuit: the supply is shorted to 0V through closed contacts." });
    if (s.unstable) out.push({ key: "chatter", red: true, text: "The circuit doesn't settle: relays chatter." });
    for (const e of exps) {
      if (e.kind !== "never" || judged.get(e.id) !== "bad") continue;
      const ref = e.when[0]?.ref ?? "";
      out.push({ key: `never:${e.id}`, red: true, text: `${describeExpectation(editor.project, e, list)}: it's happened.`, at: ref.startsWith("plant:") ? pointView(editor.project, ref)?.el.id : ref });
    }
    // Over a rating (v0.8 E107): a warning, amber; red is kept for faults.
    if (loadsOn) {
      for (const x of loadsOn.supplies) {
        const fig = (va: number) => loadText(va, unit, x.volts, !!x.phases);
        const t = overText(x.name, overRating(x), fig(x.liveVa ?? 0), fig(x.worstVa), fig(x.ratingVa ?? 0));
        if (t) out.push({ key: `over:${x.id}`, red: false, text: `Warning: ${t}.`, at: x.id.startsWith("plant:") ? pointView(editor.project, x.id)?.el.id : x.id });
      }
      for (const d of loadsOn.devices) {
        const amps = (a: number) => (Number.isNaN(a) ? "-- A" : ampsText(a));
        const t = overText(d.name, deviceOver(d), amps(highestPole(d.poles.live)), amps(highestPole(d.poles.worst)), ampsRating(d.ratedA ?? 0));
        // A controller's output (v0.8 E338) is a module's point: shown at its view.
        if (t) out.push({ key: `over:${d.id}`, red: false, text: `Warning: ${t}.`, at: d.id.startsWith("plant:") ? pointView(editor.project, d.id)?.el.id : d.id });
      }
      // Loads with no draw (v0.8 E118): one amber line counting them. They count as 0. Those with a device whose draw
      // isn't set open the Devices window on it (v0.8 E164); those with no device at all are counted apart and picked
      // on the drawing, each to be given one.
      const none = loadsOn.loads.filter((l) => !l.drawn);
      if (none.length) {
        const { devices, bare } = noDrawLoads(editor.project, none);
        const ids = [...new Set(bare.map((l) => (l.id.startsWith("plant:") ? pointView(editor.project, l.id)?.el.id : l.id)).filter((x): x is string => !!x))];
        out.push({ key: "nodraw", red: false, text: `${noDrawText(none.length)}${bare.length ? `; ${bare.length} ${bare.length === 1 ? "has" : "have"} no device` : ""}.`, ids, devices });
      }
    }
    return out;
  });
  const alertsShown = $derived(place.more ? alerts : alerts.slice(0, 3));

  // --- Going to a part, and ringing it on hover --------------------------------------------------------
  const go = (at: string | undefined) => at && editor.goTo(at);
  /** Picks several parts (v0.8 E118): goes to the first one's sheet and picks those on it. */
  const pick = (ids: string[]) => {
    editor.goTo(ids[0]!);
    editor.selection = ids.filter((id) => editor.page.elements.some((e) => e.id === id));
  };
  const ring = (at: string | undefined) => (editor.hoverRing = at ?? null);
  $effect(() => () => (editor.hoverRing = null));

  // --- The list keeps its scroll, a tab at a time ------------------------------------------------------
  let root: HTMLDivElement | undefined = $state();
  const scroller = () => {
    for (let e = root?.parentElement; e; e = e.parentElement) if (/(auto|scroll)/.test(getComputedStyle(e).overflowY)) return e;
    return undefined;
  };
  $effect(() => {
    const el = scroller();
    if (!el) return;
    const tab = place.tab;
    requestAnimationFrame(() => (el.scrollTop = place.scroll[tab] ?? 0));
    const keep = () => (place.scroll = { ...place.scroll, [tab]: el.scrollTop });
    el.addEventListener("scroll", keep, { passive: true });
    return () => el.removeEventListener("scroll", keep);
  });
  const sortLabel = { drawn: "As drawn", name: "Name", changed: "Changed first" } as const;
</script>

{#snippet control(r: PanelRow)}
  {@const st = stateOf(r)}
  {#if r.kind === "press"}
    <button
      class="pill op {st.tone}"
      title="Held while the mouse button is down; Alt+click to hold it on"
      onpointerdown={(e) => sim.hold(r.ref, held(e, "sim-latch") ? sim.value(r.ref) !== 1 : true)}
      onpointerup={(e) => !held(e, "sim-latch") && sim.hold(r.ref, false)}
      onpointerleave={(e) => e.buttons && !held(e, "sim-latch") && sim.hold(r.ref, false)}>{st.text}</button
    >
  {:else if r.kind === "flag"}
    <button class="pill op {st.tone}" title="Flag it by hand: its contacts go over, its coil unpowered (Alt+click puts a timer over at once)" onclick={(e) => sim.flag(r.ref, held(e, "sim-flag-now"))}>{st.text}</button>
  {:else}
    <button class="pill op {st.tone}" onclick={() => sim.operate(r.ref)}>{st.text}</button>
  {/if}
{/snippet}

{#snippet star(key: string, tag: string)}
  <button class="star" class:on={pinned(key)} onclick={() => editor.togglePin(key)} aria-label="{pinned(key) ? 'Unpin' : 'Pin'} {tag}" title={pinned(key) ? "Unpin it" : "Pin it to Pinned: pins are kept in the project"}>{pinned(key) ? "★" : "☆"}</button>
{/snippet}

{#snippet powerRow(r: PowerRow & { off?: boolean; elsewhere?: number }, tree: boolean)}
  {@const f = figure(r)}
  {@const kids = tree && r.under > 0}
  <div class="row tree" class:off={r.off} role="listitem" style:padding-left="{tree ? r.depth * 14 : 0}px" onmouseenter={() => ring(r.at)} onmouseleave={() => ring(undefined)}>
    {@render star(r.key, r.tag)}
    {#if kids}<button class="caret" onclick={() => fold(`power:${r.ref}`)} aria-label="{isFolded(`power:${r.ref}`) ? 'Open' : 'Fold'} {r.tag}">{isFolded(`power:${r.ref}`) ? "▸" : "▾"}</button>{:else if tree}<span class="caret"></span>{/if}
    <span class="who">
      <button class="go" onclick={() => go(r.at)}><strong>{r.tag}</strong>{#if r.label}<span class="label">{r.label}</span>{/if}</button>
      <!-- Why a figure is *-- A* (v0.8 E118), on hovering it. -->
      {#each f.lines as line, i (i)}<span class="sub" class:warn={f.tone === "warn"} class:why={!!f.why && line.includes("-- A")} title={f.why && line.includes("-- A") ? f.why : undefined}>{line}</span>{/each}
      {#if f.bar !== undefined}<span class="bar"><span class:warn={f.tone === "warn"} style:width="{Math.min(100, f.bar * 100)}%"></span></span>{/if}
      {#if (place.scope === "all" || !tree) && r.sheet && r.sheet !== sheetNow}<span class="sub">sh. {r.sheet}</span>{/if}
      {#if r.elsewhere}<span class="sub">{r.elsewhere} more on other sheets</span>{/if}
    </span>
    {#if f.pill}<span class="pill {f.tone}">{f.pill}</span>{:else if f.tone === "warn"}<span class="pill warn">Over</span>{/if}
  </div>
{/snippet}

{#snippet row(r: PanelRow)}
  {@const st = stateOf(r)}
  <div class="row" role="listitem" onmouseenter={() => ring(r.at)} onmouseleave={() => ring(undefined)}>
    {@render star(r.key, r.tag)}
    <span class="who">
      <button class="go" onclick={() => go(r.at)} title={r.at ? "Show it on the drawing" : "Not on a sheet"}><strong>{r.tag}</strong>{#if r.label}<span class="label">{r.label}</span>{/if}</button>
      {#if r.sub || place.sort === "changed"}<span class="sub">{[r.sub, place.sort === "changed" ? `${ago(r.key)}${place.scope === "all" && r.sheet ? ` · sh. ${r.sheet}` : ""}` : ""].filter(Boolean).join(" · ")}</span>{/if}
      <!-- What it feeds or switches (v0.9 E396): every wire on hovering it. -->
      {#each feedsOf(r) as f, i (i)}<span class="sub feeds" title={f.title}>{f.text}</span>{/each}
    </span>
    {#if operable(r)}{@render control(r)}{:else}<span class="pill {st.tone}">{st.text}</span>{/if}
  </div>
{/snippet}

<div class="sim" bind:this={root}>
  <div class="head">
    <div class="clock">
      <strong>{s.t.toFixed(1)} s</strong>
      <button onclick={() => (sim.running = !sim.running)}>{sim.running ? "Pause" : "Run"}</button>
      <select bind:value={sim.speed} title="Clock speed">
        <option value={1}>1×</option>
        <option value={10}>10×</option>
        <option value={60}>60×</option>
      </select>
      <button onclick={() => sim.waitForTimer()} title="Jump to when the next timer finishes">Next timer</button>
      <button onclick={() => sim.reset()}>Reset</button>
      <span class="grow"></span>
      <!-- What load figures print on the sheet (v0.8 E113): the viewer's setting, as Amps / VA is. -->
      <label class="figs" title="What load figures print on the sheet in Simulate: Power lists them all, whatever's shown">Figures
        <select bind:value={editor.simFigures}>
          <option value="all">All</option>
          <option value="supplies">Supplies only</option>
          <option value="loads">Loads only</option>
          <option value="protection">Protection only</option>
          <option value="none">None</option>
        </select>
      </label>
      <!-- Every load figure in the unit picked, on the sheet and here (v0.8 E103): the viewer's setting. -->
      <span class="seg" role="group" aria-label="Amps / VA">
        <button class:on={unit === "A"} onclick={() => (editor.simUnit = "A")}>Amps</button><button class:on={unit === "VA"} onclick={() => (editor.simUnit = "VA")}>VA</button>
      </span>
    </div>
    {#if alerts.length}
      <div class="alerts">
        {#each alertsShown as a (a.key)}
          <div class="alert" class:red={a.red}>
            <span>{a.text}</span>
            {#if a.at}<button class="show" onclick={() => go(a.at)} onmouseenter={() => ring(a.at)} onmouseleave={() => ring(undefined)}>Show it</button>{:else}
              {#if a.devices?.length}<button class="show" onclick={() => editor.openDevices(a.devices!)} title="The Devices window, its devices whose draw isn't set first, to type each in">Edit in Devices</button>{/if}
              {#if a.ids?.length}<button class="show" onclick={() => pick(a.ids!)} title={a.devices?.length ? "The loads with no device, on the drawing, each to be given one" : undefined}>{a.devices?.length ? "Pick those with none" : "Pick them"}</button>{/if}
            {/if}
          </div>
        {/each}
        {#if alerts.length > 3}
          <button class="more" onclick={() => (place.more = !place.more)}>{place.more ? "Fewer ▴" : `${alerts.length - 3} more ▾`}</button>
        {/if}
      </div>
    {/if}
    <div class="tabs" role="tablist">
      {#each TABS as [id, label] (id)}
        <button role="tab" aria-selected={place.tab === id} class:on={place.tab === id} onclick={() => (place.tab = id)}>{label} <span class="n">{count(id)}</span></button>
      {/each}
    </div>
    <div class="find">
      <span class="seg" role="group" aria-label="This sheet or all sheets">
        <button class:on={place.scope === "this"} onclick={() => (place.scope = "this")} title="Only what's on the sheet in view">This sheet</button><button class:on={place.scope === "all"} onclick={() => (place.scope = "all")}>All sheets</button>
      </span>
      <input type="search" placeholder="Find…" bind:value={place.q} aria-label="Find a tag, label or plant" />
      {#if place.tab !== "power" && place.tab !== "pinned"}
        <select bind:value={place.sort} aria-label="Sort">
          {#each Object.entries(sortLabel) as [v, l] (v)}<option value={v}>{l}</option>{/each}
        </select>
      {/if}
    </div>
  </div>

  <div class="list" role="list">
    {#if place.tab === "power"}
      {#if !loadsOn}
        <p class="hint">Give devices a draw (VA) or a rating, in Design's Devices view, and each supply's load shows here, with what it feeds under it.</p>
      {:else if !powerVisible.length}
        <p class="hint">{place.scope === "this" ? "Nothing on this sheet carries power: try All sheets." : "Nothing matches."}</p>
      {/if}
      {#each powerVisible as r (r.key)}{@render powerRow(r, true)}{/each}
    {:else if place.tab === "pinned"}
      {#if !pinnedRows.length}
        <p class="hint">{pins.length ? "Nothing pinned matches." : "Nothing pinned yet: ☆ on any row pins it here, whichever tab it's on. Pins are kept in the project."}</p>
      {/if}
      {#each pinnedRows as x ((x.row ?? x.power)!.key)}
        {#if x.row}{@render row(x.row)}{:else if x.power}{@render powerRow(x.power, false)}{/if}
      {/each}
    {:else}
      {#if !listed.some((g) => g.rows.length)}
        <p class="hint">{place.q ? "Nothing matches." : place.scope === "this" ? `Nothing to ${place.tab === "operate" ? "operate" : place.tab === "watch" ? "watch" : "judge"} on this sheet: try All sheets.` : place.tab === "expect" ? "No expectations yet." : "Nothing here."}</p>
      {/if}
      {#each listed as g (g.key)}
        {#if g.name && place.scope === "all"}
          <button class="sheet" onclick={() => fold(g.key)}>{isFolded(g.key) ? "▸" : "▾"} {g.name} <span class="n">{g.rows.length}</span></button>
        {/if}
        {#if !(g.name && place.scope === "all" && isFolded(g.key))}
          {#each g.rows as r (r.key)}{@render row(r)}{/each}
        {/if}
      {/each}
      {#if place.tab === "expect" && onexpectations}<button class="small" onclick={onexpectations}>Expectations…</button>{/if}
    {/if}
  </div>
  <!-- How wires draw (v0.8 E202): what thin grey, thick, the glow and the dashes mean. Red is a fault's. Each swatch
       drawn as the sheet draws it, from the same values (E228). -->
  <div class="key" aria-label="Key">
    <span><svg width="26" height="8"><line x1="1" y1="4" x2="25" y2="4" stroke={SIM_LOOK.dead} stroke-width="1" /></svg>Dead</span>
    <span><svg width="26" height="8"><line x1="1" y1="4" x2="25" y2="4" stroke={SIM_LOOK.glow} stroke-opacity={SIM_LOOK.glowOpacity} stroke-width="6.2" /><line x1="1" y1="4" x2="25" y2="4" stroke="#6b3d1e" stroke-width="2.4" /></svg>Live, in its own colour</span>
    <span><svg width="26" height="8"><line x1="1" y1="4" x2="25" y2="4" stroke={SIM_LOOK.glow} stroke-opacity={SIM_LOOK.glowOpacity} stroke-width="6.2" /><line x1="1" y1="4" x2="25" y2="4" stroke={LIVE_NO_COLOUR} stroke-width="2.4" /></svg>Live, no colour set</span>
    <span><svg width="26" height="8"><line x1="1" y1="4" x2="25" y2="4" stroke="#1a1a1a" stroke-width="2.4" /><line x1="1" y1="4" x2="25" y2="4" stroke="#fff" stroke-width="0.8" stroke-dasharray="2 4" /></svg>Current flowing</span>
    <span><svg width="26" height="8"><rect x="1" y="1" width="24" height="6" rx="1" fill="none" stroke="#d42020" stroke-width="1.2" /></svg>Red: a fault</span>
  </div>
  <p class="hint">
    Click switches, selectors and plant outputs on the drawing (outlined in orange), or their rows under Operate. A push button is held while the mouse is down (Alt+click holds it until clicked again). Click a coil or timer to flag it by hand: its contacts go over, its coil unpowered (Alt+click puts a timer over at once). Click a fuse, or a fused or knife terminal, to open it. Plant inputs turn green when they see what's expected, red when they don't. Double-click a contact or link end to follow it; a coil's contact table goes to each of its contacts.
  </p>
</div>

<style>
  .sim {
    display: flex;
    flex-direction: column;
    font-size: 13px;
  }
  .head {
    position: sticky;
    top: 0;
    z-index: 1;
    background: var(--panel);
    padding: 8px 10px 0;
    display: flex;
    flex-direction: column;
    gap: 6px;
    border-bottom: 1px solid var(--line);
  }
  .clock {
    display: flex;
    gap: 4px;
    align-items: center;
    flex-wrap: wrap;
  }
  .clock strong {
    min-width: 4em;
  }
  .grow {
    flex: 1;
  }
  .figs {
    font-size: 12px;
    color: var(--text-2);
    display: inline-flex;
    gap: 3px;
    align-items: center;
  }
  .figs select {
    font-size: 12px;
  }
  .star {
    border: none;
    background: none;
    padding: 0 2px;
    color: var(--text-3);
    font-size: 13px;
    flex: none;
    align-self: flex-start;
    cursor: pointer;
  }
  .star.on {
    color: var(--warn);
  }
  .seg {
    display: inline-flex;
    border: 1px solid var(--line);
    border-radius: 4px;
    overflow: hidden;
  }
  .seg button {
    border: none;
    border-radius: 0;
    background: var(--button);
    padding: 1px 7px;
    font-size: 12px;
  }
  .seg button + button {
    border-left: 1px solid var(--line);
  }
  .seg button.on {
    background: var(--fill);
    color: var(--on-fill);
  }
  .alerts {
    display: flex;
    flex-direction: column;
    gap: 3px;
  }
  .alert {
    display: flex;
    gap: 6px;
    align-items: flex-start;
    font-size: 12px;
    border-radius: 4px;
    padding: 3px 6px;
    background: var(--warn-bg);
    border: 1px solid var(--warn);
    color: var(--warn);
  }
  .key {
    display: flex;
    flex-wrap: wrap;
    gap: 4px 12px;
    margin: 8px 10px 0;
    font-size: 11px;
    color: var(--text-2);
  }
  .key span {
    display: inline-flex;
    align-items: center;
    gap: 4px;
  }
  .alert.red {
    background: var(--error-bg);
    border-color: var(--error);
    color: var(--error);
  }
  .alert span {
    flex: 1;
  }
  .show,
  .more {
    border: none;
    background: none;
    padding: 0;
    color: var(--accent);
    font-size: 12px;
    white-space: nowrap;
    cursor: pointer;
  }
  .more {
    align-self: flex-start;
  }
  .tabs {
    display: flex;
    gap: 2px;
    margin-top: 2px;
  }
  .tabs button {
    border: none;
    background: none;
    border-bottom: 2px solid transparent;
    border-radius: 0;
    padding: 4px 6px;
    font-size: 12px;
    color: var(--text-2);
  }
  .tabs button.on {
    border-bottom-color: var(--accent);
    color: var(--text);
    font-weight: 600;
  }
  .n {
    font-size: 10px;
    color: var(--text-3);
    font-weight: normal;
  }
  .find {
    display: flex;
    gap: 4px;
    align-items: center;
    padding-bottom: 6px;
  }
  .find input {
    flex: 1;
    min-width: 0;
    font-size: 12px;
  }
  .find select {
    font-size: 12px;
  }
  .list {
    padding: 4px 10px;
    display: flex;
    flex-direction: column;
  }
  .sheet {
    border: none;
    background: var(--raised);
    text-align: left;
    font-size: 11px;
    font-weight: 600;
    color: var(--text-2);
    padding: 3px 4px;
    margin-top: 4px;
    border-radius: 3px;
  }
  .row {
    display: flex;
    align-items: center;
    gap: 6px;
    padding: 3px 0;
    border-bottom: 1px solid var(--line);
  }
  .row:hover {
    background: var(--raised);
  }
  .row.off .go {
    color: var(--text-3);
  }
  .who {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
  }
  .go {
    border: none;
    background: none;
    padding: 0;
    text-align: left;
    font-size: 12px;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    cursor: pointer;
  }
  .label {
    margin-left: 6px;
    color: var(--text-2);
  }
  .sub {
    font-size: 11px;
    color: var(--text-3);
  }
  .sub.warn {
    color: var(--warn);
  }
  /* What a part feeds (v0.9 E396): every wire it names, on hovering it. */
  .sub.feeds {
    cursor: help;
  }
  /* A figure that says why it's *-- A* on hovering (v0.8 E118). */
  .sub.why {
    text-decoration: underline dotted;
    cursor: help;
  }
  .caret {
    border: none;
    background: none;
    padding: 0;
    width: 12px;
    font-size: 11px;
    color: var(--text-3);
    flex: none;
    align-self: flex-start;
    margin-top: 1px;
  }
  .bar {
    display: block;
    height: 3px;
    background: var(--raised);
    border-radius: 2px;
    margin: 2px 0 1px;
    max-width: 180px;
  }
  .bar span {
    display: block;
    height: 100%;
    background: var(--good);
    border-radius: 2px;
  }
  .bar span.warn {
    background: var(--warn);
  }
  .pill {
    font-size: 11px;
    border-radius: 9px;
    padding: 1px 8px;
    white-space: nowrap;
    border: 1px solid var(--line);
    background: var(--raised);
    color: var(--text-2);
    flex: none;
  }
  .pill.op {
    border: 1.5px solid var(--warn);
    cursor: pointer;
  }
  .pill.on {
    background: var(--picked);
    color: var(--on-picked);
  }
  .pill.lit {
    background: var(--lit-bg);
    color: var(--lit);
  }
  .pill.timing {
    background: var(--violet-bg);
    color: var(--violet);
  }
  .pill.ok {
    background: var(--good-bg);
    color: var(--good);
    border-color: var(--good);
  }
  .pill.bad {
    background: var(--error-bg);
    color: var(--error);
    border-color: var(--error);
  }
  .pill.wait {
    background: var(--warn-bg);
    color: var(--warn);
  }
  .pill.warn {
    background: var(--warn-bg);
    color: var(--warn);
    border-color: var(--warn);
  }
  .pill.none {
    background: transparent;
    color: var(--text-3);
    border-style: dashed;
  }
  .hint {
    font-size: 11px;
    color: var(--text-3);
    padding: 6px 10px;
    margin: 0;
  }
  .small {
    align-self: flex-start;
    margin-top: 6px;
    font-size: 12px;
  }
</style>
