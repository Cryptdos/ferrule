<script lang="ts">
  /**
   * A point's set-up as a drill-down (v0.8 E346), in its fly-out's *Set up* section: ***IO type*** (v0.9 E319: AI, DI, DO,
   * AO, Power or Comms, its code and name first and a plain line under it, P11) → ***What kind*** (for an AI a resistance,
   * a voltage, a current or a potentiometer) → ***Sensor*** (a resistance's curve, E313's list, searchable) or
   * ***Signal*** → ***Powered*** (a current's sensor: by its loop or its own supply) → ***Goes to*** → ***Channel*** (only
   * free channels that take it; those that don't folded under, each with why) → ***Terminals*** (every terminal of the plant to tick, v0.9 E306, and each one's role) →
   * ***In Simulate*** (an output's). The form is worked out from the IO type and its kind, said under its name, so
   * *Group* and *Form* went (E319). Done, the IO type's steps fold to one line, *AI · Resistance · 10K3A1*. A step that
   * doesn't apply isn't shown; one option left is set by itself (E61); what's below a changed step that no longer fits
   * is cleared.
   */
  import { allocate, channelRefuses, channelTypes, channelsFor, channelsOfInRailOrder, goesTo, pointOnChannel, pointType, sensorKindsFor, signalGroups, signalsOffered, updateDesignPoint, type PointDesign } from "../../core/design";
  import { GOES_TO, MEASURES, POWER_VOLTAGES, RESISTANCE_CURVES, SENSOR_KINDS, VOLTAGE_FORMS, isOtherSignal, powerVoltage, type IoPoint, type PlantItem, type PointForm } from "../../core/model";
  import { pointVoltage } from "../../core/voltage";
  import { IO_KINDS, IO_TYPES, formWorkedOut, ioTypeOf, kindBySignal, kindOf, kindSignals, type IoKind, type IoType } from "../../core/iotype";
  import { pointRef, things, isOutputForm } from "../../core/points";
  import { plantLabel, updatePoint } from "../../core/ops";
  import { answerStep, clearPointStep, type PointStepKey } from "../../core/steps";
  import { confirmWiring, wiringOf } from "../../core/wiring";
  import type { Editor } from "../editor.svelte";
  import { pointSteps } from "../pointstatus";
  import Conditions from "./Conditions.svelte";
  import FollowDelay from "./FollowDelay.svelte";
  import PointTerminals from "./PointTerminals.svelte";
  import Steps, { type StepDef } from "./Steps.svelte";
  import TypeBadge from "./TypeBadge.svelte";
  import { picked } from "../stepnext";
  import { untrack } from "svelte";

  /** `step`: a step open to start (the plant grid's *Set up its terminals…* opens *Terminals*, v0.9 E419). */
  let { editor, plant, point, step = "" }: { editor: Editor; plant: PlantItem; point: IoPoint; step?: string } = $props();

  let open = $state(untrack(() => step));
  /**
   * An IO type picked before its form is known (v0.9 E319: a DI's, DO's or Power's form is its kind's), and an analogue
   * point's kind before its signal: neither is held, as the form and the signal say them once they're set.
   */
  let ioPick = $state<IoType | "">("");
  let kindPick = $state("");
  let pickFor = "";
  $effect(() => {
    if (`${plant.id}:${point.name}` !== pickFor) ((pickFor = `${plant.id}:${point.name}`), (ioPick = ""), (kindPick = ""));
  });
  const io = $derived<IoType | undefined>(ioTypeOf(point.form) ?? (ioPick || undefined));
  const kinds = $derived(io ? IO_KINDS[io] : []);
  const kind = $derived<IoKind | undefined>(kindOf(point) ?? (kindBySignal(io) && point.form !== "none" ? kinds.find((k) => k.value === kindPick) : undefined));
  const t = $derived(pointType(point.form));
  /** Only what its form allows, and on a digital input only the voltages its channel reads (v0.9 E61). */
  const sigs = $derived(point.form === "none" ? [] : signalsOffered(editor.project, plant, point));
  const list = $derived(things(editor.project));
  const where = $derived(goesTo(point));

  /** Its signals in a list grouped by family, each group's *Other* last (v0.9 E61; a list, not a wrap of chips). */
  const sigGroups = $derived(signalGroups(sigs));
  /** An analogue point's signals are its kind's alone (v0.9 E319). */
  const kindSigs = $derived(kindSignals(kind, sigs));
  /** A resistance's curve, picked by name from E313's list (v0.9 E319): searched as it's typed. */
  let curveFind = $state("");
  const curves = $derived(
    RESISTANCE_CURVES.map((g) => ({ label: g.label, list: g.list.filter((c) => kindSigs.includes(c) && c.toLowerCase().includes(curveFind.trim().toLowerCase())) })).filter((g) => g.list.length),
  );
  const resistance = $derived(kind?.value === "resistance");
  /** Its sensor's kinds: only those its signal can be (v0.9 E61). */
  const sensorKinds = $derived(sensorKindsFor(point.signal));
  const reading = $derived(point.form === "analogue-out" && !plant.module);
  /**
   * A plant's power point (v0.9 E611, ruled 14:40 and 15:20): its *Voltage*, after its kind, from a fixed list, never the
   * project's supplies; required. Its device governs once it says (R46): the pick greys and reads the device's.
   */
  const power = $derived(!plant.module && VOLTAGE_FORMS.has(point.form));
  const volt = $derived(power ? pointVoltage(editor.project, plant, point) : undefined);
  /** A voltage off the list (*Other*), typed as a device's *Takes* is; what was typed that isn't one. */
  const otherOn = $derived(power && !!point.signal && !POWER_VOLTAGES.includes(point.signal));
  let otherOpen = $state(false);
  let otherBad = $state("");
  function typeVoltage(text: string) {
    const v = powerVoltage(text);
    otherBad = text.trim() && !v ? text.trim() : "";
    if (v) pickSignal(v);
  }
  /**
   * *Measures* (v0.9 E627, ruled 01:19): in the IO type's group, asking only what the steps before it haven't said. A
   * named curve says it (a temperature sensor of that curve), so nothing is asked; *Other resistance* asks its curve's
   * code and what it measures; a voltage, current or potentiometer what it measures, a part number if it's wanted.
   */
  const named = $derived(!!point.signal && RESISTANCE_CURVES.some((g) => g.list.includes(point.signal!)));
  const asksMeasures = $derived(reading && !!point.signal && !named);

  /** Free channels of its type that won't take it, each with why (v0.8 E340, E341). */
  const refused = $derived.by(() => {
    if (!t || where === "panel") return [];
    return channelsOfInRailOrder(editor.project)
      .filter((c) => channelTypes(c.module, c.channel).includes(t))
      .filter((c) => {
        const on = pointOnChannel(editor.project, { module: c.module.id, point: c.channel.name });
        return !on || on.point === point;
      })
      .map((c) => ({ c, why: channelRefuses(editor.project, c.module, c.channel, point) }))
      .filter((x) => !!x.why);
  });
  const offered = $derived(t && where !== "panel" ? channelsFor(editor.project, point) : []);

  function set(patch: PointDesign) {
    const id = plant.id;
    const name = point.name;
    return editor.apply((p) => updateDesignPoint(p, id, name, patch));
  }
  /** A form picked: what no longer fits it goes (its channel where its type changes; its signal and sensor by the op). */
  function pickForm(f: PointForm) {
    const id = plant.id;
    const name = point.name;
    const was = t;
    editor.apply((p) => {
      updateDesignPoint(p, id, name, { form: f });
      if (point.channel && pointType(f) !== was) allocate(p, id, name, null);
    });
  }
  /**
   * An IO type picked (v0.9 E319): an AI's or AO's form is its own, set now; Comms is its form; a DI's, DO's or Power's
   * waits for its kind. Another IO type than it had lets its form go, and its channel.
   */
  function pickIo(v: IoType) {
    ioPick = v;
    const forms = IO_TYPES.find((x) => x.value === v)!.forms;
    if (forms.includes(point.form)) return;
    kindPick = "";
    if (forms.length === 1) pickForm(forms[0]!);
    else if (point.form !== "none") {
      const id = plant.id;
      const name = point.name;
      editor.apply((p) => {
        if (point.channel) allocate(p, id, name, null);
        updateDesignPoint(p, id, name, { form: "none" as PointForm });
      });
    }
  }
  /** What kind picked (v0.9 E319): a DI's, DO's or Power's is its form; an analogue one's its signals' family, a signal of another family let go. */
  function pickKind(k: IoKind) {
    kindPick = k.value;
    if (!kindBySignal(io)) {
      if (point.form !== k.form) pickForm(k.form);
      return;
    }
    if (point.signal && kindOf(point)?.value !== k.value) set({ signal: "" });
  }
  /** A signal picked: its sensor follows by the op (one kind left is set); a channel that won't take it is let go. */
  function pickSignal(s: string) {
    const id = plant.id;
    const name = point.name;
    editor.apply((p) => {
      updateDesignPoint(p, id, name, { signal: s });
    });
    const after = editor.project.plant.find((x) => x.id === id)?.points?.find((q) => q.name === name);
    if (after?.channel) {
      const m = editor.project.plant.find((x) => x.id === after.channel!.module);
      const ch = m?.points?.find((q) => q.name === after.channel!.point);
      if (m && ch && channelRefuses(editor.project, m, ch, after)) editor.apply((p) => allocate(p, id, name, null));
    }
  }
  const simPoint = (patch: Parameters<typeof updatePoint>[3]) => editor.apply((p) => updatePoint(p, plant.id, point.name, patch));

  const ioType = $derived(IO_TYPES.find((x) => x.value === io));
  /** The IO type's steps (v0.9 E319): *IO type*, *What kind* (none for Comms), then *Sensor* or *Signal*, and *Powered*. */
  const ioSteps: StepDef[] = $derived([
    { key: "io", label: "IO type", hint: "what it is to the controller", answer: ioType?.label, badge: io },
    ...(io !== "COMMS" ? [{ key: "kind", label: "What kind", hint: io ? `of ${ioType!.label.toLowerCase()}` : "after its IO type", answer: kind?.label }] : []),
    // A step left with one choice is set and skipped, folded to show what was set (v0.9 E61).
    ...(sigs.length && (!kindBySignal(io) || kind)
      ? [
          power
            ? { key: "signal", label: "Voltage", hint: volt?.fromDevice ? "its device's" : "what it needs, never what's drawn", answer: volt?.text, flag: flagFor(/takes |gives /i) }
            : { key: "signal", label: resistance ? "Sensor" : "Signal", hint: resistance ? "its curve, by name" : point.form === "powered-out" && point.channel && sigs.length ? "what its channel reads" : `only ${kind ? `a ${kind.label.toLowerCase()}'s` : "its form's"}`, answer: point.signal, auto: kindSigs.length === 1 && point.signal === kindSigs[0] },
        ]
      : []),
    ...(reading && point.signal && sensorKinds.length > 1
      ? [{ key: "sensor", label: "Powered", hint: "by its loop, or on its own supply", answer: SENSOR_KINDS.find((k) => k.value === point.sensor)?.label, flag: flagFor(/sensor; |powers its loop|power input|isn't powered/i) }]
      : []),
    // For reference, never counted (v0.9 E130): asked only where the steps before haven't said it (v0.9 E627).
    ...(asksMeasures
      ? [{ key: "measures", label: "Measures", hint: point.signal === "Other resistance" ? "its curve's code and what it measures" : "what it measures, a part number if it's wanted", answer: [point.measures, point.sensorType].filter(Boolean).join(" · ") || undefined, optional: true }]
      : []),
  ]);
  /** Done and none of them open, the IO type's steps fold to one line (E319): *AI · Resistance · 10K3A1*. */
  const ioKeys = $derived(ioSteps.map((s) => s.key));
  const ioDone = $derived(point.form !== "none" && ioSteps.every((s) => "optional" in s || !!s.answer) && !ioKeys.includes(open));
  // *PWR · Power input · 24 V DC* (v0.9 E611); *AI · Resistance · 10K3A1 · Temperature* (v0.9 E627).
  const ioLine = $derived(
    [kind?.label, power ? volt?.text : point.signal, point.sensor && sensorKinds.length > 1 ? SENSOR_KINDS.find((k) => k.value === point.sensor)?.label : "", reading ? (point.measures ?? (named ? "Temperature" : "")) : ""].filter(Boolean).join(" · ") || ioType?.label,
  );
  const drawn: StepDef[] = $derived([
    ...(ioDone ? [{ key: "io", label: "IO type", answer: ioLine, badge: io }] : ioSteps),
    ...(t ? [{ key: "goes", label: "Goes to", hint: "Channel, Channel, via relay, Panel only", answer: GOES_TO.find((g) => g.value === where)?.label }] : []),
    ...(t && where !== "panel"
      ? [{ key: "channel", label: "Channel", hint: `${offered.length} free that take it`, answer: point.channel ? `${plantLabel(editor.project.plant.find((x) => x.id === point.channel!.module) ?? plant)} ${point.channel.point}` : undefined, flag: flagFor(/channel|allocat/i) }]
      : []),
    ...(point.form !== "none" ? [{ key: "terms", label: "Terminals", hint: plant.module ? "each terminal's role" : "its terminals, ticked, and each one's role", answer: point.pins.length && point.roles && point.pins.every((x) => point.roles?.[x]) ? point.pins.map((x) => point.roles![x]).join(" · ") : undefined, flag: flagFor(/role|terminal/i) }] : []),
    ...(isOutputForm(point.form) ? [{ key: "sim", label: "In Simulate", hint: "clicked, or follows", answer: point.follows?.length ? "Follows" : "Clicked" }] : []),
  ]);
  /** *Clear* on a step (v0.9 E132): what it holds emptied, and it's still to set again. */
  function clear(key: string) {
    const id = plant.id;
    const name = point.name;
    if (key === "io") ((ioPick = ""), (kindPick = ""));
    if (key === "kind") ((ioPick = io ?? ""), (kindPick = ""));
    editor.apply((p) => clearPointStep(p, id, name, key as PointStepKey));
  }
  /** What's still to set is counted in one place (v0.9 E130, `pointSteps()`), with its row's mark and its tab's. */
  const steps: StepDef[] = $derived.by(() => {
    const set = new Map(pointSteps(editor.project, plant, point).map((s) => [s.key, s.set]));
    // The folded IO type's line is set once its steps are; an analogue kind picked counts here before its signal is.
    if (ioDone) set.set("io", true);
    if (kindBySignal(io) && kind) set.set("kind", true);
    if (!ioDone && io && point.form === "none") set.set("io", true);
    return drawn.map((s) => ({ ...s, ...(set.has(s.key) && !("optional" in s) ? { todo: !set.get(s.key) } : { optional: true }), clear: () => clear(s.key) }));
  });
  /** Check's findings by the step they're about (v0.8 E346). */
  function flagFor(re: RegExp) {
    const f = editor.findings.find((x) => x.level !== "info" && x.design?.plant === plant.id && x.design.point === point.name && re.test(x.message));
    return f ? { level: f.level as "error" | "warning", text: f.message } : undefined;
  }
  /** Its form, worked out from its IO type and kind (v0.9 E319), said under its name while its steps are open. */
  const worked = $derived(point.form !== "none" ? formWorkedOut(point.form) : undefined);
</script>

{#if worked && !ioDone}<p class="said">Its form, worked out: <em>{worked.form}</em>{#if worked.side}, the plant's side of {worked.side === "AI" || worked.side === "AO" ? "an" : "a"} <TypeBadge type={worked.side} />{/if}</p>{/if}
<Steps {steps} bind:open {body} />
{#if point.form === "supply-out" || point.form === "powered-out" || point.form === "supply-in" || point.form === "powered-in" || point.form === "supply-io"}
  <!-- No voltages or loads here (v0.5 A38, DE-22): they're the plant's device's. -->
  {@const pdev = plant.device ? editor.project.devices?.find((d) => d.id === plant.device) : undefined}
  <!-- A power point's voltage is its own step (v0.9 E611, ruled 14:40), so only what it draws, or its rating, is said here. -->
  {@const what = point.form === "supply-in" ? "What it draws" : point.form === "supply-out" ? "Its rating" : point.form === "supply-io" ? "What it draws, and its rating," : point.form === "powered-out" ? "What it gives, and its rating," : "What it takes and draws"}
  {@const one = point.form === "supply-in" || point.form === "supply-out"}
  <p class="note">{what} {pdev ? `${one ? "is" : "are"} its device's, ${pdev.name}` : `${one ? "comes" : "come"} from its device: it has none yet`}.{#if pdev}{" "}Set on its device. <button class="link" onclick={() => editor.goToDevice(pdev.id)}>Edit in Devices →</button>{:else} <!-- No device (v0.8 E279): Parts' devices. --><button class="link" onclick={() => editor.openDevices([])} title="Parts' devices: make one there, then pick it for the plant">Devices →</button>{/if}</p>
  {#if point.form === "supply-io" && !(plant.points ?? []).some((q) => q.form === "supply-in")}
    <!-- A power in/out (v0.8 E174) gives from its item's power input: with none, it never gives. -->
    <p class="note">It has no power input yet (its battery), so it never gives.</p>
  {/if}
{/if}

{#snippet body(k: string)}
  {#if k === "io"}
    <!-- The trade's code first, its name, and a plain line under it (v0.9 E319, P11). -->
    {#each IO_TYPES as x (x.value)}
      <button class="card io" class:on={io === x.value} onclick={(e) => (pickIo(x.value), picked(e))}>
        <span class="ct"><TypeBadge type={x.value} /><strong>{x.label}</strong></span>
        <span class="cs">{x.plain}</span>
      </button>
    {/each}
  {:else if k === "kind"}
    {#if !io}
      <p class="hint">Pick its IO type first.</p>
    {:else}
      {#each kinds as x (x.value)}
        <button class="card" class:on={kind?.value === x.value} onclick={(e) => (pickKind(x), picked(e))}>
          <span class="ct"><strong>{x.label}</strong></span>
          <span class="cs">{x.plain}</span>
        </button>
      {/each}
    {/if}
  {:else if k === "signal" && power}
    {#if volt?.fromDevice}
      <!-- Its device governs (v0.9 E611, R46): the pick greys, reading the device's. -->
      <div class="pt-chips">{#each POWER_VOLTAGES as v (v)}<button class="pt-chip" disabled class:on={volt.text === v}>{v}</button>{/each}</div>
      <p class="hint">From its device: {volt.text}.</p>
    {:else}
      <!-- A fixed list, the same in every project (v0.9 E611, 14:32): what it needs, never what the drawing feeds. -->
      <div class="pt-chips">
        {#each POWER_VOLTAGES as v (v)}<button class="pt-chip" class:on={point.signal === v} onclick={(e) => ((otherOpen = false), (otherBad = ""), pickSignal(v), picked(e))}>{v}</button>{/each}
        <button class="pt-chip" class:on={otherOn} onclick={() => (otherOpen = true)}>Other</button>
      </div>
      {#if otherOpen || otherOn}
        <label class="field">Other <input value={otherOn ? point.signal : ""} placeholder="e.g. 110 V AC, 48 V DC, 12 V AC/DC" title="Typed as a device's Takes is: a voltage, then AC, DC or AC/DC" onchange={(e) => typeVoltage(e.currentTarget.value)} /></label>
        {#if otherBad}<p class="amber">“{otherBad}” isn't a voltage: a number, then AC, DC or AC/DC (110 V AC).</p>{/if}
      {/if}
      <p class="hint">What it needs: Check holds it against what feeds it, and its terminals' roles follow it.</p>
    {/if}
  {:else if k === "signal" && resistance}
    <!-- A resistance's curve by name (v0.9 E313, E319): searched as it's typed, the RTDs then the thermistors, Other last. -->
    <input class="find" type="search" placeholder="Find a sensor…" aria-label="Find a sensor" bind:value={curveFind} />
    <div class="curves" role="listbox" aria-label="Sensor">
      {#each curves as g (g.label)}
        <div class="cgroup">{g.label}</div>
        {#each g.list as c (c)}<button class="curve" role="option" aria-selected={point.signal === c} class:on={point.signal === c} onclick={(e) => (pickSignal(c), picked(e))}>{c}</button>{/each}
      {/each}
      {#if kindSigs.includes("Other resistance") && "other resistance".includes(curveFind.trim().toLowerCase())}
        <div class="cgroup">Other</div>
        <button class="curve" role="option" aria-selected={point.signal === "Other resistance"} class:on={point.signal === "Other resistance"} title="A curve not listed: its exact type in Measures, for reference" onclick={(e) => (pickSignal("Other resistance"), picked(e))}>Other resistance</button>
      {/if}
      {#if !curves.length && !"other resistance".includes(curveFind.trim().toLowerCase())}<p class="hint">No sensor matches “{curveFind}”: pick Other resistance, its type typed in Measures.</p>{/if}
    </div>
  {:else if k === "signal" && kindBySignal(io)}
    <!-- An analogue point's signals are its kind's alone (v0.9 E319), its Other last. -->
    <div class="pt-chips">
      {#each kindSigs as sg (sg)}<button class="pt-chip" class:on={point.signal === sg} onclick={(e) => (pickSignal(sg), picked(e))}>{isOtherSignal(sg) ? "Other" : sg}</button>{/each}
    </div>
    {#if point.signal && isOtherSignal(point.signal)}<p class="hint">An {point.signal.toLowerCase()}: its channel is judged only as far as that.</p>{/if}
  {:else if k === "signal"}
    <!-- A list grouped by family (v0.9 E61), each group ending with its Other. -->
    <select class="sigs" aria-label="Signal" value={point.signal ?? ""} onchange={(e) => { const v = e.currentTarget.value; if (v) { pickSignal(v); picked(e); } else set({ signal: "" }); }}>
      <option value="">Not set</option>
      {#each sigGroups as sg (sg.label)}
        <optgroup label={sg.label}>{#each sg.list as s (s)}<option value={s}>{isOtherSignal(s) ? "Other" : s}</option>{/each}</optgroup>
      {/each}
    </select>
    {#if point.signal && isOtherSignal(point.signal)}<p class="hint">An {point.signal.toLowerCase()}: its channel is judged only as far as that.</p>{/if}
  {:else if k === "sensor"}
    <div class="pt-chips">
      {#each sensorKinds as kd (kd.value)}<button class="pt-chip" class:on={point.sensor === kd.value} title={kd.hint} onclick={(e) => (set({ sensor: kd.value }), picked(e))}>{kd.label}</button>{/each}
    </div>
    {#if sensorKinds.length < 4 && point.signal}<p class="hint">Only what a {point.signal} sensor can be.</p>{/if}
  {:else if k === "measures"}
    <!-- For reference only (v0.9 E61): shown in the schedules; nothing reads them. Only what the steps before haven't
         said (v0.9 E627): *Other resistance* its curve's code first, as its maker has it (Ferrule holds none, R45). -->
    <datalist id="measures-list">{#each MEASURES as m (m)}<option value={m}></option>{/each}</datalist>
    {#if point.signal === "Other resistance"}
      <label class="field">Curve <input value={point.sensorType ?? ""} placeholder="its code, as its maker has it" title="Its curve's code, for reference: shown in the schedules, never read" onchange={(e) => set({ sensorType: e.currentTarget.value })} /></label>
      <label class="field">Measures <input list="measures-list" value={point.measures ?? ""} placeholder="e.g. Temperature" onchange={(e) => set({ measures: e.currentTarget.value })} /></label>
    {:else}
      <label class="field">Measures <input list="measures-list" value={point.measures ?? ""} placeholder="e.g. Humidity" onchange={(e) => set({ measures: e.currentTarget.value })} /></label>
      <label class="field">Part number <input value={point.sensorType ?? ""} placeholder="if it's wanted, for reference" title="The exact sensor, for reference: shown in the schedules, never read" onchange={(e) => set({ sensorType: e.currentTarget.value })} /></label>
    {/if}
  {:else if k === "goes"}
    <div class="pt-chips">
      {#each GOES_TO as g (g.value)}<button class="pt-chip" class:on={where === g.value} title={g.hint} onclick={(e) => { const id = plant.id; const name = point.name; editor.apply((p) => { updateDesignPoint(p, id, name, { goesTo: g.value }); answerStep(p, id, "goes", name); if (g.value === "panel" && point.channel) allocate(p, id, name, null); }); picked(e); }}>{g.label}</button>{/each}
    </div>
  {:else if k === "channel"}
    {#each offered as o (o.module.id + o.channel.name)}
      {@const on = point.channel?.module === o.module.id && point.channel.point === o.channel.name}
      <!-- Taking a channel is a pick (v0.9 E289); letting its own go again leaves the step open to pick another. -->
      <button class="card" class:on onclick={(e) => (editor.apply((p) => allocate(p, plant.id, point.name, on ? null : { module: o.module.id, point: o.channel.name })), !on && picked(e))}>
        <span class="ct"><strong>{plantLabel(o.module)} {o.channel.name}</strong><span class="free">{on ? "this point's" : "free"}</span></span>
        {#if o.channel.label}<span class="cs">{o.channel.label}</span>{/if}
      </button>
    {:else}
      <p class="hint">No free channel takes it.</p>
    {/each}
    {#if refused.length}
      <details class="refused">
        <summary>{refused.length} free that don't take it</summary>
        {#each refused as r (r.c.module.id + r.c.channel.name)}<div class="no"><strong>{plantLabel(r.c.module)} {r.c.channel.name}</strong> <span>{r.why?.says}</span></div>{/each}
      </details>
    {/if}
    {#if point.channel}
      {@const w = wiringOf(editor.project, plant, point)}
      <p class="wired {w.kind}">
        {#if w.kind === "direct"}✓ Wired straight to its channel
        {:else if w.kind === "via"}✓ Wired to its channel via {w.relay}
        {:else if w.kind === "half"}Not wired both sides: its {w.missing} <button onclick={() => editor.apply((p) => confirmWiring(p, plant.id, point.name))}>Confirm by hand</button>
        {:else if w.kind === "confirmed"}✓ Wired: confirmed by hand <button class="link" onclick={() => editor.apply((p) => confirmWiring(p, plant.id, point.name, false))}>Back to review</button>
        {:else if w.kind === "review"}Not wired straight to its channel: check the drawing <button onclick={() => editor.apply((p) => confirmWiring(p, plant.id, point.name))}>Confirm by hand</button>
        {:else if w.kind === "not-drawn"}Not drawn yet: its wiring is checked once it and its channel are on a sheet{/if}
      </p>
    {/if}
  {:else if k === "terms"}
    <PointTerminals {editor} item={plant} {point} />
  {:else if k === "sim"}
    <div class="pt-chips">
      <button class="pt-chip" class:on={!point.follows?.length} onclick={(e) => (editor.apply((p) => { updatePoint(p, plant.id, point.name, { follows: null }); answerStep(p, plant.id, "sim", point.name); }), picked(e))}>Clicked</button>
      <button class="pt-chip" class:on={!!point.follows?.length} onclick={() => { const first = list.find((x) => x.ref !== pointRef(plant.id, point.name)); if (first) simPoint({ follows: [{ ref: first.ref, on: true }] }); }}>Follows</button>
    </div>
    {#if point.follows?.length}
      <Conditions {list} value={point.follows} join={point.join ?? "and"} exclude={pointRef(plant.id, point.name)} onchange={(v, join) => simPoint({ follows: v, join })} />
      <FollowDelay {point} onchange={(patch) => simPoint(patch)} />
    {/if}
  {/if}
{/snippet}

<style>
  .note {
    margin: 8px 0 0;
    font-size: 12px;
    color: var(--text-2);
  }
  .said {
    margin: 0 0 8px;
    font-size: 12px;
    color: var(--text-2);
  }
  .card {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    width: 100%;
    padding: 6px 10px;
    margin-bottom: 4px;
    border: 1px solid var(--line);
    border-radius: 6px;
    background: var(--panel);
    text-align: left;
  }
  .card:hover {
    background: var(--hover);
  }
  .card.on {
    border-color: var(--accent);
    background: var(--picked);
  }
  .ct {
    display: flex;
    gap: 8px;
    align-items: center;
  }
  .cs {
    font-size: 12px;
    color: var(--text-2);
  }
  /* A resistance's curve by name (v0.9 E319): a search over a list, the RTDs then the thermistors. */
  .find {
    width: 100%;
    margin-bottom: 6px;
  }
  .curves {
    max-height: 300px;
    overflow-y: auto;
    border: 1px solid var(--line);
    border-radius: 6px;
  }
  .cgroup {
    padding: 4px 10px;
    font-size: 11px;
    font-weight: 600;
    color: var(--text-2);
    background: var(--panel);
    border-bottom: 1px solid var(--line);
  }
  .curve {
    display: block;
    width: 100%;
    padding: 5px 10px;
    border: none;
    border-bottom: 1px solid var(--line);
    border-radius: 0;
    background: none;
    text-align: left;
  }
  .curve:hover {
    background: var(--hover);
  }
  .curve.on {
    color: var(--accent);
    background: var(--picked);
    font-weight: 600;
  }
  .free {
    font-size: 11px;
    color: var(--good);
  }
  .sigs {
    width: 100%;
  }
  .field {
    display: grid;
    grid-template-columns: 80px 1fr;
    align-items: center;
    gap: 6px;
    margin: 4px 0;
  }
  .hint {
    font-size: 12px;
    color: var(--text-3);
    margin: 0;
  }
  .amber {
    margin: 4px 0 0;
    font-size: 12px;
    color: var(--warn);
  }
  .refused {
    margin-top: 6px;
    font-size: 12px;
    color: var(--text-3);
  }
  .refused .no {
    padding: 2px 0 2px 10px;
  }
  .wired {
    font-size: 12px;
    margin: 6px 0 0;
    color: var(--good);
  }
  .wired.review,
  .wired.not-drawn {
    color: var(--warn);
  }
  .link {
    border: none;
    background: none;
    padding: 0;
    color: var(--accent);
    cursor: pointer;
  }
</style>
