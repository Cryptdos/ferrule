<script lang="ts">
  /**
   * A module's terminals (ruled 30 Dec 2026, 13:25): two sections, *Generate* at the left, folded to its edge or opened, its
   * pattern a line a setting; and every terminal at the right, on the same grid a plant's and a device's are.
   */
  import { untrack } from "svelte";
  import type { GridOption, GridRow } from "../../core/grid";
  import { FORM_GROUPS, OUTPUT_TYPES, POINT_FORMS, type PinRole, type PointForm } from "../../core/model";
  import { generateAdds, generatePins, giveChannelRoles, isDigitalOut, moduleType, patternSummary, rolesFor, type ModulePattern } from "../../core/modules";
  import { generateModule } from "../../core/controllers";
  import { PORT_SORTS, POWER_SETS, SORT_TERMS, namePorts, namedAsPorts, plainPorts, portsOf, powerText, setModulePower, setPortTerms, setPorts, setSockets, socketKinds, sortInfo, type PortHow, type PortSort } from "../../core/moduleports";
  import { autoNumberTerminals, clearTerminalNumbers, nextPinNumber, updatePlant } from "../../core/ops";
  import { terminalName, terminalsWithoutId } from "../../core/terminals";
  import type { Editor } from "../editor.svelte";
  import { patternFrom } from "../modulepattern";
  import PropGrid from "./PropGrid.svelte";
  import TermsGrid from "./TermsGrid.svelte";

  let { editor, id }: { editor: Editor; id: string } = $props();
  const item = $derived(editor.project.plant.find((p) => p.id === id));
  const io = $derived(!!item?.module && moduleType(item.module.type).io);
  /** A host's adds a run of one kind of channel to its list; an IO module's makes the list again. */
  const adds = $derived(!!item?.module && generateAdds(item.module.type));
  let pattern = $state<ModulePattern | null>(null);
  let patternFor = "";
  $effect.pre(() => {
    if (!item?.module || patternFor === item.id) return;
    patternFor = item.id;
    pattern = patternFrom(item);
  });
  /** A host, an adapter or a power supply: set up by what it has (E751), its power and its ports, not a pattern's channels. */
  const has = $derived(!!item?.module && !moduleType(item.module.type).channels);
  /** Open while it has no terminals, folded once it has (v0.9 E199); what it has, always; by hand, as left. */
  let hand = $state<boolean | null>(null);
  const open = $derived(hand ?? (has || !item?.terminals.length));

  const opt = (value: string, label = value, says?: string): GridOption => ({ value, label, ...(says ? { says } : {}) });
  const forms: GridOption[] = FORM_GROUPS.flatMap((g) => POINT_FORMS.filter((f) => f.group === g.value).map((f) => ({ value: f.value, label: f.label, says: f.hint, group: g.label })));
  /** One channel's terminal names, each once, for what each does. */
  const names = $derived(pattern ? [...new Set(pattern.ids.split(/\s+/).filter((x) => x && x !== "-"))] : []);
  const roles = $derived(pattern ? rolesFor(undefined, item, { form: pattern.form }, pattern.outType) : []);
  /** What each of a channel's terminals is given by itself (E747), where nothing's said of them. */
  const given = $derived.by((): Record<string, string> => {
    if (!pattern || !item?.module) return {};
    const g = generatePins({ ...($state.snapshot(pattern) as ModulePattern), channels: Math.max(2, pattern.channels), roles: undefined });
    const it = { ...item, terminals: g.terminals, pins: g.pins, points: g.points };
    giveChannelRoles(it);
    const q = it.points[0];
    return Object.fromEntries((q?.pins ?? []).flatMap((t) => { const r = q!.roles?.[t]; const label = r && roles.find((x) => x.role === r)?.label; return label ? [[g.pins[t]?.id ?? "", label]] : []; }));
  });
  // A host's next run is numbered on from what it has, as that changes.
  $effect(() => {
    if (!adds || !item) return;
    const next = Number(nextPinNumber(item)) || 1;
    untrack(() => pattern && (pattern.first = next));
  });
  /** How a kind's ports would be made, till it has one to go by. */
  let hows = $state<Partial<Record<PortSort, PortHow>>>({});
  const ports = $derived(item?.module ? portsOf(item) : []);
  const notYet = $derived(item?.module ? namedAsPorts(item) : []);
  const POWER = "Power";
  const PORTS = "Ports";
  const OWN = "Channels of its own";
  const hasRows = $derived.by((): GridRow[] => {
    if (!item || !has) return [];
    const power = (dir: "in" | "out", label: string, why: string): GridRow => ({ id: `power:${dir}`, category: POWER, label, value: powerText(item, dir), editor: { kind: "combo", placeholder: "None", options: POWER_SETS.map((s) => opt(s.text, s.text, s.says)) }, why });
    return [
      power("in", "In", "Its supply's terminals, by name. Pick a set or type your own; empty, it has none"),
      power("out", "Out", "Power it gives, by its terminals' names: a power supply's 24 V, a host's for its bus"),
      ...PORT_SORTS.map((s): GridRow => {
        const mine = ports.filter((p) => p.sort === s.sort);
        const how = hows[s.sort] ?? {};
        const first = mine[0];
        const shown = first && item.pins?.[first.pins[0]!]?.shownAs;
        const socks = socketKinds(s.sort);
        return {
          id: `n:${s.sort}`, category: PORTS, label: s.label, value: mine.length ? String(mine.length) : "", editor: { kind: "number", min: 0, max: 48, placeholder: "None" }, why: `${s.why}. ▸ has its names${s.terms ? " and terminals" : ""}`,
          sub: [
            { id: `first:${s.sort}`, category: "", label: mine.length > 1 ? "First's name" : "Name", value: first?.name ?? how.first ?? s.first, editor: { kind: "text" }, why: "The rest count on from it: eth0, eth1; RS485 1, RS485 2; COM A, COM B" },
            ...(s.terms ? [{ id: `terms:${s.sort}`, category: "", label: "Terminals", value: first ? first.pins.map((t) => item.pins?.[t]?.id ?? "").join(" ") : (how.terms ?? s.terms), editor: { kind: "combo" as const, options: (SORT_TERMS[s.sort] ?? []).map((x) => opt(x)) }, why: "Each one's, by name, in order. Changed, every one of them has it" }] : []),
            ...(socks.length > 1 ? [{ id: `kind:${s.sort}`, category: "", label: "Socket", value: shown || how.shownAs || s.shownAs || "", editor: { kind: "select" as const, options: socks.map((k) => opt(k.value, k.label)) }, why: "Which it's drawn as" }] : []),
          ],
        };
      }),
    ];
  });
  function onhas(rid: string, value: string) {
    if (!rid.includes(":")) return onchange(rid, value);
    const [what, k] = [rid.slice(0, rid.indexOf(":")), rid.slice(rid.indexOf(":") + 1)];
    if (what === "power") return void editor.apply((p) => setModulePower(p, id, k as "in" | "out", value));
    const sort = k as PortSort;
    const some = ports.some((p) => p.sort === sort);
    if (what === "n") return void editor.apply((p) => setPorts(p, id, sort, Number(value) || 0, $state.snapshot(hows[sort]) as PortHow));
    if (what === "first" && some) return void editor.apply((p) => namePorts(p, id, sort, value));
    if (what === "terms" && some) return void editor.apply((p) => setPortTerms(p, id, sort, value));
    if (what === "kind" && some) return void editor.apply((p) => setSockets(p, id, sort, value as never));
    if (what === "first" || what === "terms" || what === "kind") hows = { ...hows, [sort]: { ...(hows[sort] ?? {}), [what === "kind" ? "shownAs" : what]: value } };
    else onchange(rid, value);
  }
  const listed = (xs: string[]) => (xs.length > 1 ? `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}` : (xs[0] ?? ""));
  const rows = $derived.by((): GridRow[] => {
    const p = pattern;
    if (!p) return [];
    const text = (rid: string, label: string, value: string | undefined, placeholder: string, why: string): GridRow => ({ id: rid, category: "", label, value: value ?? "", editor: { kind: "text", placeholder }, why });
    const num = (rid: string, label: string, value: number | undefined, placeholder: string, why: string, min = 0, unit?: string): GridRow => ({ id: rid, category: "", label, value: value === undefined ? "" : String(value), editor: { kind: "number", min, placeholder, ...(unit ? { unit } : {}) }, why });
    return [
      num("channels", "Channels", p.channels, "0", adds ? "How many this run adds" : "How many it has"),
      text("ids", "Channel's terminals", p.ids, "IO C", "One channel's, their names in order: VO RET CO, IO C, Y ⊥. A dash uses up a number without making a terminal"),
      ...(roles.length ? names.map((n): GridRow => ({ id: `role:${n}`, category: "", label: n, value: p.roles?.[n] ?? "", editor: { kind: "select", options: [opt("", given[n] ? `${given[n]}, by itself` : "Not said"), ...roles.map((r) => opt(r.role, r.label, r.does))] }, why: `What ${n} does, on every channel it makes`, indent: true })) : []),
      num("first", "First number", p.first, "1", "The first terminal's number; the rest count on"),
      // A universal channel's is its module's type: any of them, whichever point it's given.
      ...(item?.module?.type === "uio" ? [] : [{ id: "form", category: "", label: "Form", value: p.form, editor: { kind: "select" as const, options: forms }, why: "What each channel is" }]),
      ...(adds ? [{ id: "universal", category: "", label: "Channels are", value: p.universal ?? "", editor: { kind: "select" as const, options: [opt("", "As their form"), opt("in", "Universal inputs", "a DI or an AI"), opt("io", "Universal IO", "any of the four")] }, why: "A universal channel takes more than one IO type" }] : []),
      ...(isDigitalOut(p.form) ? [{ id: "outType", category: "", label: "Switched by", value: p.outType ?? "", editor: { kind: "select" as const, options: [opt("", "Not said"), ...OUTPUT_TYPES.map((t) => opt(t.value, t.label, t.hint))] }, why: "Given to every output it makes; one set apart is on its channel" }] : []),
      ...(isDigitalOut(p.form) || p.form === "supply-out" ? [num("maxA", "Max current", p.maxA, "–", "The most each can switch or give: Simulate and Check hold what's wired to it against it", 0, "A")] : []),
      text("group", "Names", p.group, "DI#", "Its channels' names, # the channel's number: DI# makes DI1, DI2…"),
      num("start", "Counting from", p.start, "1", "The first channel's number: later than 1 where the maker numbers them across the controller"),
      text("shared", "Shared terminal", p.shared, "None", "One terminal several channels share, by its name: a common C or ⊥"),
      num("shareBy", "Serving", p.shareBy, "1", "How many channels share each", 1, "channels"),
    ];
  });
  function onchange(rid: string, value: string) {
    if (!pattern) return;
    if (rid.startsWith("role:")) {
      const { [rid.slice(5)]: _was, ...rest } = pattern.roles ?? {};
      const next = value ? { ...rest, [rid.slice(5)]: value as PinRole } : rest;
      return void (pattern.roles = Object.keys(next).length ? next : undefined);
    }
    const n = value === "" ? undefined : Number(value);
    if (rid === "channels") pattern.channels = Math.max(0, Math.min(64, n ?? 0));
    else if (rid === "first") pattern.first = n ?? 1;
    else if (rid === "start" || rid === "shareBy") pattern[rid] = n;
    else if (rid === "maxA") pattern.maxA = n && n > 0 ? n : undefined;
    else if (rid === "form") pattern.form = value as PointForm;
    else if (rid === "ids" || rid === "group") pattern[rid] = value;
    else if (rid === "shared") pattern.shared = value || undefined;
    else if (rid === "universal") pattern.universal = (value || undefined) as ModulePattern["universal"];
    else if (rid === "outType") pattern.outType = (value || undefined) as ModulePattern["outType"];
  }
  function generate() {
    if (!item || !pattern) return;
    const g = $state.snapshot(pattern) as ModulePattern;
    // A host is given a run for each kind: left open for the next, numbered on from this one.
    if (adds) hand = true;
    editor.apply((p) => generateModule(p, id, g));
  }
  const noId = $derived(item ? terminalsWithoutId(item) : []);
  /** A host's own IO, a run at a time, under what it has; what a run would add said on the button that adds it. */
  const ownRows = $derived(io && adds && pattern ? [...rows.map((r) => ({ ...r, category: OWN })), { id: "add", category: OWN, label: "", value: `Add ${pattern.channels} channel${pattern.channels === 1 ? "" : "s"}`, editor: { kind: "link" as const, to: "add", act: true }, why: `${patternSummary(pattern, true)}, after what it has. Run it again for each kind of channel` }] : []);
</script>

{#if item}
  <div class="mt">
    {#if has}
      {#if open}
        <aside class="gen">
          <button class="ghead" aria-expanded="true" title="Fold it away" onclick={() => (hand = false)}><span class="tri">◂</span><strong>What it has</strong></button>
          <div class="glist"><PropGrid rows={[...hasRows, ...ownRows]} plain shut={[OWN]} onchange={onhas} onlink={generate} label="What it has: its power and its ports" /></div>
        </aside>
      {:else}
        <button class="shut" aria-expanded="false" title="What it has: its power, and how many ports of each kind" onclick={() => (hand = true)}><span class="tri">▸</span><span class="up">What it has</span></button>
      {/if}
    {:else if io && pattern}
      {#if open}
        <aside class="gen">
          <button class="ghead" aria-expanded="true" title="Fold it away" onclick={() => (hand = false)}><span class="tri">◂</span><strong>Generate</strong></button>
          <div class="glist"><PropGrid {rows} plain {onchange} label="The pattern its terminals are made from" /></div>
          <div class="gfoot"><span>{patternSummary(pattern, adds)}.</span><button class="primary" onclick={generate} title={adds ? "Adds these channels to the list; run it again for each kind" : "Makes the list again. A terminal that goes is crossed out where it's drawn, its wires kept"}>Generate</button></div>
        </aside>
      {:else}
        <button class="shut" aria-expanded="false" title={adds ? "Generate: add a run of channels to its list" : "Generate: make its list again from a pattern"} onclick={() => (hand = true)}><span class="tri">▸</span><span class="up">Generate</span></button>
      {/if}
    {/if}
    <div class="list">
      <div class="bar">
        <button onclick={() => editor.apply((p) => autoNumberTerminals(p, id))} title="Numbers each terminal that has none, down the list, carrying on from any that has one">Auto number</button>
        <button onclick={() => editor.apply((p) => clearTerminalNumbers(p, id))} title="Takes the number off every terminal; Auto number then numbers them in list order. A port has none">Clear numbers</button>
        <label class:off={noId.length > 0 && !item.hideNumbers} title={noId.length && !item.hideNumbers ? `Give ${noId.map((t) => terminalName(item, t) || "–").join(", ")} a name first: with numbers hidden, a terminal shows its name alone` : "Every terminal shows its name alone on the drawing"}><input type="checkbox" checked={item.hideNumbers === true} disabled={noId.length > 0 && !item.hideNumbers} onchange={(e) => editor.apply((p) => updatePlant(p, id, { hideNumbers: e.currentTarget.checked }))} /> Hide terminal numbers</label>
        {#if notYet.length}<span class="named">{listed(notYet.map((p) => p.name))} {notYet.length > 1 ? "are named as ports" : `is named as ${sortInfo(notYet[0]!.sort).label === "Ethernet" ? "an" : "a"} ${sortInfo(notYet[0]!.sort).label} port`} <button onclick={() => editor.apply((p) => plainPorts(p, id))} title="Each drawn as its socket, on a point of its own a network can leave">{notYet.length > 1 ? "Make them ports" : "Make it one"}</button></span>{/if}
      </div>
      <TermsGrid {editor} project={editor.project} {item} run={(fn) => editor.apply(fn)} store="module.terminals" tall />
    </div>
  </div>
{/if}

<style>
  .mt {
    display: flex;
    height: min(72vh, 760px);
    min-height: 0;
    /* To the window's edges: its sections are its own. */
    margin: -12px -16px;
  }
  .gen {
    flex: none;
    width: 330px;
    display: flex;
    flex-direction: column;
    min-height: 0;
    border-right: 1px solid var(--line-strong);
  }
  .ghead {
    display: flex;
    align-items: center;
    gap: 8px;
    height: 34px;
    padding: 0 10px;
    border: 0;
    border-bottom: 1px solid var(--line);
    border-radius: 0;
    background: var(--raised);
    text-align: left;
  }
  .shut {
    flex: none;
    width: 30px;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 8px;
    padding: 9px 0;
    border: 0;
    border-right: 1px solid var(--line-strong);
    border-radius: 0;
    background: var(--raised);
    color: var(--text-2);
  }
  .shut:hover {
    color: var(--text);
    background: var(--hover);
  }
  .up {
    writing-mode: vertical-rl;
    font-weight: 600;
    font-size: 12.5px;
  }
  .tri {
    color: var(--text-3);
    font-size: 11px;
  }
  .glist {
    flex: 1;
    min-height: 0;
    display: flex;
    flex-direction: column;
    overflow: hidden;
  }
  .glist > :global(*) {
    flex: 1;
    min-height: 0;
  }
  .gfoot {
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 8px 10px;
    border-top: 1px solid var(--line);
    font-size: 12px;
    color: var(--text-2);
  }
  .gfoot span {
    flex: 1;
  }
  .list {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    min-height: 0;
  }
  .bar {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 6px 12px;
    padding: 6px 10px;
    border-bottom: 1px solid var(--line);
    font-size: 12.5px;
  }
  .bar label {
    display: inline-flex;
    align-items: center;
    gap: 5px;
  }
  .named {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    color: var(--text-2);
  }
  .bar label.off {
    color: var(--text-3);
  }
</style>
