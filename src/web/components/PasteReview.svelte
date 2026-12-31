<script lang="ts">
  /**
   * A paste into a table (v0.9 E419, 18:38; any table's since E792), reviewed before any of it goes in, as an import is
   * (E422): a catch step before data is polluted, better than an undo after. Each pasted row against the project, an Add, a
   * Change or a Problem, ticked to be taken, its cells edited in place; *Take n rows* takes them, one undo. *Back* leaves
   * it, nothing taken. What's reviewed, and how it's taken, are its owner's.
   */
  import type { Project } from "../../core/model";
  import { decisionOf, reviewSummary, type Decision, type RowKind } from "../../core/review";
  import type { Editor } from "../editor.svelte";
  import type { GChoices, GCol } from "./DataGrid.svelte";
  import Modal from "./Modal.svelte";
  import ReviewTable, { type RvRow } from "./ReviewTable.svelte";

  type Edits = Record<string, Record<string, string>>;
  let {
    editor,
    n,
    where,
    hint,
    store,
    cols,
    review,
    choices,
    left,
    take,
    onclose,
  }: {
    editor: Editor;
    /** How many rows were pasted, and into what. */
    n: number;
    where: string;
    hint: string;
    store: string;
    cols: GCol[];
    /** The rows against the project, with what's been put right in them here, and those taken as new and not a rename. */
    review: (project: Project, edits: Edits, asNew: ReadonlySet<string>) => RvRow[];
    choices?: (r: RvRow, col: string) => GChoices | undefined;
    /** What becomes of a wrong value taken as it is, where it isn't kept and flagged. */
    left?: string;
    /** Those ticked, put in. */
    take: (project: Project, rows: RvRow[], edits: Edits, taken: (r: RvRow) => boolean) => void;
    onclose: () => void;
  } = $props();

  let edits: Edits = $state({});
  let decided: Record<string, Decision> = $state({});
  let asNew = $state(new Set<string>());
  const rows = $derived(review($state.snapshot(editor.project) as Project, edits, asNew));
  const decide = (r: { id: string; kind: RowKind }) => decisionOf(r, decided);
  const summary = $derived(reviewSummary(rows as never, decide as never));

  function takeThem() {
    const [ds, es, rs] = [$state.snapshot(decided) as Record<string, Decision>, $state.snapshot(edits) as Edits, rows];
    const said = summary.said.replace(/ · one undo$/, "").replace(/^Takes /, "");
    if (!editor.apply((p) => take(p, rs, es, (r) => decisionOf(r, ds) === "take"))) return;
    editor.flash(`Pasted: ${said}. Undo puts it all back.`);
    onclose();
  }
</script>

<Modal title="Paste · {n} row{n === 1 ? '' : 's'} into {where}" store="design-paste" width={1180} {onclose}>
  <div class="body">
    <p class="hint">{hint}</p>
    <div class="rbox">
      <ReviewTable
        {rows}
        {cols}
        {decide}
        {store}
        {choices}
        {left}
        ondecide={(ids, d) => (decided = { ...decided, ...Object.fromEntries(ids.map((id) => [id, d])) })}
        onedit={(sets) => {
          const next = { ...edits };
          for (const s of sets) next[s.id] = { ...(next[s.id] ?? {}), [s.col]: s.value };
          edits = next;
        }}
        onnew={(id) => {
          const r = rows.find((x) => x.id === id);
          if (r) asNew = new Set([...asNew, r.cells.tag ?? ""]);
        }}
      />
    </div>
  </div>
  <div class="foot">
    <span class="said">{summary.said}</span>
    <span class="grow"></span>
    <button onclick={onclose}>Back</button>
    <button class="primary" disabled={!summary.taking} title={summary.taking ? summary.said : "Nothing to take"} onclick={takeThem}>Take {summary.taking} row{summary.taking === 1 ? "" : "s"}</button>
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
  .rbox {
    display: flex;
    flex: 1;
    height: min(420px, 48vh);
    min-width: 0;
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
