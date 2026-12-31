<script lang="ts" module>
  /** *markers* is *Wire markers*; *termmarkers* *Terminal markers*, a schedule of its own since v0.9 E482; *termblocks* *Terminal blocks* (v0.9 E564). */
  export type SchedulesTab = "terminals" | "cables" | "markers" | "points" | "io" | "plant" | "bom" | "cut" | "labels" | "termblocks" | "termmarkers" | "network" | "tests" | "sheets";
</script>

<script lang="ts">
  import { CABLE_COLS, NAMED_CABLE_COLS, POINTS_COLS, billOfMaterials, cutList, pieceNumbers, cableCsvRows, cableSchedule, namedCableCsvRows, namedCables, groupMarkers, ioSchedule, terminalMarkerCount, terminalMarkers, stripMarkerRow, terminalBlockSchedule, plantPointsSchedule, pointsSchedule, terminalRows, TERMINAL_COLS, toCsv, toSheet, wireMarkers, terminalMarkerExportFiles, wireMarkerExportFiles } from "../../core/schedules";
  import { zipFiles } from "../../core/zip";
  import { putOnStrips } from "../../core/renumber";
  import MarkerExportAs from "./MarkerExportAs.svelte";
  import type { Editor } from "../editor.svelte";
  import Modal from "./Modal.svelte";
  import Icon from "./Icon.svelte";
  import ShortGrid from "./ShortGrid.svelte";
  import SchedGrid from "./SchedGrid.svelte";
  import SheetsGrid from "./SheetsGrid.svelte";
  import { sheetCount } from "../../core/panel";
  import { SHEET_CSV, sheetCsvRows } from "../../core/sheetlist";
  import { colourCode } from "../../core/wirecolours";
  import { deviceLabels, LABEL_COLS } from "../../core/devicelabels";
  import { networkCsvRows, networkSchedule } from "../../core/addresses";
  import { testHead, testSheetCsv, testSheetXlsx, testSheets, testSheetsHtml } from "../../core/testsheets";
  import { writeXlsx } from "../../core/xlsx";

  /** The tab is the caller's (v0.6 E45): Design's *Points schedule* opens it on Points. */
  let { editor, onclose, tab = $bindable("terminals") }: { editor: Editor; onclose: () => void; tab?: SchedulesTab } = $props();

  const bom = $derived(billOfMaterials(editor.project));
  /**
   * Every terminal block on the panel by kind, its code and full name, then the strips' other parts (v0.9 E564, as
   * drafted): for procurement, with its own *Export*. Its count is its blocks'.
   */
  const termBlocks = $derived(terminalBlockSchedule(editor.project));
  const TERM_BLOCK_COLS: [keyof (typeof termBlocks)[number], string][] = [["code", "Code"], ["words", "Full name"], ["part", "Part number"], ["quantity", "Quantity"]];
  /** The cut list (v0.8 E382): rails, trunking and earth bars by section and length. */
  const cut = $derived(cutList(editor.project));
  /** Device labels (v0.9 E253): a row a device, for a label printer. */
  const labels = $derived(deviceLabels(editor.project));
  const termRows = $derived(terminalRows(editor.project));
  const terms = $derived(termRows.map((r) => r.row));
  /**
   * A terminal's strip, set from its schedule (E806, ruled 30 Dec 2026, 21:07: "Now we have GRID data entry it's easier to
   * manage via the terminals schedule.. Can we update the strip from here?"): those set and no others.
   */
  const stripChoices = $derived.by(() => {
    const n = new Map<string, number>();
    for (const t of terms) n.set(t.strip, (n.get(t.strip) ?? 0) + 1);
    let next = 1;
    while (n.has(`X${next}`)) next++;
    return [...[...n].sort(([a], [b]) => a.localeCompare(b, undefined, { numeric: true })).map(([text, k]) => ({ text, says: `${k} terminal${k === 1 ? "" : "s"}` })), { text: `X${next}`, says: "a new strip" }];
  });
  const showTerminal = { label: "Go to it ↗", run: (id: string) => editor.goTo(id) };
  const terminalEdit = $derived({
    cols: ["strip"],
    choices: () => ({ head: "The strip it's on, or type a new one's name", list: stripChoices }),
    set: (sets: { id: string; value: string }[]) => void editor.apply((p) => putOnStrips(p, sets.map((s) => ({ id: s.id, strip: s.value })))),
    undo: () => editor.undo(),
    redo: () => editor.redo(),
    others: {
      terminal: { says: "Its number is Renumber's, by where it's drawn.", acts: [showTerminal] },
      block: { says: "Its place on the rail is set in Terminals.", acts: [{ label: "Terminals…", run: (id: string) => editor.openStrips("", "", termRows.find((r) => r.id === id)?.row.strip ?? "") }] },
      connection: { says: "Its place on the rail is set in Terminals.", acts: [{ label: "Terminals…", run: (id: string) => editor.openStrips("", "", termRows.find((r) => r.id === id)?.row.strip ?? "") }] },
      where: { says: "Where it's drawn.", acts: [showTerminal] },
      wire: { says: "The wire's number is Renumber's.", acts: [showTerminal] },
      internal: { says: "Read from what's wired to it on its sheet.", acts: [showTerminal] },
      external: { says: "Read from what's wired to it on its sheet.", acts: [showTerminal] },
    },
  });
  /** Field cables, one row a cable with its cores under it (v0.6 E43). */
  const cables = $derived(cableSchedule(editor.project));
  /** Cables named on wires and screens (v0.6 E48): patch leads and bus cables, beside the field cables. */
  const named = $derived(namedCables(editor.project));
  /** Design's points, by system (v0.6 E45): what *Export points schedule* downloaded straight away. */
  const points = $derived(pointsSchedule(editor.project));
  /** Wire and core markers (v0.4.x M10), *Wire markers* since v0.9 E482: theirs alone. */
  const wires = $derived(wireMarkers(editor.project));
  /** Terminal strips' markers (v0.8 E317), *Terminal markers* since v0.9 E482 (ruled 19:54): a schedule of their own. */
  const stripMarks = $derived(terminalMarkers(editor.project));
  /** Markers grouped into text and count, for ordering (v0.4.x M10); it opens grouped (v0.6 E33). */
  let grouped = $state(true);
  /** *Export as…*'s panel (v0.9 E412), set up each time: closed, it's gone, and shut on another schedule. */
  let exportAs = $state(false);
  const pickTab = (k: SchedulesTab) => ((tab = k), (exportAs = false));
  /**
   * *Export* (v0.9 E412, V29, 16:07), each marker schedule's own since v0.9 E482: its table and its counts, for ordering,
   * in one download, `<ref> wire markers.zip` or `<ref> terminal markers.zip`.
   */
  function exportMarkers(which: "wire" | "terminal") {
    const enc = new TextEncoder();
    const files = which === "wire" ? wireMarkerExportFiles(editor.project, base) : terminalMarkerExportFiles(editor.project, base);
    const zip = zipFiles(files.map((f) => ({ name: f.name, data: enc.encode(f.text) })));
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([zip as Uint8Array<ArrayBuffer>], { type: "application/zip" }));
    a.download = `${base} ${which} markers.zip`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 10_000);
  }
  const groups = $derived(groupMarkers(wires));
  const io = $derived(ioSchedule(editor.project));
  const plantPts = $derived(plantPointsSchedule(editor.project));
  /** Every device on each network with its address (v0.7 E22). */
  const netSched = $derived(networkSchedule(editor.project));
  /** The test sheets (v0.7 E35), printed and filled in by hand. */
  const tests = $derived(tab === "tests" ? testSheets(editor.project) : []);
  function printTests() {
    const w = window.open("", "_blank");
    if (!w) return;
    w.document.write(testSheetsHtml($state.snapshot(editor.project) as typeof editor.project));
    w.document.close();
  }
  // Each network's devices and interfaces; no settings or address columns (v0.9 E678, R58). *Interface*, not *Port*
  // (v0.9 E643): a port keeps its networking sense.
  const NET_COLS: [string, string][] = [["network", "Network"], ["protocol", "Protocol"], ["device", "Device"], ["description", "Description"], ["port", "Interface"]];
  const IO_COLS: [keyof (typeof io)[number], string][] = [["controller", "Controller"], ["module", "Module"], ["point", "Point"], ["type", "IO type"], ["signal", "Signal"], ["pins", "Terminals"], ["label", "Label"], ["wiredTo", "Wired to"]];
  const PLANT_COLS: [keyof (typeof plantPts)[number], string][] = [["device", "Device"], ["description", "Description"], ["point", "Point"], ["type", "IO type"], ["signal", "Signal"], ["pins", "Terminals"], ["wiredTo", "Wired to"]];

  /** The systems in the order they're in on Equipment. */
  const bySystem = (c: string, t: string) => (c === "system" ? (t ? ((editor.project.systems ?? []).indexOf(t) + 1 || 9998) : 9999) : undefined);

  function download(name: string, data: string | Uint8Array) {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([data as BlobPart], { type: typeof data === "string" ? "text/csv" : "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }));
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 10_000);
  }
  const base = $derived(editor.project.project.drawingNo || editor.fileName || editor.project.id);
  /** The table that goes out of the schedule that's open, as a CSV or a workbook (v0.9 E845): its file's name, its rows and its columns. The markers' and blocks' have an *Export* of their own. */
  type Out = { name: string; rows: Record<string, unknown>[]; cols: [string, string][] };
  const table = <T extends object>(name: string, rows: T[], cols: readonly (readonly [keyof T, string])[]): Out => ({ name, rows: rows as Record<string, unknown>[], cols: cols as unknown as [string, string][] });
  const out = $derived.by((): Out | undefined => {
    switch (tab) {
      case "sheets":
        return table("sheets", sheetCsvRows(editor.project), SHEET_CSV as never);
      case "terminals":
        return table("terminals", terms, TERMINAL_COLS);
      case "cables":
        return table("cables", cableCsvRows(cables), CABLE_COLS);
      case "points":
        return table("points schedule", points, POINTS_COLS);
      case "io":
        return table("IO schedule", io, IO_COLS);
      case "plant":
        return table("plant points", plantPts, PLANT_COLS);
      case "network":
        return table("network", networkCsvRows(netSched), NET_COLS as never);
      case "bom":
        return table("bill of materials", bom, [["sheet", "Surface"], ["item", "Item"], ["maker", "Maker"], ["part", "Part number"], ["quantity", "Quantity"], ["unit", "Unit"], ["tags", "Tags"]]);
      case "cut":
        return table("cut list", cut.rows.map((r) => ({ ...r, pieces: pieceNumbers(r.pieces) })), [["section", "Section"], ["length", "Length, mm"], ["count", "Quantity"], ["pieces", "Pieces"]]);
      case "labels":
        return table("device labels", labels, LABEL_COLS);
    }
  });

  /**
   * Its list (v0.9 E332, the Supplies window's model; eleven tabs before, wrapping onto two rows): each schedule with its
   * count and a plain line (R54's P11), in four groups as drafted. The picked one is the page: its head says what it is.
   */
  type Sched = { key: SchedulesTab; name: string; line: string; says: string; count?: number; /** What's typed in it (v0.9 E850): a pencil by its name; the rest are read from the drawing. */ typed?: string };
  const SCHEDULES = $derived<{ group: string; rows: Sched[] }[]>([
    // The set itself (v0.9 E824), and the one that's typed: titles pasted here are sheets.
    { group: "Drawing", rows: [{ key: "sheets", name: "Sheets", line: "the set: a row a sheet, typed or pasted", says: "The set, a row a sheet in its order: its title, its type and its panel boundary, and what's on it", count: sheetCount(editor.project), typed: "Typed here" }] },
    {
      group: "Wiring",
      rows: [
        { key: "terminals", name: "Terminals", line: "every terminal, strip by strip", says: "Every terminal, strip by strip: its block and connection, its place, its wire, and what it joins inside and outside", count: terms.length, typed: "Its Strip is typed here" },
        { key: "cables", name: "Cables", line: "field cables, their cores under each", says: "Field cables, as they're marked or assumed, one row a cable with its cores under it, and the cables named on wires", count: cables.length + named.length },
        { key: "markers", name: "Wire markers", line: "a marker each end of each wire and core", says: "Wire and core markers, one at each end of each panel wire and field core, for a marker supplier", count: wires.length },
      ],
    },
    {
      group: "Points",
      rows: [
        { key: "points", name: "Points", line: "Design's points, channels and wiring", says: "Design's points, by system, unallocated ones too, with each one's channel and how it's wired", count: points.length },
        { key: "io", name: "IO points", line: "every controller's points: the points list", says: "Every controller's points: the job's points list", count: io.length },
        { key: "plant", name: "Plant points", line: "plant's points and what they're wired to", says: "Plant's points and what they're wired to", count: plantPts.length },
        { key: "network", name: "Network", line: "every device on each network, its interface", says: "Every device on each network, with its interface", count: netSched.rows.length },
      ],
    },
    {
      group: "Panel",
      rows: [
        { key: "bom", name: "Bill of materials", line: "from the panel and the device table", says: "From the panel and the device table", count: bom.length },
        { key: "cut", name: "Cut list", line: "rail, trunking and earth bars to length", says: "DIN rail, trunking and earth bars cut to length, by section and length, each piece numbered as the layouts show it", count: cut.rows.reduce((a, r) => a + r.count, 0) },
        { key: "labels", name: "Device labels", line: "a label for each device, and one beside it", says: "A label for each device in the panel and one beside it, for a label printer", count: labels.length },
        // For procurement, beside the markers (v0.9 E564): a line a kind of block, then the strips' other parts.
        { key: "termblocks", name: "Terminal blocks", line: "every block by kind, its code and full name", says: "Every terminal block on the panel, a line a kind with its code and full name, then the strips' other parts, for procurement", count: termBlocks.filter((r) => r.code).reduce((a, r) => a + r.quantity, 0) },
        // Printed for parts in the order they're fitted, as device labels are (v0.9 E482, ruled 19:54).
        { key: "termmarkers", name: "Terminal markers", line: "each strip's markers, as they're fitted", says: "Each terminal strip's markers in the order they're fitted, and its name on its end brackets, for a marker supplier", count: terminalMarkerCount(stripMarks) },
      ],
    },
    { group: "Testing", rows: [{ key: "tests", name: "Test sheets", line: "the built panel's tests, to print and fill in", says: "The inspection and test of the built panel: sheets to print and fill in by hand" }] },
  ]);
  const every = $derived(SCHEDULES.flatMap((g) => g.rows));
  const now = $derived(every.find((r) => r.key === tab) ?? every[0]!);

  /** Its list folded away (v0.9 E332), with the sheet browser's icon; remembered on this machine, as the browser's is. */
  const SHUT_KEY = "ferrule.schedules";
  function loadShut(): boolean {
    try {
      return !!JSON.parse(localStorage.getItem(SHUT_KEY) ?? "{}").shut;
    } catch {
      return false;
    }
  }
  let shut = $state(loadShut());
  function setShut(v: boolean) {
    shut = v;
    try {
      localStorage.setItem(SHUT_KEY, JSON.stringify({ shut: v }));
    } catch {
      /* storage may be unavailable */
    }
  }
</script>

{#snippet ways(t: Out)}
  <!-- Beside its CSV, an Excel workbook (v0.9 E845): a terminal +V opened from a CSV is read as a formula. -->
  <button onclick={() => download(`${base} ${t.name}.csv`, toCsv(t.rows, t.cols))}>Download CSV</button>
  <button title="An Excel workbook: every value as it's written, +24V no formula and 1-31 no date" onclick={() => download(`${base} ${t.name}.xlsx`, writeXlsx([toSheet(t.name[0]!.toUpperCase() + t.name.slice(1), t.rows, t.cols)]))}>Excel</button>
{/snippet}

<!-- As wide as the Supplies window (v0.9 E332): its list takes 280 px of it. -->
<Modal title="Schedules" {onclose} width={1320} vh={92}>
<div class="sview" class:shut>
  {#if shut}
    <!-- Folded away (v0.9 E332): a tab at the window's left brings it back, the table then the window's full width. -->
    <button class="stab" title="Show the list of schedules" onclick={() => setShut(false)}><Icon name="expand" size={14} /> Schedules</button>
  {:else}
    <div class="slist">
      <div class="lhead">
        <span>Schedules · {every.length}</span>
        <span class="grow"></span>
        <button class="icon" title="Fold the list away" onclick={() => setShut(true)}><Icon name="collapse" size={14} /></button>
      </div>
      {#each SCHEDULES as g (g.group)}
        <div class="ghead">{g.group}</div>
        {#each g.rows as r (r.key)}
          <button class="pt-srow" class:picked={now.key === r.key} onclick={() => pickTab(r.key)} title={r.says}>
            <span class="sname">{r.name}{#if r.typed}<span class="typed" title={r.typed} aria-label={r.typed}><Icon name="edit" size={11} /></span>{/if}</span>
            <span class="n">{r.count ?? ""}</span>
            <span class="pt-ssub">{r.line}</span>
          </button>
        {/each}
      {/each}
    </div>
  {/if}
  <div class="spage">
  <!-- Its head (v0.9 E332, R54's P4): a tile, its name and count, what it is, and its own action at the right. -->
  <div class="phead">
    <span class="pt-tile"><Icon name="schedules" size={18} /></span>
    <div class="pt-ptitle">
      <span><strong class="pt-tag">{now.name}</strong>{#if now.count !== undefined} <span class="count">{now.count}</span>{/if}</span>
      <span class="sub">{now.says}</span>
    </div>
    <span class="grow"></span>
    {#if tab === "markers"}
      <label class="check"><input type="checkbox" bind:checked={grouped} /> Group duplicates</label>
      <!-- Two ways out (v0.9 E412, V29), its own since v0.9 E482: its two tables at once, or its table set up each time. -->
      <button title="The wire markers and their counts by wire size, for ordering: two CSV files in one download" onclick={() => exportMarkers("wire")}>Export</button>
      <button class:active={exportAs} title="The wire markers, their columns picked and put in order, a header row or none, comma, semicolon or tab: set up each time" onclick={() => (exportAs = !exportAs)}>Export as…</button>
    {:else if tab === "termblocks"}
      <button title="Every terminal block by kind, then the strips' other parts: Code, Full name, Part number and Quantity, as one CSV file" onclick={() => download(`${base} terminal blocks.csv`, toCsv(termBlocks, TERM_BLOCK_COLS))}>Export</button>
    {:else if tab === "termmarkers"}
      <button title="The terminal markers in fitted order and their counts by pitch, for ordering: two CSV files in one download" onclick={() => exportMarkers("terminal")}>Export</button>
      <button class:active={exportAs} title="The terminal markers, their columns picked and put in order, a header row or none, comma, semicolon or tab: set up each time" onclick={() => (exportAs = !exportAs)}>Export as…</button>
    {:else if tab === "tests"}
      <button onclick={printTests} title="The set, A4 landscape, in a new tab to print or save as PDF">Print test sheets</button>
    {:else if out}{@render ways(out)}{/if}
  </div>
  <!-- More than its head's line says, where there's more to say (Points' is all in its head, v0.9 E332). -->
  {#if tab !== "points"}<p class="hint">
    {#if tab === "markers"}
      Two markers on every wire, both sides of a terminal: a panel wire's say the terminal it lands on (or its own number), and a field core's both say the terminal it goes into at the panel. Grouped, each text is one line with its count. <em>Export</em> gives two plain tables, the wire markers and their counts by wire size, for ordering; <em>Export as…</em> the wire markers, set up each time. A terminal strip's markers are <em>Terminal markers</em>, under Panel. Press Renumber first.
    {:else if tab === "termblocks"}
      Every terminal block laid on the panel's rails, a line for each kind: its short code, as the Terminals window shows it, and its full name, as the bill says it. Then the strips' brackets, plates, group markers, jumpers, covers and terminal markers, each counted as the bill counts them. <em>Export</em> gives the table as a CSV file.
    {:else if tab === "termmarkers"}
      Each terminal strip's markers, in the order they're fitted, and the strip's name on its end brackets where it shows it. <em>Export</em> gives two plain tables, the terminal markers in fitted order (each level's channel along each run, a strip's name on its brackets as its own kind) and their counts by pitch, for ordering; <em>Export as…</em> the terminal markers, set up each time. Press Renumber first.
    {:else if tab === "cables"}
      A cable marked on the drawing (<em>Cable</em>, drawn across its cores) is listed as it's marked, whichever plant its cores are of, each core at its own size or the mark's. Cores with no mark are only <strong>assumed</strong> to share a cable, a plant's low-voltage ones and its extra-low ones, and are given no size: pick the plant on its sheet and <em>Mark them as a cable</em>. Press Renumber first.
    {:else if tab === "tests"}
      Made from the project, printed and filled in by hand: nothing written on them is kept here. Each has the same head ({testHead(editor.project).map((h) => `${h.label} ${h.value || "–"}`).join(" · ")}) and ends with Pass / Fail, Value and Remarks, left empty. Rows are in the order they're worked through.
    {:else if tab === "sheets"}
      Type a title in the empty row for another sheet, or paste a whole set's from a spreadsheet. Drag a row by its number to move it: the sheets are numbered by their order, and <em>Renumber</em> brings the tags on them along.
    {:else if tab === "network"}
      Every device on each network, its port's owner first, with its interface.
    {:else if tab === "labels"}
      Printed on tape by a label printer: one a device, on the trunking above it, still there when the device is changed; with no trunking, on the backplate above it, or inside the door above a door device. Terminal strips have their markers. In the order they're fitted.
    {:else if tab === "bom"}
      Counted from the GA sheets: devices by the device picked from the device table (or their generic size), terminals each, label plates, and DIN rail and trunking by length.
    {:else if tab === "terminals"}
      Press Renumber first so terminals and wires have their numbers. <em>Strip</em> is set here too: typed, filled down, pasted, or several at once.
    {:else}
      Generated from the drawing. Press Renumber first so terminals and wires have their numbers.
    {/if}
  </p>{/if}
  <!-- Each schedule as the grid, read only (v0.9 E424): its rows and columns as its table had them, cells picked by a
       click and a drag, Shift and Ctrl as a spreadsheet's, Ctrl+C copying them with their column heads. -->
  {#if tab === "sheets"}
    <SheetsGrid {editor} />
  {:else if tab === "terminals"}
    <!-- Each number's block and connection (v0.9 E411), after its number: the columns its CSV has. -->
    <SchedGrid cols={TERMINAL_COLS} parts={[{ key: "t", rows: terms }]} label="Terminals" empty="No terminals yet." flash={(s) => editor.flash(s)} freeze="terminal" idOf={(_, i) => termRows[i]!.id} go={{ col: "terminal", says: "Go to it on its sheet", run: (id) => editor.goTo(id) }} edit={terminalEdit} />
  {:else if tab === "markers"}
    {#if exportAs}<MarkerExportAs project={editor.project} table="wire" {base} ondownload={download} onclose={() => (exportAs = false)} />{/if}
    {#if grouped}
      <SchedGrid cols={[["text", "Marker"], ["count", "Count"], ["what", "Goes on"]]} parts={[{ key: "g", rows: groups }]} label="Wire markers, grouped" empty="No wire markers yet." flash={(s) => editor.flash(s)} />
    {:else}
      <SchedGrid cols={[["text", "Marker"], ["what", "What"], ["wire", "Wire"], ["colour", "Colour"], ["size", "Size (mm²)"], ["where", "Sheet-col"]]} parts={[{ key: "w", rows: wires }]} label="Wire markers" empty="No wire markers yet." flash={(s) => editor.flash(s)} swatch={{ col: "colour", code: colourCode }} />
    {/if}
  {:else if tab === "termblocks"}
    <!-- Terminal blocks (v0.9 E564): a line a kind of block, its code first, then the strips' other parts. -->
    <SchedGrid cols={TERM_BLOCK_COLS} parts={[{ key: "tb", rows: termBlocks }]} label="Terminal blocks" empty="No terminal strip laid on a rail yet." flash={(s) => editor.flash(s)} />
  {:else if tab === "termmarkers"}
    {#if exportAs}<MarkerExportAs project={editor.project} table="terminal" {base} ondownload={download} onclose={() => (exportAs = false)} />{/if}
    <!-- Terminal markers (v0.8 E317), a schedule of their own (v0.9 E482): a row a strip, its markers in the order they're fitted. -->
    <SchedGrid
      cols={[["strip", "Strip"], ["markers", "Markers, as fitted"], ["count", "Count"]]}
      parts={[{ key: "s", rows: stripMarks.flatMap((s) => [...(s.carriers ? [{ strip: s.strip, markers: `${s.strip}, its own, on ${s.on}`, count: s.carriers }] : []), stripMarkerRow(s)]) }]}
      label="Terminal markers"
      empty="No terminal markers yet."
      flash={(s) => editor.flash(s)} />
  {:else if tab === "points"}
    <SchedGrid cols={POINTS_COLS} parts={[{ key: "p", rows: points }]} label="Points" empty="No points in Design yet." flash={(s) => editor.flash(s)} freeze="tag" repeats={["system", "tag", "description"]} badge="type" rank={bySystem} />
  {:else if tab === "io"}
    <SchedGrid cols={IO_COLS} parts={[{ key: "io", rows: io }]} label="IO points" empty="No controller yet (Design → Controller)." flash={(s) => editor.flash(s)} freeze="module" repeats={["controller", "module"]} />
  {:else if tab === "plant"}
    <SchedGrid cols={PLANT_COLS} parts={[{ key: "pl", rows: plantPts }]} label="Plant points" empty="No plant with points yet." flash={(s) => editor.flash(s)} freeze="device" repeats={["device", "description"]} />
  {:else if tab === "tests"}
    <div class="boxed">
      <ShortGrid
        readonly
        groups={[{ key: "t", rows: tests.map((s) => ({ id: s.key, cells: { title: { text: s.title, strong: true }, about: { text: s.about }, rows: { text: String(s.rows.length) }, csv: { text: "", act: { text: "Download CSV", title: "Its rows, for a spreadsheet" } }, xlsx: { text: "", act: { text: "Excel", title: "Its rows, as an Excel workbook" } } } })) }]}
        cols={[{ key: "title", label: "Sheet", w: 170 }, { key: "about", label: "A row for", w: 340 }, { key: "rows", label: "Rows", w: 70 }, { key: "csv", label: "", w: 130 }, { key: "xlsx", label: "", w: 70 }]}
        label="Test sheets"
        store="tests"
        onact={(row, c) => { const s = tests.find((x) => x.key === row.id); if (s) download(`${base} test sheet ${s.title.toLowerCase()}.${c}`, c === "xlsx" ? writeXlsx([testSheetXlsx(editor.project, s)]) : testSheetCsv(editor.project, s)); }} />
    </div>
  {:else if tab === "network"}
    <SchedGrid cols={NET_COLS} parts={[{ key: "n", rows: networkCsvRows(netSched) }]} label="Network" empty="No networks yet." flash={(s) => editor.flash(s)} freeze="network" repeats={["network", "protocol"]} />
  {:else if tab === "cut"}
    <!-- The cut list (v0.8 E382): a row a section at a length, then each section's total. -->
    <!-- Each section's total after its rows, in bold, as the table had them. -->
    <SchedGrid
      cols={[["section", "Section"], ["length", "Length, mm"], ["count", "Qty"], ["pieces", "Pieces"]]}
      parts={cut.rows.length ? [{ key: "c", rows: [...cut.rows.map((r) => ({ ...r, pieces: pieceNumbers(r.pieces) })), ...cut.totals.map((t) => ({ section: `Total ${t.section}`, length: t.length }))] }] : []}
      label="Cut list"
      empty="Nothing cut to length on a layout yet."
      flash={(s) => editor.flash(s)}
      strong={(_, i) => i >= cut.rows.length} />
  {:else if tab === "labels"}
    <SchedGrid cols={LABEL_COLS} parts={[{ key: "l", rows: labels }]} label="Device labels" empty="No device with a tag laid out on the panel yet." flash={(s) => editor.flash(s)} />
  {:else if tab === "bom"}
    <SchedGrid cols={[["sheet", "Surface"], ["item", "Item"], ["maker", "Maker"], ["part", "Part number"], ["quantity", "Qty"], ["unit", "Unit"], ["tags", "Tags"]]} parts={[{ key: "b", rows: bom }]} label="Bill of materials" empty="Nothing laid out on the panel yet." flash={(s) => editor.flash(s)} />
  {:else}
    <!-- A cable a heading (its plant, its cable, its cores' count and whether a mark says so, v0.9 E687), its cores its rows under it, folding as it did. -->
    <SchedGrid
      cols={[["core", "Core"], ["plantTerminal", "Plant terminal"], ["panelEnd", "Panel end"], ["wire", "Wire"], ["size", "Size (mm²)"]]}
      parts={cables.map((c, i) => ({ key: `c${i}`, head: { label: `${c.plant} · ${c.cable}`, sub: `${c.description ? `${c.description} · ` : ""}${c.cores.length} core${c.cores.length === 1 ? "" : "s"} · ${c.assumed ? "assumed" : `marked at ${c.where}`}` }, rows: c.cores }))}
      label="Cables"
      empty="No field plant wired yet."
      flash={(s) => editor.flash(s)} />
    <!-- Cables named on wires, and marks across no field plant's core (v0.6 E48): patch leads and bus cables. -->
    {#if named.length}
      <div class="tabs second">
        <h3>Patch leads and bus cables</h3>
        <span class="grow"></span>
        {@render ways(table("named cables", namedCableCsvRows(named), NAMED_CABLE_COLS))}
      </div>
      <SchedGrid
        cols={[["core", "Core"], ["from", "From"], ["to", "To"], ["wire", "Wire"], ["size", "Size (mm²)"]]}
        parts={named.map((c, i) => ({ key: `n${i}`, head: { label: c.cable, sub: `${c.where} · ${c.cores.length} core${c.cores.length === 1 ? "" : "s"}` }, rows: c.cores }))}
        label="Patch leads and bus cables"
        empty="No patch leads or bus cables yet."
        flash={(s) => editor.flash(s)} />
    {/if}
  {/if}
  </div>
</div>
</Modal>

<style>
  .boxed {
    border: 1px solid var(--line);
    border-radius: 6px;
    overflow: hidden;
  }
  /* A list and a page (v0.9 E332), as the Supplies window. The two share the window's height, whatever it is, and each
     scrolls inside it (v0.9 E887: sized off the screen, they were taller than the window, which scrolled round them). */
  .sview {
    flex: 1 1 auto;
    display: grid;
    grid-template-columns: 280px minmax(0, 1fr);
    grid-template-rows: minmax(0, 1fr);
    gap: 12px;
    min-height: 0;
  }
  :global(.docked) > .sview {
    height: 100%;
  }
  .sview.shut {
    grid-template-columns: auto minmax(0, 1fr);
  }
  .slist {
    align-self: start;
    max-height: 100%;
    overflow: auto;
    border: 1px solid var(--line);
    border-radius: 6px;
    background: var(--panel);
  }
  .lhead {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 6px 6px 6px 10px;
    border-bottom: 1px solid var(--line);
    font-size: 11px;
    font-weight: 600;
    letter-spacing: 0.06em;
    text-transform: uppercase;
    color: var(--text-2);
  }
  .ghead {
    padding: 8px 10px 4px;
    font-size: 11px;
    font-weight: 600;
    letter-spacing: 0.06em;
    text-transform: uppercase;
    color: var(--text-3);
  }
  .pt-srow {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    gap: 1px 8px;
    width: 100%;
    padding: 6px 10px 6px 16px;
    border: none;
    border-radius: 0;
    background: none;
    text-align: left;
    cursor: pointer;
    font-size: 13px;
  }
  .sname {
    font-weight: 600;
  }
  .typed {
    display: inline-block;
    margin-left: 6px;
    color: var(--text-3);
    vertical-align: -1px;
  }
  .pt-srow .n {
    font-size: 12px;
    color: var(--text-2);
  }
  /* Folded away: the sheet browser's tab, at the window's left (v0.9 E332). */
  .stab {
    align-self: start;
    display: flex;
    align-items: center;
    gap: 4px;
    font-size: 11px;
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: 0.05em;
    color: var(--text-2);
    background: var(--panel);
    border: 1px solid var(--line);
    border-radius: 5px;
    padding: 5px 9px;
  }
  /* Its head and its words as tall as they are, its grid the rest. */
  .spage {
    display: flex;
    flex-direction: column;
    min-width: 0;
    min-height: 0;
    overflow-y: auto;
  }
  .spage > * {
    flex: none;
  }
  .phead {
    display: flex;
    align-items: center;
    gap: 10px;
    margin-bottom: 8px;
  }
  .count {
    margin-left: 6px;
    color: var(--text-2);
  }
  .phead .sub {
    font-size: 12px;
    color: var(--text-2);
  }
  .tabs {
    display: flex;
    gap: 6px;
    margin-bottom: 6px;
  }
  .grow {
    flex: 1;
  }
  .second {
    margin-top: 14px;
    align-items: center;
  }
  .second h3 {
    margin: 0;
    font-size: 14px;
  }
  .check {
    display: flex;
    align-items: center;
    gap: 4px;
    font-size: 13px;
  }
  .hint {
    font-size: 12px;
    color: var(--text-3);
    margin: 0 0 8px;
  }
</style>
