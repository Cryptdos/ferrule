<script lang="ts">
  /**
   * A terminal strip's window (v0.8 E316): the strip as it's built, left to right, and listed. Draft owns which
   * terminals it has, their numbers and their order; this says what each is made of (its device) and what sits round
   * them (end clamps, a marker carrier, end plates: ticks, all off to start). Nothing here adds a terminal. Opened from
   * a strip's *Terminals…* in Layout, or its row in Devices.
   * Since v0.9 E101 the strip is across the top, and under it three columns: the project's terminal devices, dropped on
   * a terminal or given to the rows picked; its terminals, a row each, with what each one does, and its jumpers (v0.9
   * E75) with those Ferrule offers; its ends and markers, all set up there (v0.9 E143), and its bill.
   */
  import { SUITS, bareTerminalSize } from "../../core/ga";
  import { TERMINAL_KIND_SHORT, bomWhat, levelKinds, levelName, levelsOf, stripBom, stripPartW, terminalDeviceProblem, stripExtent, stripNames, stripPieceRows, stripPieces, stripPlatesOff, terminalSuits, type StripRow, type StripSetup } from "../../core/strips";
  import { TERMINAL_KINDS, connectionText, type ProjectDevice } from "../../core/devices";
  import { addJumper, removeJumper, setDevices, setJumperDevice, setStripPlate, setStripSetup } from "../../core/ops";
  import { jumperLevel, jumperName, jumperProblem, jumperTags, stripJumpers, suggestJumpers } from "../../core/jumpers";
  import { terminalsDo } from "../../core/schedules";
  import { stripTerminals } from "../../core/strips";
  import { displayTag } from "../../core/tags";
  import type { Element } from "../../core/model";
  import type { Editor } from "../editor.svelte";
  import { held } from "../keys";
  import Modal from "./Modal.svelte";
  import StripDrawing from "./StripDrawing.svelte";

  let { editor, onclose }: { editor: Editor; onclose: () => void } = $props();

  const name = $derived(editor.stripOf ?? "");
  const exists = $derived(!!name && stripNames(editor.project).includes(name));
  const pieces = $derived(exists ? stripPieces(editor.project, name, (el) => bareTerminalSize(editor.project, el)) : []);
  const sheetOf = $derived(new Map(editor.project.pages.flatMap((pg) => pg.elements.map((e) => [e.id, pg.number] as const))));
  const rows = $derived(stripPieceRows(pieces, (el: Element) => displayTag(el, editor.project), (el: Element) => sheetOf.get(el.id) ?? 0));
  /** The end plates taken off by hand (v0.9 E344), by the row of the block each follows: listed there, greyed, to put back. */
  const offAfter = $derived(
    stripPlatesOff(editor.project, name, pieces).reduce((m, o) => m.set(o.after, [...(m.get(o.after) ?? []), o.key]), new Map<number, string[]>()),
  );
  const ext = $derived(stripExtent(pieces));
  const terminals = $derived(pieces.reduce((a, p) => a + p.terminals.length, 0));
  const blocks = $derived(pieces.filter((p) => p.kind === "block").length);
  const setup = $derived<StripSetup>(editor.project.strips?.[name] ?? {});
  const devices = $derived(editor.project.devices ?? []);
  const terminalDevices = $derived(devices.filter((d) => TERMINAL_KINDS.includes(d.kind)));
  const ofKind = (k: string) => devices.filter((d) => d.kind === k);
  const kindLabel = (k: string) => SUITS.find((x) => x.key === k)?.label ?? "Anything";
  /** A terminal device's kind, short, as its pill says it. */
  const kindPills = (d: ProjectDevice) =>
    d.below ? levelKinds(d).map((k, n) => `${levelName(levelsOf(d), n)}: ${TERMINAL_KIND_SHORT[k]!.toLowerCase()}`) : [TERMINAL_KIND_SHORT[d.kind] ?? kindLabel(d.kind), `${d.levels ?? 1} level${(d.levels ?? 1) === 1 ? "" : "s"}`];
  /** What each terminal does (v0.9 E101): its wires' ends each side, its potential, and where it's drawn. */
  const does = $derived(terminalsDo(editor.project));
  const doing = $derived(new Map(rows.map((r) => [r.from, r.ids.map((id) => does(id))] as const)));
  /** A row's terminals' words, a level each: *0V / 24V*; nothing where none says anything. */
  const each = (r: StripRow, of: "panel" | "field") => {
    const all = (doing.get(r.from) ?? []).map((d) => d[of]);
    return all.some(Boolean) ? all.map((x) => x || "–").join(" / ") : "";
  };
  const wheres = (r: StripRow) => [...new Set((doing.get(r.from) ?? []).map((d) => d.where))].join(" / ");

  /** Rows picked, by their place along the strip. */
  let picked: number[] = $state([]);
  const pickedRows = $derived(rows.filter((r) => picked.includes(r.from) && r.kind === "block"));
  const pickedIds = $derived(pickedRows.flatMap((r) => r.ids));
  /**
   * The devices the picked terminals can take: one that suits what they all are, or, where they're of more than one
   * kind, one of levels that puts each on a level of its own kind (v0.9 E103).
   */
  const suiting = $derived(terminalDevices.filter((d) => !!pickedIds.length && !whyNot.get(d.id)));
  /** Why each device doesn't suit the terminals picked, and what would make it (v0.9 E178); none with none picked. */
  const whyNot = $derived(new Map(terminalDevices.map((d) => [d.id, pickedIds.length ? terminalDeviceProblem(editor.project, d, new Set(pickedIds), tagOf) : ""] as const)));
  const widths = $derived(stripPartW(editor.project));

  /** A click picks a row; Shift or Ctrl adds it to the rows picked, or takes it away (the key table's *select-add*). */
  function pick(r: StripRow, e: MouseEvent) {
    if (held(e, "select-add")) picked = picked.includes(r.from) ? picked.filter((x) => x !== r.from) : [...picked, r.from];
    else picked = [r.from];
  }
  const rowOfPiece = (i: number) => rows.find((r) => i >= r.from && i < r.from + r.count);

  function giveDevice(id: string) {
    if (!pickedIds.length) return;
    editor.apply((p) => setDevices(p, pickedIds.map((x) => `el:${x}`), id || null));
  }
  function set(patch: Partial<Record<keyof StripSetup, string | boolean | null>>) {
    editor.apply((p) => setStripSetup(p, name, patch));
  }
  const clampSide = (left: boolean, right: boolean) => (left && right ? "both" : left ? "left" : right ? "right" : null);
  const has = (v: StripSetup["clamps"], side: "left" | "right") => v === side || v === "both";

  const tagOf = (e: Element) => displayTag(e, editor.project);
  const elById = $derived(new Map(editor.project.pages.flatMap((pg) => pg.elements.map((e) => [e.id, e] as const))));

  /** Jumpers (v0.9 E75) on this strip, and those Ferrule offers, by the pieces they go from and to. */
  const jumpers = $derived(exists ? stripJumpers(editor.project, name) : []);
  const offers = $derived(exists ? suggestJumpers(editor.project, name) : []);
  const pieceOf = (id: string) => pieces.findIndex((p) => p.terminals.some((e) => e.id === id));
  /** Where a jumper's drawn: from piece to piece, at the foot of its level of them (v0.9 E102). */
  const span = (ids: string[], title: string) => {
    const from = pieceOf(ids[0]!);
    return { from, to: pieceOf(ids[ids.length - 1]!), foot: ((pieces[from]?.terminals.findIndex((e) => e.id === ids[0]) ?? 0) + 1) / (pieces[from]?.levels ?? 1), title };
  };
  const jumperDevices = $derived(ofKind("jumper"));
  /** Each terminal it joins (v0.9 E176): *25-37 to 25-48* read as though it joined those between. */
  const runText = (ids: string[]) => jumperTags(editor.project, ids);

  /** The jumper the rows picked would take: on their one level, or the level picked from *Add jumper…* on blocks of levels. */
  const pickedLevels = $derived(Math.max(1, ...pickedRows.map((r) => r.levels)));
  const jumperIds = (level: number) => pickedRows.flatMap((r) => (r.ids[level] ? [r.ids[level]!] : []));
  const jumperOn = (level: number) => {
    const r = jumperProblem(editor.project, jumperIds(level));
    return "problem" in r ? r.problem : "";
  };
  /** Which level a jumper's on, on blocks of levels: *upper level*; else that they're on one conductor. */
  const onLevel = (ids: string[], level: number) => {
    const n = pieces[pieceOf(ids[0]!)]?.levels ?? 1;
    return n > 1 ? `${levelName(n, level).toLowerCase()} level` : "one conductor";
  };
  const levelOf = (id: string) => Math.max(0, pieces[pieceOf(id)]?.terminals.findIndex((e) => e.id === id) ?? 0);

  /** The terminal device being dragged from the list at the left (v0.9 E74). */
  let dragging: string | null = $state(null);
  /** A device let go on the strip: given to the terminal it's on, or to the rows picked, where it's one of them. */
  function dropOn(i: number) {
    const device = dragging;
    dragging = null;
    if (!device) return;
    const p = pieces[i]!;
    if (p.kind !== "block") return editor.flash("Drop a terminal device on a terminal");
    const row = rowOfPiece(i);
    const onPicked = !!row && picked.includes(row.from) && pickedRows.length > 0;
    let ids = onPicked ? pickedIds : p.terminals.map((e) => e.id);
    // A block of two or three levels dropped on one terminal takes the ones after it with it, upper first.
    const lv = devices.find((x) => x.id === device)?.levels ?? 1;
    if (!onPicked && lv > 1) {
      const order = stripTerminals(editor.project, name).map((e) => e.id);
      const at = order.indexOf(p.terminals[0]!.id);
      ids = order.slice(at, at + lv);
    }
    editor.apply((pr) => setDevices(pr, ids.map((x) => `el:${x}`), device));
  }
  /** A row's ×: a terminal's device taken off, an end or carrier turned off, or that one end plate taken off (v0.9 E344). */
  function takeOff(r: StripRow) {
    if (r.kind === "block") return editor.apply((p) => setDevices(p, r.ids.map((x) => `el:${x}`), null));
    const left = r.from === 0;
    if (r.kind === "clamp") return set({ clamps: clampSide(!left && has(setup.clamps, "left"), left && has(setup.clamps, "right")) });
    if (r.kind === "carrier") return set({ carrier: setup.carrier === "both" ? (left ? "right" : "left") : null });
    if (r.kind === "plate") return r.after ? editor.apply((p) => setStripPlate(p, name, r.after!, false)) : set({ plates: null });
  }
  const bom = $derived(stripBom(pieces));

  /** To a terminal on its sheet (v0.9 E180), picked and framed, this window out of its way. */
  let win: ReturnType<typeof Modal> | undefined = $state();
  function goToTerminal(id: string) {
    editor.goTo(id);
    win?.fold();
  }
</script>

<Modal bind:this={win} title={`Terminal strip ${name}`} store="strip" width={1240} {onclose}>
  {#if !exists}
    <p class="hint">There's no terminal strip {name} now: its terminals have gone from the sheets, or it's been renamed.</p>
  {:else}
    <div class="chips">
      <span class="chip"><b>{terminals}</b> terminal{terminals === 1 ? "" : "s"} from Draft</span>
      <span class="chip"><b>{blocks}</b> block{blocks === 1 ? "" : "s"}</span>
      <span class="chip"><b>{jumpers.length}</b> jumper{jumpers.length === 1 ? "" : "s"}</span>
      <span class="chip">Length <b>{ext.w} mm</b></span>
      <span class="chip">Tallest <b>{ext.h} mm</b></span>
    </div>
    <h4>The strip, as it's built · left to right</h4>
    <div class="draw">
      <StripDrawing
        {pieces}
        {name}
        picked={picked}
        rowOf={rowOfPiece}
        onpick={(r, e) => pick(r, e)}
        tag={tagOf}
        jumpers={jumpers.map((j) => span(j.terminals, `${jumperName(j)}, ${runText(j.terminals)}`))}
        offered={offers.map((o) => span(o, `Offered: a ${o.length} way jumper, ${runText(o)}, ${onLevel(o, levelOf(o[0]!))}`))}
        takes={() => !!dragging}
        ondrop={dropOn} />
    </div>
    <div class="split">
      <div class="pal">
        <h4>Terminal devices · from Devices</h4>
        {#if !terminalDevices.length}
          <p class="hint">No terminal devices in the project yet: add them in Devices (a terminal, fused, disconnect or earth terminal).</p>
        {:else}
          <p class="hint">Drop one on a terminal, or on the rows picked</p>
        {/if}
        {#each terminalDevices as d (d.id)}
          {@const can = suiting.includes(d)}
          <button
            class="card"
            class:on={pickedRows.length > 0 && pickedRows.every((r) => r.device?.id === d.id)}
            class:no={!!whyNot.get(d.id)}
            aria-disabled={!!whyNot.get(d.id)}
            draggable="true"
            ondragstart={(e) => {
              dragging = d.id;
              e.dataTransfer?.setData("text/plain", d.id);
            }}
            ondragend={() => (dragging = null)}
            title={whyNot.get(d.id) ? whyNot.get(d.id) : can ? `Give the rows picked ${d.name}, or drag it onto a terminal` : `Drag it onto a terminal it suits (a ${kindLabel(d.kind).toLowerCase()})`}
            onclick={() => can && giveDevice(d.id)}>
            <b>{d.name}</b>
            <span class="chips">
              {#each kindPills(d) as t (t)}<span class="pill">{t}</span>{/each}
              {#if d.conductor}<span class="pill">{d.conductor} mm²</span>{/if}
              {#if d.ratedA}<span class="pill">{d.ratedA} A</span>{/if}
              {#if d.connection}<span class="pill">{connectionText(d)}</span>{:else}<span class="pill warn" title="How it clamps (screw, spring clamp or push-in) isn't set in Devices, so the pick list and the bill can't name the part. Check says so too.">connection not set</span>{/if}
            </span>
          </button>
        {/each}
      </div>

      <div class="main">
        <div class="bar">
          <h4 class="grow">Its terminals · a row each</h4>
          <span class="hint">{pickedRows.length ? `${pickedRows.length} picked` : "Pick rows (Shift or Ctrl for more)"}</span>
          <select
            disabled={!pickedRows.length}
            title={pickedRows.length && !suiting.length ? "No device here suits all the rows picked: pick terminals of one kind, or add a device of levels of their kinds" : "Give the terminals picked a device that suits what they are"}
            value="-"
            onchange={(e) => {
              const v = e.currentTarget.value;
              e.currentTarget.value = "-";
              if (v !== "-") giveDevice(v);
            }}>
            <option value="-">Change device to…</option>
            {#each suiting as d (d.id)}<option value={d.id}>{d.name}</option>{/each}
            <option value="">No device</option>
          </select>
          {#if pickedLevels > 1}
            {@const none = pickedRows.length > 1 && Array.from({ length: pickedLevels }, (_, n) => n).every((n) => jumperOn(n)) ? jumperOn(0) : ""}
            <select
              disabled={pickedRows.length < 2 || !!none}
              title={none || "A jumper across one level of the blocks picked"}
              value="-"
              onchange={(e) => {
                const v = e.currentTarget.value;
                e.currentTarget.value = "-";
                if (v !== "-") editor.apply((p) => addJumper(p, jumperIds(Number(v))));
              }}>
              <option value="-">Add jumper…</option>
              {#each Array.from({ length: pickedLevels }, (_, n) => n) as n (n)}<option value={n} disabled={!!jumperOn(n)}>{levelName(pickedLevels, n)} level</option>{/each}
            </select>
          {:else}
            {@const why = pickedRows.length > 1 ? jumperOn(0) : "Pick two or more terminals next to each other"}
            <button disabled={!!why} title={why || "A jumper across the terminals picked: it joins them, wired together or not"} onclick={() => editor.apply((p) => addJumper(p, jumperIds(0)))}>Add jumper</button>
          {/if}
        </div>
        <table>
          <thead><tr><th>Terminal</th><th>Device</th><th>Panel side</th><th>Field side</th><th>Sheet · col</th><th></th></tr></thead>
          <tbody>
            {#each rows as r (r.from)}
              {@const bare = r.kind === "block" && !r.device}
              <tr class:on={picked.includes(r.from)} class:part={r.kind !== "block"} class:bare onclick={(e) => pick(r, e)}>
                <td class="tag">
                  {#if r.kind === "block"}
                    <!-- Each terminal's number goes to it on its sheet (v0.9 E180): picked, and framed. -->
                    {#each r.ids as id, n (id)}{n ? " / " : ""}<button class="link" title="Go to it on its sheet: this window folds to its bar" onclick={(e) => (e.stopPropagation(), goToTerminal(id))}>{elById.get(id) ? tagOf(elById.get(id)!) : "?"}</button>{/each}
                  {:else}{r.label}{/if}{#if r.spare}<span class="warn"> / spare</span>{/if}</td>
                <td>{r.device?.name ?? (r.kind === "block" ? `${r.what}, no device` : r.what)}</td>
                <td class="does">{each(r, "panel")}</td>
                <td class="does">{each(r, "field")}</td>
                <td class="where">{wheres(r)}</td>
                <td class="x">
                  {#if r.kind !== "block" || r.device}
                    <button class="x" title={r.kind === "block" ? "Take its device off" : r.kind === "plate" ? "Remove end plate: this one stays off, listed here to put back. End plate wherever the profile changes turns them all on or off" : "Take it off the strip"} onclick={(e) => (e.stopPropagation(), takeOff(r))}>×</button>
                  {/if}
                </td>
              </tr>
              {#each offAfter.get(r.from) ?? [] as key (key)}
                <!-- An end plate taken off by hand (v0.9 E344): not on the strip, the bill or the pick list, till it's put back. -->
                <tr class="part off">
                  <td class="tag">—</td>
                  <td>End plate, taken off</td>
                  <td colspan="3"><button class="back" title="Put this end plate back on the strip" onclick={() => editor.apply((p) => setStripPlate(p, name, key, true))}>Put back</button><span class="hint">its neighbours differ in size, so one would go here</span></td>
                  <td class="x"></td>
                </tr>
              {/each}
            {/each}
          </tbody>
        </table>

        <!-- Jumpers (v0.9 E75): on this strip, and those Ferrule offers. -->
        <h4>Jumpers</h4>
        {#if !jumpers.length && !offers.length}<p class="hint">None, and none to offer: no neighbours here are on one conductor already. Pick neighbours above to join them with one.</p>{/if}
        <table class="jumpers">
          <tbody>
            {#each jumpers as j (j.id)}
              <tr>
                <td>{jumperName(j)}</td>
                <td>{runText(j.terminals)}</td>
                <td class="hint">{onLevel(j.terminals, jumperLevel(editor.project, j))}</td>
                <td>
                  <select value={j.device ?? ""} onchange={(e) => { const v = e.currentTarget.value; editor.apply((p) => setJumperDevice(p, j.id, v || null)); }}>
                    <option value="">No device</option>
                    {#each jumperDevices as d (d.id)}<option value={d.id}>{d.name}</option>{/each}
                  </select>
                </td>
                <td class="x"><button class="x" title="Take the jumper off, on the sheets too" onclick={() => editor.apply((p) => removeJumper(p, j.id))}>×</button></td>
              </tr>
            {/each}
            {#each offers as o, n (n)}
              <tr class="offer">
                <td>Offered: {o.length} way</td>
                <td>{runText(o)}</td>
                <td class="hint">{onLevel(o, levelOf(o[0]!))}</td>
                <td><button onclick={() => editor.apply((p) => addJumper(p, o))}>Add jumper</button></td>
                <td></td>
              </tr>
            {/each}
          </tbody>
        </table>
        <p class="hint">A jumper joins its terminals as a wire would, across blocks of the same number of levels, level to level. None is offered on earths (the rail joins them) or across an end plate.</p>
      </div>

      <div class="side">
        <h4>Ends and markers</h4>
        <div class="tick">
          <label><input type="checkbox" checked={has(setup.clamps, "left")} onchange={(e) => set({ clamps: clampSide(e.currentTarget.checked, has(setup.clamps, "right")) })} /> End clamp, left</label>
          <label><input type="checkbox" checked={has(setup.clamps, "right")} onchange={(e) => set({ clamps: clampSide(has(setup.clamps, "left"), e.currentTarget.checked) })} /> End clamp, right</label>
          {@render partDevice("clampDevice", "endClamp", !!setup.clamps, widths.clamp)}
        </div>
        <div class="tick">
          <label
            ><input type="checkbox" checked={!!setup.carrier} onchange={(e) => set({ carrier: e.currentTarget.checked ? "left" : null })} /> Marker carrier
            <select disabled={!setup.carrier} value={setup.carrier ?? "left"} onchange={(e) => set({ carrier: e.currentTarget.value })}>
              <option value="left">left end</option><option value="right">right end</option><option value="both">both ends</option>
            </select></label
          >
          {@render partDevice("carrierDevice", "markerCarrier", !!setup.carrier, widths.carrier)}
        </div>
        <div class="tick">
          <label><input type="checkbox" checked={!!setup.plates} onchange={(e) => set({ plates: e.currentTarget.checked })} /> End plate wherever the profile changes</label>
          {@render partDevice("plateDevice", "endPlate", !!setup.plates, widths.plate)}
        </div>

        <h4>On the bill of materials</h4>
        {#each bom as l, i (i)}
          <div class="bom" class:warn={l.terminals}>{l.n} × {l.device ? `${l.device.name}${connectionText(l.device) ? `, ${connectionText(l.device).toLowerCase()}` : ""}` : l.terminals ? `${l.what}, no device` : bomWhat(l)}</div>
        {/each}
        {#each jumpers as j (j.id)}
          <div class="bom">1 × {devices.find((d) => d.id === j.device)?.name ?? jumperName(j)}</div>
        {/each}
      </div>
    </div>
  {/if}
</Modal>

{#snippet partDevice(key: "clampDevice" | "carrierDevice" | "plateDevice", kind: string, on: boolean, w: number)}
  {@const list: ProjectDevice[] = ofKind(kind)}
  <label class="dev" title={`The device it's made of: with none it's drawn ${w} mm wide, and it's on the bill and the pick list by what it is`}
    >Device
    <select disabled={!on} value={setup[key] ?? ""} onchange={(e) => set({ [key]: e.currentTarget.value || null })}>
      <option value="">No device ({w} mm)</option>
      {#each list as d (d.id)}<option value={d.id}>{d.name}</option>{/each}
    </select></label
  >
{/snippet}

<style>
  .split {
    display: grid;
    grid-template-columns: 200px 1fr 250px;
    gap: 14px;
    margin-top: 10px;
    border-top: 1px solid var(--line);
  }
  .pal {
    border-right: 1px solid var(--line);
    padding-right: 12px;
  }
  .pill {
    font-size: 11px;
    line-height: 17px;
    padding: 0 7px;
    border-radius: 9px;
    white-space: nowrap;
    color: var(--text-2);
    background: var(--hover);
  }
  .pill.warn {
    color: var(--warn);
    background: var(--warn-bg);
  }
  td.tag {
    font-weight: 600;
    white-space: nowrap;
  }
  td.does,
  td.where {
    color: var(--text-2);
  }
  td.where {
    white-space: nowrap;
  }
  tr.bare td.tag,
  tr.bare td:nth-child(2) {
    color: var(--warn);
  }
  td.x {
    width: 24px;
    text-align: right;
  }
  button.x {
    border: none;
    background: none;
    color: var(--text-3);
    cursor: pointer;
    font-size: 14px;
    padding: 0 4px;
  }
  button.x:hover {
    color: var(--error);
  }
  tr.offer td {
    color: var(--text-2);
  }
  table.jumpers td {
    cursor: default;
  }
  table.jumpers button {
    white-space: nowrap;
  }
  .main {
    min-width: 0;
  }
  .side {
    border-left: 1px solid var(--line);
    padding-left: 14px;
  }
  .card {
    cursor: grab;
  }
  h4 {
    margin: 10px 0 6px;
    font-size: 11px;
    letter-spacing: 0.06em;
    text-transform: uppercase;
    color: var(--text-3);
  }
  .chips {
    display: flex;
    gap: 6px;
    flex-wrap: wrap;
  }
  .chip {
    font-size: 11px;
    color: var(--text-3);
    border: 1px solid var(--line);
    border-radius: 10px;
    padding: 0 7px;
    line-height: 17px;
    white-space: nowrap;
  }
  .chip b {
    font-weight: 500;
    color: var(--text);
  }
  .draw {
    background: var(--panel);
    border: 1px solid var(--line);
    border-radius: 4px;
    padding: 6px;
  }
  .bar {
    display: flex;
    gap: 8px;
    align-items: center;
    margin-top: 8px;
  }
  .grow {
    flex: 1;
  }
  table {
    width: 100%;
    border-collapse: collapse;
    font-size: 12px;
  }
  th {
    text-align: left;
    font-weight: 500;
    color: var(--text-3);
    border-bottom: 1px solid var(--line);
    padding: 4px 6px;
  }
  td {
    padding: 4px 6px;
    border-bottom: 1px solid var(--line);
    cursor: pointer;
  }
  tr.on td {
    background: var(--picked);
  }
  tr.part td {
    color: var(--text-2);
  }
  /* An end plate taken off (v0.9 E344): greyed and struck through, not picked. */
  tr.off td {
    color: var(--text-3);
    cursor: default;
  }
  tr.off td:nth-child(2) {
    text-decoration: line-through;
  }
  button.back {
    margin-right: 8px;
    white-space: nowrap;
  }
  .warn {
    color: var(--warn);
  }
  .hint {
    font-size: 12px;
    color: var(--text-3);
  }
  .tick {
    display: flex;
    flex-direction: column;
    gap: 3px;
    margin-bottom: 8px;
    font-size: 13px;
  }
  .tick .dev {
    font-size: 12px;
    color: var(--text-2);
    padding-left: 22px;
  }
  .card {
    display: block;
    width: 100%;
    text-align: left;
    border: 1px solid var(--line);
    background: var(--button);
    border-radius: 4px;
    padding: 6px 8px;
    margin-bottom: 6px;
    cursor: pointer;
    color: var(--text);
  }
  .card.on {
    border-color: var(--accent);
    background: var(--picked);
  }
  /* One that doesn't suit the terminals picked (v0.9 E178): its tip says why, and what would make it. */
  .card.no {
    opacity: 0.5;
  }
  .tag .link {
    padding: 0;
    font: inherit;
  }
  .card:disabled {
    cursor: default;
  }
  .card b {
    display: block;
    font-weight: 600;
    margin-bottom: 3px;
  }
  .bom {
    font-size: 13px;
    margin: 2px 0;
  }
</style>
