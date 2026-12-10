<script lang="ts">
  /**
   * Import points (v0.7 E21): Ferrule's points layout read from a CSV. The
   * template downloads empty with the columns; choosing a file shows what
   * each way of taking it would add, change and remove, row by row, before
   * anything happens; Apply is one undo step.
   */
  import { IMPORT_MODES, applyImport, importPlan, planSummary, pointsTemplate, readPointsFile, type ImportMode } from "../../core/importpoints";
  import type { Editor } from "../editor.svelte";
  import Modal from "./Modal.svelte";

  let { editor, onclose }: { editor: Editor; onclose: () => void } = $props();

  let mode: ImportMode = $state("add");
  let fileName = $state("");
  let read: ReturnType<typeof readPointsFile> | undefined = $state();
  let error = $state("");
  const plan = $derived(read ? importPlan($state.snapshot(editor.project) as typeof editor.project, read, mode) : []);
  const summary = $derived(planSummary(plan));
  const doing = $derived(plan.filter((s) => s.what !== "skip" && s.what !== "can't").length);

  function template() {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([pointsTemplate()], { type: "text/csv" }));
    a.download = "points template.csv";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 10_000);
  }
  async function choose(file: File | undefined) {
    if (!file) return;
    fileName = file.name;
    error = "";
    read = undefined;
    try {
      read = readPointsFile(await file.text());
    } catch (e) {
      error = (e as Error).message;
    }
  }
  function apply() {
    if (!read) return;
    const r = read;
    const m = mode;
    let n = 0;
    if (editor.apply((p) => void (n = applyImport(p, r, m)))) editor.flash(`Imported: ${summary.toLowerCase()}. Undo puts it all back.`);
    void n;
    onclose();
  }
</script>

<Modal title="Import points" {onclose} vw={46}>
  <p class="hint">
    Reads Ferrule's own points layout only: System, Tag, Description, Point, Form, Signal, Type, as the points schedule exports it. A schedule in another layout is pasted into the template first. A row is matched by its tag, and a point by its tag and name. Nothing is allocated, no device picked and no terminals made.
  </p>
  <div class="row">
    <button onclick={template}>Get points template</button>
    <label class="button">Choose a file…<input type="file" accept=".csv,text/csv" onchange={(e) => choose(e.currentTarget.files?.[0])} /></label>
    {#if fileName}<span class="file">{fileName}</span>{/if}
  </div>
  {#if error}<p class="error">{error}</p>{/if}
  <fieldset>
    <legend>Take the file as</legend>
    {#each IMPORT_MODES as m (m.value)}
      <label class="radio"><input type="radio" name="mode" value={m.value} checked={mode === m.value} onchange={() => (mode = m.value)} /> {m.label}</label>
    {/each}
  </fieldset>
  {#if read}
    <p class="hint">{read.rows.length} row{read.rows.length === 1 ? "" : "s"} read{read.problems.length ? `, ${read.problems.length} that can't be taken` : ""}. {summary}.</p>
    <div class="scroll">
      <table>
        <thead><tr><th>Line</th><th>What</th><th>Tag</th><th>Point</th><th></th></tr></thead>
        <tbody>
          {#each plan as s, i (i)}
            <tr class={s.what.replace(/[^a-z]+/g, "-")}>
              <td>{s.line ?? ""}</td><td class="what">{s.what}</td><td>{s.tag}</td><td>{s.point ?? ""}</td>
              <td>{s.text}{#if s.warn}<span class="warn"> · {s.warn}</span>{/if}</td>
            </tr>
          {:else}
            <tr><td colspan="5" class="hint">Nothing to change: the project already has what the file says.</td></tr>
          {/each}
        </tbody>
      </table>
    </div>
  {/if}
  <div class="buttons">
    <button onclick={onclose}>Cancel</button>
    <button class="primary" disabled={!read || !doing} onclick={apply}>{read && doing ? `Apply: ${summary}` : "Apply"}</button>
  </div>
</Modal>

<style>
  .hint {
    color: var(--text-2);
    font-size: 13px;
  }
  .row {
    display: flex;
    gap: 8px;
    align-items: center;
    margin: 6px 0;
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
  .file {
    font-size: 13px;
    color: var(--text);
  }
  .error {
    color: var(--error);
    font-size: 13px;
  }
  fieldset {
    border: 1px solid var(--line);
    border-radius: 4px;
    font-size: 13px;
    display: flex;
    gap: 14px;
  }
  .radio {
    display: flex;
    gap: 4px;
    align-items: center;
  }
  .scroll {
    max-height: 45vh;
    overflow: auto;
    border: 1px solid var(--line);
  }
  table {
    border-collapse: collapse;
    width: 100%;
    font-size: 13px;
  }
  th {
    position: sticky;
    top: 0;
    background: var(--raised);
    text-align: left;
  }
  th,
  td {
    padding: 3px 8px;
    border-bottom: 1px solid var(--line);
  }
  .what {
    white-space: nowrap;
  }
  tr.can-t td {
    color: var(--error);
  }
  tr.remove-plant td,
  tr.remove-point td {
    color: var(--warn);
  }
  tr.skip td {
    color: var(--text-3);
  }
  .warn {
    font-weight: 600;
  }
  .buttons {
    display: flex;
    justify-content: flex-end;
    gap: 8px;
    margin-top: 10px;
  }
</style>
