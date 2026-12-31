<script lang="ts">
  /**
   * Equipment (E705): plant as one table, a row a point, set up as a spreadsheet is; what a cell still needs said in its
   * corner; quick filters over it; and at its right, a panel for what a cell can't hold, following the row picked.
   */
  import { untrack } from "svelte";
  import { notDrawn, needsChannel } from "../../core/design";
  import type { PlantItem } from "../../core/model";
  import { plantDiffersFromDevice, plantLabel } from "../../core/ops";
  import { PLANT_COLS, rowsOfPlant, type PCol, type PRow } from "../../core/plantgrid";
  import { HiddenCols } from "../hiddencols.svelte";
  import type { Editor } from "../editor.svelte";
  import { dotsLeft, findingsByPlant, rowDots, type Dots } from "../griddots";
  import ColumnsMenu from "./ColumnsMenu.svelte";
  import GridShell from "./GridShell.svelte";
  import PlantGrid from "./PlantGrid.svelte";
  import PatternsWindow from "./PatternsWindow.svelte";
  import PlantTemplates from "./PlantTemplates.svelte";
  import SystemsWindow from "./SystemsWindow.svelte";
  import RowPanel from "./RowPanel.svelte";

  let { editor }: { editor: Editor } = $props();

  const ALL = PLANT_COLS.map((c) => c.key);
  const hidden = new HiddenCols("ferrule.plantSheet.hidden", ALL, "tag");
  let panel = $state(true);

  const field = $derived(editor.project.plant.filter((p) => !p.module && !p.equipment));
  const found = $derived(findingsByPlant(editor.findings));
  const pointOf = (p: PlantItem, r: PRow) => p.points?.find((q) => q.name === r.point);
  /** Every row, with what its cells still need. */
  const all = $derived(field.flatMap((p) => rowsOfPlant(p).map((r) => ({ p, r, dots: rowDots(editor.project, p, pointOf(p, r), r.first, found.get(p.id)) }))));
  const dots = $derived(new Map<string, Dots>(all.map((x) => [x.r.id, x.dots])));
  type Row = (typeof all)[number];

  /**
   * The quick filters: only what no column can say by itself (30 Dec 2026, 11:42), as a column has its own filter: an IO
   * type's on *IO type*, no device's on *Device*. Several together narrow it.
   */
  type Quick = "todo" | "unallocated" | "differs" | "todraw" | "check";
  const offs = $derived(new Set(field.filter((p) => p.device && plantDiffersFromDevice(p, editor.project.devices?.find((d) => d.id === p.device))).map((p) => p.id)));
  const undrawn = $derived(new Set(field.filter((p) => notDrawn(editor.project, p)).map((p) => p.id)));
  const TESTS: { key: Quick; label: string; title: string; test: (x: Row) => boolean }[] = [
    { key: "todo", label: "Not set up", title: "Rows with an amber or red corner", test: (x) => dotsLeft(x.dots) > 0 },
    { key: "unallocated", label: "Unallocated", title: "Points that go to a channel and have none", test: (x) => { const q = pointOf(x.p, x.r); return !!q && needsChannel(q) && !q.channel; } },
    { key: "todraw", label: "To draw", title: "Plant not all on a sheet yet", test: (x) => undrawn.has(x.p.id) },
    { key: "differs", label: "Differs", title: "Plant whose points or terminals aren't as its device has them now: pick them all, and Take the device's puts them right", test: (x) => offs.has(x.p.id) },
    { key: "check", label: "Check", title: "Check has a warning or an error on it", test: (x) => (found.get(x.p.id) ?? []).some((f) => (f.design!.point ? f.design!.point === x.r.point : x.r.first)) },
  ];
  let rowsPicked: PRow[] = $state([]);
  let quick: string[] = $state([]);
  const passes = (x: Row) => TESTS.every((t) => !quick.includes(t.key) || t.test(x));
  const chips = $derived(TESTS.map((t) => ({ key: t.key as string, label: t.label, title: `${t.title}. Several together narrow it`, n: all.filter(t.test).length })).filter((t) => t.key !== "differs" || t.n > 0 || quick.includes("differs")));
  /** The rows you're on that fitted when you came to them: they stay as you set them, till you leave, so none's lost half done. */
  let stay: Set<string> = $state(new Set());
  const onKey = $derived(rowsPicked.map((r) => r.id).join("|"));
  $effect(() => {
    void quick;
    void onKey;
    untrack(() => {
      const on = new Set(rowsPicked.map((r) => r.id));
      stay = quick.length ? new Set(all.filter((x) => on.has(x.r.id) && passes(x)).map((x) => x.r.id)) : new Set();
    });
  });
  const shown = $derived(new Set(all.filter((x) => passes(x) || stay.has(x.r.id)).map((x) => x.r.id)));
  function clearAll() {
    quick = [];
    gridOf?.clearFilters();
  }

  let gridOf: PlantGrid | undefined = $state();
  let col: PCol = $state("tag");
  /** *Show*, from Check or a sheet, always shows what it picks (v0.9 E336): a quick filter hiding it goes, saying so. */
  function unhide(it: PlantItem) {
    quick = [];
    editor.flash(`Filter cleared to show ${plantLabel(it)}`);
  }
  // Asked for from elsewhere (the palette, a paste's review): a new plant is the empty row.
  $effect(() => {
    if (!editor.newPlant) return;
    editor.newPlant = null;
    gridOf?.toEmpty();
  });
  $effect(() => {
    if (!editor.setUpAsk) return;
    editor.setUpAsk = "";
    panel = true;
  });
  /** A cell's own way on (*Set up its IO…*, ↗): the panel opened at that step. */
  function setUp(c: PCol) {
    panel = true;
    col = c;
    ask++;
    moves++;
  }
  let moves = $state(0);
  /** The grid's columns as they stand, one that's hidden after the one it usually follows. */
  const inOrder = $derived.by((): PCol[] => {
    const out = [...((gridOf?.columns() ?? []) as PCol[])];
    ALL.forEach((c, i) => {
      if (!out.includes(c)) out.splice(i ? out.indexOf(ALL[i - 1]!) + 1 : 0, 0, c);
    });
    return out;
  });
  let patterns: { plant: string } | null = $state(null);
  /** The systems' window, open at one of them. */
  let systems: { at: string } | null = $state(null);
  /** The plant templates' window (v0.9 E823): what's asked of it. */
  let templates: { save?: string[]; after?: string } | null = $state(null);
  let ask = $state(0);
</script>

<GridShell store="plant" tests={chips} bind:quick bind:panel onclear={clearAll}>
  {#snippet tools()}
    <button class:active={!!patterns} onclick={() => (patterns = patterns ? null : { plant: "" })} title="Every shape of tag, the pattern its descriptions are worked out from, and what it gives">Patterns…</button>
    <ColumnsMenu cols={PLANT_COLS} hidden={hidden.keys} always="tag" shown={gridOf?.columns() ?? []} frozen={gridOf?.frozenTo() ?? ""} onhide={hidden.set} onfreeze={(k) => gridOf?.freezeTo(k)} />
  {/snippet}
  {#snippet grid()}
    <PlantGrid bind:this={gridOf} {editor} plant={field} {shown} {dots} cols={ALL.filter((c) => !hidden.keys.includes(c))} onhidden={unhide} onat={(c) => ((col = c), moves++)} onsetup={setUp} onrows={(r) => (rowsPicked = r)} ondetails={() => (panel = !panel)} onhide={(c) => hidden.set(c, true)} onpattern={(id) => (patterns = { plant: id })} onsystems={(at) => (systems = { at })} ontemplates={(t) => (templates = t)} />
  {/snippet}
  {#snippet side()}
    <RowPanel {editor} rows={rowsPicked} {col} {moves} {ask} order={inOrder} {dots} onclose={() => (panel = false)} onrows={(ids) => gridOf?.removePoint(ids[0]!)} onat={(id, c) => gridOf?.pickCell(id, c)} onpattern={(id) => (patterns = { plant: id })} onsystems={(at) => (systems = { at })} />
  {/snippet}
</GridShell>
{#if patterns}{#key patterns.plant}<PatternsWindow {editor} plant={patterns.plant} onclose={() => (patterns = null)} />{/key}{/if}
{#if templates}{#key templates}<PlantTemplates {editor} ask={templates} onmade={(ids) => gridOf?.nameThem(ids)} onclose={() => (templates = null)} />{/key}{/if}
{#if systems}{#key systems}<SystemsWindow {editor} at={systems.at} onclose={() => (systems = null)} />{/key}{/if}
