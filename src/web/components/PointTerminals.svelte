<script lang="ts">
  /**
   * A point's terminals in its Properties (v0.6 E27, E14): each terminal's
   * role, picked by hand from those its form offers; the plant common it
   * returns on when it has no Return; what's missing to simulate, in amber;
   * and a quick reference the ? opens in place. Shared by a plant's point
   * (Design) and a module's (Controller), so a point is set up one way.
   */
  import { DRAWN_ONLY, POINT_ROLES, ROLE_NOTES, type IoPoint, type PinRole, type PlantItem, type PointForm } from "../../core/model";
  import { addPointPin, movePin, takeOffPin, tickPointPin, updatePoint } from "../../core/ops";
  import { nameOrNumber } from "../../core/pointterms";
  import { pinWiredAt, pinWiredText, rolesFor } from "../../core/modules";
  import { ROLE_WORDS, commonsOffered, formLabel, plantCommons, roleNotices, signalPins } from "../../core/points";
  import { pointVoltage } from "../../core/voltage";
  import { idsOffered, ID_SYMBOLS } from "../../core/termids";
  import { terminalLabel } from "../../core/terminals";
  import type { Editor } from "../editor.svelte";

  let { editor, item, point, bare = false }: { editor: Editor; item: PlantItem; point: IoPoint; /** Under a line that's its heading already. */ bare?: boolean } = $props();

  /** Its form's roles; a module's digital output's by its kind (v0.9 E61): IN, NO, and NC on a changeover relay only. */
  const offered = $derived(rolesFor(editor.project, item, point));
  /** Its form's own roles, then those drawn only (v0.9 E611: *Earth*, *FE*), after a thin rule, dashed: not required. */
  const own = $derived(offered.filter((r) => !DRAWN_ONLY.has(r.role)));
  const drawn = $derived(offered.filter((r) => DRAWN_ONLY.has(r.role)));
  const setRole = (pin: string, role: PinRole | "") => editor.apply((p) => updatePoint(p, item.id, point.name, { roles: { [pin]: role } }));

  /**
   * A role's cap (v0.9 E611, ruled 13:21 and 14:13): *Line* on up to three terminals (a three-phase supply, 3-wire or
   * 4-wire), *Earth* and *FE* on any number, every other role on one.
   */
  const capOf = (r: PinRole) => (DRAWN_ONLY.has(r) ? Infinity : r === "line" ? 3 : 1);
  /** The point's other terminals with a role. */
  const holders = (r: PinRole, pin: string) => point.pins.filter((t) => t !== pin && point.roles?.[t] === r);
  /** At its cap on the point's other terminals: greyed here, still clickable, and a click moves it (14:09). */
  const full = (r: PinRole, pin: string) => holders(r, pin).length >= capOf(r);
  /** The order roles are given in while the step is open, the latest last: what a move takes from first (last in, first out). */
  let given: { pin: string; role: PinRole }[] = $state([]);
  /** The list's order, for the bottommost where the step's own order doesn't say: a plant's terminals, a module's point's. */
  const listed = (t: string) => (item.module ? point.pins.indexOf(t) : item.terminals.indexOf(t));
  /**
   * A role's chip clicked (v0.9 E611): picked again, it's let go; under its cap, given here as before; at its cap, given
   * here and taken off the latest it was given to (the step's order, else the bottommost), one undo, that terminal left
   * with no role till it's given another.
   */
  function pickRole(pin: string, r: PinRole) {
    if (point.roles?.[pin] === r) {
      given = given.filter((g) => g.pin !== pin);
      return setRole(pin, "");
    }
    const others = holders(r, pin);
    if (others.length >= capOf(r)) {
      const latest = [...given].reverse().find((g) => g.role === r && others.includes(g.pin))?.pin ?? [...others].sort((a, b) => listed(b) - listed(a))[0]!;
      if (!editor.apply((p) => updatePoint(p, item.id, point.name, { roles: { [pin]: r, [latest]: "" } }))) return;
      given = given.filter((g) => g.pin !== latest);
    } else if (!setRole(pin, r)) return;
    given = [...given.filter((g) => g.pin !== pin), { pin, role: r }];
  }

  /**
   * A plant's terminals, every one, to tick (v0.9 E306; before it only those given the point's name in its terminals
   * showed): ticking ties one to this point, moving it off another (the list says so, *moved from Alarm*); unticking
   * frees it from this point. *New terminal* adds one to the plant, ticked, without leaving the step. A module's are its
   * Terminals window's, as before.
   */
  let moved: Record<string, string> = $state({});
  /** The other point a terminal is on, if any. */
  const onOther = (t: string) => (item.points ?? []).find((q) => q.name !== point.name && q.pins.includes(t))?.name;
  /**
   * The commons from the plant's other points (v0.9 E611, ruled 15:11 and 15:16), each with its point and its role there:
   * listed with the point's own terminals and the free ones; a terminal another point has for anything else isn't.
   */
  const shared = $derived(commonsOffered(editor.project, item, point));
  /** The rows: its own terminals, the free ones, and the commons it's offered, in the plant's order. */
  const rows = $derived(item.terminals.filter((t) => point.pins.includes(t) || !onOther(t) || shared.has(t)));
  function tickPin(t: string, on: boolean) {
    // A common from another point is shared, kept where it is; anything else ticked here is this point's alone.
    const share = shared.has(t);
    const from = on && !share ? onOther(t) : undefined;
    if (!editor.apply((p) => tickPointPin(p, item.id, point.name, t, on, share))) return;
    if (on && from) moved = { ...moved, [t]: from };
    else if (!on) {
      const { [t]: _gone, ...rest } = moved;
      moved = rest;
    }
  }
  /** *+ New terminal*: added, ticked, and its name box open (v0.9 E530). */
  function newTerminal() {
    let n = "";
    if (editor.apply((p) => void (n = addPointPin(p, item.id, point.name))) && n) naming = n;
  }
  /**
   * Named in place (v0.9 E530, as drafted): a click on its name types over it; Enter or a click away keeps it, Esc leaves
   * it. The same as its *Name* in the terminals table: a whole number is its number (`nameOrNumber`, v0.9 E843).
   */
  let naming: string | null = $state(null);
  /**
   * The ids offered by context (v0.9 E611, ruled 15:03): those that fit its role and the point's voltage, a dropdown on
   * its box, taken by a pick and never filled in by itself; a symbol picker beside it adds to what's typed.
   */
  /** With no role yet, every role the form offers is drawn on, each id saying whose it is. */
  const ids = (t: string): { id: string; of: PinRole }[] => {
    const v = pointVoltage(editor.project, item, point)?.text ?? point.signal;
    const mine = point.roles?.[t];
    const seen = new Set<string>();
    return (mine ? [mine] : offered.map((r) => r.role)).flatMap((r) => idsOffered(r, point.form, v).map((id) => ({ id, of: r }))).filter((x) => !seen.has(x.id) && !!seen.add(x.id));
  };
  function pickId(e: MouseEvent, t: string, id: string) {
    e.preventDefault();
    keepName(t, id);
  }
  let symbols = $state(false);
  let nameBox: HTMLInputElement | undefined = $state();
  function addSymbol(e: MouseEvent, y: string) {
    // Pressed, not clicked: the box keeps the keyboard, so what's typed isn't kept before the symbol's in.
    e.preventDefault();
    if (!nameBox) return;
    const at = nameBox.selectionStart ?? nameBox.value.length;
    nameBox.setRangeText(y, at, nameBox.selectionEnd ?? at, "end");
  }
  function keepName(t: string, v: string) {
    if (naming !== t) return;
    naming = null;
    symbols = false;
    if (v.trim() !== (item.pins?.[t]?.id ?? "")) editor.apply((p) => void nameOrNumber(p, item.id, t, v));
  }
  function nameKey(e: KeyboardEvent & { currentTarget: HTMLInputElement }, t: string) {
    if (e.key === "Enter") {
      e.preventDefault();
      keepName(t, e.currentTarget.value);
    } else if (e.key === "Escape") {
      // Left as it was; Esc goes no further.
      e.preventDefault();
      naming = null;
      symbols = false;
    }
  }
  /** Its box takes the keyboard as it opens, its name picked to type over. */
  const grab = (el: HTMLInputElement) => {
    el.focus();
    el.select();
  };
  /**
   * Its × (v0.9 E471, ruled 25 Dec 2026, 17:02, on mock-up 14): taken off the plant, as *+ New terminal* adds one; one
   * wired on a sheet greyed, its hover saying where it's drawn, and pressed it says so again rather than acting.
   */
  const wiredAt = (t: string) => pinWiredAt(editor.project, item.id, t);
  function takeOff(t: string) {
    const at = wiredAt(t);
    if (at) return editor.flash(`${terminalName(t, point.name)}: ${pinWiredText(at)}`);
    if (editor.apply((p) => takeOffPin(p, item.id, t))) {
      const { [t]: _gone, ...rest } = moved;
      moved = rest;
    }
  }

  /**
   * Put in order in the card (v0.9 E529, as drafted): a row's grip dragged moves the terminal in its plant's list, as the
   * terminals table at the page's foot does (the order its view draws them in and they're listed in), the rest closing up.
   */
  let dragging: string | null = $state(null);
  let overAt: number | null = $state(null);
  function drop(at: number) {
    const t = dragging;
    dragging = null;
    overAt = null;
    if (!t) return;
    const from = item.terminals.indexOf(t);
    if (from < 0 || at === from || at === from + 1) return;
    editor.apply((p) => movePin(p, item.id, t, at > from ? at - 1 : at));
  }
  const overIt = (e: DragEvent, i: number) => {
    if (!dragging) return;
    e.preventDefault();
    overAt = i;
  };

  /** The quick reference on terminals' roles (v0.6 E27): the form picked, or every form. */
  let roleRef: "" | "form" | "all" = $state("");

  /** A terminal as Properties shows it (v0.7 E4): by its id, else its number; a repeated id told apart in brackets. */
  function terminalName(t: string, name: string): string {
    void name;
    return terminalLabel(item, t);
  }

  /** "a volt-free contact", "an analogue input". */
  const aForm = (f: PointForm) => {
    const l = formLabel(f).toLowerCase();
    return `${"aeiou".includes(l[0]) ? "an" : "a"} ${l}`;
  };

  /** The forms the reference's All forms puts together, as the spec's table does. */
  const REF_FORMS: { label: string; form: PointForm }[] = [
    { label: "Volt-free contact", form: "contact" },
    { label: "Dry input", form: "dry-in" },
    { label: "Digital output or input (voltage)", form: "powered-in" },
    { label: "Analogue output or input", form: "analogue-in" },
    { label: "Power input, output or in/out", form: "supply-in" },
    { label: "Comms", form: "comms" },
  ];
</script>

{#snippet chips(t: string)}
  <!-- Its form's own roles, a thin rule, then Earth or FE dashed: drawn only, not required (v0.9 E611). A role at its cap
       on the point's other terminals greys, and a click still gives it here, moving it. -->
  {#each own as r (r.role)}{@const on = point.roles?.[t] === r.role}<button type="button" class="chip" class:on class:full={!on && full(r.role, t)} title={!on && full(r.role, t) ? `${r.does}. On ${holders(r.role, t).map((h) => terminalName(h, point.name)).join(", ")}: a click moves it here` : r.does} onclick={() => pickRole(t, r.role)}>{r.label}</button>{/each}
  {#if drawn.length}<span class="drawn">{#if own.length}<span class="rule" aria-hidden="true"></span>{/if}{#each drawn as r (r.role)}<button type="button" class="chip dashed" class:on={point.roles?.[t] === r.role} title="{r.does}: not required for Check or Simulate" onclick={() => pickRole(t, r.role)}>{r.label}</button>{/each}</span>{/if}
{/snippet}

<div class="section" class:bare>{#if !bare}Terminals{/if}
  {#if point.form !== "none"}<button class="q" class:on={!!roleRef} aria-pressed={!!roleRef} title="What each role does, and how to set a point up" onclick={() => (roleRef = roleRef ? "" : "form")}>?</button>{/if}
</div>
{#if roleRef && point.form !== "none"}
  <!-- The quick reference (v0.6 E27): its words sit with the roles, so the list, this and the spec agree. -->
  <div class="roleref">
    {#if roleRef === "all"}
      <div class="refhead"><strong>Roles: all forms</strong><button class="x" title="Back to this form's roles" onclick={() => (roleRef = "form")}>×</button></div>
      {#each REF_FORMS as rf (rf.form)}
        <div class="refform">{rf.label}</div>
        {#if POINT_ROLES[rf.form].length}
          {#each POINT_ROLES[rf.form] as r (r.role)}<div class="refrole"><span>{r.label}</span><span>{r.does}</span></div>{/each}
        {:else}<div class="refrole"><span>No roles: not simulated</span></div>{/if}
      {/each}
    {:else}
      <div class="refhead"><strong>Roles for {aForm(point.form)}</strong></div>
      {#if offered.length}
        {#each offered as r (r.role)}<div class="refrole"><span>{r.label}</span><span>{r.does}.</span></div>{/each}
      {:else}<div class="refrole"><span>No roles: not simulated</span></div>{/if}
      <ul>{#each ROLE_NOTES as n (n)}<li>{n}</li>{/each}</ul>
      <button class="link" onclick={() => (roleRef = "all")}>All forms…</button>
    {/if}
  </div>
{/if}
{#if !item.module}
  <div class="ticks" role="group" aria-label="{point.name}'s terminals">
    {#each rows as t (t)}
      {@const i = item.terminals.indexOf(t)}
      {@const mine = point.pins.includes(t)}
      {@const common = shared.get(t)}
      {@const at = wiredAt(t)}
      <!-- svelte-ignore a11y_no_static_element_interactions -->
      <div class="trow" class:mine class:over={overAt === i} class:lifted={dragging === t} ondragover={(e) => overIt(e, i)} ondrop={(e) => (e.preventDefault(), drop(i))}>
        <!-- Its grip (v0.9 E529): dragged, the terminal moves in its plant's list, as the terminals table's does. -->
        <span class="grip" draggable="true" role="presentation" ondragstart={(e) => ((dragging = t), e.dataTransfer?.setData("text/plain", t))} ondragend={() => ((dragging = null), (overAt = null))} title="Drag to put it in order: the order the plant's view draws its terminals in, as its terminals table has them">⠿</span>
        <input type="checkbox" checked={mine} onchange={(e) => tickPin(t, e.currentTarget.checked)} aria-label="{terminalName(t, point.name)} on {point.name}" />
        <!-- Its name, typed over in place (v0.9 E530): its Id, as the terminals table's box sets it. -->
        {#if naming === t}
          <input class="tname" bind:this={nameBox} value={item.pins?.[t]?.id ?? ""} placeholder={t} aria-label="{terminalName(t, point.name)}'s name" use:grab onkeydown={(e) => nameKey(e, t)} onblur={(e) => keepName(t, e.currentTarget.value)} />
          {#if ids(t).length}<span class="symwrap" data-keep-edit><span class="syms names" role="group" aria-label="Usual names">{#each ids(t) as x (x.id)}<button type="button" title="{ROLE_WORDS[x.of]}: name it {x.id}" onmousedown={(e) => pickId(e, t, x.id)}>{x.id}{#if !point.roles?.[t]} <span class="dim">{ROLE_WORDS[x.of]}</span>{/if}</button>{/each}</span></span>{/if}
          <!-- The symbol picker (v0.9 E611, 15:03): pressed, a symbol goes in where the cursor is. -->
          <span class="symwrap" data-keep-edit><button type="button" class="sym" class:on={symbols} title="A symbol, added to what's typed" aria-label="Symbols" onmousedown={(e) => (e.preventDefault(), (symbols = !symbols))}>⊥</button>
          {#if symbols}<span class="syms" role="group" aria-label="Symbols">{#each ID_SYMBOLS as y (y)}<button type="button" onmousedown={(e) => addSymbol(e, y)}>{y}</button>{/each}</span>{/if}</span>
        {:else}
          <button type="button" class="pin tick" title="Its name: click to type over it (its Id in the terminals table)" onclick={() => (naming = t)}>{terminalName(t, point.name)}</button>
        {/if}
        {#if mine && moved[t]}<span class="was">moved from {moved[t]}</span>{:else if !mine && common}<span class="was" title="{common.point}'s {ROLE_WORDS[common.role]}: ticked, it's shared, kept there too">{common.point}</span><span class="chip on held" title="Its role on {common.point}">{ROLE_WORDS[common.role]}</span>{/if}
        {#if mine && offered.length}
          <!-- Its role as chips (v0.8 E346), from its form's roles; picked again, it's let go. -->
          <span class="chips" role="group" aria-label="{terminalName(t, point.name)}'s role">{@render chips(t)}</span>
        {/if}
        {#if mine && common}<span class="was also" title="Shared with {common.point}, its {ROLE_WORDS[common.role]} there">also {common.point} · {ROLE_WORDS[common.role]}</span>{/if}
        <button type="button" class="x off-plant" class:held={!!at} aria-disabled={at ? "true" : undefined} aria-label="Take {terminalName(t, point.name)} off the plant" title={at ? pinWiredText(at) : "Take it off the plant: the others keep their numbers"} onclick={() => takeOff(t)}>×</button>
      </div>
    {:else}
      <p class="hint">The plant has no terminals yet.</p>
    {/each}
    <!-- Below the last row, where a terminal is dropped to go last (v0.9 E529). -->
    {#if item.terminals.length}<!-- svelte-ignore a11y_no_static_element_interactions --><div class="tend" class:over={overAt === item.terminals.length} ondragover={(e) => overIt(e, item.terminals.length)} ondrop={(e) => (e.preventDefault(), drop(item.terminals.length))}></div>{/if}
    <button class="small newterm" onclick={newTerminal} title="A terminal added to the plant, its next number, ticked for this point">+ New terminal</button>
  </div>
  {@const sp = signalPins(point)}
  {@const commons = plantCommons(item)}
  {#if offered.length && sp.sig && !sp.ret && commons.length && point.form !== "contact" && point.form !== "dry-in" && point.form !== "supply-in" && point.form !== "supply-out" && point.form !== "supply-io"}
    <div class="pinrole ret"><span>Return</span><span>{commons.map((c) => terminalName(c, point.name)).join(", ")}, the plant common</span></div>
  {/if}
{:else if !point.pins.length}
  <p class="hint">None yet.</p>
{:else if offered.length}
  {#each point.pins as x (x)}
    <!-- Its role as chips (v0.8 E346: no drop-down in a set-up), from its form's roles; picked again, it's let go. -->
    <div class="pinrole chips" role="group" aria-label="{terminalName(x, point.name)}'s role">
      <span class="pin">{terminalName(x, point.name)}</span>
      {@render chips(x)}
    </div>
  {/each}
  {@const sp = signalPins(point)}
  {@const commons = plantCommons(item)}
  {#if sp.sig && !sp.ret && commons.length && point.form !== "contact" && point.form !== "dry-in" && point.form !== "supply-in" && point.form !== "supply-out" && point.form !== "supply-io"}
    <div class="pinrole ret"><span>Return</span><span>{commons.map((c) => terminalName(c, point.name)).join(", ")}, the plant common</span></div>
  {/if}
{:else}
  <p class="hint">{point.pins.map((x) => terminalName(x, point.name)).join("  ")}</p>
{/if}
<!-- A terminal with no role is told what to do, not that it's needed (v0.9 E611, 13:28). -->
{#each roleNotices(item, point) as m (m)}<p class="amber">{m}.</p>{/each}
{#if item.module}
  <!-- A module's terminals are its window's (v0.5 A67); a plant's are on its page, under its points (v0.8 E277). -->
  <div class="line terms">
    <span></span>
    <button onclick={() => editor.openTerminals(item.id)} title="Where a terminal is given to a point">Terminals…</button>
  </div>
{/if}

<style>
  .section.bare {
    float: right;
    margin: 0;
    padding: 0;
    border: none;
  }
  /* Every terminal, to tick (v0.9 E306): its tick and name, where else it is, and once ticked its role's chips. */
  .ticks {
    display: flex;
    flex-direction: column;
    gap: 2px;
    margin: 4px 0;
  }
  .trow {
    display: flex;
    flex-wrap: nowrap;
    align-items: center;
    gap: 4px 8px;
    min-height: 24px;
  }
  /* Its grip (v0.9 E529), as the terminals table's; where a dragged terminal lands, a line above the row. */
  .trow .grip {
    flex: none;
    cursor: grab;
    color: var(--text-3);
    user-select: none;
    font-size: 12px;
    line-height: 1;
  }
  .trow.lifted {
    opacity: 0.5;
  }
  .trow.over,
  .tend.over {
    box-shadow: inset 0 2px 0 var(--accent);
  }
  .tend {
    height: 6px;
  }
  .trow .tick {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    /* Narrower with the × at the row's end (v0.9 E471), so a power point's five roles keep to one line. */
    min-width: 3.5em;
    font-size: 12px;
  }
  /* Its name, a click typing over it (v0.9 E530), looking it at rest: a faint dashed line under it (v0.9 E596). */
  .trow button.tick {
    border: 1px solid transparent;
    border-bottom: 1px dashed var(--text-3);
    border-radius: 3px;
    background: none;
    padding: 0 3px;
    color: var(--text);
    cursor: text;
    text-align: left;
  }
  .trow button.tick:hover {
    border-color: var(--line-strong);
    border-style: solid;
  }
  .trow .tname {
    width: 6em;
    font-size: 12px;
    padding: 0 3px;
  }
  .trow .was {
    font-size: 12px;
    color: var(--text-3);
  }
  /* Its × at the row's right (v0.9 E471); greyed where it's wired on a sheet, its hover saying where. */
  .trow .off-plant {
    flex: none;
    margin-left: auto;
    border: none;
    background: none;
    padding: 0 4px;
    font-size: 14px;
    line-height: 1;
    color: var(--text-2);
    cursor: pointer;
  }
  .trow .off-plant:hover:not(.held) {
    color: var(--error);
  }
  .trow .off-plant.held {
    color: var(--text-3);
    opacity: 0.5;
    cursor: default;
  }
  .trow .chips {
    display: inline-flex;
    flex-wrap: wrap;
    gap: 4px;
    /* Its chips wrap among themselves, so the × keeps to the row's right (v0.9 E471). */
    flex: 1 1 0;
    min-width: 0;
  }
  .newterm {
    align-self: flex-start;
    margin-top: 4px;
  }
  .small {
    font-size: 12px;
    padding: 2px 8px;
  }
  .pinrole.chips {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 4px;
    margin: 4px 0;
  }
  .pinrole.chips .pin {
    min-width: 4em;
    font-size: 12px;
    color: var(--text-2);
  }
  .chip {
    border: 1px solid var(--line-strong);
    border-radius: 12px;
    padding: 1px 9px;
    font-size: 12px;
    background: var(--panel);
  }
  .chip.on {
    border-color: var(--accent);
    background: var(--picked);
    color: var(--on-picked);
  }
  /* At its cap on another terminal (v0.9 E611): greyed, still clickable, a click moving it here. */
  .chip.full {
    color: var(--text-3);
    border-color: var(--line);
  }
  /* A common from another point (v0.9 E611): its role there, picked and greyed, not this point's to change. */
  .chip.held {
    opacity: 0.55;
    cursor: default;
  }
  .trow .was.also {
    font-style: italic;
  }
  /* The id box's symbol picker (v0.9 E611): a button by the box, its symbols in a row once it's open. */
  .sym {
    flex: none;
    border: 1px solid var(--line-strong);
    border-radius: 3px;
    background: var(--panel);
    padding: 0 5px;
    font-size: 12px;
    line-height: 18px;
  }
  .sym.on {
    border-color: var(--accent);
    color: var(--accent);
  }
  /* Its symbols drop under the button, over the rows below, so the row keeps its width. */
  .symwrap {
    position: relative;
    flex: none;
  }
  .syms {
    position: absolute;
    top: calc(100% + 2px);
    left: 0;
    z-index: 5;
    display: inline-flex;
    gap: 2px;
    padding: 3px;
    border: 1px solid var(--line-strong);
    border-radius: 4px;
    background: var(--panel);
    box-shadow: 0 2px 6px var(--shadow);
  }
  .syms.names {
    left: -6.6em;
    width: max-content;
    max-width: 260px;
    flex-wrap: wrap;
  }
  .syms .dim {
    color: var(--text-3);
  }
  .syms button {
    border: 1px solid var(--line);
    border-radius: 3px;
    background: var(--panel);
    padding: 0 4px;
    font-size: 12px;
    min-width: 18px;
  }
  /* Drawn only (v0.9 E611): Earth and FE dashed, after a thin rule, as not required. */
  .chip.dashed {
    border-style: dashed;
  }
  /* The rule and what's drawn only wrap together, so the rule always leads them. */
  .drawn {
    display: inline-flex;
    align-items: stretch;
    gap: 4px;
  }
  .rule {
    width: 1px;
    margin: 2px 2px;
    background: var(--line-strong);
  }
  .section {
    margin-top: 6px;
    font-size: 12px;
    color: var(--text-2);
    border-top: 1px solid var(--line);
    padding-top: 8px;
  }
  .hint {
    margin: 0;
    font-size: 12px;
    color: var(--text-3);
  }
  .line {
    display: flex;
    gap: 4px;
    align-items: center;
  }
  .terms span {
    flex: 1;
  }
  .section .q {
    margin-left: 6px;
    width: 18px;
    height: 18px;
    padding: 0;
    border-radius: 50%;
    border: 1px solid var(--accent);
    background: var(--panel);
    color: var(--accent);
    font-size: 11px;
    font-weight: 600;
    line-height: 16px;
    cursor: pointer;
  }
  .section .q.on {
    background: var(--fill);
    color: var(--on-fill);
  }
  .roleref {
    border: 1px solid var(--line);
    background: var(--raised);
    border-radius: 5px;
    padding: 6px 8px;
    font-size: 12px;
    color: var(--text);
  }
  .roleref .refhead {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 4px;
  }
  .roleref .refhead .x {
    border: none;
    background: none;
    color: var(--text-3);
    cursor: pointer;
  }
  .roleref .refform {
    font-weight: 600;
    margin-top: 4px;
  }
  .roleref .refrole {
    display: grid;
    grid-template-columns: 8.4em 1fr;
    gap: 6px;
    padding-left: 2px;
  }
  .roleref .refrole span:first-child {
    font-weight: 500;
  }
  .roleref ul {
    margin: 6px 0 4px;
    padding-left: 14px;
  }
  .pinrole {
    display: grid;
    grid-template-columns: 6em 1fr;
    gap: 6px;
    align-items: center;
    font-size: 13px;
  }
  .pinrole.ret {
    font-size: 12px;
    color: var(--text-2);
  }
  .amber {
    margin: 0;
    font-size: 12px;
    color: var(--warn);
  }
</style>
