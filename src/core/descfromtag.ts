/**
 * A description worked out from its tag (v0.9 E296, ruled 21 Dec 2026; its look on N1's board 5, ruled 23 Dec 18:56):
 * a description follows its tag, from a pattern Ferrule learns from a description typed for a tag's shape when it's asked
 * to (v0.9 E628: the first one typed taught it by itself before).
 *
 * - **A tag's shape** is its family's first part (v0.9 E612) and its layout, how many parts come before its unit (v0.9
 *   E631): every *FCU-04-N-…*, with its ending or without, shares one (`FCU-·-·…`); *FCU-04-N-02-001* has its own. Its parts are kept by their place: the family's
 *   parts from the start (`f0`, `f1`…), its unit number (`unit`, the tag's last number, letters after it included, as a
 *   family's next free counts on it, v0.9 E295) and its ending (`end`).
 * - **A part found word for word in the description is linked to it by value** (*FCU*, *04*, *02*; *2* for *02*). **A part
 *   that stands for a word is linked by meaning** (*N* for *North*, *SF* for *Supply fan*), its words kept by the part's
 *   place, so *N* third means *North* without meaning it everywhere.
 * - **A new code asks once:** worked out, it shows as a gap (*S?*: nothing's guessed, no table built in, v0.9 E613);
 *   answered, it's known from then on.
 * - **A tag with fewer parts than its pattern needs** reads whole without them (v0.9 E614: nothing to set).
 *
 * The file keeps each plant's finished description as text, as before, and whether it follows its tag (`descByTag`:
 * *worked*, inferred and set as it reads, v0.9 E619: *kept* is no longer made); each tag shape its pattern
 * (`project.tagPatterns`).
 */
import type { DescSeg, PlantItem, Project, TagPattern } from "./model";
import { OpError } from "./ops";

/** A tag read as its family, its unit number and its ending (v0.9 E295); none where it has no unit number. */
export function tagShape(tag: string): { family: string; number: string; letters: string } | undefined {
  const segs = tag.split("-");
  for (let i = segs.length - 1; i >= 1; i--) {
    if (!/^\d+[A-Za-z]*$/.test(segs[i]!)) continue;
    const head = segs.slice(0, i);
    // A family starts with a letter and has no empty part.
    if (!/^[A-Za-z]/.test(head[0]!) || head.some((s) => !s)) return undefined;
    return { family: head.join("-"), number: segs[i]!, letters: segs.slice(i + 1).join("-") };
  }
  return undefined;
}

export interface TagPart {
  place: string;
  text: string;
}
/**
 * A tag's parts by their places: its family's from the start (`f0`, `f1`…), its unit number, and its ending **a part each,
 * counted from its end** (v0.9 E618, as on the board: one `end` before): its last `end` (*TT*), the one before it `end2`,
 * its qualifier (*SA*), and so on, so *TT* alone lines up with *SA-TT*'s *TT*.
 */
export function tagParts(tag: string): TagPart[] | undefined {
  const s = tagShape(tag);
  if (!s) return undefined;
  const ends = s.letters ? s.letters.split("-") : [];
  return [...s.family.split("-").map((t, k) => ({ place: `f${k}`, text: t })), { place: "unit", text: s.number }, ...ends.map((t, k) => ({ place: k === ends.length - 1 ? "end" : `end${ends.length - k}`, text: t }))];
}
/**
 * A tag's shape's key: **its family's first part** (v0.9 E612, as on the board: its first part and its ending before,
 * `FCU…TT`), so every FCU tag shares one pattern, its ending read code by code by its meaning (*TT*, *SA-TT*) as its
 * segment is (*N*, *S*); **and its layout**, how many parts its family has before its unit (v0.9 E631, as on the board):
 * `FCU-·-·…` for FCU-04-N-001, so FCU-04-N-02-001 (`FCU-·-·-·…`) has a pattern of its own, and FCU-04-N-001 without its
 * ending shares FCU-04-N-001-TT's. None where it has no unit number.
 */
export function shapeKey(tag: string): string | undefined {
  const s = tagShape(tag);
  if (!s) return undefined;
  const fam = s.family.split("-");
  return `${fam[0]}${"-·".repeat(fam.length - 1)}…`;
}
/** A shape as it's shown: *FCU-…-TT*, *EF-…*. */
export const shapeName = (key: string): string => {
  const [first, end] = key.split("…") as [string, string];
  return end ? `${first}-…-${end}` : `${first}-…`;
};
/** A place in words: *the third part*, *its unit*, *its ending*, *its qualifier* (v0.9 E618: an ending's parts before its last). */
export function placeWords(place: string): string {
  if (place === "unit") return "its unit";
  if (place === "end") return "its ending";
  const q = /^end(\d+)$/.exec(place);
  if (q) return q[1] === "2" ? "its qualifier" : `its qualifier ${Number(q[1]) - 1}`;
  const n = Number(place.slice(1)) + 1;
  return `the ${["first", "second", "third", "fourth", "fifth", "sixth"][n - 1] ?? `${n}th`} part`;
}


interface Tok {
  text: string;
  at: number;
  end: number;
}
const toksOf = (s: string): Tok[] => [...s.matchAll(/[A-Za-z0-9]+/g)].map((m) => ({ text: m[0], at: m.index!, end: m.index! + m[0].length }));
const strip0 = (s: string) => s.replace(/^0+(?=\d)/, "");
const isWord = (s: string) => /^[A-Za-z]+$/.test(s);

/**
 * Ferrule's own reading of a description against its tag (v0.9 E296), which `learnPattern` wraps: each part found word
 * for word linked by value (its digits without their leading noughts too: *2* for *02*), then each part of letters linked
 * by meaning to the words it stands for: words whose initials spell it (*Supply fan*), then spell its start (*Fan coil*
 * for *FCU*), then one word starting with its letter (*North* for *N*; no compass table, v0.9 E613: nothing's built in,
 * every code learned from what's typed or asked once). None where nothing in it is linked.
 */
function linkParts(tag: string, description: string): TagPattern | undefined {
  const parts = tagParts(tag);
  const text = description.trim();
  if (!parts || !text) return undefined;
  const toks = toksOf(text);
  const used = new Set<number>();
  type Link = { from: number; to: number; place: string; by: "value" | "meaning"; trim0?: boolean };
  const links: Link[] = [];
  const linked = (place: string) => links.some((l) => l.place === place);
  // By value: the same word first, then the same number without its leading noughts.
  for (const pass of [0, 1])
    for (const p of parts) {
      if (linked(p.place)) continue;
      const k = toks.findIndex((t, i) => !used.has(i) && (pass === 0 ? t.text.toLowerCase() === p.text.toLowerCase() : /^0\d/.test(p.text) && strip0(t.text).toLowerCase() === strip0(p.text).toLowerCase()));
      if (k < 0) continue;
      used.add(k);
      links.push({ from: k, to: k, place: p.place, by: "value", ...(pass ? { trim0: true } : {}) });
    }
  // By meaning: a part of letters, to the words it stands for.
  const free = (i: number) => i < toks.length && !used.has(i) && isWord(toks[i]!.text);
  for (const p of parts) {
    if (linked(p.place) || !isWord(p.text)) continue;
    const code = p.text.toLowerCase();
    let run: [number, number] | undefined;
    // Its initials, then its initials' start, then one word starting with its letter (v0.9 E613: a compass's word first
    // for a compass's code went with its table).
    for (const tier of [0, 1, 3]) {
      for (let i = 0; i < toks.length && !run; i++) {
        if (!free(i)) continue;
        if (tier === 3) {
          if (toks[i]!.text[0]!.toLowerCase() === code[0]) run = [i, i];
          continue;
        }
        if (code.length < 2) continue;
        let ini = "";
        for (let j = i; free(j) && ini.length < code.length; j++) {
          ini += toks[j]!.text[0]!.toLowerCase();
          if (j > i && (tier === 0 ? ini === code : code.startsWith(ini) && ini.length < code.length)) {
            if (tier === 0 || !free(j + 1) || !code.startsWith(ini + toks[j + 1]!.text[0]!.toLowerCase())) {
              run = [i, j];
              break;
            }
          }
        }
      }
      if (run) break;
    }
    if (!run) continue;
    for (let i = run[0]; i <= run[1]; i++) used.add(i);
    links.push({ from: run[0], to: run[1], place: p.place, by: "meaning" });
  }
  if (!links.length) return undefined;
  links.sort((a, b) => a.from - b.from);
  const segs: DescSeg[] = [];
  const words: Record<string, Record<string, string>> = {};
  let at = 0;
  for (const l of links) {
    const a = toks[l.from]!.at;
    const b = toks[l.to]!.end;
    if (a > at) segs.push({ t: text.slice(at, a) });
    segs.push({ place: l.place, by: l.by, ...(l.trim0 ? { trim0: true } : {}) });
    if (l.by === "meaning") (words[l.place] ??= {})[parts.find((p) => p.place === l.place)!.text.toUpperCase()] = text.slice(a, b);
    at = b;
  }
  if (at < text.length) segs.push({ t: text.slice(at) });
  return { segs, words };
}

const escRe = (x: string) => x.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
/**
 * The pattern a typed description teaches its tag's shape (v0.9 E296): Ferrule's own reading (`linkParts`), then the
 * passes the description generator's drafts add, wrapping it rather than rewriting it (v0.9 E597, as on the board):
 *
 * - **a number written straight after letters** in one word (*U001* for *Unit 001*, *No3*) is its part still, by its value,
 *   its letters the pattern's own words (v0.9 E633); looked for only where it isn't found as a word of its own;
 * - **a part that reads the same for every tag of its shape** (its family's first part, its ending) **takes the whole
 *   phrase its word sits in** (v0.9 E597): the words before its word, back to a dash, a comma, the part before it or the
 *   start, and those after it, up to a dash or a comma: *TT* reads *Supply Air Temperature*, not *Temperature* after
 *   *Supply Air* left as the pattern's own words. With *SA-TT*, *SA* is the part before it, so *TT* reads *Temperature*.
 */
export function learnPattern(tag: string, description: string): TagPattern | undefined {
  const parts = tagParts(tag);
  const text = description.trim();
  if (!parts || !text) return undefined;
  const base = linkParts(tag, description);
  const segs: DescSeg[] = base ? base.segs.map((x) => ({ ...x })) : [{ t: text }];
  // Copied a level down by hand: never `structuredClone`, which throws on the editor's proxies.
  const words: Record<string, Record<string, string>> = base ? Object.fromEntries(Object.entries(base.words).map(([k, v]) => [k, { ...v }])) : {};
  for (const pt of parts) {
    if (!/^\d+[A-Za-z]*$/.test(pt.text) || segs.some((x) => !("t" in x) && x.place === pt.place)) continue;
    const wants = [{ re: escRe(pt.text), trim0: false }, ...(/^0\d/.test(pt.text) ? [{ re: escRe(strip0(pt.text)), trim0: true }] : [])];
    let done = false;
    for (const w of wants) {
      for (let i = 0; i < segs.length && !done; i++) {
        const x = segs[i]!;
        if (!("t" in x)) continue;
        const m = new RegExp(`(^|[^A-Za-z0-9])([A-Za-z]+)(${w.re})(?![A-Za-z0-9])`, "i").exec(x.t);
        if (!m) continue;
        const cut = m.index + m[1]!.length + m[2]!.length;
        const before = x.t.slice(0, cut);
        const after = x.t.slice(cut + m[3]!.length);
        segs.splice(i, 1, ...(before ? [{ t: before }] : []), { place: pt.place, by: "value" as const, ...(w.trim0 ? { trim0: true as const } : {}) }, ...(after ? [{ t: after }] : []));
        done = true;
      }
      if (done) break;
    }
  }
  if (!segs.some((x) => !("t" in x))) return undefined;
  const codeAt = (place: string) => Object.keys(words[place] ?? {})[0];
  const hasLetters = (x: string) => /[A-Za-z]/.test(x);
  // The words before a fixed part's word, back to a dash, a comma, the part before it or the start, are its own.
  for (let i = 0; i < segs.length; i++) {
    const x = segs[i]!;
    const left = segs[i - 1];
    if ("t" in x || x.by !== "meaning" || !fixedPlace(x.place) || !left || !("t" in left)) continue;
    const code = codeAt(x.place);
    if (!code) continue;
    const last = [...left.t.matchAll(PHRASE_END)].pop();
    const cut = last ? last.index! + last[0].length : 0;
    const lead = /^\s*/.exec(left.t.slice(cut))![0];
    const own = left.t.slice(cut + lead.length);
    if (!hasLetters(own)) continue;
    left.t = left.t.slice(0, cut) + lead;
    words[x.place] = { ...words[x.place], [code]: own + words[x.place]![code] };
  }
  // The words after it, up to a dash or a comma (or the end), where one comes before the next part.
  for (let i = 0; i < segs.length; i++) {
    const x = segs[i]!;
    const right = segs[i + 1];
    if ("t" in x || x.by !== "meaning" || !fixedPlace(x.place) || !right || !("t" in right)) continue;
    const code = codeAt(x.place);
    const sep = [...right.t.matchAll(PHRASE_END)][0];
    if (!code || (!sep && i + 1 !== segs.length - 1)) continue;
    const cut = sep ? sep.index! : right.t.length;
    const tail = /\s*$/.exec(right.t.slice(0, cut))![0];
    const own = right.t.slice(0, cut - tail.length);
    if (!hasLetters(own)) continue;
    right.t = tail + right.t.slice(cut);
    words[x.place] = { ...words[x.place], [code]: words[x.place]![code] + own };
  }
  return { segs: segs.filter((x) => !("t" in x) || x.t !== ""), words };
}
/** What bounds a phrase (v0.9 E597): a dash with a space either side, or a comma. */
const PHRASE_END = /\s+[-–]\s+|\s*,\s*/g;
/** The parts that read the same for every tag of a shape (v0.9 E597): its family's first part and its ending. */
const fixedPlace = (place: string) => place === "f0" || place === "end";

/** A piece of a worked-out description, for drawing it: a linked part's (by value or meaning), a gap's, or words. */
export interface Piece {
  text: string;
  /** The pattern's segment it's from. */
  seg: number;
  place?: string;
  by?: "value" | "meaning";
  /** A code new to its place (*S*), shown as itself and *?* (*S?*, v0.9 E613: no guess), or a part the tag hasn't got, left blank. */
  gap?: "new" | "missing";
  code?: string;
}

/** A description worked out from a tag by its pattern, as pieces (a new code as itself and `?`, a missing part blank). */
export function workOut(pattern: TagPattern, tag: string): { text: string; pieces: Piece[]; gaps: Piece[] } {
  const parts = tagParts(tag) ?? [];
  const pieces: Piece[] = pattern.segs.map((s, seg): Piece => {
    if ("t" in s) return { text: s.t, seg };
    const part = parts.find((p) => p.place === s.place);
    if (!part) return { text: "", seg, place: s.place, by: s.by, gap: "missing" };
    if (s.by === "value") return { text: s.trim0 ? strip0(part.text) : part.text, seg, place: s.place, by: "value" };
    const code = part.text.toUpperCase();
    const w = pattern.words[s.place]?.[code];
    if (w !== undefined) return { text: w, seg, place: s.place, by: "meaning", code };
    return { text: `${part.text}?`, seg, place: s.place, by: "meaning", gap: "new", code };
  });
  // A part missing at the start or the end takes the punctuation that joined it with it (v0.9 E612, as on the board): an
  // FCU's own tag, with no ending, reads *FCU Level 04 North 001*, not *FCU Level 04 North 001 -*; any punctuation alone
  // joins it (a slash typed in a dash's place too), never words.
  const sepOnly = (q: Piece | undefined) => !!q && q.place === undefined && !/[\p{L}\p{N}]/u.test(q.text);
  pieces.forEach((q, i) => {
    if (q.gap !== "missing") return;
    if (pieces.slice(0, i).every((x) => !x.text.trim()) && sepOnly(pieces[i + 1])) pieces[i + 1] = { ...pieces[i + 1]!, text: "" };
    if (pieces.slice(i + 1).every((x) => !x.text.trim()) && sepOnly(pieces[i - 1])) pieces[i - 1] = { ...pieces[i - 1]!, text: "" };
  });
  const text = pieces
    .map((p) => p.text)
    .join("")
    .replace(/\s{2,}/g, " ")
    .replace(/\s+([,.;:])/g, "$1")
    .replace(/([,;:])(\s*[,;:])+/g, "$1")
    .trim();
  return { text, pieces, gaps: pieces.filter((p) => p.gap) };
}

/** A tag's shape's pattern, where it has one. */
export function patternOf(project: Project, tag: string): TagPattern | undefined {
  const k = shapeKey(tag);
  return k ? project.tagPatterns?.[k] : undefined;
}
/** A plant's description worked out from its tag, where its shape has a pattern. */
export const describedByTag = (project: Project, tag: string): string | undefined => {
  const p = patternOf(project, tag);
  return p ? workOut(p, tag).text : undefined;
};

/**
 * A description typed (v0.9 E296): it's yours, and the pattern leaves it alone; an empty one is worked out again where
 * there's a pattern. **It's its plant's own, the first for its shape too** (v0.9 E628, as on the board, turning round
 * E296's first description teaching its shape by itself): a pattern is taught from it only when that's asked for, never
 * by itself, so a one-off plant (a power supply) sets none up. **New words on the plant a pattern to review was read from
 * read it again** (v0.9 E623), the codes answered carried over; emptied, nothing's to review.
 */
export function descriptionTyped(project: Project, item: PlantItem): void {
  delete item.descByTag;
  const k = shapeKey(item.tag);
  const review = k ? project.tagReview?.[k] : undefined;
  if (k && review && review.from === item.id) {
    dropReview(project, k);
    const p = item.description ? learnPattern(item.tag, item.description) : undefined;
    if (p) {
      carryCodes(p, review);
      carryCodes(p, project.tagPatterns?.[k]);
      project.tagReview = { ...(project.tagReview ?? {}), [k]: { ...p, from: item.id } };
    }
    if (!item.description) followTag(project, item);
    return;
  }
  if (!item.description) return followTag(project, item);
}

/**
 * Whether a tag fits its pattern (v0.9 E630, as on the board): every part it has is read by it. A part it hasn't is fine
 * (an FCU's own tag, with no ending); one its pattern doesn't read (an ending of three, an extra segment) puts it outside.
 */
export function fits(pattern: TagPattern, tag: string): boolean {
  const read = new Set(pattern.segs.flatMap((x) => ("t" in x ? [] : [x.place])));
  return (tagParts(tag) ?? []).every((p) => read.has(p.place));
}

/**
 * A plant's description inferred from its tag where its shape has a pattern (`worked`), set as it reads (v0.9 E619: grey
 * till it was kept). One that follows its tag with no pattern for its shape now keeps its text, plain; one whose tag falls
 * outside its pattern drops it, its words kept as its own (v0.9 E630).
 */
export function followTag(project: Project, item: PlantItem): void {
  const p = patternOf(project, item.tag);
  if (!p || !fits(p, item.tag)) {
    delete item.descByTag;
    return;
  }
  item.description = workOut(p, item.tag).text;
  item.descByTag = "worked";
}

/** Every description that follows its tag of a shape, worked out again: a pattern changed updates each (one undo). */
export function refollow(project: Project, key: string): void {
  for (const it of project.plant) if (it.descByTag && !it.module && shapeKey(it.tag) === key) followTag(project, it);
}

/** The plant of a shape whose descriptions don't follow their tag: typed by hand, or none yet. */
export function notFollowing(project: Project, key: string): PlantItem[] {
  return project.plant.filter((it) => !it.module && !it.descByTag && shapeKey(it.tag) === key);
}

/** The ops on a pattern, from the plant fly-out's *Description* (board 5): each one undo (the caller's). */
const patternFor = (project: Project, key: string): TagPattern => {
  const p = project.tagPatterns?.[key];
  if (!p) throw new OpError(`No pattern for ${shapeName(key)}`);
  return p;
};
const plantById = (project: Project, id: string): PlantItem => {
  const it = project.plant.find((p) => p.id === id);
  if (!it) throw new OpError("That plant is gone");
  return it;
};

/** The codes already answered for a part (*S* reads *South*), kept where a new reading reads it by its meaning (v0.9 E620). */
export function carryCodes(p: TagPattern, was: TagPattern | undefined): void {
  if (!was) return;
  for (const x of p.segs) if (!("t" in x) && x.by === "meaning" && was.words[x.place]) p.words = { ...p.words, [x.place]: { ...was.words[x.place], ...(p.words[x.place] ?? {}) } };
}

/**
 * Its shape taught from the description it has (v0.9 E620, as on the board's *Teach … from this description*): one
 * description teaches a pattern, which holds it as its teacher (`from`), the rest inferred from it; the codes already
 * answered for its parts carried over. **Read, it's held for review** (v0.9 E623): its shape keeps the pattern it has, or
 * none, and nothing follows it till it's saved (`savePattern`). One undo (the caller's).
 */
export function teachFrom(project: Project, id: string): void {
  const it = plantById(project, id);
  const key = shapeKey(it.tag);
  if (!key) throw new OpError("Its tag has no shape");
  const p = learnPattern(it.tag, it.description);
  if (!p) throw new OpError(`Nothing in its description is linked to ${it.tag}: there's no pattern to teach`);
  carryCodes(p, project.tagPatterns?.[key]);
  delete it.descByTag;
  project.tagReview = { ...(project.tagReview ?? {}), [key]: { ...p, from: it.id } };
}

/** Whether a plant is the one a pattern to review was read from (v0.9 E623). */
export function reviewOf(project: Project, item: PlantItem): boolean {
  const k = shapeKey(item.tag);
  return !!k && project.tagReview?.[k]?.from === item.id;
}
/** A pattern to review dropped (v0.9 E623): its shape keeps the pattern it has, or none; the description it was read from stays. */
export function dropReview(project: Project, key: string): void {
  if (!project.tagReview?.[key]) throw new OpError(`Nothing of ${shapeName(key)} to review`);
  const { [key]: _gone, ...rest } = project.tagReview;
  project.tagReview = rest;
}
/** A plant gone, or its tag changed (v0.9 E623): what was read from it goes with it. */
export function dropReviewOf(project: Project, id: string): void {
  for (const [k, r] of Object.entries(project.tagReview ?? {})) if (r.from === id) dropReview(project, k);
}
/** A pattern to review set (v0.9 E623): its shape's pattern from now on, in place of any it had. */
export function reviewSet(project: Project, key: string): void {
  const r = project.tagReview?.[key];
  if (!r) throw new OpError(`Nothing of ${shapeName(key)} to review`);
  project.tagPatterns = { ...(project.tagPatterns ?? {}), [key]: r };
  dropReview(project, key);
}
/**
 * A link switched on a pattern to review (v0.9 E623, as `relink` on a pattern): read on the tag it was read from; nothing
 * follows it yet, so nothing is worked out again; nothing linked, nothing to review.
 */
export function relinkReview(project: Project, key: string, seg: number, to: "value" | "meaning" | "unlink"): void {
  const p = project.tagReview?.[key];
  if (!p) throw new OpError(`Nothing of ${shapeName(key)} to review`);
  const it = plantById(project, p.from);
  const s = p.segs[seg];
  if (!s || "t" in s) throw new OpError("That isn't a link");
  const piece = workOut(p, it.tag).pieces[seg]!;
  const part = tagParts(it.tag)?.find((x) => x.place === s.place);
  if (to === "unlink") p.segs = p.segs.map((x, i) => (i === seg ? { t: piece.text.replace(/\?$/, "") } : x));
  else if (to === "meaning" && s.by === "value") {
    if (!part) throw new OpError("Its tag hasn't that part");
    p.words = { ...p.words, [s.place]: { ...(p.words[s.place] ?? {}), [part.text.toUpperCase()]: piece.text } };
    p.segs = p.segs.map((x, i) => (i === seg ? { place: s.place, by: "meaning" as const } : x));
  } else if (to === "value" && s.by === "meaning") p.segs = p.segs.map((x, i) => (i === seg ? { place: s.place, by: "value" as const } : x));
  p.segs = joinWords(p.segs);
  if (!p.segs.some((x) => !("t" in x))) dropReview(project, key);
}
/**
 * What *Save* takes from a pattern's editor, *Edit the pattern* or a reading to review (the board's `save` handler):
 * **its words between its parts, by their place in it, its words alone** (v0.9 E626, as on the board, 10:20: the spaces
 * round them are implied, put back as they were; emptied, one space is left where there was one, so the parts either
 * side stay apart); and **a code's words, by its part and code** (`place|CODE`), every part read by its meaning a code
 * with its words (v0.9 E610, as on the board, 09:44: its family's first part too, *FCU* reading *Fan Coil Unit*).
 */
export interface PatternEdits {
  text?: Record<number, string>;
  codes?: Record<string, string>;
  /**
   * A part's other codes set up front (v0.9 E621, as on the board): new codes with their words, and the codes found on
   * its tags given theirs; codes taken off by their ✕ (`place|CODE`). A code's words emptied takes it off too, but one on
   * the tag that taught it (its description says it) and its family's.
   */
  add?: { place: string; code: string; words: string }[];
  drop?: string[];
}
/** Words typed for a pattern's piece, the spaces it had round them put back (v0.9 E626). */
function spacedAs(was: string, words: string): string {
  const lead = /^\s*/.exec(was)![0];
  const trail = /\s*$/.exec(was)![0];
  const core = words.trim();
  return core ? lead + core + trail : lead || trail ? " " : "";
}
/**
 * A pattern saved (v0.9 E623): a pattern to review set as its shape's, or the shape's pattern edited (v0.9 E610), its
 * editor's changes with it; **the plant it was taught by rewritten as it makes it**, so it teaches: always once a reading
 * is saved, and on an edit where it read so before (the board's: an edit had left the teacher's words behind); every
 * description that follows its shape worked out again, and, once a reading's saved, **every plant of its shape with no
 * description inferred from it** (v0.9 E622). One undo (the caller's).
 */
export function savePattern(project: Project, key: string, edits: PatternEdits = {}): void {
  const reviewing = !!project.tagReview?.[key];
  if (reviewing) reviewSet(project, key);
  const pat = patternFor(project, key);
  const d = pat.from ? project.plant.find((x) => x.id === pat.from) : undefined;
  const driving = !!d && !d.descByTag && !!d.description && shapeKey(d.tag) === key && (reviewing || d.description === workOut(pat, d.tag).text);
  const own = new Set((d ? (tagParts(d.tag) ?? []) : []).map((x) => `${x.place}|${x.text.toUpperCase()}`));
  const give = (place: string, code: string, words: string) => (pat.words = { ...pat.words, [place]: { ...(pat.words[place] ?? {}), [code.toUpperCase()]: words.trim() } });
  for (const x of edits.add ?? []) if (x.code.trim() && x.words.trim()) give(x.place, x.code.trim(), x.words);
  const drop = new Set(edits.drop ?? []);
  for (const [k, w] of Object.entries(edits.codes ?? {})) {
    const [place, code] = k.split("|") as [string, string];
    if (w.trim()) give(place, code, w);
    else if (place !== "f0" && !own.has(k)) drop.add(k);
  }
  for (const k of drop) {
    const [place, code] = k.split("|") as [string, string];
    if (place === "f0" || own.has(k) || !pat.words[place]?.[code]) continue;
    const { [code]: _gone, ...rest } = pat.words[place]!;
    pat.words = { ...pat.words, [place]: rest };
  }
  pat.segs = pat.segs.map((s, i) => ("t" in s && edits.text?.[i] !== undefined ? { t: spacedAs(s.t, edits.text[i]!) } : s));
  if (driving) d.description = workOut(pat, d.tag).text;
  refollow(project, key);
  if (reviewing) inferEmpty(project, key);
}

/**
 * Every plant of a shape with no description inferred from its pattern, once it has one (v0.9 E622, as on the board): a
 * plant added before its pattern no longer waits for *Fill them*; one whose tag falls outside it stays empty (E630).
 */
export function inferEmpty(project: Project, key: string): void {
  for (const x of project.plant)
    if (!x.module && !x.description && shapeKey(x.tag) === key) {
      x.descByTag = "worked";
      followTag(project, x);
    }
}

/** The plant whose description taught its pattern, and still reads as it makes it: its one teacher (v0.9 E620). */
export function teaches(project: Project, item: PlantItem): boolean {
  const pat = patternOf(project, item.tag);
  return !!pat && pat.from === item.id && !item.descByTag && !!item.description && workOut(pat, item.tag).text === item.description;
}

/**
 * What a plant's description is (v0.9 E620, as on the board's list, 09:47 to 11:39): *to review* where a pattern's read
 * from it and not yet saved (E623); *teaches* where its words taught its pattern and read as it makes them; *inferred*
 * where it follows its pattern (`worked` in the file, the board's word in place of *worked out*); *manual* where it's
 * typed apart from it, its own; *none* with no description.
 */
export type DescState = "to review" | "teaches" | "inferred" | "manual" | "none";
export function descState(project: Project, item: PlantItem): DescState {
  if (reviewOf(project, item)) return "to review";
  if (teaches(project, item)) return "teaches";
  if (!item.description) return "none";
  return item.descByTag ? "inferred" : "manual";
}

/**
 * What an inferred description still lacks (v0.9 E614, as on the board, 10:46 to 10:50): only a code to answer, a line
 * each (*S is new here: to answer*); it isn't set till they're answered. A part its tag hasn't is its tag's shape, not
 * something to set: it reads whole without it.
 */
export function descGaps(project: Project, item: PlantItem): string[] {
  const pat = item.descByTag ? patternOf(project, item.tag) : undefined;
  if (!pat) return [];
  return workOut(pat, item.tag).gaps.filter((g) => g.gap === "new").map((g) => `${g.code} is new here: to answer`);
}

/** A shape's pattern forgotten (v0.9 E620, as on the board): every description that followed it keeps its words, its own. */
export function forgetPattern(project: Project, key: string): void {
  patternFor(project, key);
  const { [key]: _gone, ...rest } = project.tagPatterns!;
  project.tagPatterns = rest;
  for (const x of project.plant) if (x.descByTag && shapeKey(x.tag) === key) delete x.descByTag;
}

/**
 * An inferred description made manual (v0.9 E629, as on the board): its words, as they read, its own; its pattern leaves
 * them alone. One undo (the caller's).
 */
export function makeManual(project: Project, id: string): void {
  const it = plantById(project, id);
  if (!it.descByTag) throw new OpError(`${it.tag}'s description is manual already`);
  delete it.descByTag;
}
/**
 * A manual description following its pattern again (v0.9 E629): its words inferred from it, in place of its own; never
 * where its tag falls outside it (E630), nor on the plant that teaches it.
 */
export function followAgain(project: Project, id: string): void {
  const it = plantById(project, id);
  const pat = patternOf(project, it.tag);
  if (!pat) throw new OpError(`${it.tag}'s shape has no pattern to follow`);
  if (!fits(pat, it.tag)) throw new OpError(`${it.tag} falls outside its pattern`);
  if (teaches(project, it)) throw new OpError(`${it.tag} teaches its pattern: its words stay as they read`);
  it.descByTag = "worked";
  followTag(project, it);
}
/**
 * The manual ones among those given following their patterns again at once (v0.9 E629, 12:01: the plant grid's
 * right-click on a selection), each where its layout has a pattern its tag fits, the plants that teach left as they
 * are; counting those that follow. One undo (the caller's).
 */
export function followAgainAll(project: Project, ids: string[]): number {
  let n = 0;
  for (const it of project.plant) {
    if (!ids.includes(it.id) || it.module || it.descByTag || !it.description) continue;
    const pat = patternOf(project, it.tag);
    if (!pat || pat.from === it.id || !fits(pat, it.tag)) continue;
    it.descByTag = "worked";
    followTag(project, it);
    if (it.descByTag) n++;
  }
  return n;
}

/** A new code answered (*Read S as South from now on*): known at its place from then on, every description following. */
export function teachWord(project: Project, key: string, place: string, code: string, words: string): void {
  const w = words.trim();
  if (!w) throw new OpError(`Type what ${code} reads as`);
  const p = patternFor(project, key);
  p.words = { ...p.words, [place]: { ...(p.words[place] ?? {}), [code.toUpperCase()]: w } };
  refollow(project, key);
}

/** A pattern's neighbouring words joined, after a link switched. */
function joinWords(segs: DescSeg[]): DescSeg[] {
  return segs.reduce<DescSeg[]>((a, x) => {
    const last = a[a.length - 1];
    if (last && "t" in last && "t" in x) a[a.length - 1] = { t: last.t + x.t };
    else a.push(x);
    return a;
  }, []);
}

/**
 * A link switched (board 5: *By its value*, *By its meaning*, *Unlink*), read on a plant's tag: to its meaning, the part's
 * text now is its words; to its value, its words are dropped from the pattern; unlinked, it's the words it reads as now.
 */
export function relink(project: Project, plantId: string, seg: number, to: "value" | "meaning" | "unlink"): void {
  const it = plantById(project, plantId);
  const key = shapeKey(it.tag);
  if (!key) throw new OpError("Its tag has no shape");
  const p = patternFor(project, key);
  const s = p.segs[seg];
  if (!s || "t" in s) throw new OpError("That isn't a link");
  const piece = workOut(p, it.tag).pieces[seg]!;
  const part = tagParts(it.tag)?.find((x) => x.place === s.place);
  if (to === "unlink") p.segs = p.segs.map((x, i) => (i === seg ? { t: piece.text.replace(/\?$/, "") } : x));
  else if (to === "meaning" && s.by === "value") {
    if (!part) throw new OpError("Its tag hasn't that part");
    p.words = { ...p.words, [s.place]: { ...(p.words[s.place] ?? {}), [part.text.toUpperCase()]: piece.text } };
    p.segs = p.segs.map((x, i) => (i === seg ? { place: s.place, by: "meaning" as const } : x));
  } else if (to === "value" && s.by === "meaning") p.segs = p.segs.map((x, i) => (i === seg ? { place: s.place, by: "value" as const } : x));
  p.segs = joinWords(p.segs);
  if (!p.segs.some((x) => !("t" in x))) {
    // Nothing linked: no pattern, every description that followed it kept as plain text.
    const { [key]: _gone, ...rest } = project.tagPatterns!;
    project.tagPatterns = rest;
    for (const x of project.plant) if (x.descByTag && shapeKey(x.tag) === key) delete x.descByTag;
    return;
  }
  refollow(project, key);
}

/**
 * The pattern edited (board 5's *Edit the pattern*): its words between the links, and a meaning's words (the shape's own
 * codes', as *Fan coil*), typed afresh; every description following it worked out again, never one typed.
 */
export function editPattern(project: Project, key: string, edits: Record<number, string>, codes: Record<number, string> = {}): void {
  const p = patternFor(project, key);
  p.segs = p.segs.map((s, i) => ("t" in s && edits[i] !== undefined ? { t: edits[i]! } : s));
  for (const [i, words] of Object.entries(codes)) {
    const s = p.segs[Number(i)];
    if (!s || "t" in s || s.by !== "meaning") continue;
    const code = Object.keys(p.words[s.place] ?? {})[0];
    if (code && words.trim()) p.words = { ...p.words, [s.place]: { ...p.words[s.place], [code]: words.trim() } };
  }
  refollow(project, key);
}

/**
 * *Fill them from it?* (18:56): the plant of a shape typed by hand (or with none yet) worked out from its pattern, **never
 * the plant that teaches it** (v0.9 E622: Fill took the teacher too, on the board), and counting those it infers.
 */
export function fillFromPattern(project: Project, key: string): number {
  const pat = patternFor(project, key);
  const them = notFollowing(project, key).filter((it) => it.id !== pat.from);
  for (const it of them) {
    it.descByTag = "worked";
    followTag(project, it);
  }
  // Those outside it (v0.9 E630) don't follow it, and aren't counted.
  return them.filter((it) => it.descByTag).length;
}
