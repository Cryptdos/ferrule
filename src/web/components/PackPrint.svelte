<script lang="ts">
  /**
   * *Export build pack…* (v0.8 E383, as steps since E386): A4 landscape, laid out by `buildpack.ts`. The first page is
   * what's in the box; then a step a page: its box of what to take at the top left, and the plate or door as it stands
   * by then beside it, what's fitted already light, the step's things heavy and numbered, each placed by dimension lines
   * beside what they measure, a level further out where a figure would touch another (`dimLevels`). Each device's
   * arrow, the way up it's fitted (E378), is drawn here as on screen.
   */
  import type { Project } from "../../core/model";
  import { buildPack, cellLines, checklistCols, dimLevels, rowLines, PACK_TABLE_HEAD, DIM_GAP, DIM_STEP, type PackDim, type PackMark, type PackPage, type PackRun, type StripStep } from "../../core/buildpack";
  import ExportHead from "./ExportHead.svelte";
  import { PLATES_BOTTOM, PLATES_PAGE, PLATES_TOP } from "../../core/platesheet";

  let { project }: { project: Project } = $props();
  const pages = $derived(buildPack(project));
  const T = 2.4;
  const LINE = T * 1.35;
  /** The step's box: what to take for it, at the left, wider so every item of the step is listed (v0.9 E22). */
  const BOX = { x: 10, y: PLATES_TOP, w: 118 };
  const boxCols = [
    { title: "No.", w: 8 },
    { title: "What", w: 82 },
    { title: "Size, mm", w: 28 },
  ];
  const boxX = boxCols.reduce<number[]>((a, _c, i) => [...a, i ? a[i - 1]! + boxCols[i - 1]!.w : 0], []);
  /** The drawing's room (v0.9 E22): to the right of the step's box, from the top down to the foot; a margin round it
   *  for dimensions that run out past the plate's edges. */
  const ROOM = { x: BOX.x + BOX.w + 4, r: PLATES_PAGE.w - 10, b: PLATES_BOTTOM, margin: 12 };
  const DIM_T = 2;
  const boxLines = (pg: PackPage) => pg.rows.reduce((a, r) => a + (r.note ? 2 : 1), 0);
  /** A strip's page (v0.9 E73): its left column (the pick list, where it goes), its right (the fitting list), the
   *  strip's picture across the foot, from 162 mm to the content's foot. */
  const STRIP_L = { x: 10, w: 104 };
  const STRIP_R = { x: 122, w: PLATES_PAGE.w - 10 - 122 };
  const STRIP_COLS = [0, 10, 34, STRIP_R.w - 10];
  const STRIP_PIC = { x: 10, w: PLATES_PAGE.w - 20, y: 166, h: 26 };
  function overFrame(area: { w: number; h: number }, top: number): { x: number; y: number; k: number; top: number } {
    const y0 = top + LINE * 1.2;
    const h = STRIP_PIC.y - 8 - y0;
    const k = Math.min(STRIP_L.w / area.w, h / area.h);
    return { x: STRIP_L.x, y: y0, k, top };
  }
  function stripPic(st: StripStep): { xs: number[]; k: number; w: number } {
    const total = st.pic.reduce((a, q) => a + q.w, 0) || 1;
    const k = Math.min(4, STRIP_PIC.w / total);
    const w = total * k;
    let x = STRIP_PIC.x + (STRIP_PIC.w - w) / 2;
    const xs = st.pic.map((q) => {
      const at = x;
      x += q.w * k;
      return at;
    });
    return { xs, k, w };
  }

  /** The drawing's place and scale, and each dimension's level. */
  function frame(pg: PackPage): { x: number; y: number; k: number; levels: number[] } | null {
    if (!pg.area) return null;
    const top = BOX.y - LINE;
    const w = ROOM.r - ROOM.x - 2 * ROOM.margin;
    const h = ROOM.b - top - ROOM.margin;
    const k = Math.min(w / pg.area.w, h / pg.area.h);
    return { x: ROOM.x + ROOM.margin + (w - pg.area.w * k) / 2, y: top + ROOM.margin, k, levels: dimLevels(pg.dims, k) };
  }
  /**
   * A piece marked out or drilled (v0.9 E10): drawn under its box, with room above for the figures across (written up
   * the page) and at the left for the figures down.
   */
  const RUN_T = 2;
  function markFrame(pg: PackPage): { x: number; y: number; k: number } | null {
    if (!pg.area) return null;
    const top = BOX.y + (boxLines(pg) + 1) * LINE + 4 + 16;
    const left = ROOM.x + 26;
    // Room at the right for a row's words (*level with Leaf 2*, *equal pitches*).
    const w = ROOM.r - left - 34;
    const h = ROOM.b - top - 4;
    const v = pg.view ?? { x: 0, y: 0, w: pg.area.w, h: pg.area.h };
    const k = Math.min(w / v.w, h / v.h);
    return { x: left + (w - v.w * k) / 2, y: top, k };
  }
  /** The running figures placed (v0.9 E10): each at its tick, pushed along clear of the one before where they're close. */
  function placedRuns(runs: PackRun[], f: { x: number; y: number; k: number }, dir: "h" | "v", flip: (v: number) => number): { at: number; label: number; run: PackRun }[] {
    let last = -Infinity;
    return runs
      .filter((r) => r.dir === dir)
      .map((run) => ({ run, at: (dir === "h" ? f.x : f.y) + flip(run.at) * f.k }))
      .sort((a, b) => a.at - b.at)
      .map((p) => {
        const label = Math.max(p.at, last + RUN_T * 1.15);
        last = label;
        return { ...p, label };
      });
  }
  const runText = (r: PackRun) => `${r.text}${r.check ? ` (${r.check})` : ""}${r.note ? ` ${r.note}` : ""}`;
  const clip = (s: string, w: number, t = T) => (s.length * t * 0.55 > w - 1 ? s.slice(0, Math.max(1, Math.floor((w - 1) / (t * 0.55)) - 1)) + "…" : s);
  /**
   * A dimension in page mm (v0.8 E386): its line beside what it measures, above it (`h`) or left of it (`v`), a level
   * further out for each `level`; its extension lines from the two points; its figure over the line's middle (a third of
   * the way down an upright one, clear of the figures over a row at its foot), or past its end where it's too short.
   */
  function drawn(d: PackDim, level: number, f: { x: number; y: number; k: number }) {
    const X = (x: number) => f.x + x * f.k;
    const Y = (y: number) => f.y + y * f.k;
    const tw = d.text.length * DIM_T * 0.55;
    if (d.dir === "h") {
      const y = Y(d.b[1]) - DIM_GAP - level * DIM_STEP;
      const [x1, x2] = [X(d.a[0]), X(d.b[0])].sort((p, q) => p - q) as [number, number];
      const short = x2 - x1 < tw + 2;
      return { line: [x1, y, x2, y], ext: [[X(d.a[0]), Y(d.a[1]), X(d.a[0]), y - 0.8], [X(d.b[0]), Y(d.b[1]), X(d.b[0]), y - 0.8]], text: { x: short ? x2 + 1 + tw / 2 : (x1 + x2) / 2, y: y - 0.7, rot: 0 }, h: true };
    }
    const x = X(d.b[0]) - DIM_GAP - level * DIM_STEP;
    const [y1, y2] = [Y(d.a[1]), Y(d.b[1])].sort((p, q) => p - q) as [number, number];
    const short = y2 - y1 < tw + 2;
    return { line: [x, y1, x, y2], ext: [[X(d.a[0]), Y(d.a[1]), x - 0.8, Y(d.a[1])], [X(d.b[0]), Y(d.b[1]), x - 0.8, Y(d.b[1])]], text: { x: x - 0.7, y: short ? y2 + 1 + tw / 2 : y1 + Math.max(tw / 2 + 1, (y2 - y1) * 0.35), rot: -90 }, h: false };
  }
  /** An arrowhead at (x, y) pointing along +1 or -1 of its axis. */
  const arrow = (x: number, y: number, h: boolean, s: 1 | -1) => (h ? `${x},${y} ${x - s * 1.2},${y - 0.4} ${x - s * 1.2},${y + 0.4}` : `${x},${y} ${x - 0.4},${y - s * 1.2} ${x + 0.4},${y - s * 1.2}`);
</script>

{#each pages as pg, n (n)}
  {@const f = frame(pg)}
  <svg class="sheet" xmlns="http://www.w3.org/2000/svg" width="{PLATES_PAGE.w}mm" height="{PLATES_PAGE.h}mm" viewBox="0 0 {PLATES_PAGE.w} {PLATES_PAGE.h}">
    <rect class="border" x="5" y="5" width={PLATES_PAGE.w - 10} height={PLATES_PAGE.h - 10} />
    <!-- The head (v0.8 E385): the step and its stage, the build pack and where it is, the set's details at the right. -->
    <ExportHead {project} title={pg.step ? `Step ${pg.step} · ${pg.title}` : pg.title} sub="Build pack{pg.of ? ` · ${pg.of}` : ''} · page {n + 1} of {pages.length}" width={PLATES_PAGE.w} />

    {#if pg.cut}
      <!-- What's in the box: the cut list, then the parts to fit, counted by device. -->
      {@const half = (PLATES_PAGE.w - 30) / 2}
      {#if pg.cut.length}
        <text class="b cell" x="10" y={PLATES_TOP}>Cut to length</text>
        {#each [["Section", "Length", "Qty", "Pieces"], ...pg.cut] as r, i (i)}
          {#each r as c, j (j)}<text class="cell" class:b={i === 0 || r[0]!.startsWith("Total")} x={10 + [0, 52, 72, 84][j]!} y={PLATES_TOP + (i + 1.4) * LINE}>{clip(c, [52, 20, 12, half - 84][j]!)}</text>{/each}
        {/each}
      {/if}
      {#if pg.fixings?.length}
        <!-- How many fixings the rails and trunking take (v0.9 E10): a count only, their size and head the builder's. -->
        {@const y0 = PLATES_TOP + (pg.cut.length + 3) * LINE}
        <text class="b cell" x="10" y={y0}>Fixings</text>
        <!-- Its words in full, onto a second line where long (v0.9 E25: the push rivet named whole). -->
        {#each [["Piece", "What", "Qty"], ...pg.fixings] as r, i (i)}
          {@const at = [["Piece", "What", "Qty"], ...pg.fixings!].slice(0, i).reduce((a, q) => a + cellLines(q[1] ?? "", half - 64).length, 0)}
          {#each r as c, j (j)}
            {#each j === 1 ? cellLines(c, half - 64) : [clip(c, [52, half - 64, 12][j]!)] as ln, k (k)}<text class="cell" class:b={i === 0} x={10 + [0, 52, half - 12][j]!} y={y0 + (at + k + 1.4) * LINE}>{ln}</text>{/each}
          {/each}
        {/each}
      {/if}
      {#if pg.parts?.length}
        <text class="b cell" x={20 + half} y={PLATES_TOP}>Parts to fit</text>
        {#each [["Item", "Maker and part", "Qty", "Unit"], ...pg.parts] as r, i (i)}
          {#each r.slice(0, 4) as c, j (j)}<text class="cell" class:b={i === 0} x={20 + half + [0, 62, 104, 114][j]!} y={PLATES_TOP + (i + 1.4) * LINE}>{clip(c, [62, 42, 10, 16][j]!)}</text>{/each}
        {/each}
      {/if}
    {:else if pg.tables}
      <!-- The checklist (v0.9 E10): every hole by size and piece, every part to fit. No tick boxes drawn. Its tables one
           under another, full width, so every column has room (v0.9 E19); their headings larger, as titles. -->
      {@const full = PLATES_PAGE.w - 20}
      {@const tall = (t: { title: string; rows: string[][] }) => t.rows.reduce((a, r) => a + rowLines(t.title, r, full), 0)}
      {#each pg.tables as t, ti (ti)}
        {@const y0 = PLATES_TOP + pg.tables.slice(0, ti).reduce((a, q) => a + PACK_TABLE_HEAD + tall(q), 0) * LINE}
        {@const cols = checklistCols(t.title, full)}
        <text class="ttitle" x="10" y={y0 + LINE * 0.6}>{t.title}</text>
        {#each t.head as c, j (j)}<text class="cell b" x={10 + cols[j]!} y={y0 + 2.2 * LINE}>{c}</text>{/each}
        {#each t.rows as r, i (i)}
          {@const at = t.rows.slice(0, i).reduce((a, q) => a + rowLines(t.title, q, full), 0)}
          {#each r as c, j (j)}
            {#each cellLines(c, cols[j + 1]! - cols[j]!) as ln, k (k)}<text class="cell" x={10 + cols[j]!} y={y0 + (at + k + 3.2) * LINE}>{ln}</text>{/each}
          {/each}
        {/each}
      {/each}
    {:else if pg.marks && pg.area}
      <!-- Mark out or drill (v0.9 E10): the piece from its datum, every mark on it; its figures across along the top and
           down the left, each a running dimension from the datum. On a drill page this size's holes are heavy. -->
      {@const mf0 = markFrame(pg)!}
      {@const right = pg.datum === "right"}
      {@const v = pg.view ?? { x: 0, y: 0, w: pg.area.w, h: pg.area.h }}
      <!-- A part of a big piece (v0.9 E10): its window drawn, its figures still from the piece's datum. -->
      {@const vx = v.x}
      {@const mf = { x: mf0.x - vx * mf0.k, y: mf0.y - v.y * mf0.k, k: mf0.k }}
      <!-- Drawn as laid out (inside the door, as seen from inside); with the datum at the top right its figures read from there. -->
      {@const fx = (x: number) => x}
      {@const X = (x: number) => mf.x + fx(x) * mf.k}
      {@const Y = (y: number) => mf.y + y * mf.k}
      {@const drill = pg.title.startsWith("Drill")}
      {#if pg.rows.length}
        <rect class="box" x={BOX.x} y={BOX.y - LINE} width={BOX.w + 60} height={(pg.rows.length + 1.6) * LINE} />
        {#each pg.rows as r, i (i)}<text class="cell b" x={BOX.x + 1.5} y={BOX.y + i * LINE}>{r.what}</text><text class="cell" x={BOX.x + 50} y={BOX.y + i * LINE}>{clip(r.size, 108)}</text>{/each}
      {/if}
      <rect class="area" class:part={!!pg.view} x={mf0.x} y={mf0.y} width={v.w * mf.k} height={v.h * mf.k} />
      <!-- The datum: the piece's top left (inside the door, its top right as seen from inside), where this part has it. -->
      {#if v.y < 0.5 && (right ? v.x + v.w > pg.area.w - 0.5 : v.x < 0.5)}
        {@const dx = right ? mf.x + pg.area.w * mf.k : mf.x}
        <polygon class="datum" points="{dx},{mf.y} {dx + (right ? 3 : -3)},{mf.y - 3} {dx + (right ? 3 : -3)},{mf.y}" />
        <text class="cell" x={dx + (right ? 4 : -4)} y={mf.y - 3.6} text-anchor={right ? "start" : "end"}>DATUM</text>
      {/if}
      {#each pg.marks as m, i (i)}
        {@const heavy = (!drill || m.heavy) && !m.done}
        {@const cx = X(m.x)}
        {@const cy = Y(m.y)}
        <!-- A mark made on an earlier pass (v0.9 E20): greyed, its figures on its own pass. -->
        <g class="mark" class:light={!heavy} class:done={m.done}>
          {#if m.kind === "hole" || m.kind === "pilot"}
            <circle cx={cx} cy={cy} r={Math.max(0.5, (m.d ?? 2) / 2 * mf.k)} />
            <line x1={cx - 1.2} y1={cy} x2={cx + 1.2} y2={cy} /><line x1={cx} y1={cy - 1.2} x2={cx} y2={cy + 1.2} />
          {:else if m.kind === "stud"}
            <rect class="dash" x={cx - 1} y={cy - 1} width="2" height="2" />
            <line x1={cx - 1.4} y1={cy} x2={cx + 1.4} y2={cy} /><line x1={cx} y1={cy - 1.4} x2={cx} y2={cy + 1.4} />
          {:else if m.kind === "corner"}
            {@const s = m.corner === "tl" ? 1 : -1}
            {@const t = m.corner === "tl" ? 1 : -1}
            <polyline points="{cx + s * 3},{cy} {cx},{cy} {cx},{cy + t * 3}" />
          {:else if m.kind === "shaft"}
            <circle cx={cx} cy={cy} r="1.6" />
            <line x1={cx - 2.4} y1={cy} x2={cx + 2.4} y2={cy} /><line x1={cx} y1={cy - 2.4} x2={cx} y2={cy + 2.4} />
          {:else if m.kind === "rect"}
            {#if m.face}<rect class="face" x={Math.min(X(m.face.x), X(m.face.x + m.face.w))} y={Y(m.face.y)} width={m.face.w * mf.k} height={m.face.h * mf.k} />{/if}
            <rect class="dash" x={Math.min(X(m.x), X(m.x + m.w!))} y={Y(m.y)} width={m.w! * mf.k} height={m.h! * mf.k} />
          {:else if m.kind === "unset"}
            <line x1={cx - 2} y1={cy - 2} x2={cx + 2} y2={cy + 2} /><line x1={cx - 2} y1={cy + 2} x2={cx + 2} y2={cy - 2} />
            <text class="unset" x={cx} y={cy + 4.4} font-size="2" text-anchor="middle">cut-out not set</text>
          {/if}
        </g>
      {/each}
      {#if !drill && pg.runs}
        {@const across = placedRuns(pg.runs, { x: mf.x, y: mf.y, k: mf.k }, "h", fx).map((a) => ({ ...a, top: mf0.y }))}
        {@const down = placedRuns(pg.runs, { x: mf.x, y: mf.y, k: mf.k }, "v", (q) => q)}
        {#each across as a, i (i)}
          <line class="ext" x1={a.at} y1={mf0.y} x2={a.at} y2={mf0.y - 1.5} />
          {#if Math.abs(a.label - a.at) > 0.05}<line class="ext" x1={a.at} y1={mf0.y - 1.5} x2={a.label} y2={mf0.y - 3} />{/if}
          <text class="fig" x={a.label + RUN_T * 0.35} y={mf0.y - 3.4} transform="rotate(-90 {a.label + RUN_T * 0.35} {mf0.y - 3.4})" font-size={RUN_T}>{runText(a.run)}</text>
        {/each}
        {#each down as a, i (i)}
          <line class="ext" x1={mf0.x} y1={a.at} x2={mf0.x - 1.5} y2={a.at} />
          {#if Math.abs(a.label - a.at) > 0.05}<line class="ext" x1={mf0.x - 1.5} y1={a.at} x2={mf0.x - 3} y2={a.label} />{/if}
          <text class="fig" x={mf0.x - 3.4} y={a.label + RUN_T * 0.35} text-anchor="end" font-size={RUN_T}>{runText({ ...a.run, note: undefined })}</text>
          {#if a.run.note}<text class="note" x={mf0.x + v.w * mf.k + 1.5} y={a.label + RUN_T * 0.35}>{a.run.note}</text>{/if}
        {/each}
      {/if}
    {:else if pg.strip && pg.area}
      <!-- A terminal strip built up piece by piece, numbered as it goes (v0.9 E73): the pick list (its first page), the
           whole backplate small under it in the left column, the fitting list at the right (a marker before each
           terminal's clicked on, a jumper straight after the last terminal it joins), the strip across the foot. -->
      {@const st = pg.strip}
      {@const pickH = st.pick ? (st.pick.length + 2.4) * LINE : 0}
      {#if st.pick}
        <text class="b cell" x={STRIP_L.x} y={PLATES_TOP}>Pick list</text>
        {#each st.pick as r, i (i)}
          <text class="cell b" x={STRIP_L.x} y={PLATES_TOP + (i + 1.4) * LINE}>{r.n} ×</text>
          <text class="cell" x={STRIP_L.x + 10} y={PLATES_TOP + (i + 1.4) * LINE}>{clip(r.what, STRIP_L.w - 10)}</text>
        {/each}
      {/if}
      <!-- Where it goes: the whole backplate, the strip heavy, what's fitted already light. -->
      {@const ov = overFrame(pg.area, PLATES_TOP + pickH - LINE * 0.4)}
      <text class="b cell" x={STRIP_L.x} y={ov.top}>Where it goes</text>
      <g transform="translate({ov.x} {ov.y}) scale({ov.k})">
        <rect class="area" x="0" y="0" width={pg.area.w} height={pg.area.h} style:stroke-width={0.3 / ov.k} />
        {#each pg.items as it (it.id)}
          {#if !(it.kind === "cutout")}
            <rect class="item" class:heavy={it.heavy} class:rail={it.kind === "rail"} class:trunking={it.kind === "trunking"} x={it.x} y={it.y} width={it.w} height={it.h} style:stroke-width={(it.heavy ? 0.4 : 0.15) / ov.k} />
          {/if}
        {/each}
      </g>
      <!-- The fitting list: #, marker, do, done. -->
      {#each ["#", "Marker", "Do", "Done"] as c, j (j)}<text class="cell b" x={STRIP_R.x + STRIP_COLS[j]!} y={PLATES_TOP}>{c}</text>{/each}
      <line class="rule" x1={STRIP_R.x} y1={PLATES_TOP + LINE * 0.45} x2={STRIP_R.x + STRIP_R.w} y2={PLATES_TOP + LINE * 0.45} />
      {#each st.lines as l, i (i)}
        {@const y = PLATES_TOP + (i + 1.4) * LINE}
        <text class="cell b" x={STRIP_R.x + STRIP_COLS[0]!} {y}>{l.no}</text>
        <text class="cell b" x={STRIP_R.x + STRIP_COLS[1]!} {y}>{clip(l.marker, STRIP_COLS[2]! - STRIP_COLS[1]! - 1)}</text>
        <text class="cell" class:jump={l.jumper} x={STRIP_R.x + STRIP_COLS[2]!} {y}>{clip(l.what, STRIP_COLS[3]! - STRIP_COLS[2]! - 1)}</text>
        <rect class="tick" x={STRIP_R.x + STRIP_COLS[3]! + 2} y={y - T * 0.8} width={T} height={T} />
      {/each}
      <!-- The strip across the foot: fitted on earlier pages grey, this page's solid, still to come outlined. -->
      {@const sp = stripPic(st)}
      {#each st.pic as q, i (i)}
        {@const x = sp.xs[i]!}
        {@const w = q.w * sp.k}
        <g class="sp {q.at}">
          <rect class="sp-body {q.kind}" {x} y={STRIP_PIC.y} width={w} height={STRIP_PIC.h} />
          {#if q.kind === "earthTerminal" && q.at === "now"}<rect class="sp-stripe" x={x + w * 0.08} y={STRIP_PIC.y + 0.3} width={w * 0.18} height={STRIP_PIC.h - 0.6} />{/if}
          {#if q.kind === "fuseTerminal"}<rect class="sp-fuse" x={x + w * 0.12} y={STRIP_PIC.y + STRIP_PIC.h * 0.6} width={w * 0.76} height={STRIP_PIC.h * 0.28} />{/if}
          {#if q.kind === "disconnectTerminal"}<rect class="sp-knife" x={x + w * 0.1} y={STRIP_PIC.y + STRIP_PIC.h * 0.66} width={w * 0.8} height={STRIP_PIC.h * 0.08} />{/if}
          {#each q.tags as t, n (n)}
            {@const bh = STRIP_PIC.h / Math.max(1, q.levels)}
            {#if n > 0}<line class="sp-level" x1={x} y1={STRIP_PIC.y + bh * n} x2={x + w} y2={STRIP_PIC.y + bh * n} />{/if}
            {#if w > T * 0.9}<text class="sp-tag" x={x + w / 2 + T * 0.3} y={STRIP_PIC.y + bh * n + 1} transform="rotate(90 {x + w / 2 + T * 0.3} {STRIP_PIC.y + bh * n + 1})" font-size={Math.min(T, w * 0.8)}>{t}</text>{/if}
          {/each}
          {#if q.kind === "carrier" && w > T * 0.9}<text class="sp-tag" x={x + w / 2 + T * 0.3} y={STRIP_PIC.y + 1} transform="rotate(90 {x + w / 2 + T * 0.3} {STRIP_PIC.y + 1})" font-size={Math.min(T, w * 0.8)}>{st.name}</text>{/if}
        </g>
      {/each}
      {#each st.jumpers as j, i (i)}
        <rect class="sp-jumper {j.at}" x={sp.xs[j.from]! + (st.pic[j.from]!.w * sp.k) / 2 - 0.6} y={STRIP_PIC.y + STRIP_PIC.h - 3} width={sp.xs[j.to]! - sp.xs[j.from]! + ((st.pic[j.to]!.w - st.pic[j.from]!.w) * sp.k) / 2 + 1.2} height="1.6" />
      {/each}
      <rect class="sp-rail" x={sp.xs[0]! - 1} y={STRIP_PIC.y + STRIP_PIC.h + 1} width={sp.w + 2} height="2" />
    {:else if f && pg.area}
      <!-- What to take for this step (v0.8 E386): its number, its tag and name, its size or cut length. -->
      <rect class="box" x={BOX.x} y={BOX.y - LINE} width={BOX.w} height={(boxLines(pg) + 1.6) * LINE} />
      {#each boxCols as col, j (j)}<text class="cell b" x={BOX.x + 1.5 + boxX[j]!} y={BOX.y}>{col.title}</text>{/each}
      {#each pg.rows as r, i (i)}
        {@const y = BOX.y + (1 + pg.rows.slice(0, i).reduce((a, q) => a + (q.note ? 2 : 1), 0)) * LINE}
        {#each [String(r.no), r.what, r.size] as v, j (j)}<text class="cell" class:b={j === 0} x={BOX.x + 1.5 + boxX[j]!} {y}>{clip(v, boxCols[j]!.w)}</text>{/each}
        {#if r.note}<text class="note" x={BOX.x + 1.5 + boxX[1]!} y={y + LINE}>{r.note}</text>{/if}
      {/each}

      <!-- The plate or the door as it stands by now. -->
      <g transform="translate({f.x} {f.y}) scale({f.k})">
        <rect class="area" x="0" y="0" width={pg.area.w} height={pg.area.h} style:stroke-width={0.35 / f.k} />
        {#each pg.items as it (it.id)}
          {#if it.kind === "cutout" && it.unset}
            <!-- No cut-out set (v0.9 E6): a cross at its centre and the words, in place of a hole. -->
            {@const c = 2.5 / f.k}
            <line class="item" class:heavy={it.heavy} x1={it.x - c} y1={it.y - c} x2={it.x + c} y2={it.y + c} style:stroke-width={0.25 / f.k} />
            <line class="item" class:heavy={it.heavy} x1={it.x - c} y1={it.y + c} x2={it.x + c} y2={it.y - c} style:stroke-width={0.25 / f.k} />
            {#if it.heavy}<text class="unset" x={it.x} y={it.y + c + 3.2 / f.k} font-size={2.6 / f.k} text-anchor="middle">cut-out not set</text>{/if}
            {#if it.no !== undefined}
              <circle class="noc" cx={it.x} cy={it.y - c - 2.6 / f.k} r={2.2 / f.k} style:stroke-width={0.2 / f.k} />
              <text class="no" x={it.x} y={it.y - c - 2.6 / f.k} font-size={2.6 / f.k} text-anchor="middle" dominant-baseline="central">{it.no}</text>
            {/if}
          {:else if it.kind === "cutout" && it.d}
            <circle class="item" class:heavy={it.heavy} cx={it.x + it.w / 2} cy={it.y + it.h / 2} r={it.d / 2} style:stroke-width={(it.heavy ? 0.35 : 0.15) / f.k} />
          {:else}
            <rect class="item" class:heavy={it.heavy} class:rail={it.kind === "rail"} class:trunking={it.kind === "trunking"} x={it.x} y={it.y} width={it.w} height={it.h} style:stroke-width={(it.heavy ? 0.35 : 0.15) / f.k} />
          {/if}
          {#if it.kind === "device" && it.heavy}
            <!-- The way up it's fitted (E378). -->
            {@const ah = Math.min(it.w, it.h) * 0.25}
            <polygon class="up" points="{it.x + it.w / 2},{it.y + ah * 0.2} {it.x + it.w / 2 - ah * 0.5},{it.y + ah} {it.x + it.w / 2 + ah * 0.5},{it.y + ah}" />
          {/if}
          {#if it.no !== undefined && !it.unset}
            <circle class="noc" cx={it.x + it.w / 2} cy={it.y + it.h / 2} r={2.2 / f.k} style:stroke-width={0.2 / f.k} />
            <text class="no" x={it.x + it.w / 2} y={it.y + it.h / 2} font-size={2.6 / f.k} text-anchor="middle" dominant-baseline="central">{it.no}</text>
          {/if}
        {/each}
      </g>

      <!-- Each of the step's things placed by dimension lines (v0.8 E386), in mm. -->
      {#each pg.dims as d, i (i)}
        {@const g = drawn(d, f.levels[i]!, f)}
        {#each g.ext as e, j (j)}<line class="ext" x1={e[0]} y1={e[1]} x2={e[2]} y2={e[3]} />{/each}
        <line class="dim" x1={g.line[0]} y1={g.line[1]} x2={g.line[2]} y2={g.line[3]} />
        <polygon class="arrow" points={arrow(g.line[0]!, g.line[1]!, g.h, -1)} />
        <polygon class="arrow" points={arrow(g.line[2]!, g.line[3]!, g.h, 1)} />
        <text class="fig" x={g.text.x} y={g.text.y} text-anchor="middle" transform={g.text.rot ? `rotate(${g.text.rot} ${g.text.x} ${g.text.y})` : undefined} font-size={DIM_T}>{d.text}</text>
      {/each}
    {/if}
  </svg>
{/each}

<style>
  .sheet {
    display: block;
    margin: 8mm auto;
    background: #fff;
    box-shadow: 0 1px 6px rgba(0, 0, 0, 0.4);
    font-family: var(--drawing-font);
  }
  .border,
  .area,
  .box {
    fill: none;
    stroke: #000;
    stroke-width: 0.25;
  }
  text {
    fill: #000;
  }
  /* A checklist table's heading (v0.9 E19): larger, a title. */
  .ttitle {
    font-size: 4.2px;
    font-weight: bold;
  }
  .cell {
    font-size: 2.4px;
  }
  .note {
    font-size: 2px;
    fill: #555;
  }
  .b {
    font-weight: bold;
  }
  .rule {
    stroke: #000;
    stroke-width: 0.2;
  }
  .tick {
    fill: none;
    stroke: #000;
    stroke-width: 0.2;
  }
  .cell.jump {
    fill: #8a2a20;
  }
  .sp-body {
    stroke: #000;
    stroke-width: 0.2;
    fill: #fff;
  }
  .now .sp-body {
    fill: #c8ccd1;
  }
  .now .sp-body.earthTerminal {
    fill: #7fb069;
  }
  .now .sp-body.clamp,
  .now .sp-body.plate {
    fill: #5f6469;
  }
  .now .sp-body.carrier {
    fill: #fff;
  }
  .done .sp-body {
    fill: #e6e7e9;
    stroke: #9a9ea3;
  }
  .later .sp-body {
    stroke: #9a9ea3;
  }
  .sp-stripe {
    fill: #e8d44d;
  }
  .sp-fuse {
    fill: #2f3337;
  }
  .done .sp-fuse,
  .later .sp-fuse {
    fill: #b9bcc0;
  }
  .sp-knife {
    fill: #e8892b;
  }
  .done .sp-knife,
  .later .sp-knife {
    fill: #f0c89d;
  }
  .sp-level {
    stroke: #000;
    stroke-width: 0.15;
  }
  .sp-tag {
    font-family: inherit;
    fill: #000;
  }
  .done .sp-tag,
  .later .sp-tag {
    fill: #8a8f94;
  }
  .sp-jumper {
    fill: #b03a2e;
  }
  .sp-jumper.later,
  .sp-jumper.done {
    fill: #dba39c;
  }
  .sp-rail {
    fill: #a9adb1;
  }
  .item {
    fill: none;
    stroke: #999;
  }
  .item.heavy {
    stroke: #000;
  }
  .item.rail:not(.heavy),
  .item.trunking:not(.heavy) {
    fill: #f2f2f2;
  }
  .up {
    fill: #000;
  }
  .unset {
    fill: #000;
    font-style: italic;
  }
  .noc {
    fill: #fff;
    stroke: #000;
  }
  .no {
    font-weight: bold;
  }
  .ext {
    stroke: #777;
    stroke-width: 0.12;
  }
  .dim {
    stroke: #000;
    stroke-width: 0.18;
  }
  .arrow {
    fill: #000;
  }
  .mark :global(*) {
    fill: none;
    stroke: #000;
    stroke-width: 0.22;
  }
  .mark.light :global(*) {
    stroke: #aaa;
  }
  .mark .unset {
    fill: #000;
    stroke: none;
  }
  .mark .dash {
    stroke-dasharray: 1 0.6;
  }
  .mark .face {
    stroke: #bbb;
  }
  .datum {
    fill: #000;
  }
  .area.part {
    stroke-dasharray: 2 1;
  }
  @media print {
    .sheet {
      margin: 0;
      box-shadow: none;
      break-after: page;
    }
    .sheet:last-child {
      break-after: auto;
    }
  }
</style>
