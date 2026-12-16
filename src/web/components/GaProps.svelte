<script lang="ts">
  import { sheetName } from "../../core/panel";
  /** Where something is (v0.9 E1): *sheet 3*, or a surface by its name. */
  const where = (pg: { number: number; title: string; surface?: true }) => (pg.surface ? pg.title : sheetName(pg).toLowerCase());
  import FieldInput from "./FieldInput.svelte";
  import { moduleTypeName } from "../../core/modules";
  import { FIXING_NAMES, PLATE_COLOURS, PLATE_HOLE_MM, PLATE_SYMBOL_GROUPS, PLATE_SYMBOLS, plateColours, plateFixing, symbolPaths, type PlateArrow, type PlateColour } from "../../core/plates";
  import { lockSurface, addPlatesForDoors, setHandleFree, setTrunkingWidth, deleteGaItems, joinDoorBelow, setPlateBehind, sizePlateFromDoor, rotateGaItems, setDevices, setGaSettings, setGaSize, setLayoutRules, splitDoor, splitGaStrip, updateDoor, updateGaItem, updateElementAnywhere, takeEarthBarDevice } from "../../core/ops";
  import { earthBarDiffers, earthBarDriven } from "../../core/drives";
  import {
    GA_SCALES,
    VIEW_NAMES,
    isSideView,
    sideOwner,
    deviceSize,
    gaItemDevice,
    partDevice,
    itemStrip,
    plateRect,
    doorColumns,
    doorLeaves,
    doorPanes,
    plateDoor,
    doorOwner,
    paneName,
    sheetPanes,
    fitScale,
    gaFrame,
    gaSizes,
    layoutRules,
    gaSize,
    isDoorDevice,
    moduleGaSize,
    railFill,
    DIN_RAIL_MM,
    railNumber,
    sheetLeaves,
    stripSize,
    suitsKey,
    DETAIL_ZOOMS,
    placedAs,
    viewScales,
    scaleText,
    detailOf,
    frameCaption,
    frameOf,
    zoomText,
    fitZoom,
    plateTag,
  } from "../../core/ga";
  import type { DoorLeaf, DoorLegend, GaView, TextPlace } from "../../core/model";
  import { earthPointsLine } from "../../core/checks";
  import { clockText, handleAngles, throughPage, deviceCutout, doorDevicePart, doorDeviceSize, earthBarPitch, earthBarSize, handleTie, hasDoorHandle, placedParts, TRUNKING_WIDTHS, trunkingSize } from "../../core/ga";
  import { DOOR_LEGENDS, EARTH_BAR_THREADS, EARTH_BAR_WAYS } from "../../core/model";
  /** The nine places for a label plate's text, row by row. */
  const PLACES: (TextPlace | "middle")[] = ["top-left", "top", "top-right", "left", "middle", "right", "bottom-left", "bottom", "bottom-right"];
  import { deviceLabel } from "../../core/devices";
  import { api } from "../api";
  import { deviceLibrary } from "../devices.svelte";
  import { displayTag } from "../../core/tags";
  import { plateTooBig } from "../../core/platemake";
  import type { Editor } from "../editor.svelte";

  /** Layout workbench (GA sheets), right side: the selected item, or the sheet's enclosure and the size library. */
  let { editor }: { editor: Editor } = $props();

  const page = $derived(editor.page);
  /** The sheet the picked items are on: this one, or one a frame shows (design-v0.3 §6). */
  const ip = $derived(editor.gaSelectionPage);
  const items = $derived((ip.gaItems ?? []).filter((i) => editor.selection.includes(i.id)));
  const one = $derived(items.length === 1 ? items[0]! : null);
  const byId = $derived(new Map(editor.project.pages.flatMap((pg) => pg.elements.map((e) => [e.id, { e, pg }]))));
  const sizes = $derived(gaSizes(editor.project));
  let showSizes = $state(false);

  // Its device is picked in Design (v0.5 A70): here it's only shown, with a way there.
  // Its library device's pictures, once the library's been opened (v0.8 E114: a project reads nothing from it before).
  const useLib = $derived(editor.project.useDeviceLibrary !== false);
  const first = $derived(one?.refs?.[0] ? byId.get(one.refs[0])?.e : undefined);
  /** A controller's module (or plant in the panel) on the GA. */
  const mod = $derived(one?.module ? editor.project.plant.find((x) => x.id === one.module) : undefined);
  /** Its row in Design's Devices view. */
  const rowKey = $derived.by(() => {
    // An earth bar (v0.8 E149): its own row.
    if (one?.kind === "earthbar") return `ebar:${one.id}`;
    if (!one || one.kind !== "device" || one.part) return "";
    if (mod) return `plant:${mod.id}`;
    const strip = itemStrip(editor.project, one);
    if (strip) return `strip:${strip}`;
    return first && suitsKey(editor.project, first) ? `el:${first.id}` : "";
  });
  const dev = $derived(one ? gaItemDevice(editor.project, one) : undefined);
  /** A strip's name, and whether each of its terminals has a device (v0.8 E316). */
  const stripName = $derived(one && one.kind === "device" && !one.part ? itemStrip(editor.project, one) : null);
  const stripDone = $derived(!!stripName && (one?.refs ?? []).every((r) => !!byId.get(r)?.e.device && editor.project.devices?.some((d) => d.id === byId.get(r)!.e.device)));
  const libEntry = $derived(dev && useLib ? deviceLibrary.bySerial(dev.serial) : undefined);
  /** The size it has from its device (a strip: each terminal its device). */
  const devSize = $derived.by(() => {
    if (!one) return null;
    // A strip's worked-out length (v0.8 E316), whatever its terminals' devices.
    if (itemStrip(editor.project, one)) return stripSize(editor.project, one.refs ?? []);
    if (!dev) return null;
    if (mod) return moduleGaSize(editor.project, mod);
    return first ? deviceSize(editor.project, first) : null;
  });
  /** Sized by hand since the device was picked (either way round). */
  const handSized = $derived(!!devSize && !!one && !((one.w === devSize.w && one.h === devSize.h) || (one.w === devSize.h && one.h === devSize.w)));
  const num = (v: string) => Number(v);

  // The sheet: its view, its door (one or two leaves, or another sheet's door) and what it shows.
  const owner = $derived(page.ga ? doorOwner(editor.project, page) : null);
  const ownDoor = $derived(!!owner && owner.id === page.id);
  const leaves = $derived(owner ? doorLeaves(owner) : []);
  // A modular door (v0.4.x M13): columns of stacked doors.
  const modular = $derived(!!owner?.ga?.columns?.length);
  const columns = $derived(owner ? doorColumns(owner) : []);
  const panes = $derived(owner ? sheetPanes(editor.project, owner) : []);
  // Every door of every door front, for a backplate to sit behind.
  const plateDoors = $derived(
    editor.project.pages
      .filter((p) => p.ga?.view === "door-front" && !p.ga.of)
      .flatMap((f) => doorPanes(f).map((pn) => ({ value: `${f.id}|${pn.col}:${pn.row}`, label: `${paneName(pn)}, ${f.surface ? f.title : `door on sheet ${f.number}`}` }))),
  );
  const door = (col: number, row: number | null, patch: { w?: number; h?: number; hinge?: "left" | "right"; name?: string }) => editor.apply((p) => updateDoor(p, editor.pageId, col, row, patch));
  const doorFronts = $derived(editor.project.pages.filter((p) => p.ga?.view === "door-front" && !p.ga.of && p.id !== page.id));
  const frame = $derived(page.ga ? gaFrame(editor.project, page) : null);
  const fits = $derived(frame ? fitScale(frame.w, frame.h) : 1);
  const fill = $derived(one?.kind === "rail" ? railFill(ip).find((f) => f.rail.id === one.id) : undefined);
  /** A door device's size and where it's from (v0.8 E189): its device's, or the default. */
  const doorSize = $derived(one ? doorDeviceSize(editor.project, one) : null);
  const doorDevice = $derived(!!first && one?.kind === "device" && (one.part === "handle" || isDoorDevice(editor.project, first)));
  /** Any other part through a door or a side (v0.9 E5): a meter, a fan; its cut-out from its device, as a lamp's. */
  const throughPart = $derived(!doorDevice && one?.kind === "device" && !!(one.refs?.length || one.module) && !!ip && throughPage(editor.project, ip));
  function setLeaves(next: DoorLeaf[]) {
    editor.apply((p) => setGaSettings(p, editor.pageId, { leaves: next }));
  }
  const pct = (a: number, b: number) => (b > 0 ? Math.round((a / b) * 100) : 0);
</script>

<div class="props">
  {#if !page.ga}
    <h3>Layout workbench</h3>
    <p class="hint">Pick a GA sheet from the list, or add one on the left.</p>
  {:else if one}
    {#if ip.id !== page.id}<p class="hint">On {where(ip)}, seen through a frame: changes are made there.</p>{/if}
    <h3>{one.kind === "rail" ? `DIN rail ${railNumber(ip, one)}` : one.kind === "trunking" ? "Trunking" : one.kind === "earthbar" ? "Earth bar" : one.kind === "label" ? "Label plate" : one.kind === "dim" ? "Dimension" : one.kind === "detail" ? `Detail ${one.letter ?? ""}` : one.kind === "frame" ? (one.surface ? "View" : "Detail frame") : one.part === "handle" ? "Door handle" : "Device"}</h3>
    {#if one.kind === "detail"}
      {@const f = frameOf(editor.project, one.id)}
      <div class="grid">
        <label>Letter<input value={one.letter ?? ""} onchange={(e) => editor.apply((p) => updateGaItem(p, ip.id, one.id, { letter: e.currentTarget.value }))} /></label>
        <label>Title<FieldInput {editor} fields={false} placeholder="e.g. SUPPLY FAN" value={one.text ?? ""} onchange={(v) => editor.apply((p) => updateGaItem(p, ip.id, one.id, { text: v }))} /></label>
      </div>
      <p class="hint">
        {#if f}Shown on sheet {f.page.number} at {zoomText(f.it.zoom ?? 1)}. <button class="link-btn" onclick={() => editor.goTo(f.it.id)}>Show it →</button>
        {:else}Not shown yet: add a detail sheet and use Place detail… there.{/if}
      </p>
    {/if}
    {#if one.kind === "frame" && one.surface}
      <!-- A view of a whole surface (v0.9 E1): its scale, and whether its dimensions and notes show. -->
      {@const s = editor.project.pages.find((p) => p.id === one.surface)}
      <p class="hint">{frameCaption(editor.project, one)}</p>
      {#if s}
        <label>
          Scale
          <select value={String(one.zoom ?? 1)} onchange={(e) => editor.apply((p) => updateGaItem(p, ip.id, one.id, { zoom: Number(e.currentTarget.value) }))}>
            {#each viewScales(s) as n (n)}<option value={String(1 / n)}>{scaleText(n)}{n === s.ga?.scale ? " (its own)" : ""}</option>{/each}
          </select>
        </label>
        <label class="check"><input type="checkbox" checked={!one.plain} onchange={(e) => editor.apply((p) => updateGaItem(p, ip.id, one.id, { plain: !e.currentTarget.checked }))} /> Show dimensions and notes</label>
        <button class="link-btn" onclick={() => editor.setPage(s.id)}>Go to {s.title} →</button>
      {/if}
    {:else if one.kind === "frame"}
      {@const d = detailOf(editor.project, one)}
      <p class="hint">{frameCaption(editor.project, one)}</p>
      <label>
        Scale
        <span class="scale">
          <select value={String(one.zoom ?? 1)} onchange={(e) => editor.apply((p) => updateGaItem(p, ip.id, one.id, { zoom: Number(e.currentTarget.value) }))}>
            {#each DETAIL_ZOOMS as k (k)}<option value={String(k)}>{zoomText(k)}</option>{/each}
          </select>
          {#if d}
            {@const best = fitZoom(d.it.w, d.it.h)}
            <button title="The largest that fits the sheet, as a new frame starts: {zoomText(best)}" onclick={() => editor.apply((p) => updateGaItem(p, ip.id, one.id, { zoom: best }))}>Fit</button>
          {/if}
        </span>
      </label>
      {#if d}<button class="link-btn" onclick={() => editor.goTo(d.it.id)}>Show detail {d.it.letter} on {where(d.page)} →</button>{/if}
    {/if}
    {#if fill}
      <p class="fill" class:over={fill.overlaps.length || fill.overhang.length}>
        Fill: {fill.used} of {fill.length} mm ({pct(fill.used, fill.length)}%), {fill.devices.length} device{fill.devices.length === 1 ? "" : "s"}.
        {#if fill.overlaps.length}{fill.overlaps.length} overlap{fill.overlaps.length === 1 ? "s" : ""}.{/if}
        {#if fill.overhang.length}{fill.overhang.length} run{fill.overhang.length === 1 ? "s" : ""} off the end.{/if}
      </p>
    {/if}
    {#if one.kind === "dim" && one.dim}
      {@const dim = one.dim}
      <label>
        Style
        <select value={dim.style} onchange={(e) => editor.apply((p) => updateGaItem(p, ip.id, one.id, { dim: { ...dim, style: e.currentTarget.value as "chain" | "baseline" } }))}>
          <option value="chain">Chain: the gaps along a run</option>
          <option value="baseline">Baseline: each distance from the first point</option>
        </select>
      </label>
      <p class="hint">
        {dim.axis === "h" ? "Horizontal" : "Vertical"}, {dim.points.length} points, {dim.points.filter((p) => p.item).length} on items (it follows them when they move). Drag it to move its line.
      </p>
    {/if}
    {#if one.kind === "label"}
      <!-- Its tag (v0.8 E1, E372): given when it's placed, never typed, never reused; shown, not a box to type in. -->
      <div class="devline" title="Given when the plate is placed, counting on: it's never reused, so it can't come to mean another plate">Tag: <b>{plateTag(one)}</b> (given, never reused)</div>
      <label>
        Text (a line break for a second line)
        <!-- With the picker (v0.8 E306): a field (its serial number, say) or a drafting character where the caret is. -->
        <FieldInput {editor} multiline value={one.text ?? ""} onchange={(v) => editor.apply((p) => updateGaItem(p, ip.id, one.id, { text: v }))} />
      </label>
      <!-- A text height a line (v0.8 E23): the second line's beside the first's, the first's unless typed. -->
      <div class="pair2">
        <label>
          Engraved text height (mm)
          <input type="number" min="1" step="0.5" value={one.textMm ?? 5} onchange={(e) => editor.apply((p) => updateGaItem(p, ip.id, one.id, { textMm: num(e.currentTarget.value) }))} />
        </label>
        <label title="The second line's height: the first's unless typed">
          Second line (mm)
          <input type="number" min="1" step="0.5" value={one.text2Mm ?? ""} placeholder={String(one.textMm ?? 5)} onchange={(e) => editor.apply((p) => updateGaItem(p, ip.id, one.id, { text2Mm: e.currentTarget.value ? num(e.currentTarget.value) : undefined }))} />
        </label>
      </div>
      <!-- Its words too big for it (v0.8 E373): drawn anyway, amber, and said here with what would fit. -->
      {@const big = plateTooBig(editor.project, editor.page, one)}
      {#if big}<p class="warn">{big}</p>{/if}
      <p class="hint">Long lines wrap at their spaces to fit. Its lines are drawn at their heights, to scale, on the layout, in a detail and in the export.</p>
      <!-- Its colours (v0.8 E23): the back picked, its text black or white by it, shown, never set. -->
      {@const pc = plateColours(one)}
      <div class="pair2">
        <label>
          Colour
          <select value={one.colour ?? "white"} onchange={(e) => editor.apply((p) => updateGaItem(p, ip.id, one.id, { colour: e.currentTarget.value as PlateColour }))}>
            {#each PLATE_COLOURS as c (c.value)}<option value={c.value}>{c.label}</option>{/each}
          </select>
        </label>
        <label title="Worked out from its colour: black on White and Yellow, white on the rest">
          Text
          <input value={pc.text === "black" ? "Black" : "White"} readonly />
        </label>
      </div>
      <!-- Its symbol (v0.8 E23): from the library of sixteen, in four groups, at its left. -->
      <div class="placelabel">Symbol</div>
      <div class="symbols">
        <button class:on={!one.symbol} title="None" onclick={() => editor.apply((p) => updateGaItem(p, ip.id, one.id, { symbol: undefined }))}>None</button>
        {#each PLATE_SYMBOL_GROUPS as g (g)}
          <div class="symgroup">{g}</div>
          <div class="symrow">
            {#each PLATE_SYMBOLS.filter((x) => x.group === g) as sy (sy.value)}
              <button class="sym" class:on={one.symbol === sy.value} title={sy.label} aria-label={sy.label} onclick={() => editor.apply((p) => updateGaItem(p, ip.id, one.id, { symbol: sy.value }))}>
                <svg viewBox="0 0 100 100" width="22" height="22">{#each symbolPaths(sy.value) as sp, i (i)}<path d={sp.d} fill={sp.fill ? "currentColor" : "none"} stroke="currentColor" stroke-width="6" stroke-linejoin="round" stroke-linecap="round" />{/each}</svg>
              </button>
            {/each}
          </div>
        {/each}
      </div>
      {#if one.symbol === "arrow"}
        <label>
          Arrow
          <select value={one.arrow ?? "up"} onchange={(e) => editor.apply((p) => updateGaItem(p, ip.id, one.id, { arrow: e.currentTarget.value as PlateArrow }))}>
            {#each ["up", "down", "left", "right"] as a (a)}<option value={a}>{a[0]!.toUpperCase() + a.slice(1)}</option>{/each}
          </select>
        </label>
      {/if}
      <!-- Its fixing (v0.8 E23): 2 holes to start (ruled), 4, or adhesive; a door back's adhesive only. -->
      {#if ip.ga?.view === "door-back"}
        <p class="hint">Adhesive: on a door back its fixings would show on the front of the door, so holes aren't offered.</p>
      {:else}
        <div class="pair2">
          <label>
            Fixing
            <select value={plateFixing(one, false)} onchange={(e) => editor.apply((p) => updateGaItem(p, ip.id, one.id, { fixing: e.currentTarget.value === "2" ? undefined : (e.currentTarget.value as "4" | "adhesive") }))}>
              {#each ["2", "4", "adhesive"] as const as f (f)}<option value={f}>{FIXING_NAMES[f]}</option>{/each}
            </select>
          </label>
          {#if plateFixing(one, false) !== "adhesive"}
            <label>
              Hole Ø (mm)
              <input type="number" min="1" step="0.5" value={one.holeMm ?? PLATE_HOLE_MM} onchange={(e) => editor.apply((p) => updateGaItem(p, ip.id, one.id, { holeMm: num(e.currentTarget.value) }))} />
            </label>
          {/if}
        </div>
      {/if}
      <!-- Where the text sits on the plate (v0.4.x T12). -->
      <div class="placelabel">Text position</div>
      <div class="places">
        {#each PLACES as pl (pl)}
          <button class:on={(one.textAt ?? "middle") === pl} title={pl} aria-label={`Text ${pl}`} onclick={() => editor.apply((p) => updateGaItem(p, ip.id, one.id, { textAt: pl === "middle" ? undefined : pl }))}><span class="dot"></span></button>
        {/each}
      </div>
    {/if}
    {#if one.kind === "device" && one.part === "handle"}
      <!-- Its type, a lever's length and its positions (v0.9 E40, E26): its isolator's device's, read only here, as its
           cut-out is, changed there by Devices →. -->
      {@const hdev = partDevice(editor.project, one)}
      {@const hel = doorDevicePart(editor.project, one)?.el}
      {@const [ha0, ha1] = hel ? handleAngles(editor.project, hel) : [0, 90]}
      <label title="Its isolator's device says: change it in Devices, and the door's handle is redrawn">
        Handle <span class="hint">{hdev ? "From its device" : "Its isolator has no device yet"}</span>
        <span class="ro"><input value={hdev?.handle === "lever" ? `Lever, ${hdev.leverLength ?? "its own"} mm` : "Rotary"} readonly /> <button class="link-btn" onclick={() => (hdev ? editor.goToDevice(hdev.id) : editor.openDevices([]))}>Devices →</button></span>
      </label>
      <p class="hint">0 at {clockText(ha0)}, I at {clockText(ha1)}{hdev?.angles ? ", as its device sets them" : ""}.</p>
    {/if}
    {#if one.kind === "device" && first && hasDoorHandle(first)}
      <!-- An isolator worked through the door (v0.8 E115): its body and its handle kept in line, or freed. -->
      {@const parts = placedParts(editor.project, first.id)}
      {@const tie = handleTie(editor.project, first.id)}
      {@const other = one.part === "handle" ? parts.body : parts.handle}
      <div class="pair">
        {#if tie}
          <p class="hint">{one.part === "handle" ? "Its body is" : "Its handle is"} on sheet {other!.page.number}, in line through the door: moving one moves the other.</p>
          <button onclick={() => first && editor.apply((p) => setHandleFree(p, first.id, true))} title="Place and move them apart, as on an offset shaft kit">Free its handle</button>
        {:else if parts.handle?.it.free}
          <p class="hint">Its handle is freed: {one.part === "handle" ? "its body" : "it"} moves alone{other ? ` (on ${other.page.surface ? other.page.title : `sheet ${other.page.number}`})` : ""}.</p>
          <button disabled={!parts.body} onclick={() => first && editor.apply((p) => setHandleFree(p, first.id, false))} title="Bring the handle back in front of the body">Line up again</button>
        {:else if !other}
          <p class="hint">{one.part === "handle" ? "Its body isn't" : "Its handle isn't"} on a GA yet: Place parts… offers it, and it lines up.</p>
        {:else}
          <p class="hint">{one.part === "handle" ? "Its body" : "Its handle"} is on {where(other.page)}, with no backplate behind the door between them: each is placed and moved alone.</p>
        {/if}
      </div>
      <!-- A link to the part it works or is worked by (v0.9 E29): the handle to its isolator's body on the backplate, and back. -->
      {#if other}
        <button class="link-btn" onclick={() => editor.goTo(other.it.id)} title={one.part === "handle" ? "Its isolator's body, on the backplate" : "Its handle, on the door"}>{one.part === "handle" ? `Show its body on ${where(other.page)} →` : `Show its handle on ${where(other.page)} →`}</button>
      {/if}
    {/if}
    {#if one.kind === "device" && one.part !== "handle" && first && (first.symbol === "lamp" || first.symbol === "pushbutton")}
      <!-- A door device's legend (v0.8 E5): above (the start, E180), below, left or right of it; the device doesn't
           move. Its text is its part's label (E184). A selector's plate goes round it (E192): no Legend. -->
      <!-- Its legend's words (v0.9 E28): from its schematic label, followed until typed over here or in Draft; *Back to
           its label* follows it again. Only a legend is written over: a device's label isn't, on a layout. -->
      {@const lel = doorDevicePart(editor.project, one)?.el}
      {#if lel && lel.symbol !== "isolator"}
        {@const typed = typeof lel.params.legend === "string" && lel.params.legend.trim() ? lel.params.legend : ""}
        <label title="What its legend reads: its part's label until typed over">
          Legend's words
          <FieldInput {editor} value={typed} placeholder={lel.label ? `as its label: ${lel.label}` : "as its label"} onchange={(v) => editor.apply((p) => updateElementAnywhere(p, lel.id, { params: { legend: v.trim() } }))} />
        </label>
        {#if typed}
          <p class="hint">Typed over: its label reads {lel.label ? `“${lel.label}”` : "nothing"}. <button class="link-btn" onclick={() => editor.apply((p) => updateElementAnywhere(p, lel.id, { params: { legend: "" } }))}>Back to its label</button></p>
        {:else}
          <p class="hint">Follows its label: change the label on its sheet and the legend follows.</p>
        {/if}
      {/if}
      <label title="Where its legend is: the device stays where it is">
        Legend
        <select value={one.legend ?? "above"} onchange={(e) => editor.apply((p) => updateGaItem(p, ip.id, one.id, { legend: e.currentTarget.value === "above" ? undefined : (e.currentTarget.value as DoorLegend) }))}>
          {#each DOOR_LEGENDS as l (l.value)}<option value={l.value}>{l.label}</option>{/each}
        </select>
      </label>
      <!-- Through its plate (v0.8 E296): one plate the device goes through, its legend on its side; held by the device. -->
      <label class="tick" title="One plate the device goes through, its legend on the side Legend says: held by the device, adhesive, no holes. Unticked, its legend is a plate of its own beside it">
        <input type="checkbox" checked={one.through === true} onchange={(e) => editor.apply((p) => updateGaItem(p, ip.id, one.id, { through: e.currentTarget.checked || undefined }))} /> Through its plate
      </label>
    {/if}
    {#if one.kind === "device" && one.refs?.length}
      <div class="refs">
        {#each one.refs.slice(0, 12) as r (r)}
          {@const x = byId.get(r)}
          {#if x}
            <button class="link-btn" onclick={() => editor.goTo(r)} title="Show it on the schematic">
              {displayTag(x.e, editor.project) || x.e.symbol} (sheet {x.pg.number}) →
            </button>
          {:else}<span class="hint">{r}: no longer on the schematic</span>{/if}
        {/each}
        {#if one.refs.length > 12}<span class="hint">and {one.refs.length - 12} more</span>{/if}
      </div>
    {/if}
    {#if first?.symbol === "terminal" && !one.part && (one.refs?.length ?? 0) > 1}
      <!-- A strip longer than its rail is split, the rest on the next rail (v0.4.x T4). -->
      <label title="This terminal and the ones after it go on a second item, on the next rail down; delete that item to join them again">
        Split here
        <select value="" onchange={(e) => {
          const at = e.currentTarget.value;
          e.currentTarget.value = "";
          if (!at) return;
          let made = "";
          editor.apply((p) => (made = splitGaStrip(p, ip.id, one.id, at).id));
          if (made) editor.selection = [made];
        }}>
          <option value="">Split the strip at…</option>
          {#each (one.refs ?? []).slice(1) as r (r)}
            {@const x = byId.get(r)}
            <option value={r}>{x ? displayTag(x.e, editor.project) || "?" : r}{x ? ` (sheet ${x.pg.number})` : ""}</option>
          {/each}
        </select>
      </label>
    {/if}
    {#if mod?.module}
      <p class="hint">{mod.tag || `${mod.prefix || "A"}?`} · {moduleTypeName(mod.module)}, a controller's module (Design's Controller view).</p>
    {/if}
    {#if stripName}
      <!-- A strip's devices are its terminals' (v0.8 E316): its window says what it's built of. -->
      <div class="devline">
        <span>Built of</span>
        <span class:none={!stripDone}>{dev ? deviceLabel(dev) : stripDone ? "its terminals' devices" : "terminals with no device: their generic sizes"}</span>
        <button class="link-btn" onclick={() => editor.openStrip(stripName)} title="The strip as it's built: each terminal's device, its ends and markers">Terminals…</button>
      </div>
      {#if devSize && handSized}
        <p class="hint">
          Sized by hand: {one.w} × {one.h} mm (it's worked out at {devSize.w} × {devSize.h}).
          <button class="link-btn" onclick={() => editor.apply((p) => updateGaItem(p, ip.id, one.id, one.h > one.w ? { w: devSize.h, h: devSize.w } : { w: devSize.w, h: devSize.h }))}>Back to its worked-out size</button>
        </p>
      {/if}
    {:else if rowKey}
      <!-- Shown, not set (v0.5 A70): a device is picked in Design. -->
      <div class="devline">
        <span>Device</span>
        <span class:none={!dev}>{dev ? deviceLabel(dev) : one.kind === "earthbar" ? "none yet: listed by its thread and ways" : "none yet: its generic size"}</span>
        <button class="link-btn" onclick={() => editor.showDevice(rowKey)} title="Its row in Design's Devices view, where its device is picked">In Design →</button>
        {#if dev && editor.project.devices?.some((d) => d.id === dev.id)}
          <!-- v0.8 E134: to the device itself, to edit it. -->
          <button class="link-btn" onclick={() => editor.goToDevice(dev.id)} title="Devices… on the Project tab with this device picked, to edit it">Go to device</button>
        {/if}
      </div>
      {#if dev && devSize && handSized}
        <p class="hint">
          Sized by hand: {one.w} × {one.h} mm (its device says {devSize.w} × {devSize.h}).
          <button class="link-btn" onclick={() => editor.apply((p) => setDevices(p, [rowKey], dev.id))}>Back to its device's size</button>
        </p>
      {/if}
      {#if libEntry?.files.length}
        <div class="files">
          {#each libEntry.files as f (f.name)}
            <a href={api.devices.fileUrl(libEntry.id, f.name)} target="_blank" rel="noreferrer">🖼 {f.name}</a>
          {/each}
        </div>
      {/if}
    {/if}
    {#if one.kind === "device" && !doorDevice && (gaItemDevice(editor.project, one)?.mounting ?? []).filter((m) => m === "din" || m === "backplate").length > 1}
      <!-- A part whose device can go on a rail or be screwed down (v0.9 E3): where it's placed, or as set here by hand. -->
      {@const as = placedAs(editor.project, ip, one)}
      <label>
        Mounting
        <select value={one.mount ?? ""} onchange={(e) => editor.apply((p) => updateGaItem(p, ip.id, one.id, { mount: (e.currentTarget.value || undefined) as "din" | "backplate" | undefined }))}>
          <option value="">By where it's placed: {as === "din" ? "DIN rail" : "Backplate"}</option>
          <option value="din">DIN rail</option>
          <option value="backplate">Backplate</option>
        </select>
      </label>
    {/if}
    {#if one.kind === "device" && !one.refs?.length && !one.module}
      <!-- A device with no schematic part (v0.4.x M5): its name, tag and cut-out. -->
      <label>Name (on the bill of materials)<input value={one.text ?? ""} onchange={(e) => editor.apply((p) => updateGaItem(p, ip.id, one.id, { text: e.currentTarget.value }))} /></label>
      <label>Tag (printed on it)<input value={one.tag ?? ""} placeholder="e.g. HMI1" onchange={(e) => editor.apply((p) => updateGaItem(p, ip.id, one.id, { tag: e.currentTarget.value }))} /></label>
      <label>Door cut-out (mm: 22.3 round, or 92 x 92)<input placeholder="e.g. 186 x 138" value={one.cutout ?? ""} onchange={(e) => editor.apply((p) => updateGaItem(p, ip.id, one.id, { cutout: e.currentTarget.value }))} /></label>
    {/if}
    {#if doorDevice || throughPart}
      {@const fromDevice = deviceCutout(editor.project, one)}
      {@const pdev = partDevice(editor.project, one)}
      {#if !fromDevice && !pdev && (throughPart || one.part === "handle") && !one.cutout}<p class="hint warn">No cut-out set: give its device one (Check says so; no hole is marked out for it).</p>{/if}
      {#if fromDevice}
        <!-- Its device's (v0.8 E297), as its size is (E189): read only here; one change to the device changes every copy.
             A handle's is its isolator's device's, and its link goes there (v0.9 E33). -->
        <label title="Its device gives its cut-out: change it in Devices, and every door device given it follows">
          Door cut-out (mm) <span class="hint">From its device</span>
          <span class="ro"><input value={fromDevice} readonly /> <button class="link-btn" onclick={() => pdev && editor.goToDevice(pdev.id)}>Devices →</button></span>
        </label>
      {:else if pdev}
        <!-- A part with a device takes its cut-out from it only (v0.9 E34): read only, and where the device has none it
             says so, with the link to set it there. A lamp, push button or selector is drawn at the 22.3 standard meanwhile. -->
        {@const std = one.part !== "handle" && doorDevice ? "22.3" : ""}
        <label title="Its device gives its cut-out, and has none: set it in Devices, and every part given that device follows">
          Door cut-out (mm) <span class="hint warn">Not set: set it in Devices →</span>
          <span class="ro"><input value={std} placeholder="Not set" readonly /> <button class="link-btn" onclick={() => editor.goToDevice(pdev.id)}>Devices →</button></span>
        </label>
        {#if std}<p class="hint">Drawn at 22.3 round, a door device's standard, until its device has one.</p>{/if}
      {:else}
        <label>
          Door cut-out (mm: 22.3 round, or 92 x 92)
          <input placeholder="e.g. 22.3" value={one.cutout ?? ""} onchange={(e) => editor.apply((p) => updateGaItem(p, ip.id, one.id, { cutout: e.currentTarget.value }))} />
        </label>
      {/if}
    {/if}
    {#if doorDevice && one.part !== "handle"}
      <!-- Its own legend plate (v0.8 E307): a label plate's boxes, white, black text, adhesive to start. Several door
           devices picked are set together. On a label plate its legend is engraved there and this plate isn't made. -->
      {@const lp = one.legendPlate ?? {}}
      {@const ids = (ip.gaItems ?? []).filter((i) => editor.selection.includes(i.id) && i.kind === "device" && i.part !== "handle" && !!doorDevicePart(editor.project, i)).map((i) => i.id)}
      {@const setLp = (patch: NonNullable<typeof one.legendPlate>) => editor.apply((p) => { for (const id of ids.length ? ids : [one.id]) updateGaItem(p, ip.id, id, { legendPlate: { ...((ip.gaItems ?? []).find((x) => x.id === id)?.legendPlate ?? {}), ...patch } }); })}
      <div class="placelabel" title="The plate its legend is made on, when it isn't on a label plate: in the label plates export">Legend plate</div>
      <div class="pair2">
        <label>
          Colour
          <select value={lp.colour ?? "white"} onchange={(e) => setLp({ colour: e.currentTarget.value as PlateColour })}>
            {#each PLATE_COLOURS as c (c.value)}<option value={c.value}>{c.label}</option>{/each}
          </select>
        </label>
        <label title="Worked out from its colour: black on White and Yellow, white on the rest">
          Text
          <input value={plateColours({ colour: lp.colour }).text === "black" ? "Black" : "White"} readonly />
        </label>
      </div>
      <div class="pair2">
        <label title="Adhesive to start: held by the device through its hole. Given holes, the plate grows to keep its words clear of them">
          Fixing
          <select value={lp.fixing ?? "adhesive"} onchange={(e) => setLp({ fixing: e.currentTarget.value === "adhesive" ? undefined : (e.currentTarget.value as "2" | "4") })}>
            {#each ["adhesive", "2", "4"] as const as f (f)}<option value={f}>{FIXING_NAMES[f]}</option>{/each}
          </select>
        </label>
        {#if lp.fixing}
          <label>
            Hole Ø (mm)
            <input type="number" min="1" step="0.5" value={lp.holeMm ?? PLATE_HOLE_MM} onchange={(e) => setLp({ holeMm: num(e.currentTarget.value) })} />
          </label>
        {/if}
      </div>
      <!-- A label plate's other features (v0.9 E27): its text heights and a symbol at its left. -->
      <div class="pair2">
        <label title="Its legend's engraved height: on the door, in a detail and in the export">
          Engraved text height (mm)
          <input type="number" min="1" step="0.5" value={lp.textMm ?? 5} onchange={(e) => setLp({ textMm: num(e.currentTarget.value) })} />
        </label>
        <label title="Its second line's height: the first's unless typed">
          Second line (mm)
          <input type="number" min="1" step="0.5" value={lp.text2Mm ?? ""} placeholder={String(lp.textMm ?? 5)} onchange={(e) => setLp({ text2Mm: e.currentTarget.value ? num(e.currentTarget.value) : undefined })} />
        </label>
      </div>
      <div class="placelabel">Symbol</div>
      <div class="symbols">
        <button class:on={!lp.symbol} title="None" onclick={() => setLp({ symbol: undefined })}>None</button>
        {#each PLATE_SYMBOL_GROUPS as g (g)}
          <div class="symgroup">{g}</div>
          <div class="symrow">
            {#each PLATE_SYMBOLS.filter((x) => x.group === g) as sy (sy.value)}
              <button class="sym" class:on={lp.symbol === sy.value} title={sy.label} aria-label={sy.label} onclick={() => setLp({ symbol: sy.value })}>
                <svg viewBox="0 0 100 100" width="22" height="22">{#each symbolPaths(sy.value) as sp, i (i)}<path d={sp.d} fill={sp.fill ? "currentColor" : "none"} stroke="currentColor" stroke-width="6" stroke-linejoin="round" />{/each}</svg>
              </button>
            {/each}
          </div>
        {/each}
      </div>
      {#if lp.symbol === "arrow"}
        <label>
          Arrow
          <select value={lp.arrow ?? "up"} onchange={(e) => setLp({ arrow: e.currentTarget.value as PlateArrow })}>
            {#each ["up", "down", "left", "right"] as a (a)}<option value={a}>{a[0]!.toUpperCase() + a.slice(1)}</option>{/each}
          </select>
        </label>
      {/if}
    {/if}
    {#if one.kind === "device" && (one.refs?.length || one.module) && !doorDevice}
      <!-- A device's label isn't changed on a layout (v0.9 E28): its part's, edited in Draft; *Names* switches labels and tags. -->
      <p class="hint">Its label is its part's, set in Draft: <em>Names</em> on the bar shows labels or tags.</p>
    {/if}
    {#if one.kind === "earthbar"}
      <!-- An earth bar (v0.8 E149, E254): its thread and its ways picked; its size worked out, nothing sized by hand. No tag. -->
      {@const z = earthBarSize(one)}
      {@const byDev = new Map(earthBarDriven(editor.project, one).map((x) => [x.field, x]))}
      <div class="grid">
        <label>X (mm)<input type="number" step="5" value={one.x} onchange={(e) => editor.apply((p) => updateGaItem(p, ip.id, one.id, { x: num(e.currentTarget.value) }))} /></label>
        <label>Y (mm)<input type="number" step="5" value={one.y} onchange={(e) => editor.apply((p) => updateGaItem(p, ip.id, one.id, { y: num(e.currentTarget.value) }))} /></label>
        <!-- Its device's thread and ways, where the device sets them (v0.8 E291): greyed, taken by hand. -->
        {#if byDev.get("thread")}
          <label class="off" title="Its device's, set in Devices: Take the device's sizes the bar to it">Thread<select disabled><option>{byDev.get("thread")!.value} (its device's)</option></select></label>
        {:else}
          <label>Thread
            <select value={z.hole} onchange={(e) => editor.apply((p) => updateGaItem(p, ip.id, one.id, { hole: e.currentTarget.value }))}>
              {#each EARTH_BAR_THREADS as t (t)}<option value={t}>{t}</option>{/each}
            </select>
          </label>
        {/if}
        {#if byDev.get("ways")}
          <label class="off" title="Its device's, set in Devices: Take the device's sizes the bar to it">Ways<input type="number" disabled value={byDev.get("ways")!.value} /></label>
        {:else}
          <label>Ways<input type="number" step="1" min={EARTH_BAR_WAYS[0]} max={EARTH_BAR_WAYS[1]} value={z.points} onchange={(e) => editor.apply((p) => updateGaItem(p, ip.id, one.id, { points: num(e.currentTarget.value) }))} /></label>
        {/if}
      </div>
      {@const barDiffers = earthBarDiffers(editor.project, one)}
      {#if barDiffers.length}
        <p class="hint differs">Drawn with {barDiffers.map((x) => `${x.label.toLowerCase()} ${x.own}`).join(" and ")}: not as its device has it.</p>
        <div class="buttons"><button onclick={() => editor.apply((p) => takeEarthBarDevice(p, ip.id, one.id))} title="Size the bar to its device's thread and ways">Take the device's</button></div>
      {/if}
      <p class="hint">{z.length} × {z.width} mm, from its thread and ways: {z.points} holes {earthBarPitch(z.hole)} mm apart, a fixing slot at each end.</p>
      <!-- The earth points the job needs (v0.8 E230). -->
      {@const need = earthPointsLine(editor.project)}
      {#if need}<p class="hint">{need[0]!.toUpperCase() + need.slice(1)}.</p>{/if}
    {/if}
    {#if one.kind !== "dim" && one.kind !== "earthbar"}
    <div class="grid">
      {#if one.kind === "frame"}
        <label>X (mm)<input type="number" step="5" value={one.x} onchange={(e) => editor.apply((p) => updateGaItem(p, ip.id, one.id, { x: num(e.currentTarget.value) }))} /></label>
        <label>Y (mm)<input type="number" step="5" value={one.y} onchange={(e) => editor.apply((p) => updateGaItem(p, ip.id, one.id, { y: num(e.currentTarget.value) }))} /></label>
      {:else}
      <label>X (mm)<input type="number" step="5" value={one.x} onchange={(e) => editor.apply((p) => updateGaItem(p, ip.id, one.id, { x: num(e.currentTarget.value) }))} /></label>
      <label>Y (mm)<input type="number" step="5" value={one.y} onchange={(e) => editor.apply((p) => updateGaItem(p, ip.id, one.id, { y: num(e.currentTarget.value) }))} /></label>
      {#if doorSize}
        <!-- A door device is its device's size, or the default for its kind (v0.8 E189): read only here. -->
        <label>Width (mm)<input type="number" value={one.w} disabled /></label>
        <label>Height (mm)<input type="number" value={one.h} disabled /></label>
      {:else if one.kind === "trunking"}
        <!-- Trunking comes in standard widths, picked here; only its length is typed or dragged (v0.8 E190). -->
        {@const ts = trunkingSize(one)}
        <label>Width (mm)<select value={String(ts.width)} onchange={(e) => { const w = Number(e.currentTarget.value); editor.trunkingWidth = w; editor.apply((p) => setTrunkingWidth(p, ip.id, one.id, w)); }}>
          {#if !TRUNKING_WIDTHS.includes(ts.width)}<option value={String(ts.width)} disabled>{ts.width} (not a standard width)</option>{/if}
          {#each TRUNKING_WIDTHS as w (w)}<option value={String(w)}>{w}</option>{/each}
        </select></label>
        <label>Length (mm)<input type="number" step="5" min="5" value={ts.length} onchange={(e) => editor.apply((p) => updateGaItem(p, ip.id, one.id, one.upright ? { h: num(e.currentTarget.value) } : { w: num(e.currentTarget.value) }))} /></label>
      {:else if one.kind === "rail"}
        <!-- A DIN rail is 35 mm (v0.8 E251): only its length is typed or dragged. -->
        {@const along = !one.upright}
        <label>Width (mm)<input class="fixed" type="number" value={DIN_RAIL_MM} readonly title="All DIN rail is 35 mm" /></label>
        <label>Length (mm)<input type="number" step="5" min="5" value={along ? one.w : one.h} onchange={(e) => editor.apply((p) => updateGaItem(p, ip.id, one.id, along ? { w: num(e.currentTarget.value) } : { h: num(e.currentTarget.value) }))} /></label>
      {:else}
      <label>Width (mm)<input type="number" step="5" value={one.w} onchange={(e) => editor.apply((p) => updateGaItem(p, ip.id, one.id, { w: num(e.currentTarget.value) }))} /></label>
      <label>Height (mm)<input type="number" step="5" value={one.h} onchange={(e) => editor.apply((p) => updateGaItem(p, ip.id, one.id, { h: num(e.currentTarget.value) }))} /></label>
      {/if}
      {/if}
    </div>
    {#if doorSize}
      {@const dd = gaItemDevice(editor.project, one)}
      <p class="hint">{doorSize.from === "device" ? "From its device: its size is its device's, not sized here." : one.part === "handle" ? "Default: a door handle's size, not sized here." : "Default: a door device's generic size until it has a device, not sized here."}
        {#if one.part !== "handle"}<!-- With no device, the Devices window itself (v0.8 E279); a device is given its part from *In Design →*. --><button class="link-btn" onclick={() => (dd ? editor.goToDevice(dd.id) : editor.openDevices([]))} title={dd ? "The Devices window with its device picked, to edit it" : "The Devices window: make a device there, then give it this part in Design"}>Devices →</button>{/if}</p>
    {/if}
    {/if}
    <div class="buttons">
      <!-- No Rotate on a door device (v0.8 E189): its legend's side is its Legend. -->
      {#if one.kind !== "dim" && one.kind !== "detail" && !doorSize}<button onclick={() => editor.apply((p) => rotateGaItems(p, ip.id, [one.id]))} title="R">Rotate</button>{/if}
      <button
        class="danger"
        onclick={() => {
          editor.apply((p) => deleteGaItems(p, ip.id, [one.id]));
          editor.selection = [];
        }}>Delete</button
      >
    </div>
    {#if one.kind === "frame"}<p class="hint">Drag to move (5 mm steps, Ctrl for 1 mm). Its size is its detail's at its scale.</p>
    {:else if one.kind !== "dim"}<p class="hint">Drag to move (5 mm steps, Ctrl for 1 mm){doorSize ? "." : one.kind === "trunking" ? "; drag the square at its end for its length." : one.kind === "earthbar" ? "; its size comes from its thread and ways." : "; drag the corner square to size it."}{one.kind !== "device" && one.kind !== "detail" ? " Ctrl+D makes a copy." : ""}</p>{/if}
  {:else if items.length > 1}
    <h3>{items.length} items</h3>
    <div class="buttons">
      <button
        class="danger"
        onclick={() => {
          const ids = items.map((i) => i.id);
          editor.apply((p) => deleteGaItems(p, ip.id, ids));
          editor.selection = [];
        }}>Delete</button
      >
    </div>
  {:else}
    <h3>{VIEW_NAMES[page.ga.view]}</h3>
    <div class="grid">
      <label>
        View
        <select
          value={page.ga.view}
          onchange={(e) => {
            // A view the sheet can't take is refused with the reason (A33), and the list goes back to what it is.
            const sel = e.currentTarget;
            if (!editor.apply((p) => setGaSettings(p, editor.pageId, { view: sel.value as GaView }))) sel.value = page.ga!.view;
          }}
        >
          <!-- A side (v0.9 E4) is added as one and stays one. -->
          {#each Object.entries(VIEW_NAMES).filter(([v]) => isSideView(v as GaView) === isSideView(page.ga!.view)) as [v, name] (v)}<option value={v}>{name}</option>{/each}
        </select>
      </label>
      {#if page.ga.view !== "detail"}
      <!-- A surface is at 1 to 1 on the panel's canvas (v0.9 E12): its scale is its notes' and the views' of it on sheets. -->
      <label title={page.surface ? "On the panel's canvas it's at 1 to 1. Its notes are laid out at this scale, and a view of it on a sheet starts at it" : undefined}>
        {page.surface ? "Scale on paper" : "Scale"}
        <span class="scale">
          1:<input
            type="number"
            min="0.5"
            step="0.5"
            list="ferrule-ga-scales"
            value={page.ga.scale}
            onchange={(e) => editor.apply((p) => setGaSettings(p, editor.pageId, { scale: num(e.currentTarget.value) }))}
          />
          <button title="The largest that fits the sheet: 1:{fits}" onclick={() => editor.apply((p) => setGaSettings(p, editor.pageId, { scale: fits }))}>Fit</button>
        </span>
        <datalist id="ferrule-ga-scales">{#each GA_SCALES as s (s)}<option value={s}></option>{/each}</datalist>
      </label>
      {/if}
    </div>
    {#if page.surface}
      <!-- On the panel's canvas (v0.9 E12): locked, it isn't moved by accident; its parts are still edited. -->
      <label class="check"><input type="checkbox" checked={!!page.locked} onchange={(e) => editor.apply((p) => lockSurface(p, editor.pageId, e.currentTarget.checked))} /> Locked in place</label>
    {/if}
    {#if page.ga.view === "detail"}
      <p class="hint">Frames showing details drawn on other GA sheets, each at its own scale (Place detail…). No enclosure and no scale of its own.</p>
    {:else if isSideView(page.ga.view)}
      <!-- A side (v0.9 E4): its enclosure's depth by its height, set with its backplate. -->
      {@const of = sideOwner(editor.project, page)}
      <p class="hint">
        {gaSize(editor.project, page).w} × {gaSize(editor.project, page).h} mm: the depth and height of the enclosure behind
        {of?.title || "its backplate"}, set with it. Seen from outside, the front of the panel is at its {page.ga.view === "side-right" ? "left" : "right"}.
      </p>
      {#if of}<div class="buttons"><button onclick={() => editor.setPage(of.id)}>Go to {of.title || "its backplate"}</button></div>{/if}
    {:else if page.ga.view !== "backplate"}
      <label>
        Door
        <select
          value={page.ga.of ?? ""}
          onchange={(e) => {
            const v = e.currentTarget.value;
            editor.apply((p) => setGaSettings(p, editor.pageId, { of: v || null }));
          }}
        >
          {#if page.ga.view === "door-front"}<option value="">Its own door, laid out here</option>{/if}
          {#each doorFronts as d (d.id)}<option value={d.id}>{d.surface ? d.title : `The door on sheet ${d.number}${d.title ? `: ${d.title}` : ""}`}</option>{/each}
        </select>
      </label>
    {/if}
    {#if !page.ga.of && page.ga.view !== "detail"}
      <div class="grid">
        <label>{page.ga.view === "backplate" ? "Enclosure width (mm)" : "Width (mm)"}<input type="number" step="10" value={page.ga.enclosure.w} onchange={(e) => editor.apply((p) => setGaSettings(p, editor.pageId, { enclosure: { w: num(e.currentTarget.value), h: page.ga!.enclosure.h } }))} /></label>
        <label>{page.ga.view === "backplate" ? "Enclosure height (mm)" : "Height (mm)"}<input type="number" step="10" value={page.ga.enclosure.h} onchange={(e) => editor.apply((p) => setGaSettings(p, editor.pageId, { enclosure: { w: page.ga!.enclosure.w, h: num(e.currentTarget.value) } }))} /></label>
        {#if page.ga.view === "backplate"}
          <!-- Its depth, front to back (v0.9 E4): a side's width, and what Check reads parts' depths against. Empty: none. -->
          <label title="Front to back, inside. Its sides are its depth by its height; Check reads parts' depths against it, where they're set">Depth (mm)<input type="number" min="0" step="10" placeholder="none" value={page.ga.enclosure.d ?? ""} onchange={(e) => editor.apply((p) => setGaSettings(p, editor.pageId, { enclosure: { w: page.ga!.enclosure.w, h: page.ga!.enclosure.h, d: num(e.currentTarget.value) || undefined } }))} /></label>
        {/if}
      </div>
    {/if}
    {#if ownDoor}
      <label>
        Leaves
        <select
          value={modular ? 3 : leaves.length}
          onchange={(e) =>
            e.currentTarget.value === "3"
              ? editor.apply((p) => splitDoor(p, editor.pageId, 0, 0, "across"))
              : modular
              ? editor.apply((p) => setGaSettings(p, editor.pageId, { columns: null }))
              : setLeaves(
              e.currentTarget.value === "2"
                ? [
                    { w: page.ga!.enclosure.w / 2, hinge: "left" },
                    { w: page.ga!.enclosure.w / 2, hinge: "right" },
                  ]
                : [{ w: page.ga!.enclosure.w, hinge: leaves[0]?.hinge ?? "left" }],
            )}
        >
          <option value={1}>One door</option>
          <option value={2}>Two doors</option>
          <option value={3}>Columns of doors…</option>
        </select>
      </label>
      {#if modular}
        <!-- Columns left to right, each with its doors top to bottom (v0.4.x M13). The last column, and each column's last door, take what's left. -->
        {#each columns as c, ci (ci)}
          <div class="column">
            <label class="colw">Column {ci + 1} width (mm)<input type="number" step="10" value={c.w} disabled={ci === columns.length - 1} onchange={(e) => door(ci, null, { w: num(e.currentTarget.value) })} /></label>
            {#each c.doors as d, ri (ri)}
              <div class="pane">
                <input class="pname" placeholder={paneName({ col: ci, row: ri })} value={d.name ?? ""} onchange={(e) => door(ci, ri, { name: e.currentTarget.value })} title="Its name, printed small at its top left" />
                <input class="ph" type="number" step="10" value={d.h} disabled={ri === c.doors.length - 1} onchange={(e) => door(ci, ri, { h: num(e.currentTarget.value) })} title="Height (mm); the last door takes what's left" />
                <select value={d.hinge} onchange={(e) => door(ci, ri, { hinge: e.currentTarget.value as "left" | "right" })} title="Hinged on">
                  <option value="left">Hinge left</option>
                  <option value="right">Hinge right</option>
                </select>
                <button onclick={() => editor.apply((p) => splitDoor(p, editor.pageId, ci, ri, "across"))} title="Split this door into two, one above the other, at its middle">⇕ Split</button>
                <button onclick={() => editor.apply((p) => splitDoor(p, editor.pageId, ci, ri, "down"))} title="Split this door's column into two side by side, at its middle">⇔ Split</button>
                {#if ri < c.doors.length - 1}<button onclick={() => editor.apply((p) => joinDoorBelow(p, editor.pageId, ci, ri))} title="Join with the door below">Join ↓</button>{/if}
              </div>
            {/each}
          </div>
        {/each}
        <p class="hint">Each door is its own piece of steel: a device belongs to the door its centre is on, and is dimensioned from that door's edges.</p>
      {:else}
      <div class="grid">
        {#each leaves as l, i (i)}
          <label>
            {leaves.length > 1 ? (i === 0 ? "Left leaf" : "Right leaf") : "Door"} hinged
            <select value={l.hinge} onchange={(e) => setLeaves(leaves.map((x, j) => (j === i ? { ...x, hinge: e.currentTarget.value as "left" | "right" } : x)))}>
              <option value="left">On the left</option>
              <option value="right">On the right</option>
            </select>
          </label>
        {/each}
        {#if leaves.length > 1}
          <label>
            Left leaf width (mm)
            <input type="number" step="10" value={leaves[0]!.w} onchange={(e) => setLeaves([{ ...leaves[0]!, w: num(e.currentTarget.value) }, leaves[1]!])} />
          </label>
          <label>Right leaf (mm)<input disabled value={leaves[1]!.w} /></label>
        {/if}
      </div>
      {/if}
    {/if}
    {#if owner && modular}
      <label>
        Shows
        <select
          value={page.ga.pane ? page.ga.pane.join(":") : ""}
          onchange={(e) => {
            const v = e.currentTarget.value;
            editor.apply((p) => setGaSettings(p, editor.pageId, { pane: v ? (v.split(":").map(Number) as [number, number]) : null, leaf: null }));
          }}
        >
          <option value="">The whole door</option>
          {#each panes as pn (pn.col + ":" + pn.row)}<option value="{pn.col}:{pn.row}">{paneName(pn)} (column {pn.col + 1}, door {pn.row + 1})</option>{/each}
        </select>
      </label>
    {:else if owner && leaves.length > 1}
      <label>
        Shows
        <select
          value={page.ga.leaf === undefined ? "" : String(page.ga.leaf)}
          onchange={(e) => {
            const v = e.currentTarget.value;
            editor.apply((p) => setGaSettings(p, editor.pageId, { leaf: v === "" ? null : (Number(v) as 0 | 1) }));
          }}
        >
          <option value="">Both leaves, side by side</option>
          <option value="0">The left leaf (from the front)</option>
          <option value="1">The right leaf (from the front)</option>
        </select>
      </label>
    {/if}
    {#if ownDoor && panes.length > 1}
      <!-- A compartment's plate behind each door (v0.4.x M13). -->
      <div class="buttons">
        <button
          onclick={() => {
            let n = 0;
            if (editor.apply((p) => (n = addPlatesForDoors(p, editor.pageId).length))) editor.flash(`${n} backplate sheet${n === 1 ? "" : "s"} added, one behind each door`);
          }}
          title="A backplate sheet for each door that hasn't one, sized from the door less 25 mm all round">Add a backplate for each door</button
        >
      </div>
    {/if}
    {#if page.ga.view === "backplate"}
      <!-- The plate inside the enclosure (v0.5 A58): 25 mm in from each edge unless typed over; positions are measured from its corner. -->
      {@const pr = plateRect(page.ga)}
      <div class="grid" title="The backplate is drawn inside the enclosure, 25 mm in from each edge unless typed over here. Positions and dimensions are measured from its top-left corner">
        <label>Backplate width (mm)<input type="number" step="5" value={pr.w} onchange={(e) => editor.apply((p) => setGaSettings(p, editor.pageId, { plate: { w: num(e.currentTarget.value), h: pr.h } }))} /></label>
        <label>Backplate height (mm)<input type="number" step="5" value={pr.h} onchange={(e) => editor.apply((p) => setGaSettings(p, editor.pageId, { plate: { w: pr.w, h: num(e.currentTarget.value) } }))} /></label>
      </div>
      {#if page.ga.plate}<div class="buttons"><button onclick={() => editor.apply((p) => setGaSettings(p, editor.pageId, { plate: null }))} title="Back to 25 mm in from each edge of the enclosure">25 mm in from the enclosure</button></div>{/if}
      <label>
        Behind
        <select
          value={page.ga.behind?.pane ? `${page.ga.behind.sheet}|${page.ga.behind.pane.join(":")}` : ""}
          onchange={(e) => {
            const v = e.currentTarget.value;
            const [sheet, pn] = v.split("|");
            editor.apply((p) => setPlateBehind(p, editor.pageId, v ? { sheet: sheet!, pane: pn!.split(":").map(Number) as [number, number] } : null));
          }}
        >
          <option value="">The whole panel (its one backplate)</option>
          {#each plateDoors as d (d.value)}<option value={d.value}>{d.label}</option>{/each}
        </select>
      </label>
      {#if page.ga.behind && !plateDoor(editor.project, page)}<p class="hint warn">The door it was behind has been joined to another or removed.</p>{/if}
      {#if plateDoor(editor.project, page)}
        <div class="buttons"><button onclick={() => editor.apply((p) => sizePlateFromDoor(p, editor.pageId))} title="Its door's opening is its enclosure, the plate 25 mm in all round">Size from its door</button></div>
      {/if}
    {/if}
    {#if page.ga.view === "door-back"}
      <p class="hint">Seen from inside, mirrored: the door's devices from sheet {owner?.number ?? "?"} are drawn dashed with their cut-outs. Rail and trunking on the door go here.</p>
    {:else if owner && !ownDoor}
      <p class="hint">The door's devices and label plates are laid out on {where(owner)}; dimension them here.</p>
    {/if}
    {#each railFill(page) as f (f.rail.id)}
      <p class="fill" class:over={f.overlaps.length || f.overhang.length}>Rail {railNumber(page, f.rail)}: {f.used} of {f.length} mm ({pct(f.used, f.length)}%)</p>
    {/each}
    {#if sheetLeaves(editor.project, page).length === 0 && page.ga.view === "door-back"}<p class="hint warn">Pick the door this is the back of.</p>{/if}
    <p class="hint">
      The Layout tools are in the browser on the left; parts from the schematic in <em>Place parts…</em>.
      Positions are measured from {page.ga.view === "backplate" ? "the backplate's top-left corner" : "the enclosure's top-left corner, as this sheet sees it"}.
    </p>
    {#if page.surface}
      <!-- The panel's rules of thumb (v0.9 E9), held once for the panel, not a surface: Check's info lines. -->
      {@const lr = layoutRules(editor.project)}
      <div class="placelabel" title="Rules of thumb a builder works to, for the whole panel: Check gives an info line, never an error">Panel's rules of thumb, and the pack's fixings</div>
      <div class="grid">
        <label title="A part on a rail nearer than this to trunking alongside it: an info line">Room from trunking (mm)<input type="number" min="0" step="5" value={lr.trunkingRoom} onchange={(e) => editor.apply((p) => setLayoutRules(p, { trunkingRoom: e.currentTarget.value === "" ? null : num(e.currentTarget.value) }))} /></label>
        <label title="A rail with less than this of its length free: an info line">Spare rail (%)<input type="number" min="0" max="100" step="5" value={lr.spareRail} onchange={(e) => editor.apply((p) => setLayoutRules(p, { spareRail: e.currentTarget.value === "" ? null : num(e.currentTarget.value) }))} /></label>
      <label title="The build pack's rail and trunking fixings (v0.9 E10): a pilot hole's size for a self-tapper">Pilot (mm)<input type="number" min="0.5" step="0.5" value={lr.pilot} onchange={(e) => editor.apply((p) => setLayoutRules(p, { pilot: e.currentTarget.value === "" ? null : num(e.currentTarget.value) }))} /></label>
        <label title="A fixing this far in from each end of a rail or trunking">Fixing inset (mm)<input type="number" min="0" step="5" value={lr.fixInset} onchange={(e) => editor.apply((p) => setLayoutRules(p, { fixInset: e.currentTarget.value === "" ? null : num(e.currentTarget.value) }))} /></label>
        <label title="Fixings between, evenly, no more than this apart">Fixing spacing (mm)<input type="number" min="10" step="10" value={lr.fixSpacing} onchange={(e) => editor.apply((p) => setLayoutRules(p, { fixSpacing: e.currentTarget.value === "" ? null : num(e.currentTarget.value) }))} /></label>
      </div>
    {/if}
    <div class="buttons">
      <button onclick={() => (showSizes = !showSizes)} title="The size each kind of part has when no device is picked">{showSizes ? "Hide generic sizes" : "Generic sizes…"}</button>
    </div>
    {#if showSizes}
      <table class="sizes">
        <thead><tr><th>Part</th><th>W</th><th>H</th></tr></thead>
        <tbody>
          {#each Object.entries(sizes) as [k, v] (k)}
            <tr>
              <td title={k}>{v.label}</td>
              <td><input type="number" step="0.5" value={v.w} onchange={(e) => editor.apply((p) => setGaSize(p, k, { w: num(e.currentTarget.value) }))} /></td>
              <td><input type="number" step="0.5" value={v.h} onchange={(e) => editor.apply((p) => setGaSize(p, k, { h: num(e.currentTarget.value) }))} /></td>
            </tr>
          {/each}
        </tbody>
      </table>
      <p class="hint">Generic sizes for this project, in mm, for parts with no device picked from the table. Parts already placed keep their size.</p>
    {/if}
  {/if}
</div>

<style>
  /* Shown, not typed (v0.8 E229): an earth bar's length, from its points. */
  input.fixed {
    background: transparent;
    color: var(--text-3);
    border-style: dashed;
  }
  label.tick {
    flex-direction: row;
    align-items: center;
    gap: 6px;
  }
  label.tick input {
    width: auto;
    margin: 0;
  }
  .pair2 {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
    gap: 6px;
  }
  .symbols {
    display: flex;
    flex-direction: column;
    gap: 3px;
  }
  .symbols > button {
    align-self: flex-start;
  }
  .symgroup {
    font-size: 11px;
    color: var(--text-3);
  }
  .symrow {
    display: flex;
    flex-wrap: wrap;
    gap: 3px;
  }
  button.sym {
    padding: 2px;
    line-height: 0;
    color: var(--text);
  }
  .symbols button.on {
    outline: 2px solid var(--accent);
  }
  .scale {
    display: flex;
    align-items: center;
    gap: 4px;
  }
  .scale input {
    flex: 1;
    width: 0;
    min-width: 4.5em;
  }
  .scale button {
    padding: 2px 6px;
    font-size: 12px;
  }
  .props {
    padding: 10px 12px;
    display: flex;
    flex-direction: column;
    gap: 8px;
    font-size: 13px;
  }
  h3 {
    margin: 0;
    font-size: 14px;
  }
  label.off {
    color: var(--text-3);
  }
  /* An earth bar drawn otherwise than its device (v0.8 E291): a warning, amber. */
  .hint.differs {
    color: var(--warn);
  }
  .hint {
    font-size: 12px;
    color: var(--text-3);
    margin: 0;
  }
  label {
    display: flex;
    flex-direction: column;
    gap: 2px;
    font-size: 12px;
  }
  label input,
  label select {
    width: 100%;
    box-sizing: border-box;
    min-width: 0;
  }
  .column {
    border-left: 2px solid var(--line);
    padding-left: 6px;
    margin: 4px 0;
  }
  .pane {
    display: flex;
    flex-wrap: wrap;
    gap: 3px;
    align-items: center;
    margin: 2px 0;
  }
  .pane input.pname {
    width: 7em;
  }
  .pane input.ph {
    width: 5em;
  }
  .pane button {
    padding: 1px 4px;
    font-size: 11px;
  }
  .grid {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
    gap: 6px;
  }
  .buttons {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
  }
  .danger {
    color: var(--error);
  }
  .fill {
    font-size: 12px;
    margin: 0;
    color: var(--text);
  }
  .fill.over,
  .warn {
    color: var(--warn);
  }
  .refs {
    display: flex;
    flex-direction: column;
    gap: 2px;
  }
  .link-btn {
    text-align: left;
    border: none;
    background: none;
    color: var(--accent);
    padding: 0;
    cursor: pointer;
  }
  .files {
    display: flex;
    flex-direction: column;
    gap: 2px;
    font-size: 12px;
  }
  .sizes {
    font-size: 12px;
    border-collapse: collapse;
  }
  .sizes input {
    width: 4.5em;
  }
  .sizes td {
    padding: 1px 3px;
  }
  .placelabel {
    font-size: 12px;
    color: var(--text-2);
  }
  .places {
    display: grid;
    grid-template-columns: repeat(3, 22px);
    gap: 3px;
    margin-bottom: 6px;
  }
  .places button {
    width: 22px;
    height: 18px;
    padding: 0;
    display: flex;
    align-items: center;
    justify-content: center;
  }
  .places .dot {
    width: 6px;
    height: 6px;
    border-radius: 50%;
    background: var(--line-strong);
  }
  .places .on .dot {
    background: var(--accent);
  }
  .devline {
    display: flex;
    gap: 8px;
    align-items: baseline;
    flex-wrap: wrap;
    font-size: 12px;
  }
  .devline .none {
    color: var(--error);
  }
</style>
