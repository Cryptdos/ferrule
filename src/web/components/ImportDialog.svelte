<script lang="ts">
  /**
   * *Import* (v0.9 E300): a window of its own, opened by *Import* on the plant list's head (and from *New plant*'s
   * *Start from*, which keeps a link to it). Its first screen offers three things side by side: *Choose a file…*, *Get
   * the template* and *Export what's here* (the project's plant in the same layout, often the best template, as it's
   * your own data). Then which column is which, then how it's taken, with what it would do row by row before anything
   * happens (DE-104), as one undo. It takes either sheet (v0.9 E340, as drafted): a network sheet is known by its
   * *Network* column, and goes straight to how it's taken; both templates are offered, and *Export what's here* writes
   * both.
   */
  import { IMPORT_COLS, IMPORT_MODES, applyImport, countLine, fileHeadings, guessColumns, importPlan, planSummary, pointsExport, pointsTemplate, readPointsFile, type ColumnMap, type ImportMode } from "../../core/importpoints";
  import { NET_MODES, importNetworks, isNetworkSheet, netPlanSummary, networkPlan, networksExport, networksTemplate, readNetworkFile, type NetMode } from "../../core/importnetworks";
  import { ROLE_WORD_LIST } from "../../core/points";
  import type { Editor } from "../editor.svelte";
  import Icon from "./Icon.svelte";
  import Modal from "./Modal.svelte";

  let { editor, onclose }: { editor: Editor; onclose: () => void } = $props();

  let fileName = $state("");
  let text = $state("");
  let heads: string[] = $state([]);
  let map: ColumnMap | null = $state(null);
  let mode: ImportMode = $state("add");
  let step = $state<"file" | "columns" | "take">("file");
  /** A network sheet (v0.9 E340): known by its *Network* column; its columns are found by name. */
  const networks = $derived(isNetworkSheet(heads));
  const netRead = $derived.by(() => {
    if (!text || !networks) return undefined;
    try {
      return readNetworkFile(text);
    } catch (e) {
      return { error: (e as Error).message };
    }
  });
  const netMode = $derived<NetMode>(mode === "add" ? "add" : "update");
  const netPlan = $derived(netRead && !("error" in netRead) ? networkPlan($state.snapshot(editor.project) as typeof editor.project, netRead, netMode) : []);
  const netSummary = $derived(netPlanSummary(netPlan));
  const netDoing = $derived(netPlan.filter((s) => s.what !== "skip" && s.what !== "can't" && !(s.what === "port" && s.warn)).length);
  const read = $derived.by(() => {
    if (!text || !map) return undefined;
    try {
      return readPointsFile(text, map);
    } catch (e) {
      return { error: (e as Error).message };
    }
  });
  const plan = $derived(read && !("error" in read) ? importPlan($state.snapshot(editor.project) as typeof editor.project, read, mode) : []);
  const summary = $derived(planSummary(plan));
  const doing = $derived(plan.filter((s) => s.what !== "skip" && s.what !== "can't").length);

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
    map = guessColumns(heads);
    step = isNetworkSheet(heads) ? "take" : "columns";
    if (step === "take" && mode === "match") mode = "update";
  }
  function applyNetworks() {
    if (!netRead || "error" in netRead) return;
    const r = netRead;
    const m = netMode;
    if (!editor.apply((p) => void importNetworks(p, r, m))) return;
    editor.flash(`Imported: ${netSummary.charAt(0).toLowerCase()}${netSummary.slice(1)}. Undo puts it all back.`);
    editor.designView = "network";
    onclose();
  }
  function apply() {
    if (!read || "error" in read) return;
    const r = read;
    const m = mode;
    const before = new Set(editor.project.plant.map((p) => p.id));
    if (!editor.apply((p) => void applyImport(p, r, m))) return;
    const ids = editor.project.plant.filter((p) => !before.has(p.id)).map((p) => p.id);
    // What's imported is picked, its systems open; a New plant being set up ends, one made kept (DE-113).
    editor.newPlant = null;
    if (ids.length) {
      editor.designPick = { plant: ids };
      const systems = new Set(editor.project.plant.filter((p) => ids.includes(p.id)).map((p) => p.system ?? ""));
      editor.designFolded = editor.designFolded.filter((n) => !systems.has(n));
    }
    editor.flash(`Imported: ${summary.toLowerCase()}. Undo puts it all back.`);
    onclose();
  }
</script>

<Modal title="Import" store="design-import" width={1100} {onclose}>
  <div class="body">
    <div class="isteps">
      <span class:on={step === "file"}>1 File</span><span class:on={step === "columns"}>2 Columns</span><span class:on={step === "take"}>3 Take it as</span>
    </div>
    {#if step === "file"}
      <div class="cards">
        <label class="card">
          <span class="ic"><Icon name="project" size={16} /></span>
          <span><strong>Choose a file…</strong><span class="sub">A CSV of plant and points, as the template has them</span></span>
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
      <p class="hint">A points sheet: a row a point (or a plant with none), matched by its tag, its terminals with their roles (<code>Sig=Signal</code>). A network sheet, known by its Network column: a row a device on a network. Nothing is allocated and no device picked.</p>
    {:else if step === "columns" && map}
      <p class="hint">{fileName}: which of its columns is which. Found by name where the file uses Ferrule's.</p>
      <div class="cols">
        {#each IMPORT_COLS as [k, h] (k)}
          <label class="col">{h}
            <select value={String(map[k])} onchange={(e) => (map = { ...map!, [k]: Number(e.currentTarget.value) })}>
              <option value="-1">{k === "tag" ? "Pick one: a row is matched by its tag" : "None"}</option>
              {#each heads as hd, i (i)}<option value={String(i)}>{hd || `Column ${i + 1}`}</option>{/each}
            </select>
          </label>
        {/each}
      </div>
      {#if read && "error" in read}<p class="err">{read.error}</p>{/if}
    {:else if step === "take" && networks}
      <p class="hint">{fileName}: a network sheet, its columns found by name.</p>
      {#if netRead && "error" in netRead}
        <p class="err">{netRead.error}</p>
      {:else if netRead}
        <div class="modes">
          {#each NET_MODES as m (m.value)}
            <label class="tick"><input type="radio" name="take" checked={netMode === m.value} onchange={() => (mode = m.value)} /> {m.label}</label>
          {/each}
        </div>
        <p class="said">{countLine(netRead, netPlan)}. {netSummary}.</p>
        <!-- What it would do, worked out on a copy, before anything happens. -->
        <div class="plan">
          <table>
            <thead><tr><th>Line</th><th>What</th><th>Network</th><th>Device</th><th></th></tr></thead>
            <tbody>
              {#each netPlan as st, i (i)}<tr class={st.what.replace(/[^a-z]+/g, "-")}><td>{st.line ?? ""}</td><td>{st.what}</td><td>{st.network ?? ""}</td><td>{st.device ?? ""}</td><td>{st.text}{#if st.warn}<span class="warnt">{" · "}{st.warn}</span>{/if}</td></tr>{:else}<tr><td colspan="5" class="hint">Nothing to change: the project already has what the sheet says.</td></tr>{/each}
            </tbody>
          </table>
        </div>
      {/if}
    {:else if step === "take" && read && !("error" in read)}
      <div class="modes">
        {#each IMPORT_MODES as m (m.value)}
          <label class="tick"><input type="radio" name="take" checked={mode === m.value} onchange={() => (mode = m.value)} /> {m.label}</label>
        {/each}
      </div>
      <!-- The count line (v0.9 E340, B22): *6 rows: 4 to take, 2 can't be taken*, then the plan. -->
      <p class="said">{countLine(read, plan)}. {summary}.</p>
      <!-- What it would do, row by row, before anything happens (DE-104). -->
      <div class="plan">
        <table>
          <thead><tr><th>Line</th><th>What</th><th>Tag</th><th>Point</th><th>Terminals <span class="help" title="Each terminal, and its role after =: {ROLE_WORD_LIST}. A terminal with no = gets no role.">?</span></th><th></th></tr></thead>
          <tbody>
            {#each plan as st, i (i)}<tr class={st.what.replace(/[^a-z]+/g, "-")}><td>{st.line ?? ""}</td><td>{st.what}</td><td>{st.tag}</td><td>{st.point ?? ""}</td><td>{st.terms ?? ""}</td><td>{st.text}{#if st.warn}<span class="warnt">{" · "}{st.warn}</span>{/if}</td></tr>{:else}<tr><td colspan="6" class="hint">Nothing to change: the project already has what the file says.</td></tr>{/each}
          </tbody>
        </table>
      </div>
    {/if}
  </div>
  <div class="foot">
    {#if step === "columns"}
      <button onclick={() => (step = "file")}>Back</button>
      <span class="grow"></span>
      <button onclick={onclose}>Cancel</button>
      <button class="primary" disabled={!read || "error" in read} onclick={() => (step = "take")}>Next</button>
    {:else if step === "take" && networks}
      <button onclick={() => (step = "file")}>Back</button>
      <span class="grow"></span>
      <button onclick={onclose}>Cancel</button>
      <button class="primary" disabled={!netDoing} title={netDoing ? netSummary : "Nothing to import"} onclick={applyNetworks}>Import</button>
    {:else if step === "take"}
      <button onclick={() => (step = "columns")}>Back</button>
      <span class="grow"></span>
      <button onclick={onclose}>Cancel</button>
      <button class="primary" disabled={!doing} title={doing ? summary : "Nothing to import"} onclick={apply}>Import</button>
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
    min-height: 280px;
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
  .card:hover:not(:disabled) {
    background: var(--hover);
  }
  .card:disabled {
    opacity: 0.5;
    cursor: default;
  }
  .card > span:nth-child(2) {
    display: flex;
    flex-direction: column;
    gap: 2px;
  }
  .card .sub {
    font-size: 12px;
    color: var(--text-2);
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
  .said {
    font-size: 12px;
    color: var(--text-2);
    margin: 0;
  }
  .help {
    display: inline-grid;
    place-items: center;
    width: 14px;
    height: 14px;
    border-radius: 50%;
    border: 1px solid var(--line-strong);
    font-size: 10px;
    color: var(--text-2);
    cursor: help;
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
  .cols {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 6px 24px;
  }
  label.col {
    display: grid;
    grid-template-columns: 7em 1fr;
    align-items: center;
    gap: 8px;
    font-size: 12px;
    color: var(--text-2);
  }
  .modes {
    display: flex;
    gap: 18px;
  }
  label.tick {
    display: flex;
    gap: 6px;
    align-items: center;
    font-size: 13px;
  }
  .plan {
    max-height: min(460px, calc(100vh - 360px));
    overflow: auto;
    border: 1px solid var(--line);
    border-radius: 5px;
  }
  .plan table {
    width: 100%;
    border-collapse: collapse;
    font-size: 12px;
  }
  .plan th,
  .plan td {
    text-align: left;
    padding: 3px 8px;
    border-bottom: 1px solid var(--line);
    vertical-align: top;
  }
  .plan th {
    position: sticky;
    top: 0;
    background: var(--raised);
  }
  .plan tr.can-t td {
    color: var(--error);
  }
  .warnt {
    color: var(--warn);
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
