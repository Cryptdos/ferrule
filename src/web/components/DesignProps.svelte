<script lang="ts">
  import { deviceAddresses } from "../../core/addresses";
  /**
   * Design's Properties (design-v0.4 §2, v0.5 A69): the one thing picked and
   * nothing else. A plant row's tag or description picks the plant; from its
   * point's name across picks the point, which is the one place a point is
   * edited. Every field saves when you leave it.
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
    type PlantDesign,
    type PointDesign,
  } from "../../core/design";
  import { CONNECTS, FORM_GROUPS, GOES_TO, MARK_LETTERS, PLANT_CLASSES, PLANT_MARKS, POINT_FORMS, type PointForm } from "../../core/model";
  import { deletePlant, plantDiffersFromDevice, plantLabel, setExpectation, takeDeviceTerminals, tookTerminalsText, updatePlant, type TookTerminals } from "../../core/ops";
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

  let { editor }: { editor: Editor } = $props();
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
  function removePlant() {
    const list = many;
    const where = list.length === 1 && drawn.length ? ` It's drawn on sheet ${drawn.join(", ")}: its views go too.` : "";
    if (!confirm(`Delete ${list.map(plantLabel).join(", ")}?${where}`)) return;
    editor.apply((p) => list.forEach((it) => deletePlant(p, it.id)));
    editor.designPick = { plant: [] };
  }

  function moveTo(system: string) {
    const ids = many.map((p) => p.id);
    editor.apply((p) => ids.forEach((id) => setPlantDesign(p, id, { system })));
  }
</script>

<div class="dprops">
  <div class="head"><span class="title">Properties</span></div>
  <div class="body">
    {#if plant && point}
      {@const pt = point}
      {@const t = pointType(pt.form)}
      <div class="who">
        <strong>{pt.name}</strong>
        <span class="hint">Point of {plantLabel(plant)}</span>
      </div>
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
        <p class="hint">What it {pt.form === "supply-io" ? "takes, draws and gives" : out ? "gives, and its rating," : "takes and draws"} {pdev ? `are its device's, ${pdev.name}` : "come from its device: it has none yet"}. Set on its device. <button class="link" onclick={() => (pdev ? editor.goToDevice(pdev.id) : editor.showDevice(`plant:${plant.id}`))}>Edit in Devices →</button></p>
      {/if}
      <PointTerminals {editor} item={plant} point={pt} />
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
    {:else if plant}
      <div class="who">
        <strong>{plantLabel(plant)}</strong>
        <span class="hint">Plant{plant.system ? ` · ${plant.system}` : ""}{drawn.length ? ` · drawn on sheet ${drawn.join(", ")}` : " · not drawn yet"}</span>
      </div>
      <label>Tag
        <input value={plant.tag} placeholder={plant.prefix ? `${plant.prefix}? (from where it's drawn, by Renumber)` : "? (pick a Prefix, or type a tag)"} onchange={(e) => editor.apply((p) => updatePlant(p, plant.id, { tag: e.currentTarget.value }))} />
      </label>
      <!-- A tag Renumber gave it, held by the project's Lock numbering (v0.7 E27), can be let go. -->
      {#if editor.project.numberingLock && plant.tag && !plant.locked}
        <label class="tick" title="Kept on it until Lock numbering is turned off"><input type="checkbox" checked={plant.released === true} onchange={(e) => editor.apply((p) => updatePlant(p, plant.id, { released: e.currentTarget.checked }))} /> Released from Lock numbering (Renumber can change it)</label>
      {/if}
      <label>Description
        <input value={plant.description} onchange={(e) => editor.apply((p) => updatePlant(p, plant.id, { description: e.currentTarget.value }))} />
      </label>
      <!-- Its class (v0.7 E28): the standard's letters, said in plant terms, or Other to type; no default. -->
      {@const classed = PLANT_CLASSES.some((c) => c.letter === plant.prefix)}
      {@const other = otherPrefix === plant.id || (!!plant.prefix && !classed)}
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
      <label>Mark (a small picture in its view)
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
      <label>Information (under its box on the drawing)
        <textarea rows="2" value={plant.info ?? ""} placeholder="Model, rating, supply…" onchange={(e) => editor.apply((p) => updatePlant(p, plant.id, { info: e.currentTarget.value }))}></textarea>
      </label>
      <label class="tick" title="A power supply, UPS or battery: listed under Panel, drawn above the boundary with solid, numbered wiring, placed on the GA"><input type="checkbox" checked={plant.inPanel === true} onchange={(e) => setPlant({ inPanel: e.currentTarget.checked })} /> In the panel (a power supply, UPS or battery: not field plant)</label>
      <!-- Its power (v0.8 E112): none, by others, or from the panel, its Power section the power points ticked. -->
      <label title="Where its power comes from: by others prints POWER BY OTHERS on its view; from the panel makes the points ticked below its Power section, drawn with its Controls or on a view of its own">Power
        <select value={plant.power ?? "none"} onchange={(e) => setPower(e.currentTarget.value as "none" | "others" | "panel")}>
          <option value="none">None</option>
          <option value="others">By others (POWER BY OTHERS on its view)</option>
          <option value="panel">From the panel</option>
        </select>
      </label>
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
      {@const dev = plant.device ? editor.project.devices?.find((d) => d.id === plant.device) : undefined}
      <div class="devline"><span>Device</span><span class:none={!dev}>{dev ? dev.name : "None yet"}</span><button class="link" onclick={() => editor.showDevice(`plant:${plant.id}`)} title="Its row in the Devices view, where its device is picked">Devices →</button>{#if dev}<button class="link" onclick={() => editor.goToDevice(dev.id)} title="Devices… on the Project tab with this device picked, to edit it">Go to device</button>{/if}</div>
      {#if dev && plantDiffersFromDevice(plant, dev)}
        <!-- Its terminals changed on the plant since (v0.8 E267): one way only, the device's taken again, by hand (R48). -->
        <p class="setline differs">Its terminals differ from its device's. <button class="link" title="Overwrite its terminals with its device's, in order: wires and points stay on by place" onclick={() => {
          let took: TookTerminals | undefined;
          if (editor.apply((p) => (took = takeDeviceTerminals(p, plant.id))) && took) editor.flash(tookTerminalsText(took));
        }}>Take the device's</button></p>
      {/if}
      <!-- Its maker and model print under its description on its view; *Generic* with no device, or a device with neither (v0.8 E247). -->
      <!-- Its device's details, read only here (v0.8 E161): greyed, under one line saying where they're edited. -->
      <p class="setline">Set on its device. <button class="link" onclick={() => (dev ? editor.goToDevice(dev.id) : editor.showDevice(`plant:${plant.id}`))} title={dev ? "The Devices window, with its device picked to edit" : "Its row in the Devices view, where a device is picked for it"}>Edit in Devices →</button></p>
      <div class="grid2 maker greyed">
        <label>Maker <input value={dev?.maker ?? ""} disabled placeholder={dev ? "" : "From its device"} title="Its device's maker: edited in Devices" /></label>
        <label>Model <input value={dev?.part ?? ""} disabled placeholder={dev ? "" : "From its device"} title="Its device's part number: edited in Devices" /></label>
      </div>
      <div class="actions">
        <button onclick={() => editor.openTerminals(plant.id)} title="Its terminals, and the points they make">Terminals…</button>
        <button onclick={() => (editor.open.designDuplicate = true)}>Duplicate ×n…</button>
        <button onclick={() => (editor.open.designTemplates = true)}>Save as template…</button>
      </div>
      <div class="actions end"><button class="danger" onclick={removePlant}>Delete plant</button></div>
    {:else if many.length > 1}
      <div class="who"><strong>{many.length} plant picked</strong><span class="hint">{many.map(plantLabel).join(", ")}</span></div>
      <label>Move to system
        <select value="" onchange={(e) => moveTo(e.currentTarget.value)}>
          <option value="" disabled>Choose…</option>
          <option value="">No system</option>
          {#each systems as s (s)}<option value={s}>{s}</option>{/each}
        </select>
      </label>
      <div class="actions"><button onclick={() => (editor.open.designDuplicate = true)}>Duplicate ×n…</button><button onclick={() => (editor.open.designTemplates = true)}>Save as template…</button><button class="danger" onclick={removePlant}>Delete</button></div>
    {:else if pick.system}
      {@const name = pick.system}
      <div class="who"><strong>{name}</strong><span class="hint">System · {editor.project.plant.filter((p) => !p.module && p.system === name).length} plant</span></div>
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
    {:else}
      <p class="hint">Pick a row to see it here. A system is a name that groups plant; plant is a row with its points. Nothing is drawn in Design: Draft draws what's listed here.</p>
    {/if}
  </div>
  <datalist id="ferrule-supplies">{#each SUPPLY_CHOICES as s (s)}<option value={s}></option>{/each}</datalist>
</div>

<style>
  /* A plant whose terminals differ from its device's (v0.8 E267). */
  .setline.differs {
    color: var(--warn);
  }
  .setline {
    margin: 4px 0 2px;
    font-size: 11px;
    color: var(--text-3);
  }
  /* Its maker and model, from its device (v0.8 E139): greyed while it's Generic. */
  .maker {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 6px;
  }
  .maker.greyed {
    opacity: 0.45;
  }
  .maker label,
  .maker input {
    min-width: 0;
    width: 100%;
    box-sizing: border-box;
  }
  .addrs {
    font-size: 12px;
    color: var(--text-2);
    display: flex;
    flex-direction: column;
    gap: 2px;
  }
  .dprops {
    display: flex;
    flex-direction: column;
    min-height: 0;
    height: 100%;
    background: var(--panel);
    border: 1px solid var(--line);
    border-radius: 6px;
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
    overflow: auto;
    padding: 10px 12px;
    display: flex;
    flex-direction: column;
    gap: 8px;
  }
  .who {
    display: flex;
    flex-direction: column;
  }
  .who strong {
    font-size: 16px;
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
  .line input,
  .line select {
    flex: 1;
    min-width: 0;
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
  .devline {
    display: flex;
    gap: 8px;
    align-items: baseline;
    font-size: 12px;
    color: var(--text-2);
  }
  .devline .none {
    color: var(--error);
  }
</style>
