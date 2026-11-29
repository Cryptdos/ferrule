<script lang="ts">
  import { addDistribution, deleteDistribution, distParamKeys, updateDistribution } from "../../core/ops";
  import { DISTRIBUTION_KINDS, type DistributionKind } from "../../core/model";
  import ColourSelect from "./ColourSelect.svelte";
  import { changeDistributionColour } from "../colourask";
  import type { Editor } from "../editor.svelte";
  import Modal from "./Modal.svelte";

  let { editor, onclose }: { editor: Editor; onclose: () => void } = $props();

  let name = $state("");
  let kind = $state<DistributionKind>("line");
  let voltage = $state("");
  let colour = $state("");

  function add(e: SubmitEvent) {
    e.preventDefault();
    const d = { name, kind, voltage, colour };
    if (editor.apply((p) => addDistribution(p, d))) {
      name = "";
      voltage = "";
      colour = "";
    }
  }

  const update = (id: string, patch: Parameters<typeof updateDistribution>[2]) => editor.apply((p) => updateDistribution(p, id, patch));

  /** Sheets with a block, rail, arrow or supply on this distribution. */
  const usedOn = (id: string) =>
    editor.project.pages
      .filter((pg) => pg.elements.some((e) => distParamKeys(e).some((k) => e.params[k] === id)))
      .map((pg) => pg.number);
</script>

<Modal title="Distribution" {onclose} wide>
  <p class="hint">
    The supplies this project distributes, each with a number, its <strong>tag</strong>, that every wire on it carries. Distribution blocks and power rails pick
    one from this list, so everything on the same distribution is joined on every sheet. A power rail is drawn heavier on a
    low-voltage supply than on an extra-low one (up to 50 V AC or 120 V DC), read from the voltage here. A block or rail on no distribution
    is <strong>local</strong> and joins nothing else. Wires on them with no colour take the colour here, and pass it on.
  </p>
  {#if editor.project.distributions.length}
    <table>
      <thead>
        <tr><th>Name</th><th title="Every wire on this supply carries this number (0 is fine for the controls' 0 V)">Tag</th><th>Kind</th><th>Voltage</th><th>Colour</th><th>Sheets</th><th></th></tr>
      </thead>
      <tbody>
        {#each editor.project.distributions as d (d.id)}
          <tr>
            <td><input value={d.name} onchange={(e) => update(d.id, { name: e.currentTarget.value })} /></td>
            <td class="tag">
              <input
                type="number"
                min="0"
                step="1"
                value={d.tag ?? ""}
                title="Every wire on this supply carries this number"
                onchange={(e) => {
                  const el = e.currentTarget;
                  if (!update(d.id, { tag: Number(el.value) })) el.value = String(d.tag ?? "");
                }}
              />
            </td>
            <td>
              <select value={d.kind} onchange={(e) => update(d.id, { kind: e.currentTarget.value as DistributionKind })}>
                {#each DISTRIBUTION_KINDS as k (k.value)}<option value={k.value}>{k.label}</option>{/each}
              </select>
            </td>
            <td><input value={d.voltage} placeholder="e.g. 230 V" onchange={(e) => update(d.id, { voltage: e.currentTarget.value })} /></td>
            <td class="narrow"><ColourSelect value={d.colour} onchange={(v) => changeDistributionColour(editor, d.id, v)} /></td>
            <td class="sheets">{usedOn(d.id).join(", ") || "–"}</td>
            <td>
              <button
                class="danger"
                title="Delete it: blocks and rails on it become local"
                onclick={() => {
                  if (confirm(`Delete ${d.name}? Blocks and rails on it become local.`)) editor.apply((p) => deleteDistribution(p, d.id));
                }}>✕</button
              >
            </td>
          </tr>
        {/each}
      </tbody>
    </table>
  {:else}
    <p class="hint">No distributions yet. Projects start bare: keep a preferred set in a project you duplicate.</p>
  {/if}
  <form onsubmit={add}>
    <input bind:value={name} placeholder="Name, e.g. L1 or CCT" required />
    <select bind:value={kind}>
      {#each DISTRIBUTION_KINDS as k (k.value)}<option value={k.value}>{k.label}</option>{/each}
    </select>
    <input bind:value={voltage} placeholder="Voltage, e.g. 24 V DC" />
    <ColourSelect value={colour} title="Colour" onchange={(v) => (colour = v)} />
    <button type="submit">Add</button>
  </form>
</Modal>

<style>
  td.tag input {
    width: 4.5em;
  }
  table {
    width: 100%;
    border-collapse: collapse;
    margin-bottom: 10px;
  }
  th {
    text-align: left;
    font-size: 12px;
    font-weight: normal;
    color: #445;
  }
  td input,
  td select {
    width: 100%;
  }
  td.narrow {
    width: 190px;
  }
  td :global(select) {
    width: 100%;
  }
  td.sheets {
    font-size: 12px;
    color: #556;
    white-space: nowrap;
  }
  form {
    display: grid;
    grid-template-columns: 1.4fr 1fr 1fr 0.7fr 0.7fr auto;
    gap: 6px;
  }
  .hint {
    font-size: 12px;
    color: #667;
    margin: 0 0 10px;
  }
</style>
