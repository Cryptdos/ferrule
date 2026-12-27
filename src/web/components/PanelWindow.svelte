<script lang="ts">
  /**
   * The Panel window (v0.9 E14), from Layout's bar: one place for the panel's settings, built to the Supplies window's
   * model, a list at the left and the picked one's page beside it. *Enclosure*, the
   * panel's size (v0.9 E85) and its doors and backplates, drawn and set out by picking (v0.9 E90); *Rules of thumb*, Check's info lines and the pack's marking out (its fixings' figures gone, v0.9 E342); *Terminal blocks*, the figures strips are laid out to and the common stacks (v0.9 E399; a page of its own, v0.9 E540); *Panel data and build notes*, held once
   * for the panel, one grid (v0.9 E537; two pages before, v0.9 E14), every Panel data and Build notes table following.
   */
  import { gaSizes, layoutRules } from "../../core/ga";
  import { setGaSize, setLayoutRules, setTermFigure } from "../../core/ops";
  import { FN_WORDS, HEIGHT_KEYS, TERM_FIGURES, TERM_SIZES, TERM_STACKS, fnColour, plugWords, stackSizes, termFigures, type MarkerSide, type TermStack } from "../../core/termrules";
  import { blockShapes } from "../../core/termdraw";
  import type { TermConnection } from "../../core/model";
  import type { Editor } from "../editor.svelte";
  import Modal from "./Modal.svelte";
  import PanelEnclosure from "./PanelEnclosure.svelte";
  import PanelDataGrid from "./PanelDataGrid.svelte";
  import TermFace from "./TermFace.svelte";

  let { editor, onclose }: { editor: Editor; onclose: () => void } = $props();

  type Pick = "enclosure" | "rules" | "terms" | "data";
  const ROWS: { v: Pick; name: string; sub: string }[] = [
    { v: "enclosure", name: "Enclosure", sub: "Its doors and its backplates" },
    { v: "rules", name: "Rules of thumb", sub: "Check's info lines, the pack's marking out" },
    // A page of its own (v0.9 E540): a card on Rules of thumb's page before.
    { v: "terms", name: "Terminal blocks", sub: "The figures strips are laid out to, and the common stacks" },
    // One page, one grid (v0.9 E537): *Panel data* and *Build notes* were a page each.
    { v: "data", name: "Panel data and build notes", sub: "The assembly's ratings, its enclosure and what the builder works to, a tick for each table" },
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
  /** The common stacks' heads open (v0.9 E542): a connection's, `push`, and its levels', `push:2`; all folded to start. */
  let openStacks = $state(new Set<string>());
  function flipStacks(key: string) {
    const s = new Set(openStacks);
    if (s.has(key)) s.delete(key);
    else s.add(key);
    openStacks = s;
  }
  /** A stack's face (v0.9 E542): from the one geometry, at its smallest size, in its colour by its function, upright, no words. */
  function stackFace(st: TermStack, c: TermConnection) {
    const size = stackSizes(st, c)[0]!;
    const [w, h] = st[c]![String(size)]!;
    const levels = st.levels.map((fn) => ({ fn }));
    return blockShapes({ w, h, colour: fnColour(levels) ?? "Be" }, levels, c, size, [], "field", { text: false });
  }
  /** Where a jumper or a test plug can go on each level (V13), said plainly (v0.9 E543: `plugWords`), upper first. */
  const plugsOf = (st: TermStack, c: TermConnection) => plugWords(st.plugs[c] ?? []);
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
          <PanelEnclosure {editor} ondata={() => (picked = "data")} />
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
      {:else if picked === "terms"}
        <!-- The terminal table (v0.9 E399): the figures a strip's laid out to, typed over as the rules of thumb are (V3), and
             the common stacks each connection comes in, from the sweep, read only. Generic: no maker's name or code (R45).
             A page of its own (v0.9 E540, as drafted): a card on Rules of thumb's page before. -->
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
            <label title="Which side a strip's number markers go to start, or both sides: each level marked at both its ends; each strip can say otherwise">Markers
              <select value={tf.markers} onchange={(e) => editor.apply((p) => setTermFigure(p, "markers", e.currentTarget.value as MarkerSide))}>
                <option value="field">Field side</option>
                <option value="panel">Panel side</option>
                <option value="both">Both sides</option>
              </select>
            </label>
          </div>
          <!-- Without its sentence on what's above 35 mm² (v0.9 E541, as drafted). -->
          <p class="hint">Sizes are 2.5 to 35 mm²: a block takes its size ferruled, a bare wire usually a size up. A figure you've typed is bold; empty, it's Ferrule's again.</p>
          <!-- The common stacks in groups that fold (v0.9 E542, as drafted): each connection, and each count of levels in it,
               a head that folds, folded to start, its count beside it; each stack's tile with its face at its left. -->
          {#each ["push", "screw"] as const as c (c)}
            {@const stacks = TERM_STACKS.filter((x) => x[c])}
            {@const shut = !openStacks.has(c)}
            <div class="stacks">
              <button class="shead fold" aria-expanded={!shut} onclick={() => flipStacks(c)} title={shut ? "Open it" : "Fold it away"}><span class="caret">{shut ? "▸" : "▾"}</span><strong>{c === "push" ? "Push-in" : "Screw"}</strong> <span class="dim">the common stacks, {stacks.length}, upper level first</span></button>
              {#if !shut}
                {#each [1, 2, 3] as n (n)}
                  {@const these = stacks.filter((x) => x.levels.length === n)}
                  {@const key = `${c}:${n}`}
                  {#if these.length}
                    <button class="sgroup fold" aria-expanded={openStacks.has(key)} onclick={() => flipStacks(key)} title={openStacks.has(key) ? "Fold it away" : "Open it"}><span class="caret">{openStacks.has(key) ? "▾" : "▸"}</span>{n === 1 ? "One level" : n === 2 ? "Two levels" : "Three levels"} · {these.length}</button>
                    {#if openStacks.has(key)}
                      <div class="stiles">
                        {#each these as st (st.levels.join("/") + (st.foot ? "f" : ""))}
                          {@const sizes = stackSizes(st, c)}
                          {@const body = st[c]![String(sizes[0])]!}
                          {@const name = `${st.levels.map((f) => FN_WORDS[f]).join(" / ")}${st.linked ? ", linked" : ""}${st.foot ? ", an earth foot" : ""}`}
                          {@const plugs = plugsOf(st, c)}
                          <div class="stile">
                            <TermFace shapes={stackFace(st, c)} w={body[0]} h={body[1]} label="{name}, its face at {sizes[0]} mm²" />
                            <div class="stext">
                              <span class="sname">{name}</span>
                              <span class="dim">{sizes.join(", ")} mm² · {body[0]} × {body[1]} mm at {sizes[0]} mm²</span>
                              <!-- Said plainly (v0.9 E543): one level's on one line; several, a level a line under the head. -->
                              <span class="plugs">{plugs.head}</span>
                              {#each plugs.lines as line (line)}<span class="plugs lv">{line}</span>{/each}
                            </div>
                          </div>
                        {/each}
                      </div>
                    {/if}
                  {/if}
                {/each}
              {/if}
            </div>
          {/each}
          <p class="hint">These stacks are the catalogue. A block that isn't one of them, in its connection and size, is <em>speculative</em>: its figures are estimated, and it may be in a catalogue we don't know (a two-level block of four connections is none of them). A catalogued block is <em>exotic</em> where a switch shares its body with another terminal, where it's one range's (a two-level block of three connections), or in any colour but beige: usually to order. It's <em>discouraged</em> where its size is smaller than its wire, where it's a screw block in a push-in strip or the reverse, or where it has three levels. Each is allowed and marked; only an <em>impossible</em> block is refused: three switchable levels, or a fuse on any level but the upper (a lower level's switch area is inset, too small for a fuse).</p>
        </div>
      {:else}
        <!-- The panel's data and build notes as one grid (v0.9 E537, as drafted): two pages before, each its own values. -->
        <div class="card">
          <div class="chead">
            <strong>Panel data and build notes</strong>
            <span class="q" title="One value a row, and two ticks: Build notes and Panel data, each saying which table on a sheet shows the row, so the two never say different things. Every value is typed by you, but the panel's own (v0.9 E457): its enclosure's size, its mounting frame, its backplates' stand-off, its gland plate and its weather protection are set in their rows here and shape the panel. Ferrule fills none of the rest in and checks none. A row is set whether it's ticked or not">?</span>
          </div>
          <PanelDataGrid {editor} />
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
  /* The terminal table (v0.9 E399): a figure a column, compact; one typed over is bold. Generic sizes (v0.9 E534) under the
     rules of thumb; the terminal blocks a page of their own (v0.9 E540). */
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
    margin: 6px 0 4px 14px;
    font-size: 12px;
    color: var(--text-2);
  }
  /* A head that folds (v0.9 E542): its caret before it, the whole line its button. */
  .fold {
    display: flex;
    align-items: center;
    gap: 4px;
    width: 100%;
    padding: 2px 0;
    border: none;
    background: none;
    text-align: left;
    cursor: pointer;
  }
  .caret {
    width: 10px;
    color: var(--text-3);
  }
  .stiles {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(210px, 1fr));
    gap: 6px;
    margin-left: 14px;
  }
  /* A stack's tile: its face at its left (v0.9 E542), its words beside it. */
  .stile {
    display: flex;
    align-items: flex-start;
    gap: 8px;
    padding: 6px 8px;
    border: 1px solid var(--line);
    border-radius: 6px;
    font-size: 12px;
  }
  .stext {
    display: flex;
    flex-direction: column;
    gap: 2px;
    min-width: 0;
  }
  .sname {
    font-weight: 600;
  }
  .plugs {
    color: var(--accent);
  }
  .plugs.lv {
    padding-left: 8px;
  }
  .grid label {
    display: flex;
    flex-direction: column;
    gap: 3px;
    font-size: 12px;
    color: var(--text-2);
  }
</style>
