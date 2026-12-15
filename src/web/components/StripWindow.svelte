<script lang="ts">
  import { suitsKind } from "../../core/devices";
  /**
   * A terminal strip's window (v0.8 E316): the strip as it's built, left to right, and listed. Draft owns which
   * terminals it has, their numbers and their order; this says what each is made of (its device, picked rows together:
   * *Change device to…*) and what sits round them (end clamps, a marker carrier, end plates: ticks, all off to start).
   * Nothing here adds a terminal. Opened from a strip's *Terminals…* in Layout, or its row in Devices.
   */
  import { SUITS, bareTerminalSize } from "../../core/ga";
  import { STRIP_PART_W, stripBom, stripExtent, stripNames, stripPieces, stripRows, terminalSuits, type StripRow, type StripSetup } from "../../core/strips";
  import { TERMINAL_KINDS, sizeText, type ProjectDevice } from "../../core/devices";
  import { setDevices, setStripSetup } from "../../core/ops";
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
  const rows = $derived(stripRows(pieces, (el: Element) => displayTag(el, editor.project), (el: Element) => sheetOf.get(el.id) ?? 0));
  const ext = $derived(stripExtent(pieces));
  const terminals = $derived(pieces.reduce((a, p) => a + p.terminals.length, 0));
  const blocks = $derived(pieces.filter((p) => p.kind === "block").length);
  const setup = $derived<StripSetup>(editor.project.strips?.[name] ?? {});
  const devices = $derived(editor.project.devices ?? []);
  const terminalDevices = $derived(devices.filter((d) => TERMINAL_KINDS.includes(d.kind)));
  const ofKind = (k: string) => devices.filter((d) => d.kind === k);
  const kindLabel = (k: string) => SUITS.find((x) => x.key === k)?.label ?? "Anything";

  /** Rows picked, by where they start in the strip: kept while the rows are regrouped. */
  let picked: number[] = $state([]);
  const pickedRows = $derived(rows.filter((r) => picked.includes(r.from) && r.kind === "block"));
  const pickedIds = $derived(pickedRows.flatMap((r) => r.ids));
  /** What the picked terminals are: one kind, or none where they differ. */
  const pickedKind = $derived.by(() => {
    const els = pickedIds.map((id) => editor.project.pages.flatMap((pg) => pg.elements).find((e) => e.id === id)).filter((e): e is Element => !!e);
    const kinds = new Set(els.map((e) => terminalSuits(e)));
    return kinds.size === 1 ? [...kinds][0]! : "";
  });
  const suiting = $derived(pickedKind ? devices.filter((d) => suitsKind(d, pickedKind)) : []);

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
  const bom = $derived(stripBom(pieces));
  const sheetsText = (s: number[]) => (s.length ? `sheet${s.length === 1 ? "" : "s"} ${s.join(", ")}` : "");
</script>

<Modal title={`Terminal strip ${name}`} store="strip" width={1240} {onclose}>
  {#if !exists}
    <p class="hint">There's no terminal strip {name} now: its terminals have gone from the sheets, or it's been renamed.</p>
  {:else}
    <div class="split">
      <div class="main">
        <div class="chips">
          <span class="chip"><b>{terminals}</b> terminal{terminals === 1 ? "" : "s"} from Draft</span>
          <span class="chip"><b>{blocks}</b> block{blocks === 1 ? "" : "s"}</span>
          <span class="chip">Length <b>{ext.w} mm</b></span>
          <span class="chip">Tallest <b>{ext.h} mm</b></span>
        </div>
        <h4>The strip, as it's built · left to right</h4>
        <div class="draw">
          <StripDrawing {pieces} {name} picked={picked} rowOf={rowOfPiece} onpick={(r, e) => pick(r, e)} tag={tagOf} />
          <p class="key">Grey: end clamp, end plate · white: marker carrier · beige: a terminal of one level · blue: of two or three · green: earth</p>
        </div>

        <div class="bar">
          <h4 class="grow">Its terminals</h4>
          <span class="hint">{pickedRows.length ? `${pickedRows.length} row${pickedRows.length === 1 ? "" : "s"} picked` : "Pick rows (Shift or Ctrl for more)"}</span>
          <select
            disabled={!pickedRows.length || !pickedKind}
            title={pickedRows.length && !pickedKind ? "The rows picked are different kinds of terminal: pick terminals of one kind" : "Give the terminals picked a device that suits what they are"}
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
        </div>
        <table>
          <thead><tr><th>Terminal</th><th>Device</th><th>Width</th><th>Levels</th><th>Wires</th></tr></thead>
          <tbody>
            {#each rows as r (r.from)}
              <tr class:on={picked.includes(r.from)} class:part={r.kind !== "block"} onclick={(e) => pick(r, e)}>
                <td>{r.label}</td>
                <td>{r.device?.name ?? `${r.what}, no device`}</td>
                <td>{r.w} mm</td>
                <td>{r.kind === "block" ? r.levels : ""}{#if r.spare}<span class="warn"> · {r.spare} spare</span>{/if}</td>
                <td>{sheetsText(r.sheets)}</td>
              </tr>
            {/each}
          </tbody>
        </table>
        <p class="hint">Draft says which terminals the strip has, their numbers and their order; this window says what each is made of and what sits round them, and never adds a terminal. A device of two or three levels takes that many terminals next to each other, upper first; one left over leaves a level spare, and Check says so.</p>
      </div>

      <div class="side">
        <h4>Ends and markers</h4>
        <div class="tick">
          <label><input type="checkbox" checked={has(setup.clamps, "left")} onchange={(e) => set({ clamps: clampSide(e.currentTarget.checked, has(setup.clamps, "right")) })} /> End clamp, left</label>
          <label><input type="checkbox" checked={has(setup.clamps, "right")} onchange={(e) => set({ clamps: clampSide(has(setup.clamps, "left"), e.currentTarget.checked) })} /> End clamp, right</label>
          {@render partDevice("clampDevice", "endClamp", !!setup.clamps, STRIP_PART_W.clamp)}
        </div>
        <div class="tick">
          <label
            ><input type="checkbox" checked={!!setup.carrier} onchange={(e) => set({ carrier: e.currentTarget.checked ? "left" : null })} /> Marker carrier
            <select disabled={!setup.carrier} value={setup.carrier ?? "left"} onchange={(e) => set({ carrier: e.currentTarget.value })}>
              <option value="left">left end</option><option value="right">right end</option><option value="both">both ends</option>
            </select></label
          >
          {@render partDevice("carrierDevice", "markerCarrier", !!setup.carrier, STRIP_PART_W.carrier)}
        </div>
        <div class="tick">
          <label><input type="checkbox" checked={!!setup.plates} onchange={(e) => set({ plates: e.currentTarget.checked })} /> End plate wherever the profile changes</label>
          {@render partDevice("plateDevice", "endPlate", !!setup.plates, STRIP_PART_W.plate)}
        </div>

        <h4>Terminal devices · from Devices</h4>
        {#if !terminalDevices.length}
          <p class="hint">No terminal devices in the project yet: add them in Devices… (a terminal, fused, disconnect or earth terminal).</p>
        {/if}
        {#each terminalDevices as d (d.id)}
          {@const fits = !!pickedKind && d.kind === pickedKind}
          <button
            class="card"
            class:on={pickedRows.length > 0 && pickedRows.every((r) => r.device?.id === d.id)}
            disabled={!fits}
            title={fits ? `Give the rows picked ${d.name}` : pickedRows.length ? `${d.name} is a ${kindLabel(d.kind).toLowerCase()}: it doesn't suit the terminals picked` : "Pick rows to give them this device"}
            onclick={() => giveDevice(d.id)}>
            <b>{d.name}</b>
            <span class="chips">
              <span class="chip">{sizeText(d)}</span>
              <span class="chip">{kindLabel(d.kind)}</span>
              <span class="chip">{d.levels ?? 1} level{(d.levels ?? 1) === 1 ? "" : "s"}</span>
              {#if d.conductor}<span class="chip">{d.conductor} mm²</span>{/if}
              {#if d.ratedA}<span class="chip">{d.ratedA} A</span>{/if}
            </span>
          </button>
        {/each}

        <h4>On the bill of materials</h4>
        {#each bom as l, i (i)}
          <div class="bom">{l.n} × {l.device ? l.device.name : `${l.what}, no device`}</div>
        {/each}
      </div>
    </div>
  {/if}
</Modal>

{#snippet partDevice(key: "clampDevice" | "carrierDevice" | "plateDevice", kind: string, on: boolean, w: number)}
  {@const list: ProjectDevice[] = ofKind(kind)}
  <label class="dev" title={`The device it's made of: with none it's drawn ${w} mm wide, and Check counts it with the things that have no device`}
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
    grid-template-columns: 1fr 300px;
    gap: 16px;
  }
  .main {
    min-width: 0;
  }
  .side {
    border-left: 1px solid var(--line);
    padding-left: 14px;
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
    background: var(--raised);
    border: 1px solid var(--line);
    border-radius: 4px;
    padding: 6px;
  }
  .key {
    margin: 4px 0 0;
    font-size: 11px;
    color: var(--text-3);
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
