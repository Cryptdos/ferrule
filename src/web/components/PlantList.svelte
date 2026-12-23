<script lang="ts">
  import { listKeys, onHead, revealPicked } from "../listkeys";
  import { tick as settled, untrack, type Snippet } from "svelte";
  /**
   * Equipment's *Plant* list (v0.8 E265): plant grouped by system, a line each with its tag, description, points, and
   * whether it's drawn and has a device. *New system*, *New plant* and *Import* (v0.9 E300) on its heading; each system has a menu: Rename,
   * Move up, Move down, New plant in it, Delete system (its plant then has no system, without asking). Several plant
   * are picked by tick boxes (v0.9 E325, P18), as every list that acts on several is: a plain click picks one and opens
   * its page; Ctrl and a click, or its box, ticks or unticks one; Shift and a click ticks the range from the last one
   * ticked; a group's header box ticks its group. For *Duplicate ×n…*, a move or a delete, and what they share.
   */
  import { held } from "../keys";
  import { dismiss } from "../dismiss";
  import { addSystem, goesTo, movePlantToSystem, needsChannel, notDrawn, placePlant, placeSystem, pointType, renameSystem, systemGroups } from "../../core/design";
  import { isPowerForm } from "../../core/points";
  import { plantFlags } from "../checkdots";
  import { itemMarks } from "../pointstatus";
  import { plantLabel } from "../../core/ops";
  import type { PlantItem } from "../../core/model";
  import { PLANT_SORTS, sortPlant, type PlantSort } from "../../core/plantsort";
  import type { Editor } from "../editor.svelte";

  let { editor, actions }: { editor: Editor; actions?: Snippet } = $props();

  let q = $state("");
  /** Its filter chips (v0.8 E348): *To draw*, *Unallocated*, *Check*, and *No device* as before. */
  let filter: "" | "nodevice" | "notdrawn" | "unallocated" | "check" = $state("");
  /** What of it isn't on a sheet yet (v0.9 E221), as *To draw* has it: *not drawn*, or which half isn't. */
  const left = (p: PlantItem) => notDrawn(editor.project, p);
  const drawn = (p: PlantItem) => !left(p);
  const unallocated = (p: PlantItem) => (p.points ?? []).some((q) => needsChannel(q) && !q.channel);
  const flags = $derived(plantFlags(editor.project, editor.findings));
  /** Each row's mark (v0.9 E131): its points' steps left first, a ! where Check's finding is all that's left. */
  const marks = $derived(itemMarks(editor.project, editor.findings));
  /** A plant still being set up (v0.8 E348) isn't in the list until *Done*. */
  const settingUp = $derived(editor.newPlant?.id);
  const field = $derived(editor.project.plant.filter((p) => !p.module && p.id !== settingUp));
  const counts = $derived({ notdrawn: field.filter((p) => !drawn(p)).length, unallocated: field.filter(unallocated).length, check: field.filter((p) => flags.has(p.id)).length, nodevice: field.filter((p) => !p.device).length });
  const passes = (p: PlantItem) => {
    if (p.id === settingUp) return false;
    if (filter === "nodevice" && p.device) return false;
    if (filter === "notdrawn" && drawn(p)) return false;
    if (filter === "unallocated" && !unallocated(p)) return false;
    if (filter === "check" && !flags.has(p.id)) return false;
    const t = q.trim().toLowerCase();
    return !t || [plantLabel(p), p.description, ...(p.points ?? []).map((x) => x.name)].join(" ").toLowerCase().includes(t);
  };
  /**
   * How the list is set on this machine (v0.9 E297): its order (*Sort by*, *Tag* to start; the same choice again
   * reverses it). Kept as a setting is, never in the project, so changing it isn't a change to the project.
   */
  const PREFS = "ferrule.plantList";
  /** Its order (E297), and *Compact* (v0.9 E318): a row one line in columns where it's wide, two where it's narrow. */
  type Prefs = { sort: PlantSort; desc: boolean; compact: boolean };
  function loadPrefs(): Prefs {
    try {
      const v = JSON.parse(localStorage.getItem(PREFS) ?? "{}");
      // *Compact* on to start (v0.9 E363), then as you leave it, kept on this machine.
      return { sort: PLANT_SORTS.some((x) => x.key === v.sort) ? v.sort : "tag", desc: v.desc === true, compact: v.compact !== false };
    } catch {
      return { sort: "tag", desc: false, compact: true };
    }
  }
  let prefs: Prefs = $state(loadPrefs());
  function savePrefs() {
    try {
      localStorage.setItem(PREFS, JSON.stringify(prefs));
    } catch {
      /* storage may be unavailable */
    }
  }
  function sortBy(by: PlantSort) {
    prefs = { ...prefs, sort: by, desc: prefs.sort === by ? !prefs.desc : false };
    savePrefs();
  }
  let sortMenu = $state(false);
  const sortLabel = $derived(PLANT_SORTS.find((x) => x.key === prefs.sort)?.label ?? "Tag");
  const groups = $derived(systemGroups(editor.project).map((g) => ({ ...g, shown: sortPlant(editor.project, g.plant.filter(passes), prefs.sort, prefs.desc) })));
  const systems = $derived(editor.project.systems ?? []);
  const folded = (k: string) => editor.designFolded.includes(k);
  const fold = (k: string) => (editor.designFolded = folded(k) ? editor.designFolded.filter((n) => n !== k) : [...editor.designFolded, k]);

  function pick(e: MouseEvent, id: string) {
    // A new plant being set up (v0.8 E348): another picked ends it, one made kept in the list, none made nothing.
    const np = editor.newPlant;
    if (np) {
      editor.newPlant = null;
      const made = np.id ? editor.project.plant.find((p) => p.id === np.id) : undefined;
      if (made) editor.flash(`${plantLabel(made)} kept: it's in the list`);
    }
    if (held(e, "list-tick")) tick(id);
    else if (held(e, "list-range")) range(id);
    else {
      editor.designPick = { plant: [id] };
      anchor = id;
    }
  }
  /** The last one ticked or picked (v0.9 E325): a Shift and a click ticks from it. */
  let anchor = "";
  /** The rows as they're shown, top to bottom, folded groups' left out: a range is read along them. */
  const shownIds = $derived(groups.flatMap((g) => (folded(g.panel ? "\u0000panel" : g.name) ? [] : g.shown.map((p) => p.id))));
  function tick(id: string) {
    const cur = editor.designPick.plant;
    editor.designPick = { plant: cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id] };
    anchor = id;
  }
  function range(id: string) {
    const from = shownIds.indexOf(anchor || editor.designPick.plant[editor.designPick.plant.length - 1] || id);
    const to = shownIds.indexOf(id);
    if (from < 0 || to < 0) return tick(id);
    const span = shownIds.slice(Math.min(from, to), Math.max(from, to) + 1);
    editor.designPick = { plant: [...new Set([...editor.designPick.plant, ...span])] };
  }
  /** A group's header box: every plant shown in it ticked, or every one unticked. */
  function tickGroup(ids: string[], on: boolean) {
    const cur = editor.designPick.plant.filter((x) => !ids.includes(x));
    editor.designPick = { plant: on ? [...cur, ...ids] : cur };
  }
  function newSystem() {
    let name = "";
    if (editor.apply((p) => (name = addSystem(p)))) {
      editor.designPick = { plant: [], system: name };
      renaming = name;
    }
  }
  /** *New plant* (v0.8 E348): set up in its fly-out, *Start from* first; added to the list on *Done*. */
  function newPlant(system?: string) {
    const pick = editor.designPick;
    const after = system === undefined ? pick.plant[pick.plant.length - 1] : undefined;
    const sys = system ?? pick.system ?? editor.project.plant.find((p) => p.id === after)?.system ?? "";
    editor.newPlant = { system: sys, ...(after ? { after } : {}) };
  }
  /** A system being renamed in place (its menu's *Rename*). */
  let renaming = $state("");
  function rename(from: string, to: string) {
    renaming = "";
    const n = to.trim();
    if (!n || n === from) return;
    if (editor.apply((p) => renameSystem(p, from, n))) editor.designPick = { plant: [], system: n };
  }
  let menu = $state("");

  /**
   * Dragging (v0.9 E315): a plant (or every one ticked with it) onto a system's header moves it in, the header lit as
   * it's hovered; up or down among the rows it takes its place there, and the list shows *Your order* (E297); a system's
   * header onto another's puts it before it (onto *No system*'s, last), in place of *Move up* and *Move down*. Each move is
   * one undo; a plant drawn on a sheet is untouched, only its system changes. The Panel's group takes no plant dropped in.
   */
  let dragging: { plant?: string[]; system?: string } | null = $state(null);
  let over = $state("");
  const drop = () => ((dragging = null), (over = ""));
  function startPlant(e: DragEvent, id: string) {
    const picked = editor.designPick.plant;
    dragging = { plant: picked.includes(id) ? [...picked] : [id] };
    e.dataTransfer?.setData("text/plain", "plant");
    if (e.dataTransfer) e.dataTransfer.effectAllowed = "move";
  }
  function startSystem(e: DragEvent, name: string) {
    dragging = { system: name };
    e.dataTransfer?.setData("text/plain", "system");
    if (e.dataTransfer) e.dataTransfer.effectAllowed = "move";
  }
  type Group = (typeof groups)[number];
  const keyOf = (g: Group) => (g.panel ? "\u0000panel" : g.name);
  function overHead(e: DragEvent, g: Group) {
    if (dragging?.plant && !g.panel) {
      e.preventDefault();
      over = keyOf(g);
    } else if (dragging?.system && !g.panel && g.name !== dragging.system) {
      e.preventDefault();
      over = keyOf(g);
    }
  }
  function dropOnHead(e: DragEvent, g: Group) {
    e.preventDefault();
    const d = dragging;
    drop();
    if (d?.plant && !g.panel) editor.apply((p) => movePlantToSystem(p, d.plant!, g.name));
    else if (d?.system && !g.panel && g.name !== d.system) editor.apply((p) => placeSystem(p, d.system!, g.name || null));
  }
  const inPanel = (id: string) => !!editor.project.plant.find((x) => x.id === id)?.inPanel;
  function overRow(e: DragEvent, id: string, g: Group) {
    if (!dragging?.plant || dragging.plant.includes(id) || dragging.plant.some((x) => inPanel(x) !== !!g.panel)) return;
    e.preventDefault();
    e.stopPropagation();
    over = id;
  }
  function dropOnRow(e: DragEvent, id: string, g: Group) {
    e.preventDefault();
    e.stopPropagation();
    const d = dragging;
    drop();
    if (!d?.plant || d.plant.includes(id)) return;
    const ok = editor.apply((p) => {
      if (!g.panel) movePlantToSystem(p, d.plant!.filter((x) => (p.plant.find((y) => y.id === x)?.system ?? "") !== g.name), g.name);
      for (const x of d.plant!) placePlant(p, x, id);
    });
    // Dragging a row switches the list to your order (E297).
    if (ok && prefs.sort !== "yours") {
      prefs = { ...prefs, sort: "yours", desc: false };
      savePrefs();
    }
  }

  /**
   * A plant's badges (v0.8 E348): a badge for each kind of point it has, from the controller's side (*DI*, *DO*,
   * *AI*, *AO* blue; *PWR*, *COMMS* grey), solid where it goes to a channel, dashed where it's panel only, *×2* for two
   * alike; hovering names them.
   */
  function badges(p: PlantItem): { kind: string; grey: boolean; dashed: boolean; n: number; names: string[] }[] {
    const out: { kind: string; grey: boolean; dashed: boolean; n: number; names: string[] }[] = [];
    for (const q of p.points ?? []) {
      const t = pointType(q.form);
      const kind = t ?? (isPowerForm(q.form) ? "PWR" : q.form === "comms" ? "COMMS" : "");
      if (!kind) continue;
      const dashed = !!t && goesTo(q) === "panel";
      const at = out.find((b) => b.kind === kind && b.dashed === dashed);
      if (at) {
        at.n++;
        at.names.push(q.name);
      } else out.push({ kind, grey: !t, dashed, n: 1, names: [q.name] });
    }
    return out;
  }
  /**
   * The pick in sight (v0.9 E336): a plant or a system picked from outside the list (Check's *Show*, a jump from a
   * sheet) unfolds its group if it's folded, and the list scrolls to it. Only the pick sets it off, so a group folded
   * by hand with its plant picked stays folded.
   */
  let scrollBox: HTMLElement | undefined = $state();
  $effect(() => {
    const pick = editor.designPick;
    untrack(() => {
      const one = pick.plant.length === 1 ? pick.plant[0] : undefined;
      // A filter hiding its row is cleared, saying so (v0.9 E336, ruled 22 Dec 2026), so *Show* always shows what it picks.
      const it = one ? field.find((p) => p.id === one) : undefined;
      if (it && !passes(it) && (filter || q.trim())) {
        filter = "";
        q = "";
        editor.flash(`Filter cleared to show ${plantLabel(it)}`);
      }
      const g = one ? groups.find((x) => x.plant.some((p) => p.id === one)) : pick.system ? groups.find((x) => x.name === pick.system && !x.panel) : undefined;
      const gk = g ? (g.panel ? "\u0000panel" : g.name) : "";
      if (g && one && folded(gk)) fold(gk);
      void settled().then(() => revealPicked(scrollBox));
    });
  });
  /** Every group's key, and whether all are folded (v0.9 E137). */
  const keys = $derived(groups.map((g) => (g.panel ? "\u0000panel" : g.name)));
  const allFolded = $derived(keys.length > 0 && keys.every(folded));
</script>

<div class="plist" class:compact={prefs.compact}>
  <!-- Its head (v0.9 E297, as E318's sketch): its actions, then its order and *Collapse all* at the right; under them
       the search and the chips. -->
  <div class="bar">
    <button onclick={newSystem} title="A name that groups plant: Chilled water, Ventilation">New system</button>
    <button onclick={() => newPlant()} title="An empty plant row, in the picked system (or the picked plant's)">New plant</button>
    <!-- Import (v0.9 E300): its own button and its own window, the template there. -->
    <button onclick={() => (editor.open.designImport = true)} title="Plant and points from a CSV: its template, and an export of what's here, are in its window">Import</button>
    <!-- Equipment's own, from the bar (v0.8 E348): with the list they act on. -->
    {#if actions}{@render actions()}{/if}
    <span class="grow"></span>
    <!-- Sort by (v0.9 E297): a menu, as the same choice picked again reverses it. -->
    <span class="sortby">
      <span class="k">Sort by</span>
      <span class="menu" use:dismiss={{ isOpen: () => sortMenu, close: () => (sortMenu = false) }}>
        <button class="small" aria-haspopup="menu" title="The list's order; the same again reverses it" onclick={() => (sortMenu = !sortMenu)}>{sortLabel}{prefs.desc ? " ↓" : ""} ▾</button>
        {#if sortMenu}
          <span class="items" role="menu">
            {#each PLANT_SORTS as o (o.key)}
              <button role="menuitemradio" aria-checked={prefs.sort === o.key} class:on={prefs.sort === o.key} title={o.hint} onclick={() => ((sortMenu = false), sortBy(o.key))}>{o.label}{prefs.sort === o.key ? (prefs.desc ? " ↓" : " ↑") : ""}</button>
            {/each}
          </span>
        {/if}
      </span>
    </span>
    <!-- Compact (v0.9 E318): more rows to the screen, remembered on this machine. -->
    <label class="switch" title="A row one line in columns where the list is wide, two where it's narrow">
      <input type="checkbox" checked={prefs.compact} onchange={(e) => ((prefs = { ...prefs, compact: e.currentTarget.checked }), savePrefs())} />
      <span class="track" aria-hidden="true"></span> Compact
    </label>
    <!-- As the Devices window's (v0.9 E137). -->
    <button class="small foldall" disabled={!groups.length} onclick={() => (editor.designFolded = allFolded ? editor.designFolded.filter((k) => !keys.includes(k)) : [...new Set([...editor.designFolded, ...keys])])} title="Fold every group away, or open them all again">{allFolded ? "Expand all" : "Collapse all"}</button>
  </div>
  <!-- The search, and its filters as chips (v0.8 E348), each with how many. -->
  <div class="bar chips" role="group" aria-label="Show">
    <input type="search" placeholder="Find plant…" bind:value={q} aria-label="Find plant" />
    <button class="chip" class:on={filter === ""} onclick={() => (filter = "")}>All</button>
    <button class="chip" class:on={filter === "notdrawn"} onclick={() => (filter = "notdrawn")} title="Not drawn yet: To draw places them">To draw {counts.notdrawn}</button>
    <button class="chip" class:on={filter === "unallocated"} onclick={() => (filter = "unallocated")} title="A point that goes to a channel and has none">Unallocated {counts.unallocated}</button>
    <button class="chip" class:on={filter === "check"} onclick={() => (filter = "check")} title="Check flags them">Check {counts.check}</button>
    <button class="chip" class:on={filter === "nodevice"} onclick={() => (filter = "nodevice")} title="No device yet">No device {counts.nodevice}</button>
  </div>
  <div class="scroll" use:listKeys={{ editor, name: "Plant" }} bind:this={scrollBox}>
    {#if prefs.compact && shownIds.length}
      <!-- Its columns named (v0.9 E318), where it's wide enough for a row to be one line; its box ticks every one shown. -->
      {@const allOn = shownIds.every((x) => editor.designPick.plant.includes(x))}
      <div class="colhead">
        <input type="checkbox" class="tk" checked={allOn} indeterminate={!allOn && shownIds.some((x) => editor.designPick.plant.includes(x))} onchange={(e) => tickGroup(shownIds, e.currentTarget.checked)} aria-label="Tick every plant shown" title="Tick every plant shown" />
        <span>Tag</span><span>Description</span><span>Points</span><span></span>
      </div>
    {/if}
    {#if !editor.project.plant.some((p) => !p.module)}
      <p class="hint pad">No plant yet. <strong>New system</strong> groups plant ("Chilled water"); <strong>New plant</strong> adds one, to give points on its page.</p>
    {/if}
    {#each groups as g (g.panel ? "\u0000panel" : g.name)}
      {@const gk = g.panel ? "\u0000panel" : g.name}
      {@const named = !!g.name && !g.panel}
      {@const gids = g.shown.map((p) => p.id)}
      {@const gall = gids.length > 0 && gids.every((x) => editor.designPick.plant.includes(x))}
      <!-- A click anywhere on it folds it (v0.9 E307), lit on hover as one button; its name, box and ··· do their own. -->
      <!-- Dragged, a system's header reorders the systems; a plant dropped on it moves in, the header lit (v0.9 E315). -->
      <div class="ghead" class:picked={named && editor.designPick.system === g.name} class:dropin={over === gk} role="button" tabindex="-1" aria-expanded={!folded(gk)} title={folded(gk) ? "Show its plant" : "Fold it away"} onclick={onHead(() => fold(gk))} onkeydown={() => {}} draggable={named} ondragstart={(e) => startSystem(e, g.name)} ondragend={drop} ondragover={(e) => overHead(e, g)} ondragleave={() => over === gk && (over = "")} ondrop={(e) => dropOnHead(e, g)}>
        <span class="fold" aria-hidden="true">{folded(gk) ? "▸" : "▾"}</span>
        <!-- Its box ticks every plant shown in it (v0.9 E325). -->
        <input type="checkbox" class="gtk" checked={gall} indeterminate={!gall && gids.some((x) => editor.designPick.plant.includes(x))} disabled={!gids.length} onclick={(e) => e.stopPropagation()} onchange={(e) => tickGroup(gids, e.currentTarget.checked)} title="Tick every plant in the group" aria-label="Tick every plant in {g.panel ? 'Panel' : g.name || 'No system'}" />
        {#if named && renaming === g.name}
          <!-- svelte-ignore a11y_autofocus -->
          <input class="rename" value={g.name} autofocus onkeydown={(e) => (e.key === "Enter" ? rename(g.name, e.currentTarget.value) : e.key === "Escape" ? (renaming = "") : null)} onblur={(e) => rename(g.name, e.currentTarget.value)} />
        {:else if named}
          <button class="gname" onclick={() => (editor.designPick = { plant: [], system: g.name })}>{g.name}</button>
        {:else}
          <span class="gname none">{g.panel ? "Panel" : "No system"}</span>
        {/if}
        <span class="n">{g.plant.filter((x) => x.id !== settingUp).length}</span>
        {#if named}
          <span class="menu" use:dismiss={{ isOpen: () => menu === g.name, close: () => (menu = "") }}>
            <button class="dots" aria-label="{g.name}: its menu" title="Rename, new plant in it, delete (drag its header to move it)" onclick={() => (menu = menu === g.name ? "" : g.name)}>⋯</button>
            {#if menu === g.name}
              <span class="items" role="menu">
                <button role="menuitem" onclick={() => ((menu = ""), (renaming = g.name))}>Rename</button>
                <button role="menuitem" onclick={() => ((menu = ""), newPlant(g.name))}>New plant in it</button>
                <!-- With plant in it, it asks what becomes of its plant (v0.9 E310); an empty one just goes. -->
                <button role="menuitem" class="danger" onclick={() => ((menu = ""), editor.askDeleteSystem(g.name))}>Delete system</button>
              </span>
            {/if}
          </span>
        {/if}
      </div>
      {#if !folded(gk)}
        {#each g.shown as p (p.id)}
          {@const still = left(p)}
          {@const mk = marks.get(p.id)}
          <div class="row" class:picked={editor.designPick.plant.includes(p.id)} class:dropat={over === p.id} data-plant={p.id} role="button" tabindex="-1" onclick={(e) => pick(e, p.id)} onkeydown={() => {}} draggable="true" ondragstart={(e) => startPlant(e, p.id)} ondragend={drop} ondragover={(e) => overRow(e, p.id, g)} ondragleave={() => over === p.id && (over = "")} ondrop={(e) => dropOnRow(e, p.id, g)}>
            <!-- Its tick box (v0.9 E325): as Ctrl and a click, it ticks or unticks it. -->
            <input type="checkbox" class="tk" tabindex="-1" checked={editor.designPick.plant.includes(p.id)} onclick={(e) => (e.stopPropagation(), tick(p.id))} aria-label="Tick {plantLabel(p)}" />
            <!-- Its tag on one line, its description under it, and its points' badges (v0.8 E348); Check's dot at its right. -->
            <span class="tag">{plantLabel(p)}{#if still}<span class="off" title="Not all on a sheet yet: To draw places it">{` · ${still}`}</span>{/if}</span>
            {#if mk}<span class="dot {mk.level}" title={mk.said}>{mk.text}</span>{/if}
            <!-- Its whole description on hover, where it's cut short (v0.9 E318). -->
            <span class="what" title={p.description || ""}>{p.description || "–"}</span>
            <span class="badges">
              {#each badges(p) as b (b.kind + b.dashed)}<span class="tb {b.kind.toLowerCase()}" class:grey={b.grey} class:dashed={b.dashed} title="{b.names.join(', ')}{b.dashed ? ' (panel only)' : ''}">{b.kind}{b.n > 1 ? ` ×${b.n}` : ""}</span>{/each}
            </span>
          </div>
        {/each}
        {#if named && !g.plant.length}<p class="hint pad">Empty: its menu's <em>New plant in it</em> adds one.</p>{/if}
      {/if}
    {/each}
  </div>
</div>

<style>
  .grow {
    flex: 1;
  }
  .sortby {
    display: inline-flex;
    align-items: center;
    gap: 6px;
  }
  .sortby .k {
    font-size: 12px;
    color: var(--text-2);
  }
  .items button.on {
    color: var(--accent);
  }
  .foldall {
    flex: none;
    font-size: 12px;
    padding: 3px 8px;
  }
  .plist {
    display: flex;
    flex-direction: column;
    min-height: 0;
    height: 100%;
  }
  .bar {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    align-items: center;
    padding: 8px 10px;
    border-bottom: 1px solid var(--line);
  }
  .bar :global(button) {
    white-space: nowrap;
  }
  .bar input[type="search"] {
    flex: 1 1 160px;
    min-width: 120px;
  }
  .scroll {
    background: color-mix(in srgb, var(--raised) 60%, var(--panel)); /* reads as one scroll area (v0.9 E46): a tint off its panel */
    overflow: auto;
    flex: 1;
  }
  .hint {
    font-size: 12px;
    color: var(--text-3);
  }
  .pad {
    padding: 6px 12px;
    margin: 0;
  }
  .ghead {
    display: flex;
    align-items: center;
    gap: 6px;
    padding: 5px 10px;
    background: var(--raised);
    border-bottom: 1px solid var(--line);
    font-size: 13px;
  }
  .ghead {
    cursor: pointer;
  }
  /* Lit on hover as one button (v0.9 E307): the rows' hover over its own tint. */
  .ghead:hover {
    background-image: linear-gradient(var(--hover), var(--hover));
  }
  .ghead.picked {
    background: var(--picked);
  }
  /* A plant dragged over it, or a system's header (v0.9 E315): lit, as where it goes. */
  .ghead.dropin {
    background: var(--picked);
    box-shadow: inset 0 0 0 1px var(--accent);
  }
  .row.dropat {
    box-shadow: inset 0 2px 0 var(--accent);
  }
  .fold {
    width: 12px;
    color: var(--text-2);
  }
  .fold,
  .gname {
    border: none;
    background: none;
    padding: 0;
    cursor: pointer;
    color: var(--text);
    font-weight: 600;
  }
  .gname.none {
    font-weight: 500;
    font-style: italic;
    color: var(--text-2);
    cursor: default;
  }
  .rename {
    flex: 1;
    min-width: 0;
  }
  .n {
    color: var(--text-3);
    font-size: 12px;
  }
  .menu {
    margin-left: auto;
    position: relative;
  }
  .dots {
    border: none;
    background: none;
    padding: 0 6px;
    cursor: pointer;
    color: var(--text-2);
  }
  .items {
    position: absolute;
    right: 0;
    top: 100%;
    z-index: 5;
    display: flex;
    flex-direction: column;
    min-width: 150px;
    background: var(--panel);
    border: 1px solid var(--line);
    border-radius: 4px;
    box-shadow: 0 4px 14px var(--shadow);
    padding: 3px;
  }
  .items button {
    border: none;
    background: none;
    text-align: left;
    padding: 4px 10px;
  }
  .items button:hover:not(:disabled) {
    background: var(--picked);
  }
  .items .danger {
    color: var(--error);
  }
  /* A plant's row (v0.8 E348): its tag on one line with Check's dot at the right, its description under it, its badges under that. */
  .row {
    position: relative;
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    gap: 1px 8px;
    padding: 6px 10px 6px 26px;
    border-bottom: 1px solid var(--line);
    cursor: pointer;
    font-size: 13px;
  }
  .row:hover {
    background: var(--hover);
  }
  .row.picked {
    background: var(--picked);
    box-shadow: inset 3px 0 0 var(--accent);
  }
  /* Its tick box in the row's left margin (v0.9 E325). */
  .row .tk {
    position: absolute;
    left: 7px;
    top: 8px;
    margin: 0;
  }
  .ghead .gtk {
    margin: 0;
  }
  .tag {
    font-weight: 600;
  }
  .tag .off {
    font-weight: normal;
    font-size: 12px;
    color: var(--text-3);
  }
  .what {
    grid-column: 1 / -1;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    color: var(--text-2);
    font-size: 12px;
  }
  .badges {
    grid-column: 1 / -1;
    display: flex;
    flex-wrap: wrap;
    gap: 3px;
  }
  /* Its points' badges (v0.8 E348): blue for a channel's type, grey for power and comms; dashed, panel only. */
  .tb {
    font-size: 10px;
    padding: 0 4px;
    border: 1px solid var(--accent);
    border-radius: 3px;
    color: var(--accent);
    line-height: 15px;
  }
  /* In their IO type's colours (v0.9 E318, as its sketches and TypeBadge): AI green, DI blue, DO amber, AO violet. */
  .tb.ai {
    border-color: var(--good);
    color: var(--good);
    background: var(--good-bg);
  }
  .tb.di {
    border-color: var(--accent);
    color: var(--accent);
    background: var(--picked);
  }
  .tb.do {
    border-color: var(--warn);
    color: var(--warn);
    background: var(--warn-bg);
  }
  .tb.ao {
    border-color: var(--violet);
    color: var(--violet);
    background: var(--violet-bg);
  }
  .tb.grey {
    border-color: var(--line-strong);
    color: var(--text-2);
  }
  /* Compact (v0.9 E318): narrow, two lines a row, its tag, badges and mark, then its description; wide, one line in
     columns, lined up row to row under their names. */
  .plist {
    container-type: inline-size;
  }
  .switch {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    font-size: 12px;
    color: var(--text-2);
    cursor: pointer;
  }
  .switch input {
    position: absolute;
    opacity: 0;
    pointer-events: none;
  }
  .switch .track {
    width: 26px;
    height: 14px;
    border-radius: 7px;
    background: var(--line-strong);
    position: relative;
    transition: background 0.15s;
  }
  .switch .track::after {
    content: "";
    position: absolute;
    top: 2px;
    left: 2px;
    width: 10px;
    height: 10px;
    border-radius: 50%;
    background: var(--panel);
    transition: left 0.15s;
  }
  .switch input:checked + .track {
    background: var(--accent);
  }
  .switch input:checked + .track::after {
    left: 14px;
  }
  .switch input:focus-visible + .track {
    outline: 2px solid var(--accent);
    outline-offset: 1px;
  }
  .colhead {
    display: none;
  }
  .compact .row {
    grid-template-columns: minmax(0, 1fr) auto auto;
    align-items: center;
    gap: 0 8px;
    padding: 3px 10px 3px 26px;
  }
  .compact .row .tk {
    top: 4px;
  }
  .compact .row .tag {
    grid-column: 1;
    grid-row: 1;
  }
  .compact .row .badges {
    grid-column: 2;
    grid-row: 1;
    flex-wrap: nowrap;
  }
  .compact .row .dot {
    grid-column: 3;
    grid-row: 1;
    align-self: center;
  }
  .compact .row .what {
    grid-column: 1 / -1;
    grid-row: 2;
  }
  @container (min-width: 560px) {
    /* Laid out as a row is, so its names sit over their columns; its box where the rows' are. */
    .compact .colhead {
      position: sticky;
      top: 0;
      z-index: 2;
      display: grid;
      grid-template-columns: minmax(120px, 26%) minmax(0, 1fr) 128px 20px;
      gap: 0 8px;
      align-items: center;
      padding: 4px 10px 4px 26px;
      font-size: 12px;
      color: var(--text-2);
      background: var(--panel);
      border-bottom: 1px solid var(--line);
    }
    .compact .colhead .tk {
      position: absolute;
      left: 7px;
      top: 5px;
      margin: 0;
    }
    .compact .row {
      grid-template-columns: minmax(120px, 26%) minmax(0, 1fr) 128px 20px;
    }
    .compact .row .tag {
      grid-column: 1;
    }
    .compact .row .what {
      grid-column: 2;
      grid-row: 1;
      color: var(--text);
      font-size: 13px;
    }
    .compact .row .badges {
      grid-column: 3;
    }
    .compact .row .dot {
      grid-column: 4;
      justify-self: end;
    }
  }
  .tb.dashed {
    border-style: dashed;
  }
  /* Check's dot (v0.8 E348, R36): red an error, amber a warning, with how many. */
  .dot {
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
  .dot.error {
    background: var(--error);
  }
  .dot.warning {
    background: var(--warn);
  }
  .chips {
    flex-wrap: wrap;
    gap: 4px;
  }
  .chip {
    border-radius: 12px;
    padding: 1px 9px;
    font-size: 12px;
  }
  .chip.on {
    border-color: var(--accent);
    background: var(--picked);
    color: var(--accent);
  }
</style>
