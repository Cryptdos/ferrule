<script lang="ts">
  /**
   * *New plant*'s first step, *Start from* (v0.8 E348, in place of the *Templates…* and *Import points…* windows): four
   * cards, *Blank*, *A template*, *Import points* and *A copy*. Blank makes an empty plant at once; a template is picked
   * from the library's (renamed and deleted where it's picked, R15); *Import points* is a link to the *Import* window
   * (v0.9 E300: the fly-out was too small for it), which it opens, the new plant set aside; a copy is of a plant picked
   * from the list. What one choice makes, `made` is told: one plant goes on to be set up, several (a template of
   * several) are added and picked.
   */
  import { addDesignPlant, duplicatePlant, insertDesignTemplate } from "../../core/design";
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

  /** *Import points* (v0.9 E300): the *Import* window, a window of its own; the new plant, and anything it made, set aside. */
  function importWindow() {
    clearMade();
    editor.newPlant = null;
    editor.open.designImport = true;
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
    if (c === "import") importWindow();
  }
</script>

{#if cards}
  <div class="cards">
    <button class="card" class:on={choice === "blank" || (!choice && np?.from === "blank")} onclick={() => pick("blank")}><span class="ic"><Icon name="setup" size={14} /></span><span><strong>Blank</strong><span class="sub">set everything here</span></span></button>
    <button class="card" class:on={choice === "template" || (!choice && np?.from === "template")} onclick={() => pick("template")}><span class="ic"><Icon name="points" size={14} /></span><span><strong>A template</strong><span class="sub">its device and points come with it</span></span></button>
    <button class="card" class:on={choice === "import" || (!choice && np?.from === "import")} onclick={() => pick("import")}><span class="ic"><Icon name="schedules" size={14} /></span><span><strong>Import points</strong><span class="sub">opens the Import window: a CSV, its template, an export</span></span></button>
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
