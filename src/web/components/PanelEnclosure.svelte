<script lang="ts">
  /**
   * The Panel window's first page (v0.9 E90): its front drawn, its doors or its backplates, each picked (Shift for
   * several) and split, merged, matched, taken out, with internal walls between backplates (v0.9 E150). Its size, its
   * mounting frame, its gland plates and its rain canopy are set in Panel data's rows since v0.9 E457 (Panel data drives
   * the panel's configuration), as `ondata` opens it, and how far its backplates stand off since v0.9 E488.
   */
  import { doorPanes, leafPairs, paneName, panelFront, panelPlates, plateCell, plateNames, plateRect, wallName } from "../../core/ga";
  import { addPlate, addWall, barePlaces, matchDoors, mergeDoors, mergePlates, removeDoor, removePlate, removeWall, resizePlate, setGaSettings, setLockLeaf, splitDoor, splitPlate, updateDoor } from "../../core/ops";
  import { SURFACE_TITLES } from "../../core/panel";
  import { type Cell, lineBetween, unionOf } from "../../core/tiling";
  import { BACKPLATE_OFF, type Project } from "../../core/model";
  import type { Editor } from "../editor.svelte";
  import { held } from "../keys";

  let { editor, ondata }: { editor: Editor; ondata?: () => void } = $props();

  let view: "door" | "backplate" = $state("door");
  /** What's picked: doors by *d:column:which*, backplates by *p:id*, a wall by *w:id*, a place with no backplate by *b:which*. */
  let picks: string[] = $state([]);

  const project = $derived(editor.project);
  const box = $derived(project.panel);
  const front = $derived(panelFront(project));
  type Part = { key: string; name: string; cell: Cell; kind: "door" | "plate" | "bare" };
  const doors = $derived(front ? doorPanes(front) : []);
  /** Whether it has a two-leaf door (v0.9 E280): which leaf has the lock is then to say. */
  const twoLeaf = $derived(leafPairs(doors).length > 0);
  const doorParts = $derived(doors.map((d): Part => ({ key: `d:${d.col}:${d.row}`, name: doors.length > 1 ? `${SURFACE_TITLES["door-front"]} ${paneName(d)}` : d.name || SURFACE_TITLES["door-front"], cell: d, kind: "door" })));
  const names = $derived(plateNames(project));
  const plateParts = $derived([
    ...panelPlates(project).map((p): Part => ({ key: `p:${p.id}`, name: [SURFACE_TITLES.backplate, names.get(p.id)].filter(Boolean).join(" "), cell: plateCell(p), kind: "plate" })),
    ...barePlaces(project).map((cell, i): Part => ({ key: `b:${i}`, name: "No backplate", cell, kind: "bare" })),
  ]);
  const parts = $derived(view === "door" ? doorParts : plateParts);
  const walls = $derived(box?.walls ?? []);
  const wall = $derived(walls.find((w) => picks.includes(`w:${w.id}`)));
  /** The parts picked: with one only, it's picked from the start. */
  const on = $derived.by(() => {
    const some = parts.filter((p) => picks.includes(p.key));
    return !some.length && !wall && parts.length === 1 ? parts : some;
  });
  const one = $derived(on.length === 1 ? on[0]! : undefined);
  const pane = $derived(one?.kind === "door" ? doors.find((d) => `d:${d.col}:${d.row}` === one.key) : undefined);
  const id = (p: Part) => p.key.slice(2);
  const at = (p: Part) => p.key.slice(2).split(":").map(Number) as [number, number];

  const mergeable = $derived(on.length > 1 && on.every((p) => p.kind !== "bare") && !!unionOf(on.map((p) => p.cell)));
  const beside = $derived(on.length === 2 && on.every((p) => p.kind === "plate") && !!lineBetween(on[0]!.cell, on[1]!.cell));

  /** With a frame, its sizes are the ones on its sheet (v0.9 E190): the figures for it are taken off those. */
  const OVERALL = "The overall size, from its sheet: the size it's sold as is often a few millimetres out";
  // Drawn to fit, in screen px.
  const PAD = 10;
  const k = $derived(box ? Math.min(640 / box.w, 340 / box.h) : 1);
  const W = $derived(box ? box.w * k : 0);
  const H = $derived(box ? box.h * k : 0);
  /** A part's box on screen, a little in from its edges so each is seen apart. */
  const px = (c: Cell, inset = 4) => ({ x: PAD + c.x * k + inset, y: PAD + c.y * k + inset, w: Math.max(4, c.w * k - 2 * inset), h: Math.max(4, c.h * k - 2 * inset) });
  const badge = (name: string) => name.length * 6.6 + 16;
  /** Its name as drawn: shortened to its column and row where the whole of it doesn't fit. */
  const label = (p: Part, w: number) => (badge(p.name) <= w - 6 ? p.name : p.name.split(" ").at(-1)!);

  function pick(e: MouseEvent | KeyboardEvent, key: string) {
    e.stopPropagation();
    const same = picks.filter((x) => x[0] !== "w" && key[0] !== "w");
    picks = held(e, "select-add") ? (picks.includes(key) ? picks.filter((x) => x !== key) : [...same, key]) : [key];
  }
  const act = (change: (p: Project) => void, then: string[] = []) => {
    editor.apply(change);
    picks = then;
  };
  const num = (v: string) => Number(v);
  const size = (c: Cell) => `${Math.round(c.w)} × ${Math.round(c.h)}`;
  const enter = (e: KeyboardEvent, key: string) => {
    if (e.key !== "Enter" && e.key !== " ") return;
    e.preventDefault();
    pick(e, key);
  };
  function split(dir: "across" | "down") {
    if (!one) return;
    if (one.kind === "door") act((p) => splitDoor(p, front!.id, ...at(one), dir), [one.key]);
    else act((p) => splitPlate(p, id(one), dir), [one.key]);
  }
  function merge() {
    const first = on[0]!.key;
    if (view === "door") act((p) => mergeDoors(p, front!.id, on.map(at)), [first]);
    else act((p) => mergePlates(p, on.map(id)), [first]);
  }
  function remove() {
    if (wall) return act((p) => removeWall(p, wall.id));
    if (one?.kind === "door") act((p) => removeDoor(p, front!.id, ...at(one)));
    else if (one?.kind === "plate") act((p) => removePlate(p, id(one)));
  }
  function show(v: "door" | "backplate") {
    view = v;
    picks = picks.filter((x) => x.startsWith("w:"));
  }
  const setSize = (way: "w" | "h", v: number) => one && act((p) => (one.kind === "door" ? updateDoor(p, front!.id, ...at(one), { [way]: v }) : resizePlate(p, id(one), { [way]: v })), [one.key]);
  /**
   * A backplate's own plate (v0.9 E534, from its surface's Properties, gone with Panel's button): inside its compartment,
   * 25 mm in from each edge (inside its frame where it has one) unless typed over; positions are measured from its corner.
   */
  const plate = $derived(one?.kind === "plate" ? project.pages.find((p) => p.id === id(one)) : undefined);
  const plateAt = $derived(plate?.ga ? plateRect(plate.ga, box) : undefined);
  const setPlate = (size: { w: number; h: number } | null) => plate && one && act((p) => setGaSettings(p, plate.id, { plate: size }), [one.key]);
</script>

{#if box}
  <div class="sizes">
    <!-- Set in Panel data's rows since v0.9 E457 (ruled 15:19: Panel data drives the panel's configuration), the backplates'
         stand-off with them since v0.9 E488 (ruled 26 Dec 2026, 07:20). -->
    <p class="fromdata" title={box.frame ? OVERALL : "Its sizes are inside"}>{box.w} × {box.h} × {box.d} mm{box.frame ? ", a mounting frame" : ""}{box.canopy ? ", a rain canopy" : ""}, its backplates {box.standoff ?? BACKPLATE_OFF} mm off its back: its size, mounting frame, gland plate, weather protection and backplate stand-off are set in Panel data. {#if ondata}<button class="link" onclick={ondata} title="Panel data, where the panel's size and its enclosure's extras are set">Panel data →</button>{/if}</p>
  </div>
  <div class="views">
    <button class:active={view === "door"} onclick={() => show("door")} title="The panel's doors, from the front, each with its swing">Door</button>
    <button class:active={view === "backplate"} onclick={() => show("backplate")} title="The panel's backplates, from the front, the doors dotted over them">Backplate</button>
    <span class="dim">{view === "door" ? `${doors.length} ${doors.length === 1 ? "door" : "doors"}` : "doors dotted"}</span>
  </div>
  <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
  <svg class="front" width={W + 2 * PAD} height={H + 2 * PAD} onclick={() => (picks = [])}>
    <defs>
      <pattern id="panel-wall" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="3.5" height="7" class="stripe" /></pattern>
    </defs>
    <rect x={PAD - 3} y={PAD - 3} width={W + 6} height={H + 6} class="box" />
    {#if view === "backplate"}
      {#each doorParts as d (d.key)}
        {@const b = px(d.cell, 1)}
        <rect x={b.x} y={b.y} width={b.w} height={b.h} class="over" />
      {/each}
    {/if}
    {#each parts as p (p.key)}
      {@const b = px(p.cell)}
      {@const sel = on.includes(p)}
      <g class="part {p.kind}" class:sel role="button" tabindex="0" aria-label={p.name} aria-pressed={sel} onclick={(e) => pick(e, p.key)} onkeydown={(e) => enter(e, p.key)}>
        <title>{p.name}, {size(p.cell)} mm</title>
        <rect x={b.x} y={b.y} width={b.w} height={b.h} class="edge" />
        {#if p.kind === "door"}
          <!-- Its swing: the lines meet at its hinge side, the common convention (ruled 17 Dec 2026). -->
          {@const left = doors.find((d) => p.key === `d:${d.col}:${d.row}`)?.hinge !== "right"}
          <path class="swing" d="M {left ? b.x + b.w : b.x} {b.y} L {left ? b.x : b.x + b.w} {b.y + b.h / 2} L {left ? b.x + b.w : b.x} {b.y + b.h}" />
        {/if}
      </g>
    {/each}
    {#each walls as w (w.id)}
      {@const b = w.upright ? { x: PAD + w.at * k - 4, y: PAD + w.from * k, w: 8, h: (w.to - w.from) * k } : { x: PAD + w.from * k, y: PAD + w.at * k - 4, w: (w.to - w.from) * k, h: 8 }}
      <g class="wall" class:sel={wall === w} role="button" tabindex="0" aria-label={wallName(project, w)} onclick={(e) => pick(e, `w:${w.id}`)} onkeydown={(e) => enter(e, `w:${w.id}`)}>
        <title>{wallName(project, w)}, an internal wall</title>
        <rect x={b.x} y={b.y} width={b.w} height={b.h} fill="url(#panel-wall)" />
        <text x={w.upright ? b.x + b.w + 5 : b.x + b.w - 6} y={w.upright ? b.y + b.h - 8 : b.y - 5} text-anchor={w.upright ? "start" : "end"}>{wallName(project, w)}</text>
      </g>
    {/each}
    <!-- Their names over everything, so a wall behind a door hides none. -->
    {#each parts as p (p.key)}
      {@const b = px(p.cell)}
      <g class="names">
        {#if b.h > 26}
          {@const l = label(p, b.w)}
          <rect x={b.x + b.w / 2 - badge(l) / 2} y={b.y + Math.min(12, b.h / 2 - 10)} width={badge(l)} height="20" rx="3" class="badge" />
          <text x={b.x + b.w / 2} y={b.y + Math.min(12, b.h / 2 - 10) + 14}>{l}</text>
        {/if}
        {#if b.h > 70 && b.w > 90}<text x={b.x + b.w / 2} y={b.y + b.h - (walls.length ? 24 : 10)} class="size">{size(p.cell)}{p.kind === "door" ? ` · hinge ${doors.find((d) => p.key === `d:${d.col}:${d.row}`)?.hinge}` : ""}</text>{/if}
      </g>
    {/each}
  </svg>
  <div class="picked">
    <strong>
      {#if wall}{wallName(project, wall)} picked{:else if one}{one.name} picked{:else if on.length}{on.length} picked{:else}Nothing picked{/if}
    </strong>
    {#if wall}<span class="dim">{box.d} deep, {Math.round(wall.to - wall.from)} {wall.upright ? "tall" : "long"}</span>
    {:else if on.length > 1}<span class="dim">{mergeable ? "next to each other" : "not one rectangle"}</span>{/if}
  </div>
  {#if one && one.kind !== "bare"}
    <!-- What's picked set in one small grid (v0.9 E534, ruled 23:33 on mock-up 05's red box): a label at each row's left,
         its W and H, a backplate's own plate under its compartment's with *25 mm in from the enclosure* beside it (from
         the surface's Properties, which went with Panel's button), the buttons under them. -->
    <div class="pgrid">
      <span class="k">{one.kind === "door" ? "Door" : "Compartment"}</span>
      <label>W<input type="number" step="10" value={Math.round(one.cell.w)} disabled={Math.round(one.cell.w) === box.w} onchange={(e) => setSize("w", num(e.currentTarget.value))} title="Its width, mm: what's beside it takes or gives the room" /></label>
      <label>H<input type="number" step="10" value={Math.round(one.cell.h)} disabled={Math.round(one.cell.h) === box.h} onchange={(e) => setSize("h", num(e.currentTarget.value))} title="Its height, mm: what's above or below it takes or gives the room" /></label>
      <span></span>
      {#if plate && plateAt}
        <span class="k" title="The backplate inside its compartment: positions and dimensions on it are measured from its top-left corner">Its plate</span>
        <label>W<input type="number" step="5" value={plateAt.w} onchange={(e) => setPlate({ w: num(e.currentTarget.value), h: plateAt.h })} title="Its plate's width, mm: typed over, its own; empty, 25 mm in from the enclosure each side (inside its frame where it has one)" /></label>
        <label>H<input type="number" step="5" value={plateAt.h} onchange={(e) => setPlate({ w: plateAt.w, h: num(e.currentTarget.value) })} title="Its plate's height, mm: typed over, its own; empty, 25 mm in from the enclosure top and foot (inside its frame where it has one)" /></label>
        <button class="small" disabled={!plate.ga?.plate} onclick={() => setPlate(null)} title={plate.ga?.plate ? "Back to 25 mm in from each edge of the enclosure (inside its frame where it has one)" : "It's 25 mm in from each edge of the enclosure (inside its frame where it has one): type a size to make it its own"}>25 mm in from the enclosure</button>
      {/if}
      {#if pane}
        <!-- What it's for said where it's typed (v0.9 E538, as drafted: *Name* alone left it to be guessed). -->
        {@const nameHint = `Printed small at the door's top left, on Panel's canvas and on its layouts; its sheet's title and the build pack call the door by it. Empty, it's ${pane.label}, its place, and nothing's printed at its corner`}
        <span class="k" title={nameHint}>Name on the drawing</span>
        <input class="name wide" placeholder={pane.label} value={pane.name ?? ""} aria-label="Name on the drawing" onchange={(e) => act((p) => updateDoor(p, front!.id, pane.col, pane.row, { name: e.currentTarget.value }), [one!.key])} title={nameHint} />
      {/if}
    </div>
  {/if}
  <div class="acts">
    {#if view === "backplate"}<button onclick={() => act(matchDoors)} title="A backplate behind each door, split along every door's edge in one go">Match the doors</button>{/if}
    {#if one?.kind === "bare"}
      <button onclick={() => act((p) => addPlate(p, one.cell))} title="Put a backplate behind this door">Add backplate</button>
    {:else}
      <button disabled={!one} onclick={() => split("across")} title="Into two, one above the other">Split across</button>
      <button disabled={!one} onclick={() => split("down")} title="Into two, side by side">Split down</button>
      <button disabled={!mergeable} onclick={merge} title={mergeable ? "Into one; nothing on them moves" : "Shift+click others next to it, to merge them"}>Merge</button>
      {#if view === "door"}
        <select disabled={!pane} value={pane?.hinge ?? "left"} onchange={(e) => pane && act((p) => updateDoor(p, front!.id, pane.col, pane.row, { hinge: e.currentTarget.value as "left" | "right" }), [one!.key])} title="The side it's hinged on, from the front">
          <option value="left">Hinge: left</option>
          <option value="right">Hinge: right</option>
        </select>
        {#if twoLeaf}
          <!-- Which leaf of a two-leaf door has its lock (v0.9 E280): the other shuts first, held by its rods. -->
          <select value={front?.ga?.lockLeaf ?? "right"} onchange={(e) => act((p) => setLockLeaf(p, front!.id, e.currentTarget.value as "left" | "right"))} title="Of two doors meeting in the middle, the one with the lock, from the front. The other shuts first, with no lock of its own: a lever inside its free edge works a rod up and a rod down into the enclosure's top and bottom. The 3D view shows them">
            <option value="right">Lock: right leaf</option>
            <option value="left">Lock: left leaf</option>
          </select>
        {/if}
      {:else}
        <button disabled={!beside} onclick={() => act((p) => void addWall(p, [id(on[0]!), id(on[1]!)]))} title="An internal wall on the line between two picked backplates">Add wall</button>
      {/if}
      <button disabled={!wall && (!one || parts.length < 2)} onclick={remove} title={view === "door" ? "Take it out: the door beside it takes its room" : "Take it out"}>{wall ? "Remove wall" : "Remove"}</button>
    {/if}
  </div>
  <p class="hint">
    {#if wall}An internal wall is a surface with two faces on the panel's canvas, beside the right side, each taking rail, trunking and parts.
    {:else if view === "door"}Each door is its own piece of steel: a part belongs to the door its centre is on. Split and merged, nothing on it moves.
    {:else}{#if plate && plateAt}{one?.name}'s plate inside its {Math.round(one!.cell.w)} × {Math.round(one!.cell.h)} compartment: typed over, its own size; empty, 25 mm in all round. Its rails' fill is in Terminals and Check's info lines. {/if}Split, each part goes to the backplate its centre is on, and Check says what's across the line. Merged, nothing moves: parts are measured from the merged plate.{/if}
    {box.frame ? "Sizes are the overall ones, from the enclosure's sheet." : "Sizes are inside."} Made wider or taller, the panel grows at the right and the foot.
  </p>
{/if}

<style>
  .fromdata {
    grid-column: 1 / -1;
    margin: 0;
    font-size: 12px;
    color: var(--text-2);
    align-self: end;
  }
  .sizes {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 14px;
    padding: 10px;
  }
  .views,
  .acts,
  .picked {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 6px;
    padding: 4px 10px;
  }
  .views .dim {
    margin-left: auto;
  }
  .picked {
    min-height: 32px;
    padding-top: 8px;
  }
  /* What's picked in one small grid (v0.9 E534): a label, W, H and a button or nothing, a row each. */
  .pgrid {
    display: grid;
    grid-template-columns: max-content max-content max-content minmax(0, max-content);
    align-items: center;
    gap: 6px 10px;
    padding: 2px 10px 6px;
  }
  .pgrid .k {
    font-size: 12px;
    color: var(--text-2);
  }
  .pgrid label {
    display: flex;
    align-items: center;
    gap: 4px;
    font-size: 12px;
    color: var(--text-2);
  }
  .pgrid input {
    width: 72px;
  }
  .pgrid .name.wide {
    grid-column: 2 / span 3;
    width: 180px;
  }
  .small {
    font-size: 12px;
    padding: 2px 8px;
  }
  .dim {
    color: var(--text-3);
    font-size: 12px;
  }
  .hint {
    margin: 6px 10px 0;
    font-size: 12px;
    color: var(--text-2);
  }
  .front {
    display: block;
    margin: 6px auto;
  }
  .box {
    fill: none;
    stroke: var(--line-strong);
    stroke-width: 2;
  }
  .over {
    fill: none;
    stroke: var(--text-3);
    stroke-dasharray: 2 4;
  }
  .part,
  .wall {
    cursor: pointer;
    outline: none;
  }
  .edge {
    fill: var(--field);
    stroke: var(--text-2);
    stroke-width: 1.5;
  }
  .plate .edge {
    stroke-dasharray: 7 4;
  }
  .bare .edge {
    fill: none;
    stroke: var(--line-strong);
    stroke-dasharray: 2 4;
  }
  .part:hover .edge {
    fill: var(--hover);
  }
  .part.sel .edge {
    fill: var(--picked);
    stroke: var(--accent);
    stroke-width: 2.5;
    stroke-dasharray: none;
  }
  .part:focus-visible .edge {
    stroke: var(--accent);
  }
  .swing {
    fill: none;
    stroke: var(--text-2);
    pointer-events: none;
  }
  .badge {
    fill: var(--raised);
    stroke: var(--line-strong);
  }
  .names {
    pointer-events: none;
  }
  .front text {
    fill: var(--text);
    font-size: 12px;
    text-anchor: middle;
    pointer-events: none;
  }
  .front .size {
    fill: var(--text-2);
    font-size: 11px;
  }
  .stripe {
    fill: var(--warn);
  }
  .wall rect {
    stroke: var(--warn);
  }
  .wall.sel rect {
    stroke: var(--accent);
    stroke-width: 2.5;
  }
  .front .wall text {
    fill: var(--warn);
    font-size: 11px;
    text-anchor: inherit;
  }
</style>
