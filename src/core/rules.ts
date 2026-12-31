/**
 * An expectation as one line (E810, ruled 30 Dec 2026, 18:56: "let's take a quick look at the 'expectations' UI and update
 * it"): **what** it's about, what it **should be** or is **never**, and **when**. *Never both* is the same line as any other:
 * *K1 never closed when K2 is closed*.
 */
import type { GridRow } from "./grid";
import type { Condition, Expectation, Project } from "./model";
import { setExpectation } from "./ops";
import { isInputForm, type Thing } from "./points";
import { setWhen, thingOptions, whenRows } from "./whenrows";

export interface Rule {
  id: string;
  /** What it's about, by its ref; "" while it isn't picked. */
  of: string;
  never: boolean;
  on: boolean;
  when: Condition[];
  join: "and" | "or";
  note: string;
  /** Made by this interlock: read here, changed there. */
  interlock?: string;
}

export function ruleOf(e: Expectation): Rule {
  const rest = { id: e.id, join: e.join ?? ("and" as const), note: e.note ?? "", ...(e.interlock ? { interlock: e.interlock } : {}) };
  if (e.kind === "should") return { ...rest, of: e.point ?? "", never: false, on: e.on !== false, when: e.when };
  const [a, ...when] = e.when;
  return { ...rest, of: a?.ref ?? "", never: true, on: a?.on !== false, when };
}
/** Whether it can be saved: it says what, and when. */
export const ruleWhole = (r: Rule): boolean => !!r.of && r.when.length > 0;
/** How many things *when* can name: two, but one for a *never*, which names what it's about beside it. */
export const mostWhen = (r: Pick<Rule, "never">): number => (r.never ? 1 : 2);

/** An expectation put in as its line says, or changed: its id. One about nothing that can be told what to be is a *never*. */
export function putRule(project: Project, r: Rule, list: readonly Thing[]): string {
  const never = r.never || !canShould(list.find((t) => t.ref === r.of));
  const id = r.id.startsWith("new:") ? {} : { id: r.id };
  const note = r.note.trim() ? { note: r.note.trim() } : {};
  return setExpectation(project, never ? { ...id, ...note, kind: "never", when: [{ ref: r.of, on: r.on }, ...r.when.slice(0, 1)], join: r.join } : { ...id, ...note, kind: "should", point: r.of, on: r.on, when: r.when.slice(0, 2), join: r.join });
}

/** *Should be* is for an input: what the panel tells a plant or a controller, which Simulate can see come right. */
export const canShould = (t: Thing | undefined): boolean => !!t?.form && isInputForm(t.form);
export interface RuleWord {
  value: string;
  label: string;
}
/** What a thing can be said to be, in its own words: *should be on*, *never energised*. */
export function ruleWords(t: Thing | undefined): RuleWord[] {
  const [on, off] = [t?.onWord ?? "on", t?.offWord ?? "off"];
  return [...(canShould(t) ? [{ value: "should1", label: `should be ${on}` }, { value: "should0", label: `should be ${off}` }] : []), { value: "never1", label: `never ${on}` }, { value: "never0", label: `never ${off}` }];
}
export const ruleWord = (r: Pick<Rule, "never" | "on">): string => `${r.never ? "never" : "should"}${r.on ? 1 : 0}`;
/** One of those, picked or typed: *never*, *off*, *should be energised*. */
export function readRuleWord(t: Thing | undefined, typed: string): Pick<Rule, "never" | "on"> | undefined {
  const words = ruleWords(t);
  const s = typed.trim().toLowerCase();
  const w = words.find((x) => x.value === typed || x.label.toLowerCase() === s) ?? words.find((x) => x.label.toLowerCase().startsWith(s)) ?? words.find((x) => x.label.toLowerCase().includes(s));
  return s && w ? { never: w.value.startsWith("never"), on: w.value.endsWith("1") } : undefined;
}
/** The line as it reads: *SF-01 Enable should be on when R3-12 is energised and FS-01 Flow is on*. */
export function ruleSaid(r: Rule, list: readonly Thing[], short = false): string {
  const of = (ref: string) => list.find((t) => t.ref === ref);
  const t = of(r.of);
  const word = ruleWords(t).find((w) => w.value === ruleWord(r))?.label ?? (r.never ? "never" : "should be");
  const when = r.when.map((c) => { const x = of(c.ref); return `${x?.name ?? "(gone)"} is ${c.on ? (x?.onWord ?? "on") : (x?.offWord ?? "off")}`; }).join(` ${r.join} `);
  return `${short ? "" : `${t?.name ?? (r.of ? "(gone)" : "…")} `}${word}${when ? ` when ${when}` : ""}`;
}
/** A *never* read from the other of its two: *K1 never closed when K2 is closed* is *K2 never closed when K1 is closed*. */
export function facing(r: Rule, ref: string): Rule {
  const at = r.never && r.of !== ref ? r.when.findIndex((c) => c.ref === ref) : -1;
  return at < 0 ? r : { ...r, of: ref, on: r.when[at]!.on, when: r.when.map((c, i) => (i === at ? { ref: r.of, on: r.on } : c)) };
}

/** Where its rows are shown: which it's told from others by, and whether it says what it's about (a point's own don't). */
export interface RuleRowsAt {
  key?: string;
  category?: string;
  about?: boolean;
  /** What Check finds on it, on its first row. */
  says?: { level: "error" | "warning"; says: string[] };
}
/** One expectation as the property grid's rows: what it's about, what it should be or never is, when, and why. */
export function ruleRows(r: Rule, list: readonly Thing[], { key = "", category = "", about = false, says }: RuleRowsAt = {}): GridRow[] {
  const t = list.find((x) => x.ref === r.of);
  const check = says ? { check: { level: says.level, why: says.says.join(". ") } } : {};
  const rows: GridRow[] = [
    ...(about ? [{ id: `${key}of`, category, label: "What", value: r.of, ...(r.of ? { shown: t?.name ?? "(gone)" } : {}), editor: { kind: "pick" as const, from: () => thingOptions(list), placeholder: "Pick it", find: "Find a point or a part…" }, why: "What it's about: a plant's point, a controller's channel, or a part on the drawing" }] : []),
    { id: `${key}word`, category, label: "Should be", value: ruleWord(r), editor: { kind: "select", options: ruleWords(t).map((w) => ({ value: w.value, label: w.label })) }, why: canShould(t) ? "Should be: Simulate shows it green when it is, red when it isn't. Never: red if it ever is" : "Never: Simulate shows it red if it ever is. Should be is for an input alone, what the panel tells it" },
    ...whenRows(list.filter((x) => x.ref !== r.of), r.when, r.join, { label: "When", why: "What it depends on: a point, a channel or a part, and what that is", most: mostWhen(r), key, category }),
    { id: `${key}note`, category, label: "Why", value: r.note, editor: { kind: "text", placeholder: "Optional" }, why: "Why it's expected, for whoever reads it next" },
  ];
  Object.assign(rows[0]!, check);
  return r.interlock ? rows.map((x) => ({ ...x, off: "An interlock's: changed on its point" })) : rows;
}
/** One of those rows changed: the expectation as it'd be; none where the row isn't one of its. */
export function setRuleRow(r: Rule, list: readonly Thing[], id: string, value: string, key = ""): Rule | undefined {
  if (!id.startsWith(key)) return undefined;
  const when = setWhen(r.when, r.join, id, value, key);
  if (when) return { ...r, ...when };
  switch (id.slice(key.length)) {
    case "note":
      return { ...r, note: value };
    case "word": {
      const w = readRuleWord(list.find((t) => t.ref === r.of), value);
      return w && { ...r, ...w, when: r.when.slice(0, mostWhen(w)) };
    }
    case "of": {
      if (!value) return undefined;
      const never = r.never || !canShould(list.find((t) => t.ref === value));
      return { ...r, of: value, never, when: r.when.filter((c) => c.ref !== value).slice(0, mostWhen({ never })) };
    }
    default:
      return undefined;
  }
}
