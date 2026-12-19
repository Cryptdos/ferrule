<script lang="ts">
  /**
   * Several wires picked, changed together (v0.9 E228): *Core colour*, *Size*, *Cable* and *Kind*, each the box one wire
   * has. Where they differ it says *(mixed)*, and changing it sets them all, one undo step. A number, its place and
   * what's shown stay each wire's own.
   */
  import { WIRE_SIZES, type Segment } from "../../core/model";
  import { setWireKind, setWires } from "../../core/ops";
  import { supplyOf } from "../../core/conductors";
  import { fromIncomer, isFieldWire } from "../../core/wires";
  import { changeWireColour, wireColourToAuto } from "../colourask";
  import type { Editor } from "../editor.svelte";
  import ColourSelect from "./ColourSelect.svelte";

  let { editor, segs, heading = false }: { editor: Editor; segs: Segment[]; /** Under parts' own boxes: say what these are. */ heading?: boolean } = $props();

  const page = $derived(editor.page);
  const ids = $derived(segs.map((s) => s.id));
  /** The wires they're legs of: a size and a cable are the whole wire's. */
  const wires = $derived([...new Set(segs.map((s) => s.conductor))].flatMap((id) => editor.project.conductors.find((c) => c.id === id) ?? []));
  /** What they all have, or undefined where they differ. */
  const same = <T,>(vs: T[]): T | undefined => (vs.every((v) => v === vs[0]) ? vs[0] : undefined);
  const size = $derived(same(wires.map((c) => c.size ?? "")));
  const cable = $derived(same(wires.map((c) => c.cable ?? "")));
  const fromSupply = $derived(same(wires.map((c) => supplyOf(editor.project, c)?.size ?? "")));
  const isAuto = $derived(same(segs.map((s) => !s.colourSet)));
  const colour = $derived(same(segs.map((s) => (isFieldWire(page, s) && !s.colourSet ? "" : (s.colour ?? "")))));
  /** An incoming supply's field core keeps its kind (v0.8 E261). */
  const free = $derived(segs.filter((s) => !fromIncomer(page, s)));
  const kind = $derived(same(free.map((s) => (s.field === undefined ? "auto" : s.field ? "field" : "panel"))));
</script>

{#if heading}<div class="sub">{segs.length} wires together</div>{/if}
<label>
  Core colour
  <ColourSelect
    value={colour || undefined}
    auto={isAuto ? (colour ?? "") : ""}
    autoMixed={!isAuto || colour === undefined}
    isAuto={isAuto === true}
    mixed={isAuto === undefined || (isAuto === false && colour === undefined)}
    onauto={() => wireColourToAuto(editor, editor.pageId, ids)}
    onchange={(v) => changeWireColour(editor, editor.pageId, ids, v)}
  />
</label>
<label title="Each one's whole wire: set only where it differs from its supply's, it then prints at the end of its label">
  Size (mm²)
  <input
    list="wire-sizes-several"
    value={size ?? ""}
    placeholder={size === undefined ? "(mixed)" : fromSupply ? `${fromSupply}, their supply's` : fromSupply === "" ? "None: on no supply" : "Each its supply's"}
    onchange={(e) => {
      const v = e.currentTarget.value;
      const mine = ids;
      editor.apply((p) => setWires(p, editor.pageId, mine, { size: v }));
    }}
  />
  <datalist id="wire-sizes-several">{#each WIRE_SIZES as s (s)}<option value={s}></option>{/each}</datalist>
</label>
<label>
  Cable
  <input
    value={cable ?? ""}
    placeholder={cable === undefined ? "(mixed)" : "e.g. Cat6, USB"}
    onchange={(e) => {
      const v = e.currentTarget.value;
      const mine = ids;
      editor.apply((p) => setWires(p, editor.pageId, mine, { cable: v }));
    }}
  />
</label>
<label title={free.length < segs.length ? "A wire off an incoming supply is a field core, always" : undefined}>
  Kind
  <select
    disabled={!free.length}
    value={free.length ? (kind ?? "mixed") : "field"}
    onchange={(e) => {
      const v = e.currentTarget.value;
      const mine = free.map((s) => s.id);
      if (v !== "mixed") editor.apply((p) => setWireKind(p, editor.pageId, mine, { field: v === "auto" ? null : v === "field" }));
    }}
  >
    {#if kind === undefined && free.length}<option value="mixed" disabled>(mixed)</option>{/if}
    <option value="auto">Automatic (by the panel boundary)</option>
    <option value="panel">Panel wiring</option>
    <option value="field">Field wire (dashed, out to plant)</option>
  </select>
</label>
