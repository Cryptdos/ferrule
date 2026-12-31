<script lang="ts">
  /**
   * The checks ticked as a panel's built and inspected (v0.9 E872, asked for 31 Dec 2026, 18:23: "tuck these checks behind a
   * helper window where + a new line can be added for each entry"), from *Project details*: a list at the left, the picked
   * one's checks beside it, one a line in the one grid every table's on. Typed at its foot, one's added; dragged by its number,
   * it's moved; a list copied from anywhere is pasted as so many lines.
   */
  import { CHECKLISTS, checklist, setChecklist, type Checklist } from "../../core/projectrows";
  import type { Editor } from "../editor.svelte";
  import type { GCol, GGroup, GRow } from "../gridtypes";
  import DataGrid from "./DataGrid.svelte";
  import Modal from "./Modal.svelte";

  let { editor, at, onclose }: { editor: Editor; at: Checklist; onclose: () => void } = $props();

  let picked: Checklist = $derived(at);
  const lines = $derived(checklist(editor.project, picked));
  const COLS: GCol[] = [{ key: "check", label: "Check", w: 420, gives: true }];
  const groups = $derived<GGroup[]>([{ key: "all", rows: lines.map((l, i): GRow => ({ id: String(i), cells: { check: { text: l } } })), empty: { hint: "", cols: { check: "Another check" }, ghost: { check: "<another check>" } } }]);
  let grid: DataGrid | undefined = $state();
  const put = (to: readonly string[]) => editor.apply((p) => setChecklist(p, picked, to));
  const nums = (rows: GRow[]) => rows.map((r) => Number(r.id));
  function set(sets: { row: GRow; value: string }[]) {
    const to = new Map(sets.map((s) => [Number(s.row.id), s.value]));
    put(lines.map((l, i) => to.get(i) ?? l));
  }
  function add(more: string[], from = lines.length): string | undefined {
    const n = from + more.filter((x) => x.trim()).length - 1;
    return n >= from && put([...lines.slice(0, from), ...more, ...lines.slice(from)]) ? String(n) : undefined;
  }
  function move(rows: GRow[], before: number) {
    const them = new Set(nums(rows));
    const at = lines.slice(0, before).filter((_, i) => !them.has(i)).length;
    const rest = lines.filter((_, i) => !them.has(i));
    put([...rest.slice(0, at), ...lines.filter((_, i) => them.has(i)), ...rest.slice(at)]);
  }
</script>

<Modal title="Inspection and finishing checks" store="checklists" width={920} vh={60} fill {onclose}>
  <div class="cview">
    <div class="pt-slist">
      <div class="pt-lhead"><strong>Checks</strong></div>
      {#each CHECKLISTS as c (c.id)}
        <button class="pt-srow" class:picked={picked === c.id} onclick={() => (picked = c.id)}>
          <span class="name">{c.name}<span class="n">{checklist(editor.project, c.id).length}</span></span>
          <span class="ssub">{c.on}</span>
        </button>
      {/each}
    </div>
    <div class="cgrid">
      {#key picked}
        <DataGrid
          bind:this={grid}
          {groups}
          cols={COLS}
          label="{CHECKLISTS.find((c) => c.id === picked)?.name}: its checks"
          store="checklist"
          ordered
          editable={() => true}
          onset={set}
          onadd={() => grid?.toEmpty("check")}
          onempty={(_g, _c, v) => add([v])}
          onpast={(ls) => void add(ls.map((l) => l.check ?? ""))}
          together={(fn) => editor.together(fn)}
          ondeleterows={(rs) => { const them = new Set(nums(rs)); put(lines.filter((_, i) => !them.has(i))); }}
          onmoverows={(rs, before) => move(rs, before ? Number(before.id) : lines.length)}
          onmove={(rs, dir) => { const ns = nums(rs); move(rs, dir < 0 ? Math.min(...ns) - 1 : Math.max(...ns) + 2); }}
          undo={() => editor.undo()}
          redo={() => editor.redo()}
          count="{lines.length} check{lines.length === 1 ? '' : 's'}"
          flash={(m) => editor.flash(m)}
        />
      {/key}
    </div>
  </div>
</Modal>

<style>
  .cview {
    display: grid;
    grid-template-columns: 240px minmax(0, 1fr);
    gap: 12px;
    flex: 1;
    min-height: 0;
  }
  .pt-srow {
    display: grid;
    gap: 2px;
    width: 100%;
    padding: 7px 10px;
    border: none;
    border-bottom: 1px solid var(--line);
    border-radius: 0;
    background: none;
    text-align: left;
    cursor: pointer;
  }
  .name {
    display: flex;
    gap: 6px;
  }
  .n {
    margin-left: auto;
    color: var(--text-3);
  }
  .ssub {
    font-size: 12px;
    color: var(--text-2);
  }
  .cgrid {
    display: flex;
    flex-direction: column;
    min-width: 0;
    min-height: 0;
    border: 1px solid var(--line);
    border-radius: 6px;
    overflow: hidden;
  }
</style>
