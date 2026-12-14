<script lang="ts">
  import { deviceAddresses } from "../../core/addresses";
  /**
   * What's picked in Equipment, edited in place (v0.8 E292; once Design's Properties, design-v0.4 §2, v0.5 A69):
   * `part` says which. *plant*: the plant's block under its name on its page, its device first. *point*: the point's
   * strip at the foot of the page (the one place a point is edited), the same strip Controller opens for a channel's
   * point. *system*: a system's name and order. Every field saves when you leave it.
   */
  import {
    deleteDesignPoint,
    addInterlock,
    updateInterlock,
    addInterlockCondition,
    removeInterlockCondition,
    deleteInterlock,
    interlockable,
    deleteSystem,
    goesTo,
    moveSystem,
    pointType,
    renameSystem,
    setPlantDesign,
    signalsFor,
    updateDesignPoint,
    sensorKindsFor,
    type PlantDesign,
    type PointDesign,
  } from "../../core/design";
  import { CONNECTS, FORM_GROUPS, GOES_TO, MARK_LETTERS, PLANT_CLASSES, PLANT_MARKS, POINT_FORMS, type PointForm } from "../../core/model";
  import { plantDiffersFromDevice, plantLabel, setDevices, setExpectation, takeDeviceTerminals, tookTerminalsText, updatePlant, type TookTerminals } from "../../core/ops";
  import { deviceRows, deviceSuits } from "../../core/devicerows";
  import { formLabel, isInputForm, isOutputForm, pointName, pointRef, things } from "../../core/points";
  import { powerPointsOf } from "../../core/modules";
  import { terminalLabel } from "../../core/terminals";
  import { updatePoint } from "../../core/ops";
  import Conditions from "./Conditions.svelte";
  import ThingPicker from "./ThingPicker.svelte";
  import type { Editor } from "../editor.svelte";
  import TypeBadge from "./TypeBadge.svelte";
  import { confirmWiring, wiringOf } from "../../core/wiring";
  import { MAX_CONDITIONS } from "../../core/interlocks";
  import ChannelSelect from "./ChannelSelect.svelte";
  import PointTerminals from "./PointTerminals.svelte";
  import ExpectationCard from "./ExpectationCard.svelte";
  import ProtocolSelect from "./ProtocolSelect.svelte";
  import FollowDelay from "./FollowDelay.svelte";
  import { SUPPLY_CHOICES, formatSupplies, formatSupply } from "../../core/supplies";

  let { editor, part }: { editor: Editor; part: "plant" | "point" | "system" } = $props();
  /** The plant whose Prefix was just set to Other, before its letters are typed (v0.7 E28). */
  let otherPrefix = $state("");

  const pick = $derived(editor.designPick);
  const plant = $derived(pick.plant.length === 1 ? editor.project.plant.find((p) => p.id === pick.plant[0]) : undefined);
  const plantPicked = $derived(plant);
  /** The point picked, when a point row was picked rather than its plant's tag or description. */
  const point = $derived(plant && pick.point ? plant.points?.find((q) => q.name === pick.point) : undefined);
  const list = $derived(things(editor.project));
  const many = $derived(pick.plant.map((id) => editor.project.plant.find((p) => p.id === id)).filter((p) => !!p));
  const systems = $derived(editor.project.systems ?? []);
  const comms = $derived(plant?.connects === "comms" || plant?.connects === "both");
  const drawn = $derived(
    plant ? editor.project.pages.filter((pg) => pg.elements.some((e) => e.symbol === "plant-view" && e.params.plant === plant.id)).map((pg) => pg.number) : [],
  );

  /** Points in the table an interlock can name: field plant's, that can be on or off. */
  const tablePoints = $derived(
    editor.project.plant
      .filter((p) => !p.module)
      .flatMap((p) => (p.points ?? []).filter((q) => interlockable(q.form)).map((q) => ({ ref: `plant:${p.id}:${q.name}`, name: pointName(editor.project, p, q) }))),
  );
  /** What a should can name, and what a never can: the panel's inputs, and everything that's on or off. */
  const inputs = $derived(list.filter((t) => t.form && isInputForm(t.form)));
  /** An input can be expected on when something holds; anything else on or off can be in a never. */
  const canExpect = (q: { name: string }) => !!plant && list.some((t) => t.ref === pointRef(plant.id, q.name));
  /** An expectation about this point (v0.6 E16): an input's should be on when…, or a never naming it. */
  function newExpectation(name: string) {
    if (!plant) return;
    const ref = pointRef(plant.id, name);
    const other = list.find((t) => t.ref !== ref && !t.form) ?? list.find((t) => t.ref !== ref);
    if (!other) return;
    const input = inputs.some((t) => t.ref === ref);
    editor.apply((p) =>
      setExpectation(p, input ? { kind: "should", point: ref, when: [{ ref: other.ref, on: true }] } : { kind: "never", when: [{ ref, on: true }, { ref: other.ref, on: true }], join: "and" }),
    );
  }

  /** An interlock on the picked point (A69): it's about that point, so it lives there. */
  function newInterlock() {
    if (!plant || !point) return;
    const other = tablePoints.find((t) => t.ref !== `plant:${plant.id}:${point.name}`);
    if (other) editor.apply((p) => void addInterlock(p, plant.id, point.name, { ref: other.ref, on: true }));
  }

  /** Another condition on an interlock: the first point in the table it doesn't name yet. */
  function addCondition(id: string, point: string) {
    if (!plant) return;
    const il = plant.interlocks?.find((x) => x.id === id);
    const other = tablePoints.find((t) => t.ref !== `plant:${plant.id}:${point}` && !il?.when.some((c) => c.ref === t.ref)) ?? tablePoints.find((t) => t.ref !== `plant:${plant.id}:${point}`);
    if (other) editor.apply((p) => addInterlockCondition(p, plant.id, id, { ref: other.ref, on: true }));
  }

  /** What a form is, what it does in Simulate and the channel it needs (v0.6 E25). */
  const formOf = (f: PointForm) => POINT_FORMS.find((x) => x.value === f);

  const setPlant = (patch: PlantDesign) => plant && editor.apply((p) => setPlantDesign(p, plant.id, patch));
  const setPoint = (name: string, patch: PointDesign) => {
    if (!plant) return;
    const ok = editor.apply((p) => updateDesignPoint(p, plant.id, name, patch));
    if (ok && patch.name && editor.designPick.point === name) editor.designPick = { plant: [plant.id], point: patch.name.trim() };
  };

  const simPoint = (name: string, patch: Parameters<typeof updatePoint>[3]) => plant && editor.apply((p) => updatePoint(p, plant.id, name, patch));

  function removePoint() {
    if (!plant || !point) return;
    const name = point.name;
    if (editor.apply((p) => deleteDesignPoint(p, plant.id, name))) editor.designPick = { plant: [plant.id] };
  }

  /** Its power (v0.8 E112): By others or None lets any ticks go, and says so. */
  function setPower(v: "none" | "others" | "panel") {
    const plant = plantPicked;
    if (!plant) return;
    const had = plant.powerPoints?.length ?? 0;
    if (editor.apply((p) => updatePlant(p, plant.id, { power: v, ...(v !== "panel" ? { powerPoints: [] } : {}) })) && had && v !== "panel")
      editor.flash(`Its ${had === 1 ? "power point is" : `${had} power points are`} no longer ticked: it has no Power section`);
  }
  function tickPower(name: string, on: boolean) {
    const plant = plantPicked;
    if (!plant) return;
    const now = plant.powerPoints ?? [];
    editor.apply((p) => updatePlant(p, plant.id, { powerPoints: on ? [...now, name] : now.filter((n) => n !== name) }));
  }
  /** Its device, picked here (v0.8 E292, once on the page's line): given one with terminals, it takes them (E267). */
  const plantDev = $derived(plant?.device ? editor.project.devices?.find((d) => d.id === plant.device) : undefined);
  const devRow = $derived(plant ? deviceRows(editor.project).find((r) => r.key === `plant:${plant.id}`) : undefined);
  const offered = $derived(devRow ? [...(editor.project.devices ?? [])].filter((d) => deviceSuits(d, devRow) || d.id === plantDev?.id).sort((a, b) => a.name.localeCompare(b.name)) : []);
  function giveDevice(id: string) {
    if (!plant) return;
    let took: TookTerminals[] = [];
    const key = `plant:${plant.id}`;
    editor.apply((p) => (took = setDevices(p, [key], id || null)));
    if (took.length) editor.flash(took.map(tookTerminalsText).join("; "));
  }
</script>

<div class="dprops">
  <div class="body">
    {#if part === "point" && plant && point}
      {@const pt = point}
      {@const t = pointType(pt.form)}
      <label>Name
        <input value={pt.name} onchange={(e) => setPoint(pt.name, { name: e.currentTarget.value })} />
      </label>
      <label>Form
        <select value={pt.form} onchange={(e) => setPoint(pt.name, { form: e.currentTarget.value as PointForm })} class:unset={pt.form === "none"}>
          {#if pt.form === "none"}<option value="none" disabled>Choose its form…</option>{/if}
          {#each FORM_GROUPS as g (g.value)}
            <optgroup label={g.label}>
              {#each POINT_FORMS.filter((f) => f.group === g.value) as f (f.value)}
                <option value={f.value}>{f.label}: {f.hint.charAt(0).toLowerCase() + f.hint.slice(1)}{f.side ? `  → ${f.side}` : ""}</option>
              {/each}
            </optgroup>
          {/each}
        </select>
      </label>
      {#if pt.form !== "none"}
        {@const fo = formOf(pt.form)}
        <div class="hint formhint">
          <div>{fo?.hint}.</div>
          <div>In Simulate: {fo ? fo.simulate.charAt(0).toLowerCase() + fo.simulate.slice(1) : ""}.</div>
          <div>Controller: {#if t}needs a <TypeBadge type={t} />, unless it goes to the panel only.{:else}needs no channel.{/if}</div>
        </div>
      {:else}
        <p class="hint formhint unsetnote">No form yet: pick one, and the channel it needs follows.</p>
      {/if}
      {@const sigs = signalsFor(plant, pt)}
      {#if sigs.length}
        <!-- From the list for its form (v0.6 E41), never typed: Check compares the two ends of a signal. -->
        <label>Signal
          <select value={pt.signal ?? ""} onchange={(e) => setPoint(pt.name, { signal: e.currentTarget.value })}>
            <option value="">Not set</option>
            {#each sigs as s (s)}<option value={s}>{s}</option>{/each}
          </select>
        </label>
      {/if}
      {#if pt.form === "analogue-out"}
        <!-- What it is as a sensor (v0.8 E341): what its signal says first, never forced. Check judges its loop by it. -->
        <label title="What kind of sensor it is: Check judges its supply, its loop and the input it's on by this; not set, nothing is judged">Sensor
          <select value={pt.sensor ?? ""} onchange={(e) => setPoint(pt.name, { sensor: e.currentTarget.value as PointDesign["sensor"] })}>
            <option value="">Not set</option>
            {#each sensorKindsFor(pt.signal) as k (k.value)}<option value={k.value} title={k.hint}>{k.label}{k.says ? ` (its ${pt.signal})` : ""}</option>{/each}
          </select>
        </label>
      {/if}
      {#if t}
        <div class="pair">
          <label>Goes to
            <select value={goesTo(pt)} onchange={(e) => setPoint(pt.name, { goesTo: e.currentTarget.value as PointDesign["goesTo"] })}>
              {#each GOES_TO as g (g.value)}<option value={g.value} title={g.hint}>{g.label}</option>{/each}
            </select>
          </label>
          {#if goesTo(pt) !== "panel"}<label>Channel <ChannelSelect {editor} {plant} point={pt} /></label>{/if}
        </div>
        {#if pt.channel}
          {@const w = wiringOf(editor.project, plant, pt)}
          <div class="wired {w.kind}">
            {#if w.kind === "direct"}✓ Wired straight to its channel
            {:else if w.kind === "via"}✓ Wired to its channel via {w.relay}
            {:else if w.kind === "confirmed"}✓ Wired: confirmed by hand <button class="link" title="Take the confirmation off: the point is to review again" onclick={() => editor.apply((p) => confirmWiring(p, plant.id, pt.name, false))}>Back to review</button>
            {:else if w.kind === "review"}Not wired straight to its channel: check the drawing <button onclick={() => editor.apply((p) => confirmWiring(p, plant.id, pt.name))}>Confirm by hand</button>
            {:else if w.kind === "not-drawn"}Not drawn yet: its wiring is checked once it and its channel are on a sheet{/if}
          </div>
        {/if}
      {/if}
      {#if pt.form === "supply-out" || pt.form === "powered-out" || pt.form === "supply-in" || pt.form === "powered-in" || pt.form === "supply-io"}
        <!-- No voltages or loads here (v0.5 A38): they're the plant's device's. -->
        {@const pdev = plant.device ? editor.project.devices?.find((d) => d.id === plant.device) : undefined}
        {@const out = pt.form === "supply-out" || pt.form === "powered-out"}
        <p class="hint">What it {pt.form === "supply-io" ? "takes, draws and gives" : out ? "gives, and its rating," : "takes and draws"} {pdev ? `are its device's, ${pdev.name}` : "come from its device: it has none yet"}.{#if pdev} Set on its device. <button class="link" onclick={() => editor.goToDevice(pdev.id)}>Edit in Devices →</button>{:else} <!-- No device (v0.8 E279): the Devices window itself. --><button class="link" onclick={() => editor.openDevices([])} title="The Devices window: make a device there, then pick it for the plant">Devices →</button>{/if}</p>
      {/if}
      <div class="pterms"><PointTerminals {editor} item={plant} point={pt} /></div>
      {#if pt.form === "supply-io" && !(plant.points ?? []).some((q) => q.form === "supply-in")}
        <!-- A power in/out (v0.8 E174) gives from its item's power input: with none, it never gives. -->
        <p class="hint">It has no power input yet (its battery), so it never gives.</p>
      {/if}
      {#if isOutputForm(pt.form)}
        <div class="section">In Simulate</div>
        <label class="tick"><input type="radio" checked={!pt.follows?.length} onchange={() => simPoint(pt.name, { follows: null })} /> Clicked</label>
        <label class="tick">
          <input
            type="radio"
            checked={!!pt.follows?.length}
            onchange={() => {
              const first = list.find((x) => x.ref !== pointRef(plant.id, pt.name));
              if (first) simPoint(pt.name, { follows: [{ ref: first.ref, on: true }] });
            }}
          /> Follows
        </label>
        {#if pt.follows?.length}
          <Conditions {list} value={pt.follows} join={pt.join ?? "and"} exclude={pointRef(plant.id, pt.name)} onchange={(v, join) => simPoint(pt.name, { follows: v, join })} />
          <FollowDelay point={pt} onchange={(patch) => simPoint(pt.name, patch)} />
        {/if}
      {/if}
      {#if pt.form !== "through"}
      <div class="section">Interlocks and expectations</div>
      {@const mine = (plant.interlocks ?? []).filter((il) => il.point === pt.name)}
      <!-- Its expectations, edited here (v0.6 E16): one about this input, or a never that names it; an interlock's own are its. -->
      {@const exps = editor.project.expectations.filter((x) => !x.interlock && (x.point === pointRef(plant.id, pt.name) || (x.kind === "never" && x.when.some((c) => c.ref === pointRef(plant.id, pt.name)))))}
      {#each mine as il (il.id)}
        <div class="interlock">
          <div class="line">
            <span class="never">{pt.name} never on while</span>
            {#if il.when.length > 1}
              <!-- Several conditions (v0.4.x T1): all of them together, or any one. -->
              <select class="state" value={il.join ?? "or"} aria-label="All of or any of" title="All of: only while every condition holds (an exception: '…and the override is off'). Any of: while any one does." onchange={(e) => editor.apply((p) => updateInterlock(p, plant.id, il.id, { join: e.currentTarget.value as "and" | "or" }))}>
                <option value="and">all of</option>
                <option value="or">any of</option>
              </select>
            {/if}
            <button class="x" title="Remove this interlock and its expectation" onclick={() => editor.apply((p) => deleteInterlock(p, plant.id, il.id))}>×</button>
          </div>
          {#each il.when as c, ci (ci)}
            <div class="line">
              <!-- The same searchable list as Follows (v0.8 E172), of the points an interlock can name. -->
              <ThingPicker list={list.filter((t) => t.ref !== `plant:${plant.id}:${il.point}` && tablePoints.some((x) => x.ref === t.ref))} value={c.ref} onchange={(ref) => editor.apply((p) => updateInterlock(p, plant.id, il.id, { at: ci, when: { ref, on: c.on } }))} />
              <select class="state" value={c.on ? "1" : "0"} aria-label="On or off" onchange={(e) => editor.apply((p) => updateInterlock(p, plant.id, il.id, { at: ci, when: { ref: c.ref, on: e.currentTarget.value === "1" } }))}>
                <option value="1">on</option>
                <option value="0">off</option>
              </select>
              {#if il.when.length > 1}<button class="x" title="Take this condition off" onclick={() => editor.apply((p) => removeInterlockCondition(p, plant.id, il.id, ci))}>×</button>{/if}
            </div>
          {/each}
          {#if il.when.length < MAX_CONDITIONS}
            <button class="link" onclick={() => addCondition(il.id, il.point)} title="Another condition: any of them, or all of them together">+ Condition</button>
          {/if}
        </div>
      {/each}
      {#each exps as x (x.id)}<ExpectationCard {editor} e={x} {list} {inputs} compact />{/each}
      {#if !mine.length && !exps.length}<p class="hint">None on this point.</p>{/if}
      <div class="actions">
        {#if interlockable(pt.form) && tablePoints.length > 1}
          <button onclick={newInterlock} title="This point is never on while a condition holds: a hardwired interlock, judged in Simulate as the panel is operated">+ Interlock</button>
        {/if}
        {#if canExpect(pt)}
          <button onclick={() => newExpectation(pt.name)} title={isInputForm(pt.form) ? "This input should be on (or off) when a condition holds: green or red in Simulate" : "This point is never on while something else is: judged in Simulate as the panel is operated"}>+ Expectation</button>
        {/if}
        <button onclick={() => (editor.open.expectations = true)} title="The whole panel's expectations, in plain words">Expectations…</button>
      </div>
      {/if}
      <div class="actions end"><button class="danger" onclick={removePoint}>Delete point</button></div>
    {:else if part === "plant" && plant}
      <!-- Its device first (v0.8 E292), its settings one row of boxes (E320) with one quiet line under it: its maker and part, where it's
           drawn, and *Go to device*. With none, *Devices →* opens the Devices window, and nothing says *Set on its device*
           (E279). -->
      {@const classed = PLANT_CLASSES.some((c) => c.letter === plant.prefix)}
      {@const other = otherPrefix === plant.id || (!!plant.prefix && !classed)}
      <div class="prow">
      <label>Device
        <select value={plantDev?.id ?? ""} class:unset={!plantDev} onchange={(e) => giveDevice(e.currentTarget.value)} title="The real device it is: given one with terminals, it takes them in order (E267)">
          <option value="">None yet</option>
          {#each offered as d (d.id)}<option value={d.id}>{d.name}</option>{/each}
        </select>
      </label>
      <label>Tag
        <input value={plant.tag} placeholder={plant.prefix ? `${plant.prefix}? (from where it's drawn, by Renumber)` : "? (pick a Prefix, or type a tag)"} onchange={(e) => editor.apply((p) => updatePlant(p, plant.id, { tag: e.currentTarget.value }))} />
      </label>
      <!-- Its class (v0.7 E28): the standard's letters, said in plant terms, or Other to type; no default. -->
      <label title="The letters its tag starts with when Renumber tags it from where it's drawn (B → B3-12)">Prefix
        <select
          value={other ? "other" : (plant.prefix ?? "")}
          class:unset={!plant.prefix && !other && !plant.tag}
          onchange={(e) => {
            const v = e.currentTarget.value;
            otherPrefix = v === "other" ? plant.id : "";
            if (v !== "other") editor.apply((p) => updatePlant(p, plant.id, { prefix: v }));
          }}
        >
          <option value="">{plant.tag ? "None" : "None: pick one or type a tag"}</option>
          {#each PLANT_CLASSES as c (c.letter)}<option value={c.letter}>{c.letter} · {c.label}</option>{/each}
          <option value="other">Other…</option>
        </select>
      </label>
      {#if other}
        <label>Its letters
          <input value={classed ? "" : (plant.prefix ?? "")} placeholder="e.g. SEF, AHU" onchange={(e) => editor.apply((p) => updatePlant(p, plant.id, { prefix: e.currentTarget.value }))} />
        </label>
      {/if}
      <label>System
        <select value={plant.system ?? ""} onchange={(e) => setPlant({ system: e.currentTarget.value })}>
          <option value="">No system</option>
          {#each systems as s (s)}<option value={s}>{s}</option>{/each}
        </select>
      </label>
      <label>Connects by
        <select value={plant.connects ?? "hardwired"} onchange={(e) => setPlant({ connects: e.currentTarget.value as PlantDesign["connects"] })}>
          {#each CONNECTS as c (c.value)}<option value={c.value}>{c.label}</option>{/each}
        </select>
      </label>
      {#if comms}
        <label>Protocol
          <ProtocolSelect value={plant.protocol ?? ""} onchange={(v) => setPlant({ protocol: v })} />
        </label>
        <label>Network
          <select value={plant.network ?? ""} onchange={(e) => setPlant({ network: e.currentTarget.value })} disabled={!editor.project.networks?.length}>
            <option value="">{editor.project.networks?.length ? "None" : "No networks yet"}</option>
            {#each editor.project.networks ?? [] as n (n.id)}<option value={n.id}>{n.name || "(unnamed)"}{n.protocol ? ` · ${n.protocol}` : ""}</option>{/each}
          </select>
        </label>
      {/if}
      <label title="A small picture in its view">Mark
        <select value={plant.mark ?? ""} onchange={(e) => setPlant({ mark: e.currentTarget.value as PlantDesign["mark"] })}>
          <option value="">None</option>
          {#each PLANT_MARKS as m (m.value)}<option value={m.value}>{m.label}</option>{/each}
        </select>
      </label>
      {#if plant.mark === "other"}
        <label title="One or two letters sit in a circle; three or four widen it into a lozenge">Its letters (up to {MARK_LETTERS})
          <input value={plant.markText ?? ""} maxlength={MARK_LETTERS} placeholder="e.g. T, RH, ΔP, CO2, IAQ" onchange={(e) => setPlant({ markText: e.currentTarget.value })} />
        </label>
      {/if}
      <!-- Its power (v0.8 E112): none, by others, or from the panel, its Power section the power points ticked. -->
      <label title="Where its power comes from: by others prints POWER BY OTHERS on its view; from the panel makes the points ticked below its Power section, drawn with its Controls or on a view of its own">Power
        <select value={plant.power ?? "none"} onchange={(e) => setPower(e.currentTarget.value as "none" | "others" | "panel")}>
          <option value="none">None</option>
          <option value="others">By others (POWER BY OTHERS on its view)</option>
          <option value="panel">From the panel</option>
        </select>
      </label>
      <label class="info" title="Printed under its box on the drawing">Information
        <textarea rows="1" value={plant.info ?? ""} placeholder="Model, rating, supply…" onchange={(e) => editor.apply((p) => updatePlant(p, plant.id, { info: e.currentTarget.value }))}></textarea>
      </label>
      <label class="tick" title="A power supply, UPS or battery: listed under Panel, drawn above the boundary with solid, numbered wiring, placed on the GA"><input type="checkbox" checked={plant.inPanel === true} onchange={(e) => setPlant({ inPanel: e.currentTarget.checked })} /> In the panel</label>
      </div>
      <p class="quiet">
        {#if plantDev}{[plantDev.maker, plantDev.part].filter(Boolean).join(" · ") || plantDev.name} ·{/if}
        {drawn.length ? `drawn on sheet ${drawn.join(", ")}` : "not drawn yet: To draw places it"} ·
        {#if plantDev}<button class="link" onclick={() => editor.goToDevice(plantDev.id)} title="The Devices window with its device picked, to edit it">Go to device</button>{:else}<button class="link" onclick={() => editor.openDevices([])} title="The Devices window: make a device there, then pick it here">Devices →</button>{/if}
      </p>
      {#if plantDev && plantDiffersFromDevice(plant, plantDev)}
        <!-- Its terminals changed on the plant since (v0.8 E267): one way only, the device's taken again, by hand (R48). -->
        <p class="setline differs">Its terminals differ from its device's. <button class="link" title="Overwrite its terminals with its device's, in order: wires and points stay on by place" onclick={() => {
          let took: TookTerminals | undefined;
          if (editor.apply((p) => (took = takeDeviceTerminals(p, plant.id))) && took) editor.flash(tookTerminalsText(took));
        }}>Take the device's</button></p>
      {/if}
      <!-- A tag Renumber gave it, held by the project's Lock numbering (v0.7 E27), can be let go. -->
      {#if editor.project.numberingLock && plant.tag && !plant.locked}
        <label class="tick" title="Kept on it until Lock numbering is turned off"><input type="checkbox" checked={plant.released === true} onchange={(e) => editor.apply((p) => updatePlant(p, plant.id, { released: e.currentTarget.checked }))} /> Released from Lock numbering (Renumber can change it)</label>
      {/if}
      <!-- Boxes that only matter with another show when that other is set (v0.8 E320): its Power points with Power from the panel. -->
      {#if plant.power === "panel"}
        {@const pts = powerPointsOf(plant)}
        <div class="powerpts">
          {#if !pts.length}
            <p class="hint">It has no Power input, Power output or Through point to tick: add one in its Terminals…, then tick it here.</p>
          {:else}
            {#each pts as pt (pt.name)}
              <label class="tick"><input type="checkbox" checked={plant.powerPoints?.includes(pt.name) ?? false} onchange={(e) => tickPower(pt.name, e.currentTarget.checked)} /> {pt.name} <span class="hint">· {formLabel(pt.form)} · {pt.pins.map((t) => terminalLabel(plant, t)).join(" ")}</span></label>
            {/each}
            {#if !plant.powerPoints?.length}<p class="hint">Nothing ticked: it has no Power section, and is drawn whole.</p>{:else}<p class="hint">The ticked points are its Power section, the rest its Controls: each drawn once, on a view showing both or one (its view's Shows).</p>{/if}
          {/if}
        </div>
      {/if}
      <!-- Its addresses (v0.7 E22), shown and not edited here: they're typed in the Network view. -->
      {@const addrs = deviceAddresses(editor.project, plant)}
      {#if addrs.length}
        <div class="addrs">
          {#each addrs as x (x.net.id)}
            <div><strong>{x.net.name}</strong>: {x.fields.length ? x.fields.map((f) => `${f.label} ${f.value}`).join(" · ") : "no address yet"}</div>
          {/each}
          <button class="link" onclick={() => { editor.designView = "network"; editor.networkPick = addrs[0]!.net.id; }}>Network →</button>
        </div>
      {/if}
    {:else if part === "system" && pick.system}
      {@const name = pick.system}
      <label>Name
        <input
          value={name}
          onchange={(e) => {
            const to = e.currentTarget.value.trim();
            if (editor.apply((p) => renameSystem(p, name, to))) editor.designPick = { plant: [], system: to };
          }}
        />
      </label>
      <div class="actions">
        <button onclick={() => editor.apply((p) => moveSystem(p, name, -1))} disabled={systems.indexOf(name) <= 0}>Move up</button>
        <button onclick={() => editor.apply((p) => moveSystem(p, name, 1))} disabled={systems.indexOf(name) >= systems.length - 1}>Move down</button>
        <button class="danger" title="Its plant stays, with no system" onclick={() => {
          editor.apply((p) => deleteSystem(p, name));
          editor.designPick = { plant: [] };
        }}>Delete system</button>
      </div>
    {/if}
  </div>
  <datalist id="ferrule-supplies">{#each SUPPLY_CHOICES as s (s)}<option value={s}></option>{/each}</datalist>
</div>

<style>
  /* In place (v0.8 E292): the fields laid out across the page, a box a cell; anything longer, a whole row. */
  .body {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(190px, 1fr));
    gap: 8px 14px;
    align-items: end;
  }
  .body > * {
    grid-column: 1 / -1;
  }
  .body > label:not(.tick):not(.wide) {
    grid-column: auto;
  }
  .body > .pair {
    display: contents;
  }
  /* A plant's settings, one row of boxes (v0.8 E320), wrapping only where the page is narrow; its device's line under it. */
  .prow {
    display: flex;
    flex-wrap: wrap;
    gap: 8px 12px;
    align-items: flex-end;
  }
  .prow > label:not(.tick) {
    flex: 1 1 140px;
    min-width: 120px;
    max-width: 240px;
  }
  .prow > label.info {
    flex: 2 1 200px;
    max-width: 360px;
  }
  .prow > label.tick {
    flex: none;
    padding-bottom: 4px;
  }
  /* Which terminal each of its roles is on (v0.8 E292): picked in the point's strip, its own layout. */
  .pterms {
    max-width: 640px;
  }
  .quiet {
    margin: 0;
    font-size: 12px;
    color: var(--text-3);
  }
  /* A plant whose terminals differ from its device's (v0.8 E267). */
  .setline.differs {
    color: var(--warn);
  }
  .setline {
    margin: 4px 0 2px;
    font-size: 11px;
    color: var(--text-3);
  }
  .addrs {
    font-size: 12px;
    color: var(--text-2);
    display: flex;
    flex-direction: column;
    gap: 2px;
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
  textarea {
    font: inherit;
    font-size: 13px;
    resize: vertical;
  }
  .mono {
    font-family: ui-monospace, Consolas, monospace;
  }
  .section {
    margin-top: 6px;
    font-size: 12px;
    color: var(--text-2);
    border-top: 1px solid var(--line);
    padding-top: 8px;
  }
  .point {
    border: 1px solid var(--line);
    border-radius: 5px;
    padding: 6px;
    display: flex;
    flex-direction: column;
    gap: 4px;
  }
  .point.picked {
    border-color: var(--accent);
    background: var(--raised);
  }
  .line {
    display: flex;
    gap: 4px;
    align-items: center;
  }
  .pname {
    font-weight: 600;
  }
  .x {
    border: none;
    background: none;
    color: var(--error);
    padding: 0 4px;
  }
  .pins {
    font-size: 11px;
    color: var(--text-3);
  }
  .interlock {
    border: 1px solid var(--line);
    border-radius: 5px;
    padding: 6px;
    display: flex;
    flex-direction: column;
    gap: 4px;
  }
  .never {
    font-size: 12px;
    color: var(--text-2);
    white-space: nowrap;
  }
  .state {
    flex: none !important;
    width: 5em;
  }
  .wired {
    font-size: 12px;
    color: var(--text-3);
    display: flex;
    gap: 6px;
    align-items: center;
    flex-wrap: wrap;
  }
  .wired.direct,
  .wired.via,
  .wired.confirmed {
    color: var(--good);
  }
  .wired.review {
    color: var(--warn);
  }
  .wired button {
    font-size: 12px;
    padding: 1px 6px;
  }
  .actions {
    display: flex;
    gap: 6px;
    flex-wrap: wrap;
    margin-top: 6px;
  }
  .hint {
    font-size: 12px;
    color: var(--text-3);
  }
  .pair {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 6px;
  }
  .formhint {
    margin: -4px 0 0;
    display: flex;
    flex-direction: column;
    gap: 1px;
  }

  .unsetnote,
  select.unset {
    color: var(--error);
  }
  .actions.end {
    border-top: 1px solid var(--line);
    padding-top: 8px;
  }
  .powerpts {
    display: flex;
    flex-direction: column;
    gap: 2px;
    margin: -2px 0 2px 8px;
  }
</style>
