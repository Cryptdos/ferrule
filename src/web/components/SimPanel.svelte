<script lang="ts">
  import { isMaster } from "../../core/xref";
  import { describeExpectation, elementName, formLabel, isInputForm, parsePointRef, pointRef, things } from "../../core/points";
  import type { Element } from "../../core/model";
  import { plantLabel } from "../../core/model";
  import type { Editor } from "../editor.svelte";
  import type { Simulator } from "../sim.svelte";
  import { deviceOver, highestPole, loadText, overRating, overText, phaseText } from "../../core/supplyload";
  import { ampsRating } from "../../core/devices";
  import { unsupplied } from "../../core/sim";

  let { editor, sim, onexpectations }: { editor: Editor; sim: Simulator; onexpectations?: () => void } = $props();

  const all = $derived(editor.project.pages.flatMap((pg) => pg.elements.map((el) => ({ el, page: pg }))));
  const byId = $derived(new Map(all.map((x) => [x.el.id, x])));
  /** A part reads its label, then its tag in brackets (v0.6 E15). */
  const name = (el: Element) => elementName(editor.project, el);
  const loads = $derived(all.filter(({ el }) => isMaster(el) || el.symbol === "lamp"));
  /** A point (plant:<id>:<point>) lives on its device's first view that shows one of its pins. */
  const viewOf = (ref: string) => {
    const m = parsePointRef(ref);
    if (!m) return undefined;
    const item = editor.project.plant.find((p) => p.id === m.plant);
    const pins = item?.points?.find((p) => p.name === m.point)?.pins ?? [];
    const views = all.filter(({ el }) => el.symbol === "plant-view" && el.params.plant === m.plant);
    return views.find(({ el }) => String(el.params.show ?? "").split(",").some((t) => pins.includes(t))) ?? views[0];
  };
  const s = $derived(sim.state);
  const on = (id: string) => !!s.energised[id] || !!s.lamps[id];
  const list = $derived(things(editor.project));
  const exps = $derived(editor.project.expectations);
  const judged = $derived.by(() => {
    void s;
    return sim.judged(exps);
  });
  /** Every device's points with their live state; red inputs first. */
  const devices = $derived.by(() => {
    void s;
    const rank = (c: string | null) => (c === "bad" ? 0 : c === "wait" ? 1 : 2);
    return editor.project.plant
      .filter((item) => item.points?.length)
      .map((item) => {
        const points = (item.points ?? []).map((pt) => {
          const ref = pointRef(item.id, pt.name);
          const colour = isInputForm(pt.form) ? sim.inputColour(ref, exps, judged) : null;
          return { pt, ref, colour, on: sim.isOn(ref), clicked: sim.isInput(ref) };
        });
        points.sort((a, b) => rank(a.colour) - rank(b.colour));
        return { item, points, worst: Math.min(...points.map((p) => rank(p.colour))) };
      })
      .sort((a, b) => a.worst - b.worst);
  });
  /** Each supply's load (v0.4.x M12): live and max (v0.8 E103), amber over its rating. */
  const loadsOn = $derived(sim.loads);
  /** Over a rating (v0.8 E107): a warning each, amber, above the lists; red is kept for faults. */
  const warnings = $derived.by(() => {
    const out: { id: string; text: string }[] = [];
    if (!loadsOn) return out;
    for (const x of loadsOn.supplies) {
      const fig = (va: number) => loadText(va, editor.simUnit, x.volts, !!x.phases);
      const t = overText(x.name, overRating(x), fig(x.liveVa ?? 0), fig(x.worstVa), fig(x.ratingVa ?? 0));
      if (t) out.push({ id: x.id, text: t });
    }
    for (const d of loadsOn.devices) {
      const amps = (a: number) => (Number.isNaN(a) ? "-- A" : `${a >= 10 ? a.toFixed(1) : a.toFixed(2)} A`);
      const t = overText(d.name, deviceOver(d), amps(highestPole(d.poles.live)), amps(highestPole(d.poles.worst)), ampsRating(d.ratedA ?? 0));
      if (t) out.push({ id: d.id, text: t });
    }
    return out;
  });
  const supplyAt = (id: string) => byId.get(id) ?? viewOf(id);
  const neverBroken = $derived(exps.filter((e) => e.kind === "never" && judged.get(e.id) === "bad"));
</script>

<div class="sim">
  <div class="clock">
    <strong>{s.t.toFixed(1)} s</strong>
    <button onclick={() => (sim.running = !sim.running)}>{sim.running ? "Pause" : "Run"}</button>
    <select bind:value={sim.speed} title="Clock speed">
      <option value={1}>1×</option>
      <option value={10}>10×</option>
      <option value={60}>60×</option>
    </select>
    <button onclick={() => sim.waitForTimer()} title="Jump to when the next timer finishes">Next timer</button>
    <button onclick={() => sim.reset()}>Reset</button>
  </div>
  {#if unsupplied(sim.circuit)}<div class="fault">Nothing supplies this project: draw an Incoming supply.</div>{/if}
  {#if s.short}<div class="fault">Short circuit: the supply is shorted to 0V through closed contacts.</div>{/if}
  {#if s.unstable}<div class="fault">The circuit doesn't settle: relays chatter.</div>{/if}
  {#each neverBroken as e (e.id)}<div class="fault">{describeExpectation(editor.project, e, list)}: it's happened.</div>{/each}
  {#each warnings as w (w.id)}<button class="warning" onclick={() => editor.goTo(w.id)}>Warning: {w.text}</button>{/each}
  <p class="hint">
    Click switches, selectors and plant outputs on the drawing (outlined in orange). A push button is held while the mouse is
    down (Shift+click holds it until clicked again). Click a coil or timer to flag it by hand: its contacts go over, its coil
    unpowered (Shift+click puts a timer over at once). Click a fuse, or a fused or knife terminal, to open it. Plant inputs turn green when they see what's expected, red when they
    don't. Double-click a contact or link end to follow it; a coil's contact table goes to each of its contacts.
  </p>

  {#if loadsOn}
    <div class="sub">
      Supplies <span class="where">live / max</span>
      <!-- Every load figure in the unit picked, on the sheet and here (v0.8 E103): the viewer's setting. -->
      <span class="units" role="group" aria-label="Amps / VA">
        <button class:on={editor.simUnit === "A"} onclick={() => (editor.simUnit = "A")}>Amps</button><button class:on={editor.simUnit === "VA"} onclick={() => (editor.simUnit = "VA")}>VA</button>
      </span>
    </div>
    {#each loadsOn.supplies as x (x.id)}
      {@const at = supplyAt(x.id)}
      {@const over = overRating(x)}
      {@const fig = (va: number) => loadText(va, editor.simUnit, x.volts, !!x.phases)}
      <div class="row">
        <button class="go" onclick={() => at && editor.goTo(at.el.id)} title={x.ratingVa ? `Rated ${x.ratingVa} VA` : "No rating set"}>{x.name}</button>
        <span class="load" class:over={over.live}>{fig(x.liveVa ?? 0)}</span>
        <span class="where">/</span>
        <span class="load" class:over={over.max}>{fig(x.worstVa)}</span>
        {#if x.ratingVa}<span class="where">of {fig(x.ratingVa)}</span>{/if}
      </div>
      {#if x.phases}
        <!-- A three-phase supply: what each line carries (v0.8 E101). -->
        {#each ["L1", "L2", "L3"] as ln, i (ln)}
          <div class="row phase">
            <span class="where">{ln}</span>
            <span class="load">{phaseText(x.phases.live?.[i] ?? 0, editor.simUnit, x.volts)}</span>
            <span class="where">/</span>
            <span class="load">{phaseText(x.phases.worst[i] ?? 0, editor.simUnit, x.volts)}</span>
          </div>
        {/each}
      {/if}
    {/each}
    {#if loadsOn.devices.length}
      <!-- The load through each protective or switching device (v0.8 E107): live and max, against its rating. -->
      <div class="sub">Protective devices <span class="where">live / max</span></div>
      {#each loadsOn.devices as d (d.id)}
        {@const over = deviceOver(d)}
        {@const a = (x: number) => (Number.isNaN(x) ? "-- A" : x >= 10 ? `${x.toFixed(1)} A` : `${x.toFixed(2)} A`)}
        {@const fig = (va: number, amps: number) => (editor.simUnit === "VA" ? loadText(va, "VA") : d.three ? loadText(va, "A", d.volts, true) : a(amps))}
        <div class="row">
          <button class="go" onclick={() => editor.goTo(d.id)} title={d.fusedTerminal ? "A fused terminal: its load shown, never read against a rating" : d.ratedA ? `Rated ${ampsRating(d.ratedA)}` : "No rated current set"}>{d.name}</button>
          <span class="load" class:over={over.live}>{fig(d.liveVa ?? 0, highestPole(d.poles.live))}</span>
          <span class="where">/</span>
          <span class="load" class:over={over.max}>{fig(d.worstVa, highestPole(d.poles.worst))}</span>
          {#if d.ratedA}<span class="where">of {ampsRating(d.ratedA)}</span>{/if}
        </div>
        {#if d.three}
          <!-- Three phase: what each pole carries (v0.8 E101), read against its rating. -->
          {#each d.poles.worst as w, i (i)}
            <div class="row phase">
              <span class="where">{i + 1}</span>
              <span class="load">{phaseText(d.poles.live?.[i] ?? 0, editor.simUnit, d.volts)}</span>
              <span class="where">/</span>
              <span class="load">{phaseText(w, editor.simUnit, d.volts)}</span>
            </div>
          {/each}
        {/if}
      {/each}
    {/if}
    {#if loadsOn.undrawn}<p class="hint">{loadsOn.undrawn} load{loadsOn.undrawn === 1 ? " has" : "s have"} no device, or a device with no draw, so count{loadsOn.undrawn === 1 ? "s" : ""} as nothing.</p>{/if}
  {/if}

  {#if devices.length}
    <div class="sub">Plant points</div>
    {#each devices as d (d.item.id)}
      <!-- A device reads its description, then its tag in brackets (v0.6 E15). -->
      <div class="dev">{#if d.item.description.trim()}{d.item.description} <span class="where">({plantLabel(d.item)})</span>{:else}{plantLabel(d.item)}{/if}</div>
      {#each d.points as p (p.ref)}
        {@const v = viewOf(p.ref)}
        <div class="row">
          <span class="box" class:on={p.on} class:ok={p.colour === "ok"} class:bad={p.colour === "bad"} class:wait={p.colour === "wait"}></span>
          <button class="go" onclick={() => v && editor.goTo(v.el.id)} title={formLabel(p.pt.form)}>{p.pt.name}</button>
          <span class="where">{formLabel(p.pt.form)}</span>
          {#if p.clicked}
            <button class="op" class:on={sim.value(p.ref) === 1} onclick={() => sim.operate(p.ref)}>{sim.value(p.ref) ? "On" : "Off"}</button>
          {/if}
        </div>
      {/each}
    {/each}
  {/if}

  <div class="sub">Inputs</div>
  {#each sim.circuit.inputs.filter((i) => byId.has(i.el)) as i (i.el)}
    {@const x = byId.get(i.el)!}
    <div class="row">
      <button class="go" onclick={() => editor.goTo(x.el.id)} title="Show on the drawing">{name(x.el)}</button>
      <span class="where"></span>
      {#if i.kind === "press"}
        <button
          class="op"
          class:on={sim.value(i.el) === 1}
          title="Held while the mouse button is down; Shift+click to hold it on"
          onpointerdown={(e) => sim.hold(i.el, e.shiftKey ? sim.value(i.el) !== 1 : true)}
          onpointerup={(e) => !e.shiftKey && sim.hold(i.el, false)}
          onpointerleave={(e) => e.buttons && !e.shiftKey && sim.hold(i.el, false)}
        >
          {sim.value(i.el) === 1 ? "Held" : "Press"}
        </button>
      {:else}
        <button class="op" class:on={sim.value(i.el) === 1} onclick={() => sim.operate(i.el)}>
          {i.kind === "select" ? (i.positions?.[sim.value(i.el)] ?? `Pos ${sim.value(i.el) + 1}`) : sim.value(i.el) ? "On" : "Off"}
        </button>
      {/if}
    </div>
  {/each}

  <div class="sub">Coils and lamps</div>
  {#each loads as { el } (el.id)}
    {@const timer = sim.circuit.timers.get(el.id)}
    {@const since = s.since[el.id]}
    <div class="row">
      <span class="dot" class:on={on(el.id)}></span>
      <button class="go" onclick={() => editor.goTo(el.id)}>{name(el)}</button>
      <span class="where">
        {#if timer && since !== undefined}{Math.max(0, timer.delay - (s.t - since)).toFixed(1)} s{/if}
        {#if timer && s.timed[el.id]}timed out{/if}
        <!-- Flagged by hand (v0.8 E22). -->
        {#if s.flags[el.id] === "now"}flagged at once{:else if s.flags[el.id]}flagged{/if}
      </span>
    </div>
  {/each}

  <div class="sub">Expectations</div>
  <p class="hint">What the drawing should do, judged as you operate it: green when it holds, red when it doesn't.</p>
  {#each exps as e (e.id)}
    {@const j = judged.get(e.id)}
    <div class="row rule">
      <span class="box" class:ok={j === "ok"} class:bad={j === "bad"} class:wait={j === "wait"}></span>
      <span>{describeExpectation(editor.project, e, list)}</span>
    </div>
  {/each}
  {#if onexpectations}<button class="small" onclick={onexpectations}>Expectations…</button>{/if}
</div>

<style>
  .sim {
    padding: 10px 12px;
    display: flex;
    flex-direction: column;
    gap: 6px;
    font-size: 13px;
  }
  .clock {
    display: flex;
    gap: 4px;
    align-items: center;
    flex-wrap: wrap;
  }
  .clock strong {
    min-width: 4.5em;
  }
  .sub {
    font-weight: 600;
    font-size: 12px;
    margin-top: 8px;
    color: #334;
  }
  .row {
    display: flex;
    align-items: center;
    gap: 6px;
  }
  .go {
    border: none;
    background: none;
    padding: 0;
    text-align: left;
    flex: 1;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    font-size: 12px;
  }
  .where {
    font-size: 11px;
    color: #778;
    white-space: nowrap;
  }
  .op {
    min-width: 54px;
    font-size: 12px;
    padding: 1px 6px;
  }
  .op.on {
    background: #e3f5e6;
    border-color: #1a8f3a;
  }
  .dot {
    width: 10px;
    height: 10px;
    border-radius: 50%;
    border: 1px solid #889;
    flex: none;
  }
  .box {
    width: 10px;
    height: 10px;
    border: 1px solid #889;
    flex: none;
  }
  /* On in blue, as the point's box on the drawing (v0.6 E17). */
  .box.on {
    background: #cfe0f7;
    border-color: #1565c0;
  }
  .box.ok {
    border-color: #1a8f3a;
    background: #bfe6c8;
  }
  .box.ok.on {
    background: #1a8f3a;
  }
  .box.bad {
    border-color: #c62828;
    background: #f5c2c2;
  }
  .box.bad.on {
    background: #c62828;
  }
  .box.wait {
    border-style: dashed;
  }
  .dev {
    font-size: 12px;
    font-weight: 600;
    margin-top: 2px;
  }
  .dot.on {
    background: #1a8f3a;
    border-color: #1a8f3a;
  }
  .fault,
  .bad {
    background: #fdecec;
    border: 1px solid #e3a5a5;
    padding: 6px 8px;
    border-radius: 4px;
    font-size: 12px;
  }
  .ok {
    color: #1a6f2e;
  }
  .add {
    display: flex;
    flex-direction: column;
    gap: 4px;
  }
  .hint {
    font-size: 12px;
    color: #667;
    margin: 0;
  }
  button.small {
    font-size: 11px;
    padding: 1px 6px;
  }
  .rule {
    font-size: 12px;
    align-items: flex-start;
  }
  .rule .box {
    margin-top: 2px;
  }
  .load {
    font-variant-numeric: tabular-nums;
    font-size: 12px;
  }
  .warning {
    display: block;
    width: 100%;
    text-align: left;
    color: #8a5200;
    background: #fff4e0;
    border: 1px solid #f0c27a;
    border-radius: 4px;
    padding: 3px 6px;
    margin: 2px 0;
    font-size: 12px;
  }
  /* Over a rating is a warning, amber; red is kept for faults (v0.8 E107's rule). */
  .load.over {
    color: #b36b00;
    font-weight: 600;
  }
  .row.phase {
    padding-left: 12px;
  }
  .units {
    margin-left: auto;
    display: inline-flex;
  }
  .units button {
    font-size: 11px;
    padding: 0 6px;
  }
  .units button.on {
    background: var(--accent, #2563eb);
    color: #fff;
  }
</style>
