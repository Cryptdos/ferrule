<script lang="ts">
  /**
   * A plant's *Description*, after its *Tag* in its set-up (v0.9 E296; its look on N1's board 5, ruled 23 Dec 2026 18:56,
   * P20; in bands since v0.9 E616, as the description generator's board has it): **its tag**, its parts as chips, each in
   * the colour of the words it drives; **its description**, its words linked by value (a solid underline: *09A*, *2*) or by
   * meaning (dotted: *TT* is *temperature*), a click on one to switch it (*By its value*, *By its meaning*, *Unlink*), and a
   * new code's question (*S is new here*: *Read S as South from now on*); and **its pattern**, the shape's, with *Edit the
   * pattern*. Each band has a rule at its left in its state's colour: grey empty, green set and the system's (its tag, a
   * description that teaches or is inferred), plain ink manual, amber to set, blue while a box in it has the focus or its
   * pattern's being edited. Typed over, a description is yours. Those of its shape typed by hand are never changed
   * unasked: a line offers it (*Fill them from it?*), no pop-up.
   */
  import type { PlantItem, TagPattern } from "../../core/model";
  import { updatePlant } from "../../core/ops";
  import { editPattern, fillFromPattern, keepDescription, notFollowing, placeWords, relink, shapeKey, shapeName, tagParts, tagShape, teachWord, workOut, type Piece } from "../../core/descfromtag";
  import { bandSaid, descTone } from "../descstep";
  import type { Editor } from "../editor.svelte";
  import FieldInput from "./FieldInput.svelte";
  import Icon from "./Icon.svelte";

  let { editor, plant }: { editor: Editor; plant: PlantItem } = $props();

  const key = $derived(shapeKey(plant.tag));
  const pattern = $derived(key ? editor.project.tagPatterns?.[key] : undefined);
  const parts = $derived(tagParts(plant.tag) ?? []);
  const shape = $derived(tagShape(plant.tag));
  const work = $derived(pattern ? workOut(pattern, plant.tag) : undefined);
  /** Drawn with its links: it follows its tag, or (the description that taught it) reads as the pattern does. */
  const linked = $derived(!!work && (!!plant.descByTag || work.text === plant.description));
  let typing = $state(false);
  let popup = $state<number | null>(null);
  let editing = $state(false);
  let edits: Record<number, string> = $state({});
  let answers: Record<string, string> = $state({});
  const others = $derived(key && pattern ? notFollowing(editor.project, key).filter((x) => x.id !== plant.id || !linked) : []);
  /** Its description band's rule and its head's words (v0.9 E616): by what its description is. */
  const tone = $derived(descTone(editor.project, plant));
  const said = $derived(bandSaid(editor.project, plant));

  /** Each part's colour, by its place in the tag, the words it drives drawn in the same (R47's palette). */
  const COLOURS = ["accent", "good", "violet", "warn"];
  const colourOf = (place: string | undefined) => {
    const i = parts.findIndex((p) => p.place === place);
    return i < 0 ? "accent" : COLOURS[i % COLOURS.length]!;
  };
  const codeOf = (place: string | undefined) => parts.find((p) => p.place === place)?.text ?? "";
  /** A link's name in the pattern: its unit, the word before it (*level*), *side* for a compass's codes, else its part. */
  function nameOf(p: TagPattern, seg: number): string {
    const s = p.segs[seg]!;
    if ("t" in s) return "";
    if (s.place === "unit") return "unit";
    if (s.by === "meaning" && Object.keys(p.words[s.place] ?? {}).every((c) => ["N", "S", "E", "W", "NE", "NW", "SE", "SW"].includes(c))) return "side";
    const before = p.segs[seg - 1];
    const w = before && "t" in before ? /([A-Za-z]+)\s*$/.exec(before.t)?.[1] : undefined;
    if (s.by === "value" && w) return w.toLowerCase();
    return s.place === "end" ? "ending" : `part ${Number(s.place.slice(1)) + 1}`;
  }
  /** A meaning's words the same for every tag of the shape (its family's first part, its ending): shown as words. */
  const fixed = (place: string) => place === "f0" || place === "end";
  /** The place's code another plant answered, for the question (*the third part reads E as East*). */
  function knownAt(place: string): [string, string] | undefined {
    const w = pattern?.words[place];
    const k = w ? Object.keys(w)[0] : undefined;
    return k ? [k, w![k]!] : undefined;
  }
  function keep() {
    editor.apply((p) => keepDescription(p, plant.id));
  }
  /** What's typed set (the box's change: Enter, or the box left with its words changed); not after Esc (v0.9 E617). */
  let skip = false;
  function typed(v: string) {
    typing = false;
    if (skip || v.trim() === plant.description) return;
    editor.apply((p) => updatePlant(p, plant.id, { description: v }));
  }
  /** One click on its linked words (not on a link, whose click switches it), or Enter on them: its box, focused (v0.9 E617). */
  function typeOver(e: MouseEvent | KeyboardEvent) {
    if ((e.target as HTMLElement).closest(".lk, .pop")) return;
    if (e instanceof KeyboardEvent && e.key !== "Enter") return;
    popup = null;
    typing = true;
  }
  /** Esc in the box goes back to its linked words, what was typed left unset, the fly-out left open (v0.9 E617). */
  function boxKey(e: KeyboardEvent) {
    if (e.key !== "Escape" || !typing) return;
    e.preventDefault();
    skip = true;
    setTimeout(() => (skip = false), 0);
    typing = false;
  }
  function teach(g: Piece) {
    const v = (answers[g.code!] ?? "").trim();
    if (!v || !key) return;
    if (editor.apply((p) => teachWord(p, key!, g.place!, g.code!, v))) editor.flash(`${g.code} reads as ${v} from now on, in ${shapeName(key)}`);
  }
  function switchTo(seg: number, to: "value" | "meaning" | "unlink") {
    popup = null;
    editor.apply((p) => relink(p, plant.id, seg, to));
  }
  function save() {
    if (!key || !pattern) return;
    const words: Record<number, string> = {};
    const text: Record<number, string> = {};
    for (const [i, v] of Object.entries(edits)) {
      const s = pattern.segs[Number(i)];
      if (s && "t" in s) text[Number(i)] = v;
      else words[Number(i)] = v;
    }
    editing = false;
    edits = {};
    editor.apply((p) => editPattern(p, key!, text, words));
  }
  function fill() {
    if (!key) return;
    let n = 0;
    if (editor.apply((p) => void (n = fillFromPattern(p, key!)))) editor.flash(`${n} description${n === 1 ? "" : "s"} filled from the pattern: grey till each is kept`);
  }
</script>

<div class="dft">
  <!-- Its tag (v0.9 E616): its parts read from it, typed in the step before (*Tag*). -->
  <section class="band b-tag" class:set={!!plant.tag} class:empty={!plant.tag}>
    <div class="bandhead">Its tag <small>typed by you; its parts read from it</small></div>
    {#if !plant.tag}
      <p class="hint">Give it a tag first: its description can follow it.</p>
    {:else if !shape}
      <p class="hint">{plant.tag} has no unit number, so its description has no pattern to follow: typed, as it is.</p>
    {:else}
      <!-- Its tag's parts as chips (board 5's 1), each in the colour of the words it drives. -->
      <div class="parts" aria-label="Its tag's parts">
        {#each parts as p, i (p.place)}{#if i}<span class="dash">-</span>{/if}<span class="chip {colourOf(p.place)}" title="{placeWords(p.place)}: {p.text}">{p.text}</span>{/each}
      </div>
      <p class="quiet">family <strong>{shape.family}</strong> · unit <strong>{shape.number}</strong>{#if shape.letters}{" · letters "}<strong>{shape.letters}</strong>{/if}: each part a chip, drawn to the words it drives</p>
    {/if}
  </section>

  <!-- Its description (v0.9 E616; board 5's 2): its words linked to the tag's parts, a gap where a code is new; its head
       says what it is, and nothing under it says that again. -->
  <section class="band b-desc {tone}">
    <div class="bandhead">Its description <small>{said}</small></div>
    {#if linked && work && !typing}
      <!-- One step from typing (v0.9 E617): a pencil at its right, faint, its border and pencil in the accent on hover. -->
      <div class="desc" class:worked={plant.descByTag === "worked"} role="button" tabindex="0" title="Click to type over it: typed, it's yours (Esc goes back)" onclick={typeOver} onkeydown={typeOver}>
        <span class="typehint" aria-hidden="true"><Icon name="edit" size={15} /></span>
        {#each work.pieces as pc (pc.seg)}
          {#if pc.gap === "missing"}<span class="gap missing" title="Its tag hasn't {placeWords(pc.place ?? '')}: type its description, or give its tag the part">&nbsp;&nbsp;&nbsp;</span>
          {:else if pc.gap === "new"}<span class="gap new {colourOf(pc.place)}" title="{pc.code} is new here: answer it below">{pc.text}</span>
          {:else if pc.by}<button class="lk {pc.by} {colourOf(pc.place)}" class:on={popup === pc.seg} onclick={() => (popup = popup === pc.seg ? null : pc.seg)} title="From {codeOf(pc.place)}, by its {pc.by}: click to switch">{pc.text}</button>
          {:else}<span>{pc.text}</span>{/if}
        {/each}
      </div>
      {#if popup !== null && work.pieces[popup]?.by}
        {@const pc = work.pieces[popup]!}
        <!-- A link's switch (board 5's 3), under the description. -->
        <div class="pop" role="dialog" aria-label="Its link">
          <span class="said"><strong>{pc.text}</strong> · from <span class={colourOf(pc.place)}>{codeOf(pc.place)}</span>, by its {pc.by}</span>
          <span class="btns">
            <button class="small" class:on={pc.by === "value"} onclick={() => switchTo(pc.seg, "value")}>By its value</button>
            <button class="small" class:on={pc.by === "meaning"} onclick={() => switchTo(pc.seg, "meaning")}>By its meaning</button>
            <button class="small" onclick={() => switchTo(pc.seg, "unlink")}>Unlink</button>
          </span>
        </div>
      {/if}
      {#if plant.descByTag === "worked"}
        <p class="row"><button class="small" onclick={keep} title="Keep it: black from now on, still following its tag">Keep it</button></p>
      {/if}
    {:else}
      <!-- Being typed over, its Esc is its own (v0.9 E617): back to its words, the fly-out left open. -->
      <div data-own-esc={typing ? "" : undefined}><FieldInput {editor} fields={false} value={plant.description} placeholder="What it is: Supply air fan, EC" onchange={typed} autofocus={typing} onkey={boxKey} /></div>
      {#if !pattern && shape}<p class="quiet">The first description typed teaches its tag's shape, {shapeName(key ?? "")}: a part found in it is linked to the tag.</p>{/if}
    {/if}

    {#if work && linked}
      <!-- A new code's question (board 5's 4), once: answered, it's known from then on. -->
      {#each work.gaps.filter((g) => g.gap === "new") as g (g.seg)}
        {@const known = knownAt(g.place ?? "")}
        <div class="pt-card">
          <div class="pt-chead"><strong>{g.code} is new here</strong></div>
          <div class="cbody">
          <p class="quiet">{#if known}{placeWords(g.place ?? "")[0]!.toUpperCase() + placeWords(g.place ?? "").slice(1)} reads <em>{known[0]}</em> as <em>{known[1]}</em> in this pattern.{" "}{/if}What's <em>{g.code}</em>?</p>
          <div class="row">
            <input value={answers[g.code!] ?? ""} oninput={(e) => (answers = { ...answers, [g.code!]: e.currentTarget.value })} onkeydown={(e) => e.key === "Enter" && teach(g)} aria-label="What {g.code} reads as" />
            <button class="primary" disabled={!(answers[g.code!] ?? "").trim()} onclick={() => teach(g)}>Read {g.code} as {(answers[g.code!] ?? "").trim() || "…"} from now on</button>
          </div>
          </div>
        </div>
      {/each}
      {#each work.gaps.filter((g) => g.gap === "missing") as g (g.seg)}
        <p class="warnline">Its tag hasn't {placeWords(g.place ?? "")}: the gap is left blank for you to type.</p>
      {/each}
    {/if}
  </section>

  {#if pattern && key}
    <!-- Its pattern (v0.9 E616; board 5's 5), the shape's, shared by every tag it matches: green, blue while it's edited. -->
    <section class="band b-pat" class:editing>
    <div class="pt-card">
      <div class="pt-chead"><strong>Its pattern, for {shapeName(key)}</strong></div>
      <div class="cbody">
      {#if editing}
        <div class="pedit">
          {#each pattern.segs as s, i (i)}
            {#if "t" in s}<input class="lit" value={edits[i] ?? s.t} style:width="{Math.max(3, (edits[i] ?? s.t).length + 1)}ch" oninput={(e) => (edits = { ...edits, [i]: e.currentTarget.value })} aria-label="Its words" />
            {:else if s.by === "meaning" && fixed(s.place)}<input class="lit {s.by} {colourOf(s.place)}" value={edits[i] ?? Object.values(pattern.words[s.place] ?? {})[0] ?? ""} style:width="{Math.max(3, (edits[i] ?? Object.values(pattern.words[s.place] ?? {})[0] ?? '').length + 1)}ch" oninput={(e) => (edits = { ...edits, [i]: e.currentTarget.value })} aria-label="What {codeOf(s.place)} reads as" />
            {:else}<span class="slot {colourOf(s.place)}">[{nameOf(pattern, i)}]</span>{/if}
          {/each}
        </div>
        <div class="row">
          <button class="primary" onclick={save}>Save the pattern</button>
          <button onclick={() => ((editing = false), (edits = {}))}>Cancel</button>
          <span class="quiet">Every description it made changes with it, never one typed. One undo.</span>
        </div>
      {:else}
        <p class="pat">
          {#each pattern.segs as s, i (i)}
            {#if "t" in s}{s.t}{:else if s.by === "meaning" && fixed(s.place)}<span class="lk meaning {colourOf(s.place)} still">{Object.values(pattern.words[s.place] ?? {})[0] ?? ""}</span>{:else}<span class="slot {colourOf(s.place)}">[{nameOf(pattern, i)}]</span>{/if}
          {/each}
        </p>
        <div class="row">
          <button class="small" onclick={() => (editing = true)}>Edit the pattern</button>
        </div>
      {/if}
      {#if others.length}
        <!-- Typed by hand, never changed unasked (18:56): offered, with no pop-up. -->
        <p class="quiet row">{others.length} plant of this shape {others.length === 1 ? "was" : "were"} typed by hand: Fill {others.length === 1 ? "it" : "them"} from it? <button class="small" onclick={fill}>Fill {others.length === 1 ? "it" : "them"}</button></p>
      {/if}
      </div>
    </div>
    </section>
  {/if}
</div>

<style>
  .dft {
    display: flex;
    flex-direction: column;
    gap: 10px;
  }
  /* A band (v0.9 E616, as on the board, 09:30 and 09:49): a rule at its left saying the state of what's in it. */
  .band {
    display: flex;
    flex-direction: column;
    gap: 7px;
    padding: 2px 0 4px 10px;
    border-left: 3px solid var(--line-strong);
  }
  .band.empty {
    border-left-color: var(--text-3);
  }
  .band.set,
  .band.b-pat {
    border-left-color: var(--good);
  }
  .band.manual {
    border-left-color: var(--text);
  }
  .band.toset,
  .band.toreview {
    border-left-color: var(--warn);
  }
  /* Being worked on (09:10): a band whose box has the focus, or its pattern being edited, is blue till it's set or left. */
  .band.editing,
  .band:has(:global(input:focus)) {
    border-left-color: var(--accent);
  }
  .bandhead {
    font-size: 12px;
    font-weight: 600;
    color: var(--text);
  }
  .bandhead small {
    font-size: 12px;
    font-weight: 400;
    color: var(--text-3);
    margin-left: 6px;
  }
  .parts {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 4px;
  }
  .dash {
    color: var(--text-3);
  }
  .chip {
    border: 1px solid currentColor;
    border-radius: 4px;
    padding: 1px 8px;
    font-weight: 600;
    font-size: 12px;
  }
  .accent {
    color: var(--accent);
  }
  .good {
    color: var(--good);
  }
  .violet {
    color: var(--violet);
  }
  .warn {
    color: var(--warn);
  }
  .quiet {
    font-size: 12px;
    color: var(--text-3);
    margin: 0;
  }
  .hint {
    font-size: 12px;
    color: var(--text-2);
    margin: 0;
  }
  .row {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 6px;
  }
  .desc {
    position: relative;
    border: 1px solid var(--line-strong);
    border-radius: 4px;
    padding: 6px 32px 6px 8px;
    font-size: 14px;
    line-height: 1.7;
    cursor: text;
    color: var(--text);
  }
  .desc:hover {
    border-color: var(--accent);
  }
  /* The pencil at its right (v0.9 E617): it's to type over, one click away. */
  .typehint {
    position: absolute;
    right: 8px;
    top: 50%;
    transform: translateY(-50%);
    display: grid;
    color: var(--text-3);
  }
  .desc:hover .typehint {
    color: var(--accent);
  }
  .desc.worked {
    font-style: italic;
    color: var(--text-3);
  }
  .lk {
    border: none;
    background: none;
    padding: 0;
    font: inherit;
    color: var(--text);
    cursor: pointer;
    text-decoration-line: underline;
    text-underline-offset: 3px;
    text-decoration-thickness: 2px;
  }
  .desc.worked .lk {
    color: var(--text-3);
  }
  .lk.value {
    text-decoration-style: solid;
  }
  .lk.meaning {
    text-decoration-style: dotted;
  }
  .lk.accent {
    text-decoration-color: var(--accent);
  }
  .lk.good {
    text-decoration-color: var(--good);
  }
  .lk.violet {
    text-decoration-color: var(--violet);
  }
  .lk.warn {
    text-decoration-color: var(--warn);
  }
  .lk.still {
    cursor: default;
    color: inherit;
  }
  .gap {
    border: 1px dashed currentColor;
    border-radius: 3px;
    padding: 0 4px;
  }
  .gap.missing {
    color: var(--warn);
  }
  .lk.on {
    background: var(--picked);
  }
  .pop {
    display: flex;
    flex-direction: column;
    gap: 6px;
    padding: 8px 10px;
    background: var(--panel);
    border: 1px solid var(--line-strong);
    border-radius: 4px;
    font-style: normal;
    font-size: 12px;
    line-height: 1.4;
    color: var(--text);
  }
  .pop .btns {
    display: flex;
    gap: 6px;
  }
  .pop button.on {
    background: var(--fill);
    border-color: var(--fill);
    color: var(--on-fill);
  }
  /* A card's body, under its head (the shared `pt-card` and `pt-chead`, v0.9 E382). */
  .cbody {
    display: flex;
    flex-direction: column;
    gap: 6px;
    padding: 8px 10px;
  }
  .pat {
    margin: 0;
    font-size: 13px;
    line-height: 1.8;
  }
  .slot {
    font-weight: 500;
  }
  .pedit {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 2px;
  }
  .pedit .lit {
    font: inherit;
    font-size: 13px;
    padding: 1px 3px;
  }
  .warnline {
    margin: 0;
    font-size: 12px;
    color: var(--warn);
  }
  .primary {
    background: var(--fill);
    border-color: var(--fill);
    color: var(--on-fill);
  }
</style>
