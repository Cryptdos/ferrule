<script lang="ts">
  /**
   * What's picked in Controller, as one list (E730), a line a setting as Equipment's is: a channel, a module, a spare slot, or
   * with nothing picked the controller. What its device says is read from it, and changed there (R46).
   */
  import { allocate, channelTypes, pointOnChannel, signalSaid, updateChannel } from "../../core/design";
  import { deviceCommons, removeSlot, setModuleCommons, setSlotAddress, sharedPins, updateController, updateModule } from "../../core/controllers";
  import type { GridOption, GridRow } from "../../core/grid";
  import { OUTPUT_TYPES, type Controller, type IoPoint, type ModuleType, type OutputType, type PlantItem } from "../../core/model";
  import { MODULE_TYPES, inputsOf, moduleType, outputLimit, slotAddress, viewsOf } from "../../core/modules";
  import { plantLabel, setDevices, terminalsLine, updatePlant, updatePoint } from "../../core/ops";
  import { deviceRows, deviceSuits } from "../../core/devicerows";
  import { formLabel, termsText } from "../../core/points";
  import { terminalLabel } from "../../core/terminals";
  import type { Editor } from "../editor.svelte";
  import { digitalLines, digitalPatch } from "../digitalinputs";
  import PointTerminals from "./PointTerminals.svelte";
  import PropGrid from "./PropGrid.svelte";

  let { editor, ctrl, module, channel, slot, choose, onsave }: { editor: Editor; ctrl: Controller; module?: PlantItem; channel?: IoPoint; slot?: number; /** The points a channel can be given. */ choose?: (m: PlantItem, ch: IoPoint) => GridOption[]; /** The module kept as a device. */ onsave?: (id: string) => void } = $props();

  const opt = (value: string, label = value, says?: string): GridOption => ({ value, label, ...(says ? { says } : {}) });
  const read = (id: string, label: string, value: string, why: string, more: Partial<GridRow> = {}): GridRow => ({ id, category: "", label, value, editor: { kind: "read" }, why, ...more });
  const at = $derived(module ? ctrl.slots.findIndex((s) => s.module === module.id) : (slot ?? -1));
  const on = $derived(module && channel ? pointOnChannel(editor.project, { module: module.id, point: channel.name }) : undefined);
  const device = $derived(module?.device ? editor.project.devices?.find((d) => d.id === module.device) : undefined);
  const outs = $derived((module?.points ?? []).filter((q) => { const l = outputLimit(editor.project, module!, q); return !!l && !l.power; }));
  const ins = $derived((module?.points ?? []).filter((q) => channelTypes(module!, q).includes("DI")));
  const others = $derived((module?.points ?? []).filter((q) => !channelTypes(module!, q).length));
  /** A thing said of its outputs by most of them: the module's own answer. */
  const most = (k: "type" | "maxA") => {
    const n = new Map<string, number>();
    for (const q of outs) {
      const v = outputLimit(editor.project, module!, q)?.[k];
      if (v !== undefined) n.set(String(v), (n.get(String(v)) ?? 0) + 1);
    }
    return [...n].sort((a, b) => b[1] - a[1])[0]?.[0] ?? "";
  };
  const outOptions = [opt("", "Not said"), ...OUTPUT_TYPES.map((t) => opt(t.value, t.label, t.hint))];

  const channelRows = $derived.by((): GridRow[] => {
    const [m, ch] = [module!, channel!];
    const lim = outputLimit(editor.project, m, ch);
    const types = channelTypes(m, ch);
    return [
      { id: "point", category: "", label: "Point", value: on ? `${on.plant.id}|${on.point.name}` : "", shown: on ? `${plantLabel(on.plant)} ${on.point.name}` : "", editor: { kind: "pick", from: () => choose?.(m, ch) ?? [], placeholder: "Spare", find: "Find a point…" }, why: "Dragged here from Unallocated or another channel, or picked from its ▾: those it takes", ...(on ? { after: { label: "Take it off", to: "off", title: "Back to Unallocated" } } : {}) },
      ...(on ? [] : [{ id: "label", category: "", label: "Label", value: ch.label ?? "", editor: { kind: "text" as const, placeholder: "What it's kept for" }, why: "Printed under its terminals and in the IO schedule while nothing's on it. With a point on it, that's its label" }]),
      ...(types.length ? [read("takes", "Takes", types.join(", "), "What it can be given")] : []),
      // What its point gives or takes, read from it (E788, 30 Dec 2026, 18:46): the one place it's said is the point. An
      // output is by what switches it, on the next line.
      ...(on && !(lim && !lim.power) ? [read("signal", "Signal", signalSaid(editor.project, on.plant, on.point) || "Not said", "Its point's: the channel's set to it. Changed on the point, in Equipment, or on its device", { from: "its point's" })] : []),
      ...(lim && !lim.power ? [{ id: "outType", category: "", label: "Output", value: lim.type ?? "", editor: { kind: "select" as const, options: outOptions }, why: "What switches it. A transistor switches DC only: Check warns where one switches AC", ...(lim.typeFromDevice ? { off: "Its module's device says", shown: OUTPUT_TYPES.find((t) => t.value === lim.type)?.label ?? "" } : {}) }] : []),
      ...(lim ? [{ id: "maxA", category: "", label: "Max current", value: lim.maxA ? String(lim.maxA) : "", editor: { kind: "number" as const, unit: "A", min: 0, placeholder: "–" }, why: lim.power ? "The most it can give: Simulate and Check hold what's wired to it against it" : "The most it can switch: Simulate and Check hold what it switches against it", ...(lim.maxFromDevice ? { off: "Its module's device says", shown: `${lim.maxA} A` } : {}) }] : []),
      read("terminals", "Terminals", ch.pins.length ? termsText(m, ch) : "None", "Its module's, with what each does here. ▸ sets them; Terminals… is the module's whole list", { after: { label: "Terminals…", to: "terminals", title: "The module's terminals, every one" } }),
    ];
  });
  const devRow = $derived(module ? deviceRows(editor.project).find((r) => r.key === `plant:${module.id}`) : undefined);
  const suits = $derived(devRow ? (editor.project.devices ?? []).filter((d) => deviceSuits(d, devRow) || d.id === device?.id).sort((a, b) => a.name.localeCompare(b.name)) : []);
  const inputs = $derived(module ? inputsOf(editor.project, module) : undefined);
  /** How its terminals stand, against its device's (v0.9 E395). */
  const terms = $derived(module ? terminalsLine(editor.project, module) : undefined);
  const moduleRows = $derived.by((): GridRow[] => {
    const m = module!;
    const info = m.module!;
    const hand = !!info.address;
    const lim = outs[0] ? outputLimit(editor.project, m, outs[0]) : undefined;
    const said = deviceCommons(editor.project, m);
    const shared = sharedPins(m);
    const v = viewsOf(editor.project, m.id)[0];
    return [
      { id: "device", category: "", label: "Device", value: m.device ?? "", editor: { kind: "select", options: [opt("", "None yet"), ...suits.map((d) => opt(d.id, d.name, [d.maker, d.part].filter(Boolean).join(" ")))] }, why: "The real module it is: its type, channels, terminals and what they take come from it", after: device ? { label: "Go to it ↗", to: "device", title: `${device.name} in the Devices window` } : { label: "New…", to: "saveDevice", title: "A device made from this module as it's set up, so the next one is added whole" } },
      { id: "type", category: "", label: "Type", value: info.type, editor: { kind: "select", options: MODULE_TYPES.map((t) => opt(t.value, t.label)) }, why: "What its channels are" },
      ...(moduleType(info.type).channels ? [{ id: "channels", category: "", label: "Channels", value: String(info.channels ?? 8), editor: { kind: "number" as const, min: 1, max: 64 }, why: "How many it has, its terminals with them: more go on at its end, fewer take its last off, any point on one back to Unallocated. Terminals typed, pasted or deleted in Terminals… change it too" }] : []),
      { id: "tag", category: "", label: "Tag", value: m.tag, editor: { kind: "text", tag: true, placeholder: "By its place" }, why: "Its tag, where it's drawn. Renumber gives it one with the rest" },
      { id: "address", category: "", label: "Address", value: String(slotAddress(editor.project, ctrl, at)), editor: { kind: "number", min: 1, max: 255 }, why: "Its place along the rail, or as its switches set it", ...(hand ? { from: "here" } : {}) },
      ...(outs.length
        ? [
            { id: "outs", category: "", label: "Outputs", value: most("type"), editor: { kind: "select" as const, options: outOptions }, why: `What switches its ${outs.length} digital outputs. One set apart is on its channel`, ...(lim?.typeFromDevice ? { off: "Its device says", shown: OUTPUT_TYPES.find((t) => t.value === lim.type)?.label ?? "" } : {}) },
            { id: "outsMax", category: "", label: "Max current, each", value: most("maxA"), editor: { kind: "number" as const, unit: "A", min: 0, placeholder: "–" }, why: "The most each can switch", indent: true, ...(lim?.maxFromDevice ? { off: "Its device says", shown: `${lim.maxA} A` } : {}) },
          ]
        : []),
      ...(ins.length ? [read("inputs", "Digital inputs", [inputs?.wets ? `volt-free at ${inputs.wets}` : "", inputs?.reads?.length ? `reads ${inputs.reads.join(", ")}` : ""].filter(Boolean).join("; ") || "Not said", `The voltage it puts on a volt-free contact, and those it reads, for its ${ins.length} digital inputs. ▸ has them`, { sub: inputLines })] : []),
      ...(shared.length > 1 ? [{ id: "commons", category: "", label: "Commons", value: info.commons?.length ? "1" : "0", editor: { kind: "choices" as const, options: [opt("1", "Linked inside", "one return carries them all"), opt("0", "Each its own")] }, why: `Its ${shared.length} commons, ${shared.map((t) => terminalLabel(m, t)).join(", ")}: joined inside the module as its data sheet has it, or each a terminal of its own`, ...(said ? { off: "Its device says", shown: said === "linked" ? "Linked inside" : "Each its own" } : {}) }] : []),
      ...(others.length ? [read("others", "Its other points", others.map((q) => q.name).join(", "), "Its power, a 24 V it gives, a port: points that aren't channels", { sub: others.map((q) => read(`other:${q.name}`, q.name, `${q.form === "none" ? "No form yet" : formLabel(q.form)}${q.pins.length ? `, ${q.pins.map((t) => terminalLabel(m, t)).join(" ")}` : ""}`, "What it is and the terminals it's on: Terminals… sets them")) })] : []),
      read("terms", "Terminals", m.terminals.length ? terms!.said : "None yet", "Made from its channels, or typed, and held against its device's", { after: { label: "Terminals…", to: "terminals", title: "Every one, in its window" }, ...(m.terminals.length && terms!.says ? { warn: true, hint: terms!.says } : {}) }),
      read("drawn", "Drawn", v ? `Sheet ${v.page.number}` : "Not yet", "Its view on a sheet: To draw, in Draft, places it", v ? { after: { label: "Go to it ↗", to: "go" } } : {}),
    ];
  });
  const ctrlRows = $derived.by((): GridRow[] => [
    { id: "description", category: "", label: "Description", value: ctrl.description ?? "", editor: { kind: "text", placeholder: "The panel's controller" }, why: "What it is, in the lists and on its map" },
    { id: "spareWanted", category: "", label: "Spare IO wanted", value: ctrl.spareWanted ? String(ctrl.spareWanted) : "", editor: { kind: "number", unit: "%", min: 0, max: 90, placeholder: "none" }, why: "The share of each kind of channel to leave free, as the job's specification asks (10 to 20 % is common). Suggest leaves it, and Check warns below it" },
    { id: "nameAt", category: "", label: "Module views", value: ctrl.nameAt === "side" ? "side" : "top", editor: { kind: "choices", options: [opt("top", "Name on top"), opt("side", "At the side")] }, why: "Where each module's view says its tag, type and channels' name" },
    read("mods", "Modules", String(ctrl.slots.filter((s) => s.module).length), "In rail order. Drag one by its heading to move it"),
  ]);
  const rows = $derived(channel && module ? channelRows : module ? moduleRows : slot !== undefined ? [read("spare", "Spare slot", `Place ${slot + 1} of ${ctrl.slots.length}`, "Drawn dashed on the controller's map", { after: { label: "Remove it", to: "removeSlot" } })] : ctrlRows);
  let opened: Record<string, boolean> = $state({});

  /** What digital inputs take (v0.9 E133), as lines: the voltage put on a volt-free contact, and those they read. */
  const inputLines = $derived(
    inputs
      ? digitalLines({ wets: inputs.wets, reads: inputs.reads ?? [] }).map((r) => ((r.id === "diWets" ? inputs.wetsFromDevice : inputs.readsFromDevice) ? { ...r, off: `Its device says, ${device?.name ?? "the module it is"}: changed there` } : r))
      : [],
  );
  function onchange(id: string, value: string) {
    const [m, c] = [module?.id ?? "", ctrl.id];
    const n = Number(value);
    editor.apply((p) => {
      if (channel && module) {
        if (id === "point") {
          const [pl, ...q] = value.split("|");
          if (on) allocate(p, on.plant.id, on.point.name, null);
          if (value) allocate(p, pl!, q.join("|"), { module: m, point: channel.name });
        } else if (id === "label") updatePoint(p, m, channel.name, { label: value });
        else if (id === "outType") updateChannel(p, m, channel.name, { outType: value as OutputType | "" });
        else if (id === "maxA") updateChannel(p, m, channel.name, { maxA: n || 0 });
      } else if (module) {
        if (id === "device") setDevices(p, [`plant:${m}`], value || null);
        else if (id === "type") updateModule(p, m, { type: value as ModuleType });
        else if (id === "channels") updateModule(p, m, { channels: n });
        else if (id === "tag") updatePlant(p, m, { tag: value });
        else if (id === "address") setSlotAddress(p, c, at, value === "" ? null : n);
        else if (id === "diWets" || id === "diReads") updateModule(p, m, digitalPatch(id, value, inputs?.wets));
        else if (id === "outs") outs.forEach((q) => updateChannel(p, m, q.name, { outType: value as OutputType | "" }));
        else if (id === "outsMax") outs.forEach((q) => updateChannel(p, m, q.name, { maxA: n || 0 }));
        else if (id === "commons") setModuleCommons(p, m, value === "1");
      } else if (id === "description") updateController(p, c, { description: value });
      else if (id === "spareWanted") updateController(p, c, { spareWanted: value === "" ? null : n });
      else if (id === "nameAt") updateController(p, c, { nameAt: value as "top" | "side" });
    });
  }
  function onlink(to: string) {
    if (to === "off" && on) editor.apply((p) => allocate(p, on.plant.id, on.point.name, null));
    else if (to === "terminals" && module) editor.openTerminals(module.id);
    else if (to === "device" && device) editor.goToDevice(device.id);
    else if (to === "saveDevice" && module) onsave?.(module.id);
    else if (to === "go" && module) { const v = viewsOf(editor.project, module.id)[0]; if (v) editor.goTo(v.el.id); }
    else if (to === "removeSlot" && slot !== undefined) { const [c, i] = [ctrl.id, slot]; if (editor.apply((p) => removeSlot(p, c, i))) editor.designPick = { plant: [] }; }
  }
</script>

<PropGrid
  {rows}
  plain
  {onchange}
  {onlink}
  {under}
  bind:opened
  opens={(r) => r.id === "terminals" && !!channel}
  canReset={(r) => r.id === "address" && !!module?.module?.address}
  onreset={() => { const c = ctrl.id; const i = at; editor.apply((p) => setSlotAddress(p, c, i, null)); }}
  label={channel ? `${channel.name}: its settings` : module ? `${plantLabel(module)}: its settings` : "The controller's settings"}
/>

{#snippet under(r: GridRow)}
  {#if r.id === "terminals" && module && channel}<div class="pad"><PointTerminals {editor} item={module} point={channel} bare /></div>
  {/if}
{/snippet}

<style>
  .pad {
    padding: 4px 8px 8px 18px;
  }
</style>
