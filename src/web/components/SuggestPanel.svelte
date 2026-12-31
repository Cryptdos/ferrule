<script lang="ts">
  /**
   * *Suggest*'s settings, at Controller's right (E731): what's placed and how, a property list like any; the systems in the
   * order they go on, dragged or left out; and what it comes to. What it'd do is on the channels, as it changes.
   */
  import { addModule, addModuleFromDevice, patternOfModule, updateController } from "../../core/controllers";
  import { plantById } from "../../core/elementindex";
  import { channelsOfInRailOrder, needsLine, pointType, SUGGEST_FILL, SUGGEST_SPARE, SUGGEST_WITHIN } from "../../core/design";
  import type { GridRow } from "../../core/grid";
  import type { PlantItem, SuggestAnswers } from "../../core/model";
  import { moduleTypeName } from "../../core/modules";
  import { plantLabel } from "../../core/ops";
  import type { Editor } from "../editor.svelte";
  import { systemSaid, type Suggesting } from "../suggesting.svelte";
  import PropGrid from "./PropGrid.svelte";

  let { editor, s, nameOf }: { editor: Editor; s: Suggesting; /** A module as the page has it: its slot. */ nameOf: (m: PlantItem) => string } = $props();
  const plantOf = (id: string) => plantById(editor.project, id);
  const modName = (id: string) => { const m = plantOf(id); return m ? nameOf(m) : "?"; };
  const total = $derived(s.lines.length);
  const stays = $derived([...s.stays.values()]);
  /** The spare left over each kind of channel once it's taken. */
  const spare = $derived.by(() => {
    const n = needsLine(editor.project);
    return (["DI", "DO", "AI", "AO", "UI", "UIO"] as const).filter((t) => n.have[t]).map((t) => `${t} ${Math.max(0, n.spare[t])} of ${n.have[t]}`).join(" · ");
  });
  const list = <K extends "within" | "fill" | "spare">(key: K, from: readonly { key: string; label: string }[]) => from.map((o) => ({ value: o.key, label: o.label, says: s.answers[key] === o.key ? "" : s.outcome({ [key]: o.key } as Partial<SuggestAnswers>) }));
  const rows = $derived.by((): GridRow[] => [
    { id: "again", category: "", label: "Place", value: s.again ? "1" : "0", editor: { kind: "choices", options: [{ value: "0", label: "Unallocated" }, { value: "1", label: "Everything again" }] }, why: "Only the points with no channel yet, or all of them from nothing. With all of them, one wired on a sheet stays on the channel it's wired to, and one you put somewhere stays where you put it" },
    ...(s.again ? [{ id: "stays", category: "", label: "Stay as they are", value: "", shown: stays.length ? `${stays.length}: ${[...new Set(stays)].slice(0, 2).join(", ")}${new Set(stays).size > 2 ? "…" : ""}` : "none", editor: { kind: "read" as const }, why: stays.length ? [...new Set(stays)].join(", ") : "None is wired on a sheet yet, so any of them can move" }] : []),
    { id: "fill", category: "", label: "Modules fill", value: s.answers.fill, editor: { kind: "select", options: list("fill", SUGGEST_FILL) }, why: SUGGEST_FILL.map((o) => `${o.label}: ${o.hint.charAt(0).toLowerCase()}${o.hint.slice(1)}.`).join(" ") },
    { id: "within", category: "", label: "Within a system", value: s.answers.within, editor: { kind: "select", options: list("within", SUGGEST_WITHIN) }, why: "The order each system's points go on in: as Equipment lists them, or by tag, description or type. Numbers as numbers: 08A, 08B, 09, 10" },
    { id: "spare", category: "", label: "Spare", value: s.answers.spare ?? "over", editor: { kind: "select", options: list("spare", SUGGEST_SPARE) }, why: SUGGEST_SPARE.map((o) => `${o.label}: ${o.hint.charAt(0).toLowerCase()}${o.hint.slice(1)}.`).join(" ") },
    { id: "wanted", category: "", label: "Spare IO wanted", value: s.wanted ? String(s.wanted) : "", editor: { kind: "number", unit: "%", min: 0, max: 90, placeholder: "none" }, why: "The controller's own, as its settings have it: what's kept free of each kind of channel" },
  ]);
  const says = $derived.by((): GridRow[] => [
    { id: "placed", category: "", label: "On a channel", value: "", shown: `${total - s.none.length} of ${total}`, editor: { kind: "read" }, why: "How many of the points that go to a channel would have one" },
    { id: "split", category: "", label: "Systems split", value: "", shown: s.splits.length ? s.splits.map((x) => `${systemSaid(x.system)} (${x.modules.map(modName).join(", ")})`).join("; ") : "none", editor: { kind: "read" }, why: "Systems with points of a kind on more than one module" },
    ...(s.back.length ? [{ id: "back", category: "", label: "In a gap", value: "", shown: s.back.map(systemSaid).join(", "), editor: { kind: "read" as const }, why: "No room after the systems before them: they went back to a module that had some" }] : []),
    { id: "left", category: "", label: "Spare left", value: "", shown: spare || "none", editor: { kind: "read" }, why: "Free channels of each kind once every point has one" },
  ]);
  function change(id: string, v: string) {
    if (id === "again") s.again = v === "1";
    else if (id === "wanted") editor.apply((p) => updateController(p, p.controllers![0]!.id, { spareWanted: v === "" ? null : Number(v) }));
    else s.set({ [id]: v } as Partial<SuggestAnswers>);
  }

  // The systems, dragged into the order they go on.
  let from: number | null = $state(null);
  let over: number | null = $state(null);
  function dropAt(to: number) {
    const f = from;
    from = over = null;
    if (f === null || f === to) return;
    const shown = s.systems.map((x) => x.key);
    const [k] = shown.splice(f, 1);
    shown.splice(to > f ? to - 1 : to, 0, k!);
    s.set({ systems: [...shown, ...s.answers.systems.filter((x) => !shown.includes(x))] });
  }

  /** No room: another of the last module that takes them, beside it. */
  const another = $derived.by(() => {
    const q = s.none.length ? plantOf(s.none[0]!.plant)?.points?.find((x) => x.name === s.none[0]!.point) : undefined;
    const t = q && pointType(q.form);
    const able = t ? channelsOfInRailOrder(editor.project).filter((c) => c.types.includes(t)) : [];
    return able.at(-1)?.module;
  });
  function addAnother() {
    const m = another;
    const c = m && editor.project.controllers?.find((x) => x.slots.some((y) => y.module === m.id));
    if (!m || !c) return;
    const at = c.slots.findIndex((y) => y.module === m.id) + 1;
    const dev = editor.project.devices?.find((d) => d.id === m.device && d.module);
    editor.apply((p) => {
      // A slot of its own, whatever's in the one after.
      if (p.controllers!.find((x) => x.id === c.id)!.slots[at]?.spare) p.controllers!.find((x) => x.id === c.id)!.slots.splice(at, 0, { spare: true });
      if (dev) addModuleFromDevice(p, c.id, p.devices!.find((d) => d.id === dev.id)!, at);
      else addModule(p, c.id, { type: m.module!.type, channels: m.module!.channels, at, pattern: patternOfModule(p.plant.find((x) => x.id === m.id)!) });
    });
  }
</script>

<div class="sp">
  <div class="head">
    <button class="primary" disabled={!s.moves} onclick={() => s.take()} title="Every one of them on its channel, one undo">{s.moves ? `Take all ${s.moves}` : "Nothing to take"}</button>
    <button onclick={() => (editor.open.designSuggest = false)} title="Leave it: nothing it showed is on a channel (Esc)">Close</button>
  </div>
  <PropGrid {rows} plain fits onchange={change} label="How it's suggested" />
  <div class="syshead">Systems, in the order they go on</div>
  <ol>
    {#each s.systems as x, i (x.key)}
      <li class:over={over === i && from !== null && from !== i} class:lifted={from === i} class:idle={!x.on || !x.n} ondragover={(e) => (e.preventDefault(), (over = i))} ondrop={(e) => (e.preventDefault(), dropAt(i))}>
        <span class="grip" draggable="true" role="presentation" ondragstart={(e) => ((from = i), e.dataTransfer?.setData("text/plain", x.key))} ondragend={() => (from = over = null)} title="Drag it to its place">⠿</span>
        <input type="checkbox" checked={x.on} onchange={() => s.flipSystem(x.key)} aria-label="Place {x.name}" title={x.on ? "Untick it to leave its points out" : "Tick it to place its points"} />
        <span class="nm" title={x.name}>{x.name}</span>
        <span class="to">{x.on ? x.modules.map(modName).join(", ") : "left out"}</span>
        <span class="n">{x.n}</span>
      </li>
    {/each}
    <li class="end" class:over={over === s.systems.length && from !== null} ondragover={(e) => (e.preventDefault(), (over = s.systems.length))} ondrop={(e) => (e.preventDefault(), dropAt(s.systems.length))}></li>
  </ol>
  <div class="syshead">What it comes to</div>
  <PropGrid rows={says} plain bare onchange={() => {}} label="What it comes to" />
  {#if s.none.length}
    <div class="noroom">
      <strong>{s.none.length} with no room</strong>
      {#each s.none.slice(0, 6) as l (l.plant + l.point)}<div><span class="tg">{plantLabel(plantOf(l.plant)!)}</span> {l.point}: <span class="dim">{l.why}</span></div>{/each}
      {#if s.none.length > 6}<div class="dim">and {s.none.length - 6} more</div>{/if}
      {#if another}<button class="small" onclick={addAnother} title="Another like {nameOf(another)}, beside it on the rail">Add another {moduleTypeName(another.module!)}</button>{/if}
    </div>
  {/if}
  <p class="hint">Drag a faint one where you want it: it's there for real, and the rest go round it. <b>Enter</b> takes the one picked, <b>Delete</b> leaves it out.</p>
</div>

<style>
  .sp :global(.bare .row) {
    --label-w: 40%;
    padding-left: 18px;
  }
  .sp {
    flex: 1;
    min-height: 0;
    overflow: auto;
    font-size: 12.5px;
  }
  .head {
    display: flex;
    gap: 6px;
    padding: 8px 12px;
    border-bottom: 1px solid var(--line);
  }
  .syshead {
    padding: 8px 12px 5px;
    font-weight: 600;
    background: var(--raised);
    border-top: 1px solid var(--line);
    border-bottom: 1px solid var(--line);
  }
  ol {
    margin: 0;
    padding: 0;
    list-style: none;
  }
  li {
    display: flex;
    align-items: center;
    gap: 7px;
    height: 26px;
    padding: 0 12px;
    border-bottom: 1px solid var(--line);
  }
  li.end {
    height: 6px;
    border: 0;
  }
  li.over {
    box-shadow: inset 0 2px 0 var(--accent);
  }
  li.lifted {
    opacity: 0.4;
  }
  li.idle .nm,
  li.idle .n {
    color: var(--text-3);
  }
  .grip {
    cursor: grab;
    color: var(--text-3);
  }
  .nm {
    flex: 1;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .to {
    color: var(--accent);
    font-style: italic;
    white-space: nowrap;
  }
  li.idle .to {
    color: var(--text-3);
  }
  .n {
    min-width: 1.6em;
    text-align: right;
    color: var(--text-2);
  }
  .noroom {
    margin: 10px 12px;
    padding: 8px 10px;
    border-left: 3px solid var(--warn);
    background: var(--warn-bg);
    display: flex;
    flex-direction: column;
    gap: 3px;
  }
  .noroom button {
    align-self: flex-start;
    margin-top: 5px;
  }
  .tg {
    font-weight: 600;
  }
  .dim,
  .hint {
    color: var(--text-3);
  }
  .hint {
    margin: 0;
    padding: 9px 12px 16px;
    font-size: 12px;
  }
</style>
