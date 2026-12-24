<script lang="ts">
  /**
   * A paste into the network grid (v0.9 E420), reviewed before any of it goes in, as a network sheet is (E422's review
   * for E340's sheet): each row a device on its network, *Add*, *Change* or *Same*, its cells edited in place; *Take n
   * rows* takes them, one undo; *Back* leaves it, nothing taken.
   */
  import { NET_REVIEW_COLS, applyNetReview, netReviewRows, type NetRCol } from "../../core/netreview";
  import { decisionOf, reviewSummary, type Decision, type RowKind } from "../../core/review";
  import type { readNetworkFile } from "../../core/importnetworks";
  import type { Editor } from "../editor.svelte";
  import Modal from "./Modal.svelte";
  import ReviewTable from "./ReviewTable.svelte";

  let { editor, read, where, onclose }: { editor: Editor; read: ReturnType<typeof readNetworkFile>; where: string; onclose: () => void } = $props();

  let edits: Record<string, Record<string, string>> = $state({});
  let decided: Record<string, Decision> = $state({});
  let start: Partial<Record<RowKind, Decision>> = $state({});
  const snap = () => $state.snapshot(editor.project) as typeof editor.project;
  const rows = $derived(netReviewRows(snap(), read, edits as Record<string, Partial<Record<NetRCol, string>>>));
  const decide = (r: { id: string; kind: RowKind }) => decisionOf(r as never, decided, start);
  const summary = $derived(reviewSummary(rows as never, decide as never));
  const cols = NET_REVIEW_COLS.map(([k, label]) => ({ key: k, label, edit: true, narrow: k === "kind" }));
  const edit = (id: string, col: string, value: string) => (edits = { ...edits, [id]: { ...(edits[id] ?? {}), [col]: value } });

  function take() {
    const ds = $state.snapshot(decided) as Record<string, Decision>;
    const st = $state.snapshot(start) as Partial<Record<RowKind, Decision>>;
    const e = $state.snapshot(edits) as Record<string, Partial<Record<NetRCol, string>>>;
    const byId = new Map(rows.map((x) => [x.id, x]));
    const said = summary.said.replace(/ · one undo$/, "");
    if (!editor.apply((p) => void applyNetReview(p, read, e, (id) => decisionOf(byId.get(id) as never, ds, st)))) return;
    editor.flash(`Pasted: ${said}. Undo puts it all back.`);
    onclose();
  }
</script>

<Modal title="Paste · {read.rows.length} row{read.rows.length === 1 ? '' : 's'} into {where}" store="design-net-paste" width={1100} {onclose}>
  <div class="body">
    <p class="hint">Reviewed before any of it goes in, as a network sheet is.</p>
    <ReviewTable {rows} {cols} {decide} {start} onstart={(k, d) => (start = { ...start, [k]: d })} ondecide={(ids, d) => (decided = { ...decided, ...Object.fromEntries(ids.map((id) => [id, d])) })} onedit={edit} onfix={edit} onnew={() => {}} />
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
