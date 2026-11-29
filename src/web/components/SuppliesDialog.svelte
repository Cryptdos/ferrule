<script lang="ts">
  /**
   * Supplies (v0.6 E29): each one voltage system, its voltage and system set
   * once, its conductors under it. Blocks and rails pick a conductor.
   */
  import { addSupply, conductorsOf, deleteSupply, distParamKeys, updateDistribution, updateSupply } from "../../core/ops";
  import { ROLE_NAMES, ROLE_SLOT, SUPPLY_SYSTEMS, systemOf, voltageBand, type Supply, type SupplySystem } from "../../core/model";
  import ColourSelect from "./ColourSelect.svelte";
  import { changeDistributionColour } from "../colourask";
  import type { Editor } from "../editor.svelte";
  import Modal from "./Modal.svelte";

  let { editor, onclose }: { editor: Editor; onclose: () => void } = $props();

  let name = $state("");
  let voltage = $state("");
  let system = $state<SupplySystem>("1ph");

  /** A system as offered: its name and its conductors' roles. */
  const systemLabel = (s: (typeof SUPPLY_SYSTEMS)[number]) => `${s.label}: ${s.roles.map((r) => ROLE_NAMES[r]).join(", ")}`;

  function add(e: SubmitEvent) {
    e.preventDefault();
    const s = { name, voltage: Number(voltage) || 0, system };
    if (editor.apply((p) => addSupply(p, s))) {
      name = "";
      voltage = "";
    }
  }

  /** The blocks and rails on a conductor, on every sheet. */
  const onConductor = (id: string) => editor.project.pages.flatMap((pg) => pg.elements.filter((e) => distParamKeys(e).some((k) => e.params[k] === id)));
  /** Sheets with a block or rail on this conductor. */
  const usedOn = (id: string) => editor.project.pages.filter((pg) => pg.elements.some((e) => distParamKeys(e).some((k) => e.params[k] === id))).map((pg) => pg.number);

  function changeSystem(s: Supply, to: SupplySystem, el: HTMLSelectElement) {
    const keep = new Set(systemOf(to).roles.map((r) => ROLE_SLOT[r]));
    const going = conductorsOf(editor.project, s.id).filter((d) => !keep.has(ROLE_SLOT[d.role]));
    const used = going.reduce((n, d) => n + onConductor(d.id).length, 0);
    if (used && !confirm(`${going.map((d) => d.name).join(" and ")} go${going.length === 1 ? "es" : ""} with the change: ${used} block${used === 1 ? "" : "s"} and rail${used === 1 ? "" : "s"} on ${going.length === 1 ? "it" : "them"} become local.`)) {
      el.value = s.system;
      return;
    }
    editor.apply((p) => updateSupply(p, s.id, { system: to }));
  }

  const bandText = (s: Supply) => {
    const b = voltageBand(s);
    return b === "lv" ? "Low voltage: rails drawn heavy" : b === "elv" ? "Extra-low voltage: rails drawn light" : "No voltage yet: rails drawn light";
  };
</script>

<Modal title="Supplies" {onclose} wide>
  <p class="hint">Each supply is one voltage system. Its conductors are what blocks and rails pick: joined on every sheet, and every wire on one carries its tag.</p>
  {#each editor.project.supplies as s (s.id)}
    <section class="supply">
      <div class="head">
        <label>
          Supply
          <input value={s.name} onchange={(e) => editor.apply((p) => updateSupply(p, s.id, { name: e.currentTarget.value }))} />
        </label>
        <label class="volts">
          Voltage
          <span
            ><input
              type="number"
              min="0"
              step="any"
              value={s.voltage || ""}
              onchange={(e) => {
                const el = e.currentTarget;
                if (!editor.apply((p) => updateSupply(p, s.id, { voltage: Number(el.value) || 0 }))) el.value = String(s.voltage || "");
              }}
            /> V</span
          >
        </label>
        <label>
          System
          <select value={s.system} onchange={(e) => changeSystem(s, e.currentTarget.value as SupplySystem, e.currentTarget)}>
            {#each SUPPLY_SYSTEMS as sys (sys.value)}<option value={sys.value}>{systemLabel(sys)}</option>{/each}
          </select>
        </label>
        <span class="band">{bandText(s)}</span>
        <button
          class="danger"
          title="Delete it: blocks and rails on its conductors become local"
          onclick={() => {
            if (confirm(`Delete ${s.name}? Blocks and rails on its conductors become local.`)) editor.apply((p) => deleteSupply(p, s.id));
          }}>Delete supply</button
        >
      </div>
      <table>
        <thead>
          <tr><th>Role</th><th>Name</th><th title="Every wire on this conductor carries this number (0 is fine for a 0 V)">Tag</th><th>Colour</th><th>Sheets</th></tr>
        </thead>
        <tbody>
          {#each conductorsOf(editor.project, s.id) as d (d.id)}
            <tr>
              <td class="role">{ROLE_NAMES[d.role]}</td>
              <td><input value={d.name} onchange={(e) => editor.apply((p) => updateDistribution(p, d.id, { name: e.currentTarget.value }))} /></td>
              <td class="tag">
                <input
                  type="number"
                  min="0"
                  step="1"
                  value={d.tag ?? ""}
                  onchange={(e) => {
                    const el = e.currentTarget;
                    if (!editor.apply((p) => updateDistribution(p, d.id, { tag: Number(el.value) }))) el.value = String(d.tag ?? "");
                  }}
                />
              </td>
              <td class="colour"><ColourSelect value={d.colour} onchange={(v) => changeDistributionColour(editor, d.id, v)} /></td>
              <td class="sheets">{usedOn(d.id).join(", ") || "–"}</td>
            </tr>
          {/each}
        </tbody>
      </table>
    </section>
  {:else}
    <p class="hint">No supplies yet. Projects start bare: keep a preferred set in a template or a project you duplicate.</p>
  {/each}
  <form onsubmit={add}>
    <strong>+ New supply</strong>
    <input bind:value={name} placeholder="Name, e.g. Mains or Controls" required />
    <span class="volts"><input bind:value={voltage} type="number" min="0" step="any" placeholder="Voltage" /> V</span>
    <select bind:value={system}>
      {#each SUPPLY_SYSTEMS as sys (sys.value)}<option value={sys.value}>{systemLabel(sys)}</option>{/each}
    </select>
    <button type="submit">Add</button>
  </form>
</Modal>

<style>
  .supply {
    border: 1px solid #dde;
    border-radius: 5px;
    padding: 8px 10px;
    margin-bottom: 10px;
  }
  .head {
    display: flex;
    flex-wrap: wrap;
    align-items: end;
    gap: 10px;
    margin-bottom: 6px;
  }
  .head label {
    display: flex;
    flex-direction: column;
    font-size: 12px;
    color: #445;
  }
  .volts input {
    width: 5em;
  }
  .band {
    font-size: 12px;
    color: #667;
    flex: 1;
    min-width: 12em;
  }
  /* Fixed columns, so every supply's table lines up with the next. */
  table {
    width: 100%;
    border-collapse: collapse;
    table-layout: fixed;
  }
  th {
    text-align: left;
    font-size: 12px;
    font-weight: normal;
    color: #445;
  }
  td input {
    width: 100%;
  }
  th:nth-child(1) {
    width: 6em;
  }
  th:nth-child(3) {
    width: 5.5em;
  }
  th:nth-child(4) {
    width: 260px;
  }
  th:nth-child(5) {
    width: 9em;
  }
  td.role {
    color: #445;
  }
  td.tag input {
    width: 4.5em;
  }
  td.sheets {
    font-size: 12px;
    color: #667;
    white-space: nowrap;
  }
  form {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    align-items: center;
    margin-top: 8px;
  }
</style>
