<script lang="ts">
  import DataGrid, { type GCol, type GGroup, type GRow } from "./DataGrid.svelte";
  import FieldInput from "./FieldInput.svelte";
  import { setNumberingLock } from "../../core/locks";
  import { addAsset, addRevision, deleteRevision, setLogo, setShowPanWays, updateProjectInfo, updateRevision } from "../../core/ops";
  import { readImage } from "../images";
  import { BACKUP_LIMITS, FINISHING_PARTS, REVISION_STATUSES, dateText, type Revision } from "../../core/model";
  import { parseBackups } from "../../core/validate";
  import { PROJECT_FIELDS } from "../../core/fields";
  import { api } from "../api";
  import type { Editor } from "../editor.svelte";
  import Modal from "./Modal.svelte";

  let { editor, onclose }: { editor: Editor; onclose: () => void } = $props();

  /** A picture for the title block's logo box (chosen, dropped or pasted). */
  async function useLogo(file: Blob | undefined) {
    if (!file) return;
    try {
      const img = await readImage(file);
      editor.apply((p) => setLogo(p, addAsset(p, img)));
    } catch (e) {
      editor.flash((e as Error).message);
    }
  }
  const logo = $derived(editor.project.logo ? editor.project.assets?.[editor.project.logo] : undefined);

  /** The project's details: the one list the field picker reads too (v0.8 E176). */
  const fields = PROJECT_FIELDS;
  /** A file's name, and its folder, from its path (Windows or anywhere else). */
  const fileOf = (path: string) => path.split(/[\\/]/).pop() ?? "";
  const folderOf = (path: string) => path.slice(0, Math.max(0, path.length - fileOf(path).length - 1));
  /** The revisions, on the grid (E816): in their order, the next one's row at the foot. */
  const REV_COLS: GCol[] = [{ key: "rev", label: "Issue", w: 60 }, { key: "date", label: "Date", w: 110, date: true }, { key: "drawnBy", label: "Drawn", w: 80 }, { key: "description", label: "Description", w: 260 }, { key: "status", label: "Status", w: 170, drop: true }];
  const revs = $derived<GGroup[]>([{ key: "all", rows: editor.project.revisions.map((r, i) => ({ id: String(i), cells: Object.fromEntries(REV_COLS.map((c) => [c.key, { text: String(r[c.key as "rev"] ?? ""), ...(c.key === "rev" ? { strong: true } : {}) }])) })), empty: { hint: "", cols: Object.fromEntries(REV_COLS.map((c) => [c.key, "The next issue"])), ghost: { rev: "<next>" } } }]);
  const statusOf = (v: string) => REVISION_STATUSES.find((s) => s.toLowerCase() === v.trim().toLowerCase());
  /** Today, its year as short as the last one's has it. */
  const today = () => (/[/.\- ]\d{2}\s*$/.test(editor.project.revisions.at(-1)?.date ?? "") ? dateText().replace(/\d\d(\d\d)$/, "$1") : dateText());
  /** What's typed of a new one, the rest as it comes: today's date, and who draws it. */
  const issued = (l: Record<string, string>): Partial<Revision> => ({ date: today(), drawnBy: editor.project.project.drawnBy, ...Object.fromEntries(Object.entries(l).filter(([k, v]) => v.trim() && k !== "status")), ...(statusOf(l.status ?? "") ? { status: statusOf(l.status!) } : {}) });
  const setRevs = (sets: { row: GRow; col: string; value: string }[]) => void editor.apply((p) => sets.forEach((x) => updateRevision(p, Number(x.row.id), { [x.col]: x.col === "status" ? (statusOf(x.value) ?? (x.value as Revision["status"])) : x.value })));
</script>

<svelte:window
  onpaste={(e) => {
    const f = [...(e.clipboardData?.files ?? [])].find((x) => x.type.startsWith("image/"));
    if (f) {
      e.preventDefault();
      void useLogo(f);
    }
  }}
/>

<Modal title="Project details" {onclose}>
    <p class="hint">These fill the title block on every sheet. Sheet titles are set per sheet.</p>
    <div class="grid">
      {#each fields as f (f.key)}
        {#if f.typed}
        <label>
          {f.label}
          <!-- Characters only (v0.8 E306): a project detail is what the fields read, so it holds none itself. -->
          <FieldInput
            {editor}
            fields={false}
            date={/Date$/.test(f.key) ? `the ${f.label.toLowerCase()}` : ""}
            value={editor.project.project[f.key] ?? ""}
            onchange={(v) => editor.apply((p) => updateProjectInfo(p, { [f.key]: v }))}
          />
        </label>
        {:else}
          <!-- The panel's serial number (v0.8 E7): made with the project, never typed; printed under every sheet's title block. -->
          <label class="serial" title={"Made once when the project was made, and never typed: a copy gets a new one, a rename or a restored backup keeps it. Printed small under every sheet's title block, and {project:serialNo} in any text"}>
            {f.label}
            <input value={editor.project.project.serialNo} readonly disabled />
          </label>
        {/if}
      {/each}
    </div>
    <!-- Which file this is, and where (v0.8 E188): read only, nothing kept in the file for it. -->
    {#if editor.filePath}
      <div class="file">
        <label>File <input value={fileOf(editor.filePath)} readonly /></label>
        <label>Folder <input value={folderOf(editor.filePath)} readonly title={folderOf(editor.filePath)} /></label>
        <button
          title="Open the folder it's in, with the file picked, on the computer Ferrule runs on"
          onclick={() => api.reveal(editor.project.id).catch((e) => editor.flash((e as Error).message))}>Show in folder</button
        >
      </div>
    {/if}
    <h3>Logo</h3>
    <div
      class="logo"
      role="region"
      aria-label="Title block logo"
      ondragover={(e) => e.preventDefault()}
      ondrop={(e) => {
        e.preventDefault();
        void useLogo([...(e.dataTransfer?.files ?? [])].find((f) => f.type.startsWith("image/")));
      }}
    >
      {#if logo}
        <img src={logo.data} alt="Logo" />
      {:else}
        <span class="hint">No logo. Choose one, drop one here, or paste one (<kbd>Ctrl+V</kbd>) while this is open.</span>
      {/if}
      <div class="logo-buttons">
        <label class="button">
          {logo ? "Change…" : "Choose…"}
          <input
            type="file"
            accept="image/*"
            hidden
            onchange={(e) => {
              const f = e.currentTarget.files?.[0];
              e.currentTarget.value = "";
              void useLogo(f);
            }}
          />
        </label>
        {#if logo}<button class="danger" onclick={() => editor.apply((p) => setLogo(p, null))}>Remove</button>{/if}
      </div>
    </div>
    <h3>GA devices</h3>
    <label class="inline">
      <input
        type="checkbox"
        checked={editor.project.useDeviceLibrary !== false}
        onchange={(e) => {
          const on = e.currentTarget.checked;
          editor.apply((p) => {
            if (on) delete p.useDeviceLibrary;
            else p.useDeviceLibrary = false;
          });
        }}
      />
      Use the shared device library (sizes, pictures)
    </label>
    <p class="hint">Off: only this project's own devices are offered. Devices already in use stay.</p>
    <h3>Backups</h3>
    <div class="backups">
      <label class="inline">
        A copy at most every
        <input
          type="number"
          min={BACKUP_LIMITS.every.min}
          max={BACKUP_LIMITS.every.max}
          value={editor.project.backups.every}
          onchange={(e) => {
            const every = parseBackups({ ...editor.project.backups, every: e.currentTarget.valueAsNumber }).every;
            e.currentTarget.value = String(every);
            editor.apply((p) => (p.backups = { ...p.backups, every }));
          }}
        />
        minutes
      </label>
      <label class="inline">
        keeping the latest
        <input
          type="number"
          min={BACKUP_LIMITS.keep.min}
          max={BACKUP_LIMITS.keep.max}
          value={editor.project.backups.keep}
          onchange={(e) => {
            const keep = parseBackups({ ...editor.project.backups, keep: e.currentTarget.valueAsNumber }).keep;
            e.currentTarget.value = String(keep);
            editor.apply((p) => (p.backups = { ...p.backups, keep }));
          }}
        />
      </label>
    </div>
    <p class="hint">Copies are taken while the project changes, into <code>Backups</code> beside its file, the oldest going first. Keep none for no copies. They're restored from the project list's <em>Backups…</em>, into a new project.</p>
    <!-- The Inspection test sheet's general checks (v0.7 E35): one a line, added, reworded or removed here. -->
    <h3>Inspection checks</h3>
    <label>General checks on the Inspection test sheet, one a line
      <textarea rows="6" value={editor.project.inspectionChecks.join("\n")} onchange={(e) => {
        const list = e.currentTarget.value.split("\n").map((x) => x.trim()).filter(Boolean);
        editor.apply((p) => (p.inspectionChecks = list));
      }}></textarea>
    </label>
    <!-- The build pack's finishing checks (v0.9 E256): the same way, in their four parts. -->
    <h3>Finishing checks</h3>
    <p class="hint">What's ticked as the panel's built, one a line: each part at the end of the build pack's steps it belongs to, and all of it on the pack's last page, to verify it was done.</p>
    {#each FINISHING_PARTS as [k, name] (k)}
      <label>{name}{k === "whole" ? ", on the last page alone" : ""}
        <textarea rows={Math.max(2, editor.project.finishingChecks[k].length)} value={editor.project.finishingChecks[k].join("\n")} onchange={(e) => {
          const list = e.currentTarget.value.split("\n").map((x) => x.trim()).filter(Boolean);
          editor.apply((p) => (p.finishingChecks[k] = list));
        }}></textarea>
      </label>
    {/each}
    <!-- Over the per-item locks (v0.7 E27): set by the drafter when the numbers are final. -->
    <h3>Numbering</h3>
    <div class="row">
      <label class="inline" title="Every tag, terminal number and wire number that exists is kept through Renumber; something added since is numbered by where it is, never taking a number that's held. A part, wire or plant can be released in its Properties.">
        <input type="checkbox" checked={!!editor.project.numberingLock} onchange={(e) => editor.apply((p) => setNumberingLock(p, e.currentTarget.checked))} />
        Lock numbering
      </label>
      {#if editor.project.numberingLock}
        <span class="hint">{editor.project.numberingLock.at ? `Locked at issue ${editor.project.numberingLock.at}` : "Locked"}: Renumber numbers only what's added since, and what's released.</span>
      {:else}
        <span class="hint">Off: Renumber numbers everything not locked by hand. Turn it on when the numbers are final.</span>
      {/if}
    </div>
    <!-- The sheets' drawing (v0.9 E153): on in a new project (v0.9 E186). -->
    <h3>On the sheets</h3>
    <div class="row">
      <label class="inline" title="A device on a pan assembly's way says which way beside its tag: F3 · 1L1. A rail on the pan's own lines carries its name (v0.9 E396): 16 (PAN_L1) · PAN1">
        <input type="checkbox" checked={!!editor.project.showPanWays} onchange={(e) => editor.apply((p) => setShowPanWays(p, e.currentTarget.checked))} />
        Show pan ways
      </label>
      <span class="hint">A breaker on a pan assembly's way reads <em>F3 · 1L1</em>, and a rail on its lines <em>16 (PAN_L1) · PAN1</em>.</span>
    </div>
    <h3>Revisions</h3>
    <div class="revs">
      <DataGrid groups={revs} cols={REV_COLS} label="Revisions" store="revisions" ordered editable={() => true} choices={(_r, c) => (c === "status" ? { strict: true, list: REVISION_STATUSES.map((text) => ({ text })) } : undefined)} onset={setRevs} onpast={(lines) => void editor.apply((p) => lines.forEach((l) => addRevision(p, issued(l))))} onempty={(_g, c, v) => (editor.apply((p) => addRevision(p, issued({ [c]: v }))) ? String(editor.project.revisions.length - 1) : undefined)} emptyChoices={(c) => (c === "status" ? { strict: true, list: REVISION_STATUSES.map((text) => ({ text })) } : undefined)} ondeleterows={(rs) => void editor.apply((p) => rs.map((r) => Number(r.id)).sort((a, b) => b - a).forEach((i) => deleteRevision(p, i)))} undo={() => editor.undo()} redo={() => editor.redo()} count="{editor.project.revisions.length} issue{editor.project.revisions.length === 1 ? '' : 's'}" flash={(m) => editor.flash(m)} />
    </div>
    <p class="hint">The latest five show in the title block, newest at the bottom, where the next one's typed: its letter, today's date and who draws it come by themselves. The latest's status is its filled dot.</p>
</Modal>

<style>
  .revs {
    display: flex;
    flex-direction: column;
    height: 230px;
    border: 1px solid var(--line);
    border-radius: 6px;
    overflow: hidden;
    margin-bottom: 6px;
  }
  .file {
    display: flex;
    gap: 8px;
    align-items: flex-end;
    margin: 8px 0 4px;
  }
  .file label {
    flex: 1;
    min-width: 0;
  }
  .file label:first-child {
    flex: 0 1 14em;
  }
  .file input {
    width: 100%;
    color: inherit;
    opacity: 0.8;
  }
  .cell {
    display: flex;
    align-items: center;
    gap: 2px;
  }
  .cell input {
    flex: 1;
    min-width: 0;
  }
  .backups {
    display: flex;
    gap: 14px;
    align-items: center;
  }
  .backups input {
    width: 4.5em;
  }
  label.inline {
    flex-direction: row;
    align-items: center;
    gap: 6px;
  }
  .logo {
    display: flex;
    align-items: center;
    gap: 12px;
    border: 1px dashed var(--line);
    padding: 8px;
    border-radius: 4px;
  }
  .logo img {
    max-height: 60px;
    max-width: 180px;
    object-fit: contain;
  }
  .logo-buttons {
    margin-left: auto;
    display: flex;
    gap: 6px;
  }
  label.button {
    border: 1px solid var(--line);
    border-radius: 4px;
    padding: 3px 8px;
    cursor: pointer;
    font-size: 13px;
  }
  h3 {
    font-size: 14px;
    margin: 16px 0 6px;
  }
  .grid {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 8px 12px;
  }
  label {
    display: flex;
    flex-direction: column;
    gap: 2px;
    font-size: 12px;
    color: var(--text-2);
  }
  table {
    width: 100%;
    border-collapse: collapse;
  }
  th {
    text-align: left;
    font-size: 12px;
    font-weight: normal;
    color: var(--text-2);
  }
  td input {
    width: 100%;
  }
  .row {
    display: flex;
    align-items: center;
    gap: 10px;
    margin-top: 8px;
  }
  .hint {
    font-size: 12px;
    color: var(--text-3);
    margin: 0;
  }
  .serial input {
    color: var(--text-3);
    background: var(--raised);
  }
</style>
