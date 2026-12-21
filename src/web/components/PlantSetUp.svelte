<script lang="ts">
  import MarkTile from "./MarkTile.svelte";
  /**
   * A plant's set-up as steps (v0.8 E348, after E346's point), in its *Set up* fly-out and *New plant*'s: *Device*, *Tag*,
   * *System*, *Connects by*, *Protocol* and *Network* (with comms), *Mark*, *Power*, *Information*; its description
   * above them. One step open at a time; an answered one folded to its line with *Change*. Every field saves as it's
   * set (they're DE-12's, nothing new is held). On a new plant (`fresh`), a choice that has a default (*Hardwired*, *None*)
   * counts as answered only once it's picked; on a plant already set up, its defaults are answers.
   */
  import { notDrawn, setPlantDesign, type PlantDesign } from "../../core/design";
  import { CONNECTS, MARK_LETTERS, PLANT_CLASSES, PLANT_MARKS, type PlantItem } from "../../core/model";
  import { plantDiffersFromDevice, plantLabel, setDevices, takeDeviceTerminals, tookTerminalsText, updatePlant, type TookTerminals } from "../../core/ops";
  import { deviceRows, deviceSuits } from "../../core/devicerows";
  import { powerPointsOf } from "../../core/modules";
  import { formLabel } from "../../core/points";
  import { terminalLabel } from "../../core/terminals";
  import { deviceAddresses } from "../../core/addresses";
  import { familyOf, freeTag, tagFamilies, tagTaken } from "../tagfamilies";
  import type { Editor } from "../editor.svelte";
  import { answerStep, clearPlantStep, plantTodo, type PlantStep } from "../../core/steps";
  import FieldInput from "./FieldInput.svelte";
  import ProtocolSelect from "./ProtocolSelect.svelte";
  import Steps, { type StepDef } from "./Steps.svelte";
  import { picked } from "../stepnext";

  let { editor, plant, fresh = false, lead, start }: { editor: Editor; plant: PlantItem; fresh?: boolean; lead?: import("svelte").Snippet; start?: { answer?: string; body: import("svelte").Snippet } } = $props();

  let open = $state("");
  /** Steps picked on a new plant, though what's picked is its default (v0.8 E348). */
  let seen: string[] = $state([]);
  const saw = (k: string) => {
    if (!seen.includes(k)) seen = [...seen, k];
    // A default picked by hand sets a step that was cleared (v0.9 E132).
    if (plant.todo?.includes(k)) editor.apply((p) => answerStep(p, plant.id, k));
  };
  /** *Clear* on a step (v0.9 E132): what it holds emptied, and it's still to set again, kept in the file till it is. */
  function clear(k: string) {
    seen = seen.filter((x) => x !== k);
    if (k === "system") autoSystem = false;
    editor.apply((p) => clearPlantStep(p, plant.id, k as PlantStep));
  }
  const has = (k: string, set: boolean) => set || !fresh || seen.includes(k);

  const comms = $derived(plant.connects === "comms" || plant.connects === "both");
  const systems = $derived(editor.project.systems ?? []);
  const nets = $derived(editor.project.networks ?? []);
  const dev = $derived(plant.device ? editor.project.devices?.find((d) => d.id === plant.device) : undefined);
  const row = $derived(deviceRows(editor.project).find((r) => r.key === `plant:${plant.id}`));
  const offered = $derived(row ? [...(editor.project.devices ?? [])].filter((d) => deviceSuits(d, row) || d.id === dev?.id).sort((a, b) => a.name.localeCompare(b.name)) : []);
  /** The Device step's search (v0.9 E50): its name, maker or part number, as typed; its own device always listed. */
  let devFind = $state("");
  const found = $derived(devFind.trim() ? offered.filter((d) => d.id === dev?.id || [d.name, d.maker, d.part].join(" ").toLowerCase().includes(devFind.trim().toLowerCase())) : offered);
  const drawn = $derived(editor.project.pages.filter((pg) => pg.elements.some((e) => e.symbol === "plant-view" && e.params.plant === plant.id)).map((pg) => pg.number));
  const families = $derived(tagFamilies(editor.project, plant.id));
  /** How its tag is given (v0.8 E348): a family's next free, by Renumber from its prefix, or typed. */
  let tagWay = $state<"family" | "renumber" | "typed">("family");
  let family = $state("");
  let letters = $state("");
  $effect(() => {
    // What it has already says how it was given.
    const f = familyOf(plant.tag ?? "", families);
    if (f) {
      tagWay = "family";
      family = f.family;
      letters = f.letters;
    } else if (!plant.tag && plant.prefix) tagWay = "renumber";
    else if (plant.tag) tagWay = "typed";
    else if (!families.length) tagWay = "renumber";
  });
  const proposed = $derived(tagWay === "family" && family && letters.trim() ? freeTag(editor.project, family, letters.trim(), plant.id) : "");
  const classed = $derived(PLANT_CLASSES.some((c) => c.letter === plant.prefix));
  /**
   * *Other…* picked for its prefix (v0.9 E55): its box shows from then, for letters of its own, until a class is picked.
   * Before E55 *Other…* kept the prefix it had (empty, or a class's letter), and the box showed only for a prefix that
   * wasn't a class's, so it never showed.
   */
  let otherPrefix = $state(false);
  let otherFor = "";
  $effect(() => {
    if (plant.id !== otherFor) ((otherFor = plant.id), (otherPrefix = false));
  });
  const ownPrefix = $derived(otherPrefix || (!!plant.prefix && !classed));

  const set = (patch: PlantDesign) => editor.apply((p) => setPlantDesign(p, plant.id, patch));
  function giveDevice(id: string) {
    let took: TookTerminals[] = [];
    editor.apply((p) => (took = setDevices(p, [`plant:${plant.id}`], id || null)));
    if (took.length) editor.flash(took.map(tookTerminalsText).join("; "));
    saw("device");
  }
  /** A tag given: the system its family names is set by itself, where it has none (v0.8 E348: *set by the prefix*). */
  function giveTag(tag: string) {
    editor.apply((p) => updatePlant(p, plant.id, { tag }));
    const stem = tag.split("-").slice(0, 2).join("-");
    const sys = systems.find((s) => s.split(/\s+/)[0] === stem);
    if (sys && !plant.system) {
      set({ system: sys });
      autoSystem = true;
    }
  }
  let autoSystem = $state(false);
  function setPower(v: "none" | "others" | "panel") {
    const had = plant.powerPoints?.length ?? 0;
    if (editor.apply((p) => updatePlant(p, plant.id, { power: v, ...(v !== "panel" ? { powerPoints: [] } : {}) })) && had && v !== "panel")
      editor.flash(`Its ${had === 1 ? "power point is" : `${had} power points are`} no longer ticked: it has no Power section`);
    saw("power");
  }
  const tickPower = (name: string, on: boolean) => {
    const now = plant.powerPoints ?? [];
    editor.apply((p) => updatePlant(p, plant.id, { powerPoints: on ? [...now, name] : now.filter((n) => n !== name) }));
  };

  /** Check's findings by its step (v0.8 E348): those about this plant, read for what they name. */
  const mine = $derived(editor.findings.filter((f) => f.level !== "info" && f.design?.plant === plant.id && !f.design.point));
  const flagFor = (re: RegExp) => {
    const f = mine.find((x) => re.test(x.message));
    return f ? { level: f.level as "error" | "warning", text: f.message } : undefined;
  };
  const powerLabel = (v?: string) => (v === "others" ? "By others" : v === "panel" ? "From the panel" : "None");
  /** *Other* isn't an answer until its letters are typed (v0.9 E289): the step stays open for them. */
  const markLabel = (v?: string) => (v ? (v === "other" ? (plant.markText?.trim() ? `Other: ${plant.markText.trim()}` : undefined) : (PLANT_MARKS.find((m) => m.value === v)?.label ?? v)) : "None");

  const drawnSteps: StepDef[] = $derived([
    ...(start ? [{ key: "start", label: "Start from", hint: "Blank, a template, import points or a copy", answer: start.answer }] : []),
    { key: "device", label: "Device", hint: "the real device it is: its terminals come with it", answer: dev?.name, flag: flagFor(/device/i) },
    {
      key: "tag",
      label: "Tag",
      hint: families.length ? "its family and letters; the number the next free" : "typed, or by Renumber from its prefix",
      answer: plant.tag || (plant.prefix ? `${plant.prefix}? by Renumber` : undefined),
      flag: flagFor(/\btag/i),
    },
    { key: "system", label: "System", hint: "set by its tag's family where one matches", answer: plant.system || (has("system", false) ? "No system" : undefined), auto: autoSystem && !!plant.system },
    { key: "connects", label: "Connects by", hint: "Hardwired, Comms, or both", answer: has("connects", !!plant.connects) ? CONNECTS.find((c) => c.value === (plant.connects ?? "hardwired"))?.label : undefined },
    ...(comms
      ? [
          { key: "protocol", label: "Protocol", hint: "for comms", answer: plant.protocol, flag: flagFor(/protocol/i) },
          { key: "network", label: "Network", hint: "its protocol's", answer: plant.network ? (nets.find((n) => n.id === plant.network)?.name ?? "") : has("network", false) ? "None" : undefined, auto: nets.length === 1 && !!plant.network },
        ]
      : []),
    { key: "mark", label: "Mark", hint: "Fan, Pump, Damper…", answer: has("mark", !!plant.mark) ? markLabel(plant.mark) : undefined },
    { key: "power", label: "Power", hint: "none, by others, or from the panel", answer: has("power", !!plant.power) ? powerLabel(plant.power) : undefined, flag: flagFor(/power/i), hold: plant.power === "panel" && powerPointsOf(plant).length > 0 },
    { key: "info", label: "Information", hint: "printed under its box; in the panel", answer: has("info", !!plant.info || !!plant.inPanel) ? [plant.info, plant.inPanel ? "in the panel" : ""].filter(Boolean).join(" · ") || "None" : undefined },
  ]);
  const steps: StepDef[] = $derived.by(() => {
    const todo: string[] = plantTodo(plant);
    return drawnSteps.map((s) => (s.key === "start" ? s : { ...s, ...(todo.includes(s.key) ? { answer: undefined, auto: false } : {}), clear: () => clear(s.key) }));
  });
  /** A network set by itself (v0.8 E348): comms, and only one network its protocol could be on. */
  $effect(() => {
    if (comms && !plant.network && !plant.todo?.includes("network") && nets.length === 1 && open === "network") set({ network: nets[0]!.id });
  });
</script>

{#if lead}{@render lead()}{/if}
<label class="desc">Description <FieldInput {editor} fields={false} value={plant.description} placeholder="What it is: Supply air fan, EC" onchange={(v) => editor.apply((p) => updatePlant(p, plant.id, { description: v }))} /></label>

<Steps {steps} bind:open {body} />

{#snippet body(k: string)}
  {#if k === "start" && start}
    {@render start.body()}
  {:else if k === "device"}
    <!-- Sorted by name, with a search at its top (v0.9 E50): it can get long. Its own device stays in it. -->
    {#if offered.length > 1}<input type="search" class="devfind" placeholder="Find a device…" bind:value={devFind} aria-label="Find a device" />{/if}
    <select value={dev?.id ?? ""} class:unset={!dev} onchange={(e) => (giveDevice(e.currentTarget.value), picked(e))} title="The real device it is: given one with terminals, it takes them in order (E267)">
      <option value="">None yet</option>
      {#each found as d (d.id)}<option value={d.id}>{d.name}</option>{/each}
    </select>
    {#if devFind && found.length <= (dev ? 1 : 0)}<p class="hint">No device suiting a plant matches “{devFind}”.</p>{/if}
    <p class="quiet">
      {#if dev}{[dev.maker, dev.part].filter(Boolean).join(" · ") || dev.name} ·{/if}
      {drawn.length ? `drawn on sheet ${drawn.join(", ")}${notDrawn(editor.project, plant) ? `, its ${notDrawn(editor.project, plant)}` : ""}` : "not drawn yet"} ·
      {#if dev}<button class="link" onclick={() => editor.goToDevice(dev.id)}>Go to device</button>{:else}<button class="link" onclick={() => editor.openDevices([])} title="Parts' devices: make one there, then pick it here">Devices →</button>{/if}
    </p>
    {#if !offered.length}<p class="hint">None of the project's devices suit a plant yet: make one in Parts' devices.</p>{/if}
    {#if dev && plantDiffersFromDevice(plant, dev)}
      <p class="quiet differs">Its terminals differ from its device's. <button class="link" onclick={() => {
        let took: TookTerminals | undefined;
        if (editor.apply((p) => (took = takeDeviceTerminals(p, plant.id))) && took) editor.flash(tookTerminalsText(took));
      }}>Take the device's</button></p>
    {/if}
  {:else if k === "tag"}
    <div class="chips">
      {#each families as f (f)}<button class="chip" class:on={tagWay === "family" && family === f} onclick={() => ((tagWay = "family"), (family = f))}>{f}</button>{/each}
      <button class="chip" class:on={tagWay === "renumber"} onclick={() => (tagWay = "renumber")} title="No tag typed: Renumber tags it from its prefix and where it's drawn (B → B3-12)">By Renumber</button>
      <button class="chip" class:on={tagWay === "typed"} onclick={() => (tagWay = "typed")}>Other…</button>
    </div>
    {#if tagWay === "family"}
      <label class="row">Letters <input value={letters} placeholder="e.g. SF" oninput={(e) => (letters = e.currentTarget.value.toUpperCase())} onkeydown={(e) => e.key === "Enter" && proposed && (giveTag(proposed), picked(e))} /></label>
      {#if proposed}
        <div class="row"><span class="pill good">✓ {proposed} is free</span>{#if proposed !== plant.tag}<button onclick={(e) => (giveTag(proposed), picked(e))}>Use it</button>{/if}</div>
      {/if}
    {:else if tagWay === "renumber"}
      <label title="The letters its tag starts with when Renumber tags it from where it's drawn (B → B3-12)">Prefix
        <select value={ownPrefix ? "other" : (plant.prefix ?? "")} onchange={(e) => { const v = e.currentTarget.value; otherPrefix = v === "other"; editor.apply((p) => updatePlant(p, plant.id, { prefix: v === "other" ? (classed ? "" : (plant.prefix ?? "")) : v, tag: "" })); if (v !== "other") picked(e); }}>
          <option value="">None</option>
          {#each PLANT_CLASSES as c (c.letter)}<option value={c.letter}>{c.letter} · {c.label}</option>{/each}
          <option value="other">Other…</option>
        </select>
      </label>
      {#if ownPrefix}
        <label>Its letters <input value={plant.prefix ?? ""} placeholder="e.g. SEF, AHU" onchange={(e) => (editor.apply((p) => updatePlant(p, plant.id, { prefix: e.currentTarget.value })), e.currentTarget.value.trim() && picked(e))} /></label>
      {/if}
    {:else}
      <label>Tag <input value={plant.tag} placeholder="Typed exactly as it's to print" onchange={(e) => (giveTag(e.currentTarget.value), e.currentTarget.value.trim() && picked(e))} /></label>
      {#if plant.tag && tagTaken(editor.project, plant.tag, plant.id)}<p class="pill warn">{plant.tag} is taken</p>{/if}
    {/if}
    {#if editor.project.numberingLock && plant.tag && !plant.locked}
      <label class="tick" title="Kept on it until Lock numbering is turned off"><input type="checkbox" checked={plant.released === true} onchange={(e) => editor.apply((p) => updatePlant(p, plant.id, { released: e.currentTarget.checked }))} /> Released from Lock numbering</label>
    {/if}
  {:else if k === "system"}
    <div class="chips">
      {#each systems as s (s)}<button class="chip" class:on={plant.system === s} onclick={(e) => ((autoSystem = false), set({ system: s }), saw("system"), picked(e))}>{s}</button>{/each}
      <button class="chip" class:on={!plant.system} onclick={(e) => ((autoSystem = false), set({ system: "" }), saw("system"), picked(e))}>No system</button>
    </div>
  {:else if k === "connects"}
    <div class="chips">
      {#each CONNECTS as c (c.value)}<button class="chip" class:on={(plant.connects ?? "hardwired") === c.value && has("connects", !!plant.connects)} onclick={(e) => (set({ connects: c.value }), saw("connects"), picked(e))}>{c.label}</button>{/each}
    </div>
  {:else if k === "protocol"}
    <ProtocolSelect value={plant.protocol ?? ""} onchange={(v, e) => (set({ protocol: v }), v && e && picked(e))} />
  {:else if k === "network"}
    {#if nets.length}
      <div class="chips">
        {#each nets as n (n.id)}<button class="chip" class:on={plant.network === n.id} onclick={(e) => (set({ network: n.id }), saw("network"), picked(e))}>{n.name || "(unnamed)"}{n.protocol ? ` · ${n.protocol}` : ""}</button>{/each}
        <button class="chip" class:on={!plant.network} onclick={(e) => (set({ network: "" }), saw("network"), picked(e))}>None</button>
      </div>
    {:else}
      <p class="hint">No networks yet: + Network in the Network view.</p>
    {/if}
    {@const addrs = deviceAddresses(editor.project, plant)}
    {#each addrs as x (x.net.id)}
      <p class="quiet"><strong>{x.net.name}</strong>: {x.fields.length ? x.fields.map((f) => `${f.label} ${f.value}`).join(" · ") : "no address yet"} <button class="link" onclick={() => { editor.designView = "network"; editor.networkPick = x.net.id; }}>Network →</button></p>
    {/each}
  {:else if k === "mark"}
    <!-- Tidy rows of tiles, each its mark drawn as the sheet will draw it, its name under it (v0.9 E56). -->
    <div class="marks" role="radiogroup" aria-label="Mark">
      <button class="mtile" role="radio" aria-checked={!plant.mark && has("mark", false)} class:on={!plant.mark && has("mark", false)} onclick={(e) => (set({ mark: "" as PlantDesign["mark"] }), saw("mark"), picked(e))}><MarkTile mark="" /><span>None</span></button>
      {#each PLANT_MARKS as m (m.value)}<button class="mtile" role="radio" aria-checked={plant.mark === m.value} class:on={plant.mark === m.value} onclick={(e) => (set({ mark: m.value }), saw("mark"), m.value !== "other" && picked(e))}><MarkTile mark={m.value} letters={m.value === "other" ? plant.markText : ""} /><span>{m.label}</span></button>{/each}
    </div>
    {#if plant.mark === "other"}
      <label title="One or two letters sit in a circle; three or four widen it into a lozenge">Its letters (up to {MARK_LETTERS})
        <input value={plant.markText ?? ""} maxlength={MARK_LETTERS} placeholder="e.g. T, RH, ΔP, CO2, IAQ" onchange={(e) => (set({ markText: e.currentTarget.value }), e.currentTarget.value.trim() && picked(e))} />
      </label>
    {/if}
  {:else if k === "power"}
    <div class="chips">
      <button class="chip" class:on={!plant.power && has("power", false)} onclick={(e) => (setPower("none"), picked(e))}>None</button>
      <button class="chip" class:on={plant.power === "others"} onclick={(e) => (setPower("others"), picked(e))} title="Its view prints POWER BY OTHERS">By others</button>
      <!-- With power points to tick it stays open for them (v0.9 E289), as *Other* does on a mark for its letters. -->
      <button class="chip" class:on={plant.power === "panel"} onclick={(e) => (setPower("panel"), !powerPointsOf(plant).length && picked(e))}>From the panel</button>
    </div>
    {#if plant.power === "panel"}
      {@const pts = powerPointsOf(plant)}
      <div class="powerpts">
        {#if !pts.length}
          <p class="hint">It has no Power input, Power output or Through point to tick: add one in its terminals, then tick it here.</p>
        {:else}
          {#each pts as pt (pt.name)}
            <label class="tick"><input type="checkbox" checked={plant.powerPoints?.includes(pt.name) ?? false} onchange={(e) => tickPower(pt.name, e.currentTarget.checked)} /> {pt.name} <span class="hint">· {formLabel(pt.form)} · {pt.pins.map((t) => terminalLabel(plant, t)).join(" ")}</span></label>
          {/each}
          <p class="hint">{plant.powerPoints?.length ? "The ticked points are its Power section, the rest its Controls." : "Nothing ticked: it has no Power section, and is drawn whole."}</p>
        {/if}
      </div>
    {/if}
  {:else if k === "info"}
    <label title="Printed under its box on the drawing">Information
      <textarea rows="2" value={plant.info ?? ""} placeholder="Model, rating, supply…" onchange={(e) => (editor.apply((p) => updatePlant(p, plant.id, { info: e.currentTarget.value })), saw("info"))}></textarea>
    </label>
    <label class="tick" title="A power supply, UPS or battery: listed under Panel, drawn above the boundary with solid, numbered wiring, placed on the GA"><input type="checkbox" checked={plant.inPanel === true} onchange={(e) => (set({ inPanel: e.currentTarget.checked }), saw("info"))} /> In the panel</label>
    <!-- Always, and it always ends the step (v0.9 E289): what's typed or ticked above it isn't a pick. -->
    <button onclick={(e) => (saw("info"), picked(e))}>Nothing to add</button>
  {/if}
{/snippet}

<style>
  .desc {
    display: flex;
    flex-direction: column;
    gap: 2px;
    font-size: 12px;
    color: var(--text-2);
    margin-bottom: 8px;
  }
  label {
    display: flex;
    flex-direction: column;
    gap: 2px;
    font-size: 12px;
    color: var(--text-2);
    margin-top: 6px;
  }
  label.tick {
    flex-direction: row;
    align-items: center;
    gap: 6px;
    color: var(--text);
  }
  label.row,
  div.row {
    flex-direction: row;
    align-items: center;
    gap: 8px;
    display: flex;
    margin-top: 8px;
  }
  label.row input {
    flex: 1;
  }
  select,
  textarea {
    width: 100%;
  }
  select.unset {
    color: var(--text-3);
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
  .pill {
    display: inline-block;
    border-radius: 10px;
    padding: 1px 8px;
    font-size: 12px;
    margin: 0;
  }
  .pill.good {
    background: var(--good-bg);
    color: var(--good);
  }
  .pill.warn {
    background: var(--warn-bg);
    color: var(--warn);
  }
  .quiet {
    font-size: 12px;
    color: var(--text-2);
    margin: 6px 0 0;
  }
  .quiet.differs {
    color: var(--warn);
  }
  .hint {
    font-size: 12px;
    color: var(--text-3);
    margin: 6px 0 0;
  }
  .powerpts {
    margin-top: 6px;
  }
  .link {
    border: none;
    background: none;
    padding: 0;
    color: var(--accent);
    cursor: pointer;
  }
  /* The Device step's search (v0.9 E50). */
  .devfind {
    width: 100%;
    margin-bottom: 6px;
  }
  /* The Mark step's tiles (v0.9 E56): a grid, each its mark and its name. */
  .marks {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(74px, 1fr));
    gap: 6px;
  }
  .mtile {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 3px;
    padding: 6px 4px 5px;
    border: 1px solid var(--line);
    border-radius: 6px;
    background: none;
    color: var(--text);
    font-size: 11px;
  }
  .mtile:hover {
    background: var(--hover);
  }
  .mtile.on {
    border-color: var(--accent);
    background: var(--picked);
    color: var(--accent);
  }
</style>
