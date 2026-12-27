<script lang="ts">
  /**
   * The Panel window (v0.9 E14), from Layout's bar: one place for the panel's settings, built to the Supplies window's
   * model, a list at the left and the picked one's page beside it. *Enclosure*, the
   * panel's size (v0.9 E85) and its doors and backplates, drawn and set out by picking (v0.9 E90); *Rules of thumb*, Check's info lines and the pack's marking out (its fixings' figures gone, v0.9 E342); *Panel data* and *Build notes*, held once
   * for the panel, every Panel data table showing them following.
   */
  import { addPanelDataRow, movePanelDataRow, type PanelDataRow, type PanelSet } from "../../core/annotations";
  import { LOCK_KEYS } from "../../core/doorlock";
  import { gaSizes, layoutRules } from "../../core/ga";
  import { setCanopy, setGaSize, setGlandPlates, setLayoutRules, setPanelFrame, setPanelSet, setPanelSize, setStandoff, setTermFigure } from "../../core/ops";
  import { panelRows } from "../../core/panelrows";
  import { glandSide } from "../../core/forshow";
  import { BACKPLATE_OFF, type GlandSide } from "../../core/model";
  import { FN_WORDS, HEIGHT_KEYS, TERM_FIGURES, TERM_SIZES, TERM_STACKS, stackSizes, termFigures, type PlugPoints, type TermStack } from "../../core/termrules";
  import type { TermConnection } from "../../core/model";
  import type { Editor } from "../editor.svelte";
  import Modal from "./Modal.svelte";
  import PanelEnclosure from "./PanelEnclosure.svelte";

  let { editor, onclose }: { editor: Editor; onclose: () => void } = $props();

  type Pick = "enclosure" | "rules" | PanelSet;
  const ROWS: { v: Pick; name: string; sub: string }[] = [
    { v: "enclosure", name: "Enclosure", sub: "Its doors and its backplates" },
    { v: "rules", name: "Rules of thumb", sub: "Check's info lines, the pack's marking out" },
    { v: "panel", name: "Panel data", sub: "The assembly's ratings and its enclosure, for a Panel data table" },
    { v: "build", name: "Build notes", sub: "What the builder works to" },
  ];
  let picked: Pick = $state("enclosure");

  const num = (v: string) => Number(v);
  const lr = $derived(layoutRules(editor.project));
  /** The size each kind of part is drawn at with no device (v0.9 E534: from a surface's Properties, gone with Panel's button). */
  const sizes = $derived(gaSizes(editor.project));
  const tf = $derived(termFigures(editor.project));
  /** A figure of the terminal table typed over (v0.9 E399), or Ferrule's again where it's emptied. */
  function setFigure(key: "width" | "fusedWidth" | "height" | "bracket" | "plate" | "partition" | "tolerance", v: string, at?: { connection: TermConnection; col: string }) {
    editor.apply((p) => setTermFigure(p, key, v === "" ? null : num(v), at));
  }
  /** Where a jumper or a test plug can go on each level (V13), upper first: *3 in its middle*, *3 before · 1 after*. */
  function plugText(st: TermStack, c: TermConnection): string {
    const lv = st.plugs[c] ?? [];
    const one = (p: PlugPoints) => (p.middle ? `${p.middle} in its middle` : [p.before ? `${p.before} before` : "", p.after ? `${p.after} after` : ""].filter(Boolean).join(" · ") || "none");
    if (lv.length <= 1) return lv.length ? one(lv[0]!) : "none";
    const names = st.levels.length === 2 ? ["upper", "lower"] : ["upper", "middle", "lower"];
    return lv.map((p, i) => `${names[i]} ${one(p)}`).join(" · ");
  }

  /** A row of the set picked changed, added, moved or deleted: one edit, every table showing it following. */
  function setRows(which: PanelSet, rows: PanelDataRow[], merge?: string) {
    editor.apply((p) => setPanelSet(p, which, rows), merge ? { merge } : undefined);
  }
  /** The panel's box: the Enclosure row's size, and where its gland plates go by themselves (v0.9 E457). */
  const box = $derived(editor.project.panel);
  const autoGland = $derived(box ? glandSide({ ...editor.project, panel: { ...box, glandPlates: undefined } }) : "top");
</script>

<Modal title="Panel" {onclose} width={980}>
  <div class="sview">
    <div class="pt-slist">
      <div class="pt-lhead"><strong>Panel</strong></div>
      {#each ROWS as r (r.v)}
        <button class="pt-srow" class:picked={picked === r.v} onclick={() => (picked = r.v)}>
          <span>{r.name}</span>
          <span class="ssub">{r.sub}</span>
        </button>
      {/each}
    </div>
    <div class="spage">
      {#if picked === "enclosure"}
        <div class="card">
          <div class="chead"><strong>Enclosure</strong><span class="q" title="The panel is one box: its door, the door's inside, its left and right sides, its backplate, its top and its bottom are always there, each worked out from this">?</span></div>
          <PanelEnclosure {editor} ondata={() => (picked = "panel")} />
        </div>
      {:else if picked === "rules"}
        <div class="card">
          <div class="chead"><strong>Rules of thumb</strong><span class="q" title="Rules of thumb a builder works to, for the whole panel: Check gives an info line, or a warning for the door's edge, never an error">?</span></div>
          <div class="grid">
            <label title="A part on a rail nearer than this to trunking alongside it: an info line">Room from trunking (mm)<input type="number" min="0" step="5" value={lr.trunkingRoom} onchange={(e) => editor.apply((p) => setLayoutRules(p, { trunkingRoom: e.currentTarget.value === "" ? null : num(e.currentTarget.value) }))} /></label>
            <label title="A rail with less than this of its length free: an info line">Spare rail (%)<input type="number" min="0" max="100" step="5" value={lr.spareRail} onchange={(e) => editor.apply((p) => setLayoutRules(p, { spareRail: e.currentTarget.value === "" ? null : num(e.currentTarget.value) }))} /></label>
            <label title="A part on the door, or its plate, nearer a door's edge than this: a warning. 0, none">Door edge clearance (mm)<input type="number" min="0" step="5" value={lr.doorEdge} onchange={(e) => editor.apply((p) => setLayoutRules(p, { doorEdge: num(e.currentTarget.value) }))} /></label>
            <label title="The door's sheet, in the 3D view: what's on the door's front stands from its face">Door thickness (mm)<input type="number" min="0.5" step="0.5" value={lr.doorThickness} onchange={(e) => editor.apply((p) => setLayoutRules(p, { doorThickness: num(e.currentTarget.value) || null }))} /></label>
            <label title="Marks nearer than this to one another go on another pass of a mark-out or a drill step (v0.9 E109), so each figure is plainly its mark's">Mark-out spacing (mm)<input type="number" min="1" step="1" value={lr.markSpacing} onchange={(e) => editor.apply((p) => setLayoutRules(p, { markSpacing: e.currentTarget.value === "" ? null : num(e.currentTarget.value) }))} /></label>
          </div>
          <p class="hint">A device's clearances above and below it are <em>Room from trunking</em> until its own are set on its device (<em>Clear above</em>, <em>below</em>).</p>
        </div>
        <!-- Generic sizes (v0.9 E534, ruled 23:33 on mock-up 05): under the rules, where a surface's Properties had them. -->
        <div class="card gsizes">
          <div class="chead"><strong>Generic sizes</strong><span class="q" title="The size each kind of part is drawn at on the panel while it has no device: a device's own size takes over once one's picked">?</span></div>
          <table class="ttable">
            <thead><tr><th>Part</th><th>W (mm)</th><th>H (mm)</th></tr></thead>
            <tbody>
              {#each Object.entries(sizes) as [k, v] (k)}
                <tr>
                  <th title={k}>{v.label}</th>
                  <td><input type="number" step="0.5" value={v.w} aria-label="{v.label}, width" onchange={(e) => editor.apply((p) => setGaSize(p, k, { w: num(e.currentTarget.value) }))} /></td>
                  <td><input type="number" step="0.5" value={v.h} aria-label="{v.label}, height" onchange={(e) => editor.apply((p) => setGaSize(p, k, { h: num(e.currentTarget.value) }))} /></td>
                </tr>
              {/each}
            </tbody>
          </table>
          <p class="hint">For this project, for parts with no device picked: parts already placed keep their size.</p>
        </div>
        <!-- The terminal table (v0.9 E399): the figures a strip's laid out to, typed over as the rules above are (V3), and
             the common stacks each connection comes in, from the sweep, read only. Generic: no maker's name or code (R45). -->
        <div class="card terms">
          <div class="chead"><strong>Terminal blocks</strong><span class="q" title="The figures every strip is laid out to: a block's width by its size and connection, its height by its levels, the brackets, plates and partitions between. From a sweep of the common bodies, the middle of the trade's; type over any that your blocks differ from">?</span><span class="grow"></span><button class="link-btn" disabled={!editor.project.layoutRules?.terminals} onclick={() => editor.apply((p) => { const r = { ...p.layoutRules }; delete r.terminals; if (Object.keys(r).length) p.layoutRules = r; else delete p.layoutRules; })} title="Every figure here back to Ferrule's">Reset</button></div>
          <table class="ttable">
            <thead><tr><th>Width (mm)</th>{#each TERM_SIZES as z (z)}<th>{z} mm²</th>{/each}</tr></thead>
            <tbody>
              {#each [["width", "push", "Push-in"], ["width", "screw", "Screw"], ["fusedWidth", "push", "Fused, push-in"], ["fusedWidth", "screw", "Fused, screw"]] as const as [key, c, name] (key + c)}
                <tr>
                  <th title={key === "fusedWidth" ? "A block with a fused level, where its body is wider than a plain one's" : ""}>{name}</th>
                  {#each TERM_SIZES as z (z)}
                    {@const own = (editor.project.layoutRules?.terminals?.[key]?.[c] as Record<string, number> | undefined)?.[String(z)]}
                    {@const start = (TERM_FIGURES[key][c] as Record<string, number>)[String(z)]}
                    <td><input type="number" min="0.1" step="0.1" class:own={own !== undefined} value={own ?? start ?? ""} placeholder="–" aria-label="{name}, {z} mm², width" onchange={(e) => setFigure(key, e.currentTarget.value, { connection: c, col: String(z) })} /></td>
                  {/each}
                </tr>
              {/each}
            </tbody>
          </table>
          <table class="ttable">
            <thead><tr><th>Height (mm)</th><th>One level</th><th>Two</th><th>Three</th><th>One, a switch</th><th>Two, a switch</th></tr></thead>
            <tbody>
              {#each [["push", "Push-in"], ["screw", "Screw"]] as const as [c, name] (c)}
                <tr>
                  <th>{name}</th>
                  {#each HEIGHT_KEYS as k (k)}
                    {@const own = editor.project.layoutRules?.terminals?.height?.[c]?.[k]}
                    <td><input type="number" min="1" step="0.5" class:own={own !== undefined} value={own ?? TERM_FIGURES.height[c][k]} aria-label="{name}, {k}, height" onchange={(e) => setFigure("height", e.currentTarget.value, { connection: c, col: k })} /></td>
                  {/each}
                </tr>
              {/each}
            </tbody>
          </table>
          <div class="grid">
            <label title="An end bracket at each end of each run">End bracket (mm)<input type="number" min="0.5" step="0.5" value={tf.bracket} onchange={(e) => setFigure("bracket", e.currentTarget.value)} /></label>
            <label title="Where the profile changes and at each run's right end, in the profile and colour of the block to its left">End plate (mm)<input type="number" min="0.1" step="0.1" value={tf.plate} onchange={(e) => setFigure("plate", e.currentTarget.value)} /></label>
            <label title="Between groups that must be kept apart">Partition (mm)<input type="number" min="0.1" step="0.1" value={tf.partition} onchange={(e) => setFigure("partition", e.currentTarget.value)} /></label>
            <label title="Mounting tolerance a block: a run's length counts each block's width and this">Tolerance a block (mm)<input type="number" min="0" step="0.1" value={tf.tolerance} onchange={(e) => setFigure("tolerance", e.currentTarget.value)} /></label>
            <label title="Which side a strip's number markers go to start; each strip can say otherwise">Markers
              <select value={tf.markers} onchange={(e) => editor.apply((p) => setTermFigure(p, "markers", e.currentTarget.value as "field" | "panel"))}>
                <option value="field">Field side</option>
                <option value="panel">Panel side</option>
              </select>
            </label>
          </div>
          <p class="hint">Sizes are 2.5 to 35 mm²: a block takes its size ferruled, a bare wire usually a size up. Above 35 mm² the wire goes to its breaker. A figure you've typed is bold; empty, it's Ferrule's again.</p>
          {#each ["push", "screw"] as const as c (c)}
            {@const stacks = TERM_STACKS.filter((x) => x[c])}
            <div class="stacks">
              <div class="shead"><strong>{c === "push" ? "Push-in" : "Screw"}</strong> <span class="dim">the common stacks, {stacks.length}, upper level first</span></div>
              {#each [1, 2, 3] as n (n)}
                {@const these = stacks.filter((x) => x.levels.length === n)}
                {#if these.length}
                  <div class="sgroup">{n === 1 ? "One level" : n === 2 ? "Two levels" : "Three levels"} · {these.length}</div>
                  <div class="stiles">
                    {#each these as st (st.levels.join("/") + (st.foot ? "f" : ""))}
                      {@const sizes = stackSizes(st, c)}
                      {@const body = st[c]![String(sizes[0])]!}
                      <div class="stile">
                        <span class="sname">{st.levels.map((f) => FN_WORDS[f]).join(" / ")}{st.linked ? ", linked" : ""}{st.foot ? ", an earth foot" : ""}</span>
                        <span class="dim">{sizes.join(", ")} mm² · {body[0]} × {body[1]} mm at {sizes[0]} mm²</span>
                        <span class="plugs">{plugText(st, c)}</span>
                      </div>
                    {/each}
                  </div>
                {/if}
              {/each}
            </div>
          {/each}
          <p class="hint">These stacks are the catalogue. A block that isn't one of them, in its connection and size, is <em>speculative</em>: its figures are estimated, and it may be in a catalogue we don't know (a two-level block of four connections is none of them). A catalogued block is <em>exotic</em> where a switch shares its body with another terminal, where it's one range's (a two-level block of three connections), or in any colour but beige: usually to order. It's <em>discouraged</em> where its size is smaller than its wire, where it's a screw block in a push-in strip or the reverse, or where it has three levels. Each is allowed and marked; only an <em>impossible</em> block is refused: three switchable levels, or a fuse on any level but the upper (a lower level's switch area is inset, too small for a fuse).</p>
        </div>
      {:else}
        {@const which = picked}
        {@const rows = panelRows(editor.project, which)}
        {@const shownTitle = `Ticked, a ${which === "build" ? "Build notes" : "Panel data"} table on a sheet shows it; unticked, it keeps what it's set to and isn't printed`}
        {@const setRow = (key: string, patch: { on?: boolean; value?: string; name?: string; rest?: string }) =>
          setRows(which, rows.map((r) => (r.key === key ? { ...r, ...patch } : r)), patch.value !== undefined || patch.name !== undefined || patch.rest !== undefined ? `pd:${which}:${key}` : undefined)}
        <div class="card">
          <div class="chead">
            <strong>{which === "build" ? "Build notes" : "Panel data"}</strong><span class="dim">{rows.filter((r) => r.on).length} shown</span>
            <span class="q" title="Every value is typed by you, but the panel's own (v0.9 E457): its enclosure's size, its mounting frame, its gland plate and its weather protection are set in their rows here, in either set, and shape the panel. Ferrule fills none of the rest in and checks none. A row is set whether it's ticked or not: a Panel data table on a sheet shows the ticked ones, headed {which === 'build' ? 'BUILD NOTES' : 'PANEL DATA'}">?</span>
            <span class="grow"></span>
            <button onclick={() => setRows(which, addPanelDataRow(rows))}>+ Row</button>
          </div>
          <datalist id="ferrule-lock-keys">{#each LOCK_KEYS as k (k.name)}<option value={k.name}></option>{/each}</datalist>
          <div class="pdrows">
            {#each rows as r, i (r.key)}
              {#if r.own}
                <label class="pdrow" title="A row of your own">
                  <input type="checkbox" checked={r.on} title={shownTitle} onchange={(e) => setRow(r.key, { on: e.currentTarget.checked })} />
                  <input class="pdownname" value={r.name} placeholder="Its name" onchange={(e) => setRow(r.key, { name: e.currentTarget.value })} />
                </label>
              {:else}
                <label class="pdrow" title={r.name}>
                  <input type="checkbox" checked={r.on} title={shownTitle} onchange={(e) => setRow(r.key, { on: e.currentTarget.checked })} />
                  <span class="pdname">{r.name}</span>
                </label>
              {/if}
              {#if r.setting && box}
                <!-- One of the panel's own settings (v0.9 E457, ruled 15:19 and 16:56, on mock-up 07): set here, as Enclosure's
                     controls were, ticked or not; a table on a sheet prints the panel's. -->
                <span class="pdset">
                  {#if r.setting === "enclosure"}
                    <input class="mm" type="number" min="50" step="10" value={box.w} aria-label="Width (mm)" title={box.frame ? "Its overall width, from its sheet: the figures for the frame are taken off it" : "Its width, inside"} onchange={(e) => editor.apply((p) => setPanelSize(p, { w: Number(e.currentTarget.value) }))} />
                    <span class="x">×</span>
                    <input class="mm" type="number" min="50" step="10" value={box.h} aria-label="Height (mm)" title={box.frame ? "Its overall height, from its sheet" : "Its height, inside"} onchange={(e) => editor.apply((p) => setPanelSize(p, { h: Number(e.currentTarget.value) }))} />
                    <span class="x">×</span>
                    <input class="mm" type="number" min="20" step="10" value={box.d} aria-label="Depth (mm)" title="Its depth, front to back, inside: its sides, its top and its bottom are worked out from it, and Check reads parts' depths against it" onchange={(e) => editor.apply((p) => setPanelSize(p, { d: Number(e.currentTarget.value) }))} />
                    <span class="x">mm</span>
                    <input class="rest" value={r.rest ?? ""} placeholder="steel" aria-label="What else the row says" title="What else the row says after its size: its material, its colour" onchange={(e) => setRow(r.key, { rest: e.currentTarget.value })} />
                  {:else if r.setting === "frame"}
                    <select value={box.frame ? "on" : ""} aria-label="Mounting frame" title="A frame of posts and cross members inside it and inside its doors, as a floor-standing one often has. The backplate starts 100 mm narrower and 112 mm shorter than the enclosure, to go inside it (50 mm each way without); Check warns of a part on a door's frame; the 3D view shows it" onchange={(e) => editor.apply((p) => setPanelFrame(p, e.currentTarget.value === "on"))}><option value="">None</option><option value="on">Fitted</option></select>
                  {:else if r.setting === "standoff"}
                    <!-- Its backplates' stand-off (v0.9 E488, ruled 26 Dec 2026, 07:20): once on Enclosure's page. -->
                    <input class="mm" type="number" min="0" step="1" value={box.standoff ?? BACKPLATE_OFF} aria-label="Backplate stands off (mm)" title="How far each backplate's face is from the enclosure's back: Check reads the depths of what's on it, and the 3D view shows it, from there. 51 mm to start; less where your enclosure's sheet says so" onchange={(e) => editor.apply((p) => setStandoff(p, e.currentTarget.value === "" ? undefined : Number(e.currentTarget.value)))} />
                    <span class="x">mm</span>
                  {:else if r.setting === "glandPlate"}
                    <select value={box.glandPlates ?? ""} aria-label="Gland plate" title="Which side its gland plates are on, in the 3D view and in the build pack's picture of what bonds to what: the top, as most are, unless its glands are laid out on the bottom and not the top, or it has a rain canopy" onchange={(e) => editor.apply((p) => setGlandPlates(p, (e.currentTarget.value || undefined) as GlandSide | undefined))}><option value="">Auto ({autoGland === "top" ? "Top" : "Bottom"})</option><option value="top">Top</option><option value="bottom">Bottom</option></select>
                  {:else}
                    <select value={box.canopy ? "canopy" : ""} aria-label="Weather protection" title="A sloped hood over its top, out past its front and both sides, as one that stands outside has: its gland plates are then on the bottom, unless set. For show, in the 3D view and the pictures taken from it; the panel's own sizes don't change" onchange={(e) => editor.apply((p) => setCanopy(p, e.currentTarget.value === "canopy"))}><option value="">None</option><option value="canopy">Rain canopy</option></select>
                  {/if}
                </span>
              {:else}
              <!-- The key its locks take (v0.9 E191): picked from the list, or typed. -->
              <!-- Set whether it's ticked or not (v0.9 E489, ruled 26 Dec 2026, 07:36): its tick says only whether it's printed. -->
              <input class="pdvalue" value={r.value} placeholder={r.example} list={r.key === "lock" ? "ferrule-lock-keys" : undefined} title={r.key === "lock" ? "The key its locks take: pick one, or type your own. One from the list is on the lock in the 3D view; anything else is a plain round lock" : undefined} onchange={(e) => setRow(r.key, { value: e.currentTarget.value })} />
              {/if}
              <span class="pdmove">
                <button title="Move it up" disabled={i === 0} onclick={() => setRows(which, movePanelDataRow(rows, r.key, -1))}>↑</button>
                <button title="Move it down" disabled={i === rows.length - 1} onclick={() => setRows(which, movePanelDataRow(rows, r.key, 1))}>↓</button>
                {#if r.own}<button title="Delete this row" onclick={() => setRows(which, rows.filter((x) => x.key !== r.key))}>✕</button>{/if}
              </span>
            {/each}
          </div>
        </div>
      {/if}
    </div>
  </div>
</Modal>

<style>
  .sview {
    display: grid;
    grid-template-columns: 240px minmax(0, 1fr);
    gap: 12px;
    min-height: 420px;
  }
  .pt-srow {
    display: grid;
    gap: 2px;
    width: 100%;
    padding: 7px 10px 7px 16px;
    border: none;
    border-bottom: 1px solid var(--line);
    border-radius: 0;
    background: none;
    text-align: left;
    cursor: pointer;
  }
  .ssub {
    font-size: 12px;
    color: var(--text-2);
  }
  .spage {
    min-width: 0;
    overflow: auto;
  }
  .card {
    border: 1px solid var(--line);
    border-radius: 6px;
    background: var(--panel);
    padding-bottom: 8px;
  }
  .chead {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 8px 10px;
    border-bottom: 1px solid var(--line);
  }
  .grow {
    flex: 1;
  }
  .dim {
    color: var(--text-3);
    font-size: 12px;
  }
  .q {
    color: var(--text-3);
    cursor: help;
  }
  .hint {
    margin: 8px 10px 0;
    font-size: 12px;
    color: var(--text-2);
  }
  .grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 8px 14px;
    padding: 10px;
  }
  /* The terminal table (v0.9 E399): a figure a column, compact; one typed over is bold. Generic sizes (v0.9 E534) the same. */
  .terms,
  .gsizes {
    margin-top: 10px;
  }
  .ttable {
    margin: 8px 10px 0;
    border-collapse: collapse;
    font-size: 12px;
  }
  .ttable th {
    font-weight: 500;
    color: var(--text-2);
    text-align: left;
    padding: 2px 6px 2px 0;
    white-space: nowrap;
  }
  .ttable td {
    padding: 2px 4px 2px 0;
  }
  .ttable input {
    width: 64px;
  }
  .ttable input.own {
    font-weight: 700;
  }
  .stacks {
    margin: 10px 10px 0;
  }
  .shead {
    font-size: 13px;
  }
  .sgroup {
    margin: 6px 0 4px;
    font-size: 12px;
    color: var(--text-2);
  }
  .stiles {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(190px, 1fr));
    gap: 6px;
  }
  .stile {
    display: flex;
    flex-direction: column;
    gap: 2px;
    padding: 6px 8px;
    border: 1px solid var(--line);
    border-radius: 6px;
    font-size: 12px;
  }
  .sname {
    font-weight: 600;
  }
  .plugs {
    color: var(--accent);
  }
  .grid label {
    display: flex;
    flex-direction: column;
    gap: 3px;
    font-size: 12px;
    color: var(--text-2);
  }
  .pdrows {
    display: grid;
    grid-template-columns: minmax(0, 1.4fr) minmax(0, 1fr) auto;
    gap: 3px 8px;
    align-items: center;
    padding: 8px 10px 0;
  }
  .pdrow {
    display: flex;
    align-items: center;
    gap: 6px;
    min-width: 0;
    font-size: 13px;
  }
  .pdname {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .pdvalue,
  .pdownname {
    min-width: 0;
  }
  /* A setting's controls in the value's place (v0.9 E457): the Enclosure's three sizes, its words under them, or a
     drop-down. */
  .pdset {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 4px;
    min-width: 0;
  }
  .pdset .mm {
    width: 64px;
  }
  .pdset .x {
    color: var(--text-3);
    font-size: 12px;
    white-space: nowrap;
  }
  .pdset .rest {
    flex: 1 1 100%;
    min-width: 0;
  }
  .pdset select {
    flex: 1;
    min-width: 0;
  }
  .pdownname {
    flex: 1;
  }
  .pdmove {
    display: flex;
  }
  .pdmove button {
    padding: 0 4px;
    min-width: 0;
    font-size: 11px;
    line-height: 18px;
  }
</style>
