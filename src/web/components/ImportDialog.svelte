<script lang="ts">
  /**
   * *Import* (v0.9 E300): a window of its own, opened by *Import…* on Design's bar (and from *New plant*'s *Start from*).
   * Its first screen offers three things side by side: *Choose a file…*, *Get the template* and *Export what's here*.
   * Then **its columns and values** (v0.9 E423, N1's board 6): the file's headings found, each column suggested to
   * Ferrule's field from its heading, to check and change; its values that aren't Ferrule's words, an unclear one asked;
   * its first rows as Ferrule will read them; its rows' notes; a column holding two things. Matched afresh for each file.
   * Then **the review** (v0.9 E422, board 4): every row against the project, Take, Keep or Skip, its cells edited in place,
   * taken as one undo. A network sheet (v0.9 E340), known by its *Network* column, goes straight to the review.
   */
  import { fileHeadings, pointsExport, pointsTemplate } from "../../core/importpoints";
  import { isNetworkSheet, networksExport, networksTemplate, readNetworkFile } from "../../core/importnetworks";
  import { MFIELDS, annotate, matchFile, matchSummary, matchedRows, valueCounts, type Matching, type MField } from "../../core/importmatch";
  import { REVIEW_COLS, applyReview, decisionOf, reviewRows, reviewSummary, type Decision, type RCol, type RowKind } from "../../core/review";
  import { NET_REVIEW_COLS, applyNetReview, netReviewRows, type NetRCol } from "../../core/netreview";
  import { ROLE_WORD_LIST } from "../../core/points";
  import type { Editor } from "../editor.svelte";
  import Icon from "./Icon.svelte";
  import Modal from "./Modal.svelte";
  import ReviewTable from "./ReviewTable.svelte";

  let { editor, onclose }: { editor: Editor; onclose: () => void } = $props();

  let fileName = $state("");
  let text = $state("");
  let heads: string[] = $state([]);
  let step = $state<"file" | "columns" | "review">("file");
  /** A network sheet (v0.9 E340): known by its *Network* column; its columns are found by name. */
  const networks = $derived(isNetworkSheet(heads));
  let m: Matching | null = $state(null);
  /** The review's state (E422): each row's edits, its own decision, each kind's to start, the renames taken as new. */
  let edits: Record<string, Record<string, string>> = $state({});
  let decided: Record<string, Decision> = $state({});
  let start: Partial<Record<RowKind, Decision>> = $state({});
  let asNew = $state(new Set<string>());
  const snap = () => $state.snapshot(editor.project) as typeof editor.project;
  const netRead = $derived.by(() => {
    if (!text || !networks) return undefined;
    try {
      return readNetworkFile(text);
    } catch (e) {
      return { error: (e as Error).message };
    }
  });
  const read = $derived(m && !networks ? matchedRows(snap(), m) : null);
  const rows = $derived.by(() => {
    if (step !== "review") return [];
    if (networks) return netRead && !("error" in netRead) ? netReviewRows(snap(), netRead, edits as Record<string, Partial<Record<NetRCol, string>>>) : [];
    return read ? reviewRows(snap(), read.rows, { edits: edits as Record<string, Partial<Record<RCol, string>>>, asNew, whole: true }) : [];
  });
  const decide = (r: { id: string; kind: RowKind }) => decisionOf(r as never, decided, start);
  const summary = $derived(reviewSummary(rows as never, decide as never));

  function download(name: string, csv: string) {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 10_000);
  }
  /** The file's name for an export: the project's, then what it holds. */
  const base = $derived(editor.fileName || editor.project.id);
  async function chooseFile(f: File | undefined) {
    if (!f) return;
    fileName = f.name;
    text = await f.text();
    heads = fileHeadings(text);
    edits = {};
    decided = {};
    start = {};
    asNew = new Set();
    if (isNetworkSheet(heads)) {
      m = null;
      step = "review";
    } else {
      m = matchFile(snap(), text);
      step = "columns";
    }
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
  function edit(id: string, col: string, value: string) {
    edits = { ...edits, [id]: { ...(edits[id] ?? {}), [col]: value } };
  }
  function take() {
    const ds = $state.snapshot(decided) as Record<string, Decision>;
    const st = $state.snapshot(start) as Partial<Record<RowKind, Decision>>;
    if (networks) {
      if (!netRead || "error" in netRead) return;
      const r = netRead;
      const e = $state.snapshot(edits) as Record<string, Partial<Record<NetRCol, string>>>;
      const byId = new Map(rows.map((x) => [x.id, x]));
      if (!editor.apply((p) => void applyNetReview(p, r, e, (id) => decisionOf(byId.get(id) as never, ds, st)))) return;
      editor.flash(`Imported: ${summary.said.replace(/ · one undo$/, "")}. Undo puts it all back.`);
      editor.designView = "network";
      onclose();
      return;
    }
    const rs = $state.snapshot(rows) as never;
    const before = new Set(editor.project.plant.map((p) => p.id));
    if (!editor.apply((p) => void applyReview(p, rs, (r) => decisionOf(r, ds, st)))) return;
    const ids = editor.project.plant.filter((p) => !before.has(p.id)).map((p) => p.id);
    // What's imported is picked, its systems open; a New plant being set up ends, one made kept (DE-113).
    editor.newPlant = null;
    if (ids.length) {
      editor.designPick = { plant: ids };
      const systems = new Set(editor.project.plant.filter((p) => ids.includes(p.id)).map((p) => p.system ?? ""));
      editor.designOpened = [...new Set([...editor.designOpened, ...systems])];
    }
    editor.flash(`Imported: ${summary.said.replace(/ · one undo$/, "")}. Undo puts it all back.`);
    onclose();
  }
  const cols = $derived(
    networks
      ? NET_REVIEW_COLS.map(([k, label]) => ({ key: k, label, edit: true, narrow: k === "kind" }))
      : REVIEW_COLS.filter(([k]) => k !== "form").map(([k, label]) => ({ key: k, label: k === "type" ? "IO" : label, edit: true, narrow: k === "type" })),
  );
  const firstRows = $derived(read ? read.rows.slice(0, 4) : []);
  const counts = $derived(m ? valueCounts(m) : { matched: 0, toAnswer: 0 });
</script>

<Modal title="Import" store="design-import" width={1240} {onclose}>
  <div class="body">
    <div class="isteps">
      {#if fileName}<span class="fname">{fileName}{read ? ` · a points sheet · ${read.rows.length} rows` : networks ? " · a network sheet" : ""}</span>{/if}
      <span class="grow"></span>
      <span class:on={step === "file"}>1 File</span><span class:on={step === "columns"}>2 Columns and values</span><span class:on={step === "review"}>3 Review</span>
    </div>
    {#if step === "file"}
      <div class="cards">
        <label class="card">
          <span class="ic"><Icon name="project" size={16} /></span>
          <span><strong>Choose a file…</strong><span class="sub">A CSV of plant and points, laid out any way: its columns are matched next</span></span>
          <input type="file" accept=".csv,text/csv" onchange={(e) => chooseFile(e.currentTarget.files?.[0])} />
        </label>
        <div class="card">
          <span class="ic"><Icon name="table" size={16} /></span>
          <span>
            <strong>Get the template</strong><span class="sub">Ferrule's columns, to fill in a spreadsheet, three example rows at the top</span>
            <span class="two">
              <button onclick={() => download("points template.csv", pointsTemplate())}>Points sheet</button>
              <button onclick={() => download("network template.csv", networksTemplate())}>Network sheet</button>
            </span>
          </span>
        </div>
        <div class="card">
          <span class="ic"><Icon name="schedules" size={16} /></span>
          <span>
            <strong>Export what's here</strong><span class="sub">This project's in the same layout: often the best template, as it's your own</span>
            <span class="two">
              <button disabled={!editor.project.plant.some((p) => !p.module)} onclick={() => download(`${base} points.csv`, pointsExport(editor.project))}>Points sheet</button>
              <button disabled={!editor.project.networks?.length} onclick={() => download(`${base} networks.csv`, networksExport(editor.project))}>Network sheet</button>
            </span>
          </span>
        </div>
      </div>
      <p class="hint">A points sheet: a row a point (or a plant with none), matched by its tag, its terminals with their roles (<code>Sig=Signal</code>: {ROLE_WORD_LIST}). A network sheet, known by its Network column: a row a device on a network.</p>
    {:else if step === "columns" && m}
      <!-- Its columns and values (v0.9 E423): suggested, each changeable; matched afresh for this file. -->
      <div class="two-col">
        <div class="left">
          <h4>Its columns, to Ferrule's <span class="sub">suggested from their headings: check each, any can be changed</span><span class="grow"></span><span class="sub">Matched afresh for this file</span></h4>
          <table class="grid">
            <thead><tr><th>In the file</th><th>Its first rows</th><th></th><th>Ferrule's</th><th></th></tr></thead>
            <tbody>
              {#each m.cols as c (c.index)}
                <tr>
                  <td class="b">{c.heading || `Column ${c.index + 1}`}</td>
                  <td class="dim">{c.first.filter(Boolean).join(" · ")}</td>
                  <td class="dim">→</td>
                  <td><select value={c.field} onchange={(e) => setField(c.index, e.currentTarget.value as MField)}>{#each MFIELDS as f (f.value)}<option value={f.value}>{f.label}</option>{/each}</select></td>
                  <td class="note" class:warn={/to match/.test(c.note)}>{c.note}</td>
                </tr>
              {/each}
            </tbody>
          </table>
          {#if m.values.length}
            <h4>Its values, to Ferrule's words <span class="sub">only those that aren't Ferrule's already</span></h4>
            <table class="grid">
              <thead><tr><th>In the file</th><th></th><th></th><th>Ferrule reads it as</th><th></th></tr></thead>
              <tbody>
                {#each m.values as v, k (k)}
                  <tr>
                    <td class="b">{v.text}</td>
                    <td class="dim">{v.with ? `with ${v.with}` : ""}</td>
                    <td class="dim">→</td>
                    <td>
                      {#if v.ask}
                        <select class:asked={!v.answer} value={v.answer ?? v.signal ?? ""} onchange={(e) => answer(k, e.currentTarget.value)}>
                          {#if !v.signal}<option value="">Pick one…</option>{/if}
                          {#each v.options ?? [] as o (o)}<option value={o}>{o}{!v.answer && o === v.signal ? "?" : ""}</option>{/each}
                        </select>
                      {:else}{v.form ? `${v.form === "contact" ? "Volt-free contact" : v.form === "dry-in" ? "Volt-free" : v.form.startsWith("analogue") ? (/(mA)/.test(v.signal ?? "") ? "Current" : /V/.test(v.signal ?? "") ? "Voltage" : "Resistance") : "Voltage"} · ` : ""}{v.signal}{/if}
                    </td>
                    <td class="note" class:warn={!!v.ask && !v.answer}>{v.ask && !v.answer ? v.ask : v.with ? `for every ${v.with} with it in this file` : ""}</td>
                  </tr>
                {/each}
              </tbody>
            </table>
          {/if}
          <p class="callout">Nothing here is kept for next time: the next file is matched afresh, so each list is looked over as it comes in.</p>
        </div>
        <div class="right">
          <h4>Its first rows, as Ferrule will read them</h4>
          <table class="grid">
            <thead><tr><th></th><th>Tag</th><th>Description</th><th>Point</th><th>IO</th><th>What kind</th><th>Channel</th></tr></thead>
            <tbody>
              {#each firstRows as r, i (i)}
                <tr><td class="dim">{i + 1}</td><td class="b">{r.cells.tag}</td><td>{r.cells.description}</td><td>{r.cells.point}</td><td>{r.cells.type}</td><td>{r.cells.form}{r.cells.signal ? ` · ${r.cells.signal}` : ""}</td><td>{r.cells.channel ?? ""}</td></tr>
              {:else}<tr><td colspan="7" class="dim">No rows read: pick its Tag column.</td></tr>{/each}
            </tbody>
          </table>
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
    {:else if step === "review" && networks && netRead && "error" in netRead}
      <p class="err">{netRead.error}</p>
    {:else if step === "review"}
      <!-- The review (v0.9 E422): every row against the project, decided, edited in place. -->
      <ReviewTable
        {rows}
        {cols}
        {decide}
        {start}
        examples={networks ? (netRead && !("error" in netRead) ? netRead.examples : 0) : 0}
        onstart={(k, d) => (start = { ...start, [k]: d })}
        ondecide={(ids, d) => (decided = { ...decided, ...Object.fromEntries(ids.map((id) => [id, d])) })}
        onedit={edit}
        onfix={edit}
        onnew={(id) => {
          const r = rows.find((x) => x.id === id);
          if (r) asNew = new Set([...asNew, r.cells.tag ?? ""]);
        }}
      />
    {/if}
  </div>
  <div class="foot">
    {#if step === "columns" && m}
      <span class="said">{matchSummary(m).replace(/, (\d+) to answer$/, "")}{#if counts.toAnswer}<span class="warnt">, {counts.toAnswer} to answer</span>{/if}</span>
      <span class="grow"></span>
      <button onclick={() => (step = "file")}>Back</button>
      <button class="primary" disabled={!read?.rows.length} onclick={() => (step = "review")}>Review the {read?.rows.length ?? 0} rows</button>
    {:else if step === "review"}
      <span class="said">{summary.said}</span>
      <span class="grow"></span>
      <button onclick={() => (step = networks ? "file" : "columns")}>Back</button>
      <button class="primary" disabled={!summary.taking} title={summary.taking ? summary.said : "Nothing to take"} onclick={take}>Take {summary.taking} row{summary.taking === 1 ? "" : "s"}</button>
    {:else}
      <span class="grow"></span>
      <button onclick={onclose}>Cancel</button>
    {/if}
  </div>
</Modal>

<style>
  .body {
    display: flex;
    flex-direction: column;
    gap: 10px;
    padding: 12px 16px;
    min-height: 320px;
  }
  .isteps {
    display: flex;
    gap: 14px;
    font-size: 12px;
    color: var(--text-3);
  }
  .isteps .on {
    color: var(--accent);
    font-weight: 600;
  }
  .fname {
    color: var(--text-2);
  }
  .cards {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 10px;
  }
  .card {
    display: flex;
    align-items: flex-start;
    gap: 10px;
    padding: 14px;
    border: 1px solid var(--line);
    border-radius: 6px;
    background: var(--panel);
    text-align: left;
    cursor: pointer;
    font-size: 13px;
  }
  .card:hover {
    background: var(--hover);
  }
  .card > span:nth-child(2) {
    display: flex;
    flex-direction: column;
    gap: 2px;
  }
  .card .sub,
  h4 .sub {
    font-size: 12px;
    color: var(--text-2);
    font-weight: 400;
  }
  .card input {
    display: none;
  }
  div.card {
    cursor: default;
  }
  div.card:hover {
    background: var(--panel);
  }
  .two {
    display: flex;
    gap: 6px;
    margin-top: 6px;
  }
  .ic {
    display: grid;
    place-items: center;
    width: 28px;
    height: 28px;
    border-radius: 6px;
    background: var(--picked);
    color: var(--accent);
    flex: none;
  }
  /* Its columns and values (v0.9 E423): the matching at the left, the rows as they'll be read at the right. */
  .two-col {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
    gap: 16px;
    min-height: 0;
    max-height: min(600px, calc(100vh - 260px));
    overflow: auto;
  }
  .left {
    border-right: 1px solid var(--line);
    padding-right: 16px;
  }
  h4 {
    display: flex;
    align-items: baseline;
    gap: 8px;
    margin: 6px 0;
    font-size: 13px;
  }
  table.grid {
    width: 100%;
    border-collapse: collapse;
    font-size: 12px;
  }
  table.grid th,
  table.grid td {
    text-align: left;
    padding: 3px 6px;
    border-bottom: 1px solid var(--line);
    white-space: nowrap;
  }
  table.grid th {
    background: var(--raised);
    font-weight: 600;
  }
  td.b {
    font-weight: 600;
  }
  td.dim {
    color: var(--text-3);
    max-width: 170px;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  td.note {
    color: var(--text-2);
    white-space: normal;
  }
  td.note.warn,
  li.warn,
  .warnt {
    color: var(--warn);
  }
  select.asked {
    border-color: var(--warn);
  }
  .callout {
    margin: 10px 0 0;
    padding: 6px 10px;
    border: 1px solid var(--accent);
    border-radius: 5px;
    font-size: 12px;
    color: var(--text-2);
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
