<script lang="ts" module>
  export type SchedulesTab = "terminals" | "cables" | "markers" | "points" | "io" | "plant" | "bom" | "cut" | "labels" | "network" | "tests";
</script>

<script lang="ts">
  import { CABLE_COLS, NAMED_CABLE_COLS, POINTS_COLS, billOfMaterials, cutList, pieceNumbers, cableCsvRows, cableSchedule, namedCableCsvRows, namedCables, groupMarkers, ioSchedule, terminalMarkerRows, terminalMarkers, plantPointsSchedule, pointsSchedule, terminalSchedule, TERMINAL_COLS, toCsv, wireMarkers, markerExportFiles } from "../../core/schedules";
  import { zipFiles } from "../../core/zip";
  import MarkerExportAs from "./MarkerExportAs.svelte";
  import type { Editor } from "../editor.svelte";
  import Modal from "./Modal.svelte";
  import Icon from "./Icon.svelte";
  import Swatch from "./Swatch.svelte";
  import { colourCode } from "../../core/wirecolours";
  import { deviceLabels, LABEL_COLS } from "../../core/devicelabels";
  import { networkCsvRows, networkSchedule } from "../../core/addresses";
  import { testHead, testSheetCsv, testSheets, testSheetsHtml } from "../../core/testsheets";

  /** The tab is the caller's (v0.6 E45): Design's *Points schedule* opens it on Points. */
  let { editor, onclose, tab = $bindable("terminals") }: { editor: Editor; onclose: () => void; tab?: SchedulesTab } = $props();

  const bom = $derived(billOfMaterials(editor.project));
  /** The cut list (v0.8 E382): rails, trunking and earth bars by section and length. */
  const cut = $derived(cutList(editor.project));
  /** Device labels (v0.9 E253): a row a device, for a label printer. */
  const labels = $derived(deviceLabels(editor.project));
  const terms = $derived(terminalSchedule(editor.project));
  /** Field cables, one row a cable with its cores under it (v0.6 E43). */
  const cables = $derived(cableSchedule(editor.project));
  /** Cables named on wires and screens (v0.6 E48): patch leads and bus cables, beside the field cables. */
  const named = $derived(namedCables(editor.project));
  /** Design's points, by system (v0.6 E45): what *Export points schedule* downloaded straight away. */
  const points = $derived(pointsSchedule(editor.project));
  const wires = $derived(wireMarkers(editor.project));
  /** Terminal strips' markers (v0.8 E317): beside the wires', and in the same export after them. */
  const stripMarks = $derived(terminalMarkers(editor.project));
  const markers = $derived([...wires, ...terminalMarkerRows(stripMarks)]);
  /** Markers grouped into text and count, for ordering (v0.4.x M10); it opens grouped (v0.6 E33). */
  let grouped = $state(true);
  /** *Export as…*'s panel (v0.9 E412), set up each time: closed, it's gone. */
  let exportAs = $state(false);
  /**
   * *Export* (v0.9 E412, V29, 16:07): Ferrule's own three tables, terminal markers in fitted order, wire markers and the
   * counts, in one download.
   */
  function exportMarkers() {
    const enc = new TextEncoder();
    const zip = zipFiles(markerExportFiles(editor.project, base).map((f) => ({ name: f.name, data: enc.encode(f.text) })));
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([zip as Uint8Array<ArrayBuffer>], { type: "application/zip" }));
    a.download = `${base} markers.zip`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 10_000);
  }
  const groups = $derived(groupMarkers(markers));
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
  const NET_COLS = $derived<[string, string][]>([["network", "Network"], ["protocol", "Protocol"], ["settings", "Settings"], ["device", "Device"], ["description", "Description"], ["port", "Port"], ...netSched.columns.map((c): [string, string] => [c, c])]);
  const IO_COLS: [keyof (typeof io)[number], string][] = [["controller", "Controller"], ["module", "Module"], ["point", "Point"], ["form", "Form"], ["pins", "Terminals"], ["label", "Label"], ["wiredTo", "Wired to"]];
  const PLANT_COLS: [keyof (typeof plantPts)[number], string][] = [["device", "Device"], ["description", "Description"], ["point", "Point"], ["form", "Form"], ["pins", "Terminals"], ["wiredTo", "Wired to"]];

  function download(name: string, text: string) {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([text], { type: "text/csv" }));
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 10_000);
  }
  const base = $derived(editor.project.project.drawingNo || editor.fileName || editor.project.id);

  /**
   * Its list (v0.9 E332, the Supplies window's model; eleven tabs before, wrapping onto two rows): each schedule with its
   * count and a plain line (R54's P11), in four groups as drafted. The picked one is the page: its head says what it is.
   */
  type Sched = { key: SchedulesTab; name: string; line: string; says: string; count?: number };
  const SCHEDULES = $derived<{ group: string; rows: Sched[] }[]>([
    {
      group: "Wiring",
      rows: [
        { key: "terminals", name: "Terminals", line: "every terminal, strip by strip", says: "Every terminal, strip by strip: its block and connection, its place, its wire, and what it joins inside and outside", count: terms.length },
        { key: "cables", name: "Cables", line: "field cables, their cores under each", says: "Field cables, one row a cable with its cores under it, and the cables named on wires and screens", count: cables.length + named.length },
        { key: "markers", name: "Markers", line: "wire, core and strip markers, to print", says: "Wire and core markers, one per wire end, and terminal strips' markers, for a marker supplier", count: markers.length },
      ],
    },
    {
      group: "Points",
      rows: [
        { key: "points", name: "Points", line: "Design's points, channels and wiring", says: "Design's points, by system, unallocated ones too, with each one's channel and how it's wired", count: points.length },
        { key: "io", name: "IO points", line: "every controller's points: the points list", says: "Every controller's points: the job's points list", count: io.length },
        { key: "plant", name: "Plant points", line: "plant's points and what they're wired to", says: "Plant's points and what they're wired to", count: plantPts.length },
        { key: "network", name: "Network", line: "every device on each network, its address", says: "Every device on each network, with its address", count: netSched.rows.length },
      ],
    },
    {
      group: "Panel",
      rows: [
        { key: "bom", name: "Bill of materials", line: "from the panel and the device table", says: "From the panel and the device table", count: bom.length },
        { key: "cut", name: "Cut list", line: "rail, trunking and earth bars to length", says: "DIN rail, trunking and earth bars cut to length, by section and length, each piece numbered as the layouts show it", count: cut.rows.reduce((a, r) => a + r.count, 0) },
        { key: "labels", name: "Device labels", line: "a label for each device, and one beside it", says: "A label for each device in the panel and one beside it, for a label printer", count: labels.length },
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

<!-- As wide as the Supplies window (v0.9 E332): its list takes 280 px of it. -->
<Modal title="Schedules" {onclose} width={1320}>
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
          <button class="pt-srow" class:picked={now.key === r.key} onclick={() => (tab = r.key)} title={r.says}>
            <span class="sname">{r.name}</span>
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
    {#if tab === "terminals"}
      <button
        onclick={() =>
          download(
            `${base} terminals.csv`,
            toCsv(terms, TERMINAL_COLS),
          )}>Download CSV</button
      >
    {:else if tab === "markers"}
      <label class="check"><input type="checkbox" bind:checked={grouped} /> Group duplicates</label>
      <!-- Two ways out (v0.9 E412, V29): Ferrule's own three tables at once, or one set up each time. -->
      <button title="Terminal markers in fitted order, wire markers and what to order: three CSV files in one download" onclick={exportMarkers}>Export</button>
      <button class:active={exportAs} title="One table, its columns picked and put in order, a header row or none, comma, semicolon or tab: set up each time" onclick={() => (exportAs = !exportAs)}>Export as…</button>
    {:else if tab === "points"}
      <button onclick={() => download(`${base} points schedule.csv`, toCsv(points, POINTS_COLS))}>Download CSV</button>
    {:else if tab === "io"}
      <button onclick={() => download(`${base} IO schedule.csv`, toCsv(io, IO_COLS))}>Download CSV</button>
    {:else if tab === "plant"}
      <button onclick={() => download(`${base} plant points.csv`, toCsv(plantPts, PLANT_COLS))}>Download CSV</button>
    {:else if tab === "tests"}
      <button onclick={printTests} title="The set, A4 landscape, in a new tab to print or save as PDF">Print test sheets</button>
    {:else if tab === "network"}
      <button onclick={() => download(`${base} network.csv`, toCsv(networkCsvRows(netSched), NET_COLS as never))}>Download CSV</button>
    {:else if tab === "labels"}
      <button onclick={() => download(`${base} device labels.csv`, toCsv(labels, LABEL_COLS))}>Download CSV</button>
    {:else if tab === "cut"}
      <button onclick={() => download(`${base} cut list.csv`, toCsv(cut.rows.map((r) => ({ ...r, pieces: pieceNumbers(r.pieces) })), [["section", "Section"], ["length", "Length, mm"], ["count", "Quantity"], ["pieces", "Pieces"]]))}>Download CSV</button>
    {:else if tab === "bom"}
      <button
        onclick={() =>
          download(
            `${base} bill of materials.csv`,
            toCsv(bom, [["sheet", "Surface"], ["item", "Item"], ["maker", "Maker"], ["part", "Part number"], ["quantity", "Quantity"], ["unit", "Unit"], ["tags", "Tags"]]),
          )}>Download CSV</button
      >
    {:else}
      <button onclick={() => download(`${base} cables.csv`, toCsv(cableCsvRows(cables), CABLE_COLS))}>Download CSV</button>
    {/if}
  </div>
  <!-- More than its head's line says, where there's more to say (Points' is all in its head, v0.9 E332). -->
  {#if tab !== "points"}<p class="hint">
    {#if tab === "markers"}
      Two markers on every wire, both sides of a terminal: a panel wire's say the terminal it lands on (or its own number), and a field core's both say the terminal it goes into at the panel. Then each terminal strip's markers, in the order they're fitted, and its own on its marker carriers. Grouped, each text is one line with its count. <em>Export</em> gives three plain tables, terminal markers in fitted order (each level's channel along each run, a strip's name on its brackets as its own kind), wire markers and what to order; <em>Export as…</em> one, set up each time. Press Renumber first.
    {:else if tab === "cables"}
      One cable for each band a field device's cores are in: low voltage and extra-low kept apart, earth with the low-voltage one. A core lands on the panel's terminal, followed through link ends. Press Renumber first.
    {:else if tab === "tests"}
      Made from the project, printed and filled in by hand: nothing written on them is kept here. Each has the same head ({testHead(editor.project).map((h) => `${h.label} ${h.value || "–"}`).join(" · ")}) and ends with Pass / Fail, Value and Remarks, left empty. Rows are in the order they're worked through.
    {:else if tab === "network"}
      Every device on each network, its port's owner first, with its port and the address fields its protocol has, as typed in Design's Network view.
    {:else if tab === "labels"}
      Printed on tape by a label printer: one a device, on the trunking above it, still there when the device is changed; with no trunking, on the backplate above it, or inside the door above a door device. Terminal strips have their markers. In the order they're fitted.
    {:else if tab === "bom"}
      Counted from the GA sheets: devices by the device picked from the device table (or their generic size), terminals each, label plates, and DIN rail and trunking by length.
    {:else}
      Generated from the drawing. Press Renumber first so terminals and wires have their numbers.
    {/if}
  </p>{/if}
  {#if tab === "terminals"}
    <table>
      <!-- Each number's block and connection (v0.9 E411), after its number: the columns its CSV has. -->
      <thead><tr>{#each TERMINAL_COLS as [, h] (h)}<th>{h}</th>{/each}</tr></thead>
      <tbody>
        {#each terms as r, i (i)}
          <tr>{#each TERMINAL_COLS as [k] (k)}<td>{r[k]}</td>{/each}</tr>
        {/each}
      </tbody>
    </table>
  {:else if tab === "markers"}
    {#if exportAs}<MarkerExportAs project={editor.project} {base} ondownload={download} onclose={() => (exportAs = false)} />{/if}
    <table>
      {#if grouped}
        <thead><tr><th>Marker</th><th>Count</th><th>Goes on</th></tr></thead>
        <tbody>
          {#each groups as g, i (i)}<tr><td>{g.text}</td><td>{g.count}</td><td>{g.what}</td></tr>{/each}
        </tbody>
      {:else}
        <thead><tr><th>Marker</th><th>What</th><th>Wire</th><th>Colour</th><th>Size (mm²)</th><th>Sheet-col</th></tr></thead>
        <tbody>
          {#each wires as r, i (i)}<tr><td>{r.text}</td><td>{r.what}</td><td>{r.wire}</td><td>{#if r.colour}<span class="cw"><Swatch code={colourCode(r.colour)} /> {r.colour}</span>{/if}</td><td>{r.size}</td><td>{r.where}</td></tr>{/each}
        </tbody>
      {/if}
    </table>
    {#if !grouped && stripMarks.length}
      <!-- Terminal markers (v0.8 E317): a row a strip, its markers in the order they're fitted. -->
      <h4 class="sub">Terminal markers</h4>
      <table class="tmark">
        <thead><tr><th>Strip</th><th>Markers, as fitted</th><th>Count</th></tr></thead>
        <tbody>
          {#each stripMarks as s (s.strip)}
            {#if s.carriers}<tr><td>{s.strip}</td><td>{s.strip}, its own, on {s.on}</td><td>{s.carriers}</td></tr>{/if}
            <tr><td>{s.strip}</td><td>{s.markers.map((m) => m.text).join(", ")}</td><td>{s.markers.length}</td></tr>
          {/each}
        </tbody>
      </table>
    {/if}
  {:else if tab === "points"}
    <table>
      <thead><tr>{#each POINTS_COLS as [, h] (h)}<th>{h}</th>{/each}</tr></thead>
      <tbody>
        {#each points as r, i (i)}
          <tr>{#each POINTS_COLS as [k] (k)}<td>{r[k]}</td>{/each}</tr>
        {:else}
          <tr><td colspan={POINTS_COLS.length} class="hint">No points in Design yet.</td></tr>
        {/each}
      </tbody>
    </table>
  {:else if tab === "io"}
    <table>
      <thead><tr>{#each IO_COLS as [, h] (h)}<th>{h}</th>{/each}</tr></thead>
      <tbody>
        {#each io as r, i (i)}
          <tr>{#each IO_COLS as [k] (k)}<td>{r[k]}</td>{/each}</tr>
        {:else}
          <tr><td colspan="7" class="hint">No controller yet (Design → Controller).</td></tr>
        {/each}
      </tbody>
    </table>
  {:else if tab === "plant"}
    <table>
      <thead><tr>{#each PLANT_COLS as [, h] (h)}<th>{h}</th>{/each}</tr></thead>
      <tbody>
        {#each plantPts as r, i (i)}
          <tr>{#each PLANT_COLS as [k] (k)}<td>{r[k]}</td>{/each}</tr>
        {:else}
          <tr><td colspan="6" class="hint">No plant with points yet.</td></tr>
        {/each}
      </tbody>
    </table>
  {:else if tab === "tests"}
    <table>
      <thead><tr><th>Sheet</th><th>A row for</th><th>Rows</th><th></th></tr></thead>
      <tbody>
        {#each tests as s (s.key)}
          <tr><td>{s.title}</td><td>{s.about}</td><td>{s.rows.length}</td><td><button onclick={() => download(`${base} test sheet ${s.title.toLowerCase()}.csv`, testSheetCsv(editor.project, s))}>Download CSV</button></td></tr>
        {/each}
      </tbody>
    </table>
  {:else if tab === "network"}
    <table>
      <thead><tr>{#each NET_COLS as [, h] (h)}<th>{h}</th>{/each}</tr></thead>
      <tbody>
        {#each networkCsvRows(netSched) as r, i (i)}
          <tr>{#each NET_COLS as [k] (k)}<td>{r[k]}</td>{/each}</tr>
        {:else}
          <tr><td colspan={NET_COLS.length} class="hint">No networks yet.</td></tr>
        {/each}
      </tbody>
    </table>
  {:else if tab === "cut"}
    <!-- The cut list (v0.8 E382): a row a section at a length, then each section's total. -->
    <table>
      <thead><tr><th>Section</th><th>Length, mm</th><th>Qty</th><th>Pieces</th></tr></thead>
      <tbody>
        {#each cut.rows as r, i (i)}
          <tr><td>{r.section}</td><td>{r.length}</td><td>{r.count}</td><td>{pieceNumbers(r.pieces)}</td></tr>
        {:else}
          <tr><td colspan="4" class="hint">Nothing cut to length on a layout yet.</td></tr>
        {/each}
        {#each cut.totals as t (t.section)}
          <tr><td><b>Total {t.section}</b></td><td><b>{t.length}</b></td><td></td><td></td></tr>
        {/each}
      </tbody>
    </table>
  {:else if tab === "labels"}
    <table>
      <thead><tr>{#each LABEL_COLS as [, h] (h)}<th>{h}</th>{/each}</tr></thead>
      <tbody>
        {#each labels as r (r.id)}
          <tr>{#each LABEL_COLS as [k] (k)}<td>{r[k]}</td>{/each}</tr>
        {:else}
          <tr><td colspan="4" class="hint">No device with a tag laid out on the panel yet.</td></tr>
        {/each}
      </tbody>
    </table>
  {:else if tab === "bom"}
    <table>
      <thead><tr><th>Surface</th><th>Item</th><th>Maker</th><th>Part number</th><th>Qty</th><th>Unit</th><th>Tags</th></tr></thead>
      <tbody>
        {#each bom as r, i (i)}
          <tr><td>{r.sheet}</td><td>{r.item}</td><td>{r.maker}</td><td>{r.part}</td><td>{r.quantity}</td><td>{r.unit}</td><td>{r.tags}</td></tr>
        {:else}
          <tr><td colspan="7" class="hint">Nothing laid out on the panel yet.</td></tr>
        {/each}
      </tbody>
    </table>
  {:else}
    <table class="cables">
      <thead><tr><th>Plant</th><th>Description</th><th>Cable</th><th>Cores</th></tr></thead>
      {#each cables as c, i (i)}
        <tbody>
          <tr class="cable"><td>{c.plant}</td><td>{c.description}</td><td>{c.cable}</td><td>{c.cores.length}</td></tr>
          <tr class="sub"><td></td><td colspan="3">
            <table>
              <thead><tr><th>Core</th><th>Plant terminal</th><th>Panel end</th><th>Wire</th><th>Size (mm²)</th></tr></thead>
              <tbody>
                {#each c.cores as k, j (j)}<tr><td>{k.core}</td><td>{k.plantTerminal}</td><td>{k.panelEnd}</td><td>{k.wire}</td><td>{k.size}</td></tr>{/each}
              </tbody>
            </table>
          </td></tr>
        </tbody>
      {:else}
        <tbody><tr><td colspan="4" class="hint">No field plant wired yet.</td></tr></tbody>
      {/each}
    </table>
    <!-- Cables named on wires and screens (v0.6 E48): patch leads and bus cables. -->
    {#if named.length}
      <div class="tabs second">
        <h3>Patch leads and bus cables</h3>
        <span class="grow"></span>
        <button onclick={() => download(`${base} named cables.csv`, toCsv(namedCableCsvRows(named), NAMED_CABLE_COLS))}>Download CSV</button>
      </div>
      <table class="cables">
        <thead><tr><th>Cable</th><th>Sheet-col</th><th>Cores</th></tr></thead>
        {#each named as c, i (i)}
          <tbody>
            <tr class="cable"><td>{c.cable}</td><td>{c.where}</td><td>{c.cores.length}</td></tr>
            <tr class="sub"><td colspan="3">
              <table>
                <thead><tr><th>Core</th><th>From</th><th>To</th><th>Wire</th><th>Size (mm²)</th></tr></thead>
                <tbody>
                  {#each c.cores as k, j (j)}<tr><td>{k.core}</td><td>{k.from}</td><td>{k.to}</td><td>{k.wire}</td><td>{k.size}</td></tr>{/each}
                </tbody>
              </table>
            </td></tr>
          </tbody>
        {/each}
      </table>
    {/if}
  {/if}
  </div>
</div>
</Modal>

<style>
  /* A list and a page (v0.9 E332), as the Supplies window: the list stays in sight while the page scrolls. */
  .sview {
    display: grid;
    grid-template-columns: 280px minmax(0, 1fr);
    gap: 12px;
    align-items: start;
  }
  .sview.shut {
    grid-template-columns: auto minmax(0, 1fr);
  }
  .slist {
    position: sticky;
    top: 0;
    max-height: calc(100vh - 170px);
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
  .pt-srow .n {
    font-size: 12px;
    color: var(--text-2);
  }
  /* Folded away: the sheet browser's tab, at the window's left (v0.9 E332). */
  .stab {
    position: sticky;
    top: 0;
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
  .spage {
    min-width: 0;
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
  h4.sub {
    margin: 14px 0 6px;
    font-size: 12px;
  }
  table.tmark th,
  table.tmark td {
    padding: 2px 10px 2px 0;
    vertical-align: top;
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
  .cables tr.cable td {
    font-weight: 600;
    border-bottom: none;
    padding-top: 6px;
  }
  .cables tr.sub > td {
    padding-bottom: 6px;
  }
  .cables tr.sub table {
    font-size: 12px;
  }
  .check {
    display: flex;
    align-items: center;
    gap: 4px;
    font-size: 13px;
  }
  table {
    width: 100%;
    border-collapse: collapse;
    font-size: 13px;
  }
  th {
    text-align: left;
    font-weight: normal;
    color: var(--text-2);
    border-bottom: 1px solid var(--line);
  }
  td {
    border-bottom: 1px solid var(--line);
    padding: 2px 4px 2px 0;
  }
  .hint {
    font-size: 12px;
    color: var(--text-3);
    margin: 0 0 8px;
  }
</style>
