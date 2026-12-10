<script lang="ts">
  /**
   * Supplies (v0.6 E29): each one voltage system, its voltage and system set
   * once, its conductors under it. Blocks and rails pick a conductor. A
   * switched line (E49) is listed under the line it's switched from, with
   * what switches it read from the drawing.
   */
  import {
    addSupply,
    addSwitchedLine,
    conductorsOf,
    deleteSupply,
    deleteSwitchedLine,
    distParamKeys,
    setSwitchedFrom,
    supplyTree,
    switchableFrom,
    switchedChain,
    updateDistribution,
    updateSupply,
  } from "../../core/ops";
  import { EARTH_DIST, ROLE_NAMES, ROLE_SLOT, SUPPLY_SYSTEMS, VOLTAGES_OFFERED, WIRE_SIZES, roleFeeds, systemOf, toNeutral, voltageBand, type Distribution, type Supply, type SupplySystem } from "../../core/model";
  import { switchings } from "../../core/supplies";
  import { resolveFields } from "../../core/fields";
  import { displayTag } from "../../core/tags";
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
    const own = conductorsOf(editor.project, s.id).filter((d) => !keep.has(ROLE_SLOT[d.role]));
    // A conductor that goes takes the lines switched from it (E49).
    const going = supplyTree(editor.project, s.id)
      .map((x) => x.d)
      .filter((d) => own.includes(d) || switchedChain(editor.project, d).some((x) => own.includes(x)));
    const used = going.reduce((n, d) => n + onConductor(d.id).length, 0);
    if (used && !confirm(`${going.map((d) => d.name).join(" and ")} go${going.length === 1 ? "es" : ""} with the change: ${used} block${used === 1 ? "" : "s"} and rail${used === 1 ? "" : "s"} on ${going.length === 1 ? "it" : "them"} become local.`)) {
      el.value = s.system;
      return;
    }
    editor.apply((p) => updateSupply(p, s.id, { system: to }));
  }

  // What switches each switched line, read from the drawing (E49).
  const switching = $derived(switchings(editor.project));
  /** A switch as the window names it: its tag and label, or a plant's tag and point. */
  function switchName(id: string): string {
    const m = /^plant:([^:]+):(.+)$/.exec(id);
    if (m) {
      const it = editor.project.plant.find((x) => x.id === m[1]);
      return `${it?.tag || "Plant"} ${m[2]}`;
    }
    const el = editor.project.pages.flatMap((pg) => pg.elements).find((e) => e.id === id);
    if (!el) return id;
    return [displayTag(el, editor.project), resolveFields(el.label, editor.project).replace(/\s+/g, " ").trim()].filter(Boolean).join(" ");
  }
  /** What the window says under a switched line. */
  function switchedText(d: Distribution): { text: string; warn: boolean } {
    const from = editor.project.distributions.find((x) => x.id === d.from)?.name ?? "its line";
    const s = switching.get(d.id);
    if (!s?.drawn) return { text: "On no sheet yet", warn: false };
    if (s.straight) return { text: `Wired straight to ${from}: nothing switches it`, warn: true };
    if (!s.reached) return { text: `Nothing on the drawing switches it from ${from}`, warn: true };
    return { text: `Switched by ${s.switches.map(switchName).join(", then ")}, from the drawing`, warn: false };
  }
  /** A new switched line, from the supply's first line. */
  function addSwitched(s: Supply) {
    const from = conductorsOf(editor.project, s.id).find((d) => roleFeeds(d.role));
    if (from) editor.apply((p) => addSwitchedLine(p, from.id));
  }

  const bandText = (s: Supply) => {
    const b = voltageBand(s);
    return b === "lv" ? "Low voltage: rails drawn heavy" : b === "elv" ? "Extra-low voltage: rails drawn light" : "No voltage yet: rails drawn light";
  };
</script>

<Modal title="Supplies" {onclose} wide>
  <p class="hint">Each supply is one voltage system. Its conductors are what blocks and rails pick: joined on every sheet, and every wire on one carries its tag.</p>
  <!-- The panel's one Earth (v0.8 E149): built in, nothing to set up. -->
  <p class="earth">
    <b>Earth (E)</b>, built in: green-yellow, no voltage and no load. Every earth symbol, earth terminal and earth block is on it; a rail on it is an earth rail{usedOn(EARTH_DIST).length ? ` (sheets ${usedOn(EARTH_DIST).join(", ")})` : ""}.
  </p>
  {#each editor.project.supplies as s (s.id)}
    <section class="supply">
      <div class="head">
        <label>
          Supply
          <input value={s.name} onchange={(e) => editor.apply((p) => updateSupply(p, s.id, { name: e.currentTarget.value }))} />
        </label>
        <label class="volts">
          Voltage
          <!-- The usual ones for its system offered, any number still typed (v0.8 E123). -->
          <span
            ><input
              type="number"
              min="0"
              step="any"
              list="volts-{s.system}"
              title="Pick one of the usual voltages for its system, or type any"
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
        <span class="band">{#if (s.system === "3ph" || s.system === "3ph-n") && s.voltage > 0}<span class="neutral">{s.voltage} V between lines, {toNeutral(s.voltage)} V to neutral</span><br />{/if}{bandText(s)}</span>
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
          <tr><th>Role</th><th>Name</th><th title="Every wire on this conductor carries this number (0 is fine for a 0 V)">Tag</th><th title="Every wire on this conductor is marked with its name in place of its number: on the drawing, the wire list and the markers">Mark with name</th><th>Colour</th><th title="Every wire on this conductor has this size unless given its own, which prints on its label (mm²)">Size</th><th>Sheets</th><th></th></tr>
        </thead>
        <tbody>
          {#each supplyTree(editor.project, s.id) as { d, depth } (d.id)}
            <tr>
              {#if d.from}
                <td class="role from" style:padding-left={`${(depth - 1) * 1.2}em`}>
                  ↳ from
                  <select
                    title="The line it's switched from: any line of this supply, a switched one too"
                    value={d.from}
                    onchange={(e) => {
                      const el = e.currentTarget;
                      if (!editor.apply((p) => setSwitchedFrom(p, d.id, el.value))) el.value = d.from ?? "";
                    }}
                  >
                    {#each switchableFrom(editor.project, s.id, d.id) as x (x.id)}<option value={x.id}>{x.name}</option>{/each}
                  </select>
                </td>
              {:else}
                <td class="role">{ROLE_NAMES[d.role]}</td>
              {/if}
              <td><input value={d.name} onchange={(e) => editor.apply((p) => updateDistribution(p, d.id, { name: e.currentTarget.value }))} /></td>
              <td class="tag">
                <!-- Kept, greyed, while its name marks its wires (v0.8 E232): it comes back when the tick is taken off. -->
                <input
                  type="number"
                  min="0"
                  step="1"
                  class:unused={d.markWithName}
                  title={d.markWithName ? "Not printed: its wires are marked with its name. Kept for when Mark with name is unticked" : undefined}
                  value={d.tag ?? ""}
                  onchange={(e) => {
                    const el = e.currentTarget;
                    if (!editor.apply((p) => updateDistribution(p, d.id, { tag: Number(el.value) }))) el.value = String(d.tag ?? "");
                  }}
                />
              </td>
              <td class="mark">
                <input
                  type="checkbox"
                  aria-label="Mark with name"
                  checked={d.markWithName === true}
                  onchange={(e) => editor.apply((p) => updateDistribution(p, d.id, { markWithName: e.currentTarget.checked }))}
                />
              </td>
              <td class="colour"><ColourSelect value={d.colour} onchange={(v) => changeDistributionColour(editor, d.id, v)} /></td>
              <!-- Its size (v0.7 E33): its wires have it without being told, as they have its colour. -->
              <td class="size"><input list="wire-sizes" value={d.size ?? ""} placeholder="mm²" onchange={(e) => editor.apply((p) => updateDistribution(p, d.id, { size: e.currentTarget.value }))} /></td>
              <td class="sheets">{usedOn(d.id).join(", ") || "–"}</td>
              <td class="del">
                {#if d.from}
                  <button
                    class="x"
                    title="Delete this switched line: its blocks and rails become local"
                    onclick={() => {
                      const n = onConductor(d.id).length;
                      if (!n || confirm(`Delete ${d.name}? ${n} block${n === 1 ? "" : "s"} and rail${n === 1 ? "" : "s"} on it become local.`)) editor.apply((p) => deleteSwitchedLine(p, d.id));
                    }}>✕</button
                  >
                {/if}
              </td>
            </tr>
            {#if d.from}
              {@const t = switchedText(d)}
              <tr class="by"><td></td><td colspan="7" class:warn={t.warn}>{t.text}</td></tr>
            {/if}
          {/each}
        </tbody>
      </table>
      <button class="switched" title="A line fed from one of this supply's lines through a switch on the drawing: its own name, tag and colour, the supply's voltage and return" onclick={() => addSwitched(s)}
        >+ Switched line</button
      >
    </section>
  {:else}
    <p class="hint">No supplies yet. Projects start bare: keep a preferred set in a template or a project you duplicate.</p>
  {/each}
  <form onsubmit={add}>
    <strong>+ New supply</strong>
    <input bind:value={name} placeholder="Name, e.g. Mains or Controls" required />
    <span class="volts"><input bind:value={voltage} type="number" min="0" step="any" placeholder="Voltage" list="volts-{system}" title="Pick one of the usual voltages for its system, or type any" /> V</span>
    <select bind:value={system}>
      {#each SUPPLY_SYSTEMS as sys (sys.value)}<option value={sys.value}>{systemLabel(sys)}</option>{/each}
    </select>
    <button type="submit">Add</button>
  </form>
  {#each SUPPLY_SYSTEMS as sys (sys.value)}<datalist id="volts-{sys.value}">{#each VOLTAGES_OFFERED[sys.value] as v (v)}<option value={v}></option>{/each}</datalist>{/each}
  <datalist id="wire-sizes">{#each WIRE_SIZES as s (s)}<option value={s}></option>{/each}</datalist>
</Modal>

<style>
  .earth {
    margin: 4px 0 10px;
    font-size: 12px;
    color: var(--text-2);
  }
  .supply {
    border: 1px solid var(--line);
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
    color: var(--text-2);
  }
  /* Room for the list's arrow beside four figures (v0.8 E123). */
  .volts input {
    width: 6.5em;
  }
  .band {
    font-size: 12px;
    color: var(--text-3);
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
    color: var(--text-2);
  }
  td input {
    width: 100%;
  }
  th:nth-child(1) {
    width: 10em;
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
  th:nth-child(6) {
    width: 2em;
  }
  td.role.from {
    white-space: nowrap;
  }
  td.role.from select {
    max-width: 6em;
  }
  tr.by td {
    font-size: 12px;
    color: var(--text-3);
    padding-bottom: 4px;
  }
  tr.by td.warn {
    color: var(--warn);
  }
  button.x {
    padding: 0 6px;
  }
  button.switched {
    margin-top: 6px;
  }
  td.role {
    color: var(--text-2);
  }
  td.tag input.unused {
    color: var(--text-3);
  }
  td.mark {
    text-align: center;
  }
  td.tag input,
  td.size input {
    width: 4.5em;
  }
  td.sheets {
    font-size: 12px;
    color: var(--text-3);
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
