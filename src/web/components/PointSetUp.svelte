<script lang="ts">
  /**
   * A point's set-up as a drill-down (v0.8 E346), in its fly-out's *Set up* section: ***Group*** → ***Form*** (only that
   * group's) → ***Signal*** (only its form's, grouped *Voltage*, *Current*, *Resistance*) → ***Sensor*** (a plant's
   * analogue output) → ***Goes to*** → ***Channel*** (only free channels that take it; those that don't folded under,
   * each with why) → ***Terminals*** (each terminal's role) → ***In Simulate*** (an output's). A step that doesn't apply
   * isn't shown. One step open at a time, as buttons and chips; the signal a list grouped by family (v0.9 E61); each step
   * offers only what the steps before allow, and one option left is set by itself and folded (E61); *Change* on a line
   * reopens it, and what's below it that no longer fits is cleared.
   */
  import { allocate, channelRefuses, channelTypes, channelsFor, channelsOfInRailOrder, goesTo, pointOnChannel, pointType, sensorKindsFor, signalGroups, signalsOffered, updateDesignPoint, type PointDesign } from "../../core/design";
  import { FORM_GROUPS, GOES_TO, MEASURES, POINT_FORMS, SENSOR_KINDS, isOtherSignal, type IoPoint, type PlantItem, type PointForm } from "../../core/model";
  import { pointRef, things, isOutputForm, formLabel } from "../../core/points";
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

  let { editor, plant, point }: { editor: Editor; plant: PlantItem; point: IoPoint } = $props();

  let open = $state("");
  /** A group picked before a form (it isn't held: a form's group is its own). */
  let groupPick = $state<string>("");
  const formOf = (f: PointForm) => POINT_FORMS.find((x) => x.value === f);
  const group = $derived(point.form !== "none" ? formOf(point.form)?.group : groupPick || undefined);
  const t = $derived(pointType(point.form));
  /** Only what its form allows, and on a digital input only the voltages its channel reads (v0.9 E61). */
  const sigs = $derived(point.form === "none" ? [] : signalsOffered(editor.project, plant, point));
  const list = $derived(things(editor.project));
  const where = $derived(goesTo(point));

  /** Its signals in a list grouped by family, each group's *Other* last (v0.9 E61; a list, not a wrap of chips). */
  const sigGroups = $derived(signalGroups(sigs));
  /** Its sensor's kinds: only those its signal can be (v0.9 E61). */
  const kinds = $derived(sensorKindsFor(point.signal));
  const reading = $derived(point.form === "analogue-out" && !plant.module);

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
  function pickGroup(g: string) {
    groupPick = g;
    if (point.form !== "none" && formOf(point.form)?.group !== g) {
      const id = plant.id;
      const name = point.name;
      editor.apply((p) => {
        if (point.channel) allocate(p, id, name, null);
        updateDesignPoint(p, id, name, { form: "none" as PointForm });
      });
    }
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

  const groupLabel = (g?: string) => FORM_GROUPS.find((x) => x.value === g)?.label;
  const drawn: StepDef[] = $derived([
    { key: "group", label: "Group", hint: "From the plant, To the plant, Power, Other", answer: groupLabel(group) },
    { key: "form", label: "Form", hint: group ? `only ${groupLabel(group)?.toLowerCase()}'s` : "its group first", answer: point.form !== "none" ? formOf(point.form)?.label : undefined },
    // A step left with one choice is set and skipped, folded to show what was set (v0.9 E61).
    ...(sigs.length ? [{ key: "signal", label: "Signal", hint: point.form === "powered-out" && point.channel && sigs.length ? "what its channel reads" : "only its form's", answer: point.signal, auto: sigs.length === 1 && point.signal === sigs[0] }] : []),
    ...(reading
      ? [{ key: "sensor", label: "Sensor", hint: point.signal ? `what a ${point.signal} sensor can be` : "what kind of sensor it is", answer: SENSOR_KINDS.find((k) => k.value === point.sensor)?.label, auto: kinds.length === 1 && point.sensor === kinds[0]!.value, flag: flagFor(/sensor; |powers its loop|power input|isn't powered/i) },
         { key: "measures", label: "Measures", hint: "what it measures and its exact type, for reference", answer: [point.measures, point.sensorType].filter(Boolean).join(" · ") || undefined }]
      : []),
    ...(t ? [{ key: "goes", label: "Goes to", hint: "Channel, Channel, via relay, Panel only", answer: GOES_TO.find((g) => g.value === where)?.label }] : []),
    ...(t && where !== "panel"
      ? [{ key: "channel", label: "Channel", hint: `${offered.length} free that take it`, answer: point.channel ? `${plantLabel(editor.project.plant.find((x) => x.id === point.channel!.module) ?? plant)} ${point.channel.point}` : undefined, flag: flagFor(/channel|allocat/i) }]
      : []),
    ...(point.form !== "none" ? [{ key: "terms", label: "Terminals", hint: "each terminal's role", answer: point.pins.length && point.roles && point.pins.every((x) => point.roles?.[x]) ? point.pins.map((x) => point.roles![x]).join(" · ") : undefined, flag: flagFor(/role|terminal/i) }] : []),
    ...(isOutputForm(point.form) ? [{ key: "sim", label: "In Simulate", hint: "clicked, or follows", answer: point.follows?.length ? "Follows" : "Clicked" }] : []),
  ]);
  /** *Clear* on a step (v0.9 E132): what it holds emptied, and it's still to set again. */
  function clear(key: string) {
    const id = plant.id;
    const name = point.name;
    if (key === "form") groupPick = group ?? "";
    if (key === "group") groupPick = "";
    editor.apply((p) => clearPointStep(p, id, name, key as PointStepKey));
  }
  /** What's still to set is counted in one place (v0.9 E130, `pointSteps()`), with its row's mark and its tab's. */
  const steps: StepDef[] = $derived.by(() => {
    const set = new Map(pointSteps(editor.project, plant, point).map((s) => [s.key, s.set]));
    return drawn.map((s) => ({ ...s, ...(set.has(s.key) ? { todo: !set.get(s.key) } : { optional: true }), clear: () => clear(s.key) }));
  });
  /** Check's findings by the step they're about (v0.8 E346). */
  function flagFor(re: RegExp) {
    const f = editor.findings.find((x) => x.level !== "info" && x.design?.plant === plant.id && x.design.point === point.name && re.test(x.message));
    return f ? { level: f.level as "error" | "warning", text: f.message } : undefined;
  }
  /** Its set-up so far, as one line (*Analogue output · 0–10 V · Active voltage → A24-25 AI2*). */
  const said = $derived.by(() => {
    const parts = [point.form !== "none" ? formLabel(point.form) : "", point.signal ?? "", point.sensor ? (SENSOR_KINDS.find((k) => k.value === point.sensor)?.label ?? "") : "", point.measures ?? ""].filter(Boolean).join(" · ");
    const to = where === "panel" ? " · panel only" : point.channel ? ` → ${plantLabel(editor.project.plant.find((x) => x.id === point.channel!.module) ?? plant)} ${point.channel.point}` : "";
    return parts + to;
  });
</script>

<p class="said">{said || "Not set up yet"}</p>
<Steps {steps} bind:open {body} />
{#if point.form === "supply-out" || point.form === "powered-out" || point.form === "supply-in" || point.form === "powered-in" || point.form === "supply-io"}
  <!-- No voltages or loads here (v0.5 A38, DE-22): they're the plant's device's. -->
  {@const pdev = plant.device ? editor.project.devices?.find((d) => d.id === plant.device) : undefined}
  {@const out = point.form === "supply-out" || point.form === "powered-out"}
  <p class="note">What it {point.form === "supply-io" ? "takes, draws and gives" : out ? "gives, and its rating," : "takes and draws"} {pdev ? `are its device's, ${pdev.name}` : "come from its device: it has none yet"}.{#if pdev}{" "}Set on its device. <button class="link" onclick={() => editor.goToDevice(pdev.id)}>Edit in Devices →</button>{:else} <!-- No device (v0.8 E279): Parts' devices. --><button class="link" onclick={() => editor.openDevices([])} title="Parts' devices: make one there, then pick it for the plant">Devices →</button>{/if}</p>
  {#if point.form === "supply-io" && !(plant.points ?? []).some((q) => q.form === "supply-in")}
    <!-- A power in/out (v0.8 E174) gives from its item's power input: with none, it never gives. -->
    <p class="note">It has no power input yet (its battery), so it never gives.</p>
  {/if}
{/if}

{#snippet body(k: string)}
  {#if k === "group"}
    <div class="chips">{#each FORM_GROUPS as g (g.value)}<button class="chip" class:on={group === g.value} onclick={(e) => (pickGroup(g.value), picked(e))}>{g.label}</button>{/each}</div>
  {:else if k === "form"}
    {#if !group}
      <p class="hint">Pick its group first.</p>
    {:else}
      {#each POINT_FORMS.filter((f) => f.group === group) as f (f.value)}
        <button class="card" class:on={point.form === f.value} onclick={(e) => (pickForm(f.value), picked(e))}>
          <span class="ct"><strong>{f.label}</strong>{#if pointType(f.value)}<TypeBadge type={pointType(f.value)!} />{/if}</span>
          <span class="cs">{f.hint}</span>
        </button>
      {/each}
    {/if}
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
    <div class="chips">
      {#each kinds as kd (kd.value)}<button class="chip" class:on={point.sensor === kd.value} title={kd.hint} onclick={(e) => (set({ sensor: kd.value }), picked(e))}>{kd.label}</button>{/each}
    </div>
    {#if kinds.length < 4 && point.signal}<p class="hint">Only what a {point.signal} sensor can be.</p>{/if}
  {:else if k === "measures"}
    <!-- For reference only (v0.9 E61): shown in the schedules; nothing reads them. -->
    <datalist id="measures-list">{#each MEASURES as m (m)}<option value={m}></option>{/each}</datalist>
    <label class="field">Measures <input list="measures-list" value={point.measures ?? ""} placeholder="e.g. Temperature" onchange={(e) => set({ measures: e.currentTarget.value })} /></label>
    <label class="field">Type <input value={point.sensorType ?? ""} placeholder="a curve code or a part number" title="The exact sensor, for reference: shown in the schedules, never read" onchange={(e) => set({ sensorType: e.currentTarget.value })} /></label>
  {:else if k === "goes"}
    <div class="chips">
      {#each GOES_TO as g (g.value)}<button class="chip" class:on={where === g.value} title={g.hint} onclick={(e) => { const id = plant.id; const name = point.name; editor.apply((p) => { updateDesignPoint(p, id, name, { goesTo: g.value }); answerStep(p, id, "goes", name); if (g.value === "panel" && point.channel) allocate(p, id, name, null); }); picked(e); }}>{g.label}</button>{/each}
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
    <div class="chips">
      <button class="chip" class:on={!point.follows?.length} onclick={(e) => (editor.apply((p) => { updatePoint(p, plant.id, point.name, { follows: null }); answerStep(p, plant.id, "sim", point.name); }), picked(e))}>Clicked</button>
      <button class="chip" class:on={!!point.follows?.length} onclick={() => { const first = list.find((x) => x.ref !== pointRef(plant.id, point.name)); if (first) simPoint({ follows: [{ ref: first.ref, on: true }] }); }}>Follows</button>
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
  .chips {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
  }
  .chip {
    border: 1px solid var(--line-strong);
    border-radius: 14px;
    padding: 3px 12px;
    background: var(--panel);
  }
  .chip.on {
    border-color: var(--accent);
    background: var(--picked);
    color: var(--accent);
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
