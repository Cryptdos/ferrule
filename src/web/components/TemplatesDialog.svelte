<script lang="ts">
  import { saveSectionTemplate, saveSheetTemplate, stampTemplate, deleteTemplate, renameTemplate, importTemplate, type PlantMapping } from "../../core/templates";
  import { resolveFields } from "../../core/fields";
  import type { PlantItem, Template } from "../../core/model";
  import { leftOutText } from "../../core/copy";
  import { api, type LibraryEntry } from "../api";
  import type { Editor } from "../editor.svelte";
  import DataGrid, { type GChoices, type GCol, type GGroup, type GPick, type GRow } from "./DataGrid.svelte";
  import Modal from "./Modal.svelte";

  /** Templates, the project's and the library's on one grid (E814), and as one's stamped, its plant on another. */
  let { editor, onclose }: { editor: Editor; onclose: () => void } = $props();

  let name = $state("");
  let library: LibraryEntry[] = $state([]);
  let libError = $state("");
  /** The template being stamped, and where each of its plant items goes. */
  let stamping = $state<Template | null>(null);
  let choice: Record<string, string> = $state({});
  let newTags: Record<string, string> = $state({});
  let sheetTitle = $state("");

  const section = $derived(editor.selectedSections.length === 1 ? editor.selectedSections[0]! : null);

  async function refreshLibrary() {
    try {
      library = await api.library();
      libError = "";
    } catch (e) {
      libError = (e as Error).message;
    }
  }
  void refreshLibrary();

  function saveSheet() {
    const n = name;
    if (editor.apply((p) => saveSheetTemplate(p, editor.pageId, n))) {
      name = "";
      editor.flash("Saved this sheet as a template");
    }
  }
  function saveSection() {
    if (!section) return;
    const n = name;
    const id = section.id;
    if (editor.apply((p) => saveSectionTemplate(p, editor.pageId, id, n || resolveFields(section.label, p)))) {
      name = "";
      editor.flash("Saved the section as a template");
    }
  }

  function startStamp(t: Template) {
    stamping = t;
    // Default: a new plant item per template plant, tagged like the original.
    choice = Object.fromEntries(t.plant.map((p) => [p.id, "new"]));
    newTags = Object.fromEntries(t.plant.map((p) => [p.id, ""]));
    sheetTitle = t.title;
  }

  function mapping(t: Template): PlantMapping | null {
    const out: PlantMapping = {};
    for (const p of t.plant) {
      const c = choice[p.id] ?? "same";
      if (c === "same") continue;
      if (c === "new") {
        const tag = (newTags[p.id] ?? "").trim();
        if (!tag) {
          editor.flash(`Give the new plant for ${p.tag} a tag`);
          return null;
        }
        out[p.id] = { newTag: tag };
      } else {
        out[p.id] = { plant: c };
      }
    }
    return out;
  }

  function doStamp() {
    const t = stamping;
    if (!t) return;
    const plant = mapping(t);
    if (!plant) return;
    if (t.kind === "sheet") {
      let pageId = "";
      let links: typeof editor.stampLinks = null;
      const title = sheetTitle;
      let left: PlantItem[] = [];
      if (
        editor.apply((p) => {
          const r = stampTemplate(p, t.id, { afterPageId: editor.pageId, plant, title });
          pageId = r.page.id;
          links = r.kept.length || r.relink.length ? { kept: r.kept, relink: r.relink } : null;
          left = r.left;
        })
      ) {
        editor.stampLinks = links;
        editor.setPage(pageId);
        editor.flash(`Stamped ${t.name} as a new sheet. Press Renumber to give it tags.${left.length ? ` ${leftOutText(editor.project, left, true)}` : ""}`);
        stamping = null;
        onclose();
      }
    } else {
      editor.stamp = { templateId: t.id, plant, size: t.size, name: t.name };
      editor.tool = "stamp";
      editor.placeSymbol = null;
      editor.flash("Click where the top-left corner of the section goes");
      stamping = null;
      onclose();
    }
  }

  // --- The list ------------------------------------------------------------------------------------------
  const COLS: GCol[] = [{ key: "name", label: "Name", w: 230 }, { key: "kind", label: "Kind", w: 80 }, { key: "plant", label: "Plant", w: 190 }, { key: "items", label: "Parts", w: 70 }, { key: "in", label: "In", w: 100 }, { key: "use", label: "", w: 90 }];
  const cap = (w: string) => w.charAt(0).toUpperCase() + w.slice(1);
  const rows = $derived<GRow[]>([
    ...editor.project.templates.map((t): GRow => ({ id: t.id, cells: { name: { text: t.name, strong: true }, kind: { text: cap(t.kind) }, plant: { text: t.plant.map((p) => p.tag).join(", ") }, items: { text: String(t.elements.length) }, in: { text: "This project" }, use: { text: "", act: { text: "Stamp…", title: "A copy of it, for the plant you pick" } } } })),
    ...library.map((e): GRow => ({ id: `lib:${e.file}`, cells: { name: { text: e.name, strong: true }, kind: { text: cap(e.kind) }, plant: { text: e.plant.join(", ") }, items: { text: "" }, in: { text: "Library" }, use: { text: "", act: { text: "Import", title: "Bring it into this project, to stamp" } } } })),
  ]);
  const groups = $derived<GGroup[]>([{ key: "all", rows }]);
  const mine = (id: string) => editor.project.templates.find((t) => t.id === id);
  const theirs = (id: string) => library.find((e) => `lib:${e.file}` === id);
  function use(id: string) {
    const [t, e] = [mine(id), theirs(id)];
    if (t) startStamp(t);
    else if (e) void fromLibrary(e);
  }
  const rename = (sets: { row: GRow; value: string }[]) => void editor.apply((p) => sets.forEach((x) => mine(x.row.id) && renameTemplate(p, x.row.id, x.value)));
  function remove(rs: GRow[]) {
    const ids = rs.map((r) => r.id).filter(mine);
    if (ids.length) editor.apply((p) => ids.forEach((id) => deleteTemplate(p, id)));
    if (ids.length < rs.length) editor.flash("One in the library is a file in the library folder, next to the projects folder: take it out there");
  }
  const menuItems = (p: GPick) => {
    const id = new Set(p.rows.map((x) => x.row.id)).size === 1 ? p.rows[0]!.row.id : "";
    const t = mine(id);
    return [theirs(id) ? { label: "Import into this project", run: () => use(id) } : { label: "Stamp…", off: !t, run: () => use(id) }, { label: "Save a copy to the library", off: !t, run: () => t && void toLibrary(t), title: "A file in the library folder, for any project" }];
  };

  // --- As one's stamped ----------------------------------------------------------------------------------
  const PLANT_COLS: GCol[] = [{ key: "was", label: "In the template", w: 130 }, { key: "what", label: "What it is", w: 220 }, { key: "to", label: "Becomes", w: 240, drop: true }, { key: "tag", label: "New tag", w: 140 }];
  const said = (p: { tag: string; description: string }) => [p.tag, p.description].filter(Boolean).join(" ");
  const becomes = (p: Template["plant"][number]) => { const c = choice[p.id] ?? "same"; return c === "new" ? "New plant" : c === "same" ? "The same plant" : said(editor.project.plant.find((x) => x.id === c) ?? { tag: "", description: "" }); };
  const plantRows = $derived<GGroup[]>([
    {
      key: "all",
      rows: (stamping?.plant ?? []).map((p): GRow => ({ id: p.id, cells: { was: { text: p.tag, strong: true }, what: { text: p.description }, to: { text: becomes(p) }, tag: choice[p.id] === "new" ? { text: newTags[p.id] ?? "", ghost: "<tag>", ...((newTags[p.id] ?? "").trim() ? {} : { dot: { level: "todo" as const, title: "Give the new plant a tag" } }) } : { text: "", dead: true, title: "Only a new plant needs a tag" } } })),
    },
  ]);
  const plantChoices = (row: GRow, c: string): GChoices | undefined => (c !== "to" ? undefined : { strict: true, list: [{ text: "New plant", says: "tagged beside it" }, { text: "The same plant", says: stamping?.plant.find((p) => p.id === row.id)?.tag ?? "" }, ...editor.project.plant.filter((x) => x.id !== row.id && x.tag).map((x) => ({ text: said(x), group: "In this project" }))] });
  function setPlant(sets: { row: GRow; col: string; value: string }[]) {
    for (const { row, col, value } of sets) {
      if (col === "tag" && choice[row.id] === "new") newTags[row.id] = value.trim();
      if (col !== "to") continue;
      const v = value.trim().toLowerCase();
      const at = v.startsWith("new") ? "new" : v.startsWith("the same") || v === "same" ? "same" : editor.project.plant.find((x) => said(x).toLowerCase() === v || x.tag.toLowerCase() === v)?.id;
      if (at) choice[row.id] = at;
      else editor.flash(`${value.trim() || "Nothing"} isn't plant in this project`, undefined, { tone: "warning" });
    }
  }

  async function toLibrary(t: Template) {
    try {
      const { file } = await api.librarySave($state.snapshot(t) as Template);
      editor.flash(`Saved to the library as ${file}`);
      await refreshLibrary();
    } catch (e) {
      editor.flash(`Couldn't save to the library: ${(e as Error).message}`);
    }
  }

  async function fromLibrary(entry: LibraryEntry) {
    try {
      const t = await api.libraryLoad(entry.file);
      editor.apply((p) => importTemplate(p, t));
      editor.flash(`Imported ${t.name} into this project`);
    } catch (e) {
      editor.flash(`Couldn't import: ${(e as Error).message}`);
    }
  }
</script>

<Modal title="Templates" store="templates" {onclose} width={860}>
  {#if stamping}
    {@const t = stamping}
    <h3>Stamp “{t.name}”</h3>
    {#if t.plant.length === 0}
      <p class="hint">This template doesn't refer to any plant.</p>
    {:else}
      <p class="hint">Choose the plant for this copy. Labels, section titles and plant views follow it.</p>
      <div class="gridbox">
        <DataGrid groups={plantRows} cols={PLANT_COLS} label="The template's plant" store="templates.plant" editable={(row, c) => c === "to" || (c === "tag" && choice[row.id] === "new")} choices={plantChoices} onset={setPlant} flash={(m) => editor.flash(m)} />
      </div>
    {/if}
    {#if t.kind === "sheet"}
      <div class="row">
        <label class="grow-label">New sheet title <input data-codes="" bind:value={sheetTitle} /></label>
      </div>
      <p class="hint">Tip: type <code>{"{"}</code> in the sheet's title before it's saved as a template, and pick its plant's tag: each copy's title follows its own plant.</p>
    {/if}
    <div class="row end">
      <button onclick={() => (stamping = null)}>Back</button>
      <button class="primary" onclick={doStamp}>{t.kind === "sheet" ? "Stamp as a new sheet" : "Place on this sheet…"}</button>
    </div>
  {:else}
    <p class="hint">
      Draw a sheet or a section once, save it here, then stamp copies for other plant with fresh tags. Stamped copies don't
      change when the template does.
    </p>
    <div class="row">
      <input bind:value={name} placeholder="Template name" />
      <button onclick={saveSheet}>Save this sheet</button>
      <button onclick={saveSection} disabled={!section} title={section ? "" : "Select a section box first"}>Save selected section</button>
    </div>
    {#if libError}<p class="error">{libError}</p>{/if}
    {#if rows.length}
      <div class="gridbox">
        <DataGrid {groups} cols={COLS} label="Templates" store="templates" editable={(row, c) => c === "name" && !!mine(row.id)} onset={(sets) => rename(sets.filter((x) => x.col === "name"))} onact={(row) => use(row.id)} ondeleterows={remove} {menuItems} undo={() => editor.undo()} redo={() => editor.redo()} count="{editor.project.templates.length} in this project · {library.length} in the library" flash={(m) => editor.flash(m)} />
      </div>
    {:else}
      <p class="hint">None yet, here or in the library folder (next to the projects folder).</p>
    {/if}
  {/if}
</Modal>

<style>
  h3 {
    font-size: 14px;
    margin: 0 0 6px;
  }
  .row {
    display: flex;
    gap: 6px;
    align-items: center;
    margin: 8px 0;
  }
  .row.end {
    justify-content: flex-end;
    margin-bottom: 0;
  }
  .row input {
    flex: 1;
  }
  .gridbox {
    display: flex;
    flex-direction: column;
    height: min(360px, calc(100vh - 330px));
    min-height: 200px;
    border: 1px solid var(--line);
    border-radius: 6px;
    overflow: hidden;
    margin: 8px 0;
  }
  .grow-label {
    display: flex;
    align-items: center;
    gap: 6px;
    flex: 1;
    font-size: 13px;
  }
  .hint {
    font-size: 12px;
    color: var(--text-3);
    margin: 0;
  }
  .error {
    color: var(--error);
    font-size: 12px;
  }
</style>
