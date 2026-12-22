<script lang="ts">
  /**
   * The Panel window's first page (v0.9 E90): the panel's size, and its front drawn, its doors or its backplates, each
   * picked (Shift for several) and split, merged, matched, taken out, with internal walls between backplates (v0.9 E150).
   */
  import { doorPanes, leafPairs, paneName, panelFront, panelPlates, plateCell, plateNames, wallName } from "../../core/ga";
  import { addPlate, addWall, barePlaces, matchDoors, mergeDoors, mergePlates, removeDoor, removePlate, removeWall, resizePlate, setCanopy, setGlandPlates, setLockLeaf, setPanelFrame, setPanelSize, setStandoff, splitDoor, splitPlate, updateDoor } from "../../core/ops";
  import { SURFACE_TITLES } from "../../core/panel";
  import { glandSide } from "../../core/forshow";
  import { type Cell, lineBetween, unionOf } from "../../core/tiling";
  import { BACKPLATE_OFF, type GlandSide, type Project } from "../../core/model";
  import type { Editor } from "../editor.svelte";
  import { held } from "../keys";

  let { editor }: { editor: Editor } = $props();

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
</script>

{#if box}
  <div class="sizes">
    <label title={box.frame ? OVERALL : "Across, inside"}>Width (mm)<input type="number" min="50" step="10" value={box.w} onchange={(e) => editor.apply((p) => setPanelSize(p, { w: num(e.currentTarget.value) }))} /></label>
    <label title={box.frame ? OVERALL : "Up and down, inside"}>Height (mm)<input type="number" min="50" step="10" value={box.h} onchange={(e) => editor.apply((p) => setPanelSize(p, { h: num(e.currentTarget.value) }))} /></label>
    <label title={box.frame ? OVERALL : "Front to back, inside: its sides, its top and its bottom are worked out from it, and Check reads parts' depths against it"}>Depth (mm)<input type="number" min="20" step="10" value={box.d} onchange={(e) => editor.apply((p) => setPanelSize(p, { d: num(e.currentTarget.value) }))} /></label>
    <label title="How far each backplate's face is from the enclosure's back: Check reads the depths of what's on it, and the 3D view shows it, from there. 51 mm to start; less where your enclosure's sheet says so">Backplate stands off (mm)<input type="number" min="0" step="1" value={box.standoff ?? BACKPLATE_OFF} onchange={(e) => editor.apply((p) => setStandoff(p, e.currentTarget.value === "" ? undefined : num(e.currentTarget.value)))} /></label>
    <label class="check" title="The enclosure has a perforated frame inside it and inside its doors, as a floor-standing one often has. The backplate starts 100 mm narrower and 112 mm shorter than the enclosure, to go inside it (50 mm each way without); Check warns of a part on a door that's on the door's frame; and the 3D view shows it. Nothing is fixed to it here"><input type="checkbox" checked={!!box.frame} onchange={(e) => editor.apply((p) => setPanelFrame(p, e.currentTarget.checked))} /> Mounting frame</label>
    <label class="check" title="The panel has a sloped hood over its top, out past its front and both sides, as one that stands outside has. Its gland plates are then on the bottom, unless you set them. For show, in the 3D view and the pictures taken from it: it isn't on a layout, in the bill or in Check, and the panel's own sizes don't change"><input type="checkbox" checked={!!box.canopy} onchange={(e) => editor.apply((p) => setCanopy(p, e.currentTarget.checked))} /> Rain canopy</label>
    <!-- For show (v0.9 E259, E263). -->
    <label title="Which side the panel's gland plates are on, in the 3D view and in the build pack's picture of what bonds to what: the top, as most are, unless its glands are laid out on the bottom and not the top. For show: they aren't on a layout, in the bill or in Check">Gland plates<select value={box.glandPlates ?? ""} onchange={(e) => editor.apply((p) => setGlandPlates(p, (e.currentTarget.value || undefined) as GlandSide | undefined))}><option value="">Auto ({glandSide({ ...editor.project, panel: { ...box, glandPlates: undefined } })})</option><option value="top">Top</option><option value="bottom">Bottom</option></select></label>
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
    <span class="grow"></span>
    {#if one && one.kind !== "bare"}
      <label>W<input type="number" step="10" value={Math.round(one.cell.w)} disabled={Math.round(one.cell.w) === box.w} onchange={(e) => setSize("w", num(e.currentTarget.value))} title="Its width, mm: what's beside it takes or gives the room" /></label>
      <label>H<input type="number" step="10" value={Math.round(one.cell.h)} disabled={Math.round(one.cell.h) === box.h} onchange={(e) => setSize("h", num(e.currentTarget.value))} title="Its height, mm: what's above or below it takes or gives the room" /></label>
    {/if}
    {#if pane}
      <label>Name<input class="name" placeholder={pane.label} value={pane.name ?? ""} onchange={(e) => act((p) => updateDoor(p, front!.id, pane.col, pane.row, { name: e.currentTarget.value }), [one!.key])} title="Its name, printed small at its top left" /></label>
    {/if}
  </div>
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
    {:else}Split, each part goes to the backplate its centre is on, and Check says what's across the line. Merged, nothing moves: parts are measured from the merged plate.{/if}
    {box.frame ? "Sizes are the overall ones, from the enclosure's sheet." : "Sizes are inside."} Made wider or taller, the panel grows at the right and the foot.
  </p>
{/if}

<style>
  .sizes {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 14px;
    padding: 10px;
  }
  .sizes label {
    display: flex;
    flex-direction: column;
    gap: 3px;
    font-size: 12px;
    color: var(--text-2);
  }
  .sizes label.check {
    flex-direction: row;
    align-items: center;
    align-self: end;
    gap: 6px;
    padding-bottom: 5px;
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
  .picked label {
    display: flex;
    align-items: center;
    gap: 4px;
    font-size: 12px;
    color: var(--text-2);
  }
  .picked input {
    width: 72px;
  }
  .picked .name {
    width: 110px;
  }
  .grow {
    flex: 1;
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
