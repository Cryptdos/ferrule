<script lang="ts">
  /**
   * A network equipment device's interfaces (v0.9 E669): the product's, held on its device and edited here alone;
   * equipment given it takes them. A row an interface, as the network side's list of a box's had them (v0.8 E324,
   * E330): dragged by its handle, its kind, its name, a fibre port's connector or an Ethernet port's *Powers it*, ✕;
   * *Add* at its foot. Each change is the whole list, checked as an item's is. A converter's mark its *Upstream* one
   * (v0.9 E663), where the product fixes it: the one it sits on a network by, one at most.
   */
  import { FIBRE_CONNECTORS, type FibreConnector, type NetPort, type NetPortKind } from "../../core/model";
  import { NET_PORT_KINDS, SWITCH_PORT_KINDS, checkedPorts, portsAdded, portsMoved, portsPatched, type PortPatch } from "../../core/equipment";

  let { ports, switchOnly = false, passive = false, upstream = false, onset, onerror }: { ports: NetPort[]; switchOnly?: boolean; passive?: boolean; upstream?: boolean; onset: (list: NetPort[]) => void; onerror: (message: string) => void } = $props();

  /** The kinds offered: a switch's Ethernet and fibre alone (v0.9 E662). */
  const kinds = $derived(switchOnly ? NET_PORT_KINDS.filter((k) => SWITCH_PORT_KINDS.includes(k.value)) : NET_PORT_KINDS);
  let addCount = $state(1);
  let addKind = $state<NetPortKind>("ethernet");
  let dragging = $state<string | undefined>(undefined);

  /** A list changed, checked as an item's is: refused, it says why and nothing changes. */
  function set(make: () => NetPort[]) {
    try {
      onset(checkedPorts(make(), switchOnly));
    } catch (e) {
      onerror((e as Error).message);
    }
  }
  const patch = (key: string, p: PortPatch) => set(() => portsPatched(ports, key, p));
</script>

<div class="ifaces">
  {#if ports.length}
    <table>
      <thead><tr><th></th><th>Kind</th><th>Name</th><th></th>{#if upstream}<th title="The one it sits on a network by, where the product fixes it (a gateway's Ethernet): networks leave from its others. Left unticked on a two-way product, each use says which it links up by">Upstream</th>{/if}<th></th></tr></thead>
      <tbody>
        {#each ports as port, i (port.key)}
          <tr
            class:over={dragging && dragging !== port.key}
            ondragover={(e) => {
              if (dragging) e.preventDefault();
            }}
            ondrop={(e) => {
              e.preventDefault();
              const d = dragging;
              dragging = undefined;
              if (d && d !== port.key) set(() => portsMoved(ports, d, i));
            }}
          >
            <td><span class="grip" role="button" tabindex="-1" title="Drag to reorder" draggable="true" ondragstart={(e) => { dragging = port.key; e.dataTransfer?.setData("text/plain", "interface"); }} ondragend={() => (dragging = undefined)}>⋮⋮</span></td>
            <td>
              <select value={port.kind} aria-label="Kind" onchange={(e) => patch(port.key, { kind: e.currentTarget.value as NetPortKind })}>
                {#each kinds as k (k.value)}<option value={k.value}>{k.label}</option>{/each}
              </select>
            </td>
            <td><input value={port.name} aria-label="Name" onchange={(e) => patch(port.key, { name: e.currentTarget.value })} /></td>
            <td>
              {#if port.kind === "fibre"}
                <!-- A fibre port's connector (v0.8 E330): how it's drawn and what's written by it. -->
                <select aria-label="Connector" title="Connector: how the port is drawn and what's written by it" value={port.connector ?? "sfp"} onchange={(e) => patch(port.key, { connector: e.currentTarget.value as FibreConnector })}>
                  {#each FIBRE_CONNECTORS as c (c.value)}<option value={c.value}>{c.label}</option>{/each}
                </select>
              {:else if port.kind === "ethernet" && !passive}
                <!-- PoE (v0.8 E330): one port at most; ticked, equipment given it has no + and − of its own. -->
                <label class="tick" title="Powered over this port (PoE): no + and − of its own. One port at most"><input type="checkbox" checked={port.powers === true} onchange={(e) => patch(port.key, { powers: e.currentTarget.checked })} /> Powers it</label>
              {/if}
            </td>
            {#if upstream}
              <!-- Its upstream one (v0.9 E663): one at most, ticking another unticks the first. -->
              <td><input type="checkbox" aria-label="Upstream" checked={port.upstream === true} onchange={(e) => patch(port.key, { upstream: e.currentTarget.checked })} /></td>
            {/if}
            <td><button class="x" title="Remove the interface" onclick={() => set(() => ports.filter((p) => p.key !== port.key))}>✕</button></td>
          </tr>
        {/each}
      </tbody>
    </table>
  {:else}
    <p class="hint">No interfaces yet: add them below. Equipment given it keeps its own till it has some.</p>
  {/if}
  <div class="add">
    <input type="number" min="1" max="48" bind:value={addCount} aria-label="How many" />
    <span>×</span>
    <select bind:value={addKind} aria-label="Kind of interface">
      {#each kinds as k (k.value)}<option value={k.value}>{k.label}</option>{/each}
    </select>
    <button onclick={() => set(() => portsAdded(ports, new Set(ports.map((p) => p.key)), kinds.some((k) => k.value === addKind) ? addKind : "ethernet", addCount).ports)}>Add</button>
  </div>
</div>

<style>
  .ifaces {
    display: flex;
    flex-direction: column;
    gap: 6px;
    padding: 4px 0;
  }
  table {
    border-collapse: collapse;
    width: 100%;
  }
  th {
    text-align: left;
    font-weight: 500;
    color: var(--text-3);
    font-size: 11px;
    padding: 2px 4px;
  }
  td {
    padding: 2px 4px;
  }
  tr.over td {
    border-top: 2px solid var(--accent);
  }
  td input:not([type="checkbox"]),
  td select {
    width: 100%;
    min-width: 0;
  }
  .grip {
    cursor: grab;
    color: var(--text-3);
    user-select: none;
  }
  .tick {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    white-space: nowrap;
  }
  .x {
    padding: 0 6px;
  }
  .hint {
    margin: 0;
    color: var(--text-3);
  }
  .add {
    display: flex;
    align-items: center;
    gap: 6px;
  }
  .add input {
    width: 4em;
  }
</style>
