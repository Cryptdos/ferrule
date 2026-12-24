<script lang="ts">
  /**
   * The import's review (v0.9 E422, N1's board 4, ruled 23 Dec 2026, 18:26 to 18:53): one table for a points sheet, a
   * paste from a spreadsheet (v0.9 E419) and a network sheet (v0.9 E340's). Chips with each kind's count; *To start*, each
   * kind's decision; *For what's picked*, Take, Keep or Skip on the rows picked; each row's own *Take | Keep | Skip*, what
   * it is and what it does, a problem's fixes and a rename's *Add it as new*; every row's cells edited in place before
   * it's taken, the row reviewed again as it changes (the caller's); the rows the same folded away, *Show them*. Nothing
   * here changes the project: the caller takes what's decided, as one undo.
   */
  import type { Decision, RowKind } from "../../core/review";
  import { KIND_WORDS } from "../../core/review";
  import { held } from "../keys";

  export interface RvCol {
    key: string;
    label: string;
    /** Edited in place (18:51); a column with none is read only. */
    edit?: boolean;
    /** A narrow column. */
    narrow?: boolean;
  }
  export interface RvRow {
    id: string;
    line?: number;
    kind: RowKind;
    what: string;
    cells: Record<string, string>;
    fixes?: { label: string; col: string; value: string }[];
    from?: string;
  }

  let {
    rows,
    cols,
    decide,
    start = {},
    examples = 0,
    onstart,
    ondecide,
    onedit,
    onfix,
    onnew,
  }: {
    rows: RvRow[];
    cols: RvCol[];
    decide: (r: RvRow) => Decision;
    start?: Partial<Record<RowKind, Decision>>;
    examples?: number;
    onstart: (kind: RowKind, d: Decision) => void;
    ondecide: (ids: string[], d: Decision) => void;
    onedit: (id: string, col: string, value: string) => void;
    onfix: (id: string, col: string, value: string) => void;
    onnew: (id: string) => void;
  } = $props();

  const KINDS: RowKind[] = ["add", "change", "rename", "same", "problem", "gone"];
  let chip: RowKind | "" = $state("");
  let showSame = $state(false);
  let picked = $state(new Set<string>());
  let editing: { id: string; col: string } | null = $state(null);
  const counts = $derived(Object.fromEntries(KINDS.map((k) => [k, rows.filter((r) => r.kind === k).length])) as Record<RowKind, number>);
  const shown = $derived(rows.filter((r) => (chip ? r.kind === chip : r.kind !== "same" || showSame)));
  const startOf = (k: RowKind): Decision => start[k] ?? ({ add: "take", change: "take", rename: "take", same: "skip", problem: "skip", gone: "keep" } as const)[k];
  /** What a kind can be: a problem can't be taken, the same can't change anything. */
  const can = (k: RowKind): Decision[] => (k === "problem" ? ["keep", "skip"] : k === "same" ? ["keep", "skip"] : ["take", "keep", "skip"]);
  let last: string | null = null;
  /** A row picked as a Design list ticks one (v0.9 E337): Ctrl+click adds or takes one, Shift+click the range from the last. */
  function pick(e: MouseEvent, id: string) {
    const add = held(e, "list-tick");
    const range = held(e, "list-range") && last !== null && shown.some((r) => r.id === last);
    const next = new Set(add || range ? picked : []);
    if (range) {
      const ids = shown.map((r) => r.id);
      const [a, b] = [ids.indexOf(last!), ids.indexOf(id)].sort((x, y) => x - y);
      for (const i of ids.slice(a, b + 1)) next.add(i);
    } else if (add && next.has(id)) next.delete(id);
    else next.add(id);
    if (!range) last = id;
    picked = next;
  }
  function commit(id: string, col: string, value: string) {
    editing = null;
    onedit(id, col, value);
  }
</script>

<div class="rv">
  <div class="chips">
    <button class="chip" class:on={chip === ""} onclick={() => (chip = "")}>All {rows.length}</button>
    {#each KINDS as k (k)}
      {#if counts[k] || k !== "rename"}
        <button class="chip {k}" class:on={chip === k} onclick={() => (chip = chip === k ? "" : k)}><span class="tag {k}">{KIND_WORDS[k]}</span> {counts[k]}</button>
      {/if}
    {/each}
    {#if examples}<span class="said">{examples} example row{examples === 1 ? "" : "s"} skipped: their tags start #</span>{/if}
  </div>
  <div class="bar">
    <span class="said">To start:</span>
    {#each [["add", "adds"], ["change", "changes"], ["rename", "renames"], ["problem", "problems"], ["gone", "not in the file"]] as [k, label] (k)}
      <label class="start">{label}
        <select value={startOf(k as RowKind)} onchange={(e) => onstart(k as RowKind, e.currentTarget.value as Decision)}>
          {#each can(k as RowKind) as d (d)}<option value={d}>{d === "take" ? "Take" : d === "keep" ? "Keep" : "Skip"}</option>{/each}
        </select>
      </label>
    {/each}
    <span class="grow"></span>
    <span class="said">For what's picked:</span>
    {#each ["take", "keep", "skip"] as d (d)}
      <button disabled={!picked.size} onclick={() => ondecide([...picked], d as Decision)}>{d === "take" ? "Take" : d === "keep" ? "Keep" : "Skip"}</button>
    {/each}
  </div>
  <div class="scroll">
    <table>
      <thead>
        <tr>
          <th class="trio">This row</th>
          <th>What</th>
          <th class="num">Line</th>
          {#each cols as c (c.key)}<th class:narrow={c.narrow}>{c.label}</th>{/each}
          <th>What it does</th>
          <th></th>
        </tr>
      </thead>
      <tbody>
        {#each shown as r (r.id)}
          {@const d = decide(r)}
          <tr class:picked={picked.has(r.id)} class:skipped={d !== "take"} onclick={(e) => pick(e, r.id)}>
            <td class="trio" onclick={(e) => e.stopPropagation()}>
              <span class="seg">
                {#each can(r.kind) as x (x)}<button class:on={d === x} onclick={() => ondecide([r.id], x)}>{x === "take" ? "Take" : x === "keep" ? "Keep" : "Skip"}</button>{/each}
              </span>
            </td>
            <td><span class="tag {r.kind}">{KIND_WORDS[r.kind]}</span></td>
            <td class="num">{r.line ?? "–"}</td>
            {#each cols as c (c.key)}
              <td class:narrow={c.narrow} class="cell" class:editable={c.edit && r.kind !== "gone"}
                ondblclick={(e) => { if (c.edit && r.kind !== "gone") { e.stopPropagation(); editing = { id: r.id, col: c.key }; } }}
                title={c.edit && r.kind !== "gone" ? "Double-click to edit it before it's taken: the file's left as it is" : undefined}>
                {#if editing && editing.id === r.id && editing.col === c.key}
                  <!-- svelte-ignore a11y_autofocus -->
                  <input autofocus value={r.cells[c.key] ?? ""} onclick={(e) => e.stopPropagation()}
                    onkeydown={(e) => (e.key === "Enter" ? commit(r.id, c.key, e.currentTarget.value) : e.key === "Escape" ? (editing = null) : null)}
                    onblur={(e) => commit(r.id, c.key, e.currentTarget.value)} />
                {:else}{r.cells[c.key] ?? ""}{/if}
              </td>
            {/each}
            <td class="what" class:bad={r.kind === "problem"}>{r.what}</td>
            <td class="fixes" onclick={(e) => e.stopPropagation()}>
              {#each r.fixes ?? [] as f (f.label)}
                {#if r.kind === "rename"}<button onclick={() => onnew(r.id)}>{f.label}</button>{:else}<button onclick={() => onfix(r.id, f.col, f.value)}>{f.label}</button>{/if}
              {/each}
            </td>
          </tr>
        {:else}
          <tr><td colspan={cols.length + 5} class="said pad">Nothing to show.</td></tr>
        {/each}
        {#if !chip && counts.same && !showSame}
          <tr><td colspan={cols.length + 5} class="said pad">{counts.same} the same, not shown · <button class="link" onclick={() => (showSame = true)}>Show them</button></td></tr>
        {/if}
      </tbody>
    </table>
  </div>
</div>

<style>
  .rv {
    display: flex;
    flex-direction: column;
    gap: 8px;
    min-height: 0;
    flex: 1;
  }
  .chips,
  .bar {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 6px;
    font-size: 12px;
  }
  .chip {
    border-radius: 12px;
    padding: 1px 10px;
    font-size: 12px;
  }
  .chip.on {
    background: var(--picked);
    border-color: var(--accent);
    color: var(--accent);
  }
  .tag {
    display: inline-block;
    padding: 0 6px;
    border-radius: 3px;
    border: 1px solid var(--line-strong);
    font-size: 11px;
    line-height: 16px;
  }
  .tag.add {
    color: var(--good);
    border-color: var(--good);
  }
  .tag.change,
  .tag.rename {
    color: var(--accent);
    border-color: var(--accent);
  }
  .tag.problem {
    color: var(--error);
    border-color: var(--error);
  }
  .tag.gone,
  .tag.same {
    color: var(--text-2);
  }
  .said {
    color: var(--text-2);
    font-size: 12px;
  }
  .start {
    display: flex;
    align-items: center;
    gap: 4px;
    color: var(--text-2);
  }
  .grow {
    flex: 1;
  }
  .scroll {
    flex: 1;
    min-height: 120px;
    max-height: min(520px, calc(100vh - 380px));
    overflow: auto;
    border: 1px solid var(--line);
    border-radius: 5px;
  }
  table {
    width: 100%;
    border-collapse: collapse;
    font-size: 12px;
  }
  th,
  td {
    text-align: left;
    padding: 3px 8px;
    border-bottom: 1px solid var(--line);
    vertical-align: middle;
    white-space: nowrap;
  }
  th {
    position: sticky;
    top: 0;
    background: var(--raised);
    z-index: 1;
    font-weight: 600;
  }
  td.what {
    white-space: normal;
    min-width: 220px;
  }
  td.what.bad {
    color: var(--error);
  }
  .num {
    text-align: right;
    color: var(--text-3);
  }
  tr.picked td {
    background: var(--picked);
  }
  tr.skipped td.cell,
  tr.skipped td.what {
    color: var(--text-3);
  }
  td.editable {
    cursor: text;
  }
  td.editable:hover {
    outline: 1px dashed var(--line-strong);
    outline-offset: -2px;
  }
  td input {
    width: 100%;
    min-width: 6em;
    font-size: 12px;
  }
  .seg {
    display: inline-flex;
  }
  .seg button {
    border-radius: 0;
    padding: 0 7px;
    font-size: 11px;
    line-height: 18px;
  }
  .seg button:first-child {
    border-radius: 3px 0 0 3px;
  }
  .seg button:last-child {
    border-radius: 0 3px 3px 0;
  }
  .seg button.on {
    background: var(--fill);
    border-color: var(--fill);
    color: var(--on-fill);
  }
  .fixes button {
    font-size: 11px;
    padding: 0 7px;
    line-height: 18px;
  }
  .link {
    border: none;
    background: none;
    padding: 0;
    color: var(--accent);
    cursor: pointer;
    font-size: 12px;
  }
  .pad {
    padding: 8px;
  }
</style>
