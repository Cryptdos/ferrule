<script lang="ts">
  /**
   * The Panel window (v0.9 E14), from Layout's bar: one place for the panel's settings, built to the Supplies window's
   * model, a list at the left and the picked one's page beside it. *Enclosure*, the
   * panel's size (v0.9 E85) and its doors and backplates, drawn and set out by picking (v0.9 E90); *Rules of thumb*, Check's info lines and the pack's marking out (its fixings' figures gone, v0.9 E342); *Terminal blocks*, the figures strips are laid out to and the common stacks (v0.9 E399; a page of its own, v0.9 E540); *Panel data and build notes*, held once
   * for the panel, one grid (v0.9 E537; two pages before, v0.9 E14), every Panel data and Build notes table following.
   */
  import { GA_SIZES, layoutRules } from "../../core/ga";
  import { setGaSize, setLayoutRules, setTermFigure } from "../../core/ops";
  import { FN_WORDS, HEIGHT_KEYS, TERM_FIGURES, TERM_SIZES, TERM_STACKS, fnColour, plugWords, stackSizes, termFigures, type MarkerSide, type TermStack } from "../../core/termrules";
  import { blockShapes } from "../../core/termdraw";
  import type { TermConnection } from "../../core/model";
  import type { Editor } from "../editor.svelte";
  import type { GCell, GCol, GGroup, GRow } from "../gridtypes";
  import Modal from "./Modal.svelte";
  import PanelEnclosure from "./PanelEnclosure.svelte";
  import PanelDataGrid from "./PanelDataGrid.svelte";
  import ShortGrid from "./ShortGrid.svelte";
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
  // --- Its size tables on the grid (v0.9 E820) --------------------------------------------------------------------
  /** A figure: the project's own bold, saying Ferrule's; else Ferrule's; none where it has neither. */
  const figure = (own: number | undefined, start: number | undefined): GCell => ({ text: String(own ?? start ?? ""), strong: own !== undefined, title: own === undefined ? "" : start === undefined ? "Yours: empty it for none" : `Yours: empty it for Ferrule's ${start}`, ...(own === undefined && start === undefined ? { ghost: "–" } : {}) });
  /** What's set in one, as figures in mm, null to have Ferrule's again: one change; words that aren't a figure refused. */
  function figures(sets: { row: GRow; col: string; value: string }[], put: (p: typeof editor.project, row: string, col: string, v: number | null) => void) {
    const them = sets.map((x) => ({ row: x.row.id, col: x.col, v: x.value.trim() === "" ? null : Number(x.value.replace(/\s*mm$/i, "").replace(",", ".")) }));
    if (them.some((x) => x.v !== null && !(x.v > 0))) return editor.flash("That's a figure in mm, more than 0", undefined, { tone: "warning" });
    editor.apply((p) => them.forEach((x) => put(p, x.row, x.col, x.v)));
  }
  /** The size each kind of part is drawn at with no device (v0.9 E534: from a surface's Properties, gone with Panel's button). */
  const SIZE_COLS: GCol[] = [{ key: "part", label: "Part", w: 230 }, { key: "w", label: "W (mm)", w: 76 }, { key: "h", label: "H (mm)", w: 76 }];
  const sizeRows = $derived<GGroup[]>([
    { key: "sizes", rows: Object.entries(GA_SIZES).map(([k, v]): GRow => ({ id: k, cells: { part: { text: v.label }, w: figure(editor.project.gaSizes?.[k]?.w, v.w), h: figure(editor.project.gaSizes?.[k]?.h, v.h) } })) },
  ]);
  /** A terminal block's widths, by its connection and size; its heights, by its levels. */
  const WIDTHS = [["width", "push", "Push-in"], ["width", "screw", "Screw"], ["fusedWidth", "push", "Fused, push-in"], ["fusedWidth", "screw", "Fused, screw"]] as const;
  const WIDTH_COLS: GCol[] = [{ key: "name", label: "Width (mm)", w: 130 }, ...TERM_SIZES.map((z) => ({ key: String(z), label: `${z} mm²`, w: 74 }))];
  const widthRows = $derived<GGroup[]>([
    {
      key: "widths",
      rows: WIDTHS.map(([key, c, name]): GRow => {
        const [own, start] = [editor.project.layoutRules?.terminals?.[key]?.[c], TERM_FIGURES[key][c]] as (Record<string, number> | undefined)[];
        return { id: `${key} ${c}`, cells: { name: { text: name, title: key === "fusedWidth" ? "A block with a fused level, where its body is wider than a plain one's" : "" }, ...Object.fromEntries(TERM_SIZES.map((z) => [z, figure(own?.[z], start?.[z])])) } };
      }),
    },
  ]);
  const HEIGHT_COLS: GCol[] = [{ key: "name", label: "Height (mm)", w: 130 }, ...HEIGHT_KEYS.map((k, i) => ({ key: k as string, label: ["One level", "Two", "Three", "One, a switch", "Two, a switch"][i]!, w: 96 }))];
  const heightRows = $derived<GGroup[]>([
    { key: "heights", rows: ([["push", "Push-in"], ["screw", "Screw"]] as const).map(([c, name]): GRow => ({ id: c, cells: { name: { text: name }, ...Object.fromEntries(HEIGHT_KEYS.map((k) => [k, figure(editor.project.layoutRules?.terminals?.height?.[c]?.[k], TERM_FIGURES.height[c][k])])) } })) },
  ]);
  const tf = $derived(termFigures(editor.project));
  /** A figure of the terminal table typed over (v0.9 E399), or Ferrule's again where it's emptied. */
  function setFigure(key: "bracket" | "plate" | "partition" | "tolerance", v: string) {
    editor.apply((p) => setTermFigure(p, key, v === "" ? null : num(v)));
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
          <div class="tgrid"><ShortGrid groups={sizeRows} cols={SIZE_COLS} label="Generic sizes" store="panel.sizes" editable={(_row, c) => c !== "part"} onset={(sets) => figures(sets, (p, k, c, v) => setGaSize(p, k, { [c]: v }))} flash={(m) => editor.flash(m)} /></div>
          <p class="hint">For this project, for parts with no device picked: parts already placed keep their size. A figure you've typed is bold; empty, it's Ferrule's again.</p>
        </div>
      {:else if picked === "terms"}
        <!-- The terminal table (v0.9 E399): the figures a strip's laid out to, typed over as the rules of thumb are (V3), and
             the common stacks each connection comes in, from the sweep, read only. Generic: no maker's name or code (R45).
             A page of its own (v0.9 E540, as drafted): a card on Rules of thumb's page before. -->
        <div class="card terms">
          <div class="chead"><strong>Terminal blocks</strong><span class="q" title="The figures every strip is laid out to: a block's width by its size and connection, its height by its levels, the brackets, plates and partitions between. From a sweep of the common bodies, the middle of the trade's; type over any that your blocks differ from">?</span><span class="grow"></span><button class="link-btn" disabled={!editor.project.layoutRules?.terminals} onclick={() => editor.apply((p) => { const r = { ...p.layoutRules }; delete r.terminals; if (Object.keys(r).length) p.layoutRules = r; else delete p.layoutRules; })} title="Every figure here back to Ferrule's">Reset</button></div>
          <div class="tgrid"><ShortGrid groups={widthRows} cols={WIDTH_COLS} label="A block's width" store="panel.widths" editable={(_row, c) => c !== "name"} onset={(sets) => figures(sets, (p, id, col, v) => { const [key, c] = id.split(" ") as ["width" | "fusedWidth", TermConnection]; setTermFigure(p, key, v, { connection: c, col }); })} flash={(m) => editor.flash(m)} /></div>
          <div class="tgrid"><ShortGrid groups={heightRows} cols={HEIGHT_COLS} label="A block's height" store="panel.heights" editable={(_row, c) => c !== "name"} onset={(sets) => figures(sets, (p, c, col, v) => setTermFigure(p, "height", v, { connection: c as TermConnection, col }))} flash={(m) => editor.flash(m)} /></div>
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
  .tgrid {
    margin: 8px 10px 0;
    border: 1px solid var(--line);
    border-radius: 4px;
    overflow: hidden;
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
