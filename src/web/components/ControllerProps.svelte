<script lang="ts">
  /**
   * What's picked in the Controller view, edited in place (v0.8 E292; once its Properties, v0.5 A67): `part="strip"`
   * is the one line under the rail for the controller, a module or a spare slot (option B: no card changes size);
   * `part="point"` is a module's channel or point, in the strip at the foot of the view that Equipment's points use.
   * A module's terminals are in the Terminals window.
   */
  import { allocate, channelLabel, channelTypes, pointOnChannel, signalGroups, signalsFor, updateChannel } from "../../core/design";
  import { deviceCommons, moveSlot, removeSlot, saveModuleDevice, setModuleCommons, setSlotAddress, sharedPins, updateController, updateModule } from "../../core/controllers";
  import { isOutputForm, pointName, pointRef, things } from "../../core/points";
  import { MODULE_TYPES, inputsOf, moduleType, moduleTypeName, outputLimit, slotAddress, viewsOf } from "../../core/modules";
  import { FORM_GROUPS, isOtherSignal, OUTPUT_TYPES, POINT_FORMS, type ModuleType, type OutputType, type PointForm } from "../../core/model";
  import { plantLabel, setDevices, updatePlant, updatePoint } from "../../core/ops";
  import { deviceRows, deviceSuits } from "../../core/devicerows";
  import type { Editor } from "../editor.svelte";
  import { PLANT_STEPS, clearPlantStep, plantTodo, type PlantStep } from "../../core/steps";
  import DigitalInputs from "./DigitalInputs.svelte";
  import Conditions from "./Conditions.svelte";
  import TypeBadge from "./TypeBadge.svelte";
  import PointTerminals from "./PointTerminals.svelte";
  import FollowDelay from "./FollowDelay.svelte";
  import Steps, { type StepDef } from "./Steps.svelte";
  import { picked } from "../stepnext";
  import { terminalLabel } from "../../core/terminals";

  /** `head`: the controller's settings on its page's head's line (v0.9 E394), for the controller `id`. */
  let { editor, part, id }: { editor: Editor; part: "strip" | "point" | "head"; id?: string } = $props();

  const pick = $derived(editor.designPick);
  const ctrl = $derived(editor.project.controllers?.find((c) => c.id === (id ?? pick.controller)) ?? editor.project.controllers?.[0]);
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
  /** A channel's steps (v0.8 E348): what's on it, its signal, its output's kind and most (E338), its terminals. */
  let chanOpen = $state("");
  type On = ReturnType<typeof pointOnChannel>;
  function chanSteps(on: On): StepDef[] {
    if (!module || !point) return [];
    const lim = outputLimit(editor.project, module, point);
    const mod = moduleOutputs(module);
    const odd = (k: "type" | "maxA") => !!lim && !lim.power && mod[k] !== undefined && lim[k] !== mod[k];
    const roles = point.pins.length ? point.pins.map((t) => terminalLabel(module, t)).join(" ") : "";
    return [
      { key: "point", label: "Point", hint: "drag one onto it from Unallocated", answer: on ? pointName(editor.project, on.plant, on.point) : point.label ? `spare · ${point.label}` : "spare" },
      { key: "signal", label: "Signal", hint: "from the list for the types it takes", answer: point.signal || (on ? undefined : "Not set") },
      ...(lim && !lim.power
        ? [{ key: "output", label: "Output", hint: "a relay, a transistor, a triac or a solid-state relay", answer: lim.type ? `${OUTPUT_TYPES.find((t) => t.value === lim.type)?.label ?? lim.type}${lim.typeFromDevice ? " · its device's" : odd("type") ? " · set here" : ""}` : undefined }]
        : []),
      ...(lim ? [{ key: "max", label: "Max current", hint: "the most it can switch", answer: lim.maxA ? `${lim.maxA} A${lim.maxFromDevice ? " · its device's" : odd("maxA") ? " · set here" : ""}` : undefined }] : []),
      { key: "terms", label: "Terminals", hint: "each with its role", answer: roles || undefined },
    ];
  }
  /** Its digital outputs' kind and most as most of them have them: the module's, which a channel can differ from. */
  function moduleOutputs(m: NonNullable<typeof module>): { type?: string; maxA?: number } {
    const ls = (m.points ?? []).map((q) => outputLimit(editor.project, m, q)).filter((l) => !!l && !l.power);
    const most = <T,>(xs: (T | undefined)[]) => {
      const n = new Map<T, number>();
      for (const x of xs) if (x !== undefined) n.set(x, (n.get(x) ?? 0) + 1);
      return [...n].sort((a, b) => b[1] - a[1])[0]?.[0];
    };
    return { type: most(ls.map((l) => l!.type)), maxA: most(ls.map((l) => l!.maxA)) };
  }
  let modOpen = $state("");
  const outs = $derived(module ? (module.points ?? []).filter((q) => { const l = outputLimit(editor.project, module, q); return !!l && !l.power; }) : []);
  const modOut = $derived(module ? moduleOutputs(module) : {});
  /** Its digital input channels (v0.9 E61), and their wetting and voltages: its device's, else the module's own. */
  const ins = $derived(module ? (module.points ?? []).filter((q) => channelTypes(module, q).includes("DI")) : []);
  const modIn = $derived(module ? inputsOf(editor.project, module) : { wetsFromDevice: false, readsFromDevice: false });
  const setInputs = (patch: { diWets?: string | null; diReads?: string[] | null }) => {
    if (!module) return;
    const id = module.id;
    editor.apply((p) => updateModule(p, id, patch));
  };
  /** What its device says of its commons (v0.9 E330, R46), and how they are. */
  const commonsSaid = $derived(module ? deviceCommons(editor.project, module) : undefined);
  const commonsLinked = $derived(!!module?.module?.commons?.length);
  const modDrawn: StepDef[] = $derived(
    module && ctrl
      ? [
          { key: "type", label: "Type", answer: moduleTypeName(module.module!) },
          ...(moduleType(module.module!.type).channels ? [{ key: "channels", label: "Channels", answer: String(module.module!.channels ?? 8) }] : []),
          { key: "address", label: "Address", hint: "rail order, or as its DIP switches", answer: `${slotAddress(editor.project, ctrl, slotIndex)}${module.module!.address ? " · set by hand" : " · rail order"}` },
          { key: "device", label: "Device", hint: "the real module it is", answer: device?.name },
          // Its digital inputs where its device doesn't say (v0.9 E61): the voltage it wets a volt-free contact at, the voltages it reads.
          ...(ins.length
            ? [{ key: "inputs", label: "Inputs", hint: "its digital inputs' wetting and the voltages they read", answer: [modIn.wets ? `volt-free at ${modIn.wets}` : "", modIn.reads?.length ? `reads ${modIn.reads.join(", ")}` : ""].filter(Boolean).join(" · ") + (modIn.wetsFromDevice || modIn.readsFromDevice ? " · its device's" : "") || undefined }]
            : []),
          ...(outs.length
            ? [{ key: "outputs", label: "Outputs", hint: "its digital outputs' kind and most", answer: [modOut.type ? OUTPUT_TYPES.find((t) => t.value === modOut.type)?.label : "", modOut.maxA ? `${modOut.maxA} A` : ""].filter(Boolean).join(", ") || undefined }]
            : []),
          // Its commons (v0.9 E330): a step of its own, where it has more than one; its device's where it says (R46).
          ...(sharedPins(module).length > 1
            ? [{ key: "commons", label: "Commons", hint: "joined inside it, or each its own", answer: `${commonsLinked ? "Linked inside" : "Each its own"}${commonsSaid ? " · its device's" : ""}` }]
            : []),
        ]
      : [],
  );
  /** *Clear* on a module's step (v0.9 E132): not its Type or Channels, which it always has. */
  const modSteps: StepDef[] = $derived.by(() => {
    if (!module) return [];
    const id = module.id;
    const todo: string[] = plantTodo(module);
    return modDrawn.map((s) =>
      (PLANT_STEPS as readonly string[]).includes(s.key)
        ? { ...s, ...(todo.includes(s.key) ? { answer: undefined } : {}), clear: () => void editor.apply((p) => clearPlantStep(p, id, s.key as PlantStep)) }
        : s,
    );
  });
  /** Every digital output given one kind or most (v0.8 E348): the module's, each channel still set apart after. */
  function setOutputs(patch: { outType?: OutputType | ""; maxA?: number }) {
    if (!module) return;
    const id = module.id;
    const names = outs.map((q) => q.name);
    editor.apply((p) => names.forEach((n) => updateChannel(p, id, n, patch)));
  }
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
      <!-- A channel as steps (v0.8 E348, E338, E340): Point, Signal, Output and Max current where it's a digital output,
           Terminals. An output set here against its module's is marked on its row. -->
      <div class="line wide">Takes {#each types as t (t)}<TypeBadge type={t} />{/each}{#if types.length === 2}<span class="hint">(a universal input)</span>{:else if types.length === 4}<span class="hint">(a universal channel)</span>{/if}</div>
      <div class="wide"><Steps steps={chanSteps(on)} bind:open={chanOpen} body={chanBody} /></div>
    {:else}
      <label>Name <input value={point.name} onchange={(e) => setPoint(point.name, { name: e.currentTarget.value })} /></label>
      <label>Form
        <select value={point.form} onchange={(e) => setPoint(point.name, { form: e.currentTarget.value as PointForm, formByHand: true })}>
          {#if point.form === "none"}<option value="none" disabled>Choose its form…</option>{/if}
          {#each FORM_GROUPS as g (g.value)}
            <optgroup label={g.label}>
              {#each POINT_FORMS.filter((f) => f.group === g.value) as f (f.value)}<option value={f.value}>{f.label}: {f.hint.charAt(0).toLowerCase() + f.hint.slice(1)}{f.side ? `  → ${f.side}` : ""}</option>{/each}
            </optgroup>
          {/each}
        </select>
      </label>
    {/if}
    <!-- A power output's most (v0.8 E339), on a point that isn't a channel: its own, or its device's. -->
    {#if !types.length && outputLimit(editor.project, module, point)}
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
    {#if !types.length}<div class="wide pterms"><PointTerminals {editor} item={module} {point} /></div>{/if}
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
  <!-- A module's set-up as steps (v0.8 E348, in place of E292's strip under the rail): Type, Channels, Address, Device, and
       its digital outputs' kind and most, set for all of them at once (E338: a channel set apart is marked on its row). -->
  <div class="who"><strong>{plantLabel(module)}</strong> <span class="hint">module {slotIndex + 1} of {ctrl.slots.length}</span></div>
  <Steps steps={modSteps} bind:open={modOpen} body={modBody} />
  <!-- Its views' link is in its page head's line (v0.9 E330), its commons a step. -->
  <!-- Its moves, Terminals, Save as device and Delete are in its page's head (v0.9 E48), not here. -->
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
{:else if part === "head" && ctrl}
  <!-- The controller's settings on its head's line (v0.9 E394, R54's P4 widened; a card under the head before, v0.9
       E312): its description, edited where it's shown, *the panel's controller* dimmed in its place until one is typed;
       its module count; *Spare IO wanted*; *Module views*. -->
  <input class="said" value={ctrl.description ?? ""} placeholder="the panel's controller" size={Math.max(10, (ctrl.description || "the panel's controller").length)} aria-label="Description" title="Its description: type it here, where it's shown" onchange={(e) => editor.apply((p) => updateController(p, ctrl.id, { description: e.currentTarget.value }))} />
  <span class="sep">·</span>
  <span>{ctrl.slots.length} module{ctrl.slots.length === 1 ? "" : "s"}</span>
  <span class="sep">·</span>
  <!-- Spare IO wanted (v0.9 E317): a share of each kind to leave free, empty to start; the Needs line and Check read it. -->
  <label class="inl" title="The share of each kind of channel to leave free for the job's future, as its specification asks (10 to 20 % is common). The Needs line shows each spare's share, amber below it, and Check warns; Suggest leaves it free">Spare IO wanted
    <input class="short" type="number" min="0" max="90" step="1" value={ctrl.spareWanted ?? ""} placeholder="none" onchange={(e) => { const v = e.currentTarget.value; editor.apply((p) => updateController(p, ctrl.id, { spareWanted: v === "" ? null : Number(v) })); }} /> %</label
  >
  <span class="sep">·</span>
  <!-- Where every module view of it says its name, inside its outline (v0.8 E144): one choice for the controller. -->
  <label class="inl" title="Where each of its module views says its tag, type and channels' name, inside the box">Module views
    <select value={ctrl.nameAt === "side" ? "side" : "top"} onchange={(e) => { const v = e.currentTarget.value as "top" | "side"; editor.apply((p) => updateController(p, ctrl.id, { nameAt: v })); }}>
      <option value="top">Name on top</option>
      <option value="side">Name at the side</option>
    </select></label
  >
{/if}

{#snippet modBody(k: string)}
  {#if module && ctrl}
    {@const m = module.module!}
    {#if k === "type"}
      <select value={m.type} onchange={(e) => (editor.apply((p) => updateModule(p, module.id, { type: e.currentTarget.value as ModuleType })), picked(e))}>
        {#each MODULE_TYPES as t (t.value)}<option value={t.value}>{t.label}</option>{/each}
      </select>
    {:else if k === "channels"}
      <input class="short" type="number" min="1" max="64" value={m.channels ?? 8} title="The count: Generate in Terminals… makes its terminals" onchange={(e) => editor.apply((p) => updateModule(p, module.id, { channels: Number(e.currentTarget.value) }))} />
    {:else if k === "address"}
      <input
        class="short"
        type="number"
        min="1"
        max="255"
        value={slotAddress(editor.project, ctrl, slotIndex)}
        title={m.address ? "Set by hand: clear it for rail order" : "Rail order"}
        onchange={(e) => {
          const v = e.currentTarget.value;
          const c = ctrl.id;
          const i = slotIndex;
          editor.apply((p) => setSlotAddress(p, c, i, v === "" ? null : Number(v)));
        }}
      />
    {:else if k === "device"}
      <select value={device?.id ?? ""} onchange={(e) => (giveDevice(e.currentTarget.value), picked(e))} title="The real device it is">
        <option value="">None yet</option>
        {#each offered as d (d.id)}<option value={d.id}>{d.name}</option>{/each}
      </select>
      <!-- With no device, the Devices window itself (v0.8 E279). -->
      <p>{#if device}<button class="link" onclick={() => editor.goToDevice(device.id)} title="The Devices window with its device picked, to edit it">Go to device</button>{:else}<button class="link" onclick={() => editor.openDevices([])} title="The Devices window: make a device there, then pick it here">Devices →</button>{/if}</p>
    {:else if k === "outputs"}
      {@const fromDev = outputLimit(editor.project, module, outs[0]!)}
      {#if fromDev?.typeFromDevice}
        <p class="hint">Its device says {OUTPUT_TYPES.find((t) => t.value === fromDev.type)?.label ?? fromDev.type}{fromDev.maxFromDevice ? `, ${fromDev.maxA} A` : ""}, for all its digital outputs.</p>
      {:else}
        <div class="pt-chips">
          {#each OUTPUT_TYPES as t (t.value)}<button class="pt-chip" class:on={modOut.type === t.value} title={t.hint} onclick={(e) => (setOutputs({ outType: t.value }), picked(e))}>{t.label}</button>{/each}
        </div>
      {/if}
      {#if !fromDev?.maxFromDevice}
        <label>Max current, each <span class="amps"><input type="number" min="0" step="any" value={modOut.maxA ?? ""} placeholder="–" onchange={(e) => setOutputs({ maxA: Number(e.currentTarget.value) || 0 })} /> A</span></label>
      {/if}
      <p class="hint">Set for all {outs.length} of its digital outputs; a channel set apart after is marked on its row.</p>
    {:else if k === "inputs"}
      <!-- Its digital inputs (v0.9 E61): its device's where it says; else set here, for all of them. -->
      <DigitalInputs
        wets={modIn.wets}
        reads={modIn.reads ?? []}
        wetsSaid={modIn.wetsFromDevice ? `Its device says it wets a volt-free contact at ${modIn.wets}.` : undefined}
        readsSaid={modIn.readsFromDevice ? `Its device says it reads ${modIn.reads?.join(", ")}.` : undefined}
        onwets={(v) => setInputs({ diWets: v })}
        onreads={(v) => setInputs({ diReads: v })}
      />
      <p class="hint">Set for all {ins.length} of its digital inputs: a plant's digital voltage point on one is offered only the voltages it reads.</p>
    {:else if k === "commons"}
      <!-- Its commons (v0.9 E330): linked inside, one return carrying them all in Simulate and the wiring check, its view
           showing the link; or each its own. Its device's where it says (R46). -->
      {#if commonsSaid}
        <p class="hint">Its device says its commons are {commonsSaid === "linked" ? "linked inside" : "each its own"}: change it on the device.</p>
      {:else}
        <div class="pt-chips">
          <button class="pt-chip" class:on={commonsLinked} title="Joined inside the module, as its datasheet has it: one return carries them all, and its view shows the link" onclick={(e) => (editor.apply((p) => setModuleCommons(p, module.id, true)), picked(e))}>Linked inside</button>
          <button class="pt-chip" class:on={!commonsLinked} title="Each a terminal of its own" onclick={(e) => (editor.apply((p) => setModuleCommons(p, module.id, false)), picked(e))}>Each its own</button>
        </div>
      {/if}
      <p class="hint">Its {sharedPins(module).length} commons: {sharedPins(module).map((t) => terminalLabel(module, t)).join(", ")}.</p>
    {/if}
  {/if}
{/snippet}

{#snippet chanBody(k: string)}
  {#if module && point}
    {@const on = pointOnChannel(editor.project, { module: module.id, point: point.name })}
    {@const lim = outputLimit(editor.project, module, point)}
    {#if k === "point"}
      {#if on}
        <div class="line"><span>{pointName(editor.project, on.plant, on.point)}</span><button onclick={() => editor.apply((p) => allocate(p, on.plant.id, on.point.name, null))} title="Take the point off this channel">Unallocate</button></div>
        <label>Label <input value={channelLabel(editor.project, module, point)} disabled title="It follows the point on this channel" /></label>
      {:else}
        <p class="hint">Spare: drag a point onto it from Unallocated.</p>
        <label>Label <input value={point.label ?? ""} placeholder="What it does on this job, e.g. SF-01 running" title="Printed along its wire under the module's terminals, and in the IO schedule" onchange={(e) => setPoint(point.name, { label: e.currentTarget.value })} /></label>
      {/if}
    {:else if k === "signal"}
      <!-- The channel's signal (v0.6 E41), from the lists for the types it takes: Check compares it with the point wired to it. -->
      <select value={point.signal ?? ""} onchange={(e) => (editor.apply((p) => updateChannel(p, module.id, point.name, { signal: e.currentTarget.value })), picked(e))}>
        <option value="">Not set</option>
        <!-- Grouped by family, each group's Other last (v0.9 E61). -->
        {#each signalGroups(signalsFor(module, point)) as g (g.label)}<optgroup label={g.label}>{#each g.list as sg (sg)}<option value={sg}>{isOtherSignal(sg) ? "Other" : sg}</option>{/each}</optgroup>{/each}
      </select>
    {:else if k === "output" && lim}
      {#if lim.typeFromDevice}
        <p class="hint">Its module's device says {OUTPUT_TYPES.find((t) => t.value === lim.type)?.label ?? lim.type}, for all its digital outputs.</p>
      {:else}
        <div class="pt-chips">
          {#each OUTPUT_TYPES as t (t.value)}<button class="pt-chip" title={t.hint} class:on={point.outType === t.value} onclick={(e) => (editor.apply((p) => updateChannel(p, module.id, point.name, { outType: t.value })), picked(e))}>{t.label}</button>{/each}
          <button class="pt-chip" class:on={!point.outType} onclick={(e) => (editor.apply((p) => updateChannel(p, module.id, point.name, { outType: "" })), picked(e))}>Not said</button>
        </div>
        <p class="hint">A transistor switches DC only: Check warns where one switches AC.</p>
      {/if}
    {:else if k === "max" && lim}
      <label title={lim.maxFromDevice ? "Its module's device says" : lim.power ? "The most it can give, amps" : "The most it can switch, amps: Simulate and Check read what it switches against it"}>Max current
        <span class="amps"><input type="number" min="0" step="any" value={lim.maxA ?? ""} placeholder="–" disabled={lim.maxFromDevice} onchange={(e) => editor.apply((p) => updateChannel(p, module.id, point.name, { maxA: Number(e.currentTarget.value) || 0 }))} /> A</span>
        {#if lim.maxFromDevice}<span class="hint">From its device</span>{/if}
      </label>
    {:else if k === "terms"}
      <div class="pterms"><PointTerminals {editor} item={module} {point} /></div>
    {/if}
  {/if}
{/snippet}

<style>
  /* One line under the rail (v0.8 E292): labels over their boxes, the buttons at the right; it wraps rather than grow a card. */
  /* Its settings on its head's line (v0.9 E394): read as the line, each edited where it's shown, and looking it at rest: a
     faint dashed line under what it says, the accent's border on hover and while it's typed in (v0.9 E596). */
  input.said {
    border: 1px solid transparent;
    border-bottom: 1px dashed var(--text-3);
    border-radius: 4px;
    background: none;
    padding: 1px 4px;
    margin-left: -5px;
    font: inherit;
    color: var(--text);
    min-width: 0;
    /* As wide as what it says, so the line reads on from it. */
    field-sizing: content;
  }
  input.said::placeholder {
    color: var(--text-3);
  }
  input.said:hover,
  input.said:focus {
    border-color: var(--accent);
    border-style: solid;
    background: var(--panel);
  }
  .sep {
    color: var(--text-3);
  }
  label.inl {
    display: inline-flex;
    flex-direction: row;
    align-items: center;
    gap: 4px;
    white-space: nowrap;
  }
  label.inl input.short {
    width: 5em;
  }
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
