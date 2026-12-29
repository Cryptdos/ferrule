<script lang="ts">
  /**
   * A plant item's or a module's terminals (v0.5 A67, design-design-workbench §7): it lays out the terminals and
   * groups them into points; nothing about a point is edited here. Numbers never change by themselves. On an IO
   * module, Generate sits above the list. On a plant's page in Equipment (v0.8 E277), and in the Terminals window
   * a module's *Terminals…* opens in Controller.
   */
  import { FORM_GROUPS, OUTPUT_TYPES, PORT_KINDS, POINT_FORMS, POINT_ROLES, type PinRole, type PointForm, type PortKind } from "../../core/model";
  import { addPin, autoNumberTerminals, clearTerminalNumbers, deletePin, isUnnumbered, movePin, nextPinNumber, pinGroups, portGroups, setGroupPort, setQuickEntry, quickEntryDrops, updatePin, updatePlant, updatePoint } from "../../core/ops";
  import { formatQuickEntry, pointOfPin } from "../../core/points";
  import { terminalLabel, terminalName, terminalsWithoutId } from "../../core/terminals";
  import { generateModule } from "../../core/controllers";
  import { pointType } from "../../core/design";
  import { defaultPattern, generateAdds, isDigitalOut, moduleType, patternSummary, rolesFor, type ModulePattern } from "../../core/modules";
  import type { Editor } from "../editor.svelte";

  /** `id`: the plant item or module whose terminals these are. */
  let { editor, id }: { editor: Editor; id: string } = $props();

  const item = $derived(editor.project.plant.find((p) => p.id === id));
  /** The groups that can be a serial port: not a channel's (an input or output point of the same name). */
  const ports = $derived(item ? pinGroups(item).filter((g) => portGroups(item).includes(g) || !(item.points ?? []).some((q) => q.name === g && pointType(q.form))) : []);
  const pointOf = $derived(item ? pointOfPin(item) : new Map<string, string>());
  /** Generate is on IO modules and a host (v0.6 E24): not plant, a power supply or an adapter. */
  const io = $derived(!!item?.module && moduleType(item.module.type).io);
  /** On a host it adds a run of one kind of channel to the list; on an IO module it replaces the list. */
  const adds = $derived(!!item?.module && generateAdds(item.module.type));

  const pin = (t: string, patch: Parameters<typeof updatePin>[3]) => !!item && editor.apply((p) => updatePin(p, item.id, t, patch));
  /** What a terminal's Number shows: its number, or nothing (a dash) for a port or one with none (v0.8 E31). */
  const numberOf = (t: string) => (isUnnumbered(t) ? "" : t);

  function addTerminal() {
    if (!item) return;
    const n = nextPinNumber(item);
    editor.apply((p) => addPin(p, item.id, n));
  }

  // Dragging a row to reorder it.
  let dragging: string | null = $state(null);
  let overAt: number | null = $state(null);
  function drop(at: number) {
    const t = dragging;
    dragging = null;
    overAt = null;
    if (!item || !t) return;
    const from = item.terminals.indexOf(t);
    editor.apply((p) => movePin(p, item.id, t, at > from ? at - 1 : at));
  }

  // The generator, started from what the module has.
  let pattern: ModulePattern | null = $state(null);
  let patternFor = "";
  /** The roles a channel's terminals are offered: its form's, a digital output's by the kind picked (v0.9 E61). */
  const patternRoles = $derived.by(() => {
    const pt = pattern as ModulePattern | null;
    return pt ? rolesFor(undefined, item, { form: pt.form }, pt.outType) : [];
  });
  $effect(() => {
    if (!item?.module || patternFor === item.id) return;
    patternFor = item.id;
    const m = item.module;
    // A host starts from a run of digital inputs numbered on from what it has (v0.6 E24).
    if (generateAdds(m.type)) {
      pattern = { ...defaultPattern("di", 2), first: Number(nextPinNumber(item)) || 1 };
      return;
    }
    const p = defaultPattern(m.type, m.channels ?? 8);
    const first = item.points?.[0];
    if (first) {
      p.ids = first.pins.map((t) => item.pins?.[t]?.id ?? "").filter(Boolean).join(" ") || p.ids;
      if (first.form !== "none") p.form = first.form;
      // Its roles as they were set on the first channel (v0.6 E27): kept, never guessed.
      const roles: Record<string, PinRole> = {};
      for (const t of first.pins) {
        const id = item.pins?.[t]?.id;
        const r = first.roles?.[t];
        if (id && r) roles[id] = r;
      }
      if (Object.keys(roles).length) p.roles = roles;
    }
    const n = Number(item.terminals[0]);
    if (Number.isFinite(n) && item.terminals.length) p.first = n;
    pattern = p;
  });
  /** Generate folded to a line once the module has terminals, open while it has none (v0.9 E199); opened or folded by hand, as left. */
  let genHand = $state<{ id: string; open: boolean } | null>(null);
  const genOpen = $derived(genHand?.id === id ? genHand.open : !item?.terminals.length);
  const summary = $derived(pattern ? patternSummary(pattern, adds) : "");
  /** One channel's terminal ids, each once, for their roles. */
  const patternIds: string[] = $derived.by(() => {
    const p = pattern as ModulePattern | null;
    return p ? [...new Set(p.ids.split(/\s+/).filter((id) => id && id !== "-"))] : [];
  });
  function setPatternRole(id: string, role: string) {
    if (!pattern) return;
    const roles = { ...(pattern.roles ?? {}) };
    if (role) roles[id] = role as PinRole;
    else delete roles[id];
    pattern.roles = Object.keys(roles).length ? roles : undefined;
  }
  /** A plant item, not a module, can have plant commons (v0.6 E14): a module's commons are linked as they were. */
  const plantItem = $derived(!!item && !item.module);
  /**
   * A module's points each have a form of their own (v0.9 E294), set where they are: on the row of each point's first
   * terminal, so a *24V out* Generate gave a channel's form is set to *Power output* here. A plant's points are set up
   * in Design.
   */
  const formRow = $derived.by(() => {
    const m = new Map<string, NonNullable<typeof item>["points"]>();
    if (!item?.module) return m;
    for (const q of item.points ?? []) if (q.pins[0]) m.set(q.pins[0], [...(m.get(q.pins[0]) ?? []), q]);
    return m;
  });

  function generate() {
    if (!item || !pattern) return;
    const g = { ...pattern };
    // Nothing's asked (v0.9 E232): a terminal that goes is crossed out where it's drawn, its wires kept.
    const id = item.id;
    // A host is given a run for each kind: left open for the next.
    if (adds) genHand = { id, open: true };
    // A host's next run is numbered on from this one.
    if (editor.apply((p) => generateModule(p, id, g)) && adds && pattern) {
      const it = editor.project.plant.find((x) => x.id === id);
      if (it) pattern.first = Number(nextPinNumber(it)) || pattern.first;
    }
  }
  /** Its terminals with no id (v0.8 E384): *Hide terminal numbers* waits on them. */
  const noId = $derived(item ? terminalsWithoutId(item) : []);

  /**
   * A one-line edit (v0.9 E292): one that would delete a point asks first, naming it, *Keep* the default, as such an
   * edit may be by accident. Kept, the point stays with everything set on it, its terminals gone.
   */
  function oneLine(spec: string) {
    if (!item) return;
    const id = item.id;
    const drops = quickEntryDrops(editor.project, id, spec);
    if (!drops.length) return void editor.apply((p) => setQuickEntry(p, id, spec));
    const names = drops.length === 1 ? `the point ${drops[0]}` : `the points ${drops.slice(0, -1).join(", ")} and ${drops.at(-1)}`;
    editor.ask = {
      text: `This line leaves out ${names}: keep ${drops.length === 1 ? "it" : "them"}, with no terminals, or delete ${drops.length === 1 ? "it" : "them"}?`,
      answers: [
        { label: "Keep", run: () => editor.apply((p) => setQuickEntry(p, id, spec, true)) },
        { label: "Delete", run: () => editor.apply((p) => setQuickEntry(p, id, spec)) },
      ],
    };
  }
</script>

{#if item}
  {#if io && pattern}
    <section class="gen" class:shut={!genOpen}>
      <button class="sub fold" aria-expanded={genOpen} onclick={() => (genHand = { id, open: !genOpen })} title={genOpen ? "Fold it away" : "Its terminals made from a pattern"}>{genOpen ? "▾" : "▸"} Generate{#if !genOpen}<span class="says"> · {adds ? "add a run of channels to its list" : "make its list again from a pattern"}</span>{/if}</button>
      {#if genOpen}
      <div class="pattern">
        <label>Channels <input type="number" min="0" max="64" bind:value={pattern.channels} /></label>
        <label title="One channel's terminal ids in order, e.g. VO RET CO, IO C, Y ⊥. A dash uses up a number without making a terminal">One channel's terminals <input bind:value={pattern.ids} /></label>
        <label>First terminal number <input type="number" min="0" bind:value={pattern.first} /></label>
        <label>
          Form
          <select bind:value={pattern.form}>
            {#each FORM_GROUPS as g (g.value)}
              <optgroup label={g.label}>
                {#each POINT_FORMS.filter((f) => f.group === g.value) as f (f.value)}<option value={f.value as PointForm}>{f.label}{f.side ? `  → ${f.side}` : ""}</option>{/each}
              </optgroup>
            {/each}
          </select>
        </label>
        <label title="Group and point names, # for the channel number">Names <input bind:value={pattern.group} placeholder="DI#" /></label>
        <label title="The first channel's number: later than 1 where the maker numbers channels across the controller">Counting from <input type="number" min="0" bind:value={pattern.start} placeholder="1" /></label>
        <label title="The id of a terminal shared by several channels, e.g. a common ⊥">Shared terminal <input bind:value={pattern.shared} placeholder="e.g. C" /></label>
        <label title="How many channels share each shared terminal">serving <input type="number" min="1" bind:value={pattern.shareBy} placeholder="1" /> channels</label>
        {#if adds}
          <label title="A universal input takes a DI or an AI; a universal IO any of the four">Channels are
            <select value={pattern.universal ?? ""} onchange={(e) => pattern && (pattern.universal = (e.currentTarget.value || undefined) as ModulePattern["universal"])}>
              <option value="">As their form</option>
              <option value="in">Universal inputs: DI or AI</option>
              <option value="io">Universal IO: any</option>
            </select>
          </label>
        {/if}
        <!-- A controller's outputs (v0.8 E338, E339): their kind and the most each switches, given to every output made. -->
        {#if isDigitalOut(pattern.form)}
          <label title="A changeover relay, a relay with NO only, a transistor (DC only), a triac (24 V AC) or a solid-state relay: given to every output it makes, each overridable">Type
            <select value={pattern.outType ?? ""} onchange={(e) => pattern && (pattern.outType = (e.currentTarget.value || undefined) as ModulePattern["outType"])}>
              <option value="">Not said</option>
              {#each OUTPUT_TYPES as t (t.value)}<option value={t.value}>{t.label}</option>{/each}
            </select>
          </label>
        {/if}
        {#if isDigitalOut(pattern.form) || pattern.form === "supply-out"}
          <label title={pattern.form === "supply-out" ? "The most it can give, amps: Simulate and Check read what's wired to it against it" : "The most each output can switch, amps: Simulate and Check read what it switches against it"}>Max current
            <input type="number" min="0" step="any" value={pattern.maxA ?? ""} placeholder="–" onchange={(e) => pattern && (pattern.maxA = Number(e.currentTarget.value) > 0 ? Number(e.currentTarget.value) : undefined)} /> A
          </label>
        {/if}
      </div>
      {#if patternIds.length && patternRoles.length}
        <!-- A role for each terminal id of one channel, set by hand once and given to every channel (v0.6 E27). -->
        <div class="roles" title="What each terminal of a channel does in Simulate: set by hand, given to every channel Generate makes">
          <span class="rl">Roles</span>
          {#each patternIds as id (id)}
            <label>{id}
              <select value={pattern.roles?.[id] ?? ""} class:none={!pattern.roles?.[id]} onchange={(e) => setPatternRole(id, e.currentTarget.value)}>
                <option value="">– none –</option>
                {#each patternRoles as r (r.role)}<option value={r.role}>{r.label}</option>{/each}
              </select>
            </label>
          {/each}
        </div>
      {/if}
      <div class="line"><span class="says">{summary}</span><button onclick={generate} title={adds ? "Adds these channels to the list below; run it again for each kind" : "Replaces the list below"}>Generate</button></div>
      {/if}
    </section>
  {/if}
  <table>
    <thead><tr><th></th><th title="A whole number, the maker's reference">Number</th><th title="What's read at the terminal: L, N, COM, Y1. Several terminals can share one">Id</th><th>Group</th><th>Point</th><th title="A terminal, or a port drawn as its symbol in the box's place: Ethernet, USB">Shown as</th>{#if !plantItem}<th title="Each point's form, set where it is: a channel's, or a power or comms point's">Form</th>{/if}{#if plantItem}<th title="The return for the device's points that have no Return of their own: every plant common on it is linked inside it">Plant common</th>{/if}<th></th></tr></thead>
    <tbody>
      {#each item.terminals as t, i (t)}
        {@const pt = pointOf.get(t) ?? ""}
        {@const isPortRow = !!item.pins?.[t]?.shownAs}
        <tr
          class:over={overAt === i}
          ondragover={(e) => {
            if (dragging) {
              e.preventDefault();
              overAt = i;
            }
          }}
          ondrop={(e) => {
            e.preventDefault();
            drop(i);
          }}
        >
          <td class="grip" draggable="true" ondragstart={() => (dragging = t)} ondragend={() => ((dragging = null), (overAt = null))} title="Drag to reorder: the list is the order they're drawn along a view">⠿</td>
          <!-- A port has no number (v0.8 E31), nor has a terminal between Clear all numbers and Auto number: a dash.
               A number another terminal has swaps with it. -->
          <td><input value={numberOf(t)} placeholder="–" disabled={isPortRow} title={isPortRow ? "A port has no number: it's known by its id" : "A whole number, the maker's reference: a name goes in Id. One another terminal has swaps with it"} onchange={(e) => {
                // The rows are keyed by number, so after a swap this field's row shows the other terminal: set it from the project.
                const el = e.currentTarget;
                pin(t, { number: el.value });
                el.value = numberOf(t);
              }} /></td>
          <td><input value={item.pins?.[t]?.id ?? ""} onchange={(e) => pin(t, { id: e.currentTarget.value })} /></td>
          <!-- Empty, its point's name shows greyed (v0.9 E611, ruled 15:03), as the drawing reads it: typed only where it differs. -->
          <td><input value={item.pins?.[t]?.group ?? ""} placeholder={pt || ""} title={pt && !item.pins?.[t]?.group ? `Empty, it's grouped by its point, ${pt}, as the drawing reads it: type a group only where it differs` : undefined} onchange={(e) => pin(t, { group: e.currentTarget.value })} /></td>
          <td><input value={pt} list={`pts-${item.id}`} placeholder="–" onchange={(e) => pin(t, { point: e.currentTarget.value })} /></td>
          <td>
            <select value={item.pins?.[t]?.shownAs ?? ""} aria-label={`${terminalLabel(item, t)} shown as`} onchange={(e) => pin(t, { shownAs: (e.currentTarget.value || null) as PortKind | null })}>
              <option value="">Terminal</option>
              {#each PORT_KINDS as k (k.value)}<option value={k.value}>{k.label}</option>{/each}
            </select>
          </td>
          {#if !plantItem}
            <td class="form">
              {#each formRow.get(t) ?? [] as q (q.name)}
                <select value={q.form} aria-label={`${q.name}'s form`} title={`${q.name}'s form`} onchange={(e) => editor.apply((p) => updatePoint(p, item.id, q.name, { form: e.currentTarget.value as PointForm, formByHand: true }))}>
                  {#if q.form === "none"}<option value="none" disabled>Its form…</option>{/if}
                  {#each FORM_GROUPS as g (g.value)}
                    <optgroup label={g.label}>{#each POINT_FORMS.filter((f) => f.group === g.value) as f (f.value)}<option value={f.value}>{f.label}{f.side ? `  → ${f.side}` : ""}</option>{/each}</optgroup>
                  {/each}
                </select>
              {/each}
            </td>
          {/if}
          {#if plantItem}<td class="common"><input type="checkbox" checked={item.pins?.[t]?.common === true} aria-label={`${terminalLabel(item, t)} is a plant common`} onchange={(e) => pin(t, { common: e.currentTarget.checked })} /></td>{/if}
          <td><button class="x" title="Delete this terminal: the others keep their numbers" onclick={() => editor.apply((p) => deletePin(p, item.id, t))}>✕</button></td>
        </tr>
      {/each}
      <tr
        class="end"
        class:over={overAt === item.terminals.length}
        ondragover={(e) => {
          if (dragging) {
            e.preventDefault();
            overAt = item.terminals.length;
          }
        }}
        ondrop={(e) => {
          e.preventDefault();
          drop(item.terminals.length);
        }}
      ><td colspan={8}></td></tr>
    </tbody>
  </table>
  <datalist id={`pts-${item.id}`}>{#each item.points ?? [] as p (p.name)}<option value={p.name}></option>{/each}</datalist>
  <!-- Hide terminal numbers (v0.7 E4): every terminal shows its id alone. Ticked only once every terminal has one (v0.8 E384): greyed till then, saying which have none. -->
  <label
    class="port"
    class:off={noId.length > 0 && !item.hideNumbers}
    title={noId.length && !item.hideNumbers ? `Give ${noId.length === 1 ? "terminal" : "terminals"} ${noId.map((t) => terminalName(item, t) || "–").join(", ")} an id first: with numbers hidden, every terminal shows its id` : "Every terminal shows its id alone on every view, with no box"}
  >
    <input type="checkbox" checked={item.hideNumbers === true} disabled={noId.length > 0 && !item.hideNumbers} onchange={(e) => editor.apply((p) => updatePlant(p, item.id, { hideNumbers: e.currentTarget.checked }))} /> Hide terminal numbers
    {#if noId.length && !item.hideNumbers}<span class="why">{noId.length === 1 ? "terminal" : "terminals"} {noId.map((t) => terminalName(item, t) || "–").join(", ")} {noId.length === 1 ? "has" : "have"} no id</span>{:else if noId.length}<span class="why warn">numbers still drawn: {noId.map((t) => terminalName(item, t) || "–").join(", ")} {noId.length === 1 ? "has" : "have"} no id</span>{/if}
  </label>
  <div class="line">
    <button onclick={addTerminal} title="A terminal numbered one more than the highest">Add terminal</button>
    <!-- Numbering a list (v0.8 E31): drag the rows into order, clear, then auto number. A port is passed over. -->
    <button class="danger" onclick={() => editor.apply((p) => clearTerminalNumbers(p, item.id))} title="Takes the number off every terminal in the list (a port has none). Auto number then numbers them in list order">Clear all numbers</button>
    <button onclick={() => editor.apply((p) => autoNumberTerminals(p, item.id))} title="Numbers each terminal that has none, down the list from 1, carrying on from any terminal that has a number. A terminal with a number is never changed">Auto number</button>
    <span class="hint">A point name not used yet makes a point, marked in Design until its form is set.</span>
  </div>
  {#if ports.length}
    <!-- A group can be a serial port (v0.4.x M7): a network on it is built from the wiring. A channel's group isn't offered. -->
    <div class="sub">Serial ports</div>
    {#each ports as g (g)}
      <label class="port"><input type="checkbox" checked={portGroups(item).includes(g)} onchange={(e) => editor.apply((p) => setGroupPort(p, item.id, g, e.currentTarget.checked))} /> {g} is a serial port (RS485…)</label>
    {/each}
  {/if}
  <label class="oneline" title="Each point and its terminals, | between: a name is a terminal's id, numbered on from the highest; a whole number is its number. Typing or pasting here changes the list above">
    In one line
    <input class="mono" value={formatQuickEntry(item)} placeholder="e.g. Mains: L N E | Enable: 1 2 | Run: COM NO" onchange={(e) => oneLine(e.currentTarget.value)} />
  </label>
{/if}

<style>
  /* A module point's form (v0.9 E294), on its first terminal's row. */
  td.form select {
    width: 12em;
    font-size: 12px;
  }
  .hint {
    font-size: 12px;
    color: var(--text-3);
  }
  .sub {
    font-size: 12px;
    font-weight: 600;
    color: var(--text-2);
    margin: 6px 0 4px;
  }
  .gen {
    border: 1px solid var(--line);
    border-radius: 5px;
    padding: 6px 8px;
    margin-bottom: 8px;
    background: var(--raised);
  }
  .gen.shut {
    padding: 2px 8px;
  }
  .sub.fold {
    display: block;
    width: 100%;
    padding: 2px 0;
    margin: 0;
    border: 0;
    background: none;
    text-align: left;
    cursor: pointer;
  }
  .sub.fold .says {
    font-weight: 400;
    margin-left: 4px;
    color: var(--text-3);
  }
  .pattern {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 6px 12px;
  }
  .pattern label {
    display: flex;
    gap: 6px;
    align-items: center;
    font-size: 12px;
    color: var(--text-2);
  }
  .pattern input,
  .pattern select {
    flex: 1;
    min-width: 0;
  }
  .line {
    display: flex;
    gap: 8px;
    align-items: center;
    margin-top: 6px;
  }
  .roles {
    display: flex;
    flex-wrap: wrap;
    gap: 4px 12px;
    align-items: center;
    margin-top: 6px;
    font-size: 12px;
    color: var(--text-2);
  }
  .roles label {
    display: flex;
    gap: 4px;
    align-items: center;
  }
  .roles .rl {
    font-weight: 500;
  }
  .roles select.none {
    color: var(--text-3);
    font-style: italic;
  }
  td.common {
    text-align: center;
  }
  td.common input {
    width: auto;
  }
  .says {
    flex: 1;
    font-size: 12px;
    color: var(--text);
  }
  table {
    width: 100%;
    border-collapse: collapse;
    font-size: 13px;
  }
  th {
    text-align: left;
    font-weight: 500;
    color: var(--text-3);
    font-size: 12px;
    padding: 2px 4px;
  }
  td {
    padding: 1px 4px;
  }
  td input {
    width: 100%;
    box-sizing: border-box;
  }
  tr.over td {
    box-shadow: inset 0 2px 0 var(--accent);
  }
  tr.end td {
    height: 6px;
  }
  .grip {
    cursor: grab;
    color: var(--text-3);
    width: 1em;
    user-select: none;
  }
  .x {
    border: none;
    background: none;
    color: var(--error);
  }
  .port.off {
    color: var(--text-3);
  }
  .why {
    margin-left: 6px;
    font-size: 12px;
    color: var(--text-3);
  }
  .why.warn {
    color: var(--warn);
  }
  .port {
    display: flex;
    gap: 6px;
    align-items: center;
    font-size: 12px;
  }
  .oneline {
    display: flex;
    flex-direction: column;
    gap: 2px;
    font-size: 12px;
    color: var(--text-2);
    margin-top: 10px;
    border-top: 1px solid var(--line);
    padding-top: 8px;
  }
  .mono {
    font-family: ui-monospace, Consolas, monospace;
  }
</style>

