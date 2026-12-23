<script lang="ts">
  /**
   * *Picked* (v0.9 E364, mock-up t18-several-picked): with several plant picked, under *What they share*, a row each:
   * its tick box (unticked, it comes off the page and out of the pick), its tag and description edited in place (P10),
   * its system where the picked ones come from more than one, its device picked there, its points as IO badges and
   * Check's mark to read, and its buttons as its own page's head has them (*Set up*, *Terminals*, ···). A click on a
   * row away from its fields opens that one's own page.
   */
  import { goesTo, pointType } from "../../core/design";
  import { deviceRows, deviceSuits } from "../../core/devicerows";
  import { plantLabel, setDevices, tookTerminalsText, updatePlant, type TookTerminals } from "../../core/ops";
  import { isPowerForm } from "../../core/points";
  import type { PlantItem } from "../../core/model";
  import { itemMarks } from "../pointstatus";
  import { asTag } from "../tagbox";
  import type { Editor } from "../editor.svelte";
  import Icon from "./Icon.svelte";
  import TypeBadge from "./TypeBadge.svelte";

  let { editor, many }: { editor: Editor; many: PlantItem[] } = $props();

  const systems = $derived(new Set(many.map((p) => p.system ?? "")));
  const marks = $derived(itemMarks(editor.project, editor.findings));
  const rows = $derived(deviceRows(editor.project));
  const offered = (p: PlantItem) => {
    const r = rows.find((x) => x.key === `plant:${p.id}`);
    return r ? [...(editor.project.devices ?? [])].filter((d) => deviceSuits(d, r) || d.id === p.device).sort((a, b) => a.name.localeCompare(b.name)) : [];
  };
  /** Its points as IO badges, a kind once (the plant list's, v0.8 E348). */
  const kinds = (p: PlantItem) => [...new Set((p.points ?? []).filter((q) => goesTo(q) !== "panel").map((q) => pointType(q.form) ?? (isPowerForm(q.form) ? "PWR" : q.form === "comms" ? "COMMS" : "")).filter(Boolean))] as ("DI" | "DO" | "AI" | "AO" | "PWR" | "COMMS")[];
  function giveDevice(id: string, dev: string) {
    let took: TookTerminals[] = [];
    editor.apply((p) => (took = setDevices(p, [`plant:${id}`], dev || null)));
    if (took.length) editor.flash(took.map(tookTerminalsText).join("; "));
  }
  const open = (id: string) => (editor.designPick = { plant: [id] });
  const untick = (id: string) => (editor.designPick = { ...editor.designPick, plant: editor.designPick.plant.filter((x) => x !== id) });
  /** A click on a row away from its fields: that one's own page. */
  function rowClick(e: MouseEvent, id: string) {
    if ((e.target as HTMLElement).closest("input, select, button, label")) return;
    open(id);
  }
</script>

<div class="card">
  <div class="chead">
    <span class="tile sm"><Icon name="plant" size={14} /></span>
    <strong>Picked</strong><span class="count">{many.length}</span>
    <span class="q" title="Tag and description edited here; a click on a row away from its fields opens it">?</span>
  </div>
  <table class="picked">
    <thead>
      <tr><th></th><th>Tag</th><th>Description</th>{#if systems.size > 1}<th>System</th>{/if}<th>Device</th><th>Points</th><th>Check</th><th></th></tr>
    </thead>
    <tbody>
      {#each many as p (p.id)}
        {@const mk = marks.get(p.id)}
        <tr onclick={(e) => rowClick(e, p.id)}>
          <td><input type="checkbox" checked aria-label="Keep {plantLabel(p)} picked" onchange={() => untick(p.id)} /></td>
          <td><input class="tag" value={p.tag} placeholder={plantLabel(p)} oninput={asTag} onchange={(e) => editor.apply((q) => updatePlant(q, p.id, { tag: e.currentTarget.value }))} aria-label="Tag" /></td>
          <td><input class="desc" value={p.description} onchange={(e) => editor.apply((q) => updatePlant(q, p.id, { description: e.currentTarget.value }))} aria-label="Description" /></td>
          {#if systems.size > 1}<td class="dim">{p.system || "No system"}</td>{/if}
          <td>
            <select value={p.device ?? ""} class:unset={!p.device} onchange={(e) => giveDevice(p.id, e.currentTarget.value)} aria-label="Device">
              <option value="">none yet</option>
              {#each offered(p) as d (d.id)}<option value={d.id}>{d.name}</option>{/each}
            </select>
          </td>
          <td class="badges">{#each kinds(p) as k (k)}<TypeBadge type={k} />{/each}</td>
          <td class="mark">{#if mk}<span class="dot {mk.level}" title={mk.said}>{mk.text}</span>{:else}<span class="ok" title="Nothing left to set, and Check says nothing of it">✓</span>{/if}</td>
          <td class="acts">
            <button class="icon" title="Set up: its description, device, tag, system and the rest" onclick={() => (open(p.id), (editor.setUpAsk = p.id))}><Icon name="setup" /></button>
            <button class="icon" title="Terminals: its page, its table at the foot" onclick={() => (open(p.id), (editor.termsAsk = p.id))}><Icon name="terminals" /></button>
            <button class="icon" title="More: its page, with its ···" aria-label="More" onclick={() => open(p.id)}><Icon name="more" /></button>
          </td>
        </tr>
      {/each}
    </tbody>
  </table>
</div>

<style>
  .card {
    flex-shrink: 0;
    border: 1px solid var(--line);
    border-radius: 6px;
    background: var(--panel);
    overflow: auto;
  }
  .chead {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 6px 10px;
    border-bottom: 1px solid var(--line);
  }
  .count {
    font-size: 11px;
    padding: 0 6px;
    border-radius: 8px;
    background: var(--raised);
    color: var(--text-2);
  }
  .q {
    font-size: 11px;
    color: var(--text-3);
    border: 1px solid var(--line);
    border-radius: 50%;
    width: 14px;
    height: 14px;
    display: inline-grid;
    place-items: center;
    cursor: help;
  }
  table.picked {
    width: 100%;
    border-collapse: collapse;
    font-size: 13px;
  }
  th {
    text-align: left;
    font-weight: 600;
    font-size: 12px;
    color: var(--text-2);
    padding: 4px 6px;
    border-bottom: 1px solid var(--line);
  }
  td {
    padding: 3px 6px;
    border-bottom: 1px solid var(--line);
    white-space: nowrap;
  }
  tr:hover td {
    background: var(--hover);
    cursor: pointer;
  }
  input.tag,
  input.desc {
    border: 1px solid transparent;
    background: none;
    width: 100%;
    min-width: 8em;
  }
  input.tag {
    font-weight: 600;
  }
  input.tag:hover,
  input.desc:hover,
  input.tag:focus,
  input.desc:focus {
    border-color: var(--accent);
    background: var(--panel);
  }
  select.unset {
    color: var(--text-3);
  }
  .badges {
    display: flex;
    gap: 3px;
  }
  .dim {
    color: var(--text-2);
  }
  .ok {
    color: var(--good);
  }
  .dot {
    display: inline-block;
    min-width: 16px;
    height: 16px;
    border-radius: 8px;
    padding: 0 4px;
    font-size: 10px;
    line-height: 16px;
    text-align: center;
    color: var(--on-accent);
  }
  .dot.error {
    background: var(--error);
  }
  .dot.warning {
    background: var(--warn);
  }
  .acts {
    text-align: right;
  }
  .icon {
    padding: 2px 4px;
  }
</style>
