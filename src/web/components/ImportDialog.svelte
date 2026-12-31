<script lang="ts">
  /**
   * *Import / Export* (v0.9 E300; as Equipment is since E767, ruled 30 Dec 2026, 16:11: "export what's here - from under the
   * import button. confusing", "the template should match the GRID layout"): a window of its own, opened from Design's bar.
   * One page (16:38): a file dropped, chosen or pasted, an Excel workbook or a CSV, and the exports under it, a project with
   * nothing in it giving the template. What a file is, equipment or networks, is worked out and said, to change. A sheet in
   * the grid's own columns, as an export is, goes straight to the review; a list laid out its own way has its columns and values matched
   * first (v0.9 E423), afresh for each file. Networks are the same (E792): one sheet, their table's own columns. The review (v0.9 E422) shows every row against the project, on the grid: what's
   * ticked is taken, as one undo. A network sheet (v0.9 E340) is known by its *Network* column and no point's.
   */
  import { netReviewChoices, networkLayout, networkSheet, networkSheetRows, networkTemplate, reviewNetwork, takeNetwork, type NetLine, type NetReviewRow } from "../../core/netsheet";
  import { NET_COLS } from "../../core/nettable";
  import { asCsv, csvRows, equipmentRows, equipmentSheet, equipmentTemplate, layoutOf, linesOfMatched, reviewSheet, SHEET_COLS, takeSheet, type SheetLine, type SheetRow } from "../../core/gridsheet";
  import { isXlsx, readXlsx, writeXlsx } from "../../core/xlsx";
  import { MFIELDS, annotate, matchFile, matchSummary, matchedRows, signalAsRead, valueCounts, type Matching, type MField } from "../../core/importmatch";
  import { decisionOf, reviewSummary, type Decision, type RowKind } from "../../core/review";
  import { gridPlant, optionsOf, parseTsv, rowsOfPlant, type PCol } from "../../core/plantgrid";
  import type { Editor } from "../editor.svelte";
  import { deviceLibrary } from "../devices.svelte";
  import type { GCell, GChoices, GCol, GGroup, GRow } from "../gridtypes";
  import Icon from "./Icon.svelte";
  import Modal from "./Modal.svelte";
  import ReviewTable, { type RvRow } from "./ReviewTable.svelte";
  import ShortGrid from "./ShortGrid.svelte";

  let { editor, onclose }: { editor: Editor; onclose: () => void } = $props();

  let fileName = $state("");
  let wrongFile = $state("");
  /** The file's rows, and what they are. */
  let cells: string[][] = $state.raw([]);
  let step = $state<"file" | "columns" | "review">("file");
  let layout = $state<"grid" | "network" | "other">("grid");
  let lines: SheetLine[] = $state.raw([]);
  let netLines: NetLine[] = $state.raw([]);
  let note = $state({ examples: 0, not: [] as string[], carried: 0 });
  const networks = $derived(layout === "network");
  let m: Matching | null = $state(null);
  /** The review's state (E422): each row's edits, whether it's taken, the renames taken as new. */
  let edits: Record<string, Record<string, string>> = $state({});
  let decided: Record<string, Decision> = $state({});
  let asNew = $state(new Set<string>());
  const snap = () => $state.snapshot(editor.project) as typeof editor.project;
  const useLib = $derived(editor.project.useDeviceLibrary !== false);
  $effect(() => {
    if (useLib) void deviceLibrary.load();
  });
  const library = $derived(useLib && deviceLibrary.loaded ? deviceLibrary.list : []);
  const read = $derived(m && step === "columns" ? matchedRows(snap(), m) : null);
  const review = $derived(step === "review" && !networks ? reviewSheet(snap(), lines, { edits: edits as Record<string, Partial<Record<PCol, string>>>, asNew, whole: true, library }) : undefined);
  const netReview = $derived(step === "review" && networks ? reviewNetwork(snap(), netLines, { edits, whole: true, library }) : undefined);
  const rows = $derived((review?.rows ?? netReview?.rows ?? []) as RvRow[]);
  const decide = (r: { id: string; kind: RowKind }) => decisionOf(r, decided);
  const summary = $derived(reviewSummary(rows as { id: string; kind: RowKind }[], decide));

  function download(name: string, data: Uint8Array | string) {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([data as BlobPart], { type: typeof data === "string" ? "text/csv" : "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }));
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 10_000);
  }
  /** The file's name for an export: the project's, then what it holds. */
  const base = $derived(editor.fileName || editor.project.id);
  const plantRows = $derived(step === "file" ? gridPlant(editor.project).flatMap(rowsOfPlant).length : 0);
  const nets = $derived(editor.project.networks?.length ?? 0);

  async function chooseFile(f: File | undefined | null) {
    if (!f) return;
    wrongFile = "";
    try {
      const b = new Uint8Array(await f.arrayBuffer());
      if (/\.xls$/i.test(f.name) && !isXlsx(b)) throw new Error("An old Excel file (.xls): save it as an .xlsx workbook and choose that");
      open(f.name, isXlsx(b) ? readXlsx(b) : csvRows(b));
    } catch (e) {
      wrongFile = `${f.name} can't be read: ${(e as Error).message}`;
    }
  }
  function open(name: string, all: string[][]) {
    if (!all.some((r) => r.some((c) => c.trim()))) return void (wrongFile = `${name} has nothing in it`);
    wrongFile = "";
    fileName = name;
    cells = all;
    edits = {};
    decided = {};
    asNew = new Set();
    m = null;
    const l = layoutOf(all);
    layout = l.kind;
    if (l.kind === "grid") {
      lines = l.lines;
      note = { examples: l.examples, not: l.not, carried: l.carried };
      step = "review";
    } else if (l.kind === "network") {
      netLines = l.lines;
      note = { examples: l.examples, not: l.not, carried: 0 };
      step = "review";
    } else match();
  }
  /** Its columns matched by hand: a list laid out its own way, or a sheet whose headings aren't what they seem. */
  function match() {
    m = matchFile(snap(), asCsv(cells).replace(/^\ufeff/, ""));
    layout = "other";
    step = "columns";
  }
  /** What it's taken for, changed by hand: a sheet with both, or one whose headings don't say. */
  function asNetwork() {
    const l = networkLayout(cells);
    if (!l) return void editor.flash("It has no Network column with a Type, a Name or what each is plugged into: Export networks gives the columns it takes");
    edits = {};
    decided = {};
    m = null;
    layout = "network";
    netLines = l.lines;
    note = { examples: l.examples, not: l.not, carried: 0 };
    step = "review";
  }
  function asEquipment() {
    edits = {};
    decided = {};
    const l = layoutOf(cells);
    if (l.kind !== "grid") return match();
    layout = "grid";
    lines = l.lines;
    note = { examples: l.examples, not: l.not, carried: l.carried };
    step = "review";
  }
  function matched() {
    if (!read) return;
    lines = linesOfMatched(read.rows);
    note = { examples: 0, not: [], carried: 0 };
    step = "review";
  }
  function paste(e: ClipboardEvent) {
    if (step !== "file") return;
    const t = e.clipboardData?.getData("text/plain") ?? "";
    if (!t.trim()) return;
    e.preventDefault();
    open("Pasted rows", parseTsv(t));
  }
  let over = $state(false);
  function drop(e: DragEvent) {
    e.preventDefault();
    over = false;
    void chooseFile(e.dataTransfer?.files?.[0]);
  }
  function setField(i: number, f: MField) {
    if (!m) return;
    const cols = m.cols.map((c) => (c.index === i ? { ...c, field: f } : f && c.field === f ? { ...c, field: "" as MField } : c));
    const next = { ...m, cols };
    annotate(snap(), next);
    m = next;
  }
  function answer(k: number, v: string) {
    if (!m) return;
    m = { ...m, values: m.values.map((x, i) => (i === k ? { ...x, answer: v } : x)) };
  }
  function setSplit(how: "after" | "char" | "whole", char = ":") {
    if (!m) return;
    const next = { ...m, split: how === "char" ? { how, char } : { how } } as Matching;
    annotate(snap(), next);
    m = next;
  }
  function onedit(sets: { id: string; col: string; value: string }[]) {
    const next = { ...edits };
    for (const s of sets) next[s.id] = { ...(next[s.id] ?? {}), [s.col]: s.value };
    edits = next;
  }
  function choices(r: RvRow, col: string) {
    if (networks) return netReviewChoices(netReview, r.id, col);
    const at = (r as unknown as SheetRow).at;
    if (!review || !at) return undefined;
    const list = optionsOf(review.after, at, col as PCol).map((t) => ({ text: t, says: t === "" ? "none" : "" }));
    return list.length ? { list } : undefined;
  }
  function take() {
    const ds = $state.snapshot(decided) as Record<string, Decision>;
    const said = summary.said.replace(/ · one undo$/, "").replace(/^Takes /, "");
    if (networks) {
      const [nrs, raw, es, nlib] = [(netReview?.rows ?? []) as NetReviewRow[], netLines, $state.snapshot(edits) as Record<string, Record<string, string>>, $state.snapshot(library) as typeof library];
      if (!editor.apply((p) => takeNetwork(p, nrs, raw, es, (r) => decisionOf(r, ds) === "take", nlib))) return;
      editor.flash(`Imported: ${said}. Undo puts it all back.`);
      editor.designView = "network";
      onclose();
      return;
    }
    const rs = review?.rows ?? [];
    const lib = $state.snapshot(library) as typeof library;
    const before = new Set(editor.project.plant.map((p) => p.id));
    if (!editor.apply((p) => takeSheet(p, rs, (r) => decisionOf(r, ds) === "take", lib))) return;
    const ids = editor.project.plant.filter((p) => !before.has(p.id)).map((p) => p.id);
    // What's imported is picked, its systems open.
    editor.newPlant = null;
    if (ids.length) {
      editor.designPick = { plant: ids };
      const systems = new Set(editor.project.plant.filter((p) => ids.includes(p.id)).map((p) => p.system ?? ""));
      editor.designOpened = [...new Set([...editor.designOpened, ...systems])];
    }
    editor.flash(`Imported: ${said}. Undo puts it all back.`);
    onclose();
  }
  // --- The matching step on the grid (v0.9 E819): its columns, its values, its first rows ------------------------------
  const COL_COLS: GCol[] = [{ key: "heading", label: "In the file", w: 130 }, { key: "first", label: "Its first rows", w: 180 }, { key: "field", label: "Ferrule's", w: 110, least: 96, drop: true }, { key: "note", label: "Note", w: 180 }];
  /** A field by its label, as it's picked or typed; *Not taken*, or nothing, is none. */
  const NOT_TAKEN = "Not taken";
  const fieldSaid = (f: MField) => (f ? MFIELDS.find((x) => x.value === f)!.label : NOT_TAKEN);
  const fieldOf = (v: string): MField | undefined => (!v.trim() || v.trim().toLowerCase() === NOT_TAKEN.toLowerCase() ? "" : MFIELDS.find((x) => x.value && x.label.toLowerCase() === v.trim().toLowerCase())?.value);
  const toMatch = (note: string) => /to match/.test(note);
  const colRows = $derived.by((): GGroup[] => [
    {
      key: "cols",
      rows: (m?.cols ?? []).map((c): GRow => ({
        id: String(c.index),
        cells: {
          heading: { text: c.heading || `Column ${c.index + 1}`, strong: true },
          first: { text: c.first.filter(Boolean).join(" · "), grey: true },
          field: { text: fieldSaid(c.field), faint: !c.field, editValue: c.field ? fieldSaid(c.field) : "" },
          note: { text: c.field || c.note !== "not taken" ? c.note : "", ...(toMatch(c.note) ? { dot: { level: "todo", title: c.note } } : {}) },
        },
      })),
    },
  ]);
  const colChoices = (_row: GRow, c: string): GChoices | undefined =>
    c === "field" ? { strict: true, list: [{ text: NOT_TAKEN, says: "the column's left out" }, ...MFIELDS.filter((f) => f.value).map((f) => ({ text: f.label, says: m?.cols.some((x) => x.field === f.value) ? `now ${m!.cols.find((x) => x.field === f.value)!.heading}` : "" }))] } : undefined;
  function setCols(sets: { row: GRow; col: string; value: string }[]) {
    for (const x of sets) {
      if (x.col !== "field") continue;
      const f = fieldOf(x.value);
      if (f === undefined) editor.flash(`Ferrule has no ${x.value.trim()} to put it in: pick one of its columns`, undefined, { tone: "warning" });
      else setField(Number(x.row.id), f);
    }
  }
  const VALUE_COLS: GCol[] = [{ key: "text", label: "In the file", w: 130 }, { key: "with", label: "With", w: 120 }, { key: "as", label: "Read as", w: 150, least: 110, drop: true }, { key: "note", label: "Note", w: 200 }];
  const valueRows = $derived.by((): GGroup[] => [
    {
      key: "values",
      rows: (m?.values ?? []).map((v, k): GRow => {
        const said = v.ask ? (v.answer ?? v.signal ?? "") : [v.type, v.signal].filter(Boolean).join(" · ");
        const asks = !!v.ask && !v.answer;
        const as: GCell = { text: said, editValue: said, ...(said ? {} : { ghost: "pick one" }), ...(asks ? { dot: { level: "todo", title: v.ask! } } : {}) };
        return { id: String(k), cells: { text: { text: v.text, strong: true }, with: { text: v.with ?? "", grey: true }, as, note: { text: asks ? v.ask! : v.with ? `for every ${v.with} with it in this file` : "" } } };
      }),
    },
  ]);
  const asked = (row: GRow) => !!m?.values[Number(row.id)]?.ask;
  const valueChoices = (row: GRow, c: string): GChoices | undefined => (c === "as" && asked(row) ? { strict: true, list: (m!.values[Number(row.id)]!.options ?? []).map((o) => ({ text: o, says: !m!.values[Number(row.id)]!.answer && o === m!.values[Number(row.id)]!.signal ? "likeliest" : "" })) } : undefined);
  function setValues(sets: { row: GRow; col: string; value: string }[]) {
    for (const x of sets) {
      const v = m?.values[Number(x.row.id)];
      const to = v?.options?.find((o) => o.toLowerCase() === x.value.trim().toLowerCase());
      if (x.col === "as" && to) answer(Number(x.row.id), to);
    }
  }
  const FIRST_COLS: GCol[] = [{ key: "tag", label: "Tag", w: 90 }, { key: "description", label: "Description", w: 150 }, { key: "point", label: "Point", w: 100 }, { key: "type", label: "IO type", w: 62 }, { key: "signal", label: "Signal", w: 100 }, { key: "channel", label: "Channel", w: 80 }];
  const firstCells = $derived.by((): GGroup[] => [
    {
      key: "first",
      rows: firstRows.map((r, i): GRow => {
        const type = r.cells.type ?? "";
        return { id: String(i), cells: { tag: { text: r.cells.tag ?? "", strong: true }, description: { text: r.cells.description ?? "" }, point: { text: r.cells.point ?? "" }, type: { text: type, ...(type ? { badge: type } : {}) }, signal: { text: m ? signalAsRead(m, r.cells) : "" }, channel: { text: r.cells.channel ?? "" } } };
      }),
    },
  ]);
  const cols = $derived(networks ? NET_COLS : SHEET_COLS);
  const firstRows = $derived(read ? linesOfMatched(read.rows.slice(0, 4)) : []);
  const counts = $derived(m ? valueCounts(m) : { matched: 0, toAnswer: 0 });
  const what = $derived(step === "file" ? "" : networks ? `Network's own columns, ${netLines.length} rows` : layout === "grid" ? `Equipment's own columns, ${lines.length} rows` : read ? `${read.rows.length} rows` : `${lines.length} rows`);
</script>

<svelte:window onpaste={paste} />

<Modal title="Import / Export" store="design-import" width={1240} {onclose}>
  <div class="body">
    {#if step !== "file"}
      <div class="top">
        <span class="fname"><strong>{fileName}</strong> · {what}</span>
        <label class="into">Into
          <select value={networks ? "network" : "equipment"} title="What Ferrule takes it for: change it if that's wrong" onchange={(e) => (e.currentTarget.value === "network" ? asNetwork() : asEquipment())}>
            <option value="equipment">Equipment</option>
            <option value="network">Network</option>
          </select>
        </label>
        <span class="grow"></span>
        {#if step === "review" && note.not.length}<span class="said">Not taken: {note.not.join(", ")}</span>{/if}
        {#if step === "review" && !networks}<button class="small" onclick={match}>Match its columns…</button>{/if}
      </div>
    {/if}
    {#if step === "file"}
      <label class="drop" class:over ondragover={(e) => (e.preventDefault(), (over = true))} ondragleave={() => (over = false)} ondrop={drop}>
        <Icon name="project" size={22} />
        <span><strong>Import: drop a file here, or choose one…</strong><span class="sub">An Excel workbook or a CSV, of equipment or of networks. Or copy rows in a spreadsheet and press Ctrl+V.</span></span>
        <input type="file" accept=".xlsx,.xlsm,.csv,.txt,text/csv" onchange={(e) => (void chooseFile(e.currentTarget.files?.[0]), (e.currentTarget.value = ""))} />
      </label>
      {#if wrongFile}<p class="err">{wrongFile}</p>{/if}
      <div class="ex">
        <div class="xrow">
          <Icon name="table" size={16} />
          <span><strong>Export equipment</strong><span class="sub">{plantRows ? `${plantRows} rows, in the grid's columns. Change it and it imports straight back` : "Nothing in it yet: you get its columns, three examples and what each one takes, to fill in"}</span></span>
          <button onclick={() => download(`${base} equipment.xlsx`, writeXlsx(plantRows ? [equipmentSheet(editor.project)] : equipmentTemplate()))}>Excel</button>
          <button onclick={() => download(`${base} equipment.csv`, asCsv(plantRows ? equipmentRows(editor.project) : equipmentTemplate()[0]!.rows))}>CSV</button>
        </div>
        <div class="xrow">
          <Icon name="network" size={16} />
          <span><strong>Export networks</strong><span class="sub">{nets ? `${nets} network${nets === 1 ? "" : "s"} and what's on ${nets === 1 ? "it" : "them"}, in the grid's columns. Change it and it imports straight back` : "None yet: you get its columns, examples and what each one takes, to fill in"}</span></span>
          <button onclick={() => download(`${base} network.xlsx`, writeXlsx(nets ? [networkSheet(editor.project)] : networkTemplate()))}>Excel</button>
          <button onclick={() => download(`${base} network.csv`, asCsv(nets ? networkSheetRows(editor.project) : networkTemplate()[0]!.rows))}>CSV</button>
        </div>
      </div>
      <p class="hint">Rows are matched by their tags, and reviewed before anything goes in. An empty cell leaves what's there.</p>
    {:else if step === "columns" && m}
      <!-- Its columns and values (v0.9 E423): suggested, each changeable; matched afresh for this file. -->
      <div class="two-col">
        <div class="left">
          <h4>Its columns, to Ferrule's <span class="sub">suggested from their headings: check each</span></h4>
          <ShortGrid groups={colRows} cols={COL_COLS} label="Its columns" store="import.cols" editable={(_row, c) => c === "field"} choices={colChoices} onset={setCols} flash={(w) => editor.flash(w)} />
          {#if m.values.length}
            <h4>Its values, to Ferrule's words <span class="sub">only those that aren't Ferrule's already</span></h4>
            <ShortGrid groups={valueRows} cols={VALUE_COLS} label="Its values" store="import.values" editable={(row, c) => c === "as" && asked(row)} choices={valueChoices} onset={setValues} flash={(w) => editor.flash(w)} />
          {/if}
        </div>
        <div class="right">
          <h4>Its first rows, as Ferrule will read them</h4>
          {#if firstRows.length}<ShortGrid readonly groups={firstCells} cols={FIRST_COLS} label="Its first rows" store="import.first" flash={(w) => editor.flash(w)} />{:else}<p class="hint">No rows read: pick its Tag column.</p>{/if}
          <p class="hint">A heading it doesn't know is offered every field and <em>Not taken</em>. A value it doesn't know is asked once, here, for every row that has it. The rows aren't taken yet: <em>Review</em> shows each as an add, change, rename or problem first.</p>
          {#if read}
            <h4>Its rows</h4>
            <ul class="notes">
              <li>✓ Headings found on row {read.note.headRow}{read.note.title ? `; the ${read.note.title === 1 ? "row" : `${read.note.title} rows`} above them the list's title, not taken` : ""}</li>
              {#if read.note.sections.length}<li>✓ {read.note.sections.length} row{read.note.sections.length === 1 ? "" : "s"} with nothing in its tag {read.note.sections.length === 1 ? "is a section title" : "are its section titles"} ({read.note.sections.slice(0, 3).join(", ")}{read.note.sections.length > 3 ? ", …" : ""}): not taken</li>{/if}
              {#if read.note.carried}<li>✓ A plant's later rows with their tag left empty take the row above's, as a points list often has them ({read.note.carried})</li>{/if}
              {#if read.note.tbc}<li class="warn">! {read.note.tbc} row{read.note.tbc === 1 ? "" : "s"} whose address is <em>tbc</em>: taken with no channel, for <em>Suggest</em></li>{/if}
            </ul>
            <h4>A column that holds two things</h4>
            <p class="hint"><em>Point</em> holding the plant's words and the point's (<em>Supply Fan Enable</em>): the point is what comes after the plant's description. Where that doesn't work, split it by a character, or take it whole as the point's name.</p>
            <div class="split">
              <label><input type="radio" name="split" checked={m.split.how === "after"} onchange={() => setSplit("after")} /> After the plant's description</label>
              <label><input type="radio" name="split" checked={m.split.how === "char"} onchange={() => setSplit("char", "char" in m!.split ? m!.split.char : ":")} /> Split by <input class="ch" maxlength="1" value={"char" in m.split ? m.split.char : ":"} oninput={(e) => setSplit("char", e.currentTarget.value || ":")} /></label>
              <label><input type="radio" name="split" checked={m.split.how === "whole"} onchange={() => setSplit("whole")} /> Taken whole</label>
            </div>
          {/if}
        </div>
      </div>
    {:else if step === "review"}
      <div class="rbox">
        <ReviewTable
          {rows}
          {cols}
          {decide}
          store={networks ? "review.network" : "review.equipment"}
          examples={note.examples}
          {choices}
          ondecide={(ids, d) => (decided = { ...decided, ...Object.fromEntries(ids.map((id) => [id, d])) })}
          {onedit}
          onnew={(id) => {
            const r = rows.find((x) => x.id === id);
            if (r) asNew = new Set([...asNew, r.cells.tag ?? ""]);
          }}
        />
      </div>
    {/if}
  </div>
  <div class="foot">
    {#if step === "columns" && m}
      <span class="said">{matchSummary(m).replace(/, (\d+) to answer$/, "")}{#if counts.toAnswer}<span class="warnt">, {counts.toAnswer} to answer</span>{/if}</span>
      <span class="grow"></span>
      <button onclick={() => (step = "file")}>Back</button>
      <button class="primary" disabled={!read?.rows.length} onclick={matched}>Review the {read?.rows.length ?? 0} rows</button>
    {:else if step === "review"}
      <span class="said">{summary.said}</span>
      <span class="grow"></span>
      <button onclick={() => (step = layout === "other" ? "columns" : "file")}>Back</button>
      <button class="primary" disabled={!summary.taking} title={summary.taking ? summary.said : "Nothing to take"} onclick={take}>Take {summary.taking} row{summary.taking === 1 ? "" : "s"}</button>
    {:else}
      <span class="grow"></span>
      <button onclick={onclose}>Close</button>
    {/if}
  </div>
</Modal>

<style>
  .body {
    display: flex;
    flex-direction: column;
    gap: 12px;
    padding: 12px 16px;
    min-width: 0;
    min-height: 240px;
    flex: 1;
  }
  .top {
    display: flex;
    align-items: center;
    gap: 12px;
    font-size: 12px;
  }
  .fname {
    color: var(--text-2);
    font-size: 13px;
  }
  .into {
    display: flex;
    align-items: center;
    gap: 6px;
    color: var(--text-2);
  }
  .drop {
    display: flex;
    align-items: center;
    gap: 14px;
    padding: 26px 22px;
    border: 1px dashed var(--line-strong);
    border-radius: 6px;
    background: var(--panel);
    cursor: pointer;
    font-size: 13px;
    color: var(--accent);
  }
  .drop:hover,
  .drop.over {
    border-color: var(--accent);
    background: var(--picked);
  }
  .drop span strong {
    color: var(--text);
  }
  .drop input {
    display: none;
  }
  .drop > span,
  .xrow > span {
    display: flex;
    flex-direction: column;
    gap: 2px;
    flex: 1;
  }
  .sub,
  h4 .sub {
    font-size: 12px;
    color: var(--text-2);
    font-weight: 400;
  }
  .ex {
    border: 1px solid var(--line);
    border-radius: 6px;
  }
  .xrow {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 10px 14px;
    font-size: 13px;
    color: var(--text);
  }
  .xrow + .xrow {
    border-top: 1px solid var(--line);
  }
  .xrow button {
    min-width: 64px;
  }
  .rbox {
    display: flex;
    flex: 1 1 min(560px, 58vh);
    min-width: 0;
    min-height: min(300px, 40vh);
  }
  /* Its columns and values (v0.9 E423): the matching at the left, the rows as they'll be read at the right. */
  .two-col {
    display: grid;
    grid-template-columns: minmax(0, 1.15fr) minmax(0, 1fr);
    gap: 16px;
    min-height: 0;
    max-height: min(600px, calc(100vh - 260px));
    overflow: auto;
  }
  .left {
    min-width: 0;
    overflow-x: auto;
    border-right: 1px solid var(--line);
    padding-right: 16px;
  }
  .right {
    min-width: 0;
    overflow-x: auto;
  }
  h4 {
    display: flex;
    align-items: baseline;
    gap: 8px;
    margin: 6px 0;
    font-size: 13px;
  }
  li.warn,
  .warnt {
    color: var(--warn);
  }
  ul.notes {
    margin: 0;
    padding-left: 4px;
    list-style: none;
    font-size: 12px;
    display: flex;
    flex-direction: column;
    gap: 3px;
  }
  .split {
    display: flex;
    flex-wrap: wrap;
    gap: 14px;
    font-size: 12px;
  }
  .split label {
    display: flex;
    align-items: center;
    gap: 5px;
  }
  input.ch {
    width: 2.2em;
    text-align: center;
  }
  .said {
    font-size: 12px;
    color: var(--text-2);
  }
  .hint {
    font-size: 12px;
    color: var(--text-3);
    margin: 0;
  }
  .err {
    font-size: 12px;
    color: var(--error);
    margin: 0;
  }
  .foot {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 10px 16px;
    border-top: 1px solid var(--line);
  }
  .grow {
    flex: 1;
  }
  .primary {
    background: var(--fill);
    border-color: var(--fill);
    color: var(--on-fill);
  }
</style>
