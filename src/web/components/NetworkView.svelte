<script lang="ts">
  import type { Snippet } from "svelte";
  /**
   * The Network view (design-v0.4 §7): drawn from the comms rows of the
   * table, as the network sheet prints it. Networks at the side: name,
   * protocol and kind, and each one's devices in order (the row order).
   */
  import { deletePlant, ethernetGroups, portGroups, setDevices, updatePlant } from "../../core/ops";
  import { EQUIPMENT_KINDS, NET_PORT_KINDS, addEquipment, addEquipmentPorts, equipmentLabel, equipmentOf, moveEquipmentPort, portsText, removeEquipmentPort, setEquipmentKind, updateEquipmentPort } from "../../core/equipment";
  import { FIBRE_CONNECTORS, type EquipmentKind, type FibreConnector, type NetPortKind } from "../../core/model";
  import { deleteNetwork, devicesOn, moveOnNetwork, networkData, networkOrder, networkDiagram, offeredFor, putOnNetwork, setGroupPlaces, updateNetwork } from "../../core/network";
  import { NET_SHEET_H } from "../../core/networkdraw";
  import { plantLabel } from "../../core/ops";
  import type { Editor } from "../editor.svelte";
  import Prims from "./Prims.svelte";
  import ProtocolSelect from "./ProtocolSelect.svelte";
  import { addressChecks, addressOf, fieldProblem, fillDown, networkFields, networkMembers, protocolFields, setAddress, setNetworkAddressing, setNetworkSetting, settingsText } from "../../core/addresses";
  import { addNetSet, addNetSetName, countedField, devicesOfSets, moveNetSet, moveNetSetName, netSetDevices, pasteNetSetNames, removeNetSet, removeNetSetName, setAddresses, setDeviceNames, setNetSetAddress, setNetSetTags, setTags, updateNetSet, updateNetSetName } from "../../core/runs";
  import type { NetSet, PlantItem } from "../../core/model";

  let { editor, listActions, pageActions }: { editor: Editor; listActions?: Snippet; pageActions?: Snippet } = $props();

  // Network equipment (v0.8 E324): made and kept here.
  const equipment = $derived(equipmentOf(editor.project));
  let equipPick: string | null = $state(null);
  const eqPick = $derived(equipment.find((q) => q.id === equipPick));
  const eqDevices = $derived((editor.project.devices ?? []).filter((d) => d.kind === "netEquipment" || !d.kind));
  let dragPort: string | undefined = $state();
  let addCount = $state(1);
  let addKind: NetPortKind = $state("ethernet");

  /** Every part of the diagram as its sheets have it (v0.8 E325), one under the other. */
  const diagram = $derived(networkDiagram(networkData(editor.project), 146, { height: NET_SHEET_H, part: 0 }));
  const nets = $derived(editor.project.networks ?? []);
  const net = $derived(nets.find((n) => n.id === editor.networkPick) ?? nets[0]);
  /** In order: from the drawing when its serial port is wired (v0.4.x M7), else Design's row order. */
  const order = $derived(net ? networkOrder(editor.project, net) : { drawn: false, devices: [], switches: [], via: new Map<string, string>() });
  const devices = $derived(order.devices);
  /** On it in Design but not reached by the wiring from its port. */
  const unreached = $derived(net && order.drawn ? devicesOn(editor.project, net.id).filter((d) => !order.devices.includes(d)) : []);
  /** Its devices, each by its port, its port's owner first, with their addresses (v0.7 E22). */
  const members = $derived(net ? networkMembers(editor.project, net) : []);
  const fields = $derived(net ? { ...protocolFields(net.protocol), network: networkFields(net) } : { network: [], device: [] });
  /** *Addresses by others* (v0.8 E305): an empty address cell says so, greyed; one typed is kept and shown. */
  const hintOf = (f: { usual?: string; kind: string; max?: number; min?: number }) => (net?.byOthers ? "by others" : (f.usual ?? (f.kind === "int" && f.max ? `${f.min ?? 0} to ${f.max}` : "")));
  /** Rows picked for Fill down: a plant's id, or a run's device's key (v0.8 E295). */
  let picked: string[] = $state([]);
  /** A network's sets' devices (v0.8 E295, E299), set by set; and which sets are open in the table (folded to start). */
  const runDevs = $derived(net ? netSetDevices(editor.project, net) : []);
  let opened: string[] = $state([]);
  /** The set whose *Paste a column…* box is open (v0.8 E329), and what's in it. */
  let pasting: string | null = $state(null);
  let pasteText = $state("");
  const counted = $derived(net ? countedField(net.protocol) : undefined);
  /** What's been typed for the project's sets (v0.8 E302): offered as one is typed. */
  const setNames = $derived(setDeviceNames(editor.project));
  /** Each group of sets with how many of the network's devices come before it (v0.8 E299). */
  const places = $derived(net ? setGroupPlaces(editor.project, net, order) : []);
  /** The sets that sit after the k-th device (0: before them all). */
  const setsAfter = (k: number): NetSet[] => places.filter((p) => p.at === k).flatMap((p) => p.group.sets);
  /** The table's rows in the network's order (v0.8 E299): its port's owner and switches, its devices with its sets where they fall. */
  const rows = $derived.by(() => {
    const out: ({ kind: "m"; m: (typeof members)[number] } | { kind: "s"; set: NetSet })[] = [];
    let k = 0;
    let lead = true;
    for (const m of members) {
      if (lead && !m.host && !m.switch) {
        lead = false;
        for (const set of setsAfter(0)) out.push({ kind: "s", set });
      }
      out.push({ kind: "m", m });
      if (!m.host && !m.switch) for (const set of setsAfter(++k)) out.push({ kind: "s", set });
    }
    if (lead) for (const set of setsAfter(0)) out.push({ kind: "s", set });
    return out;
  });
  /** *Devices, in order* (v0.8 E299): its plant with its sets where they fall, each moved as a row while nothing's wired. */
  const listed = $derived.by(() => {
    const out: ({ kind: "d"; d: PlantItem } | { kind: "s"; set: NetSet })[] = setsAfter(0).map((set) => ({ kind: "s" as const, set }));
    devices.forEach((d, i) => {
      out.push({ kind: "d", d });
      for (const set of setsAfter(i + 1)) out.push({ kind: "s", set });
    });
    return out;
  });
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
  /** What can go on it (v0.8 E328): only plant and equipment the network can take. */
  const candidates = $derived(net ? offeredFor(editor.project, net) : []);
  /** Its devices folded at the drawing's foot (v0.8 E327): folded to start, and as set by hand while the view is open. */
  let devOpen = $state(false);
  /** The open table's height: room under the drawing as tall, so its foot scrolls up clear of it (v0.8 E331). */
  let devH = $state(0);
  const plural = (n: number, w: string) => `${n} ${w}${n === 1 ? "" : "s"}`;
  /** The folded line's count: its devices, and its sets with how many they hold. */
  const devSaid = $derived(
    net ? [plural(devices.length + unreached.length, "device"), ...(net.sets?.length ? [`${plural(net.sets.length, "set")} of ${runDevs.length}`] : [])].join(" · ") : "",
  );
</script>

<div class="nview">
  <div class="panel draw">
    <!-- Its page's own (v0.8 E348): Place as sheet, Export PDF. -->
    {#if pageActions}<div class="phead">{@render pageActions()}</div>{/if}
    <div class="dscroll" style:padding-bottom={devOpen && net ? `${devH + 12}px` : null}>
      <!-- Interface, not sheet (v0.8 E275): its lines and text in the theme's text on its panel. *Place as sheet* still makes ink on paper.
           The picked network's prims in the accent (v0.8 E326). -->
      <svg viewBox="-2 -2 {diagram.w + 4} {diagram.h + 4}" style:aspect-ratio="{diagram.w + 4} / {diagram.h + 4}" style="--prim-ink: var(--text); --paper: var(--raised)">
        <Prims prims={diagram.prims} pick={net?.id} />
      </svg>
    </div>
    <!-- The picked network's devices and their addresses (v0.7 E22), folded at the drawing's foot (v0.8 E327): one line;
         a click opens the table upward, over the drawing, as a plant's terminals do (E320). -->
    {#if net}
      <div class="dfoot" class:open={devOpen}>
        {#if devOpen}
          <div class="dpanel" role="region" aria-label="Devices on it" bind:offsetHeight={devH}>
            <div class="addresses">
              {#if net.byOthers}
                <p class="hint">Addresses by others: none is asked for here.</p>
              {:else}
                <p class="hint">Its devices in order, its port's owner first. Type an address; tick rows and <strong>Fill down</strong> a column to count on from the first.</p>
              {/if}
              <datalist id="set-names">{#each setNames as n (n)}<option value={n}></option>{/each}</datalist>
              {#if members.length || net.sets?.length}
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
                    {#each rows as row (row.kind === "m" ? row.m.item.id + row.m.port : row.set.id)}
                      {#if row.kind === "m"}
                      {@const m = row.m}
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
                          <td><input class:bad={!!fieldProblem(f, v)} class:others={net.byOthers && !v} title={fieldProblem(f, v) ?? ""} value={v} placeholder={hintOf(f)} onchange={(e) => editor.apply((p) => setAddress(p, m.item.id, net.id, f.key, e.currentTarget.value))} /></td>
                          {/if}
                        {/each}
                      </tr>
                      {:else}
                      <!-- A set (v0.8 E299): where it falls in the order, folded to one line; opened, its fields and a row a device. -->
                      {@const set = row.set}
                      {@const open = opened.includes(set.id)}
                      {@const addr = setAddresses(net, set)}
                      {@const devs = runDevs.filter((d) => d.set.id === set.id)}
                      <tr class="group">
                        <td><input type="checkbox" title="Pick the set" checked={devs.every((d) => picked.includes(d.key))} onchange={(e) => (picked = e.currentTarget.checked ? [...new Set([...picked, ...devs.map((d) => d.key)])] : picked.filter((k) => !devs.some((d) => d.key === k)))} /></td>
                        <td colspan={3 + fields.device.length}>
                          <button class="fold" title={open ? "Fold the set" : "Open the set: its fields and its devices"} onclick={() => (opened = open ? opened.filter((x) => x !== set.id) : [...opened, set.id])}>{open ? "▾" : "▸"}</button>
                          <strong>{setTags(set)}</strong> · {set.count}{set.device ? ` · ${set.device}` : ""}{addr ? ` · ${addr}` : ""}{set.description ? ` · ${set.description}` : ""}
                        </td>
                      </tr>
                      {#if open}
                        <tr class="inrun setedit">
                          <td></td>
                          <td colspan={3 + fields.device.length}>
                            <div class="setgrid">
                              <label>Device <input value={set.device} list="set-names" placeholder="e.g. VAV controller" title="What it is, typed: the diagram, its block and this table call it this" onchange={(e) => editor.apply((p) => updateNetSet(p, net.id, set.id, { device: e.currentTarget.value }))} /></label>
                              <label>How many <input type="number" min="1" value={set.count} disabled={!!set.names} title={set.names ? "Its list's length" : ""} onchange={(e) => editor.apply((p) => updateNetSet(p, net.id, set.id, { count: Number(e.currentTarget.value) }))} /></label>
                              <!-- Its tags (v0.8 E329): counted on from the first, or named one by one in the rows under it. -->
                              <div class="tagsmode" role="group" aria-label="Tags">
                                <span class="lbl">Tags</span>
                                <div class="seg">
                                  <button class:on={!set.names} aria-pressed={!set.names} title="Counted on from Tags from" onclick={() => editor.apply((p) => setNetSetTags(p, net.id, set.id, false))}>Counted</button>
                                  <button class:on={!!set.names} aria-pressed={!!set.names} title="A tag typed for each device, a row each" onclick={() => editor.apply((p) => setNetSetTags(p, net.id, set.id, true))}>Named</button>
                                </div>
                              </div>
                              {#if !set.names}
                                <label>Tags from <input value={set.tagFrom} title="Counted on in its last digits: {setTags(set)}" onchange={(e) => editor.apply((p) => updateNetSet(p, net.id, set.id, { tagFrom: e.currentTarget.value }))} /></label>
                              {/if}
                              <label>First address <input value={set.firstAddress ?? ""} placeholder={counted?.label ?? ""} title="Its {counted?.label.toLowerCase() ?? "address"}, counted on by Step" onchange={(e) => editor.apply((p) => updateNetSet(p, net.id, set.id, { firstAddress: e.currentTarget.value }))} /></label>
                              <label>Step <input type="number" min="1" value={set.step ?? 1} onchange={(e) => editor.apply((p) => updateNetSet(p, net.id, set.id, { step: Number(e.currentTarget.value) }))} /></label>
                              <label class="wide">Description <input value={set.description ?? ""} onchange={(e) => editor.apply((p) => updateNetSet(p, net.id, set.id, { description: e.currentTarget.value }))} /></label>
                              <button class="x" title="Remove the set" onclick={() => editor.apply((p) => removeNetSet(p, net.id, set.id))}>✕</button>
                              </div>
                              <!-- *List each on its block* is the block's now, in its Properties in Draft (v0.8 E337). -->
                              {#if set.names}
                                <div class="setgrid">
                                  <button onclick={() => editor.apply((p) => addNetSetName(p, net.id, set.id))}>Add row</button>
                                  <button onclick={() => { pasting = pasting === set.id ? null : set.id; pasteText = ""; }}>Paste a column…</button>
                                </div>
                              {/if}
                              {#if set.names && pasting === set.id}
                                <div class="paste">
                                  <textarea rows="5" bind:value={pasteText} placeholder="A tag a line, e.g. from a schedule: HM-CHW-01, HM-CHW-02…" aria-label="Tags to paste"></textarea>
                                  <button disabled={!pasteText.trim()} onclick={() => { const t = pasteText; editor.apply((p) => pasteNetSetNames(p, net.id, set.id, t)); pasting = null; }}>Fill the list</button>
                                </div>
                              {/if}
                          </td>
                        </tr>
                        {#each devs as d (d.key)}
                          <tr class="inrun">
                            <td><input type="checkbox" checked={picked.includes(d.key)} onchange={(e) => (picked = e.currentTarget.checked ? [...picked, d.key] : picked.filter((x) => x !== d.key))} /></td>
                            {#if set.names}
                              <!-- A named set's row (v0.8 E329): its tag typed, moved and removed here. -->
                              <td class="tag"><input class="nametag" value={d.tag} aria-label="Tag" onchange={(e) => editor.apply((p) => updateNetSetName(p, net.id, set.id, d.index, { tag: e.currentTarget.value }))} /></td>
                              <td class="desc">{d.description}</td>
                              <td class="rowbtns">
                                <button disabled={d.index === 0} title="Earlier" onclick={() => editor.apply((p) => moveNetSetName(p, net.id, set.id, d.index, -1))}>↑</button>
                                <button disabled={d.index === set.names.length - 1} title="Later" onclick={() => editor.apply((p) => moveNetSetName(p, net.id, set.id, d.index, 1))}>↓</button>
                                <button class="x" disabled={set.names.length === 1} title="Remove the row" onclick={() => editor.apply((p) => removeNetSetName(p, net.id, set.id, d.index))}>✕</button>
                              </td>
                            {:else}
                              <td class="tag">{d.tag}</td>
                              <td class="desc">{d.description}</td>
                              <td>–</td>
                            {/if}
                            {#each fields.device as f (f.key)}
                              {@const v = d.address[f.key] ?? ""}
                              <td><input class:bad={!!fieldProblem(f, v)} class:others={net.byOthers && !v} class:typed={d.typed.includes(f.key)} title={fieldProblem(f, v) ?? (d.typed.includes(f.key) ? "Typed over on this one" : f.key === counted?.key ? "Counted on from the set's first address" : "")} value={v} placeholder={hintOf(f)} onchange={(e) => editor.apply((p) => setNetSetAddress(p, net.id, d.key, f.key, e.currentTarget.value))} /></td>
                            {/each}
                          </tr>
                        {/each}
                      {/if}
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
          </div>
        {/if}
        <button class="dline" aria-expanded={devOpen} onclick={() => (devOpen = !devOpen)} title={devOpen ? "Fold its devices away" : "Open its devices and their addresses, over the drawing"}>
          <span class="caret">{devOpen ? "▾" : "▸"}</span>
          <span class="dk">Devices on it</span>
          <span class="dn">{net.name}{net.protocol ? ` · ${net.protocol}` : ""}{settingsText(net) ? ` · ${settingsText(net)}` : ""}{net.port ? ` · ${net.port.group}` : ""}</span>
          <span class="dc">{devSaid}</span>
        </button>
      </div>
    {/if}
  </div>
  <div class="panel side">
    <!-- Network equipment (v0.8 E324): a list of its own above the networks, none of them one network's. -->
    <div class="head"><span class="title">Network equipment</span></div>
    <div class="body equip">
      {#if equipment.length}
        <table>
          <thead><tr><th>Tag</th><th>Kind</th><th>Ports</th></tr></thead>
          <tbody>
            {#each equipment as q (q.id)}
              <tr class:on={q.id === eqPick?.id} onclick={() => (equipPick = equipPick === q.id ? null : q.id)}>
                <td><strong>{plantLabel(q)}</strong></td><td>{equipmentLabel(q.equipment!)}</td><td class="hint">{portsText(q)}</td>
              </tr>
            {/each}
          </tbody>
        </table>
      {:else}
        <p class="hint">None yet: a switch, a gateway, a converter or a patch point in the panel, with its ports.</p>
      {/if}
      <select value="" aria-label="Add equipment" onchange={(e) => { const k = e.currentTarget.value as EquipmentKind; e.currentTarget.value = ""; if (!k) return; let id = ""; editor.apply((p) => void (id = addEquipment(p, k).id)); if (id) equipPick = id; }}>
        <option value="">Add equipment…</option>
        {#each EQUIPMENT_KINDS as k (k.value)}<option value={k.value}>{k.label}</option>{/each}
      </select>
      {#if eqPick}
        {@const q = eqPick}
        <div class="sel eqsel">
          <div class="pair">
            <label>Kind
              <select value={q.equipment} onchange={(e) => editor.apply((p) => setEquipmentKind(p, q.id, e.currentTarget.value as EquipmentKind))}>
                {#each EQUIPMENT_KINDS as k (k.value)}<option value={k.value}>{k.label}</option>{/each}
              </select>
            </label>
            <label>Device
              <select value={q.device ?? ""} title="Its make, model and size: Layout and the bill of materials read it" onchange={(e) => editor.apply((p) => setDevices(p, [`plant:${q.id}`], e.currentTarget.value || null))}>
                <option value="">None yet</option>
                {#each eqDevices as d (d.id)}<option value={d.id}>{d.name}</option>{/each}
              </select>
            </label>
          </div>
          <label>Description <input value={q.description} onchange={(e) => editor.apply((p) => updatePlant(p, q.id, { description: e.currentTarget.value }))} /></label>
          {#if q.equipment === "patch"}<p class="hint">A patch point has no power: it passes a cable straight through, port to port.</p>
          {:else if q.ports?.some((x) => x.powers)}<p class="hint">Powered over {q.ports.find((x) => x.powers)!.name} (PoE): no + and − of its own.</p>
          {:else}<p class="hint">Power: its + and − terminals, drafted and checked as any part's.</p>{/if}
          <div class="sub">Ports</div>
          <!-- A row a port (E324): its kind and its name, as a module's terminal is named; dragged by its handle (E303). -->
          {#each q.ports ?? [] as port, i (port.key)}
            <div class="portrow" role="listitem" class:over={dragPort && dragPort !== port.key}
              ondragover={(e) => { if (dragPort) e.preventDefault(); }}
              ondrop={(e) => { e.preventDefault(); const d = dragPort; dragPort = undefined; if (d && d !== port.key) editor.apply((p) => moveEquipmentPort(p, q.id, d, i)); }}>
              <span class="grip" role="button" tabindex="-1" title="Drag to reorder" draggable="true" ondragstart={(e) => { dragPort = port.key; e.dataTransfer?.setData("text/plain", "port"); }} ondragend={() => (dragPort = undefined)}>⋮⋮</span>
              <select value={port.kind} onchange={(e) => editor.apply((p) => updateEquipmentPort(p, q.id, port.key, { kind: e.currentTarget.value as NetPortKind }))}>
                {#each NET_PORT_KINDS as k (k.value)}<option value={k.value}>{k.label}</option>{/each}
              </select>
              <input value={port.name} onchange={(e) => editor.apply((p) => updateEquipmentPort(p, q.id, port.key, { name: e.currentTarget.value }))} />
              {#if port.kind === "fibre"}
                <!-- A fibre port's connector (v0.8 E330): how it's drawn and what's written by it, nothing else. -->
                <select class="conn" aria-label="Connector" title="Connector: how the port is drawn and what's written by it" value={port.connector ?? "sfp"} onchange={(e) => editor.apply((p) => updateEquipmentPort(p, q.id, port.key, { connector: e.currentTarget.value as FibreConnector }))}>
                  {#each FIBRE_CONNECTORS as c (c.value)}<option value={c.value}>{c.label}</option>{/each}
                </select>
              {:else if port.kind === "ethernet" && q.equipment !== "patch"}
                <!-- PoE (v0.8 E330): one port of an item at most; ticked, its + and − go. -->
                <label class="tick poe" title="Powered over this port (PoE): no + and − of its own. One port at most"><input type="checkbox" checked={port.powers === true} onchange={(e) => editor.apply((p) => updateEquipmentPort(p, q.id, port.key, { powers: e.currentTarget.checked }))} /> Powers it</label>
              {/if}
              <button class="x" title="Remove the port" onclick={() => editor.apply((p) => removeEquipmentPort(p, q.id, port.key))}>✕</button>
            </div>
          {/each}
          <div class="portadd">
            <input type="number" min="1" max="48" bind:value={addCount} aria-label="How many" />
            <span>×</span>
            <select bind:value={addKind} aria-label="Kind of port">
              {#each NET_PORT_KINDS as k (k.value)}<option value={k.value}>{k.label}</option>{/each}
            </select>
            <button onclick={() => editor.apply((p) => void addEquipmentPorts(p, q.id, addKind, addCount))}>Add</button>
          </div>
          <button class="danger" onclick={() => { if (confirm(`Delete ${plantLabel(q)}? Its block on a sheet goes with it.`)) { editor.apply((p) => deletePlant(p, q.id)); equipPick = null; } }}>Delete equipment</button>
        </div>
      {/if}
    </div>
    <div class="head"><span class="title">Networks</span>{#if listActions}<span class="acts">{@render listActions()}</span>{/if}</div>
    <div class="body">
      {#if nets.length}
        <table>
          <thead><tr><th>Network</th><th>Protocol</th><th>Kind</th><th class="n">Devices</th></tr></thead>
          <tbody>
            {#each nets as n (n.id)}
              <tr class:on={n.id === net?.id} onclick={() => (editor.networkPick = n.id)}>
                <td><strong>{n.name}</strong></td><td>{n.protocol}</td><td>{n.kind === "lan" ? "LAN" : "Bus"}</td><td class="n" title="Its plant and its sets' devices">{devicesOn(editor.project, n.id).length + netSetDevices(editor.project, n).length}</td>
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
          <!-- The network the controller sits on (v0.8 E323): drawn above it on the diagram; one network at most. -->
          <label class="tick" title="Drawn above the controller on the diagram, the controller hanging from it, dashed where its addresses are by others. One network at most"><input type="checkbox" checked={net.sitsOn === true} onchange={(e) => editor.apply((p) => updateNetwork(p, net.id, { sitsOn: e.currentTarget.checked }))} /> The controller sits on this</label>
          {#if net.sitsOn}
            <label title="Typed: nothing past this network is drawn">Beyond it <input value={net.beyond ?? ""} placeholder="e.g. to the site WAN, by others" onchange={(e) => editor.apply((p) => updateNetwork(p, net.id, { beyond: e.currentTarget.value }))} /></label>
          {/if}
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
          {#if net.kind === "bus"}
            <!-- The network's (v0.8 E299): its sets' blocks on a sheet take RETURN terminals. -->
            <label class="tick"><input type="checkbox" checked={net.returnInPanel === true} onchange={(e) => editor.apply((p) => updateNetwork(p, net.id, { returnInPanel: e.currentTarget.checked }))} /> Its return leg ends in the panel</label>
          {/if}
          <div class="sub">Devices, in order {#if order.drawn}<span class="hint">(from the drawing)</span>{:else if net.kind === "bus"}<span class="hint">(along the bus)</span>{/if}</div>
          <ol>
            {#each listed as row, i (row.kind === "d" ? row.d.id : row.set.id)}
              {#if row.kind === "d"}
              {@const d = row.d}
              <li>
                <span class="tag">{plantLabel(d)}</span><span class="desc">{d.description}{#if order.drawn && d.network !== net.id} <em class="warn">wired on it, not on it in Design</em>{/if}</span>
                {#if !order.drawn}
                  <button disabled={devices.indexOf(d) === 0} title="Earlier" onclick={() => editor.apply((p) => moveOnNetwork(p, d.id, -1))}>↑</button>
                  <button disabled={devices.indexOf(d) === devices.length - 1} title="Later" onclick={() => editor.apply((p) => moveOnNetwork(p, d.id, 1))}>↓</button>
                {/if}
                {#if d.network === net.id}<button class="x" title="Take it off this network" onclick={() => editor.apply((p) => putOnNetwork(p, [d.id], ""))}>×</button>
                {:else}<button title="Put it on this network" onclick={() => editor.apply((p) => putOnNetwork(p, [d.id], net.id))}>+</button>{/if}
              </li>
              {:else}
              <!-- A set (v0.8 E299): a row in the order, moved as a device's is while nothing's wired. -->
              {@const set = row.set}
              <li class="setrow">
                <span class="tag">{setTags(set)}</span><span class="desc">{set.count} × {set.device || "device"}{set.description ? ` · ${set.description}` : ""}</span>
                {#if !order.drawn}
                  <button disabled={i === 0} title="Earlier" onclick={() => editor.apply((p) => moveNetSet(p, net.id, set.id, -1))}>↑</button>
                  <button disabled={i === listed.length - 1} title="Later" onclick={() => editor.apply((p) => moveNetSet(p, net.id, set.id, 1))}>↓</button>
                {/if}
                <button class="x" title="Remove the set" onclick={() => editor.apply((p) => removeNetSet(p, net.id, set.id))}>×</button>
              </li>
              {/if}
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
              {#each candidates as c (c.id)}<option value={c.id}>{plantLabel(c)} {c.description}</option>{/each}
            </select>
          {/if}
          <p class="hint">{#if order.drawn}Its port is wired, so its devices and their order come from the drawing: followed from the port to each device's {net.kind === "lan" ? "Ethernet or serial" : "serial"} port and on.{:else}Order is the row order in the table: moving a device here moves its row.{/if}</p>
          <div class="netbtns">
            <button title="Many field devices of one kind on it, tagged and addressed counting on, with no plant made for each" onclick={() => { let id = ""; editor.apply((p) => void (id = addNetSet(p, net.id).id)); if (id) { opened = [...opened, id]; devOpen = true; } }}>Add set</button>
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
  .body.equip {
    border-bottom: 1px solid var(--line);
  }
  .portrow,
  .portadd {
    display: flex;
    gap: 6px;
    align-items: center;
  }
  .portrow.over {
    border-top: 2px solid var(--accent);
  }
  .portrow input:not([type="checkbox"]) {
    flex: 1;
    min-width: 4.5em;
  }
  /* A port's kind beside its name (v0.8 E330): the name keeps room with a connector or Powers it beside it. */
  .portrow select:not(.conn) {
    flex: none;
    width: 8em;
  }
  .portadd input {
    width: 4em;
  }
  .portrow select.conn {
    flex: none;
    width: 7.6em;
  }
  label.poe {
    flex: none;
    white-space: nowrap;
  }
  .grip {
    cursor: grab;
    color: var(--text-3);
    user-select: none;
  }
  input.others::placeholder {
    color: var(--text-3);
    font-style: italic;
  }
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
    display: flex;
    flex-direction: column;
    overflow: hidden;
  }
  .dscroll {
    flex: 1;
    min-height: 0;
    overflow: auto;
    padding: 12px;
  }
  /* Its devices at the foot (v0.8 E327): one line; open, the table rises over the drawing from it. */
  .dfoot {
    position: relative;
    border-top: 1px solid var(--line);
    background: var(--panel);
  }
  .dpanel {
    position: absolute;
    left: 0;
    right: 0;
    bottom: 100%;
    max-height: min(70vh, 620px);
    overflow: auto;
    padding: 10px 12px;
    background: var(--panel);
    border-top: 2px solid var(--accent);
    box-shadow: 0 -6px 16px var(--shadow);
    z-index: 4;
    display: flex;
    flex-direction: column;
    gap: 6px;
  }
  .dline {
    display: flex;
    align-items: center;
    gap: 8px;
    width: 100%;
    padding: 6px 12px;
    border: none;
    border-radius: 0;
    background: none;
    color: var(--text-2);
    cursor: pointer;
    text-align: left;
    overflow: hidden;
    white-space: nowrap;
  }
  .dline .dk {
    font-size: 11px;
    font-weight: 600;
    letter-spacing: 0.06em;
    text-transform: uppercase;
  }
  .dline .dn {
    font-size: 12px;
    color: var(--text);
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .dline .dc {
    font-size: 12px;
    color: var(--text-3);
  }
  .caret {
    font-size: 10px;
    width: 10px;
  }
  svg {
    width: 100%;
    max-width: 1400px;
    display: block;
  }
  .head {
    padding: 8px 12px;
    border-bottom: 1px solid var(--line);
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
  }
  /* Its list's and its page's own (v0.8 E348). */
  .acts,
  .phead {
    display: flex;
    gap: 6px;
    align-items: center;
  }
  .phead {
    justify-content: flex-end;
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
  /* The picked network's row (v0.8 E326): the accent along its edge as well as its fill. */
  tr.on td:first-child {
    box-shadow: inset 3px 0 0 var(--accent);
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
    display: flex;
    flex-direction: column;
    gap: 6px;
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
  /* A set opened in the address table (v0.8 E299): its fields in one row, then its devices. */
  .setgrid {
    display: flex;
    flex-wrap: wrap;
    gap: 4px 10px;
    align-items: end;
    padding: 4px 0;
  }
  .setgrid label {
    font-size: 11px;
    color: var(--text-3);
  }
  .setgrid input {
    display: block;
    width: 8em;
  }
  .setgrid input[type="number"] {
    width: 5em;
  }
  .setgrid .wide input {
    width: 16em;
  }
  li.setrow .tag {
    color: var(--text-2);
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
  /* A set's tags (v0.8 E329): Counted or Named, a two-way switch. */
  .tagsmode .lbl {
    display: block;
    font-size: 11px;
    color: var(--text-3);
  }
  .seg {
    display: flex;
  }
  .seg button {
    border-radius: 0;
    padding: 2px 8px;
    font-size: 12px;
  }
  .seg button:first-child {
    border-radius: 4px 0 0 4px;
  }
  .seg button:last-child {
    border-radius: 0 4px 4px 0;
    border-left: none;
  }
  .seg button.on {
    background: var(--fill);
    color: var(--on-fill);
  }
  .paste {
    display: flex;
    gap: 6px;
    align-items: flex-end;
    padding-bottom: 4px;
  }
  .paste textarea {
    flex: 1;
    max-width: 30em;
    font-size: 12px;
  }
  td.rowbtns {
    white-space: nowrap;
  }
  td.rowbtns button {
    padding: 0 5px;
    font-size: 11px;
  }
  table.addr input.nametag {
    min-width: 8em;
    font-weight: 600;
  }
  input.typed {
    font-style: italic;
    font-weight: 600;
  }
</style>
