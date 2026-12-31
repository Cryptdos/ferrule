<script lang="ts">
  /**
   * *Project details* (v0.9 E855, ruled 31 Dec 2026, 17:01): a property list, as everything else has: in groups, searched, what
   * each line's for at its foot (`projectrows.ts`). Its checks are a line each, in a window of their own (E872); its
   * revisions the grid under it, which fits its window (E871).
   */
  import DataGrid, { type GCol, type GGroup, type GRow } from "./DataGrid.svelte";
  import ChecklistWindow from "./ChecklistWindow.svelte";
  import PropGrid from "./PropGrid.svelte";
  import RowField from "./RowField.svelte";
  import { addRevision, deleteRevision, updateRevision } from "../../core/ops";
  import { projectRows, putLogo, setProjectRow, type Checklist } from "../../core/projectrows";
  import type { GridRow } from "../../core/grid";
  import { readImage } from "../images";
  import { REVISION_STATUSES, dateText, type Revision } from "../../core/model";
  import { api } from "../api";
  import type { Editor } from "../editor.svelte";
  import Modal from "./Modal.svelte";

  let { editor, onclose }: { editor: Editor; onclose: () => void } = $props();

  /** A picture for the title block's logo box (chosen, dropped or pasted). */
  async function useLogo(file: Blob | undefined) {
    if (!file) return;
    try {
      const img = await readImage(file);
      editor.apply((p) => putLogo(p, img));
    } catch (e) {
      editor.flash((e as Error).message);
    }
  }
  const rows = $derived(projectRows(editor.project, editor.filePath));
  /** The list of checks open in its window. */
  let checks = $state<{ at: Checklist } | null>(null);
  function link(to: string) {
    if (to === "reveal") void api.reveal(editor.project.id).catch((e) => editor.flash((e as Error).message));
    else if (to.startsWith("checks:")) checks = { at: to.slice(7) as Checklist };
  }

  /** The revisions, on the grid (E816): in their order, the next one's row at the foot; a long description gives way to the rest (E871). */
  const REV_COLS: GCol[] = [{ key: "rev", label: "Issue", w: 60, least: 56 }, { key: "date", label: "Date", w: 110, least: 100, date: true }, { key: "drawnBy", label: "Drawn", w: 80, least: 70 }, { key: "description", label: "Description", w: 260, least: 140, gives: true }, { key: "status", label: "Status", w: 170, least: 150, drop: true }];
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

<Modal title="Project details" width={800} vh={86} fill {onclose}>
  <div class="pview">
    <div class="plist"><PropGrid {rows} onchange={(id, value) => editor.apply((p) => setProjectRow(p, id, value))} onlink={link} onpicture={(_id, act) => ("add" in act ? void useLogo(act.add[0]) : void editor.apply((p) => putLogo(p, null)))} {held} label="The project's details" /></div>
    <div class="rhead"><strong>Revisions</strong><span class="hint">The latest five print in the title block, the newest at the bottom; the latest's status is its filled dot.</span></div>
    <div class="revs">
      <DataGrid groups={revs} cols={REV_COLS} label="Revisions" store="revisions" ordered editable={() => true} choices={(_r, c) => (c === "status" ? { strict: true, list: REVISION_STATUSES.map((text) => ({ text })) } : undefined)} onset={setRevs} together={(fn) => editor.together(fn)} onpast={(lines) => void editor.apply((p) => lines.forEach((l) => addRevision(p, issued(l))))} onempty={(_g, c, v) => (editor.apply((p) => addRevision(p, issued({ [c]: v }))) ? String(editor.project.revisions.length - 1) : undefined)} emptyChoices={(c) => (c === "status" ? { strict: true, list: REVISION_STATUSES.map((text) => ({ text })) } : undefined)} ondeleterows={(rs) => void editor.apply((p) => rs.map((r) => Number(r.id)).sort((a, b) => b - a).forEach((i) => deleteRevision(p, i)))} undo={() => editor.undo()} redo={() => editor.redo()} count="{editor.project.revisions.length} issue{editor.project.revisions.length === 1 ? '' : 's'}" flash={(m) => editor.flash(m)} />
    </div>
  </div>
</Modal>
{#if checks}<ChecklistWindow {editor} at={checks.at} onclose={() => (checks = null)} />{/if}

<!-- Characters only (v0.8 E306): a project detail is what the fields read, so it holds none itself. -->
{#snippet held(r: GridRow)}<RowField {editor} fields={false} date={/Date$/.test(r.id) ? `the ${r.label.toLowerCase()}` : ""} value={r.value} onchange={(v) => editor.apply((p) => setProjectRow(p, r.id, v))} />{/snippet}

<style>
  .pview {
    display: flex;
    flex-direction: column;
    flex: 1;
    min-height: 0;
  }
  /* The list has the room there is; the revisions under it, in sight as it's opened. */
  .plist {
    display: flex;
    flex-direction: column;
    flex: 1 1 0;
    min-height: 160px;
    border: 1px solid var(--line);
    border-radius: 6px;
    overflow: hidden;
  }
  .plist > :global(*) {
    flex: 1;
    min-height: 0;
  }
  .rhead {
    display: flex;
    align-items: baseline;
    gap: 10px;
    margin: 12px 0 6px;
  }
  .hint {
    font-size: 12px;
    color: var(--text-2);
  }
  .revs {
    display: flex;
    flex-direction: column;
    flex: 0 1 200px;
    min-height: 120px;
    border: 1px solid var(--line);
    border-radius: 6px;
    overflow: hidden;
  }
</style>
