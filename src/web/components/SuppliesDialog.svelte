<script lang="ts">
  /**
   * Supplies (v0.6 E29), on the grid (E812, ruled 30 Dec 2026, 21:18): a row a conductor, its supply's name, system and
   * voltage set on any of its rows; a switched line (E49) under what it's switched from, made with a conductor's (+); a new
   * supply in the empty row. What feeds each is read from the drawing. Beside it the picked one's supply is drawn (E868), over
   * its settings, a property list with its conductors as tabs, several's what they share; with none picked, the whole panel's.
   */
  import { onMount, tick, untrack } from "svelte";
  import { gridMerged, type GridRow } from "../../core/grid";
  import { SUPPLY_SYSTEMS, VOLTAGES_OFFERED, EARTH_DIST, WIRE_SIZES, roleSwitches } from "../../core/model";
  import { addSupply, addSwitchedLine, conductorsOf, setWireRow, switchableFrom, updateElement } from "../../core/ops";
  import { parsePointRef } from "../../core/points";
  import { BUILT_ROWS, ROW_SAYS, SUPPLY_COLS, builtOn, builtProps, builtRow, builtSets, builtText, deleteSupplyRows, fedThrough, notColour, readColour, readSystem, setSupplyCell, sheetsSaid, sizeGiven, supplyPropSets, supplyProps, supplyRows, supplyText, type SCol, type SupplyRow } from "../../core/supplygrid";
  import { supplyPictures } from "../../core/supplypicture";
  import { SUPPLY_SHEET, anyHere, pasteSupplies, reviewSupplies, suppliesPastedSaid, takeSupplies, type SupplyReviewRow } from "../../core/supplypaste";
  import { coreChoices } from "../../core/wirepage";
  import { changeDistributionColour } from "../colourask";
  import type { Editor } from "../editor.svelte";
  import DataGrid, { type GCell, type GChoices, type GGroup, type GPick, type GRow } from "./DataGrid.svelte";
  import HeadTabs from "./HeadTabs.svelte";
  import Modal from "./Modal.svelte";
  import PasteReview from "./PasteReview.svelte";
  import PropGrid from "./PropGrid.svelte";
  import type { RvRow } from "./ReviewTable.svelte";
  import SupplyMap from "./SupplyMap.svelte";
  import SupplyPicture from "./SupplyPicture.svelte";

  let { editor, onclose }: { editor: Editor; onclose: () => void } = $props();
  let gridOf: DataGrid | undefined = $state();
  let win: Modal | undefined = $state();

  const rows = $derived(supplyRows(editor.project));
  const byId = $derived(new Map(rows.map((r) => [r.id, r])));
  const fed = $derived(fedThrough(editor.project));
  const TICKS: readonly string[] = ["byName", "byTerminal"];
  const SUPPLYS: readonly string[] = ["supply", "system", "voltage"];

  function cellsOf(r: SupplyRow): Record<string, GCell> {
    const out: Record<string, GCell> = {};
    for (const { key } of SUPPLY_COLS) {
      if (key === "fed") {
        const f = fed.get(r.id);
        out.fed = { text: f?.text ?? "", ...(f?.warn ? { dot: { level: "warning", title: f.warn } } : {}) };
      } else if (key === "sheets") out.sheets = { text: sheetsSaid(editor.project, r.id) };
      else out[key] = { text: supplyText(editor.project, r, key), ...(SUPPLYS.includes(key) && !r.first ? { grey: true } : {}) };
      if (TICKS.includes(key)) out[key]!.tick = out[key]!.text === "Yes";
    }
    if (r.first) out.supply!.strong = true;
    if (!r.supply.voltage) Object.assign(out.voltage!, { ghost: "<volts>", ...(r.first ? { dot: { level: "todo", title: "No voltage yet: its rails draw light, and nothing on it can be checked" } } : {}) });
    if (r.d.colour) out.colour!.swatch = r.d.colour;
    if (r.d.from) out.role!.depth = r.depth;
    out.name!.strong = true;
    // Kept while its name marks its wires (v0.8 E232): it comes back when that's unticked.
    if (r.d.markWithName) Object.assign(out.tag!, { faint: true, title: "Not printed: its wires are marked with its name. Kept for when Mark with name is unticked" });
    // Given none, it's the one's it's switched from (v0.9 E921): said where it would be, and not its own to copy.
    const given = sizeGiven(editor.project, r.d);
    if (given) Object.assign(out.size!, { ghost: given.split(",")[0]!, title: `${given}, which it's switched from. Type one to give it its own` });
    if (roleSwitches(r.d.role)) out.name!.plus = `A line switched from ${r.d.name}: its own name, number and colour, its supply's voltage`;
    return out;
  }
  const EARTH: GRow = {
    id: EARTH_DIST,
    cells: Object.fromEntries(SUPPLY_COLS.map((c): [string, GCell] => [c.key, { text: ({ supply: "Earth", system: "Built in", role: "Earth", name: "E", colour: "Green-yellow" } as Record<string, string>)[c.key] ?? "", grey: true, ...(c.key === "colour" ? { swatch: "GnYe" } : {}), ...(["fed", "sheets"].includes(c.key) ? {} : { lock: { says: "The panel's one Earth, built in: every earth symbol, terminal and block is on it. There's nothing to set.", acts: [] } }) }])),
  };
  /** The two under the supplies that are wires and no supply (v0.9 E921): a colour and a size, and nothing else to set. */
  const on = $derived(builtOn(editor.project));
  const builtCells = (row: (typeof BUILT_ROWS)[number]["row"]): Record<string, GCell> =>
    Object.fromEntries(
      SUPPLY_COLS.map((c): [string, GCell] => {
        const text = c.key === "sheets" ? on[row].sheets : builtText(editor.project, row, c.key);
        const colour = editor.project.wireRows?.[row]?.colour;
        if (c.key === "colour") return [c.key, { text, ...(colour ? { swatch: colour } : {}) }];
        if (c.key === "size") return [c.key, { text }];
        if (c.key === "sheets") return [c.key, { text, grey: true }];
        return [c.key, c.key === "supply" || c.key === "system" ? { text, ...(c.key === "supply" ? { strong: true } : { grey: true }), lock: { says: `Built in: ${ROW_SAYS[row]} Its colour and its size are what's set.`, acts: [] } } : { text: "", dead: true, title: "Doesn't apply to it: it's no supply, only what its wires are" }];
      }),
    );
  const groups = $derived<GGroup[]>([
    {
      key: "all",
      rows: [{ ...EARTH, cells: { ...EARTH.cells, sheets: { text: sheetsSaid(editor.project, EARTH_DIST), grey: true } } }, ...rows.map((r) => ({ id: r.id, of: r.supply.id, cells: cellsOf(r) })), ...BUILT_ROWS.map((b) => ({ id: b.id, cells: builtCells(b.row) }))],
      empty: { hint: "", cols: { supply: "Its name" }, ghost: { supply: "<supply>" } },
    },
  ]);
  const editable = (row: GRow, c: string) => { if (builtRow(row.id)) return c === "colour" || c === "size"; const r = byId.get(row.id); return !!r && c !== "fed" && c !== "sheets" && (c !== "role" || !!r.d.from); };
  const colours: GChoices["list"] = coreChoices(undefined).map((o) => ({ text: o.label, ...(o.swatch ? { swatch: o.swatch } : {}) }));
  function choices(row: GRow, c: string): GChoices | undefined {
    if (builtRow(row.id)) return c === "colour" ? { list: colours } : c === "size" ? { list: WIRE_SIZES.map((text) => ({ text })) } : undefined;
    const r = byId.get(row.id);
    if (!r) return undefined;
    switch (c as SCol) {
      case "system":
        return { strict: true, list: SUPPLY_SYSTEMS.map((s) => ({ text: s.label })) };
      case "voltage":
        return { list: VOLTAGES_OFFERED[r.supply.system].map((v) => ({ text: `${v} V` })) };
      case "role":
        return r.d.from ? { strict: true, head: "What it's switched from", list: switchableFrom(editor.project, r.supply.id, r.id).map((x) => ({ text: `from ${x.name}` })) } : undefined;
      case "colour":
        return { list: colours };
      case "size":
        return { list: WIRE_SIZES.map((text) => ({ text })) };
      default:
        return undefined;
    }
  }

  /** Cells set, one undo. One conductor's colour asks after the wires that have the old one by hand (v0.6 E4). */
  function set(sets: { row: GRow; col: string; value: string }[]) {
    const s = sets.filter((x) => editable(x.row, x.col));
    if (!s.length) return;
    if (s.length === 1 && s[0]!.col === "colour" && !builtRow(s[0]!.row.id)) return colourTo(s[0]!.row.id, s[0]!.value);
    const had = editor.project.distributions.length;
    if (editor.apply((p) => s.forEach((x) => setSupplyCell(p, x.row.id, x.col as SCol, x.value))) && s.some((x) => x.col === "system")) lost(had);
  }
  function colourTo(id: string, value: string) {
    const to = readColour(value);
    if (to === undefined) return void editor.flash(notColour(value), undefined, { tone: "warning" });
    if (to !== (editor.project.distributions.find((d) => d.id === id)?.colour ?? "")) changeDistributionColour(editor, id, to);
  }
  /** A system changed to one with fewer conductors: said, as what was on the ones gone is local now. */
  function lost(had: number) {
    const n = had - editor.project.distributions.length;
    if (n > 0) editor.flash(`${n} conductor${n === 1 ? "" : "s"} went with the change: any blocks and rails on ${n === 1 ? "it" : "them"} are local now. Ctrl+Z puts it back`);
  }
  /** What a new supply's for: the part it was asked for from has it (E777). */
  function make(name: string): string | undefined {
    const give = editor.suppliesAt?.give;
    let id = "";
    const ok = editor.apply((p) => {
      const s = addSupply(p, { name });
      id = conductorsOf(p, s.id)[0]!.id;
      if (give && p.pages.some((pg) => pg.id === give.page && pg.elements.some((el) => el.id === give.el))) updateElement(p, give.page, give.el, { params: { supply: s.id } });
    });
    if (!ok) return undefined;
    if (give) editor.flash(`${name.trim()} is made, and it's the one that was picked's supply`);
    editor.suppliesAt = null;
    return id;
  }
  /**
   * Lines pasted that are more rows: supplies, whole. A copy of one of these, or none of them here, goes straight in
   * (`pasteSupplies`); with one that's here already, what would change is shown first (v0.9 E853).
   */
  let paste: Record<string, string>[] | null = $state.raw(null);
  function more(lines: Record<string, string>[], own: boolean) {
    let got: ReturnType<typeof pasteSupplies> | undefined;
    if (!lines.some((l) => l.supply)) return editor.flash("Nothing pasted: a new supply starts with its name");
    if (!own && anyHere(editor.project, lines)) return void (paste = lines);
    if (!editor.apply((p) => void (got = pasteSupplies(p, lines, own))) || !got) return;
    const did = got;
    editor.flash(suppliesPastedSaid(editor.project, did), undefined, did.left.length ? { tone: "warning" } : {});
    if (did.made.length) void tick().then(() => gridOf?.pickRows(rows.filter((r) => did.made.some((id) => byId.get(id)?.supply.id === r.supply.id)).map((r) => r.id)));
  }
  function remove(rs: GRow[]) {
    const ids = rs.map((r) => r.id).filter((id) => id !== EARTH_DIST && !builtRow(id));
    let did: ReturnType<typeof deleteSupplyRows> | undefined;
    if (!ids.length || !editor.apply((p) => void (did = deleteSupplyRows(p, ids))) || !did) return;
    const said = [
      did.bars ? `${did.bars} block${did.bars === 1 ? "" : "s"} and rail${did.bars === 1 ? "" : "s"} on ${did.supplies + did.lines === 1 ? "it" : "them"} ${did.bars === 1 ? "is" : "are"} local now. Ctrl+Z puts it back` : "",
      did.kept.length ? `${did.kept.join(", ")} stay${did.kept.length === 1 ? "s" : ""}: a supply's own conductors are its system's. Pick all of its rows to delete the supply` : "",
    ].filter(Boolean);
    if (said.length) editor.flash(said.join(". "));
  }
  /** A line switched from a conductor (E49), straight after it, its name ready to type over and Enter staying on it (E868). */
  function switched(from: string) {
    let id = "";
    if (editor.apply((p) => void (id = addSwitchedLine(p, from, { next: true }).id))) void tick().then(() => gridOf?.editAt(id, "name", true));
  }

  // --- The picked one ------------------------------------------------------------------------------------
  let picks: string[] = $state([]);
  const onpick = (p: GPick) => (picks = [...new Set(p.rows.map((x) => x.row.id))]);
  const picked = $derived(picks.flatMap((id) => byId.get(id) ?? []));
  /** One conductor picked: its supply's are tabs over its own settings (E868), as a plant's points are. Several, what they share. */
  const one = $derived(picked.length === 1 ? picked[0]! : undefined);
  /** One of the two built-in rows, by itself. */
  const built = $derived(picks.length === 1 ? builtRow(picks[0]!) : undefined);
  const propRows = $derived.by((): GridRow[] => {
    if (built) return builtProps(editor.project, built, on[built]);
    const list = gridMerged(picked.map((r) => supplyProps(editor.project, r, fed.get(r.id))));
    if (!one) return list;
    const supplys = (r: GridRow) => SUPPLYS.includes(r.id);
    return [...list.filter(supplys), { id: "tabs", category: "", label: "", value: "", editor: { kind: "held", wide: true } }, ...list.filter((r) => !supplys(r)).map((r) => ({ ...r, category: "" }))];
  });
  /** The one supply that's picked, by whichever of its rows, drawn over them. */
  const pics = $derived(supplyPictures(editor.project));
  const pic = $derived(picked.every((r) => r.supply.id === picked[0]!.supply.id) ? pics.get(picked[0]?.supply.id ?? "") : undefined);
  const pickRow = (id: string) => void (gridOf?.pickCell(id, "supply"), gridOf?.takeKeys());
  function pickSupply(id: string) {
    const r = rows.find((x) => x.supply.id === id);
    if (r) pickRow(r.id);
  }
  /** The bin at the tabs' end: after it, the one at its left is picked, or at its right where there's none (21:11). */
  function dropTab(r: SupplyRow) {
    const tabs = rows.filter((x) => x.supply.id === r.supply.id).map((x) => x.id);
    const i = tabs.indexOf(r.id);
    const to = tabs[i - 1] ?? tabs[i + 1];
    remove([{ id: r.id, cells: {} }]);
    if (to) void tick().then(() => !byId.has(r.id) && pickRow(to));
  }
  /** A part in the picture: gone to and ringed on its sheet with nothing picked, the window folded out of its way. */
  function goPart(ref: string) {
    const plant = parsePointRef(ref)?.plant;
    const page = editor.project.pages.find((p) => p.elements.some((e) => (plant ? e.params.plant === plant : e.id === ref)));
    const id = plant ? page?.elements.find((e) => e.params.plant === plant)?.id : ref;
    if (!page || !id) return;
    editor.goToSheet(page.id);
    editor.showLit({ parts: [id], arrows: [], segs: [] }, true);
    win?.fold();
  }
  function change(id: string, value: string) {
    if (built) { const row = built; return void editor.apply((p) => setWireRow(p, row, builtSets(p, row, id, value))); }
    if (picked.length === 1 && (id === "colour" || id === "stripe")) return colourTo(picked[0]!.id, supplyPropSets(picked[0]!.d, id, value).value);
    const had = editor.project.distributions.length;
    // A supply's own is set once for each supply picked.
    const each = SUPPLYS.includes(id) ? picked.filter((r, i) => picked.findIndex((x) => x.supply.id === r.supply.id) === i) : picked;
    if (editor.apply((p) => each.forEach((r) => { const s = supplyPropSets(r.d, id, value); setSupplyCell(p, r.id, s.col, s.value); })) && id === "system") lost(had);
  }
  const menuItems = (p: GPick) => {
    const r = new Set(p.rows.map((x) => x.row.id)).size === 1 ? byId.get(p.rows[0]!.row.id) : undefined;
    return [
      { label: r ? `Line switched from ${r.d.name}` : "Line switched from it", off: !r || !roleSwitches(r.d.role), run: () => r && switched(r.id), title: "Fed from it through a switch on the drawing: its own name, number and colour" },
      { label: r ? `Delete ${r.supply.name}` : "Delete its supply", off: !r, run: () => r && remove(rows.filter((x) => x.supply.id === r.supply.id).map((x) => ({ id: x.id, cells: {} }))), title: "The supply and all its conductors: blocks and rails on them become local" },
    ];
  };

  /** Opened from a part's Properties (E777): on its supply, or ready to type a new one, which that part then has. */
  onMount(() => {
    const at = editor.suppliesAt;
    void tick().then(() => {
      const first = rows.find((r) => r.supply.id === at?.id) ?? rows[0];
      if (at?.add || !rows.length) gridOf?.toEmpty("supply");
      else if (first) (gridOf?.pickCell(first.id, "supply"), gridOf?.takeKeys());
    });
  });
  $effect(() => {
    const at = editor.suppliesAt;
    untrack(() => {
      if (at?.id) { const r = rows.find((x) => x.supply.id === at.id); if (r) gridOf?.pickCell(r.id, "supply"); }
      else if (at?.add) gridOf?.toEmpty("supply");
    });
  });
  const n = $derived(editor.project.supplies.length);
  /** What a cell of the review can be set to. */
  function reviewChoices(r: RvRow, c: string): GChoices | undefined {
    if (c === "voltage") return { list: VOLTAGES_OFFERED[readSystem(r.cells.system ?? "") ?? "1ph"].map((v) => ({ text: `${v} V` })) };
    if (c === "system") return { strict: true, list: SUPPLY_SYSTEMS.map((s) => ({ text: s.label })) };
    if (c === "colour") return { list: colours };
    if (c === "size") return { list: WIRE_SIZES.map((text) => ({ text })) };
    return TICKS.includes(c) ? { strict: true, list: [{ text: "Yes" }, { text: "No" }] } : undefined;
  }
</script>

{#if paste}
  {@const raw = paste}
  <PasteReview
    {editor}
    n={raw.length}
    where="Supplies"
    hint="Some of these are here already, so what would change is shown first. An empty cell leaves what's there, and nothing's removed."
    store="review.supplies"
    cols={SUPPLY_SHEET}
    left="Each can be taken: that cell's left as it was"
    review={(p, edits) => reviewSupplies(p, raw, edits) as RvRow[]}
    choices={reviewChoices}
    take={(p, rs, _edits, taken) => takeSupplies(p, rs as unknown as SupplyReviewRow[], (r) => taken(r as unknown as RvRow))}
    onclose={() => (paste = null)}
  />
{/if}

{#snippet held(r: GridRow)}
  {#if r.id === "tabs" && one}
    <div class="tabs">
      <HeadTabs
        label="{one.supply.name}'s conductors"
        tabs={rows.filter((x) => x.supply.id === one.supply.id).map((x) => ({ key: x.id, name: x.d.name, ...(x.d.from ? { title: `Switched from ${byId.get(x.d.from)?.d.name ?? "another"}` } : {}) }))}
        on={one.id}
        onpick={pickRow}
        next={roleSwitches(one.d.role) ? { title: `One switched from ${one.d.name}: its own name, number and colour, its supply's voltage`, run: () => switched(one.id) } : undefined}
        del={one.d.from ? { title: `Delete ${one.d.name}`, run: () => dropTab(one) } : undefined}
      />
    </div>
  {/if}
{/snippet}

<Modal bind:this={win} title="Supplies" store="supplies" {onclose} width={1600}>
  <div class="sview">
    <div class="gridbox">
      <DataGrid
        bind:this={gridOf}
        {groups}
        cols={SUPPLY_COLS}
        label="Supplies"
        store="supplies"
        freeze="supply"
        {editable}
        {choices}
        onset={set}
        onpast={more}
        together={(fn) => editor.together(fn)}
        onempty={(_g, c, v) => (c === "supply" && v.trim() ? make(v) : undefined)}
        onplus={(row) => switched(row.id)}
        ondeleterows={remove}
        {menuItems}
        {onpick}
        undo={() => editor.undo()}
        redo={() => editor.redo()}
        count="{n} suppl{n === 1 ? 'y' : 'ies'} · {rows.length} conductors"
        flash={(m) => editor.flash(m)} />
    </div>
    <div class="side">
      {#if pic}<SupplyPicture {pic} picked={picks} onpick={pickRow} onsupply={pickSupply} onpart={goPart} />{:else if rows.length}<SupplyMap {pics} onsupply={pickSupply} onpart={goPart} />{/if}
      {#if propRows.length}
        <!-- From one of its supply's to another it stays where it's scrolled to, its tabs under the pointer. -->
        {#key one ? one.supply.id : picks.join()}<PropGrid rows={propRows} plain {held} onchange={change} label={built ? "The row picked" : one ? "The conductor picked" : "The conductors picked"} />{/key}
        {#if built}<p class="hint">{ROW_SAYS[built]}</p>{/if}
      {:else if picks.includes(EARTH_DIST)}
        <p class="hint">The panel's one Earth: every earth symbol, earth terminal and earth block is on it, and a rail on it is an earth rail. For a separate clean earth, add a conductor on a supply and pick it on its blocks.</p>
      {:else}
        <p class="hint">Each supply is one voltage system, and its conductors are what blocks and rails pick. They're joined on every sheet, and each wire on one has its number, colour and size. Type a new supply's name in the empty row.</p>
      {/if}
    </div>
  </div>
</Modal>

<style>
  .sview {
    display: grid;
    grid-template-columns: minmax(0, 1fr) 364px;
    grid-template-rows: minmax(0, 1fr);
    height: min(680px, calc(100vh - 190px));
    min-height: 300px;
    border: 1px solid var(--line);
    border-radius: 6px;
    overflow: hidden;
  }
  .gridbox {
    min-width: 0;
    min-height: 0;
    display: flex;
    flex-direction: column;
  }
  .side {
    display: flex;
    flex-direction: column;
    min-height: 0;
    border-left: 1px solid var(--line);
  }
  /* Across the list, as a point's are. */
  .tabs {
    margin: 0 -8px -6px -18px;
  }
  .hint {
    margin: 0;
    padding: 10px;
    font-size: 12px;
    color: var(--text-2);
  }
</style>
