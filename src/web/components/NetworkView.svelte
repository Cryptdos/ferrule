<script lang="ts">
  /**
   * The Network view (design-v0.4 §7): drawn from the comms rows of the
   * table, as the network sheet prints it. Networks at the side: name,
   * protocol and kind, and each one's devices in order (the row order).
   */
  import { ethernetGroups, portGroups } from "../../core/ops";
  import { deleteNetwork, devicesOn, moveOnNetwork, networkData, networkOrder, networkDiagram, putOnNetwork, updateNetwork } from "../../core/network";
  import { plantLabel } from "../../core/ops";
  import type { Editor } from "../editor.svelte";
  import Prims from "./Prims.svelte";
  import ProtocolSelect from "./ProtocolSelect.svelte";
  import { addressChecks, addressOf, fieldProblem, fillDown, networkMembers, protocolFields, setAddress, setNetworkAddressing, setNetworkSetting, settingsText } from "../../core/addresses";
  import { addRun, addSet, countedField, deleteRun, moveSet, removeSet, runAddresses, runCount, runDeviceChoices, runDevices, setAddresses, setRunAddress, setTags, updateRun, updateSet } from "../../core/runs";

  let { editor }: { editor: Editor } = $props();

  const diagram = $derived(networkDiagram(networkData(editor.project)));
  const nets = $derived(editor.project.networks ?? []);
  const net = $derived(nets.find((n) => n.id === editor.networkPick) ?? nets[0]);
  /** In order: from the drawing when its serial port is wired (v0.4.x M7), else Design's row order. */
  const order = $derived(net ? networkOrder(editor.project, net) : { drawn: false, devices: [], switches: [], via: new Map<string, string>() });
  const devices = $derived(order.devices);
  /** On it in Design but not reached by the wiring from its port. */
  const unreached = $derived(net && order.drawn ? devicesOn(editor.project, net.id).filter((d) => !order.devices.includes(d)) : []);
  /** Its devices, each by its port, its port's owner first, with their addresses (v0.7 E22). */
  const members = $derived(net ? networkMembers(editor.project, net) : []);
  const fields = $derived(net ? protocolFields(net.protocol) : { network: [], device: [] });
  /** Rows picked for Fill down: a plant's id, or a run's device's key (v0.8 E295). */
  let picked: string[] = $state([]);
  /** A network's runs' devices (v0.8 E295), set by set; and which sets' groups are folded. */
  const runDevs = $derived(net ? runDevices(net) : []);
  const runSets = $derived(net ? (net.runs ?? []).flatMap((run) => run.sets.map((set, i) => ({ run, set, first: i === 0, devs: runDevs.filter((d) => d.set.id === set.id) }))) : []);
  let folded: string[] = $state([]);
  const deviceChoices = $derived(runDeviceChoices(editor.project));
  const deviceName = (id: string) => editor.project.devices?.find((d) => d.id === id)?.name ?? "no device";
  const counted = $derived(net ? countedField(net.protocol) : undefined);
  /** A set being dragged in its run (v0.8 E295). */
  let dragSet: { run: string; set: string } | undefined = $state();
  /** *Change…* on a set's group: the run's block in the side panel, brought into view. */
  function showRun(id: string) {
    document.getElementById(`run-${id}`)?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }
  const allKeys = $derived([...members.map((m) => m.item.id), ...runDevs.map((d) => d.key)]);
  /** What Check says of this network's addresses. */
  const said = $derived(
    net
      ? addressChecks(editor.project, (it) => editor.project.devices?.find((d) => d.id === it.device)?.comms).filter(
          (f) => f.level !== "info" && (f.message.includes(net.name) || f.plant.some((id) => members.some((m) => m.item.id === id))),
        )
      : [],
  );
  const hostComms = $derived(net?.port ? editor.project.devices?.find((d) => d.id === editor.project.plant.find((p) => p.id === net.port!.plant)?.device)?.comms : undefined);
  /** Field plant that could go on it: comms first, then the rest. */
  const candidates = $derived(
    editor.project.plant
      .filter((p) => !p.module && p.network !== net?.id)
      .sort((a, b) => Number(b.connects === "comms" || b.connects === "both") - Number(a.connects === "comms" || a.connects === "both")),
  );
</script>

<div class="nview">
  <div class="panel draw">
    <!-- Interface, not sheet (v0.8 E275): its lines and text in the theme's text on its panel. *Place as sheet* still makes ink on paper. -->
    <svg viewBox="-2 -2 {diagram.w + 4} {diagram.h + 4}" style:aspect-ratio="{diagram.w + 4} / {diagram.h + 4}" style="--prim-ink: var(--text); --paper: var(--raised)">
      <Prims prims={diagram.prims} />
    </svg>
    <!-- The picked network's devices and their addresses (v0.7 E22): a column for each of its protocol's fields. -->
    {#if net}
      <div class="addresses">
        <h3>{net.name}{net.protocol ? ` · ${net.protocol}` : ""}{settingsText(net) ? ` · ${settingsText(net)}` : ""}{net.port ? ` · ${net.port.group}` : ""}</h3>
        {#if net.byOthers}
          <p class="hint">Addresses by others: none is asked for here.</p>
        {:else}
          <p class="hint">Its devices in order, its port's owner first. Type an address; tick rows and <strong>Fill down</strong> a column to count on from the first.</p>
        {/if}
        {#if members.length || runSets.length}
          <table class="addr">
            <thead>
              <tr>
                <th><input type="checkbox" title="Pick them all" checked={picked.length === allKeys.length} onchange={(e) => (picked = e.currentTarget.checked ? [...allKeys] : [])} /></th>
                <th>Device</th><th>Description</th><th>Port</th>
                {#each fields.device as f (f.key)}
                  <th>
                    {f.label}
                    {#if f.kind !== "text" || f.key === "address"}
                      <button class="fill" disabled={picked.length < 2} title="Count on from the first picked row's {f.label.toLowerCase()} down the rest picked" onclick={() => editor.apply((p) => fillDown(p, net.id, picked, f.key))}>Fill down</button>
                    {/if}
                  </th>
                {/each}
              </tr>
            </thead>
            <tbody>
              {#each members as m (m.item.id + m.port)}
                {@const a = addressOf(m.item, net.id)}
                <tr>
                  <td><input type="checkbox" checked={picked.includes(m.item.id)} onchange={(e) => (picked = e.currentTarget.checked ? [...picked, m.item.id] : picked.filter((x) => x !== m.item.id))} /></td>
                  <td class="tag">{plantLabel(m.item)}</td>
                  <td class="desc">{m.item.description}{m.host ? " (its port's owner)" : m.switch ? " (a network switch)" : ""}</td>
                  <td>{m.port || "–"}</td>
                  {#each fields.device as f (f.key)}
                    {@const v = a[f.key] ?? ""}
                    {#if m.host && fields.masterHasNone}
                      <td class="master" title="The bus's master: it has no address of its own">master</td>
                    {:else if m.switch && f.kind !== "ip"}
                      <!-- A switch (v0.8 E293): its IP can be typed, nothing else is its. -->
                      <td class="master" title="A network switch: it has no {f.label.toLowerCase()}">–</td>
                    {:else if m.switch}
                      <td><input class:bad={!!fieldProblem(f, v)} title={fieldProblem(f, v) ?? "A network switch: its IP can be typed, and isn't asked for (an unmanaged switch has none)"} value={v} placeholder="none" onchange={(e) => editor.apply((p) => setAddress(p, m.item.id, net.id, f.key, e.currentTarget.value))} /></td>
                    {:else}
                    <td><input class:bad={!!fieldProblem(f, v)} title={fieldProblem(f, v) ?? ""} value={v} placeholder={f.usual ?? (f.kind === "int" && f.max ? `${f.min ?? 0} to ${f.max}` : "")} onchange={(e) => editor.apply((p) => setAddress(p, m.item.id, net.id, f.key, e.currentTarget.value))} /></td>
                    {/if}
                  {/each}
                </tr>
              {/each}
              <!-- A run's sets (v0.8 E295): each a group that folds, a row a device, typed over where it differs. -->
              {#each runSets as g (g.set.id)}
                {@const open = !folded.includes(g.set.id)}
                {@const addr = setAddresses(net, g.set)}
                <tr class="group">
                  <td><input type="checkbox" title="Pick the set" checked={g.devs.every((d) => picked.includes(d.key))} onchange={(e) => (picked = e.currentTarget.checked ? [...new Set([...picked, ...g.devs.map((d) => d.key)])] : picked.filter((k) => !g.devs.some((d) => d.key === k)))} /></td>
                  <td colspan={3 + fields.device.length}>
                    <button class="fold" title={open ? "Fold the set" : "Open the set"} onclick={() => (folded = open ? [...folded, g.set.id] : folded.filter((x) => x !== g.set.id))}>{open ? "▾" : "▸"}</button>
                    <strong>{g.run.name}</strong> · {setTags(g.set)} · {g.set.count} × {deviceName(g.set.device)}{addr ? ` · addresses ${addr}` : ""}{g.set.description ? ` · ${g.set.description}` : ""}
                    <button class="link" onclick={() => showRun(g.run.id)} title="Its run's block, to change it">Change…</button>
                    {#if g.first}<button class="link danger" onclick={() => { if (confirm(`Delete ${g.run.name}? Its ${runCount(g.run)} devices go with it.`)) editor.apply((p) => deleteRun(p, net.id, g.run.id)); }}>Delete run</button>{/if}
                  </td>
                </tr>
                {#if open}
                  {#each g.devs as d (d.key)}
                    <tr class="inrun">
                      <td><input type="checkbox" checked={picked.includes(d.key)} onchange={(e) => (picked = e.currentTarget.checked ? [...picked, d.key] : picked.filter((x) => x !== d.key))} /></td>
                      <td class="tag">{d.tag}</td>
                      <td class="desc">{d.description}</td>
                      <td>–</td>
                      {#each fields.device as f (f.key)}
                        {@const v = d.address[f.key] ?? ""}
                        <td><input class:bad={!!fieldProblem(f, v)} class:typed={d.typed.includes(f.key)} title={fieldProblem(f, v) ?? (d.typed.includes(f.key) ? "Typed over on this one" : f.key === counted?.key ? "Counted on from the set's first address" : "")} value={v} placeholder={f.usual ?? (f.kind === "int" && f.max ? `${f.min ?? 0} to ${f.max}` : "")} onchange={(e) => editor.apply((p) => setRunAddress(p, net.id, d.key, f.key, e.currentTarget.value))} /></td>
                      {/each}
                    </tr>
                  {/each}
                {/if}
              {/each}
            </tbody>
          </table>
          {#each said as f, i (i)}<p class="said {f.level}">{f.level === "error" ? "✕" : "⚠"} {f.message}</p>{/each}
          {#if net.usedElsewhere}<p class="hint">Used elsewhere on the job: {net.usedElsewhere}</p>{/if}
        {:else}
          <p class="hint">No devices on it yet.</p>
        {/if}
      </div>
    {/if}
  </div>
  <div class="panel side">
    <div class="head"><span class="title">Networks</span></div>
    <div class="body">
      {#if nets.length}
        <table>
          <thead><tr><th>Network</th><th>Protocol</th><th>Kind</th><th class="n">Devices</th></tr></thead>
          <tbody>
            {#each nets as n (n.id)}
              <tr class:on={n.id === net?.id} onclick={() => (editor.networkPick = n.id)}>
                <td><strong>{n.name}</strong></td><td>{n.protocol}</td><td>{n.kind === "lan" ? "LAN" : "Bus"}</td><td class="n" title="Its plant and its runs' devices">{devicesOn(editor.project, n.id).length + runDevices(n).length}</td>
              </tr>
            {/each}
          </tbody>
        </table>
      {:else}
        <p class="hint">No networks yet. <strong>+ Network</strong> adds one; then put comms plant on it, here or in the plant's Properties.</p>
      {/if}
      {#if net}
        <div class="sel">
          <label>Name <input value={net.name} onchange={(e) => editor.apply((p) => updateNetwork(p, net.id, { name: e.currentTarget.value }))} /></label>
          <div class="pair">
            <label>Protocol <ProtocolSelect value={net.protocol} onchange={(v) => editor.apply((p) => updateNetwork(p, net.id, { protocol: v }))} /></label>
            <label>Kind
              <select value={net.kind} onchange={(e) => editor.apply((p) => updateNetwork(p, net.id, { kind: e.currentTarget.value as "lan" | "bus" }))}>
                <!-- A LAN or a bus (v0.8 E293): a LAN is drawn as it's wired, through any network switch it passes. -->
                <option value="lan">LAN</option>
                <option value="bus">Bus</option>
              </select>
            </label>
          </div>
          <label>Port
            <select value={net.port ? `${net.port.plant}|${net.port.group}` : ""} onchange={(e) => { const v = e.currentTarget.value; const [plant, group] = v.split("|"); editor.apply((p) => updateNetwork(p, net.id, { port: v ? { plant: plant!, group: group! } : null })); }}
              title={net.kind === "lan" ? "The switch's (or a device's) ports it's on: a group of Ethernet ports, or of terminals marked as a serial port, in Terminals…" : "The controller's (or a device's) serial port it's on: a group of terminals marked as a serial port in Terminals…"}>
              <option value="">Not set</option>
              <!-- A LAN can be on a group of Ethernet ports, a switch's (v0.6 E48). -->
              {#each editor.project.plant.flatMap((it) => [...new Set([...portGroups(it), ...(net.kind === "lan" ? ethernetGroups(it) : [])])].map((g) => ({ it, g }))) as o (o.it.id + o.g)}<option value="{o.it.id}|{o.g}">{plantLabel(o.it)} {o.g}</option>{/each}
            </select>
          </label>
          <!-- Its settings (v0.7 E22): the protocol's network fields, each optional. -->
          {#each fields.network as f (f.key)}
            {@const v = net.settings?.[f.key] ?? ""}
            <label title={fieldProblem(f, v) ?? ""}>{f.label}
              {#if f.kind === "pick"}
                <select value={v} onchange={(e) => editor.apply((p) => setNetworkSetting(p, net.id, f.key, e.currentTarget.value))}>
                  <option value="">Not set</option>
                  {#each f.options ?? [] as o (o)}<option value={o}>{o}</option>{/each}
                </select>
              {:else}
                <input class:bad={!!fieldProblem(f, v)} value={v} placeholder={f.usual ?? (f.kind === "subnet" ? "e.g. 192.168.10.0/24" : f.kind === "ip" ? "e.g. 192.168.10.1" : "")} onchange={(e) => editor.apply((p) => setNetworkSetting(p, net.id, f.key, e.currentTarget.value))} />
              {/if}
            </label>
          {/each}
          <label class="tick"><input type="checkbox" checked={net.byOthers === true} onchange={(e) => editor.apply((p) => setNetworkAddressing(p, net.id, { byOthers: e.currentTarget.checked }))} /> Addresses by others</label>
          <label title="On the job's other panels: a list or ranges, which Check treats as taken">Addresses used elsewhere
            <input value={net.usedElsewhere ?? ""} placeholder="e.g. 192.168.10.1 to .20, 10000 to 10020" onchange={(e) => editor.apply((p) => setNetworkAddressing(p, net.id, { usedElsewhere: e.currentTarget.value }))} />
          </label>
          {#if hostComms}
            <p class="hint">
              {#if net.kind === "lan" && hostComms.ethernet?.length}Its port speaks {hostComms.ethernet.join(", ")}.{/if}
              {#if net.kind === "bus" && hostComms.serial?.length}Its port speaks {hostComms.serial.join(", ")}.{/if}
              {#if net.kind === "bus" && hostComms.busMax} It takes {hostComms.busMax} devices.{/if}
              (From its port's owner's device.)
            </p>
          {/if}
          <!-- Runs (v0.8 E295): many devices on it in sets, in wiring order, with no plant made for each. -->
          {#each net.runs ?? [] as run (run.id)}
            {@const ra = runAddresses(net, run)}
            <div class="run" id="run-{run.id}">
              <div class="runhead">
                <input class="runname" value={run.name} onchange={(e) => editor.apply((p) => updateRun(p, net.id, run.id, { name: e.currentTarget.value }))} />
                <span class="hint">{runCount(run)} device{runCount(run) === 1 ? "" : "s"}{ra ? ` · ${ra}` : ""}</span>
              </div>
              <label class="tick"><input type="checkbox" checked={run.returnInPanel === true} onchange={(e) => editor.apply((p) => updateRun(p, net.id, run.id, { returnInPanel: e.currentTarget.checked }))} /> Its return leg ends in the panel</label>
              {#each run.sets as set, i (set.id)}
                <!-- A set: drag to reorder (wiring order), ✕ to remove. -->
                <!-- E303: only the handle starts a drag, so text in its boxes can be selected. -->
                <div class="set" role="listitem" class:over={dragSet && dragSet.set !== set.id && dragSet.run === run.id}
                  ondragover={(e) => { if (dragSet?.run === run.id) e.preventDefault(); }}
                  ondrop={(e) => { e.preventDefault(); const d = dragSet; dragSet = undefined; if (d && d.run === run.id && d.set !== set.id) editor.apply((p) => moveSet(p, net.id, run.id, d.set, i)); }}>
                  <div class="setrow">
                    <span class="grip" role="button" tabindex="-1" title="Drag to reorder" draggable="true" ondragstart={(e) => { dragSet = { run: run.id, set: set.id }; e.dataTransfer?.setData("text/plain", "set"); }} ondragend={() => (dragSet = undefined)}>⋮⋮</span>
                    <select value={set.device} title="Its device: maker and model" onchange={(e) => editor.apply((p) => updateSet(p, net.id, run.id, set.id, { device: e.currentTarget.value }))}>
                      {#if !deviceChoices.some((d) => d.id === set.device)}<option value={set.device}>{deviceName(set.device)}</option>{/if}
                      {#each deviceChoices as d (d.id)}<option value={d.id}>{d.name}</option>{/each}
                    </select>
                    <button class="x" title="Remove the set" onclick={() => editor.apply((p) => removeSet(p, net.id, run.id, set.id))}>✕</button>
                  </div>
                  <div class="setgrid">
                    <label>How many <input type="number" min="1" value={set.count} onchange={(e) => editor.apply((p) => updateSet(p, net.id, run.id, set.id, { count: Number(e.currentTarget.value) }))} /></label>
                    <label>Tags from <input value={set.tagFrom} title="Counted on in its last digits: {setTags(set)}" onchange={(e) => editor.apply((p) => updateSet(p, net.id, run.id, set.id, { tagFrom: e.currentTarget.value }))} /></label>
                    <label>First address <input value={set.firstAddress ?? ""} placeholder={counted?.label ?? ""} title="Its {counted?.label.toLowerCase() ?? "address"}, counted on by Step" onchange={(e) => editor.apply((p) => updateSet(p, net.id, run.id, set.id, { firstAddress: e.currentTarget.value }))} /></label>
                    <label>Step <input type="number" min="1" value={set.step ?? 1} onchange={(e) => editor.apply((p) => updateSet(p, net.id, run.id, set.id, { step: Number(e.currentTarget.value) }))} /></label>
                  </div>
                  <label>Description <input value={set.description ?? ""} onchange={(e) => editor.apply((p) => updateSet(p, net.id, run.id, set.id, { description: e.currentTarget.value }))} /></label>
                </div>
              {/each}
              {#if deviceChoices.length}
                <button onclick={() => editor.apply((p) => addSet(p, net.id, run.id))}>Add set</button>
              {:else}
                <p class="hint">A set is of a device that suits plant: make one in Devices. <button class="link" onclick={() => editor.openDevices([])}>Devices →</button></p>
              {/if}
              <button class="danger" onclick={() => { if (confirm(`Delete ${run.name}? Its ${runCount(run)} devices go with it.`)) editor.apply((p) => deleteRun(p, net.id, run.id)); }}>Delete run</button>
            </div>
          {/each}
          <div class="sub">Devices, in order {#if order.drawn}<span class="hint">(from the drawing)</span>{:else if net.kind === "bus"}<span class="hint">(along the bus)</span>{/if}</div>
          <ol>
            {#each devices as d, i (d.id)}
              <li>
                <span class="tag">{plantLabel(d)}</span><span class="desc">{d.description}{#if order.drawn && d.network !== net.id} <em class="warn">wired on it, not on it in Design</em>{/if}</span>
                {#if !order.drawn}
                  <button disabled={i === 0} title="Earlier" onclick={() => editor.apply((p) => moveOnNetwork(p, d.id, -1))}>↑</button>
                  <button disabled={i === devices.length - 1} title="Later" onclick={() => editor.apply((p) => moveOnNetwork(p, d.id, 1))}>↓</button>
                {/if}
                {#if d.network === net.id}<button class="x" title="Take it off this network" onclick={() => editor.apply((p) => putOnNetwork(p, [d.id], ""))}>×</button>
                {:else}<button title="Put it on this network" onclick={() => editor.apply((p) => putOnNetwork(p, [d.id], net.id))}>+</button>{/if}
              </li>
            {/each}
          </ol>
          {#if unreached.length}
            <div class="sub">On it in Design, not reached by the wiring</div>
            <ul class="unreached">
              {#each unreached as d (d.id)}
                <li><span class="tag">{plantLabel(d)}</span><span class="desc">{d.description}</span><button class="x" title="Take it off this network" onclick={() => editor.apply((p) => putOnNetwork(p, [d.id], ""))}>×</button></li>
              {/each}
            </ul>
          {/if}
          {#if candidates.length}
            <select value="" onchange={(e) => {
              const v = e.currentTarget.value;
              e.currentTarget.value = "";
              if (v) editor.apply((p) => putOnNetwork(p, [v], net.id));
            }}>
              <option value="">Put a device on it…</option>
              {#each candidates as c (c.id)}<option value={c.id}>{plantLabel(c)} {c.description}{c.connects ? "" : " (hardwired now)"}</option>{/each}
            </select>
          {/if}
          <p class="hint">{#if order.drawn}Its port is wired, so its devices and their order come from the drawing: followed from the port to each device's {net.kind === "lan" ? "Ethernet or serial" : "serial"} port and on.{:else}Order is the row order in the table: moving a device here moves its row.{/if}</p>
          <div class="netbtns">
            <button title="Many devices on it in sets, with no plant made for each" onclick={() => editor.apply((p) => { const r = addRun(p, net.id); if (runDeviceChoices(p).length) addSet(p, net.id, r.id); })}>Add run</button>
            <button class="danger" onclick={() => {
              if (confirm(`Delete ${net.name}? Its devices stay, on no network.`)) editor.apply((p) => deleteNetwork(p, net.id));
            }}>Delete network</button>
          </div>
        </div>
      {/if}
    </div>
  </div>
</div>

<style>
  .nview {
    display: grid;
    grid-template-columns: minmax(0, 1fr) 360px;
    gap: 10px;
    height: 100%;
    min-height: 0;
  }
  .panel {
    min-height: 0;
    background: var(--panel);
    border: 1px solid var(--line);
    border-radius: 6px;
    overflow: auto;
  }
  .draw {
    background: var(--raised);
    padding: 12px;
  }
  svg {
    width: 100%;
    max-width: 1400px;
    display: block;
  }
  .head {
    padding: 8px 12px;
    border-bottom: 1px solid var(--line);
  }
  .title {
    font-size: 12px;
    font-weight: 600;
    letter-spacing: 0.06em;
    text-transform: uppercase;
    color: var(--text);
  }
  .body {
    padding: 8px 12px;
    display: flex;
    flex-direction: column;
    gap: 8px;
  }
  table {
    border-collapse: collapse;
    width: 100%;
    font-size: 13px;
  }
  th {
    text-align: left;
    font-weight: normal;
    color: var(--text-2);
    border-bottom: 1px solid var(--line);
    padding: 3px 4px;
  }
  td {
    padding: 4px;
    border-bottom: 1px solid var(--line);
    cursor: default;
  }
  tr.on td {
    background: var(--picked);
  }
  .n {
    text-align: right;
  }
  .sel {
    display: flex;
    flex-direction: column;
    gap: 6px;
    border-top: 1px solid var(--line);
    padding-top: 8px;
  }
  label {
    display: flex;
    flex-direction: column;
    font-size: 12px;
    color: var(--text-2);
    gap: 2px;
    flex: 1;
  }
  .pair {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
    gap: 6px;
  }
  .pair select {
    width: 100%;
    min-width: 0;
    box-sizing: border-box;
  }
  .sub {
    font-size: 12px;
    color: var(--text-2);
  }
  ol,
  .unreached {
    margin: 0;
    padding-left: 22px;
    font-size: 13px;
    max-height: 320px;
    overflow: auto;
  }
  li {
    display: flex;
    gap: 6px;
    align-items: center;
    padding: 1px 0;
  }
  .tag {
    font-weight: 600;
    min-width: 5em;
  }
  .desc {
    flex: 1;
    color: var(--text-3);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  li button {
    padding: 0 6px;
    font-size: 12px;
  }
  .unreached {
    color: var(--warn);
  }
  .warn {
    color: var(--warn);
    font-style: normal;
  }
  .x {
    border: none;
    background: none;
    color: var(--error);
  }
  .hint {
    font-size: 12px;
    color: var(--text-3);
    margin: 0;
  }
  .addresses {
    margin-top: 14px;
    background: var(--panel);
    border: 1px solid var(--line);
    border-radius: 6px;
    padding: 10px 12px;
    display: flex;
    flex-direction: column;
    gap: 6px;
  }
  .addresses h3 {
    margin: 0;
    font-size: 14px;
  }
  table.addr td {
    padding: 2px 4px;
  }
  table.addr input:not([type="checkbox"]) {
    width: 100%;
    min-width: 6em;
    box-sizing: border-box;
  }
  table.addr .tag {
    font-weight: 600;
    white-space: nowrap;
  }
  table.addr .desc {
    color: var(--text-3);
  }
  button.fill {
    margin-left: 4px;
    padding: 0 5px;
    font-size: 11px;
  }
  td.master {
    color: var(--text-3);
    font-style: italic;
  }
  input.bad {
    color: var(--error);
    border-color: var(--error);
  }
  .said {
    margin: 0;
    font-size: 12px;
  }
  .said.error {
    color: var(--error);
  }
  .said.warning {
    color: var(--warn);
  }
  label.tick {
    flex-direction: row;
    align-items: center;
    gap: 6px;
  }
  .run {
    border: 1px solid var(--line);
    border-radius: 6px;
    padding: 6px 8px;
    display: flex;
    flex-direction: column;
    gap: 5px;
    background: var(--raised);
  }
  .runhead {
    display: flex;
    align-items: baseline;
    gap: 8px;
  }
  .runname {
    font-weight: 600;
    width: 8em;
  }
  .set {
    border-top: 1px solid var(--line);
    padding-top: 5px;
    display: flex;
    flex-direction: column;
    gap: 4px;
  }
  .set.over {
    border-top: 2px solid var(--accent);
  }
  .setrow {
    display: flex;
    gap: 6px;
    align-items: center;
  }
  .setrow select {
    flex: 1;
    min-width: 0;
  }
  .grip {
    cursor: grab;
    color: var(--text-3);
    user-select: none;
  }
  .setgrid {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
    gap: 4px 6px;
  }
  .setgrid input,
  .set > label input {
    width: 100%;
    min-width: 0;
    box-sizing: border-box;
  }
  .netbtns {
    display: flex;
    gap: 6px;
  }
  tr.group td {
    background: var(--raised);
    font-size: 12px;
  }
  button.fold {
    border: none;
    background: none;
    padding: 0 4px 0 0;
    color: var(--text-2);
  }
  button.link {
    border: none;
    background: none;
    color: var(--accent);
    padding: 0 4px;
    cursor: pointer;
  }
  button.link.danger {
    color: var(--error);
  }
  input.typed {
    font-style: italic;
    font-weight: 600;
  }
</style>
