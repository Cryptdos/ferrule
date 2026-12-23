<script lang="ts">
  /**
   * *Picked* for parts (v0.9 E364 with E367): with several parts ticked, a row each, as the plant page's: its tick box
   * (unticked, it's let go), its tag and what it is (a part's tag is Renumber's, R53, so it's read here, not typed), its
   * device picked there, Check's mark, and *Set up*; a click on a row away from its fields opens that one's page.
   */
  import { deviceRows, deviceSuits, rowLeft, type DeviceRow } from "../../core/devicerows";
  import { setDevices } from "../../core/ops";
  import { elementFlags, markOf } from "../checkdots";
  import type { Editor } from "../editor.svelte";
  import Icon from "./Icon.svelte";

  let { editor }: { editor: Editor } = $props();
  const rows = $derived(deviceRows(editor.project).filter((r) => editor.deviceTicks.includes(r.key)));
  const flags = $derived(elementFlags(editor.findings));
  const offered = (r: DeviceRow) => [...(editor.project.devices ?? [])].filter((d) => deviceSuits(d, r) || d.id === r.device?.id).sort((a, b) => a.name.localeCompare(b.name));
  const markFor = (r: DeviceRow) => {
    const id = r.key.startsWith("el:") ? r.key.slice(3) : "";
    const f = id ? flags.get(id) : undefined;
    const said = f ? editor.findings.filter((x) => x.level !== "info" && (x.ids ?? []).includes(id)).map((x) => x.message).join("\n") : "";
    return markOf(rowLeft(r) ? 1 : 0, rowLeft(r) ? ["No device yet"] : [], f ? { level: f, said } : undefined);
  };
  const open = (key: string) => (editor.designPick = { plant: [], row: key });
  function rowClick(e: MouseEvent, key: string) {
    if ((e.target as HTMLElement).closest("input, select, button, label")) return;
    open(key);
  }
</script>

<div class="phead">
  <span class="tile"><Icon name="devices" size={18} /></span>
  <div class="ptitle"><strong class="tag">{rows.length} picked</strong><span class="sub">every ticked part · <em>Set device</em> on the list gives them one device</span></div>
</div>
<div class="card">
  <div class="chead"><span class="tile sm"><Icon name="devices" size={14} /></span><strong>Picked</strong><span class="count">{rows.length}</span></div>
  <table class="picked">
    <thead><tr><th></th><th>Tag</th><th>What it is</th><th>Device</th><th>Check</th><th></th></tr></thead>
    <tbody>
      {#each rows as r (r.key)}
        {@const mk = markFor(r)}
        <tr onclick={(e) => rowClick(e, r.key)}>
          <td><input type="checkbox" checked aria-label="Keep {r.tag} picked" onchange={() => (editor.deviceTicks = editor.deviceTicks.filter((k) => k !== r.key))} /></td>
          <td class="tag">{r.tag}</td>
          <td class="dim">{r.what}</td>
          <td>
            <select value={r.device?.id ?? ""} class:unset={!r.device} onchange={(e) => editor.apply((p) => setDevices(p, [r.key], e.currentTarget.value || null))} aria-label="Device">
              <option value="">none yet</option>
              {#each offered(r) as d (d.id)}<option value={d.id}>{d.name}</option>{/each}
            </select>
          </td>
          <td>{#if mk}<span class="dot {mk.level}" title={mk.said}>{mk.text}</span>{:else}<span class="ok">✓</span>{/if}</td>
          <td class="acts"><button class="icon" title="Its page" onclick={() => open(r.key)}><Icon name="setup" /></button></td>
        </tr>
      {/each}
    </tbody>
  </table>
</div>

<style>
  .phead {
    display: flex;
    align-items: center;
    gap: 10px;
    margin-bottom: 10px;
  }
  .ptitle {
    display: flex;
    flex-direction: column;
  }
  .sub {
    font-size: 12px;
    color: var(--text-2);
  }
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
  table {
    width: 100%;
    border-collapse: collapse;
    font-size: 13px;
  }
  th {
    text-align: left;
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
  .tag {
    font-weight: 600;
  }
  .dim {
    color: var(--text-2);
  }
  select.unset {
    color: var(--text-3);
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
</style>
