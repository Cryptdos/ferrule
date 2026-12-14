<script lang="ts">
  /**
   * What's picked in the Controller view, edited in place (v0.8 E292; once its Properties, v0.5 A67): `part="strip"`
   * is the one line under the rail for the controller, a module or a spare slot (option B: no card changes size);
   * `part="point"` is a module's channel or point, in the strip at the foot of the view that Equipment's points use.
   * A module's terminals are in the Terminals window.
   */
  import { allocate, channelLabel, channelTypes, pointOnChannel, signalsFor, updateChannel } from "../../core/design";
  import { deleteController, moveSlot, removeSlot, saveModuleDevice, setModuleCommons, setSlotAddress, sharedPins, updateController, updateModule } from "../../core/controllers";
  import { isOutputForm, pointName, pointRef, things } from "../../core/points";
  import { MODULE_TYPES, controllerTag, moduleType, moduleTypeName, outputLimit, slotAddress, viewsOf } from "../../core/modules";
  import { FORM_GROUPS, OUTPUT_TYPES, POINT_FORMS, type ModuleType, type PointForm } from "../../core/model";
  import { plantLabel, setDevices, updatePlant, updatePoint } from "../../core/ops";
  import { deviceRows, deviceSuits } from "../../core/devicerows";
  import type { Editor } from "../editor.svelte";
  import Conditions from "./Conditions.svelte";
  import TypeBadge from "./TypeBadge.svelte";
  import PointTerminals from "./PointTerminals.svelte";
  import FollowDelay from "./FollowDelay.svelte";

  let { editor, part }: { editor: Editor; part: "strip" | "point" } = $props();

  const pick = $derived(editor.designPick);
  const ctrl = $derived(editor.project.controllers?.find((c) => c.id === pick.controller) ?? editor.project.controllers?.[0]);
  const module = $derived(pick.plant.length === 1 ? editor.project.plant.find((p) => p.id === pick.plant[0] && p.module) : undefined);
  const slotIndex = $derived(module && ctrl ? ctrl.slots.findIndex((s) => s.module === module.id) : pick.slot ?? -1);
  const point = $derived(module && pick.point ? module.points?.find((q) => q.name === pick.point) : undefined);
  const list = $derived(things(editor.project));
  const device = $derived(module?.device ? editor.project.devices?.find((d) => d.id === module.device) : undefined);

  const move = (by: number) => {
    if (!ctrl || slotIndex < 0) return;
    const c = ctrl.id;
    const i = slotIndex;
    editor.apply((p) => moveSlot(p, c, i, i + by));
    if (!module) editor.designPick = { plant: [], controller: c, slot: i + by };
  };
  function removeModule() {
    if (!ctrl || !module || slotIndex < 0) return;
    const c = ctrl.id;
    const i = slotIndex;
    if (!confirm(`Delete ${plantLabel(module)} and every view of it?`)) return;
    if (editor.apply((p) => removeSlot(p, c, i))) editor.designPick = { plant: [] };
  }
  const setPoint = (name: string, patch: Parameters<typeof updatePoint>[3]) => {
    if (!module) return;
    const id = module.id;
    if (editor.apply((p) => updatePoint(p, id, name, patch)) && patch.name) editor.designPick = { plant: [id], point: patch.name.trim() };
  };
  /** Its device, picked here (v0.8 E292), as a plant's is in its block. */
  const devRow = $derived(module ? deviceRows(editor.project).find((r) => r.key === `plant:${module.id}`) : undefined);
  const offered = $derived(devRow ? [...(editor.project.devices ?? [])].filter((d) => deviceSuits(d, devRow) || d.id === device?.id).sort((a, b) => a.name.localeCompare(b.name)) : []);
  function giveDevice(id: string) {
    if (!module) return;
    const key = `plant:${module.id}`;
    editor.apply((p) => void setDevices(p, [key], id || null));
  }
</script>

{#if part === "point" && module && point && ctrl}
  {@const types = channelTypes(module, point)}
  {@const on = pointOnChannel(editor.project, { module: module.id, point: point.name })}
  <div class="grid">
    {#if types.length}
      <div class="line wide">Takes {#each types as t (t)}<TypeBadge type={t} />{/each}{#if types.length === 2}<span class="hint">(a universal input)</span>{:else if types.length === 4}<span class="hint">(a universal channel)</span>{/if}</div>
      {#if on}
        <div class="line wide">
          <span>{pointName(editor.project, on.plant, on.point)}</span>
          <button onclick={() => editor.apply((p) => allocate(p, on.plant.id, on.point.name, null))} title="Take the point off this channel">Unallocate</button>
        </div>
        <label>Label <input value={channelLabel(editor.project, module, point)} disabled title="It follows the point on this channel" /></label>
      {:else}
        <p class="hint wide">Spare: drag a point onto it from Unallocated.</p>
        <label>Label
          <input value={point.label ?? ""} placeholder="What it does on this job, e.g. SF-01 running" title="Printed along its wire under the module's terminals, and in the IO schedule" onchange={(e) => setPoint(point.name, { label: e.currentTarget.value })} />
        </label>
      {/if}
      <!-- The channel's signal (v0.6 E41), from the lists for the types it takes: Check compares it with the point wired to it. -->
      <label>Signal
        <select value={point.signal ?? ""} onchange={(e) => editor.apply((p) => updateChannel(p, module.id, point.name, { signal: e.currentTarget.value }))}>
          <option value="">Not set</option>
          {#each signalsFor(module, point) as s (s)}<option value={s}>{s}</option>{/each}
        </select>
      </label>
    {:else}
      <label>Name <input value={point.name} onchange={(e) => setPoint(point.name, { name: e.currentTarget.value })} /></label>
      <label>Form
        <select value={point.form} onchange={(e) => setPoint(point.name, { form: e.currentTarget.value as PointForm })}>
          {#if point.form === "none"}<option value="none" disabled>Choose its form…</option>{/if}
          {#each FORM_GROUPS as g (g.value)}
            <optgroup label={g.label}>
              {#each POINT_FORMS.filter((f) => f.group === g.value) as f (f.value)}<option value={f.value}>{f.label}: {f.hint.charAt(0).toLowerCase() + f.hint.slice(1)}{f.side ? `  → ${f.side}` : ""}</option>{/each}
            </optgroup>
          {/each}
        </select>
      </label>
    {/if}
    <!-- A digital output's kind and most, a power output's most (v0.8 E338, E339): its own, or its device's where it holds one. -->
    {#if outputLimit(editor.project, module, point)}
      {@const lim = outputLimit(editor.project, module, point)!}
      {#if !lim.power}
        <label title={lim.typeFromDevice ? "Its module's device says, for all its digital outputs" : "A relay's contact, or a transistor, which switches DC only: Check warns where one switches AC"}>Type
          <select value={lim.typeFromDevice ? lim.type : (point.outType ?? "")} disabled={lim.typeFromDevice} onchange={(e) => editor.apply((p) => updateChannel(p, module.id, point.name, { outType: e.currentTarget.value as "relay" | "transistor" | "" }))}>
            <option value="">Not said</option>
            {#each OUTPUT_TYPES as t (t.value)}<option value={t.value}>{t.label}</option>{/each}
          </select>
          {#if lim.typeFromDevice}<span class="hint">From its device</span>{/if}
        </label>
      {/if}
      <label title={lim.maxFromDevice ? "Its module's device says" : lim.power ? "The most it can give, amps: Simulate and Check read what's wired to it against it" : "The most it can switch, amps: Simulate and Check read what it switches against it"}>Max current
        <span class="amps"><input type="number" min="0" step="any" value={lim.maxA ?? ""} placeholder="–" disabled={lim.maxFromDevice} onchange={(e) => editor.apply((p) => updateChannel(p, module.id, point.name, { maxA: Number(e.currentTarget.value) || 0 }))} /> A</span>
        {#if lim.maxFromDevice}<span class="hint">From its device</span>{/if}
      </label>
    {/if}
    <div class="wide pterms"><PointTerminals {editor} item={module} {point} /></div>
    {#if !types.length && isOutputForm(point.form)}
      <div class="section wide">In Simulate</div>
      <label class="tick wide"><input type="radio" checked={!point.follows?.length} onchange={() => setPoint(point.name, { follows: null })} /> Clicked</label>
      <label class="tick wide">
        <input
          type="radio"
          checked={!!point.follows?.length}
          onchange={() => {
            const first = list.find((x) => x.ref !== pointRef(module.id, point.name));
            if (first) setPoint(point.name, { follows: [{ ref: first.ref, on: true }] });
          }}
        /> Follows
      </label>
      {#if point.follows?.length}
        <div class="wide">
          <Conditions {list} value={point.follows} join={point.join ?? "and"} exclude={pointRef(module.id, point.name)} onchange={(v, join) => setPoint(point.name, { follows: v, join })} />
          <FollowDelay {point} onchange={(patch) => setPoint(point.name, patch)} />
        </div>
      {/if}
    {/if}
  </div>
{:else if part === "strip" && module && ctrl}
  {@const m = module.module!}
  <!-- A module's settings, one line under the rail (v0.8 E292, option B). -->
  <div class="strip">
    <div class="who"><strong>{plantLabel(module)}</strong> <span class="hint">module {slotIndex + 1} of {ctrl.slots.length}</span></div>
    <label>Type
      <select value={m.type} onchange={(e) => editor.apply((p) => updateModule(p, module.id, { type: e.currentTarget.value as ModuleType }))}>
        {#each MODULE_TYPES as t (t.value)}<option value={t.value}>{t.label}</option>{/each}
      </select>
    </label>
    {#if moduleType(m.type).channels}
      <label>Channels
        <input class="short" type="number" min="1" max="64" value={m.channels ?? 8} title="The count: Generate in Terminals… makes its terminals" onchange={(e) => editor.apply((p) => updateModule(p, module.id, { channels: Number(e.currentTarget.value) }))} />
      </label>
    {/if}
    <label title={m.address ? "Set by hand: clear it for rail order" : "Rail order"}>Address
      <input
        class="short"
        type="number"
        min="1"
        max="255"
        value={slotAddress(editor.project, ctrl, slotIndex)}
        onchange={(e) => {
          const v = e.currentTarget.value;
          const c = ctrl.id;
          const i = slotIndex;
          editor.apply((p) => setSlotAddress(p, c, i, v === "" ? null : Number(v)));
        }}
      />
    </label>
    <label>Device
      <select value={device?.id ?? ""} onchange={(e) => giveDevice(e.currentTarget.value)} title="The real device it is">
        <option value="">None yet</option>
        {#each offered as d (d.id)}<option value={d.id}>{d.name}</option>{/each}
      </select>
    </label>
    <span class="links">
      <!-- With no device, the Devices window itself (v0.8 E279). -->
      {#if device}<button class="link" onclick={() => editor.goToDevice(device.id)} title="The Devices window with its device picked, to edit it">Go to device</button>{:else}<button class="link" onclick={() => editor.openDevices([])} title="The Devices window: make a device there, then pick it here">Devices →</button>{/if}
      {#each viewsOf(editor.project, module.id) as v (v.el.id)}<button class="link" onclick={() => editor.goTo(v.el.id)} title="Go to it on the drawing">sheet {v.page.number}, column {v.address.split("-")[1]}</button>{:else}<span class="hint">not drawn yet</span>{/each}
    </span>
    {#if sharedPins(module).length > 1}
      <label class="tick" title="Its commons (C, RET, 0 V) are joined inside the module, as its datasheet has it: one return carries them all, in Simulate and the wiring check, and its view shows the link">
        <input type="checkbox" checked={!!m.commons?.length} onchange={(e) => editor.apply((p) => setModuleCommons(p, module.id, e.currentTarget.checked))} /> Commons linked inside
      </label>
    {/if}
    <span class="grow"></span>
    <button disabled={slotIndex <= 0} onclick={() => move(-1)}>← Move</button>
    <button disabled={slotIndex >= ctrl.slots.length - 1} onclick={() => move(1)}>Move →</button>
    <button onclick={() => editor.openTerminals(module.id)}>Terminals…</button>
    {#if !module.device}
      <button title="Keep it as a device, its type, channels, terminals and points, so the next one is added whole from + Module" onclick={() => editor.apply((p) => void saveModuleDevice(p, module.id))}>Save as device</button>
    {/if}
    <button class="danger" onclick={removeModule}>Delete</button>
  </div>
{:else if part === "strip" && ctrl && pick.slot !== undefined && ctrl.slots[pick.slot]?.spare}
  <div class="strip">
    <div class="who"><strong>Spare slot</strong> <span class="hint">slot {pick.slot + 1} of {ctrl.slots.length}: drawn dashed on the controller map</span></div>
    <span class="grow"></span>
    <button disabled={pick.slot <= 0} onclick={() => move(-1)}>← Move</button>
    <button disabled={pick.slot >= ctrl.slots.length - 1} onclick={() => move(1)}>Move →</button>
    <button
      class="danger"
      onclick={() => {
        const c = ctrl.id;
        const i = pick.slot!;
        if (editor.apply((p) => removeSlot(p, c, i))) editor.designPick = { plant: [] };
      }}>Remove slot</button
    >
  </div>
{:else if part === "strip" && ctrl && pick.controller}
  <!-- The controller itself, in the same line (v0.8 E292). -->
  <div class="strip">
    <div class="who"><strong>{controllerTag(editor.project, ctrl)}</strong> <span class="hint">the panel's controller</span></div>
    <label>Description <input value={ctrl.description} placeholder="e.g. AHU-1 outstation" onchange={(e) => editor.apply((p) => updateController(p, ctrl.id, { description: e.currentTarget.value }))} /></label>
    <label title="The letters its modules' tags start with: A unless the project uses another">Prefix <input class="short" value={ctrl.prefix} onchange={(e) => editor.apply((p) => updateController(p, ctrl.id, { prefix: e.currentTarget.value }))} /></label>
    <!-- Where every module view of it says its name, inside its outline (v0.8 E144): one choice for the controller. -->
    <label title="Where each of its module views says its tag, type and channels' name, inside the box">Module views
      <select value={ctrl.nameAt === "side" ? "side" : "top"} onchange={(e) => { const v = e.currentTarget.value as "top" | "side"; editor.apply((p) => updateController(p, ctrl.id, { nameAt: v })); }}>
        <option value="top">Name on top</option>
        <option value="side">Name at the side</option>
      </select>
    </label>
    <span class="grow"></span>
    <button
      class="danger"
      onclick={() => {
        if (!confirm(`Delete ${controllerTag(editor.project, ctrl)} ${ctrl.description}, its modules and every view of them?`)) return;
        const c = ctrl.id;
        if (editor.apply((p) => deleteController(p, c))) editor.designPick = { plant: [] };
      }}>Delete controller</button
    >
  </div>
{/if}

<style>
  /* One line under the rail (v0.8 E292): labels over their boxes, the buttons at the right; it wraps rather than grow a card. */
  .strip {
    display: flex;
    align-items: flex-end;
    gap: 10px 14px;
    flex-wrap: wrap;
  }
  .strip .who {
    align-self: center;
  }
  .grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(190px, 1fr));
    gap: 8px 14px;
    align-items: end;
  }
  .wide {
    grid-column: 1 / -1;
  }
  .pterms {
    max-width: 640px;
  }
  .who strong {
    font-size: 15px;
  }
  label {
    display: flex;
    flex-direction: column;
    gap: 2px;
    font-size: 12px;
    color: var(--text-2);
  }
  label.tick {
    flex-direction: row;
    align-items: center;
    gap: 6px;
  }
  .short {
    width: 5em;
  }
  .links {
    display: flex;
    gap: 10px;
    align-items: center;
    align-self: center;
    font-size: 12px;
  }
  .grow {
    flex: 1;
  }
  .line {
    display: flex;
    gap: 6px;
    align-items: center;
    font-size: 13px;
  }
  .section {
    margin-top: 6px;
    font-size: 12px;
    color: var(--text-2);
    border-top: 1px solid var(--line);
    padding-top: 8px;
  }
  .hint {
    font-size: 12px;
    color: var(--text-3);
  }
  .link {
    border: none;
    background: none;
    color: var(--accent);
    padding: 0;
    cursor: pointer;
  }
  .danger {
    color: var(--error);
  }
</style>
