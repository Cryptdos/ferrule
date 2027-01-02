/**
 * What's offered as a short code is typed (v0.9 E954, 2 Jan 2027, 07:11: "these short codes are amazingly useful and should
 * probably be expanded to contain a lot more - along with an update to their UI"): from its `{` on, in any box that takes one.
 *
 * With nothing after it, the last few used and the kinds. A kind picked types `{supply:` and its things are offered; one of
 * those, what can be asked of it; that, and the code's whole. Or any words of it, in any order, find it in one go: *ups col*.
 * What's in the box is where it's got to, so it's typed, picked and corrected the one way.
 */
import { codeGroups, type CodeGroup, type CodeThing } from "./fields";
import type { Project } from "./model";

export interface CodeOffer {
  /** What takes the place of what's typed, from its `{`. */
  text: string;
  /** The code's whole with it; else there's more to pick. */
  whole: boolean;
  name: string;
  says?: string;
  colour?: string;
}
/** As many as are listed: past them, a word more finds it. */
export const OFFERED = 60;

/** The code being typed where the cursor is: from its `{`, closed by nothing yet. */
export function codeAt(text: string, cursor: number): { from: number; typed: string } | undefined {
  const m = /\{([^{}\n]*)$/.exec(text.slice(0, cursor));
  return m ? { from: m.index, typed: m[1]! } : undefined;
}

const wordsOf = (t: string): string[] => t.toLowerCase().split(/[\s.:]+/).filter(Boolean);
const thing = (t: CodeThing): CodeOffer =>
  t.codes.length === 1 ? { text: t.codes[0]!.code, whole: true, name: t.name, ...(t.says ? { says: t.says } : {}) } : { text: `{${t.kind}:${t.ref}.`, whole: false, name: t.name, ...(t.says ? { says: t.says } : {}), ...(t.colour ? { colour: t.colour } : {}) };
const askedOf = (t: CodeThing, words: readonly string[], full: boolean): CodeOffer[] =>
  t.codes.filter((c) => words.every((w) => c.name.toLowerCase().includes(w) || c.code.slice(c.code.lastIndexOf(".") + 1).startsWith(w))).map((c) => ({ text: c.code, whole: true, name: full ? `${t.name} · ${c.name.toLowerCase()}` : c.name, ...(t.colour && c.name === "Colour" ? { colour: t.colour } : {}) }));

/** What's offered for what's typed after a `{`; `past`, the codes used last, the newest first. */
export function codeOffers(project: Project, typed: string, past: readonly string[] = [], groups: readonly CodeGroup[] = codeGroups(project)): CodeOffer[] {
  const [, word, rest = ""] = /^([a-z]+):(.*)$/.exec(typed) ?? [];
  const g = word ? groups.find((x) => x.kind === word) : undefined;
  if (g) {
    const at = rest.toLowerCase();
    const one = g.things.find((t) => t.codes.length > 1 && [t.ref, t.name].some((n) => at.startsWith(`${n.toLowerCase()}.`)));
    if (one) return askedOf(one, wordsOf(at.slice((at.startsWith(`${one.ref.toLowerCase()}.`) ? one.ref : one.name).length + 1)), false);
    const q = wordsOf(rest);
    return ranked(g.things.filter((t) => t.kind && q.every((w) => `${t.name} ${t.says ?? ""}`.toLowerCase().includes(w))).map((t) => [thing(t), t]), q);
  }
  const all = groups.flatMap((x) => x.things.map((t) => ({ t, group: x.group })));
  const q = wordsOf(typed);
  if (!q.length) {
    const named = new Map(all.flatMap(({ t }) => t.codes.map((c) => [c.code.toLowerCase(), t.codes.length > 1 ? `${t.name} · ${c.name.toLowerCase()}` : t.name] as const)));
    return [
      ...past.flatMap((code) => (named.has(code.toLowerCase()) ? [{ text: code, whole: true, name: named.get(code.toLowerCase())! }] : [])),
      ...groups.map((x): CodeOffer => ({ text: `{${x.kind}:`, whole: false, name: x.group, says: firstFew(x.things) })),
    ];
  }
  const found = all.flatMap(({ t, group }): Found[] => {
    const hay = `${group} ${t.name} ${t.says ?? ""}`.toLowerCase();
    const left = q.filter((w) => !hay.includes(w));
    return (!left.length ? [thing(t)] : left.length < q.length && t.codes.length > 1 ? askedOf(t, left, true) : []).map((o) => [o, t]);
  });
  return ranked(found, q);
}

type Found = [CodeOffer, CodeThing];
/**
 * The likeliest first: those with the most of what's typed as it's typed, its words together (*lift 4* is LIFT 4's before
 * P4-19's LIFT 1), then those whose name starts with it, then those with a word that does; each as they're listed.
 */
function ranked(found: Found[], q: readonly string[]): CodeOffer[] {
  const rank = ([, t]: Found): number => {
    const [name, hay] = [t.name.toLowerCase(), `${t.name} ${t.says ?? ""}`.toLowerCase()];
    const together = q.filter((w, i) => i && hay.includes(`${q[i - 1]} ${w}`)).length;
    return (!q.length || name.startsWith(q[0]!) ? 0 : name.split(/[\s-]+/).some((w) => w.startsWith(q[0]!)) ? 1 : 2) - 3 * together;
  };
  return found.map((f, i) => [f[0], rank(f), i] as const).sort((a, b) => a[1] - b[1] || a[2] - b[2]).slice(0, OFFERED).map(([o]) => o);
}
const firstFew = (things: readonly CodeThing[]): string => `${things.slice(0, 2).map((t) => t.name).join(", ")}${things.length > 2 ? ` and ${things.length - 2} more` : ""}`;
