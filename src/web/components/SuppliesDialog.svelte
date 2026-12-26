<script lang="ts">
  /**
   * Supplies (v0.6 E29): each one voltage system, its voltage and system set
   * once, its conductors under it. Blocks and rails pick a conductor. A
   * switched line (E49) is listed under the line it's switched from, with
   * what switches it read from the drawing. A list and a page (v0.8 E350): the
   * built-in Earth and the supplies at the left; the picked one's head, its
   * *Set up* inline, and its *Conductors* card with fixed columns.
   */
  import {
    addSupply,
    addSwitchedLine,
    conductorsOf,
    deleteSupply,
    deleteSwitchedLine,
    distParamKeys,
    setSwitchedFrom,
    supplyTree,
    nextSwitchedFrom,
    switchableFrom,
    switchedChain,
    updateDistribution,
    updateSupply,
  } from "../../core/ops";
  import { EARTH_DIST, ROLE_NAMES, ROLE_SLOT, SUPPLY_SYSTEMS, VOLTAGES_OFFERED, WIRE_SIZES, roleFeeds, roleLetter, systemOf, toNeutral, voltageBand, type Distribution, type Supply, type SupplySystem } from "../../core/model";
  import { switchings } from "../../core/supplies";
  import { throughs } from "../../core/feeds";
  import { panBusbars, panName } from "../../core/pan";
  import { compile } from "../../core/sim";
  import { resolveFields } from "../../core/fields";
  import { displayTag } from "../../core/tags";
  import ColourSelect from "./ColourSelect.svelte";
  import { changeDistributionColour } from "../colourask";
  import type { Editor } from "../editor.svelte";
  import Modal from "./Modal.svelte";
  import Icon from "./Icon.svelte";
  import Swatch from "./Swatch.svelte";
  import { dismiss } from "../dismiss";

  let { editor, onclose }: { editor: Editor; onclose: () => void } = $props();

  let name = $state("");
  let voltage = $state("");
  let system = $state<SupplySystem>("1ph");
  /** New supply's card (v0.8 E350), and its *Other…* voltage. */
  let adding = $state(false);
  let otherV = $state(false);
  /** The supply picked in the list (its id), or Earth; the first to start. */
  let picked = $state("");
  $effect(() => {
    if (!picked || (picked !== EARTH_DIST && !editor.project.supplies.some((s) => s.id === picked))) picked = editor.project.supplies[0]?.id ?? EARTH_DIST;
  });
  const sup = $derived(editor.project.supplies.find((s) => s.id === picked));
  let setUp = $state(false);
  let menu = $state(false);
  /** A supply's lines for its list row (v0.9 E417): its own in its system's order, then those switched from them. */
  const linesOf = (id: string) => [...conductorsOf(editor.project, id), ...editor.project.distributions.filter((d) => d.supply === id && d.from)];
  /** Its conductors' next free tags, as New supply says them. */
  const nextTags = $derived.by(() => {
    const used = new Set(editor.project.distributions.map((d) => d.tag));
    const out: number[] = [];
    let n = 1;
    while (out.length < 4) {
      if (!used.has(n)) out.push(n);
      n++;
    }
    return out;
  });
  /** Its head's line (v0.8 E350): its system and roles, voltage and band; three phase its volts to neutral. */
  const headLine = (s: Supply) => {
    const three = (s.system === "3ph" || s.system === "3ph-n") && s.voltage > 0;
    const volts = !s.voltage ? "no voltage yet" : three ? `${s.voltage} V between lines, ${toNeutral(s.voltage)} V to neutral` : `${s.voltage} V`;
    return [systemLabel(systemOf(s.system)), volts, s.voltage ? bandText(s).replace(/^./, (c) => c.toLowerCase()) : ""].filter(Boolean).join(" · ");
  };

  /** A system as offered: its name and its conductors' roles. */
  const systemLabel = (s: (typeof SUPPLY_SYSTEMS)[number]) => `${s.label}: ${s.roles.map((r) => ROLE_NAMES[r]).join(", ")}`;

  function add(e: SubmitEvent) {
    e.preventDefault();
    const s = { name, voltage: Number(voltage) || 0, system };
    let id = "";
    if (editor.apply((p) => void (id = addSupply(p, s).id))) {
      name = "";
      voltage = "";
      otherV = false;
      adding = false;
      picked = id;
    }
  }

  /** The blocks and rails on a conductor, on every sheet. */
  const onConductor = (id: string) => editor.project.pages.flatMap((pg) => pg.elements.filter((e) => distParamKeys(e).some((k) => e.params[k] === id)));
  /** Sheets with a block or rail on this conductor. */
  const usedOn = (id: string) => editor.project.pages.filter((pg) => pg.elements.some((e) => distParamKeys(e).some((k) => e.params[k] === id))).map((pg) => pg.number);

  function changeSystem(s: Supply, to: SupplySystem, el: HTMLSelectElement) {
    const keep = new Set(systemOf(to).roles.map((r) => ROLE_SLOT[r]));
    const own = conductorsOf(editor.project, s.id).filter((d) => !keep.has(ROLE_SLOT[d.role]));
    // A conductor that goes takes the lines switched from it (E49).
    const going = supplyTree(editor.project, s.id)
      .map((x) => x.d)
      .filter((d) => own.includes(d) || switchedChain(editor.project, d).some((x) => own.includes(x)));
    const used = going.reduce((n, d) => n + onConductor(d.id).length, 0);
    if (used && !confirm(`${going.map((d) => d.name).join(" and ")} go${going.length === 1 ? "es" : ""} with the change: ${used} block${used === 1 ? "" : "s"} and rail${used === 1 ? "" : "s"} on ${going.length === 1 ? "it" : "them"} become local.`)) {
      el.value = s.system;
      return;
    }
    editor.apply((p) => updateSupply(p, s.id, { system: to }));
  }

  // What switches each switched line, read from the drawing (E49), and what each line's fed through (v0.9 E396): one
  // circuit, worked out once a change, read by both.
  const circuit = $derived(compile(editor.project));
  const switching = $derived(switchings(editor.project, circuit));
  const through = $derived(throughs(editor.project, circuit));
  // Each pan's own lines (v0.9 E396), named from its incomer's *Pan incomer*.
  const pans = $derived(panBusbars(editor.project));
  /** A switch as the window names it: its tag and label, or a plant's tag and point. */
  function switchName(id: string): string {
    const m = /^plant:([^:]+):(.+)$/.exec(id);
    if (m) {
      const it = editor.project.plant.find((x) => x.id === m[1]);
      return `${it?.tag || "Plant"} ${m[2]}`;
    }
    const el = editor.project.pages.flatMap((pg) => pg.elements).find((e) => e.id === id);
    if (!el) return id;
    return [displayTag(el, editor.project), resolveFields(el.label, editor.project).replace(/\s+/g, " ").trim()].filter(Boolean).join(" ");
  }
  /** What the window says under a switched line. */
  function switchedText(d: Distribution): { text: string; warn: boolean; drawn: boolean } {
    const from = editor.project.distributions.find((x) => x.id === d.from)?.name ?? "its line";
    const s = switching.get(d.id);
    if (!s?.drawn) return { text: "On no sheet yet", warn: false, drawn: false };
    // A neutral fed straight is right: a three-pole isolator leaves a board's (v0.9 E161).
    if (s.straight && !roleFeeds(d.role)) return { text: `Fed straight from ${from}, not switched`, warn: false, drawn: true };
    if (!s.reached && !roleFeeds(d.role)) return { text: `Nothing on the drawing joins it to ${from}`, warn: true, drawn: true };
    if (s.straight) return { text: `Wired straight to ${from}: nothing switches it`, warn: true, drawn: true };
    if (!s.reached) return { text: `Nothing on the drawing switches it from ${from}`, warn: true, drawn: true };
    // A pan's own line (v0.9 E396): which pan's, read from its incomer, nothing typed.
    const pan = pans.get(d.id);
    if (pan) return { text: `${panName(pan.asm)}'s ${pan.line < 0 ? "neutral" : "busbar"}, switched on by ${s.switches.map(switchName).join(", then ")}`, warn: false, drawn: true };
    return { text: `Switched by ${s.switches.map(switchName).join(", then ")}, from the drawing`, warn: false, drawn: true };
  }
  /** What a supply's own line is fed through (v0.9 E396), the other way round from what a part feeds in Simulate: none off the drawing. */
  function throughText(d: Distribution): string {
    const t = through.get(d.id);
    if (!t) return "";
    return t.parts.length ? `Through ${t.parts.map(switchName).join(", then ")}` : t.from ? `Straight from ${switchName(t.from)}` : "";
  }
  /** A new switched line, from where the next one starts (v0.9 E161: three phase, L1 to N one after another). */
  function addSwitched(s: Supply) {
    const from = nextSwitchedFrom(editor.project, s.id);
    if (from) editor.apply((p) => addSwitchedLine(p, from.id));
  }

  const bandText = (s: Supply) => {
    const b = voltageBand(s);
    return b === "lv" ? "Low voltage: rails drawn heavy" : b === "elv" ? "Extra-low voltage: rails drawn light" : "No voltage yet: rails drawn light";
  };
</script>

<Modal title="Supplies" {onclose} width={1310}>
  <!-- A list and a page (v0.8 E350, E348's without a fly-out): the supplies at the left, the picked one's page beside it. -->
  <div class="sview">
    <div class="pt-slist">
      <div class="pt-lhead"><strong>Supplies</strong><span class="grow"></span><button onclick={() => (adding = !adding)} class:active={adding}>+ New supply</button></div>
      {#if adding}
        <!-- New supply (v0.8 E350): a short form, not steps; the rest set inline once it's in the list. -->
        <form class="newcard" onsubmit={add}>
          <label>Name <input bind:value={name} placeholder="e.g. Mains or Controls" required /></label>
          <div class="k">System</div>
          <div class="chips">{#each SUPPLY_SYSTEMS as sys (sys.value)}<button type="button" class="chip" class:on={system === sys.value} onclick={() => ((system = sys.value), (voltage = ""))}>{sys.label}</button>{/each}</div>
          <div class="k">Voltage</div>
          <div class="chips">
            {#each VOLTAGES_OFFERED[system] as v (v)}<button type="button" class="chip" class:on={voltage === String(v) && !otherV} onclick={() => ((voltage = String(v)), (otherV = false))}>{v} V</button>{/each}
            <button type="button" class="chip" class:on={otherV} onclick={() => ((otherV = true), (voltage = ""))}>Other…</button>
            {#if otherV}<span class="volts"><input bind:value={voltage} type="number" min="0" step="any" placeholder="Volts" /> V</span>{/if}
          </div>
          <p class="hint">Comes with {systemOf(system).roles.map((r, i) => `${roleLetter(r)} (tag ${nextTags[i]})`).join(", ")}.</p>
          <div class="row"><button type="button" onclick={() => (adding = false)}>Cancel</button><button class="primary" type="submit" disabled={!name.trim()}>Add</button></div>
        </form>
      {/if}
      <div class="ghead">Built in</div>
      <button class="pt-srow" class:picked={picked === EARTH_DIST} onclick={() => (picked = EARTH_DIST)}>
        <span class="sname"><strong>E</strong> Earth <span class="lock" title="Built in: nothing to set up">🔒</span></span>
        <span class="dots"><Swatch code="GnYe" size={10} /></span>
        <span class="pt-ssub">no voltage and no load</span>
      </button>
      <div class="ghead">Supplies · {editor.project.supplies.length}</div>
      {#each editor.project.supplies as s (s.id)}
        <button class="pt-srow" class:picked={picked === s.id} onclick={() => (picked = s.id)}>
          <span class="sname"><strong>{s.name}</strong></span>
          <!-- Its lines under its name (v0.9 E417), each its name and number in its colour, so a line is found from the list:
               its own, then those switched from them; in a grid (v0.9 E464, ruled 16:59, on mock-up 11): each line's
               colour, name and number in columns that line up from row to row, wrapping a whole line at a time. -->
          <span class="lines">{#each linesOf(s.id) as d (d.id)}<span class="line" title="{d.name}{d.tag !== undefined ? `, wire number ${d.tag}` : ''}{d.from ? ', switched' : ''}"><Swatch code={d.colour} size={9} /><span class="lname">{d.name}</span>{#if d.tag !== undefined}<span class="num">{d.tag}</span>{/if}</span>{/each}</span>
          <span class="pt-ssub">{s.voltage ? `${s.voltage} V` : "no voltage yet"} · {systemOf(s.system).label}</span>
        </button>
      {:else}
        <p class="hint pad">No supplies yet. Projects start bare: keep a preferred set in a template or a project you duplicate.</p>
      {/each}
    </div>

    <div class="spage">
      {#if picked === EARTH_DIST}
        <div class="pt-phead">
          <span class="pt-tile"><Swatch code="GnYe" size={14} /></span>
          <div class="pt-ptitle"><strong class="tag">Earth (E)</strong><span class="pt-sub">built in · green-yellow · no voltage and no load</span></div>
        </div>
        <p class="banner">ⓘ The panel's one Earth (v0.8 E149): every earth symbol, earth terminal and earth block is on it; a rail on it is an earth rail{usedOn(EARTH_DIST).length ? ` (sheets ${usedOn(EARTH_DIST).join(", ")})` : ""}. There's nothing to set up.</p>
      {:else if sup}
        {@const s = sup}
        <div class="pt-phead">
          <span class="pt-tile"><Icon name="distribution" /></span>
          <div class="pt-ptitle">
            <strong class="tag">{s.name}</strong>
            <span class="pt-sub">{headLine(s)}</span>
          </div>
          <span class="grow"></span>
          <button class="icon" class:active={setUp} onclick={() => (setUp = !setUp)} title="Set up: its name, system and voltage"><Icon name="setup" /></button>
          <span class="menu" use:dismiss={{ isOpen: () => menu, close: () => (menu = false) }}>
            <button class="icon" aria-label="More" title="Delete supply" onclick={() => (menu = !menu)}><Icon name="more" /></button>
            {#if menu}
              <span class="pt-items" role="menu">
                <button
                  role="menuitem"
                  class="danger"
                  title="Delete it: blocks and rails on its conductors become local"
                  onclick={() => {
                    menu = false;
                    if (confirm(`Delete ${s.name}? Blocks and rails on its conductors become local.`)) editor.apply((p) => deleteSupply(p, s.id));
                  }}>Delete supply</button
                >
              </span>
            {/if}
          </span>
        </div>
        {#if setUp}
          <!-- Its name, system and voltage, inline (v0.8 E350). -->
          <div class="setup">
            <label>Name <input value={s.name} onchange={(e) => editor.apply((p) => updateSupply(p, s.id, { name: e.currentTarget.value }))} /></label>
            <label>System
              <select value={s.system} onchange={(e) => changeSystem(s, e.currentTarget.value as SupplySystem, e.currentTarget)}>
                {#each SUPPLY_SYSTEMS as sys (sys.value)}<option value={sys.value}>{systemLabel(sys)}</option>{/each}
              </select>
            </label>
            <label class="volts">Voltage
              <!-- The usual ones for its system offered, any number still typed (v0.8 E123). -->
              <span
                ><input
                  type="number"
                  min="0"
                  step="any"
                  list="volts-{s.system}"
                  title="Pick one of the usual voltages for its system, or type any"
                  value={s.voltage || ""}
                  onchange={(e) => {
                    const el = e.currentTarget;
                    if (!editor.apply((p) => updateSupply(p, s.id, { voltage: Number(el.value) || 0 }))) el.value = String(s.voltage || "");
                  }}
                /> V</span
              >
            </label>
          </div>
        {/if}
        <div class="pt-card">
          <div class="pt-chead">
            <strong>Conductors</strong><span class="dim">{supplyTree(editor.project, s.id).length}</span>
            <span class="pt-q" title="Each supply is one voltage system. Its conductors are what blocks and rails pick: joined on every sheet, and every wire on one carries its tag (or its name, marked with it), its colour and its size">?</span>
            <span class="grow"></span>
            <button title="A line, or a neutral, fed from one of this supply's through a switch on the drawing: its own name, tag and colour, the supply's voltage. On a three phase supply each starts from the next conductor with none, L1 to N: pick another in from" onclick={() => addSwitched(s)}>+ Switched line</button>
          </div>
          <table>
            <colgroup><col class="c-role" /><col class="c-name" /><col class="c-tag" /><col class="c-mark" /><col class="c-term" /><col class="c-colour" /><col class="c-size" /><col class="c-sheets" /><col class="c-del" /></colgroup>
            <thead>
              <tr><th>Role</th><th>Name</th><th title="Every wire on this conductor carries this number (0 is fine for a 0 V)">Tag</th><th title="Every wire on this conductor is marked with its name in place of its number: on the drawing, the wire list and the markers">Mark with name</th><th title="A wire on this conductor that lands on a terminal takes the terminal's number in place of this one's; one that lands on none keeps it. For a pan assembly's neutral, where each wire has its own hole in the bar">Number by terminal</th><th>Colour</th><th title="Every wire on this conductor has this size unless given its own, which prints on its label (mm²)">Size, mm²</th><th>Sheets</th><th></th></tr>
            </thead>
            <tbody>
              {#each supplyTree(editor.project, s.id) as { d, depth } (d.id)}
                <tr>
                  {#if d.from}
                    <td class="role from" style:padding-left={`${0.6 + (depth - 1) * 1.2}em`}>
                      ↳ from
                      <select
                        title="What it's switched from: any line of this supply, a switched one too, or its neutral"
                        value={d.from}
                        onchange={(e) => {
                          const el = e.currentTarget;
                          if (!editor.apply((p) => setSwitchedFrom(p, d.id, el.value))) el.value = d.from ?? "";
                        }}
                      >
                        {#each switchableFrom(editor.project, s.id, d.id) as x (x.id)}<option value={x.id}>{x.name}</option>{/each}
                      </select>
                    </td>
                  {:else}
                    <td class="role">{ROLE_NAMES[d.role]}</td>
                  {/if}
                  <td class="name"><input value={d.name} onchange={(e) => editor.apply((p) => updateDistribution(p, d.id, { name: e.currentTarget.value }))} /></td>
                  <td class="tag">
                    <!-- Kept, greyed, while its name marks its wires (v0.8 E232): it comes back when the tick is taken off. -->
                    <input
                      type="number"
                      min="0"
                      step="1"
                      class:unused={d.markWithName}
                      title={d.markWithName ? "Not printed: its wires are marked with its name. Kept for when Mark with name is unticked" : undefined}
                      value={d.tag ?? ""}
                      onchange={(e) => {
                        const el = e.currentTarget;
                        if (!editor.apply((p) => updateDistribution(p, d.id, { tag: Number(el.value) }))) el.value = String(d.tag ?? "");
                      }}
                    />
                  </td>
                  <td class="mark">
                    <input
                      type="checkbox"
                      aria-label="Mark with name"
                      checked={d.markWithName === true}
                      onchange={(e) => editor.apply((p) => updateDistribution(p, d.id, { markWithName: e.currentTarget.checked }))}
                    />
                  </td>
                  <td class="mark">
                    <input
                      type="checkbox"
                      aria-label="Number by terminal"
                      checked={d.numberByTerminal === true}
                      onchange={(e) => editor.apply((p) => updateDistribution(p, d.id, { numberByTerminal: e.currentTarget.checked }))}
                    />
                  </td>
                  <td class="colour"><ColourSelect value={d.colour} onchange={(v) => changeDistributionColour(editor, d.id, v)} /></td>
                  <!-- Its size (v0.7 E33): its wires have it without being told, as they have its colour. -->
                  <td class="size"><input list="wire-sizes" value={d.size ?? ""} onchange={(e) => editor.apply((p) => updateDistribution(p, d.id, { size: e.currentTarget.value }))} /></td>
                  <td class="sheets" title={usedOn(d.id).length ? `On sheets ${usedOn(d.id).join(", ")}` : "On no sheet yet"}>{usedOn(d.id).join(", ") || "–"}</td>
                  <td class="del">
                    {#if d.from}
                      <button
                        class="x"
                        title="Delete this switched line: its blocks and rails become local"
                        onclick={() => {
                          const n = onConductor(d.id).length;
                          if (!n || confirm(`Delete ${d.name}? ${n} block${n === 1 ? "" : "s"} and rail${n === 1 ? "" : "s"} on it become local.`)) editor.apply((p) => deleteSwitchedLine(p, d.id));
                        }}>✕</button
                      >
                    {/if}
                  </td>
                </tr>
                {#if d.from}
                  {@const t = switchedText(d)}
                  <!-- What switches it, a pill under it (v0.8 E350): green read from the drawing, amber where nothing does (R36). -->
                  <tr class="by"><td></td><td colspan="8"><span class="pt-pill" class:warn={t.warn} class:good={!t.warn && t.drawn}>{t.text}</span></td></tr>
                {:else if throughText(d)}
                  <!-- What it's fed through (v0.9 E396), green, read from the drawing as what switches a switched line is. -->
                  <tr class="by"><td></td><td colspan="8"><span class="pt-pill good">{throughText(d)}</span></td></tr>
                {/if}
              {/each}
            </tbody>
          </table>
        </div>
      {:else}
        <p class="hint pad">Pick a supply in the list, or add one with <strong>+ New supply</strong>.</p>
      {/if}
    </div>
  </div>
  {#each SUPPLY_SYSTEMS as sys (sys.value)}<datalist id="volts-{sys.value}">{#each VOLTAGES_OFFERED[sys.value] as v (v)}<option value={v}></option>{/each}</datalist>{/each}
  <datalist id="wire-sizes">{#each WIRE_SIZES as s (s)}<option value={s}></option>{/each}</datalist>
</Modal>

<style>
  /* A supply's lines under its name (v0.9 E417), in a grid (v0.9 E464): columns of one width, so a line's colour, name and
     number sit under the row above's, as many to a row as fit, a whole line wrapping at a time. */
  .lines {
    grid-column: 1 / -1;
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(84px, 1fr));
    align-items: center;
    gap: 2px 8px;
    font-size: 12px;
    color: var(--text-2);
  }
  .lines .line {
    display: inline-flex;
    align-items: center;
    gap: 3px;
    min-width: 0;
    white-space: nowrap;
  }
  .lines .lname {
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .lines .num {
    flex: none;
    margin-left: 3px;
    color: var(--text);
    font-weight: 600;
  }
  .sview {
    display: grid;
    grid-template-columns: 280px minmax(0, 1fr);
    gap: 12px;
    min-height: 420px;
  }
  .ghead {
    padding: 8px 10px 4px;
    font-size: 11px;
    font-weight: 600;
    letter-spacing: 0.06em;
    text-transform: uppercase;
    color: var(--text-2);
    border-bottom: 1px solid var(--line);
  }
  .pt-srow {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    gap: 2px 8px;
    width: 100%;
    padding: 7px 10px 7px 16px;
    border: none;
    border-bottom: 1px solid var(--line);
    border-radius: 0;
    background: none;
    text-align: left;
    cursor: pointer;
  }
  .dots {
    display: inline-flex;
    gap: 3px;
    align-items: center;
  }
  .lock {
    font-size: 11px;
  }
  .newcard {
    display: flex;
    flex-direction: column;
    gap: 6px;
    margin: 8px;
    padding: 8px;
    border: 1px solid var(--accent);
    border-radius: 6px;
  }
  .newcard label {
    display: flex;
    flex-direction: column;
    gap: 2px;
    font-size: 12px;
    color: var(--text-2);
  }
  .k {
    font-size: 12px;
    color: var(--text-2);
  }
  .chips {
    display: flex;
    flex-wrap: wrap;
    gap: 5px;
    align-items: center;
  }
  .chip {
    border: 1px solid var(--line-strong);
    border-radius: 14px;
    padding: 2px 10px;
    font-size: 12px;
    background: var(--panel);
  }
  .chip.on {
    border-color: var(--accent);
    background: var(--picked);
    color: var(--accent);
  }
  .row {
    display: flex;
    justify-content: flex-end;
    gap: 6px;
  }
  .spage {
    display: flex;
    flex-direction: column;
    gap: 10px;
    min-width: 0;
  }
  .pt-ptitle .tag {
    font-size: 16px;
  }
  .grow {
    flex: 1;
  }
  button.icon {
    display: grid;
    place-items: center;
    width: 30px;
    height: 30px;
    padding: 0;
  }
  button.icon.active,
  .pt-lhead button.active {
    border-color: var(--accent);
    color: var(--accent);
    background: var(--picked);
  }
  .menu {
    position: relative;
  }
  .pt-items {
    position: absolute;
    right: 0;
    top: 100%;
    z-index: 6;
    display: flex;
    flex-direction: column;
    min-width: 150px;
    padding: 4px;
    background: var(--panel);
    border: 1px solid var(--line);
    border-radius: 6px;
    box-shadow: 0 6px 16px var(--shadow);
  }
  .setup {
    display: flex;
    flex-wrap: wrap;
    gap: 10px;
    align-items: flex-end;
    padding: 8px 10px;
    border: 1px solid var(--line);
    border-radius: 6px;
    background: var(--panel);
  }
  .setup label {
    display: flex;
    flex-direction: column;
    font-size: 12px;
    color: var(--text-2);
  }
  /* Room for the list's arrow beside four figures (v0.8 E123). */
  .volts input {
    width: 6.5em;
  }
  .dim {
    color: var(--text-3);
    font-size: 12px;
  }
  /* Its columns fixed, each wide enough for what's in it (v0.8 E350). */
  table {
    width: 100%;
    border-collapse: collapse;
    table-layout: fixed;
    font-size: 13px;
  }
  col.c-role {
    width: 10.5em;
  }
  /* The name has its own width, as the tag has (v0.9 E147): with none, the fixed columns left it nothing. */
  col.c-name {
    width: 7em;
  }
  col.c-tag {
    width: 5em;
  }
  col.c-mark,
  col.c-term {
    width: 6.2em;
  }
  col.c-colour {
    width: 19em;
  }
  col.c-size {
    width: 7em;
  }
  col.c-sheets {
    width: 9em;
  }
  col.c-del {
    width: 2.4em;
  }
  th {
    text-align: left;
    font-weight: 600;
    font-size: 11px;
    color: var(--text-3);
    padding: 5px 6px;
    border-bottom: 1px solid var(--line);
  }
  td {
    padding: 4px 6px;
    border-bottom: 1px solid var(--line);
    vertical-align: middle;
  }
  td input:not([type="checkbox"]) {
    width: 100%;
    min-width: 0;
  }
  td.mark {
    text-align: center;
  }
  td.sheets {
    font-size: 12px;
    color: var(--text-2);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .role {
    color: var(--text-2);
    white-space: nowrap;
  }
  .role.from select {
    max-width: 5.5em;
  }
  input.unused {
    color: var(--text-3);
  }
  tr.by td {
    padding-top: 0;
  }
  .pt-pill {
    display: inline-block;
    border-radius: 10px;
    padding: 1px 8px;
    font-size: 12px;
    background: var(--raised);
    color: var(--text-2);
  }
  .x {
    border: none;
    background: none;
    color: var(--error);
    cursor: pointer;
  }
  .hint {
    font-size: 12px;
    color: var(--text-3);
    margin: 0;
  }
  .hint.pad {
    padding: 10px;
  }
  .banner {
    margin: 0;
    padding: 8px 10px;
    border-radius: 6px;
    background: var(--picked);
    color: var(--accent);
    font-size: 13px;
  }
</style>
