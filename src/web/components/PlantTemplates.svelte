<script lang="ts">
  /**
   * Plant templates (v0.9 E823): the engineer's own, one file each in the library beside the projects, so every project
   * has them. Opened from the plant grid's right-click: the rows picked saved as one, a name asked; or one picked here,
   * its plant put in after the row, their tags to give. Renamed and deleted where they're picked (R15). Nothing made from
   * one links back to it.
   */
  import { onMount } from "svelte";
  import { designTemplateOf, insertDesignTemplate } from "../../core/design";
  import type { DesignTemplate } from "../../core/model";
  import { api } from "../api";
  import type { Editor } from "../editor.svelte";
  import type { GCol, GGroup, GPick, GRow } from "../gridtypes";
  import Modal from "./Modal.svelte";
  import ShortGrid from "./ShortGrid.svelte";

  /** What the grid's right-click asks for: the plant to save, if any; and the plant one's put in after. */
  let { editor, ask, onmade, onclose }: { editor: Editor; ask: { save?: string[]; after?: string }; onmade: (ids: string[]) => void; onclose: () => void } = $props();

  type Entry = Awaited<ReturnType<typeof api.designTemplates>>[number];
  let list: Entry[] = $state([]);
  let error = $state("");
  let ready = $state(false);
  async function load() {
    try {
      list = await api.designTemplates();
      error = "";
    } catch (e) {
      error = (e as Error).message;
    }
    ready = true;
  }
  void load();

  const s = (n: number, one: string) => `${n} ${one}${n === 1 ? "" : "s"}`;
  const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

  // --- Saved ---------------------------------------------------------------------------------------------
  const saving = $derived(editor.project.plant.filter((p) => ask.save?.includes(p.id)));
  // The picked plant's own words to start from: what one is, or its first's.
  // svelte-ignore state_referenced_locally
  let name = $state(saving[0]?.description || saving[0]?.tag || "");
  const there = $derived(list.find((e) => same(e.name, name)));
  let box: HTMLInputElement | undefined = $state();
  onMount(() => {
    box?.focus();
    box?.select();
  });
  async function save() {
    if (!name.trim() || !saving.length) return;
    try {
      // One of the same name is replaced, whatever its capitals: its file goes first where it isn't the same one.
      const was = there;
      const { file } = await api.saveDesignTemplate(designTemplateOf($state.snapshot(editor.project) as typeof editor.project, saving.map((p) => p.id), name));
      if (was && was.file !== file) await api.deleteDesignTemplate(was.file);
      editor.flash(`${name.trim()} saved as a template. From a template…, on a row's right-click, makes plant from it in any project`);
      onclose();
    } catch (e) {
      error = (e as Error).message;
    }
  }

  // --- The library's -------------------------------------------------------------------------------------
  const COLS: GCol[] = [{ key: "name", label: "Name", w: 190 }, { key: "plant", label: "Plant", w: 56 }, { key: "what", label: "What it holds", w: 270 }, { key: "points", label: "Points", w: 62 }, { key: "use", label: "", w: 66 }];
  const groups = $derived<GGroup[]>([
    {
      key: "all",
      rows: list.map((e): GRow => ({ id: e.file, cells: { name: { text: e.name, strong: true }, plant: { text: String(e.plant.length) }, what: { text: e.what.filter(Boolean).join(" · ") }, points: { text: String(e.points) }, use: { text: "", act: { text: "Put in", title: `Its plant put in ${where}, their tags to give` } } } })),
    },
  ]);
  const where = $derived.by(() => {
    const p = editor.project.plant.find((x) => x.id === ask.after);
    return p ? `after ${p.tag || p.description || "the row picked"}` : "at the foot";
  });
  const of = (row: GRow) => list.find((e) => e.file === row.id);
  async function putIn(row: GRow) {
    const e = of(row);
    if (!e) return;
    try {
      const t: DesignTemplate = await api.designTemplate(e.file);
      let ids: string[] = [];
      if (!editor.apply((p) => void (ids = insertDesignTemplate(p, t, { untagged: true, ...(ask.after ? { after: ask.after } : {}) }).plant.map((x) => x.id)))) return;
      onclose();
      onmade(ids);
      editor.flash(`${ids.length} plant from ${e.name}: type ${ids.length === 1 ? "its tag" : "their tags"}`);
    } catch (err) {
      error = (err as Error).message;
    }
  }
  async function rename(row: GRow, value: string) {
    const e = of(row);
    const to = value.trim();
    if (!e || !to || to === e.name) return;
    if (list.some((x) => x !== e && same(x.name, to))) return void editor.flash(`There's a ${to} already`, undefined, { tone: "warning" });
    try {
      const { file } = await api.saveDesignTemplate({ ...(await api.designTemplate(e.file)), name: to });
      if (file !== e.file) await api.deleteDesignTemplate(e.file);
      await load();
    } catch (err) {
      error = (err as Error).message;
    }
  }
  /** Those asked to go: a file each, with no undo, so it's asked first, in the window. */
  let going: Entry[] = $state([]);
  async function remove() {
    const go = going;
    going = [];
    try {
      for (const e of go) await api.deleteDesignTemplate(e.file);
    } catch (err) {
      error = (err as Error).message;
    }
    await load();
  }
  const menuItems = (p: GPick) => {
    const ids = [...new Set(p.rows.map((x) => x.row.id))];
    const one = ids.length === 1 ? p.rows[0]!.row : undefined;
    return [
      { label: `Put in ${where}`, off: !one, title: one ? "Its plant, their tags to give" : "Pick one", run: () => one && void putIn(one) },
      { label: `Delete ${ids.length === 1 ? "it" : `the ${ids.length}`}…`, title: "Out of the library, for every project", run: () => (going = list.filter((e) => ids.includes(e.file))) },
    ];
  };
</script>

<Modal title="Plant templates" store="plantTemplates" width={720} {onclose}>
  <div class="pt">
    {#if saving.length}
      <p class="hint">Kept in the library beside your projects, for any of them: its points, its device and its settings, with no system and no channel.</p>
      <form class="save" onsubmit={(e) => (e.preventDefault(), void save())}>
        <label for="pt-name">Save {saving.length} plant, {s(saving.reduce((n, p) => n + (p.points?.length ?? 0), 0), "point")}, as</label>
        <input id="pt-name" bind:this={box} bind:value={name} placeholder="e.g. Supply fan with inverter" />
        <button class="primary" disabled={!name.trim()} title={there ? `There's a ${there.name} already: this takes its place` : "Into the library"}>{there ? "Replace" : "Save"}</button>
      </form>
    {:else}
      <p class="hint">Pick one and its plant goes in {where}, their tags to give. A name's changed in its cell.</p>
    {/if}
    {#if error}<p class="error">{error}</p>{/if}
    {#if list.length}
      <div class="gridbox">
        <ShortGrid
          most={320}
          {groups}
          cols={COLS}
          label="Plant templates"
          store="plantTemplates"
          editable={(_row, c) => c === "name"}
          onset={(sets) => sets.filter((x) => x.col === "name").forEach((x) => void rename(x.row, x.value))}
          onact={(row) => void putIn(row)}
          ondeleterows={(rows) => (going = list.filter((e) => rows.some((r) => r.id === e.file)))}
          {menuItems}
          flash={(m) => editor.flash(m)}
        />
      </div>
    {:else if ready && !error}
      <p class="hint">{saving.length ? "None in the library yet." : "None yet: pick plant in the grid, and Save as a template… on its right-click."}</p>
    {/if}
    {#if going.length}
      <div class="ask" role="alertdialog" aria-label="Delete from the library">
        <span><strong>{going.map((e) => e.name).join(", ")}</strong> out of the library, for every project? Plant made from {going.length === 1 ? "it" : "them"} stays. There's no undo.</span>
        <button class="small danger" onclick={() => void remove()}>Delete</button><button class="small" onclick={() => (going = [])}>Keep {going.length === 1 ? "it" : "them"}</button>
      </div>
    {/if}
  </div>
</Modal>

<style>
  .pt {
    display: flex;
    flex-direction: column;
    gap: 10px;
    font-size: 13px;
  }
  .hint {
    margin: 0;
    font-size: 12px;
    color: var(--text-3);
  }
  .error {
    margin: 0;
    font-size: 12px;
    color: var(--error);
  }
  .save {
    display: flex;
    align-items: center;
    gap: 8px;
  }
  .save label {
    white-space: nowrap;
  }
  .save input {
    flex: 1;
    min-width: 0;
  }
  .gridbox {
    border: 1px solid var(--line);
    border-radius: 6px;
    overflow: hidden;
  }
  .ask {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 8px 10px;
    border-radius: 4px;
    background: var(--raised);
  }
  .ask span {
    flex: 1;
  }
  .danger {
    color: var(--error);
  }
</style>
