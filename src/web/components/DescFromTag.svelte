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
  import type { LinkTo } from "../../core/descfromtag";
  import { updatePlant } from "../../core/ops";
  import { addEndings, broughtIn, leaveOut, leftOut, newEndings, patternWith, readAgain, tagParts, dropReview, fillFromPattern, fits, followAgain, forgetPattern, makeManual, notFollowing, placeWords, relink, relinkReview, savePattern, shapeKey, shapeName, baseOf, bitsOf, partsFor, tagShape, teachFrom, teaches, teachWord, workOut, type Piece } from "../../core/descfromtag";
  import { bandSaid, descTone, partColours, partRank, reviewFillable, reviewInfers, reviewOutside, sameNow, sameSaid, unreadOf, unreadWarning } from "../descstep";
  import type { Editor } from "../editor.svelte";
  import FieldInput from "./FieldInput.svelte";
  import Icon from "./Icon.svelte";
  import FoldAllButton from "./FoldAllButton.svelte";
  import { tick } from "svelte";

  let { editor, plant }: { editor: Editor; plant: PlantItem } = $props();

  const key = $derived(shapeKey(plant.tag));
  const pattern = $derived(key ? editor.project.tagPatterns?.[key] : undefined);
  const shape = $derived(tagShape(plant.tag));
  /** A pattern read from a description, to review till it's saved (v0.9 E623), and whether it was read from this plant's. */
  const review = $derived(key ? editor.project.tagReview?.[key] : undefined);
  const mine = $derived(!!review && review.from === plant.id);
  const reviewFrom = $derived(review ? editor.project.plant.find((x) => x.id === review.from) : undefined);
  /** Its description drawn against the reading to review where it was read from it; else against its shape's pattern. */
  const shown = $derived(mine ? review : pattern);
  const work = $derived(shown ? workOut(shown, plant.tag) : undefined);
  /** Its tag's parts as its pattern reads them: *S1* as *S* and *1* where it has them apart (E722). */
  const parts = $derived(partsFor(shown, plant.tag));
  const chips = $derived(parts.filter((p) => !parts.some((q) => q !== p && baseOf(q.place) === p.place)));
  /**
   * Drawn with its links: it follows its pattern, teaches it, or a reading's read from it (v0.9 E629, 11:00: a manual
   * one's words are plain, its own, even where they read as its pattern makes them).
   */
  const linked = $derived(!!work && (mine || !!plant.descByTag || (!!pattern && teaches(editor.project, plant))));
  /** A part its pattern (or its reading to review) reads by its meaning, but its family's: its chip opens its codes (v0.9 E621). */
  const byMeaning = (place: string) => {
    const p = ownWords ? undefined : (review ?? pattern);
    return !!p && place !== "f0" && p.segs.some((s) => !("t" in s) && s.place === place && s.by === "meaning");
  };
  /** Its tag outside its shape's pattern (v0.9 E630): a part the pattern doesn't read, so it doesn't follow it. */
  const outside = $derived(!!pattern && !fits(pattern, plant.tag));
  /** Its words its own (v0.9 E629): typed apart from its pattern, which isn't shown on its step. */
  const ownWords = $derived(!!plant.description && !plant.descByTag && !mine && !(!!pattern && teaches(editor.project, plant)));
  /** Its tag's parts its pattern (or its reading) doesn't read, dashed (v0.9 E625): nothing in its description says them. */
  const unread = $derived(new Set(unreadOf(ownWords ? (outside ? pattern : undefined) : (review ?? pattern), plant.tag).map((x) => x.place)));
  /** Its tag's parts its pattern leaves out (E753): struck through, a press reading one again. */
  const left = $derived(ownWords ? [] : leftOut(shown, plant.tag));
  const out = $derived(new Set(left.map((x) => x.place)));
  function leaveIt(place: string) {
    popup = null;
    if (!key) return;
    const n0 = review ? 0 : editor.project.plant.filter((x) => x.descByTag && shapeKey(x.tag) === key).length;
    if (editor.apply((p) => leaveOut(p, key!, place)) && !review) editor.flash(`${codeOf(place)} left out: ${n0} that follow${n0 === 1 ? "s" : ""} it read without it`, { label: "Undo", run: () => editor.undo() });
  }
  function readIt(place: string) {
    if (!key) return;
    const was = !!review;
    if (editor.apply((p) => readAgain(p, key!, place)) && !was) editor.flash(`${shapeName(key)} is to review, ${codeOf(place)} in it again: type it into its description below, then save`);
  }
  /** An ending its shape's pattern hasn't got (E754): each new code's words, as its description says them till they're typed. */
  const fresh = $derived(outside && !mine && !review ? newEndings(editor.project, plant) : []);
  let freshWords: Record<string, string> = $state({});
  const freshRows = $derived(fresh.map((x) => ({ ...x, words: freshWords[`${x.place}|${x.code}`] ?? x.words })));
  /** What each tag they'd bring in would read, shown as they're typed. */
  const freshReads = $derived.by(() => {
    if (!key || !freshRows.length) return [];
    const next = patternWith(editor.project, key, freshRows);
    return broughtIn(editor.project, key, next).map((x) => ({ tag: x.tag, id: x.id, text: workOut(next, x.tag).text })).sort((a, b) => Number(b.id === plant.id) - Number(a.id === plant.id));
  });
  function addFresh() {
    if (!key || !freshRows.length) return;
    let n = 0;
    const rows = freshRows;
    if (editor.apply((p) => void (n = addEndings(p, key!, rows)))) ((freshWords = {}), editor.flash(`In ${shapeName(key)}'s pattern: ${n} more follow${n === 1 ? "s" : ""} it`, { label: "Undo", run: () => editor.undo() }));
  }
  let typing = $state(false);
  let popup = $state<number | null>(null);
  let editing = $state(false);
  let edits: Record<number, string> = $state({});
  /** A code's words typed in the editor, by its part and code (`place|CODE`, v0.9 E610). */
  let codeEdits: Record<string, string> = $state({});
  /**
   * A part's codes set up front (v0.9 E621, as on the board): its categories opened (folded to start, as the property
   * grid's, P24); known codes taken off by their ✕ till it's saved; new codes, each with its words, a spare one at the
   * foot; the codes found on its tags given their words.
   */
  let openCodes: Record<string, boolean> = $state({});
  let dropCodes: Record<string, boolean> = $state({});
  let newCodes: Record<string, { c: string; w: string }[]> = $state({});
  let foundWords: Record<string, string> = $state({});
  let answers: Record<string, string> = $state({});
  /**
   * The manual ones of its shape, typed apart from its pattern, which *Fill them* infers (v0.9 E622, 11:06): never the
   * plant that teaches it; one with no description is inferred by itself, and one outside it isn't offered (E630).
   */
  const others = $derived(key && pattern && !review ? notFollowing(editor.project, key).filter((x) => !!x.description && x.id !== pattern.from && fits(pattern, x.tag) && (x.id !== plant.id || !linked)) : []);
  /**
   * A description there that could teach its shape (v0.9 E600, as on the board): where its shape has no pattern, or its
   * words aren't what its pattern makes; none while a reading's to review (E623).
   */
  const canTeach = $derived(!review && !!plant.description && !!key && (!pattern || (!plant.descByTag && work?.text !== plant.description)));
  /** Its description band's rule and its head's words (v0.9 E616): by what its description is. */
  const tone = $derived(descTone(editor.project, plant));
  const said = $derived(bandSaid(editor.project, plant));

  /**
   * Each part's colour, the words it drives drawn in the same (R47's palette): by its place in its pattern, so every tag
   * it matches draws a part alike, one short of a part too (v0.9 E615); by its own parts where its shape has none.
   */
  const colourOf = $derived(partColours([review, pattern], parts));
  const codeOf = (place: string | undefined) => parts.find((p) => p.place === place)?.text ?? "";
  /**
   * A slot's name in the pattern (v0.9 E610, as on the board): its unit; a family part read by its meaning a *segment*
   * (in place of *side* for a compass's codes, E613); one read by its value the word before it (*level*); an ending's
   * part before its last a *qualifier* (E618), its last its *ending*; else its part.
   */
  function nameOf(p: TagPattern, seg: number): string {
    const s = p.segs[seg]!;
    if ("t" in s) return "";
    if (s.place !== baseOf(s.place)) return s.place.endsWith(".n") ? "number" : "letters";
    if (s.place === "unit") return "unit";
    if (s.by === "meaning" && /^f[1-9]/.test(s.place)) return "segment";
    const before = p.segs[seg - 1];
    const w = before && "t" in before ? /([A-Za-z]+)\s*$/.exec(before.t)?.[1] : undefined;
    if (s.by === "value" && w) return w.toLowerCase();
    const q = /^end(\d+)$/.exec(s.place);
    if (q) return q[1] === "2" ? "qualifier" : `qualifier ${Number(q[1]) - 1}`;
    return s.place === "end" ? "ending" : `part ${Number(s.place.slice(1)) + 1}`;
  }
  /**
   * The part the same for every tag of its shape: its family's first (v0.9 E612: its ending is read code by code), shown
   * as it reads, its value as typed or its words, never a slot (v0.9 E610).
   */
  const fixed = (place: string) => place === "f0";
  /** How a fixed part reads: by its value as its tag has it, by its meaning its words. */
  const fixedText = (p: TagPattern, place: string, by: "value" | "meaning") => (by === "meaning" ? (Object.values(p.words[place] ?? {})[0] ?? "") : codeOf(place));
  /**
   * Every part read by its meaning, with the codes it has learned (v0.9 E610: its family's first part too); in the editor
   * a part with none yet too, but its family's, to take its codes up front (v0.9 E621).
   */
  function codesOf(p: TagPattern, all = false): { place: string; codes: [string, string][] }[] {
    // One read as its tag has it too (E755): the codes given words of their own; in the editor, to give them some. Its unit's a number.
    const places = [...new Set(p.segs.flatMap((s) => ("t" in s || (s.by !== "meaning" && (baseOf(s.place) === "unit" || s.place === "f0")) ? [] : [s.place])))].sort((a, b) => partRank(a) - partRank(b));
    return places.map((place) => ({ place, codes: Object.entries(p.words[place] ?? {}) })).filter((x) => x.codes.length || (all && x.place !== "f0"));
  }
  /**
   * The codes its tags have at a part that its pattern doesn't read yet (v0.9 E621, 11:45), most used first, each with
   * how many tags have it; a tag outside it offers none (E630).
   */
  function foundCodes(p: TagPattern, place: string): [string, number][] {
    if (place === "f0" || !key) return [];
    const known = new Set(Object.keys(p.words[place] ?? {}));
    const tally = new Map<string, number>();
    for (const x of editor.project.plant) {
      if (x.module || shapeKey(x.tag) !== key || !fits(p, x.tag)) continue;
      const pt = partsFor(p, x.tag).find((q) => q.place === place);
      if (!pt) continue;
      const c = pt.text.toUpperCase();
      if (!known.has(c)) tally.set(c, (tally.get(c) ?? 0) + 1);
    }
    return [...tally.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  }
  /** The codes on the tag that taught it (v0.9 E621): its description says them, so they stay. */
  const ownCodes = (p: TagPattern) => {
    const d = p.from ? editor.project.plant.find((x) => x.id === p.from) : undefined;
    return new Set(d ? partsFor(p, d.tag).map((x) => `${x.place}|${x.text.toUpperCase()}`) : []);
  };
  const folded = (place: string) => !openCodes[place];
  /** A part's new codes, ending with an empty one, another coming once the last's filled in (10:17: no **+**). */
  const filled = (n: { c: string; w: string }) => !!n.c && !!n.w.trim();
  function pairsOf(place: string): { c: string; w: string }[] {
    const list = [...(newCodes[place] ?? [])];
    if (!list.length || filled(list[list.length - 1]!)) list.push({ c: "", w: "" });
    return list;
  }
  function setPair(place: string, k: number, part: "c" | "w", v: string) {
    const list = pairsOf(place);
    list[k] = { ...list[k]!, [part]: part === "c" ? v.toUpperCase().replace(/[^A-Z0-9]/g, "") : v };
    // Two empty at its end, the last taken off: a spare one at the foot, never more.
    while (list.length > 1 && !list[list.length - 1]!.c && !list[list.length - 1]!.w.trim() && !list[list.length - 2]!.c && !list[list.length - 2]!.w.trim()) list.pop();
    newCodes = { ...newCodes, [place]: list };
  }
  function dropPair(place: string, k: number) {
    const list = [...(newCodes[place] ?? [])];
    list.splice(k, 1);
    newCodes = { ...newCodes, [place]: list };
  }
  /** A category's count, the codes being typed counted (10:27), and how many are found on its tags (11:45). */
  function catCount(p: TagPattern, place: string, codes: [string, string][], editingIt: boolean): string {
    if (asIs(p, place)) {
      const given = codes.filter(([c]) => !dropCodes[`${place}|${c}`]).length + (editingIt ? Object.entries(foundWords).filter(([k, w]) => k.startsWith(`${place}|`) && w.trim()).length + (newCodes[place] ?? []).filter(filled).length : 0);
      return given ? `${given} code${given === 1 ? "" : "s"} · the rest as they are` : "as they are";
    }
    const found = foundCodes(p, place).length;
    if (!editingIt) return `${codes.length} code${codes.length === 1 ? "" : "s"}${found ? ` · ${found} found on its tags` : ""}`;
    const given = Object.entries(foundWords).filter(([k, w]) => k.startsWith(`${place}|`) && w.trim()).length;
    const n = codes.filter(([c]) => !dropCodes[`${place}|${c}`]).length + given + (newCodes[place] ?? []).filter(filled).length;
    return `${n} code${n === 1 ? "" : "s"}${found - given ? ` · ${found - given} found on its tags` : ""}`;
  }
  /** Whether a part's read as its tag has it, but for the codes given words. */
  const asIs = (p: TagPattern, place: string) => p.segs.some((s) => !("t" in s) && s.place === place && s.by === "value");
  /** A part's chip on its tag, clicked (v0.9 E621, 11:47): its category opened in the editor, at its first code waiting. */
  async function openPart(place: string) {
    if (!review) editing = true;
    openCodes = { ...openCodes, [place]: true };
    await tick();
    const found = [...document.querySelectorAll<HTMLInputElement>(`.dft [data-found^="${place}|"]`)].find((x) => !x.value.trim());
    (found ?? [...document.querySelectorAll<HTMLInputElement>(`.dft [data-ncode^="${place}|"]`)].pop())?.focus();
  }
  /** A part's codes' heading: *Family*, *Segments*, *Qualifiers*, *Endings*. */
  const catOf = (place: string): string => (place !== baseOf(place) ? `${catOf(baseOf(place))}, ${place.endsWith(".a") ? "their letters" : "their number"}` : place === "f0" ? "Family" : /^f[1-9]/.test(place) ? "Segments" : place === "end" ? "Endings" : place === "end2" ? "Qualifiers" : /^end\d+$/.test(place) ? `Qualifiers ${Number(place.slice(3)) - 1}` : "Its unit");
  /** The plant whose description taught its pattern (v0.9 E620, 10:56), named in its head; a link to it on another plant. */
  const teacher = $derived.by(() => {
    const d = pattern?.from ? editor.project.plant.find((x) => x.id === pattern.from) : undefined;
    return d && teaches(editor.project, d) ? d : undefined;
  });
  /** Another plant of its shape, gone to: its page, its Set up open (as Check's *Show*). */
  function goPlant(id: string) {
    editor.designPick = { plant: [id] };
    editor.setUpAsk = id;
  }
  /** *Forget this pattern* (v0.9 E610's eraser in its head): what followed it keeps its words, each plant's own. */
  function forget() {
    if (!key) return;
    if (editor.apply((p) => forgetPattern(p, key!))) editor.flash(`${shapeName(key)}'s pattern forgotten: what followed it keeps its words`);
  }
  /** The place's code another plant answered, for the question (*the third part reads E as East*). */
  function knownAt(place: string): [string, string] | undefined {
    const w = pattern?.words[place];
    const k = w ? Object.keys(w)[0] : undefined;
    return k ? [k, w![k]!] : undefined;
  }
  /** What's typed set (the box's change: Enter, or the box left with its words changed); not after Esc (v0.9 E617). */
  let skip = false;
  function typed(v: string) {
    if (skip) return void (typing = false);
    const words = v.trim();
    // New words on the plant that teaches its pattern are held and asked about (v0.9 E634, 11:52); emptied, they stay.
    if (teacherHere && words !== plant.description) {
      if (!words) {
        typing = false;
        pending = null;
        return void editor.flash("It teaches its pattern, so its words stay: teach the pattern from another description, or forget it, to change that");
      }
      pending = words;
      typing = true;
      return;
    }
    typing = false;
    pending = null;
    if (words === plant.description) return;
    editor.apply((p) => updatePlant(p, plant.id, { description: v }));
  }
  /** The teacher's new words, held while it's asked what of them (v0.9 E634). */
  let pending = $state<string | null>(null);
  /** *Teach the pattern from these words →* (v0.9 E634): its pattern read again from them, to review (E623). One undo. */
  function pendTeach() {
    const words = pending;
    pending = null;
    typing = false;
    if (words == null || !key) return;
    if (editor.apply((p) => {
      updatePlant(p, plant.id, { description: words });
      teachFrom(p, plant.id);
    }))
      editor.flash(`${shapeName(key)} read again from its new words: check it below, then save`);
  }
  /** *Keep them as its own* (v0.9 E634): its words its own, the pattern as it is, and it no longer teaches it. One undo. */
  function pendKeep() {
    const words = pending;
    pending = null;
    typing = false;
    if (words == null || !key) return;
    if (editor.apply((p) => updatePlant(p, plant.id, { description: words }))) editor.flash(`${plant.tag}'s words are its own: ${shapeName(key)} stays as it is, and it no longer teaches it`);
  }
  /** *Cancel* (or Esc): its words as they were. */
  function pendCancel() {
    pending = null;
    typing = false;
  }
  /** The plant whose words taught its pattern, this one (v0.9 E601, 11:06: its eraser greyed, so nothing infers it by a slip). */
  const teacherHere = $derived(!!teacher && teacher.id === plant.id);
  /** Why its Clear does what it does, or can't (v0.9 E601): on its hover. */
  const clearWhy = $derived(
    !plant.description
      ? "Nothing to clear"
      : plant.descByTag === "worked"
        ? "It's inferred from its pattern already"
        : mine
          ? "Clear its description: the pattern read from it, to review, goes with it"
          : teacherHere
              ? "It taught its pattern, so it stays as it reads: to change that, teach the pattern from another description, or forget it"
              : outside
                ? "Clear its description: its tag falls outside its pattern, so it's left empty"
                : pattern
                ? "Clear its description: inferred from its pattern again"
                : review
                  ? "Clear its description: inferred once its pattern's saved"
                  : "Clear its description: its shape has no pattern, so it's left empty",
  );
  /** *Clear* (v0.9 E601): its description emptied, so inferred again from its pattern where it can be. One undo. */
  function clearIt() {
    const wasMine = mine;
    typing = false;
    if (!editor.apply((p) => updatePlant(p, plant.id, { description: "" }))) return;
    editor.flash(wasMine ? "Cleared: the pattern read from it is dropped" : plant.descByTag ? "Cleared: inferred from its pattern again" : review ? "Cleared: inferred once its pattern's saved" : `Cleared: ${key ? `${shapeName(key)} has no pattern to infer it from` : "its tag has no shape to infer it from"}`);
  }
  /** *Make it manual* (v0.9 E629): its words, as they read, its own. One undo. */
  function manualIt() {
    if (editor.apply((p) => makeManual(p, plant.id))) editor.flash(`${plant.tag} is manual: its words are its own, its pattern leaves them alone`);
  }
  /** *Follow its pattern again* (v0.9 E629): its words inferred from it again. One undo. */
  function followIt() {
    if (key && editor.apply((p) => followAgain(p, plant.id))) editor.flash(`${plant.tag} follows ${shapeName(key)}'s pattern again`);
  }
  /** The manual ones of its layout, which *All n manual … follow it again* takes (v0.9 E629, 12:01): never the teacher. */
  const manualKin = $derived(key && pattern ? notFollowing(editor.project, key).filter((x) => !!x.description && x.id !== pattern.from && fits(pattern, x.tag)) : []);
  /** The box's save (v0.9 E600): what Enter does, its words set; it keeps the box's focus as it's pressed, so it's once. */
  let boxWrap: HTMLDivElement | undefined = $state();
  function setTyped() {
    const box = boxWrap?.querySelector("input");
    if (box) typed(box.value);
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
    pending = null;
  }
  function teach(g: Piece) {
    const v = (answers[g.code!] ?? "").trim();
    if (!v || !key) return;
    if (editor.apply((p) => teachWord(p, key!, g.place!, g.code!, v))) editor.flash(`${g.code} reads as ${v} from now on, in ${shapeName(key)}`);
  }
  async function switchTo(seg: number, to: LinkTo) {
    popup = null;
    const at = work?.pieces[seg]?.place;
    // On the plant a reading to review was read from, its links are the reading's (v0.9 E623).
    const done = editor.apply((p) => (mine && key ? relinkReview(p, key, seg, to) : relink(p, plant.id, seg, to)));
    if (!done || to !== "apart") return;
    // Its letters are asked straight away (E722): what *S* reads as.
    if (review) return void openPart(`${at}.a`);
    await tick();
    document.querySelector<HTMLInputElement>(".dft .b-desc .pt-card input")?.focus();
  }
  /**
   * *Save*: a reading to review set as its shape's pattern (v0.9 E623), or the pattern edited, with its words between
   * its parts and its codes' words as typed in its editor (v0.9 E610). One undo.
   */
  function save() {
    const target = review ?? pattern;
    if (!key || !target) return;
    const reviewing = !!review;
    const text: Record<number, string> = {};
    // Its words alone: the spaces round them are put back as it's saved (v0.9 E626).
    for (const [i, v] of Object.entries(edits)) if (target.segs[Number(i)] && "t" in target.segs[Number(i)]!) text[Number(i)] = v;
    const codes = codeEdits;
    const add = [...Object.entries(newCodes).flatMap(([place, list]) => list.filter(filled).map((x) => ({ place, code: x.c, words: x.w }))), ...Object.entries(foundWords).filter(([, w]) => w.trim()).map(([k, w]) => ({ place: k.split("|")[0]!, code: k.split("|")[1]!, words: w }))];
    const drop = Object.entries(dropCodes).filter(([, on]) => on).map(([k]) => k);
    editing = false;
    clearEdits();
    let n = 0;
    if (editor.apply((p) => {
      savePattern(p, key!, { text, codes, add, drop });
      n = p.plant.filter((x) => x.descByTag && shapeKey(x.tag) === key).length;
    }) && reviewing)
      editor.flash(`${shapeName(key)}'s pattern saved${n ? `: ${n} inferred from it` : ""}`);
  }
  /**
   * *Teach … from this description* (v0.9 E628): its shape's pattern read from its words, held for review (E623); the
   * codes already answered for its parts carried over. One undo.
   */
  function teachIt() {
    if (!key) return;
    const n0 = editor.project.plant.filter((x) => x.descByTag && shapeKey(x.tag) === key).length;
    if (editor.apply((p) => teachFrom(p, plant.id))) editor.flash(`${shapeName(key)} read from ${plant.tag}'s description: check it below, then save${n0 ? `; the ${n0} that follow it are inferred again then` : ""}`);
  }
  /** A reading to review dropped (v0.9 E623), only on the plant it was read from: its shape keeps what it had. */
  function drop() {
    if (!key) return;
    const had = !!pattern;
    clearEdits();
    if (editor.apply((p) => dropReview(p, key!))) editor.flash(had ? `The reading's dropped: ${shapeName(key)} keeps the pattern it has` : `The reading's dropped: ${shapeName(key)} has no pattern, and the description it was read from stays as typed`);
  }
  /**
   * A box as wide as its words, or its placeholder while it's empty (v0.9 E626, 10:40): measured as it's drawn, and
   * growing as it's typed in.
   */
  const fitter = typeof document === "undefined" ? null : document.createElement("canvas").getContext("2d");
  function fit(box: HTMLInputElement) {
    const size = () => {
      if (!fitter) return;
      const cs = getComputedStyle(box);
      fitter.font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
      const w = Math.ceil(fitter.measureText(box.value || box.placeholder || "").width);
      const edges = ["paddingLeft", "paddingRight", "borderLeftWidth", "borderRightWidth"].reduce((n, k) => n + (parseFloat(cs[k as "paddingLeft"]) || 0), 0);
      box.style.width = `${Math.max(w, 6) + edges + 2}px`;
    };
    size();
    box.addEventListener("input", size);
    return { destroy: () => box.removeEventListener("input", size) };
  }
  /** The editor's changes let go (Cancel, a reading dropped, or saved). */
  function clearEdits() {
    edits = {};
    codeEdits = {};
    dropCodes = {};
    newCodes = {};
    foundWords = {};
  }
  function cancel() {
    editing = false;
    clearEdits();
  }
  function fill() {
    if (!key) return;
    let n = 0;
    if (editor.apply((p) => void (n = fillFromPattern(p, key!)))) editor.flash(`${n} description${n === 1 ? "" : "s"} inferred from the pattern`);
  }
</script>

<div class="dft">
  <!-- Its tag (v0.9 E616): its parts read from it, typed in the step before (*Tag*). -->
  <section class="band b-tag" class:set={!!plant.tag} class:empty={!plant.tag}>
    <div class="bandhead">Its tag <small>typed by you; its parts read from it</small></div>
    {#if !plant.tag}
      <p class="hint">Give it a tag first: its description can follow it.</p>
    {:else if !key}
      <p class="hint">{plant.tag} is one word, with no parts to read: its description is typed, as it is.</p>
    {:else}
      <!-- Its tag's parts as chips (board 5's 1), each in the colour of the words it drives. -->
      <div class="parts" aria-label="Its tag's parts">
        {#each chips as p, i (p.place)}{#if i && baseOf(chips[i - 1]!.place) !== baseOf(p.place)}<span class="dash">-</span>{/if}{#if byMeaning(p.place)}<button class="chip chipbtn {colourOf(p.place)}" title="{placeWords(p.place)}: {p.text}. Click to set its other codes" onclick={() => openPart(p.place)}>{p.text}</button>{:else if out.has(p.place)}<button class="chip chipbtn leftout" title="Left out: anything fits here, and it isn't said. Press to have it read again" onclick={() => readIt(p.place)}>{p.text}</button>{:else if unread.has(p.place) && mine}<button class="chip chipbtn unread {colourOf(p.place)}" title="{placeWords(p.place)}: nothing in its description says it. Type it in to have it read, or press to leave it out" onclick={() => leaveIt(p.place)}>{p.text}</button>{:else if unread.has(p.place) || fresh.some((x) => x.place === p.place && x.code === p.text.toUpperCase())}<span class="chip unread {colourOf(p.place)}" title="{placeWords(p.place)}: {p.text}, not read by its pattern: nothing in its description says it, so a tag that differs only here reads the same">{p.text}</span>{:else}<span class="chip {colourOf(p.place)}" title="{placeWords(p.place)}: {p.text}">{p.text}</span>{/if}{/each}
      </div>
      <p class="quiet">{#if shape}family <strong>{shape.family}</strong> · unit <strong>{shape.number}</strong>{#if shape.letters}{" · letters "}<strong>{shape.letters}</strong>{/if}: each{:else}Each{/if} part a chip, drawn to the words it drives</p>
    {/if}
  </section>

  <!-- Its description (v0.9 E616; board 5's 2): its words linked to the tag's parts, a gap where a code is new; its head
       says what it is, and nothing under it says that again. -->
  <section class="band b-desc {tone}">
    <div class="bandhead">Its description <small>{said}</small></div>
    {#if linked && work && !typing}
      <!-- One step from typing (v0.9 E617): a pencil at its right, faint, its border and pencil in the accent on hover. -->
      <div class="descrow">
      <div class="desc" role="button" tabindex="0" title="Click to type over it: typed, it's yours (Esc goes back)" onclick={typeOver} onkeydown={typeOver}>
        <span class="typehint" aria-hidden="true"><Icon name="edit" size={15} /></span>
        {#each work.pieces as pc (pc.seg)}
          <!-- A part its tag hasn't leaves no gap (v0.9 E614, 10:45): it reads as whole as it is. -->
          {#if pc.gap === "new"}<span class="gap new {colourOf(pc.place)}" title="{pc.code} is new here: answer it below">{pc.text}</span>
          {:else if pc.gap === "missing"}{""}
          {:else if pc.by}<button class="lk {pc.by} {colourOf(pc.place)}" class:on={popup === pc.seg} onclick={() => (popup = popup === pc.seg ? null : pc.seg)} title="From {codeOf(pc.place)}, by its {pc.by}: click to switch">{pc.text}</button>
          {:else}<span>{pc.text}</span>{/if}
        {/each}
      </div>
      {@render clearBtn()}
      </div>
      {#if popup !== null && work.pieces[popup]?.by}
        {@const pc = work.pieces[popup]!}
        <!-- A link's switch (board 5's 3), under the description. -->
        <div class="pop" role="dialog" aria-label="Its link">
          <span class="said"><strong>{pc.text}</strong> · from <span class={colourOf(pc.place)}>{codeOf(pc.place)}</span>, by its {pc.by}</span>
          <span class="btns">
            <button class="small" class:on={pc.by === "value"} onclick={() => switchTo(pc.seg, "value")}>By its value</button>
            <button class="small" class:on={pc.by === "meaning"} onclick={() => switchTo(pc.seg, "meaning")}>By its meaning</button>
            {#if pc.place && pc.place !== baseOf(pc.place)}
              {@const both = parts.filter((q) => baseOf(q.place) === baseOf(pc.place!)).map((q) => q.text).join("")}
              <button class="small" title="Read as one again: {both}" onclick={() => switchTo(pc.seg, "whole")}>{both} as one</button>
            {:else if bitsOf(codeOf(pc.place))}
              {@const b = bitsOf(codeOf(pc.place))!}
              <button class="small" title="Its letters read by their meaning and its number by its value: give {b.a} its word once, and {b.a}{b.n} and {b.a}{Number.isNaN(Number(b.n)) ? "2" : Number(b.n) + 1} each read with their own number" onclick={() => switchTo(pc.seg, "apart")}>{b.first === "a" ? `${b.a} and ${b.n}` : `${b.n} and ${b.a}`} apart</button>
            {/if}
            <button class="small" title="Plain words from now on, the same whatever its tag has" onclick={() => switchTo(pc.seg, "unlink")}>Unlink</button>
            {#if pc.place && baseOf(pc.place) !== "f0" && work.pieces.some((q) => q.by && q.place && baseOf(q.place) !== baseOf(pc.place!))}<button class="small" title="Not said, and anything fits there: every tag of its shape reads without it" onclick={() => leaveIt(pc.place!)}>Leave it out</button>{/if}
          </span>
        </div>
      {/if}
      <!-- Inferred and complete, it's set as it reads (v0.9 E619): no *Keep it*, nothing an inferred description reads needs keeping. -->
    {:else}
      <!-- Its box and its buttons, alike, square to its row (v0.9 E600, 10:37): its save, blue, doing what Enter does.
           Being typed over, its Esc is its own (v0.9 E617): back to its words, the fly-out left open. -->
      <div class="descrow">
        <div class="descbox" bind:this={boxWrap} data-own-esc={typing ? "" : undefined}><FieldInput {editor} fields={false} value={pending ?? plant.description} placeholder="What it is: Supply air fan, EC" onchange={typed} autofocus={typing} onkey={boxKey} /></div>
        <button class="sq save" title="Set it, as Enter does" aria-label="Set the description" onmousedown={(e) => e.preventDefault()} onclick={setTyped}><Icon name="saveAs" size={15} /></button>
        {@render clearBtn()}
      </div>
      {#if pending != null && key}
        <!-- The teacher's new words, held (v0.9 E634, 11:52): teach its pattern from them, keep them as its own, or go back. -->
        {@const n = editor.project.plant.filter((x) => x.id !== plant.id && !x.module && x.descByTag && shapeKey(x.tag) === key).length}
        <div class="choicebar">
          <span>It teaches pattern {shapeName(key)}{n ? `, ${n} following it` : ""}: what of its new words?</span>
          <span class="btns">
            <button class="link teach" onmousedown={(e) => e.preventDefault()} onclick={pendTeach} title="Its pattern read from these words, for you to review; what follows it changes once that's saved">Teach the pattern from these words →</button>
            <button class="small" onmousedown={(e) => e.preventDefault()} onclick={pendKeep} title="Its words its own: the pattern stays as it is, and it no longer teaches it">Keep them as its own</button>
            <button class="small" onmousedown={(e) => e.preventDefault()} onclick={pendCancel} title="Back to its words as they were (Esc)">Cancel</button>
          </span>
        </div>
      {:else if !pattern && !review && key && plant.description}
        <!-- A pattern only if it's asked for (v0.9 E628, as on the board): offered, never set up by itself, with how
             many it could serve (none, for a one-off). -->
        {@const kin = editor.project.plant.filter((x) => x.id !== plant.id && !x.module && shapeKey(x.tag) === key).length}
        <p class="quiet row teachline">{shapeName(key)} has no pattern: <button class="link teach" onclick={teachIt} title="Its pattern read from this description, for you to review before it's set">Teach {shapeName(key)} from this description →</button><span class="quiet">{kin ? `${kin} other ${shapeName(key)} could be inferred from it` : `no other ${shapeName(key)} yet`}</span></p>
      {:else if outside && !mine && pattern && key}
        <!-- Why it doesn't follow its shape's pattern (v0.9 E630, 11:14), the part named; teaching from its words offered. -->
        {@const extra = unreadOf(pattern, plant.tag)}
        {#if fresh.length}
          <!-- Its front's read, its ending's new (E754): asked here, filled in from its words, with what it'd come to. -->
          <div class="pt-card">
            <div class="pt-chead"><strong>{(tagParts(plant.tag) ?? []).filter((x) => /^end/.test(x.place)).map((x) => x.text).join("-")} is new to pattern {shapeName(key)}</strong></div>
            <div class="cbody">
              <p class="quiet">It reads the rest of the tag already. Say what the ending is, and every tag with it follows.</p>
              <div class="pg" role="grid" aria-label="What its ending reads as">
                {#each fresh as x (x.place + x.code)}
                  {@const k = `${x.place}|${x.code}`}
                  <div class="pgrow edit" role="row">
                    <span class="label" role="rowheader"><span class="chip {colourOf(x.place)}">{x.code}</span>{#if x.n > 1}<span class="cnt" title="On {x.n} of the tags like it">{x.n}</span>{/if}</span>
                    <span class="value" role="gridcell"><input value={freshWords[k] ?? x.words} placeholder="not said" oninput={(e) => (freshWords = { ...freshWords, [k]: e.currentTarget.value })} onkeydown={(e) => e.key === "Enter" && addFresh()} aria-label="What {x.code} reads as" /></span>
                    <span></span>
                  </div>
                {/each}
              </div>
              {#each freshReads.slice(0, 4) as x (x.id)}<p class="reads"><strong>{x.tag}</strong> {x.text}</p>{/each}
              {#if freshReads.length > 4}<p class="quiet">and {freshReads.length - 4} more</p>{/if}
              <div class="row"><button class="primary" disabled={!freshReads.length} onclick={addFresh} title="In the pattern from now on. One undo">Add to the pattern</button></div>
            </div>
          </div>
        {:else}
        <p class="quiet row teachline"><span>Its tag falls outside pattern {shapeName(key)}: the pattern doesn't read {#each extra as x, i (x.place)}{i ? (i === extra.length - 1 ? " and " : ", ") : ""}<span class="chip unread {colourOf(x.place)}">{x.text}</span>{/each}, so it isn't inferred from it{plant.description ? "" : ": type its description"}.</span>{#if plant.description && work?.text !== plant.description}<button class="link teach" onclick={teachIt} title="Its pattern read from this description, in place of the one it has, for you to review before it's set">Teach {shapeName(key)} from this description instead →</button>{/if}</p>
        {/if}
      {:else if ownWords && pattern && key && fits(pattern, plant.tag)}
        <!-- A manual one (v0.9 E629, 11:04): what pattern it'd follow, in the teach line's place; its whole layout too
             (12:01); teaching from its words where they aren't what the pattern makes (E600). -->
        {@const following = editor.project.plant.filter((x) => x.id !== plant.id && !x.module && x.descByTag && shapeKey(x.tag) === key).length}
        <p class="quiet row teachline"><span>Pattern {shapeName(key)}{#if teacher}{" "}taught by {#if teacher.id === plant.id}its description{:else}<button class="golink" onclick={() => goPlant(teacher.id)} title="Go to {teacher.tag}">{teacher.tag}</button>{/if}{/if}:</span><button class="link teach" onclick={followIt} title="Its words inferred from {shapeName(key)}'s pattern, in place of its own">Follow it again →</button>{#if manualKin.length > 1}<button class="link teach" onclick={fill} title="Every manual {shapeName(key)} inferred from its pattern, in place of its own words (the plant that teaches it left as it is). One undo">All {manualKin.length} manual {shapeName(key)} follow it again →</button>{/if}{#if canTeach}<button class="link teach" onclick={teachIt} title="Its pattern read from this description, in place of the one it has, for you to review before it's set">Teach it from this description instead →</button>{/if}<span class="quiet">{following ? `${following} other ${shapeName(key)} follow${following === 1 ? "s" : ""} it` : `no other ${shapeName(key)} follows it yet`}</span></p>
      {:else if canTeach && pattern && key}
        <!-- Its words aren't what its pattern makes (v0.9 E600): taught from them, in place of the pattern it has. -->
        <p class="quiet row teachline"><button class="link teach" onclick={teachIt} title="Its pattern read from this description, in place of the one it has, for you to review before it's set">Teach {shapeName(key)} from this description instead →</button></p>
      {/if}
    {/if}

    {#if work && linked && !mine}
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
      <!-- A part its tag hasn't isn't needed (v0.9 E614, 10:50), so nothing's said of it. -->
    {/if}
    {#if review && !mine && key}
      <!-- Another plant of its shape, while its pattern's being read (v0.9 E623): what saving it will do to this one. -->
      <p class="quiet">{shapeName(key)}'s pattern is {pattern ? "being read again" : "to review"}, from {#if reviewFrom}<button class="golink" onclick={() => goPlant(reviewFrom.id)} title="Go to {reviewFrom.tag}">{reviewFrom.tag}</button>'s description{:else}a description{/if}: {pattern ? "this one follows the pattern it has till it's saved" : plant.description ? "this one's typed, and stays as it is" : "this one's inferred from it once it's saved"}.</p>
    {/if}
  </section>

  {#snippet clearBtn()}
    <!-- One button beside its words switching it (v0.9 E629, 10:55 and 11:01): on an inferred one *Make it manual*, on a
         manual one whose shape has a pattern it fits *Follow its pattern again*, else its Clear (v0.9 E601, 10:33), red,
         greyed with its reason where it can't. -->
    {#if ownWords && pattern && key && fits(pattern, plant.tag)}
      <button class="sq relink" title="Follow {shapeName(key)}'s pattern again: its words inferred from it, in place of its own" aria-label="Follow its pattern again" onclick={followIt}><Icon name="link" size={15} /></button>
    {:else if plant.description && plant.descByTag}
      <button class="sq relink" title="Make it manual: its words, as they read, its own; its pattern leaves it alone (the eraser takes it back)" aria-label="Make it manual" onclick={manualIt}><Icon name="unlink" size={15} /></button>
    {:else}
      <button class="sq danger clear" title={clearWhy} aria-label="Clear its description" disabled={!plant.description || teacherHere || plant.descByTag === "worked"} onclick={clearIt}><Icon name="eraser" size={15} /></button>
    {/if}
  {/snippet}

  {#snippet leaves(p: TagPattern)}
    <!-- What it leaves out (E753), with the codes its tags have there. -->
    {#each p.skip ?? [] as place (place)}
      {@const had = [...new Set(editor.project.plant.flatMap((x) => (x.module || shapeKey(x.tag) !== key ? [] : (tagParts(x.tag) ?? []).filter((q) => q.place === place).map((q) => q.text))))]}
      <p class="quiet leaves">Leaves out {placeWords(place)}{#if had.length}: {#each had.slice(0, 6) as c (c)}<span class="chip leftout">{c}</span>{" "}{/each}{had.length > 6 ? `and ${had.length - 6} more` : ""}{/if} <button class="link" title="Its pattern read again with it, to review: nothing changes till it's saved" onclick={() => readIt(place)}>Read it again</button></p>
    {/each}
  {/snippet}

  {#snippet editorBody(p: TagPattern)}
    <!-- The pattern's editor (*Edit the pattern*, and a reading to review, v0.9 E623): its words and parts in order, then
         its parts' codes. -->
    <div class="pedit">
      {#each p.segs as s, i (i)}
        <!-- Its words alone (v0.9 E626, 10:20): the spaces round them implied and kept; a space alone no box at all. -->
        {#if "t" in s}{#if s.t.trim()}<input class="lit" use:fit value={edits[i] ?? s.t.trim()} oninput={(e) => (edits = { ...edits, [i]: e.currentTarget.value })} aria-label="Its words" title="Its words: the spaces round them are kept" />{/if}
        {:else if fixed(s.place)}<span class="lk {s.by} {colourOf(s.place)} still" title={s.by === "value" ? `As its tag has it, the same for every tag of ${shapeName(key ?? "")}: its link in the description switches it to its meaning` : "Its words are set in its codes, under it"}>{fixedText(p, s.place, s.by)}</span>
        {:else}<span class="slot {colourOf(s.place)}">[{nameOf(p, i)}]</span>{/if}
      {/each}
    </div>
    {@render leaves(p)}
    {@render codesGrid(p, true)}
  {/snippet}

  {#snippet codesGrid(p: TagPattern, editingIt: boolean)}
    <!-- Its parts' codes (v0.9 E610, 09:44), laid out as the property grid's rows (v0.9 E621, 10:27): a category a part,
         folded to start (P24), its count in its head; a row a code, its chip and its words. In the editor each row has a
         ✕, clicked, never tabbed to; the codes found on its tags follow, dashed, with how many; a new code at the foot. -->
    {@const all = codesOf(p, editingIt)}
    {#if all.length}
      {@const own = ownCodes(p)}
      <div class="pg" role="grid" aria-label="Its parts' codes">
        <div class="pghead"><span class="pgtitle">Codes</span><FoldAllButton compact expands={all.every((x) => folded(x.place))} onclick={() => (openCodes = { ...openCodes, ...Object.fromEntries(all.map((x) => [x.place, all.every((y) => folded(y.place))])) })} /></div>
        {#each all as c (c.place)}
          <div class="pgcat" role="button" tabindex="0" aria-expanded={!folded(c.place)} onclick={() => (openCodes = { ...openCodes, [c.place]: folded(c.place) })} onkeydown={(e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), (openCodes = { ...openCodes, [c.place]: folded(c.place) }))}>
            <span class="tri">{folded(c.place) ? "▸" : "▾"}</span><span class="cname">{all.some((x) => x !== c && catOf(x.place) === catOf(c.place)) ? placeWords(c.place)[0]!.toUpperCase() + placeWords(c.place).slice(1) : catOf(c.place)}</span><span class="cnote">{catCount(p, c.place, c.codes, editingIt)}</span>
          </div>
          {#if !folded(c.place)}
            {#each c.codes as [code, w] (code)}
              {@const k = `${c.place}|${code}`}
              {#if editingIt}
                <div class="pgrow edit" class:dropped={dropCodes[k]} role="row">
                  <span class="label" role="rowheader"><span class="chip {colourOf(c.place)}">{code}</span></span>
                  <span class="value" role="gridcell"><input data-code={k} value={codeEdits[k] ?? w} disabled={dropCodes[k]} oninput={(e) => (codeEdits = { ...codeEdits, [k]: e.currentTarget.value })} aria-label="What {code} reads as" /></span>
                  {#if c.place === "f0"}<span></span>
                  {:else if own.has(k)}<button class="pgx" tabindex="-1" disabled title="{code} is on the tag that taught it: its description says it" aria-label="{code} stays">✕</button>
                  {:else if dropCodes[k]}<button class="pgx" tabindex="-1" title="Put {code} back" aria-label="Put {code} back" onclick={() => (dropCodes = { ...dropCodes, [k]: false })}>↺</button>
                  {:else}<button class="pgx" tabindex="-1" title="Take {code} off: once saved, a tag with it asks what it is again" aria-label="Take {code} off" onclick={() => (dropCodes = { ...dropCodes, [k]: true })}>✕</button>{/if}
                </div>
              {:else}
                <div class="pgrow" role="row"><span class="label" role="rowheader"><span class="chip {colourOf(c.place)}">{code}</span></span><span class="value" role="gridcell">{w}</span></div>
              {/if}
            {/each}
            {#if editingIt && c.place !== "f0"}
              <!-- The codes found on its tags (11:45), most used first: given their words, they're added once it's saved. -->
              {#each foundCodes(p, c.place) as [code, n] (code)}
                {@const k = `${c.place}|${code}`}
                <div class="pgrow edit found" role="row">
                  <span class="label" role="rowheader"><span class="chip found {colourOf(c.place)}" title={asIs(p, c.place) ? `${code}: on ${n} of its tags, read as it is` : `${code}: on ${n} of its tags, not read by it yet`}>{code}</span><span class="cnt" title="On {n} of its tags">{n}</span></span>
                  <span class="value" role="gridcell"><input data-found={k} value={foundWords[k] ?? ""} placeholder={asIs(p, c.place) ? code : "reads as"} oninput={(e) => (foundWords = { ...foundWords, [k]: e.currentTarget.value })} aria-label="What {code} reads as" /></span>
                  <span></span>
                </div>
              {/each}
              <!-- A new code at its foot (10:17): no +, another coming once the last's filled in, its box drawn as a chip. -->
              {#each pairsOf(c.place) as n, k (k)}
                {@const list = pairsOf(c.place)}
                <div class="pgrow edit code new" role="row">
                  <span class="label" role="rowheader"><input class="ncode {colourOf(c.place)}" use:fit data-ncode="{c.place}|{k}" value={n.c} placeholder="code" oninput={(e) => setPair(c.place, k, "c", e.currentTarget.value)} aria-label="A new code for {placeWords(c.place)}" /></span>
                  <span class="value" role="gridcell"><input value={n.w} placeholder="reads as" oninput={(e) => setPair(c.place, k, "w", e.currentTarget.value)} aria-label="What it reads as" /></span>
                  {#if k < list.length - 1 || n.c || n.w}<button class="pgx" tabindex="-1" title="Take this new code off" aria-label="Take this new code off" onclick={() => dropPair(c.place, k)}>✕</button>{:else}<span></span>{/if}
                </div>
              {/each}
            {/if}
          {/if}
        {/each}
      </div>
    {/if}
  {/snippet}

  {#if review && key}
    <!-- A pattern read from a description, to review (v0.9 E623, as on the board): amber till it's saved, its editor
         open; nothing of its shape follows it, or is inferred from it, till then. Saved from any plant of its shape,
         dropped only on the plant it was read from. -->
    {@const name = shapeName(key)}
    {@const help = `Read from ${mine ? "its description, above" : `${reviewFrom?.tag ?? "a plant"}'s description`}: check what each part is and the words between them, give its parts' other codes now if you know them (or answer each as it comes), then save it. ${pattern ? `${name} keeps the pattern it has till then.` : `Nothing of ${name} is inferred from it till then.`}`}
    {@const infers = reviewInfers(editor.project, key)}
    {@const out = reviewOutside(editor.project, key)}
    {@const typed = reviewFillable(editor.project, key)}
    <section class="band b-pat toreview">
    <div class="pt-card">
      <div class="pt-chead">
        <span class="pname"><strong>Pattern {name}</strong>{" "}<small class="quiet">{pattern ? "read again" : "new"}, from {#if mine}its description{:else if reviewFrom}<button class="golink" onclick={() => goPlant(reviewFrom.id)} title="Go to {reviewFrom.tag}">{reviewFrom.tag}</button>'s description{:else}a description{/if}: to review</small><span class="pt-q" title={help} aria-label={help}>?</span></span>
        <span class="grow"></span>
        <button class="icon save" title="Save the pattern: it's set, and {pattern ? `every description that follows ${name} is inferred again` : `every ${name} with no description is inferred from it`}. One undo" aria-label="Save the pattern" onclick={save}><Icon name="saveAs" size={15} /></button>
        {#if mine || !reviewFrom}
          <button class="icon danger" title={pattern ? `Drop this reading: ${name} keeps the pattern it has` : `Drop this reading: ${name} has no pattern, and the description it was read from stays as typed`} aria-label="Drop this reading" onclick={drop}><Icon name="eraser" size={15} /></button>
        {:else}
          <button class="icon danger" disabled title="Drop it on {reviewFrom.tag}, the plant it was read from: it's reviewed from any plant, but dropped only there" aria-label="Dropped only on {reviewFrom.tag}"><Icon name="eraser" size={15} /></button>
        {/if}
      </div>
      <div class="cbody">
        <!-- What it doesn't read (v0.9 E625, 10:22): its tag's parts its description doesn't say, in amber, with what would
             then fall outside it or read the same; it never stops the save. -->
        {#if unreadWarning(editor.project, key, plant)}
          {@const warn = unreadWarning(editor.project, key, plant)!}
          <p class="warnline unreadline">{#each warn.codes as x (x.place)}<span class="chip unread {colourOf(x.place)}">{x.text}</span>{" "}{/each}{warn.lines.join(" ")}</p>
          {#if warn.codes.length}<div class="btns">{#each warn.codes.filter((x) => baseOf(x.place) !== "f0") as x (x.place)}<button class="small" title="Known, and not said: anything fits there from now on" onclick={() => leaveIt(x.place)}>Leave {x.text} out</button>{/each}</div>{/if}
        {/if}
        {@render editorBody(review)}
        <div class="row"><button class="primary" title="Save the pattern" onclick={save}>Save</button></div>
        <!-- What saving it does (10:44), counted: the plants with typed words are never counted. -->
        <p class="footnote">{infers ? `${infers} other ${name} ${infers === 1 ? "is" : "are"} inferred from it.` : `No other ${name} to infer from it yet.`}{typed ? ` ${typed} manual one${typed === 1 ? "" : "s"} can be filled from it once it's saved.` : ""}{out ? ` ${out} fall${out === 1 ? "s" : ""} outside it.` : ""}</p>
      </div>
    </div>
    </section>
  {:else if pattern && key && !ownWords && !outside}
    <!-- Its pattern (v0.9 E616; board 5's 5), the shape's, shared by every tag it matches: green, blue while it's edited.
         Its head holds what's done to it (v0.9 E610, 08:44): a pencil to edit it and an eraser to forget it, named on
         hover, away while it's being edited. -->
    <section class="band b-pat" class:editing>
    <div class="pt-card">
      <div class="pt-chead">
        <span class="pname"><strong>Pattern {shapeName(key)}</strong>{#if teacher}{" "}<small class="quiet">taught by {#if teacher.id === plant.id}its description{:else}<button class="golink" onclick={() => goPlant(teacher.id)} title="Go to {teacher.tag}">{teacher.tag}</button>{/if}</small>{/if}</span>
        <span class="grow"></span>
        {#if !editing}
          <button class="icon" title="Edit the pattern" aria-label="Edit the pattern" onclick={() => (editing = true)}><Icon name="edit" size={15} /></button>
          <!-- Edited from any plant of its shape, forgotten only on the one that taught it (v0.9 E600, 11:12); from any where
               no plant teaches it any more. -->
          {#if !teacher || teacher.id === plant.id}
            <button class="icon danger" title="Forget this pattern: what follows it keeps its words, each plant's own" aria-label="Forget this pattern" onclick={forget}><Icon name="eraser" size={15} /></button>
          {:else}
            <button class="icon danger" disabled title="Forget it on {teacher.tag}, the plant that taught it: it's edited from any plant, but forgotten only there" aria-label="Forgotten only on {teacher.tag}"><Icon name="eraser" size={15} /></button>
          {/if}
        {/if}
      </div>
      <div class="cbody">
      {#if editing}
        {@render editorBody(pattern)}
        <div class="row">
          <button class="primary" title="Save the pattern" onclick={save}>Save</button>
          <button onclick={cancel}>Cancel</button>
        </div>
        <p class="footnote">Every description it made changes with it.</p>
      {:else}
        <p class="pat">
          {#each pattern.segs as s, i (i)}
            {#if "t" in s}{s.t}{:else if fixed(s.place)}<span class="lk {s.by} {colourOf(s.place)} still" title="The same for every tag of {shapeName(key)}">{fixedText(pattern, s.place, s.by)}</span>{:else}<span class="slot {colourOf(s.place)}">[{nameOf(pattern, i)}]</span>{/if}
          {/each}
        </p>
        {@render leaves(pattern)}
        {#each pattern.skip?.length ? sameSaid(sameNow(editor.project, key), "") : [] as line (line)}<p class="warnline">{line.replace(" would both read", " both read").replace(" would all read", " all read").trim()}</p>{/each}
        {@render codesGrid(pattern, false)}
      {/if}
      {#if others.length}
        <!-- Typed by hand, never changed unasked (18:56): offered, with no pop-up. -->
        <p class="quiet row">{others.length} plant of this shape {others.length === 1 ? "is" : "are"} manual, typed apart from it: infer {others.length === 1 ? "it" : "them"} from it instead? <button class="small" onclick={fill}>Fill {others.length === 1 ? "it" : "them"}</button></p>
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
    font-weight: 600;
  }
  /* A part the same for every tag (v0.9 E610): as it reads, in its chip's colour, underlined as its link is. */
  .pat .lk.still,
  .pedit .lk.still {
    font-weight: 600;
  }
  .pat .lk.accent,
  .pedit .lk.accent {
    color: var(--accent);
  }
  .pat .lk.good,
  .pedit .lk.good {
    color: var(--good);
  }
  .pat .lk.violet,
  .pedit .lk.violet {
    color: var(--violet);
  }
  .pat .lk.warn,
  .pedit .lk.warn {
    color: var(--warn);
  }
  .pt-chead .pname {
    min-width: 0;
  }
  .grow {
    flex: 1;
  }
  /* The head's symbols (v0.9 E610, 09:00): the pencil grey, the eraser red, as the app's own. */
  .pt-chead .icon {
    display: inline-grid;
    place-items: center;
    width: 28px;
    height: 26px;
    padding: 0;
    color: var(--text-2);
  }
  .pt-chead .icon.danger {
    color: var(--error);
  }
  .golink {
    border: none;
    background: none;
    padding: 0;
    font: inherit;
    color: var(--accent);
    cursor: pointer;
  }
  .golink:hover {
    text-decoration: underline;
  }
  /* A part's codes as the property grid's rows (v0.9 E621, 10:27, after v0.9 E414): a category a part, a row a code. */
  .pg {
    border: 1px solid var(--line);
    border-radius: 4px;
    overflow: hidden;
    font-size: 12px;
    background: var(--panel);
  }
  .pghead {
    display: flex;
    align-items: center;
    gap: 6px;
    height: 28px;
    padding: 0 4px 0 8px;
    background: var(--raised);
    border-bottom: 1px solid var(--line);
  }
  .pgtitle {
    flex: 1;
    color: var(--text-3);
  }
  .pgcat {
    display: flex;
    align-items: center;
    gap: 4px;
    height: 24px;
    padding: 0 6px;
    border-top: 1px solid var(--line);
    background: var(--raised);
    color: var(--text);
    font-weight: 700;
    cursor: pointer;
    user-select: none;
  }
  .pghead + .pgcat {
    border-top: 0;
  }
  .pgcat:focus-visible {
    outline: 2px solid var(--accent);
    outline-offset: -2px;
  }
  .pg .tri {
    width: 12px;
    color: var(--text-3);
  }
  .pg .cname {
    flex: 1;
  }
  .pg .cnote {
    font-weight: 400;
    font-size: 11px;
    color: var(--text-3);
  }
  .pgrow {
    display: grid;
    grid-template-columns: minmax(64px, 22%) 1fr;
    align-items: center;
    height: 26px;
    padding: 0 6px 0 18px;
    border-top: 1px solid var(--line);
    gap: 6px;
  }
  .pgrow.edit {
    grid-template-columns: minmax(64px, 22%) 1fr 22px;
  }
  .pgrow .label {
    display: flex;
    align-items: center;
    min-width: 0;
  }
  .pgrow .value {
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .pgrow .value input {
    width: 100%;
    box-sizing: border-box;
    height: 22px;
    font-size: 12px;
    padding: 0 6px;
  }
  .pgrow .chip {
    line-height: 16px;
  }
  /* A new code's box drawn as a known code's chip (10:17): its part's colour, bold, as wide as its code. */
  .pgrow .ncode {
    height: 20px;
    box-sizing: border-box;
    padding: 1px 7px;
    border: 1px solid currentColor;
    border-radius: 4px;
    background: none;
    font-size: 12px;
    font-weight: 600;
    text-align: center;
  }
  .pgrow .ncode::placeholder {
    color: currentColor;
    opacity: 0.5;
    font-weight: 400;
  }
  .chip.found {
    border-style: dashed;
  }
  .pgrow .cnt {
    margin-left: 6px;
    font-size: 11px;
    color: var(--text-3);
  }
  .pgx {
    width: 22px;
    height: 22px;
    padding: 0;
    border: 0;
    background: none;
    color: var(--text-3);
    display: inline-grid;
    place-items: center;
    font-size: 12px;
  }
  .pgx:hover:not(:disabled) {
    color: var(--error);
  }
  .pgx:disabled {
    opacity: 0.3;
    cursor: default;
  }
  .pgrow.dropped .chip,
  .pgrow.dropped input {
    opacity: 0.45;
    text-decoration: line-through;
  }
  .pgrow.dropped .pgx:hover {
    color: var(--accent);
  }
  /* A part read by its meaning: its chip opens its codes (v0.9 E621). */
  .chipbtn {
    background: none;
    cursor: pointer;
    font: inherit;
    font-weight: 600;
    font-size: 12px;
  }
  .chipbtn:hover {
    background: var(--hover);
  }
  .pedit {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 2px;
  }
  /* A row of small text high (v0.9 E626, 10:40), as wide as its words. */
  .pedit .lit {
    font: inherit;
    font-size: 13px;
    height: 22px;
    box-sizing: border-box;
    padding: 0 5px;
    line-height: 20px;
  }
  /* What a button does, under it (v0.9 E623, 10:30): small and italic. */
  .footnote {
    margin: 0;
    font-size: 12px;
    font-style: italic;
    color: var(--text-3);
  }
  .pt-chead .icon.save {
    color: var(--accent);
  }
  .pt-chead .icon:disabled {
    opacity: 0.35;
    cursor: default;
  }
  /* The teacher's new words asked about (v0.9 E634): a bar round the choice, in the accent. */
  .choicebar {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 6px 12px;
    padding: 7px 10px;
    border: 1px solid var(--accent);
    border-radius: 6px;
    font-size: 12px;
  }
  .choicebar .btns {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px;
  }
  /* A tag's part its pattern doesn't read (v0.9 E630, E625): dashed. */
  .chip.unread {
    border-style: dashed;
    opacity: 0.75;
  }
  .chip.leftout {
    color: var(--text-3);
    text-decoration: line-through;
    font-weight: 400;
  }
  .leaves .chip {
    padding: 0 5px;
  }
  .reads {
    margin: 0;
    font-size: 12px;
  }
  .cbody > .btns {
    display: flex;
    gap: 6px;
  }
  .unreadline .chip,
  .teachline .chip {
    font-size: 11px;
    padding: 0 5px;
  }
  /* The description and its buttons (v0.9 E600, 10:37): alike, square to its row's height. */
  .descrow {
    display: flex;
    align-items: stretch;
    gap: 6px;
  }
  .descrow > .descbox,
  .descrow > .desc {
    flex: 1;
    min-width: 0;
  }
  .sq {
    flex: none;
    width: 34px;
    min-height: 30px;
    padding: 0;
    display: inline-grid;
    place-items: center;
  }
  .sq.save {
    color: var(--accent);
  }
  .sq.danger {
    color: var(--error);
  }
  /* Not the app's link button (style.css's button.link): a square as its neighbours, in plain ink. */
  .sq.relink {
    color: var(--text);
  }
  .sq:disabled {
    opacity: 0.35;
    cursor: default;
  }
  /* Teaching offered (v0.9 E628, E600): a link in the accent's blue, bold, ending →, as *Place it in Draft →* is. */
  .teachline {
    gap: 8px;
  }
  button.link.teach {
    padding: 2px 0;
    font-weight: 600;
  }
  button.link.teach:hover {
    text-decoration: underline;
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
