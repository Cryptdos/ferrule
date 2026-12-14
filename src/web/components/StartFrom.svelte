<script lang="ts">
  /**
   * *New plant*'s first step, *Start from* (v0.8 E348, in place of the *Templates…* and *Import points…* windows): four
   * cards, *Blank*, *A template*, *Import points* and *A copy*. Blank makes an empty plant at once; a template is picked
   * from the library's (renamed and deleted where it's picked, R15); Import points is its file, then which column is
   * which, then how it's taken, a step each; a copy is of a plant picked from the list. What one choice makes, `made`
   * is told: one plant goes on to be set up, several (a template of several, or a file) are added and picked.
   */
  import { addDesignPlant, duplicatePlant, insertDesignTemplate } from "../../core/design";
  import { IMPORT_COLS, IMPORT_MODES, applyImport, fileHeadings, guessColumns, importPlan, planSummary, pointsTemplate, readPointsFile, type ColumnMap, type ImportMode } from "../../core/importpoints";
  import type { DesignTemplate } from "../../core/model";
  import { deletePlant, plantLabel, updatePlant } from "../../core/ops";
  import { api } from "../api";
  import type { Editor } from "../editor.svelte";
  import Icon from "./Icon.svelte";

  let { editor, cards = true, made }: { editor: Editor; cards?: boolean; made: (ids: string[], from: "blank" | "template" | "import" | "copy", said: string) => void } = $props();

  const np = $derived(editor.newPlant);
  let choice = $state<"" | "blank" | "template" | "import" | "copy">("");

  /** A choice changed after one was made: what that made goes first. */
  function clearMade() {
    const id = editor.newPlant?.id;
    if (!id) return;
    editor.apply((p) => deletePlant(p, id));
    if (editor.newPlant) editor.newPlant = { ...editor.newPlant, id: undefined, from: undefined, said: undefined };
  }
  function blank() {
    clearMade();
    let id = "";
    if (np && editor.apply((p) => (id = addDesignPlant(p, np.system, np.after).id))) made([id], "blank", "Blank");
  }

  // A template (R15: renamed and deleted where it's picked).
  type Entry = Awaited<ReturnType<typeof api.designTemplates>>[number];
  let templates: Entry[] = $state([]);
  let tplError = $state("");
  let renaming = $state("");
  async function loadTemplates() {
    try {
      templates = await api.designTemplates();
      tplError = "";
    } catch (e) {
      tplError = (e as Error).message;
    }
  }
  async function useTemplate(e: Entry) {
    let t: DesignTemplate;
    try {
      t = await api.designTemplate(e.file);
    } catch (err) {
      tplError = (err as Error).message;
      return;
    }
    clearMade();
    let ids: string[] = [];
    const pts = t.plant.reduce((n, x) => n + (x.points?.length ?? 0), 0);
    if (!np || !editor.apply((p) => void (ids = insertDesignTemplate(p, t, { system: np.system, after: np.after }).plant.map((x) => x.id)))) return;
    made(ids, "template", `A template: ${t.name} · ${pts} point${pts === 1 ? "" : "s"}`);
  }
  async function renameTemplate(e: Entry, to: string) {
    renaming = "";
    const name = to.trim();
    if (!name || name === e.name) return;
    try {
      const t = await api.designTemplate(e.file);
      const r = await api.saveDesignTemplate({ ...t, name });
      if (r.file !== e.file) await api.deleteDesignTemplate(e.file);
      await loadTemplates();
    } catch (err) {
      tplError = (err as Error).message;
    }
  }
  async function deleteTemplate(e: Entry) {
    if (!confirm(`Delete the Design template "${e.name}"? Plant already made from it stays as it is.`)) return;
    await api.deleteDesignTemplate(e.file);
    await loadTemplates();
  }

  // Import points: its file, which column is which, how it's taken.
  let fileName = $state("");
  let text = $state("");
  let heads: string[] = $state([]);
  let map: ColumnMap | null = $state(null);
  let mode: ImportMode = $state("add");
  let importStep = $state<"file" | "columns" | "take">("file");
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
  function template() {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([pointsTemplate()], { type: "text/csv" }));
    a.download = "points template.csv";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 10_000);
  }
  async function chooseFile(f: File | undefined) {
    if (!f) return;
    fileName = f.name;
    text = await f.text();
    heads = fileHeadings(text);
    map = guessColumns(heads);
    importStep = "columns";
  }
  function applyFile() {
    if (!read || "error" in read) return;
    const r = read;
    const m = mode;
    clearMade();
    const before = new Set(editor.project.plant.map((p) => p.id));
    if (!editor.apply((p) => void applyImport(p, r, m))) return;
    const ids = editor.project.plant.filter((p) => !before.has(p.id)).map((p) => p.id);
    editor.flash(`Imported: ${summary.toLowerCase()}. Undo puts it all back.`);
    made(ids, "import", `Import points: ${fileName}`);
  }

  // A copy of a plant in the list.
  const copyable = $derived(editor.project.plant.filter((p) => !p.module && !p.equipment && p.id !== editor.newPlant?.id));
  function copy(id: string) {
    if (!id) return;
    clearMade();
    let ids: string[] = [];
    const src = editor.project.plant.find((p) => p.id === id);
    // Its description too: Duplicate ×n leaves it for you, a copy keeps it.
    const ok = editor.apply((p) => {
      ids = duplicatePlant(p, [id], 1, 1).plant.map((x) => x.id);
      for (const n of ids) updatePlant(p, n, { description: src?.description ?? "" });
    });
    if (!ok) return;
    made(ids, "copy", `A copy of ${src ? plantLabel(src) : "a plant"}`);
  }

  function pick(c: typeof choice) {
    choice = c;
    if (c === "blank") blank();
    if (c === "template") void loadTemplates();
    if (c === "import") importStep = text ? importStep : "file";
  }
</script>

{#if cards}
  <div class="cards">
    <button class="card" class:on={choice === "blank" || (!choice && np?.from === "blank")} onclick={() => pick("blank")}><span class="ic"><Icon name="setup" size={14} /></span><span><strong>Blank</strong><span class="sub">set everything here</span></span></button>
    <button class="card" class:on={choice === "template" || (!choice && np?.from === "template")} onclick={() => pick("template")}><span class="ic"><Icon name="points" size={14} /></span><span><strong>A template</strong><span class="sub">its device and points come with it</span></span></button>
    <button class="card" class:on={choice === "import" || (!choice && np?.from === "import")} onclick={() => pick("import")}><span class="ic"><Icon name="schedules" size={14} /></span><span><strong>Import points</strong><span class="sub">a CSV: its file, then which column is which</span></span></button>
    <button class="card" class:on={choice === "copy" || (!choice && np?.from === "copy")} onclick={() => pick("copy")}><span class="ic"><Icon name="plant" size={14} /></span><span><strong>A copy</strong><span class="sub">of a plant picked in the list</span></span></button>
  </div>
{/if}

{#if choice === "template"}
  <div class="sub-body">
    {#each templates as t (t.file)}
      <div class="trow">
        {#if renaming === t.file}
          <!-- svelte-ignore a11y_autofocus -->
          <input value={t.name} autofocus onkeydown={(e) => e.key === "Enter" && renameTemplate(t, e.currentTarget.value)} onblur={(e) => renameTemplate(t, e.currentTarget.value)} />
        {:else}
          <button class="tpick" onclick={() => useTemplate(t)} title="Make the new plant from it">{t.name}</button>
          <button class="mini" title="Rename it" onclick={() => (renaming = t.file)}>Rename</button>
          <button class="mini x" title="Delete it from the library" onclick={() => deleteTemplate(t)}>×</button>
        {/if}
      </div>
    {:else}
      <p class="hint">No templates yet: a plant's ··· *Save as template* keeps one, in the library beside your projects, for every project.</p>
    {/each}
    {#if tplError}<p class="err">{tplError}</p>{/if}
  </div>
{:else if choice === "import"}
  <div class="sub-body">
    <div class="isteps">
      <span class:on={importStep === "file"}>1 File</span><span class:on={importStep === "columns"}>2 Columns</span><span class:on={importStep === "take"}>3 Take it as</span>
    </div>
    {#if importStep === "file"}
      <div class="row">
        <button onclick={template}>Get points template</button>
        <label class="button">Choose a file…<input type="file" accept=".csv,text/csv" onchange={(e) => chooseFile(e.currentTarget.files?.[0])} /></label>
      </div>
      <p class="hint">A CSV: a row a point (or a plant with none), matched by its tag. Nothing is allocated, no device picked and no terminals made.</p>
    {:else if importStep === "columns" && map}
      <p class="hint">{fileName}: which of its columns is which. Found by name where the file uses Ferrule's.</p>
      {#each IMPORT_COLS as [k, h] (k)}
        <label class="col">{h}
          <select value={String(map[k])} onchange={(e) => (map = { ...map!, [k]: Number(e.currentTarget.value) })}>
            <option value="-1">{k === "tag" ? "Pick one: a row is matched by its tag" : "None"}</option>
            {#each heads as hd, i (i)}<option value={String(i)}>{hd || `Column ${i + 1}`}</option>{/each}
          </select>
        </label>
      {/each}
      {#if read && "error" in read}<p class="err">{read.error}</p>{/if}
      <div class="row"><button onclick={() => (importStep = "file")}>Back</button><button class="primary" disabled={!read || "error" in read} onclick={() => (importStep = "take")}>Next</button></div>
    {:else if importStep === "take" && read && !("error" in read)}
      {#each IMPORT_MODES as m (m.value)}
        <label class="tick"><input type="radio" name="take" checked={mode === m.value} onchange={() => (mode = m.value)} /> {m.label}</label>
      {/each}
      <p class="hint">{read.rows.length} row{read.rows.length === 1 ? "" : "s"} read{read.problems.length ? `, ${read.problems.length} that can't be taken` : ""}. {summary}.</p>
      <!-- What it would do, row by row, before anything happens (DE-104). -->
      <div class="plan">
        <table>
          <thead><tr><th>Line</th><th>What</th><th>Tag</th><th>Point</th><th></th></tr></thead>
          <tbody>
            {#each plan as st, i (i)}<tr class={st.what.replace(/[^a-z]+/g, "-")}><td>{st.line ?? ""}</td><td>{st.what}</td><td>{st.tag}</td><td>{st.point ?? ""}</td><td>{st.text}{#if st.warn}<span class="warnt"> · {st.warn}</span>{/if}</td></tr>{:else}<tr><td colspan="5" class="hint">Nothing to change: the project already has what the file says.</td></tr>{/each}
          </tbody>
        </table>
      </div>
      <div class="row"><button onclick={() => (importStep = "columns")}>Back</button><button class="primary" disabled={!doing} onclick={applyFile}>{doing ? `Apply: ${summary}` : "Nothing to apply"}</button></div>
    {/if}
  </div>
{:else if choice === "copy"}
  <div class="sub-body">
    <select value="" onchange={(e) => copy(e.currentTarget.value)} aria-label="The plant to copy">
      <option value="">Pick the plant to copy…</option>
      {#each copyable as p (p.id)}<option value={p.id}>{plantLabel(p)} · {p.description}</option>{/each}
    </select>
    <p class="hint">Its points, device and settings; its tag counted on, or left for you.</p>
  </div>
{/if}

<style>
  .plan {
    max-height: 240px;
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
    padding: 2px 6px;
    border-bottom: 1px solid var(--line);
  }
  .warnt {
    color: var(--warn);
  }
  .cards {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
    gap: 8px;
  }
  .card {
    display: flex;
    align-items: flex-start;
    gap: 10px;
    padding: 10px 12px;
    border: 1px solid var(--line);
    border-radius: 6px;
    background: var(--panel);
    text-align: left;
    cursor: pointer;
  }
  .card:hover {
    background: var(--hover);
  }
  .card.on {
    border-color: var(--accent);
    background: var(--picked);
  }
  .card > span:last-child {
    display: flex;
    flex-direction: column;
  }
  .card .sub {
    font-size: 12px;
    color: var(--text-2);
  }
  .ic {
    display: grid;
    place-items: center;
    width: 24px;
    height: 24px;
    border-radius: 5px;
    background: var(--picked);
    color: var(--accent);
    flex: none;
  }
  .sub-body {
    margin-top: 10px;
    display: flex;
    flex-direction: column;
    gap: 6px;
  }
  .trow {
    display: flex;
    gap: 6px;
    align-items: center;
  }
  .trow input {
    flex: 1;
  }
  .tpick {
    flex: 1;
    text-align: left;
  }
  .mini {
    font-size: 12px;
    padding: 2px 6px;
  }
  .mini.x {
    color: var(--error);
  }
  .isteps {
    display: flex;
    gap: 12px;
    font-size: 12px;
    color: var(--text-3);
  }
  .isteps .on {
    color: var(--accent);
    font-weight: 600;
  }
  .row {
    display: flex;
    gap: 8px;
    align-items: center;
  }
  label.button {
    border: 1px solid var(--line);
    border-radius: 4px;
    padding: 3px 8px;
    cursor: pointer;
    font-size: 13px;
  }
  label.button input {
    display: none;
  }
  label.col {
    display: grid;
    grid-template-columns: 7em 1fr;
    align-items: center;
    gap: 8px;
    font-size: 12px;
    color: var(--text-2);
  }
  label.tick {
    display: flex;
    gap: 6px;
    align-items: center;
    font-size: 13px;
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
</style>
