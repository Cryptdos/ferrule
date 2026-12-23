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
  import PickedTable from "./PickedTable.svelte";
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
  const cols = $derived(["Tag", "Description", ...(systems.size > 1 ? ["System"] : []), "Device", "Points"]);
  const prows = $derived(many.map((p) => ({ key: p.id, label: plantLabel(p), mark: marks.get(p.id) })));
</script>

<!-- On the one Picked card (v0.9 E383), as Parts' page is: its tag and description edited in place, its device, its points. -->
<PickedTable icon="plant" hint="Tag and description edited here; a click on a row away from its fields opens it" columns={cols} rows={prows} onopen={open} onuntick={untick}>
  {#snippet cells(id: string)}
    {@const p = many.find((x) => x.id === id)!}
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
  {/snippet}
  {#snippet acts(id: string)}
    <button class="icon" title="Set up: its description, device, tag, system and the rest" onclick={() => (open(id), (editor.setUpAsk = id))}><Icon name="setup" /></button>
    <button class="icon" title="Terminals: its page, its table at the foot" onclick={() => (open(id), (editor.termsAsk = id))}><Icon name="terminals" /></button>
    <button class="icon" title="More: its page, with its ···" aria-label="More" onclick={() => open(id)}><Icon name="more" /></button>
  {/snippet}
</PickedTable>

<style>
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
</style>
