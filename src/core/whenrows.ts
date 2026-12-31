/**
 * *When* something is so, as the property grid's rows (E809, ruled 30 Dec 2026, 18:56 and 10:40: every setting on the grid or
 * a property list): one thing or several, each on or off in its own words, joined by *and* or *or*. The one way it's said:
 * what a point follows in Simulate, an expectation, an interlock.
 */
import type { GridOption, GridRow } from "./grid";
import type { Condition } from "./model";
import { pickGroups } from "./picklist";
import type { Thing } from "./points";

/** Everything that can be named, plant first then parts, each by its tag, to find by any of its words. */
export function thingOptions(list: readonly Thing[], none?: string): GridOption[] {
  return [...(none === undefined ? [] : [{ value: "", label: none }]), ...pickGroups([...list]).flatMap((g) => g.lines.map((l) => ({ value: l.ref, label: l.text, group: g.heading })))];
}
/** A thing's two states in its own words: *energised* and *de-energised*, *closed* and *open*, *on* and *off*. */
export const stateOptions = (t: Thing | undefined): GridOption[] => [{ value: "1", label: t?.onWord ?? "on" }, { value: "0", label: t?.offWord ?? "off" }];

export interface WhenWords {
  /** The first thing's label, and what stands in it with nothing picked. */
  label: string;
  none?: string;
  why: string;
  /** How many there can be: two, where it isn't said. */
  most?: number;
  category?: string;
  /** Put before each row's id, where one list has several of these. */
  key?: string;
  /** How they're joined, in its own words: *any of them*, *all of them*. */
  joins?: { and: string; or: string; why: string };
}
export function whenRows(list: readonly Thing[], when: readonly Condition[], join: "and" | "or", o: WhenWords): GridRow[] {
  const most = o.most ?? 2;
  const category = o.category ?? "";
  const key = o.key ?? "";
  const joins = o.joins ?? { and: "and", or: "or", why: "Both of them, or either one" };
  const of = (ref: string) => list.find((t) => t.ref === ref);
  const out: GridRow[] = [];
  const line = (i: number, label: string, none: string | undefined, why: string) => {
    const c = when[i];
    const t = c && of(c.ref);
    out.push({ id: `${key}when${i}`, category, label, value: c?.ref ?? "", ...(c ? { shown: t?.name ?? "(gone)" } : {}), editor: { kind: "pick", from: () => thingOptions(list.filter((x) => x.ref === c?.ref || !when.some((y) => y.ref === x.ref)), none), placeholder: none ?? "Pick it", find: "Find a point or a part…" }, why, ...(c && !t ? { check: { level: "error" as const, why: "It names something that's no longer there" } } : {}) });
    if (c) out.push({ id: `${key}is${i}`, category, label: "Is", value: c.on ? "1" : "0", editor: { kind: "choices", options: stateOptions(t) }, why: "Which way it is when this counts", indent: true });
  };
  line(0, o.label, o.none, o.why);
  if (!when.length || most < 2) return out;
  if (when.length > 1) out.push({ id: `${key}join`, category, label: "And / or", value: join, editor: { kind: "choices", options: [{ value: "and", label: joins.and }, { value: "or", label: joins.or }] }, why: joins.why });
  for (let i = 1; i < when.length; i++) line(i, "Also", "None", "None takes it off");
  if (when.length < most) line(when.length, "And another", "None", "Another thing, joined by and, or by or");
  return out;
}

/** One of those rows changed: the conditions as they'd be; none where the row isn't one of them. */
export function setWhen(when: readonly Condition[], join: "and" | "or", id: string, value: string, key = ""): { when: Condition[]; join: "and" | "or" } | undefined {
  if (!id.startsWith(key)) return undefined;
  const at = id.slice(key.length);
  const next = when.map((c) => ({ ...c }));
  if (at === "join") return { when: next, join: value === "or" ? "or" : "and" };
  const m = /^(when|is)(\d)$/.exec(at);
  if (!m) return undefined;
  const i = Number(m[2]);
  if (m[1] === "is") {
    if (next[i]) next[i]!.on = value === "1";
  } else if (!value) next.splice(i, 1);
  else next[i] = { ref: value, on: next[i]?.on ?? true };
  return { when: next, join };
}
