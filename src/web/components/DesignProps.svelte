<script lang="ts">
  /**
   * What's picked in Equipment, edited in place (v0.8 E292; once Design's Properties, design-v0.4 §2, v0.5 A69):
   * `part` says which. *interlocks* and *expectations*: a point's, its fly-out's two sections beside *Set up*
   * (v0.8 E346; its set-up is `PointSetUp`'s steps). *system*: a system's name and order. A plant's own are
   * `PlantSetUp`'s steps (v0.8 E348). Every field saves when you leave it.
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
  import { FORM_GROUPS, GOES_TO, POINT_FORMS, type PointForm } from "../../core/model";
  import { setExpectation } from "../../core/ops";
  import { deviceRows, deviceSuits } from "../../core/devicerows";
  import { formLabel, isInputForm, isOutputForm, pointName, pointRef, things } from "../../core/points";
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

  let { editor, part }: { editor: Editor; part: "interlocks" | "expectations" | "system" } = $props();
  const pick = $derived(editor.designPick);
  const plant = $derived(pick.plant.length === 1 ? editor.project.plant.find((p) => p.id === pick.plant[0]) : undefined);
  /** The point picked, when a point row was picked rather than its plant's tag or description. */
  const point = $derived(plant && pick.point ? plant.points?.find((q) => q.name === pick.point) : undefined);
  const list = $derived(things(editor.project));
  const systems = $derived(editor.project.systems ?? []);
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

</script>

<div class="dprops">
  <div class="body">
    {#if part === "interlocks" && plant && point}
      {@const pt = point}
      <!-- Its interlocks (v0.8 E346: the point's fly-out's *Interlocks* section; E347 makes them steps). -->
      {@const mine = (plant.interlocks ?? []).filter((il) => il.point === pt.name)}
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
      {#if !mine.length}<p class="hint">None on this point.</p>{/if}
      <div class="actions">
        {#if interlockable(pt.form) && tablePoints.length > 1}
          <button onclick={newInterlock} title="This point is never on while a condition holds: a hardwired interlock, judged in Simulate as the panel is operated">+ Interlock</button>
        {:else}<p class="hint">{interlockable(pt.form) ? "No other point to name yet." : "It can't be on or off, so it can't be interlocked."}</p>{/if}
      </div>
    {:else if part === "expectations" && plant && point}
      {@const pt = point}
      <!-- Its expectations (v0.6 E16; v0.8 E346: the fly-out's *Expectations* section): one about this input, or a never that names it; an interlock's own are its. -->
      {@const exps = editor.project.expectations.filter((x) => !x.interlock && (x.point === pointRef(plant.id, pt.name) || (x.kind === "never" && x.when.some((c) => c.ref === pointRef(plant.id, pt.name)))))}
      {#each exps as x (x.id)}<ExpectationCard {editor} e={x} {list} {inputs} compact />{/each}
      {#if !exps.length}<p class="hint">None on this point.</p>{/if}
      <div class="actions">
        {#if canExpect(pt)}
          <button onclick={() => newExpectation(pt.name)} title={isInputForm(pt.form) ? "This input should be on (or off) when a condition holds: green or red in Simulate" : "This point is never on while something else is: judged in Simulate as the panel is operated"}>+ Expectation</button>
        {/if}
        <button onclick={() => (editor.open.expectations = true)} title="The whole panel's expectations, in plain words">Expectations…</button>
      </div>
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
  label {
    display: flex;
    flex-direction: column;
    gap: 2px;
    font-size: 12px;
    color: var(--text-2);
  }
  .line {
    display: flex;
    gap: 4px;
    align-items: center;
  }
  .x {
    border: none;
    background: none;
    color: var(--error);
    padding: 0 4px;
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

</style>
