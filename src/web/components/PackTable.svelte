<script lang="ts">
  /**
   * The build pack's one table (v0.9 E935), as `packtable.ts` lays it out: what's to be done over it, its columns' names
   * over a rule, and a row a thing with its box to tick (v0.9 E236), its number in a ring or its letter, what it is with its
   * tag and what it's for, and its figures. Every line of text is 1.8 mm high; bold is for headings, figures and tags.
   */
  import { CAP_HEIGHT, textWidth } from "../../core/textwidth";
  import { LAYOUT_COLOURS } from "../../core/models3d";
  import { PACK_T } from "../../core/packpages";
  import { lineAt, linesIn, TABLE, type Span, type Table } from "../../core/packtable";

  /** `right`: the datum is the top right, so a figure across goes to the left (inside the door). */
  let { table, x, w, right = false }: { table: Table; x: number; w: number; right?: boolean } = $props();
  const middle = (l: { y: number; tall: number }) => l.y + l.tall / 2;
  const box = (l: { y: number; tall: number }) => middle(l) - TABLE.box / 2;
</script>

{#snippet spans(line: Span[], at: number, y: number)}
  <text class="cell" x={at} {y}>{#each line as s, i (i)}{#if s.b}<tspan class="b">{s.text}</tspan>{:else}{s.text}{/if}{/each}</text>
{/snippet}
<!-- A lamp's colour, by its words. -->
{#snippet lens(colour: string, at: number, y: number)}
  <circle class="lens" cx={at + 1.2} cy={y - 0.9} r="1.15" style:fill={LAYOUT_COLOURS.lit(colour)} />
{/snippet}
<!-- The way a column's figures go from the datum (v0.9 E930), by its heading: across is to the left inside the door. -->
{#snippet way(at: number, y: number, to: "right" | "left" | "down")}
  {#if to === "down"}
    <line class="way" x1={at + 0.7} y1={y - 1.9} x2={at + 0.7} y2={y - 0.6} /><polygon class="wayhead" points="{at + 0.7},{y + 0.2} {at},{y - 0.9} {at + 1.4},{y - 0.9}" />
  {:else}
    {@const [from, tip, s] = to === "right" ? [at, at + 2.5, 1] : [at + 2.5, at, -1]}
    <line class="way" x1={from} y1={y - 0.85} x2={tip - s * 0.9} y2={y - 0.85} /><polygon class="wayhead" points="{tip},{y - 0.85} {tip - s * 1.1},{y - 1.55} {tip - s * 1.1},{y - 0.15}" />
  {/if}
{/snippet}

{#each table.say as l, i (i)}<text class="cell b" {x} y={table.top - (table.say.length - 1 - i) * TABLE.line}>{l}</text>{/each}
{#each table.cols as c (c.text)}
  <text class="cell b" x={x + c.x} y={table.heads}>{c.text}</text>
  {#if c.way}{@render way(x + c.x + textWidth(c.text, PACK_T) * 1.06 + 0.9, table.heads, c.way === "down" ? "down" : c.way === "across" && right ? "left" : "right")}{/if}
{/each}
{#if table.cols.length}<line class="rule" x1={x} y1={table.heads + TABLE.rule} x2={x + w} y2={table.heads + TABLE.rule} />{/if}
{#each table.lines as l, i (i)}
  {@const n = linesIn(l)}
  {#if l.t === "group" || l.t === "note"}
    {@const colour = l.t === "group" ? l.colour : undefined}
    {#if colour}{@render lens(colour, x, lineAt(l, n))}{/if}
    {#each l.lines as ln, k (k)}{@render spans(ln, x + (colour ? TABLE.lens : 0), lineAt(l, n, k))}{/each}
  {:else if l.t === "first"}
    <rect class="tick" x={x + TABLE.done} y={box(l)} width={TABLE.box} height={TABLE.box} />
    {#each l.lines as ln, k (k)}{@render spans(ln, x + TABLE.what, lineAt(l, n, k))}{/each}
  {:else if l.t === "holes"}
    {#each l.each as e (e.letters)}
      <rect class="tick" x={x + e.x + TABLE.done} y={box(l)} width={TABLE.box} height={TABLE.box} />
      <text class="cell" x={x + e.x + TABLE.done + TABLE.box + 1.2} y={lineAt(l, 1)}>{#if e.says}<tspan class="b">{e.says}</tspan>{" · "}{/if}<tspan class="letter">{e.letters}</tspan></text>
    {/each}
  {:else}
    {@const r = l.row}
    <rect class="tick" x={x + TABLE.done} y={box(l)} width={TABLE.box} height={TABLE.box} />
    {#if r.covers}<rect class="cover" x={x + TABLE.mark - 1.7} y={middle(l) - 1.1} width="3.4" height="2.2" />
    {:else if r.no !== undefined}
      {@const t = Math.min(PACK_T, (2 * TABLE.ring - 0.9) / Math.max(0.1, textWidth(String(r.no), 1) * 1.06))}
      <circle class="ring" cx={x + TABLE.mark} cy={middle(l)} r={TABLE.ring} />
      <text class="b" x={x + TABLE.mark} y={middle(l) + (t * CAP_HEIGHT) / 2} font-size={t} text-anchor="middle">{r.no}</text>
    {:else if r.mark}<text class="cell letter" x={x + TABLE.mark} y={middle(l) + (PACK_T * CAP_HEIGHT) / 2} text-anchor="middle">{r.mark}</text>{/if}
    {@const colour = r.alike ? undefined : r.colour}
    {#if colour}{@render lens(colour, x + TABLE.what, lineAt(l, n))}{/if}
    {#each l.words as ln, k (k)}{@render spans(ln, x + TABLE.what + (colour ? TABLE.lens : 0), lineAt(l, n, k))}{/each}
    {#each l.figs as f, j (j)}{#each f as ln, k (k)}{@render spans(ln, x + table.cols[3 + j]!.x, lineAt(l, n, k))}{/each}{/each}
  {/if}
  {#if l.t !== "note"}<line class="rule light" x1={x} y1={l.y + l.tall} x2={x + w} y2={l.y + l.tall} />{/if}
{/each}

<style>
  .cell {
    font-size: 2.4px;
  }
  text {
    fill: #000;
  }
  .b,
  .letter {
    font-weight: bold;
  }
  .letter {
    fill: #1f5fa8;
  }
  .rule {
    stroke: #000;
    stroke-width: 0.2;
  }
  .rule.light {
    stroke: #999;
    stroke-width: 0.15;
  }
  .tick,
  .ring {
    fill: none;
    stroke: #000;
    stroke-width: 0.2;
  }
  .lens {
    stroke: #000;
    stroke-width: 0.25;
  }
  /* A pan's way cover (v0.9 E912): yellow, as it is. */
  .cover {
    fill: #f6cf3a;
    stroke: #000;
    stroke-width: 0.15;
  }
  .way {
    stroke: #000;
    stroke-width: 0.25;
  }
  .wayhead {
    fill: #000;
  }
</style>
