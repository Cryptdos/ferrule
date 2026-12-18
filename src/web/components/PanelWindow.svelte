<script lang="ts">
  /**
   * The Panel window (v0.9 E14), from Layout's bar: one place for the panel's settings, built to the Supplies window's
   * model, a list at the left and the picked one's page beside it. *Enclosure*, the
   * panel's size (v0.9 E85); *Rules of thumb*, Check's info lines and the pack's fixings; *Panel data* and *Build notes*, held once
   * for the panel, every Panel data table showing them following.
   */
  import { addPanelDataRow, movePanelDataRow, panelSet, type PanelSet } from "../../core/annotations";
  import { layoutRules } from "../../core/ga";
  import { setLayoutRules, setPanelSet, setPanelSize } from "../../core/ops";
  import type { Editor } from "../editor.svelte";
  import Modal from "./Modal.svelte";

  let { editor, onclose }: { editor: Editor; onclose: () => void } = $props();

  type Pick = "enclosure" | "rules" | PanelSet;
  const ROWS: { v: Pick; name: string; sub: string }[] = [
    { v: "enclosure", name: "Enclosure", sub: "Its width, height and depth" },
    { v: "rules", name: "Rules of thumb", sub: "Check's info lines, the pack's fixings" },
    { v: "panel", name: "Panel data", sub: "The assembly's ratings, for a Panel data table" },
    { v: "build", name: "Build notes", sub: "What the builder works to" },
  ];
  let picked: Pick = $state("enclosure");

  const num = (v: string) => Number(v);
  /** The panel's size (v0.9 E85): one box, every surface worked out from it. */
  const box = $derived(editor.project.panel);
  const lr = $derived(layoutRules(editor.project));

  /** A row of the set picked changed, added, moved or deleted: one edit, every table showing it following. */
  function setRows(which: PanelSet, rows: ReturnType<typeof panelSet>, merge?: string) {
    editor.apply((p) => setPanelSet(p, which, rows), merge ? { merge } : undefined);
  }
</script>

<Modal title="Panel" {onclose} width={980}>
  <div class="sview">
    <div class="slist">
      <div class="lhead"><strong>Panel</strong></div>
      {#each ROWS as r (r.v)}
        <button class="srow" class:picked={picked === r.v} onclick={() => (picked = r.v)}>
          <span>{r.name}</span>
          <span class="ssub">{r.sub}</span>
        </button>
      {/each}
    </div>
    <div class="spage">
      {#if picked === "enclosure"}
        <div class="card">
          <div class="chead"><strong>Enclosure</strong><span class="q" title="The panel is one box: its door, the door's inside, its left and right sides, its backplate, its top and its bottom are always there, each worked out from this">?</span></div>
          {#if box}
            <div class="grid">
              <label>Width (mm)<input type="number" min="50" step="10" value={box.w} onchange={(e) => editor.apply((p) => setPanelSize(p, { w: num(e.currentTarget.value) }))} /></label>
              <label>Height (mm)<input type="number" min="50" step="10" value={box.h} onchange={(e) => editor.apply((p) => setPanelSize(p, { h: num(e.currentTarget.value) }))} /></label>
              <label title="Front to back, inside: its sides, its top and its bottom are worked out from it, and Check reads parts' depths against it">Depth (mm)<input type="number" min="20" step="10" value={box.d} onchange={(e) => editor.apply((p) => setPanelSize(p, { d: num(e.currentTarget.value) }))} /></label>
            </div>
            <p class="hint">Inside sizes. A backplate is drawn 25 mm in from its enclosure's edges unless typed over in its settings. What's added or taken away comes off the right and the foot: nothing laid out moves.</p>
          {/if}
        </div>
      {:else if picked === "rules"}
        <div class="card">
          <div class="chead"><strong>Rules of thumb</strong><span class="q" title="Rules of thumb a builder works to, for the whole panel: Check gives an info line, never an error">?</span></div>
          <div class="grid">
            <label title="A part on a rail nearer than this to trunking alongside it: an info line">Room from trunking (mm)<input type="number" min="0" step="5" value={lr.trunkingRoom} onchange={(e) => editor.apply((p) => setLayoutRules(p, { trunkingRoom: e.currentTarget.value === "" ? null : num(e.currentTarget.value) }))} /></label>
            <label title="A rail with less than this of its length free: an info line">Spare rail (%)<input type="number" min="0" max="100" step="5" value={lr.spareRail} onchange={(e) => editor.apply((p) => setLayoutRules(p, { spareRail: e.currentTarget.value === "" ? null : num(e.currentTarget.value) }))} /></label>
            <label title="The build pack's rail and trunking fixings (v0.9 E10): a pilot hole's size for a self-tapper">Pilot (mm)<input type="number" min="0.5" step="0.5" value={lr.pilot} onchange={(e) => editor.apply((p) => setLayoutRules(p, { pilot: e.currentTarget.value === "" ? null : num(e.currentTarget.value) }))} /></label>
            <label title="A fixing this far in from each end of a rail or trunking">Fixing inset (mm)<input type="number" min="0" step="5" value={lr.fixInset} onchange={(e) => editor.apply((p) => setLayoutRules(p, { fixInset: e.currentTarget.value === "" ? null : num(e.currentTarget.value) }))} /></label>
            <label title="Fixings between, evenly, no more than this apart">Fixing spacing (mm)<input type="number" min="10" step="10" value={lr.fixSpacing} onchange={(e) => editor.apply((p) => setLayoutRules(p, { fixSpacing: e.currentTarget.value === "" ? null : num(e.currentTarget.value) }))} /></label>
            <label title="Marks nearer than this to one another go on another pass of a mark-out or a drill step (v0.9 E109), so each figure is plainly its mark's">Mark-out spacing (mm)<input type="number" min="1" step="1" value={lr.markSpacing} onchange={(e) => editor.apply((p) => setLayoutRules(p, { markSpacing: e.currentTarget.value === "" ? null : num(e.currentTarget.value) }))} /></label>
          </div>
          <p class="hint">A device's <em>Clear above</em> and <em>Clear below</em> are its own, set on its device.</p>
        </div>
      {:else}
        {@const which = picked}
        {@const rows = panelSet(editor.project, which)}
        {@const setRow = (key: string, patch: { on?: boolean; value?: string; name?: string }) =>
          setRows(which, rows.map((r) => (r.key === key ? { ...r, ...patch } : r)), patch.value !== undefined || patch.name !== undefined ? `pd:${which}:${key}` : undefined)}
        <div class="card">
          <div class="chead">
            <strong>{which === "build" ? "Build notes" : "Panel data"}</strong><span class="dim">{rows.filter((r) => r.on).length} shown</span>
            <span class="q" title="Every value is typed by you: Ferrule fills none in and checks none. A Panel data table on a sheet shows these, headed {which === 'build' ? 'BUILD NOTES' : 'PANEL DATA'}">?</span>
            <span class="grow"></span>
            <button onclick={() => setRows(which, addPanelDataRow(rows))}>+ Row</button>
          </div>
          <div class="pdrows">
            {#each rows as r, i (r.key)}
              {#if r.own}
                <label class="pdrow" title="A row of your own">
                  <input type="checkbox" checked={r.on} onchange={(e) => setRow(r.key, { on: e.currentTarget.checked })} />
                  <input class="pdownname" value={r.name} placeholder="Its name" onchange={(e) => setRow(r.key, { name: e.currentTarget.value })} />
                </label>
              {:else}
                <label class="pdrow" title={r.name}>
                  <input type="checkbox" checked={r.on} onchange={(e) => setRow(r.key, { on: e.currentTarget.checked })} />
                  <span class="pdname">{r.name}</span>
                </label>
              {/if}
              <input class="pdvalue" value={r.value} placeholder={r.example} disabled={!r.on} onchange={(e) => setRow(r.key, { value: e.currentTarget.value })} />
              <span class="pdmove">
                <button title="Move it up" disabled={i === 0} onclick={() => setRows(which, movePanelDataRow(rows, r.key, -1))}>↑</button>
                <button title="Move it down" disabled={i === rows.length - 1} onclick={() => setRows(which, movePanelDataRow(rows, r.key, 1))}>↓</button>
                {#if r.own}<button title="Delete this row" onclick={() => setRows(which, rows.filter((x) => x.key !== r.key))}>✕</button>{/if}
              </span>
            {/each}
          </div>
        </div>
      {/if}
    </div>
  </div>
</Modal>

<style>
  .sview {
    display: grid;
    grid-template-columns: 240px minmax(0, 1fr);
    gap: 12px;
    min-height: 420px;
  }
  .slist {
    border: 1px solid var(--line);
    border-radius: 6px;
    background: var(--panel);
    overflow: auto;
  }
  .lhead {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 8px 10px;
    border-bottom: 1px solid var(--line);
  }
  .srow {
    display: grid;
    gap: 2px;
    width: 100%;
    padding: 7px 10px 7px 16px;
    border: none;
    border-bottom: 1px solid var(--line);
    border-radius: 0;
    background: none;
    text-align: left;
    cursor: pointer;
  }
  .srow:hover {
    background: var(--hover);
  }
  .srow.picked {
    background: var(--picked);
    box-shadow: inset 3px 0 0 var(--accent);
  }
  .ssub {
    font-size: 12px;
    color: var(--text-2);
  }
  .spage {
    min-width: 0;
    overflow: auto;
  }
  .card {
    border: 1px solid var(--line);
    border-radius: 6px;
    background: var(--panel);
    padding-bottom: 8px;
  }
  .chead {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 8px 10px;
    border-bottom: 1px solid var(--line);
  }
  .grow {
    flex: 1;
  }
  .dim {
    color: var(--text-3);
    font-size: 12px;
  }
  .q {
    color: var(--text-3);
    cursor: help;
  }
  .hint {
    margin: 8px 10px 0;
    font-size: 12px;
    color: var(--text-2);
  }
  table {
    width: 100%;
    border-collapse: collapse;
  }
  th,
  td {
    padding: 5px 10px;
    text-align: left;
    border-bottom: 1px solid var(--line);
    font-size: 13px;
  }
  th {
    font-size: 11px;
    font-weight: 600;
    color: var(--text-2);
  }
  td input {
    width: 90px;
  }
  .grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 8px 14px;
    padding: 10px;
  }
  .grid label {
    display: flex;
    flex-direction: column;
    gap: 3px;
    font-size: 12px;
    color: var(--text-2);
  }
  .pdrows {
    display: grid;
    grid-template-columns: minmax(0, 1.4fr) minmax(0, 1fr) auto;
    gap: 3px 8px;
    align-items: center;
    padding: 8px 10px 0;
  }
  .pdrow {
    display: flex;
    align-items: center;
    gap: 6px;
    min-width: 0;
    font-size: 13px;
  }
  .pdname {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .pdvalue,
  .pdownname {
    min-width: 0;
  }
  .pdownname {
    flex: 1;
  }
  .pdmove {
    display: flex;
  }
  .pdmove button {
    padding: 0 4px;
    min-width: 0;
    font-size: 11px;
    line-height: 18px;
  }
</style>
