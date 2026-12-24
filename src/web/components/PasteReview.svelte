<script lang="ts">
  /**
   * A paste into the plant grid (v0.9 E419, 18:38), reviewed before any of it goes in, as an import is (E422): your words,
   * a catch step before data is polluted, better than an undo after. Each pasted row against the project, an Add, a
   * Change or a Problem (a row whose tag is already in the project is a change, not new plant); Take, Keep or Skip, its
   * cells edited in place; *Take n rows* takes them, one undo. *Back* leaves it, nothing taken.
   */
  import { REVIEW_COLS, applyReview, decisionOf, reviewRows, reviewSummary, type Decision, type RawRow, type RCol, type RowKind } from "../../core/review";
  import type { Editor } from "../editor.svelte";
  import Modal from "./Modal.svelte";
  import ReviewTable from "./ReviewTable.svelte";

  let { editor, raw, where, onclose }: { editor: Editor; raw: RawRow[]; where: string; onclose: () => void } = $props();

  let edits: Record<string, Record<string, string>> = $state({});
  let decided: Record<string, Decision> = $state({});
  let start: Partial<Record<RowKind, Decision>> = $state({});
  let asNew = $state(new Set<string>());
  const snap = () => $state.snapshot(editor.project) as typeof editor.project;
  const rows = $derived(reviewRows(snap(), raw, { edits: edits as Record<string, Partial<Record<RCol, string>>>, asNew }));
  const decide = (r: { id: string; kind: RowKind }) => decisionOf(r as never, decided, start);
  const summary = $derived(reviewSummary(rows, decide as never));
  const cols = REVIEW_COLS.filter(([k]) => k !== "form").map(([k, label]) => ({ key: k, label: k === "type" ? "IO" : label, edit: true, narrow: k === "type" }));
  const edit = (id: string, col: string, value: string) => (edits = { ...edits, [id]: { ...(edits[id] ?? {}), [col]: value } });

  function take() {
    const ds = $state.snapshot(decided) as Record<string, Decision>;
    const st = $state.snapshot(start) as Partial<Record<RowKind, Decision>>;
    const rs = $state.snapshot(rows) as never;
    const said = summary.said.replace(/ · one undo$/, "");
    if (!editor.apply((p) => void applyReview(p, rs, (r) => decisionOf(r, ds, st)))) return;
    editor.flash(`Pasted: ${said}. Undo puts it all back.`);
    onclose();
  }
</script>

<Modal title="Paste · {raw.length} row{raw.length === 1 ? '' : 's'} into {where}" store="design-paste" width={1180} {onclose}>
  <div class="body">
    <p class="hint">Reviewed before any of it goes in, as an import is.</p>
    <ReviewTable
      {rows}
      {cols}
      {decide}
      {start}
      onstart={(k, d) => (start = { ...start, [k]: d })}
      ondecide={(ids, d) => (decided = { ...decided, ...Object.fromEntries(ids.map((id) => [id, d])) })}
      onedit={edit}
      onfix={edit}
      onnew={(id) => {
        const r = rows.find((x) => x.id === id);
        if (r) asNew = new Set([...asNew, r.cells.tag ?? ""]);
      }}
    />
  </div>
  <div class="foot">
    <span class="said">{summary.said}</span>
    <span class="grow"></span>
    <button onclick={onclose}>Back</button>
    <button class="primary" disabled={!summary.taking} title={summary.taking ? summary.said : "Nothing to take"} onclick={take}>Take {summary.taking} row{summary.taking === 1 ? "" : "s"}</button>
  </div>
</Modal>

<style>
  .body {
    display: flex;
    flex-direction: column;
    gap: 10px;
    padding: 12px 16px;
    min-height: 200px;
  }
  .hint {
    font-size: 12px;
    color: var(--text-3);
    margin: 0;
  }
  .said {
    font-size: 12px;
    color: var(--text-2);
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
