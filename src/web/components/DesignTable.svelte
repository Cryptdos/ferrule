<script lang="ts">
  import { foldOnClick } from "../listkeys";
  /**
   * Design's Plant view (design-v0.4 §2, v0.5 A69): system → plant →
   * point, one row per point, systems folding. A plant shares a line with its
   * first point: its tag or description picks the plant, from the point's
   * name across picks the point. Ctrl or Shift adds plant to what's picked.
   */
  import { held } from "../keys";
  import { goesTo, pointType, systemGroups } from "../../core/design";
  import { POINT_FORMS, type PlantItem } from "../../core/model";
  import { plantLabel } from "../../core/ops";
  import type { Editor } from "../editor.svelte";
  import TypeBadge from "./TypeBadge.svelte";
  import ChannelSelect from "./ChannelSelect.svelte";

  /** `only` (v0.8 E265): a plant's page in Equipment shows its own points, as its rows of this table. */
  /** `bare` (v0.8 E348): on its plant's page, in its *Points* card, the table neither heads itself nor says the page's tag. */
  import Icon from "./Icon.svelte";
  import { expectationDot, interlockDot, interlocksApply, stepsLeft } from "../pointstatus";
  import { setUpFlag, setUpMark } from "../checkdots";
  let { editor, only, bare = false }: { editor: Editor; only?: string[]; bare?: boolean } = $props();

  const groups = $derived(only ? [{ name: "", panel: undefined as true | undefined, plant: editor.project.plant.filter((p) => only.includes(p.id)) }] : systemGroups(editor.project));
  const onlyUnnamed = $derived(!!only || (groups.length === 1 && !groups[0]!.name));
  const formLabel = (f: string) => POINT_FORMS.find((x) => x.value === f)?.label.toLowerCase() ?? f;
  const by = (p: PlantItem) => (p.connects === "comms" ? "comms" : p.connects === "both" ? "both" : "wired");
  // Folded to start (v0.9 E469, P24): the systems opened are kept. A plant's own points (`only`: its page, several picked,
  // a system's) never fold (v0.9 E585): they're one group with no heading, keyed as the list's *No system* is, so they
  // were folded with it.
  const folded = (name: string) => !only && !editor.designOpened.includes(name);

  function fold(name: string) {
    editor.designOpened = folded(name) ? [...editor.designOpened, name] : editor.designOpened.filter((n) => n !== name);
  }

  /**
   * A point's *Set up*, *Expectations* or *Interlocks* button (v0.9 E305): it opens the point's fly-out on that tab, and
   * clicked again, with that tab open, it closes it, as the head's *Set up* does a plant's.
   */
  function openPoint(e: MouseEvent, id: string, name: string, tab: "setup" | "expectations" | "interlocks") {
    e.stopPropagation();
    const open = editor.designPick.point === name && editor.designPick.plant.length === 1 && editor.designPick.plant[0] === id && editor.pointTab === tab;
    if (open) editor.designPick = { plant: [id] };
    else ((editor.pointTab = tab), (editor.designPick = { plant: [id], point: name }));
  }
  function pickPlant(e: MouseEvent, id: string, point?: string) {
    const cur = editor.designPick;
    if (held(e, "select-add")) {
      const has = cur.plant.includes(id);
      editor.designPick = { plant: has ? cur.plant.filter((x) => x !== id) : [...cur.plant, id] };
    } else {
      editor.designPick = { plant: [id], ...(point ? { point } : {}) };
    }
  }

  // The picked plant's row is brought into view (v0.8 E50): Go to plant and Check's Show open Design on it.
  let scroller: HTMLDivElement | undefined = $state();
  $effect(() => {
    const id = editor.designPick.plant[0];
    if (!id || !scroller) return;
    queueMicrotask(() => scroller?.querySelector(`[data-plant="${id}"]`)?.scrollIntoView({ block: "nearest" }));
  });

  /** A folded system's one line: how many, and how they connect when that's shared. */
  function summary(plant: PlantItem[]): string {
    const n = plant.length;
    const points = plant.reduce((a, p) => a + (p.points?.length ?? 0), 0);
    const parts = [`${n} plant`, `${points} point${points === 1 ? "" : "s"}`];
    if (n && plant.every((p) => p.connects === "comms")) {
      parts.push("comms");
      const protos = [...new Set(plant.map((p) => p.protocol).filter(Boolean))];
      if (protos.length === 1) parts.push(protos[0]!);
      const nets = [...new Set(plant.map((p) => editor.project.networks?.find((x) => x.id === p.network)?.name).filter(Boolean))];
      if (nets.length) parts.push(nets.join(", "));
    }
    return parts.join(" · ");
  }
</script>

<div class="dtable">
  {#if !bare}
    <div class="head">
      <span class="title">{only ? "Points" : "Plant and points"}</span>
      <span class="hint">this panel only</span>
    </div>
  {/if}
  <div class="scroll" bind:this={scroller}>
    <table>
      <thead>
        <tr>{#if !bare}<th>Tag</th><th>Description</th><th>By</th>{/if}<th>Point</th><th>Form</th><th>Signal</th><th title="The controller's side: the channel a point needs">Type</th><th>Channel</th>{#if bare}<th class="acts" title="Set up, Expectations, Interlocks">Set up · Exp · Int</th>{/if}</tr>
      </thead>
      <tbody>
        {#each groups as g (g.panel ? "\u0000panel" : g.name)}
          {@const gk = g.panel ? "\u0000panel" : g.name}
          {#if !onlyUnnamed}
            <!-- A click anywhere on it folds it (v0.9 E307); its arrow and its name do their own. -->
            <tr class="system" class:picked={editor.designPick.system === g.name && !!g.name && !g.panel} use:foldOnClick={() => fold(gk)}>
              <td colspan="8">
                <button class="fold" onclick={() => fold(gk)} title={folded(gk) ? "Unfold" : "Fold"} aria-label={folded(gk) ? "Unfold" : "Fold"}>{folded(gk) ? "▸" : "▾"}</button>
                {#if g.panel}
                  <span class="sysname" title="Plant marked In the panel: power supplies, UPSs, batteries">Panel</span>
                {:else if g.name}
                  <button class="sysname" onclick={() => (editor.designPick = { plant: [], system: g.name })}>{g.name}</button>
                {:else}
                  <span class="sysname none">No system</span>
                {/if}
                {#if folded(gk)}<span class="sum">{summary(g.plant)}</span>{:else if !g.plant.length}<span class="sum">empty: + Plant adds a row here</span>{/if}
              </td>
            </tr>
          {/if}
          {#if !folded(gk)}
            {#each g.plant as p (p.id)}
              {@const pts = p.points ?? []}
              {@const picked = editor.designPick.plant.includes(p.id)}
              {#each pts.length ? pts : [null] as pt, i (pt?.name ?? "-")}
                {@const t = pt ? pointType(pt.form) : undefined}
                {@const plantPicked = picked && (!editor.designPick.point || editor.designPick.plant.length > 1)}
                {@const pointPicked = picked && !!pt && editor.designPick.point === pt.name && editor.designPick.plant.length === 1}
                <tr class="row" class:first={i === 0} data-plant={i === 0 ? p.id : undefined} onclick={(e) => pickPlant(e, p.id, pt?.name)}>
                  <!-- The tag and description pick the plant itself (A69). -->
                  {#if !bare}
                    <td class="tag" class:picked={plantPicked && i === 0} onclick={(e) => (e.stopPropagation(), pickPlant(e, p.id))}>{i === 0 ? plantLabel(p) : ""}</td>
                    <td class:picked={plantPicked && i === 0} onclick={(e) => (e.stopPropagation(), pickPlant(e, p.id))}>{i === 0 ? p.description : ""}</td>
                    <td class="dim" class:picked={plantPicked && i === 0}>{i === 0 ? by(p) : ""}</td>
                  {/if}
                  <td class:ptpick={pointPicked}>{#if pt?.form === "none"}<span class="new" title="No form yet: pick one in Properties">●</span>{/if}{pt?.name ?? ""}{#if pt && !pt.pins.length && pt.form !== "none"}<span class="nopins" title="No terminals yet: they come when the plant is specified or drawn">○</span>{/if}</td>
                  <td class="dim" class:ptpick={pointPicked}>{pt ? (pt.form === "none" ? "–" : formLabel(pt.form)) : ""}</td>
                  <td class="dim" class:ptpick={pointPicked}>{pt?.signal ?? ""}</td>
                  <td class:ptpick={pointPicked} title={t ? `The controller's side: it needs a ${t}` : ""}>{#if t}<span class="side">→</span> <TypeBadge type={t} />{/if}</td>
                  <td class:ptpick={pointPicked}>
                    {#if pt && t}
                      {#if goesTo(pt) === "panel"}<span class="dim">panel only</span>
                      {:else}<ChannelSelect {editor} plant={p} point={pt} compact />{#if goesTo(pt) === "relay"}<span class="dim"> via relay</span>{/if}{/if}
                    {/if}
                  </td>
                  {#if bare}
                    <!-- Its three buttons (v0.8 E346): each opens its fly-out on its section, the open one outlined; a dot each. -->
                    <td class="acts" class:ptpick={pointPicked}>
                      {#if pt}
                        {@const left = stepsLeft(editor.project, p, pt)}
                        {@const sf = setUpFlag(editor.findings, p.id, pt.name)}
                        {@const mk = setUpMark(left.names, sf, `${plantLabel(p)} ${pt.name}`)}
                        {@const ed = expectationDot(editor.project, p, pt, editor.findings)}
                        {@const id = interlockDot(editor.project, p, pt, editor.findings)}
                        <button class="ib" class:open={pointPicked && editor.pointTab === "setup"} title="Set up{mk ? `\n${mk.said}` : ""}" onclick={(e) => openPoint(e, p.id, pt.name, "setup")}><Icon name="setup" size={14} />{#if mk}<span class="d {mk.level}">{mk.text}</span>{/if}</button>
                        <button class="ib" class:open={pointPicked && editor.pointTab === "expectations"} title="Expectations: {ed.said}" onclick={(e) => openPoint(e, p.id, pt.name, "expectations")}><Icon name="expectations" size={14} />{#if ed.n}<span class="d {ed.level}">{ed.n}</span>{/if}</button>
                        {#if interlocksApply(pt)}
                          <button class="ib" class:open={pointPicked && editor.pointTab === "interlocks"} title="Interlocks: {id.said}" onclick={(e) => openPoint(e, p.id, pt.name, "interlocks")}><Icon name="interlock" size={14} />{#if id.n}<span class="d {id.level}">{id.n}</span>{/if}</button>
                        {:else}<span class="ib blank"></span>{/if}
                      {/if}
                    </td>
                  {/if}
                </tr>
              {/each}
            {/each}
          {/if}
        {/each}
      </tbody>
    </table>
    {#if only && !editor.project.plant.filter((p) => only.includes(p.id)).some((p) => p.points?.length)}
      <p class="empty">No points yet: <strong>New point</strong> gives it one, to fill in in Properties.</p>
    {:else if !only && !editor.project.plant.some((p) => !p.module)}
      <p class="empty">No plant yet. <strong>+ System</strong> groups plant ("Chilled water"); <strong>+ Plant</strong> adds a row; <strong>+ Point</strong> gives the picked plant a point.</p>
    {/if}
  </div>
</div>

<style>
  th.acts,
  td.acts {
    white-space: nowrap;
    text-align: right;
  }
  .ib {
    position: relative;
    display: inline-grid;
    place-items: center;
    width: 26px;
    height: 24px;
    padding: 0;
    margin-left: 2px;
    border: 1px solid transparent;
    background: none;
    color: var(--text-2);
    vertical-align: middle;
  }
  .ib:hover {
    border-color: var(--line);
  }
  .ib.open {
    border-color: var(--accent);
    color: var(--accent);
  }
  .ib.blank {
    border: none;
  }
  /* Its dot (v0.8 E346), as Check's badge, smaller: amber steps to set; blue a count, red or amber Check's. *Set up*'s is
     one mark (v0.9 E68): its steps left, or a *!*, in Check's colour where Check flags the point. */
  .d {
    position: absolute;
    top: -4px;
    right: -4px;
    min-width: 12px;
    height: 12px;
    border-radius: 6px;
    padding: 0 3px;
    font-size: 9px;
    line-height: 12px;
    color: var(--on-accent);
  }
  .d.warning {
    background: var(--warn);
  }
  .d.error {
    background: var(--error);
  }
  .d.count {
    background: var(--accent);
  }
  .side {
    color: var(--accent);
    font-size: 12px;
  }
  .dtable {
    display: flex;
    flex-direction: column;
    min-height: 0;
    height: 100%;
    background: var(--panel);
    border: 1px solid var(--line);
    border-radius: 6px;
  }
  .head {
    display: flex;
    justify-content: space-between;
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
  .hint {
    font-size: 12px;
    color: var(--text-3);
  }
  .scroll {
    overflow: auto;
    flex: 1;
    min-height: 0;
  }
  table {
    border-collapse: collapse;
    width: 100%;
    font-size: 13px;
  }
  th {
    position: sticky;
    top: 0;
    z-index: 1;
    background: var(--panel);
    text-align: left;
    font-weight: normal;
    color: var(--text-2);
    border-bottom: 1px solid var(--line);
    padding: 5px 8px;
  }
  td {
    padding: 4px 8px;
    border-bottom: 1px solid var(--line);
    white-space: nowrap;
  }
  tr.row {
    cursor: default;
  }
  tr.row:hover {
    background: var(--raised);
  }
  tr.row td.picked,
  tr.row td.ptpick {
    background: var(--picked);
  }
  tr.row td.ptpick:nth-child(4) {
    box-shadow: inset 3px 0 0 var(--accent);
  }
  .new {
    color: var(--error);
    margin-right: 4px;
    font-size: 10px;
  }
  tr.system td {
    background: var(--raised);
    font-weight: 600;
    padding: 3px 6px;
  }
  tr.system.picked td {
    background: var(--picked);
  }
  .fold,
  .sysname {
    border: none;
    background: none;
    padding: 2px 4px;
    font: inherit;
    font-weight: 600;
  }
  .sysname.none {
    color: var(--text-3);
    font-style: italic;
  }
  .sum {
    font-weight: normal;
    color: var(--text-3);
    margin-left: 8px;
  }
  .tag {
    font-weight: 600;
  }
  .dim {
    color: var(--text-3);
  }
  .nopins {
    color: var(--text-3);
    margin-left: 4px;
    font-size: 11px;
  }
  .empty {
    padding: 16px;
    color: var(--text-3);
  }
</style>
