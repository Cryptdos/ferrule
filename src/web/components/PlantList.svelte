<script lang="ts">
  import { revealPicked } from "../listkeys";
  import { tick as settled, untrack, type Snippet } from "svelte";
  import DesignList, { type ListDrag, type ListGroup, type ListRow } from "./DesignList.svelte";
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
  import { addSystem, goesTo, movePlantToSystem, needsChannel, notDrawn, placePlant, placeSystem, pointType, renameSystem, designGroups } from "../../core/design";
  import { isPowerForm } from "../../core/points";
  import { plantFlags } from "../checkdots";
  import { itemMarks } from "../pointstatus";
  import { rowState } from "../descstep";
  import { plantLabel } from "../../core/ops";
  import type { PlantItem } from "../../core/model";
  import { PLANT_SORTS, sortPlant, type PlantSort } from "../../core/plantsort";
  import { PANEL_GROUP, PLANT_COLS, type PCol } from "../../core/plantgrid";
  import PlantGrid from "./PlantGrid.svelte";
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
  /**
   * Its order (E297); a row one line in columns where it's wide enough, two where it's narrow, with no toggle (v0.9 E428,
   * once E318's *Compact*). As a
   * grid (v0.9 E419): *List | Grid*, *Group by: System* (on to start) and the columns *Columns ▾* shows (every one to
   * start).
   */
  type Prefs = { sort: PlantSort; desc: boolean; grid: boolean; group: boolean; cols: PCol[] };
  const ALL_COLS = PLANT_COLS.map((c) => c.key);
  function loadPrefs(): Prefs {
    try {
      const v = JSON.parse(localStorage.getItem(PREFS) ?? "{}");
      const cols = Array.isArray(v.cols) ? ALL_COLS.filter((c) => c === "tag" || v.cols.includes(c)) : ALL_COLS;
      // No *Compact* to keep since v0.9 E428: a row is one line where the list is wide enough, two where it's narrow.
      return { sort: PLANT_SORTS.some((x) => x.key === v.sort) ? v.sort : "tag", desc: v.desc === true, grid: v.grid === true, group: v.group !== false, cols };
    } catch {
      return { sort: "tag", desc: false, grid: false, group: true, cols: ALL_COLS };
    }
  }
  let prefs: Prefs = $state(loadPrefs());
  // Equipment lays itself out for the grid (v0.9 E419): the list's panel the whole width, no page beside it.
  $effect(() => {
    editor.plantGrid = prefs.grid;
  });
  /** From the grid to a plant's page (v0.9 E472): *List*, as its button would, then the plant picked, as *Show* picks. */
  function openPage(id: string) {
    setPrefs({ grid: false });
    editor.designPick = { plant: [id] };
  }
  function setPrefs(p: Partial<Prefs>) {
    prefs = { ...prefs, ...p };
    savePrefs();
  }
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
  // Network equipment a group of its own after Panel (v0.9 E676), found by the search; never the grid's (its set-up is Network's).
  const groups = $derived(designGroups(editor.project).map((g) => ({ ...g, shown: sortPlant(editor.project, g.plant.filter(passes), prefs.sort, prefs.desc) })));
  /**
   * The grid's groups (v0.9 E419): grouped by system, each the list's group keyed as the list folds it; not grouped,
   * one of every plant shown, in the order picked.
   */
  const gridGroups = $derived(
    prefs.group
      ? groups.filter((g) => !g.equipment).map((g) => ({ key: g.panel ? PANEL_GROUP : g.name, label: g.panel ? "Panel" : g.name || "No system", system: g.panel ? PANEL_GROUP : g.name, plant: g.shown }))
      : [{ key: "", label: "", system: "", plant: sortPlant(editor.project, groups.filter((g) => !g.equipment).flatMap((g) => g.plant).filter(passes), prefs.sort, prefs.desc) }],
  );
  /** The grid's columns shown: *Tag* always; *System* only where it isn't grouped by, as its value heads each group. */
  const gridCols = $derived(prefs.cols.filter((c) => !(c === "system" && prefs.group)));
  const systems = $derived(editor.project.systems ?? []);
  // Every system folded when Design opens (v0.9 E469, P24), each opened by hand staying so: the opened ones are kept.
  const folded = (k: string) => !editor.designOpened.includes(k);
  const fold = (k: string) => (editor.designOpened = folded(k) ? [...editor.designOpened, k] : editor.designOpened.filter((n) => n !== k));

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
  const shownIds = $derived(groups.flatMap((g) => (folded(keyOf(g)) ? [] : g.shown.map((p) => p.id))));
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
    // Network equipment isn't a system's (v0.9 E676): its row isn't dragged.
    if (editor.project.plant.find((x) => x.id === id)?.equipment) return e.preventDefault();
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
  function keyOf(g: { name: string; panel?: true; equipment?: true }) {
    return g.equipment ? "\u0000equipment" : g.panel ? "\u0000panel" : g.name;
  }
  function overHead(e: DragEvent, g: Group) {
    if (g.equipment) return;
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
    if (g.equipment) return;
    if (d?.plant && !g.panel) editor.apply((p) => movePlantToSystem(p, d.plant!, g.name));
    else if (d?.system && !g.panel && g.name !== d.system) editor.apply((p) => placeSystem(p, d.system!, g.name || null));
  }
  const inPanel = (id: string) => !!editor.project.plant.find((x) => x.id === id)?.inPanel;
  function overRow(e: DragEvent, id: string, g: Group) {
    if (!dragging?.plant || g.equipment || dragging.plant.includes(id) || dragging.plant.some((x) => inPanel(x) !== !!g.panel)) return;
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
      const gk = g ? keyOf(g) : "";
      if (g && one && folded(gk)) fold(gk);
      void settled().then(() => revealPicked(scrollBox));
    });
  });
  /**
   * Its groups and rows for the parent list (v0.9 E383): a system's heading, picked where its page is open, dragged to
   * reorder; a plant's row, its tag with what isn't drawn yet, its description, its mark, ticked where it's picked.
   */
  const groupOf = $derived(new Map(groups.map((g) => [keyOf(g), g])));
  const listGroups: ListGroup[] = $derived(
    groups.map((g) => ({
      key: keyOf(g),
      tickable: true,
      picked: !!g.name && !g.panel && !g.equipment && editor.designPick.system === g.name,
      draggable: !!g.name && !g.panel && !g.equipment,
      tickTitle: "Tick every plant in the group",
      tickLabel: `Tick every plant in ${g.equipment ? "Network equipment" : g.panel ? "Panel" : g.name || "No system"}`,
      rows: g.shown.map((p) => {
        const still = left(p);
        const on = editor.designPick.plant.includes(p.id);
        return {
          key: p.id,
          tag: plantLabel(p),
          note: still ? { text: ` · ${still}`, title: "Not all on a sheet yet: To draw places it" } : undefined,
          what: p.description,
          whatTitle: p.description || "",
          whatState: rowState(editor.project, p),
          mark: marks.get(p.id),
          picked: on,
          ticked: on,
          plant: p.id,
        };
      }),
    })),
  );
  /** Dragging (v0.9 E315), the plant list's own, through the parent's rows and headings. */
  const drag: ListDrag = {
    get over() {
      return over;
    },
    startRow: (e, r) => startPlant(e, r.key),
    startHead: (e, lg) => {
      const g = groupOf.get(lg.key);
      if (g?.name && !g.panel && !g.equipment) startSystem(e, g.name);
    },
    end: drop,
    overRow: (e, r, lg) => overRow(e, r.key, groupOf.get(lg.key)!),
    overHead: (e, lg) => overHead(e, groupOf.get(lg.key)!),
    leave: (k) => {
      if (over === k) over = "";
    },
    dropOnRow: (e, r, lg) => dropOnRow(e, r.key, groupOf.get(lg.key)!),
    dropOnHead: (e, lg) => dropOnHead(e, groupOf.get(lg.key)!),
  };
</script>

{#snippet gridBody()}
  <!-- A plant's tag's ↗ (v0.9 E472): the list, that plant picked and its page open, its group unfolded by the pick. -->
  <PlantGrid {editor} groups={gridGroups} grouped={prefs.group} cols={gridCols} {folded} onfold={fold} onopen={openPage} />
{/snippet}

<!-- On the one parent list (v0.9 E383), as Parts' is: its head, search, chips and rows are DesignList's; the
     plant list's own are its systems' headings (a name to pick, rename and its menu), its points' badges, and dragging. -->
<DesignList
  {editor}
  name="Plant"
  groups={listGroups}
  columns={["Tag", "Description", "Points", ""]}
  chips={[
    { key: "", label: "All" },
    { key: "notdrawn", label: `To draw ${counts.notdrawn}`, title: "Not drawn yet: To draw places them" },
    { key: "unallocated", label: `Unallocated ${counts.unallocated}`, title: "A point that goes to a channel and has none" },
    { key: "check", label: `Check ${counts.check}`, title: "Check flags them" },
    { key: "nodevice", label: `No device ${counts.nodevice}`, title: "No device yet" },
  ]}
  bind:filter
  bind:q
  placeholder="Find plant…"
  {prefs}
  sorts={PLANT_SORTS}
  onsort={(k) => sortBy(k as PlantSort)}
  {folded}
  onfold={fold}
  onfoldall={(ks, f) => (editor.designOpened = f ? editor.designOpened.filter((k) => !ks.includes(k)) : [...new Set([...editor.designOpened, ...ks])])}
  onrow={(e, r) => pick(e, r.key)}
  ontick={(r) => tick(r.key)}
  ontickall={tickGroup}
  {drag}
  showTitle="Show its plant"
  tickAllTitle="Tick every plant shown"
  body={prefs.grid ? gridBody : undefined}
  bind:scrollBox
>
  {#snippet tools()}
    <!-- *List | Grid* in Equipment's head (v0.9 E419, 18:38); the grid's *Group by* and *Columns* with it. -->
    <span class="seg" role="group" aria-label="The plant as a list or a grid">
      <button class:on={!prefs.grid} aria-pressed={!prefs.grid} onclick={() => setPrefs({ grid: false })} title="The list: a row a plant, its page beside it">List</button>
      <button class:on={prefs.grid} aria-pressed={prefs.grid} onclick={() => setPrefs({ grid: true })} title="The grid: a row a point, for setting up, copy and paste">Grid</button>
    </span>
    {#if prefs.grid}
      <span class="menu tool" use:dismiss={{ isOpen: () => menu === "\u0000group", close: () => (menu = "") }}>
        <button class="small" class:on={prefs.group} onclick={() => (menu = menu === "\u0000group" ? "" : "\u0000group")} title="Grouped by system, each group headed by its name; or not, System a column again">Group by: {prefs.group ? "System" : "nothing"} ▾</button>
        {#if menu === "\u0000group"}
          <span class="items" role="menu">
            <button role="menuitemradio" aria-checked={prefs.group} onclick={() => ((menu = ""), setPrefs({ group: true }))}>System</button>
            <button role="menuitemradio" aria-checked={!prefs.group} onclick={() => ((menu = ""), setPrefs({ group: false }))}>Nothing: System a column again</button>
          </span>
        {/if}
      </span>
      <span class="menu tool" use:dismiss={{ isOpen: () => menu === "\u0000cols", close: () => (menu = "") }}>
        <button class="small" onclick={() => (menu = menu === "\u0000cols" ? "" : "\u0000cols")} title="The columns the grid shows">Columns ▾</button>
        {#if menu === "\u0000cols"}
          <span class="items cols" role="menu">
            {#each PLANT_COLS as c (c.key)}
              <label class="ck">
                <input type="checkbox" checked={prefs.cols.includes(c.key) && !(c.key === "system" && prefs.group)} disabled={c.key === "tag" || (c.key === "system" && prefs.group)} onchange={(e) => setPrefs({ cols: ALL_COLS.filter((k) => (k === c.key ? e.currentTarget.checked : prefs.cols.includes(k))) })} />
                {c.label}{#if c.key === "system" && prefs.group}<span class="n">: each group's heading</span>{:else if c.key === "tag"}<span class="n">: always</span>{/if}
              </label>
            {/each}
          </span>
        {/if}
      </span>
    {/if}
  {/snippet}
  {#snippet head()}
    <button onclick={newSystem} title="A name that groups plant: Chilled water, Ventilation">New system</button>
    <button onclick={() => newPlant()} title="An empty plant row, in the picked system (or the picked plant's)">New plant</button>
    <!-- *Import…* is on Design's bar since v0.9 E366, as its window takes networks as well as plant. -->
    <!-- Equipment's own, from the bar (v0.8 E348): with the list they act on. -->
    {#if actions}{@render actions()}{/if}
  {/snippet}
  {#snippet empty()}
    {#if !editor.project.plant.some((p) => !p.module)}
      <p class="hint pad">No plant yet. <strong>New system</strong> groups plant ("Chilled water"); <strong>New plant</strong> adds one, to give points on its page.</p>
    {/if}
  {/snippet}
  {#snippet ghead(lg: ListGroup)}
    {@const g = groupOf.get(lg.key)!}
    {@const named = !!g.name && !g.panel && !g.equipment}
    {#if named && renaming === g.name}
      <!-- svelte-ignore a11y_autofocus -->
      <input class="rename" value={g.name} autofocus onkeydown={(e) => (e.key === "Enter" ? rename(g.name, e.currentTarget.value) : e.key === "Escape" ? (renaming = "") : null)} onblur={(e) => rename(g.name, e.currentTarget.value)} />
    {:else if named}
      <button class="gname" onclick={() => (editor.designPick = { plant: [], system: g.name })}>{g.name}</button>
    {:else}
      <span class="gname none">{g.equipment ? "Network equipment" : g.panel ? "Panel" : "No system"}</span>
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
  {/snippet}
  {#snippet third(r: ListRow)}
    {@const p = editor.project.plant.find((x) => x.id === r.key)!}
    {#each badges(p) as b (b.kind + b.dashed)}<span class="tb {b.kind.toLowerCase()}" class:grey={b.grey} class:dashed={b.dashed} title="{b.names.join(', ')}{b.dashed ? ' (panel only)' : ''}">{b.kind}{b.n > 1 ? ` ×${b.n}` : ""}</span>{/each}
  {/snippet}
  {#snippet gfoot(lg: ListGroup)}
    {@const g = groupOf.get(lg.key)!}
    {#if !!g.name && !g.panel && !g.equipment && !g.plant.length}<p class="hint pad">Empty: its menu's <em>New plant in it</em> adds one.</p>{/if}
  {/snippet}
</DesignList>

<style>
  .hint {
    font-size: 12px;
    color: var(--text-3);
  }
  .pad {
    padding: 6px 12px;
    margin: 0;
  }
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
  .tb.dashed {
    border-style: dashed;
  }
  /* *List | Grid* (v0.9 E419): two buttons as one, the one shown lit. */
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
  .menu.tool {
    margin-left: 0;
  }
  .items.cols {
    min-width: 230px;
    padding: 6px 8px;
    gap: 3px;
  }
  .ck {
    display: flex;
    align-items: center;
    gap: 6px;
    font-size: 12px;
  }
</style>
