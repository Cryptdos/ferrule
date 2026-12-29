<script lang="ts">
  /**
   * *Picked* (v0.9 E364, mock-up t18-several-picked): with several plant picked, under *What they share*, a row each:
   * its tick box (unticked, it comes off the page and out of the pick), its tag and description edited in place (P10),
   * its system where the picked ones come from more than one, its device picked there, its points as IO badges and
   * Check's mark to read, and its buttons as its own page's head has them, each working in place (v0.9 E385): *Set up*
   * opens its fly-out over this page, the pick kept; *Terminals* folds its table open under its row; ··· opens its menu
   * where it's clicked, for that plant alone. A click on a row away from its fields opens that one's own page (E364),
   * the one way to the single view.
   */
  import { goesTo, pointType } from "../../core/design";
  import { deviceRows, deviceSuits } from "../../core/devicerows";
  import { plantLabel, setDevices, tookTerminalsText, updatePlant, type TookTerminals } from "../../core/ops";
  import { isPowerForm } from "../../core/points";
  import type { PlantItem } from "../../core/model";
  import { itemMarks } from "../pointstatus";
  import { asTag } from "../tagbox";
  import { dismiss } from "../dismiss";
  import { fixedAt } from "../fixedat";
  import type { Editor } from "../editor.svelte";
  import Icon from "./Icon.svelte";
  import PickedTable from "./PickedTable.svelte";
  import TerminalsBody from "./TerminalsBody.svelte";
  import TypeBadge from "./TypeBadge.svelte";

  let {
    editor,
    many,
    onsetup,
    onduplicate,
    onsave,
    ondelete,
  }: {
    editor: Editor;
    many: PlantItem[];
    /** Its *Set up*: its fly-out over the Picked page. */
    onsetup: (id: string) => void;
    /** Its ···'s items, for that plant alone. */
    onduplicate: (id: string) => void;
    onsave: (id: string) => void;
    ondelete: (id: string) => void;
  } = $props();

  /** The rows whose terminals are folded open under them (P8). */
  let folds: string[] = $state([]);
  const fold = (id: string) => (folds = folds.includes(id) ? folds.filter((x) => x !== id) : [...folds, id]);
  /** The row whose ··· is open, and where: under its button, its right edge on the button's. */
  let menuFor = $state("");
  let menuAt = $state({ x: 0, y: 0 });
  const MENU_W = 180;
  function more(e: MouseEvent, id: string) {
    if (menuFor === id) return void (menuFor = "");
    const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
    menuAt = { x: Math.max(8, r.right - MENU_W), y: r.bottom + 2 };
    menuFor = id;
  }
  const item = (f: (id: string) => void, id: string) => () => ((menuFor = ""), f(id));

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
<PickedTable icon="plant" hint="Tag and description edited here; a click on a row away from its fields opens it" columns={cols} rows={prows} onopen={open} onuntick={untick} unfolded={folds}>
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
    <!-- A table cell, its badges in a box inside it (v0.9 E387: the cell was a flex box, short of its row). -->
    <td><span class="badges">{#each kinds(p) as k (k)}<TypeBadge type={k} />{/each}</span></td>
  {/snippet}
  {#snippet acts(id: string)}
    <button class="icon" title="Set up: its tag, description, system and the rest, over this page" onclick={() => onsetup(id)}><Icon name="setup" /></button>
    <button class="icon" class:active={folds.includes(id)} title={folds.includes(id) ? "Fold its terminals away" : "Terminals: its table, open under its row"} aria-expanded={folds.includes(id)} onclick={() => fold(id)}><Icon name="terminals" /></button>
    <span class="menu" use:dismiss={{ isOpen: () => menuFor === id, close: () => (menuFor = "") }}>
      <button class="icon" class:active={menuFor === id} aria-label="More" title="Duplicate, save as a template, delete: this one" aria-haspopup="menu" aria-expanded={menuFor === id} onclick={(e) => more(e, id)}><Icon name="more" /></button>
      {#if menuFor === id}
        <span class="pt-items items" role="menu" use:fixedAt={menuAt} style:width="{MENU_W}px">
          <button role="menuitem" onclick={item(onduplicate, id)}>Duplicate ×n…</button>
          <button role="menuitem" onclick={item(onsave, id)}>Save as template…</button>
          <button role="menuitem" class="danger" onclick={item(ondelete, id)}>Delete</button>
        </span>
      {/if}
    </span>
  {/snippet}
  {#snippet below(id: string)}
    <!-- Its terminals (v0.9 E385), as its page's foot opens them (P8): edited in the table, never a pop-up (E277). -->
    <TerminalsBody {editor} {id} />
  {/snippet}
</PickedTable>

<style>
  /* Edited where they're shown, and looking it at rest (v0.9 E596): a faint dashed line under what each says. */
  input.tag,
  input.desc {
    border: 1px solid transparent;
    border-bottom: 1px dashed var(--text-3);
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
    border-style: solid;
    background: var(--panel);
  }
  select.unset {
    color: var(--text-3);
  }
  .badges {
    display: inline-flex;
    gap: 3px;
    vertical-align: middle;
  }
  .dim {
    color: var(--text-2);
  }
  /* Its ··· (v0.9 E385): its menu where it's clicked, over the page, as a page head's is. */
  .menu {
    position: relative;
    display: inline-block;
  }
  .items {
    position: fixed;
    z-index: var(--z-popup);
    display: flex;
    flex-direction: column;
    padding: 4px;
    text-align: left;
    background: var(--panel);
    border: 1px solid var(--line);
    border-radius: 6px;
    box-shadow: 0 6px 16px var(--shadow);
  }
  .items button:hover {
    background: var(--hover);
  }
  .danger {
    color: var(--error);
  }
</style>
