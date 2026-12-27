<script lang="ts">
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
  const revCols: { key: keyof Revision; label: string; w: string }[] = [
    { key: "rev", label: "Issue", w: "4em" },
    { key: "date", label: "Date", w: "7em" },
    { key: "drawnBy", label: "Drawn", w: "5em" },
    { key: "description", label: "Description", w: "auto" },
    { key: "status", label: "Status", w: "12em" },
  ];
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
    <table>
      <thead>
        <tr>
          {#each revCols as c (c.key)}<th style:width={c.w}>{c.label}</th>{/each}
          <th></th>
        </tr>
      </thead>
      <tbody>
        {#each editor.project.revisions as r, i (i)}
          <tr>
            {#each revCols as c (c.key)}
              <td>
                {#if c.key === "status"}
                  <!-- One of five (v0.9 E377): the title block shows it as its dot. -->
                  <select value={r.status} onchange={(e) => editor.apply((p) => updateRevision(p, i, { status: e.currentTarget.value as Revision["status"] }))}>
                    {#each REVISION_STATUSES as s (s)}<option value={s}>{s}</option>{/each}
                  </select>
                {:else}
                <input
                  value={r[c.key]}
                  onchange={(e) => {
                    const v = e.currentTarget.value;
                    editor.apply((p) => updateRevision(p, i, { [c.key]: v }));
                  }}
                />
                {/if}
              </td>
            {/each}
            <td><button class="danger" title="Remove" onclick={() => editor.apply((p) => deleteRevision(p, i))}>✕</button></td>
          </tr>
        {/each}
      </tbody>
    </table>
    <div class="row">
      <button
        onclick={() =>
          editor.apply((p) => addRevision(p, { date: dateText(), drawnBy: p.project.drawnBy }))}
        >Add revision</button
      >
      <span class="hint">The latest five show in the title block, newest at the bottom; the latest's status is its filled dot.</span>
    </div>
</Modal>

<style>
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
    grid-template-columns: 1fr 1fr 1fr;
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
