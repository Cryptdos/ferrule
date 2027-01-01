/**
 * What the blocks of the *Logic* window say (v0.9 E863): beside each, the contact it's in the line by, and on a card as it's
 * pointed at, the rest (ruled 31 Dec 2026, 18:49, 18:52 and 19:00). Words alone.
 */
import type { Term } from "../core/logic";
import type { Chip } from "../core/logicsaid";
import { plantById } from "../core/elementindex";
import type { Line } from "../core/logic";
import { pushPoles } from "../core/symbols";
import { partTag } from "../core/tags";
import { contactType } from "../core/xref";
import { viewsFor } from "../core/logicwires";
import type { ChainNode } from "./logicchain";
import { nearest, siteOf, type Listed } from "./logicrows";

/** What a block is, on a card by it. */
export interface LogicCard {
  name: string;
  state?: string;
  /** *not*, or *no* where its state's a thing it has. */
  not?: string;
  /** Under its name, one a line: what it is, then where. */
  lines: string[];
  /** The contact it's in this line by, and where that is. */
  by?: string;
  /** While Simulate runs: whether it's so. */
  now?: string;
}

const el = (v: Listed, id: string | undefined) => (id ? v.at.get(id)?.e : undefined);
const tagOf = (v: Listed, id: string): string => { const e = el(v, id); return e ? partTag(e, v.project) : ""; };
/** Whether a button's own contact, or a plant's by its terminals, is NO or NC: of both, the one that's wired. */
export function ownContact(v: Listed, ref: string): string {
  const own = el(v, ref);
  if (own?.symbol === "pushbutton") return pushPoles(own)[0] ? "NC" : "NO";
  const m = /^plant:([^:]+):(.+)$/.exec(ref);
  const item = m ? plantById(v.project, m[1]) : undefined;
  const q = item && !item.module ? item.points?.find((x) => x.name === m![2]) : undefined;
  if (!q) return "";
  const [no, nc] = (["no", "nc"] as const).map((r) => q.pins.find((p) => q.roles?.[p] === r));
  const wired = (pin: string) => v.project.conductors.some((c) => c.terminals.some(([id, x]) => x === pin && el(v, id)?.params.plant === m![1]));
  return no && nc ? (wired(nc) ? "NC" : "NO") : no ? "NO" : nc ? "NC" : "";
}
/** The contact a thing's in a line by, as it's printed, and whether that's NO or NC (ruled 18:52): *R3-11/1 NO*; a plant's own by its terminals. */
export function contactSaid(v: Listed, t: Term): string {
  const e = el(v, t.by[0]);
  if (e?.symbol === "contact" && t.kind !== "switch") return `${partTag(e, v.project)} ${contactType(e)}${t.by.length > 1 ? ` +${t.by.length - 1}` : ""}`;
  return el(v, t.ref)?.symbol === "pushbutton" ? `${tagOf(v, t.ref)} ${ownContact(v, t.ref)}` : ownContact(v, t.ref);
}

const sheetSaid = (v: Listed, id: string | undefined): string => { const p = id ? v.at.get(id)?.page.number : undefined; return p ? `sheet ${p}` : ""; };
const joined = (...parts: (string | undefined)[]) => parts.filter(Boolean).join(" · ");
const drawn = (v: Listed, ref: string, open: string) => sheetSaid(v, nearest(v, viewsFor(v.project, ref).map((x) => x.id), open));

/** A block's card: `in_`, where it is in a line's picture; `so`, whether it's so now, while Simulate runs. */
export function cardOf(v: Listed, t: Term, open: string, in_?: { l: Line; path: string; full?: boolean; plain?: boolean }, so?: boolean): LogicCard {
  const k = v.speak.chip(t);
  const th = v.speak.thing(t.ref);
  const what =
    t.kind === "rail" || t.kind === "switch" ? k.sub
    : th?.desc && !k.main.toLowerCase().includes(th.desc.toLowerCase()) ? th.desc
    : t.kind === "point" && !k.sub.startsWith("BMS") ? ""
    : k.sub;
  const where = t.kind === "rail" ? (in_ ? sheetSaid(v, siteOf(v, in_.l, in_.path, open, in_.full, in_.plain)) : "") : drawn(v, t.ref, open);
  const tag = t.kind === "rail" || t.kind === "switch" || k.main.startsWith(th?.tag ?? "\u0000") ? "" : th?.tag;
  const lines = [t.missing ? "Asked for, and not wired: a contact of it goes here" : "", what === th?.tag ? "" : what, v.speak.timing(t.ref), joined(tag, ownContact(v, t.ref), where)];
  return {
    name: k.main,
    ...(k.state ? { state: k.state } : {}),
    ...(k.not ? { not: k.has ? "no" : "not" } : {}),
    lines: lines.filter((x, i, a) => x && a.indexOf(x) === i),
    ...(el(v, t.by[0])?.symbol === "contact" ? { by: joined(contactSaid(v, t), sheetSaid(v, t.by[0])) } : {}),
    ...(so === undefined || t.missing ? {} : { now: so ? "it's so" : "it isn't" }),
  };
}

const isCoil = (n: ChainNode) => n.out?.kind === "relay" || n.out?.kind === "timer";
/** How a chain's things are said: the cause as it's asked, a relay by its tag, and *out* where it is, what it works by its name. `live`, lit in place of said. */
export function nodeChip(v: Listed, cause: Term, n: ChainNode, live = false): Pick<Chip, "main" | "sub" | "state" | "has" | "not"> {
  if (!n.out) return v.speak.chip({ ...cause, on: n.on });
  const o = v.speak.out(n.out);
  return isCoil(n) ? { main: o.main, sub: live || n.on ? "" : "out", not: false } : { ...o, not: !live && !n.on };
}
/** What's small beside a chain's thing: a cause's contact, whether a relay's out, a lamp's tag, a channel. */
export const nodeSmall = (v: Listed, cause: Term, n: ChainNode, live = false): string => (!n.out ? contactSaid(v, cause) : isCoil(n) ? nodeChip(v, cause, n, live).sub : v.speak.out(n.out).sub.replace(/^Lamp |^BMS (output|input|channel) /, ""));
/** A relay's contact as a chain's wire has it, `/1`, and whether it's NC. */
export function nodeContact(v: Listed, id: string): { name: string; nc: boolean } {
  const e = el(v, id);
  const tag = e ? partTag(e, v.project) : "";
  return { name: /\/\d+$/.exec(tag)?.[0] ?? tag, nc: !!e && contactType(e) === "NC" };
}
export function cardOfNode(v: Listed, cause: Term, n: ChainNode, open: string, is?: (t: Term) => boolean): LogicCard {
  if (!n.out) return cardOf(v, { ...cause, on: n.on }, open, undefined, is?.({ ...cause, on: n.on }));
  const o = v.speak.out(n.out);
  const c = n.contact ? nodeContact(v, n.contact) : undefined;
  return {
    name: o.main,
    ...(isCoil(n) ? { state: n.on ? "in" : "out" } : n.on ? {} : n.out.kind === "lamp" ? { not: "not", state: "lit" } : { not: "not", state: "on" }),
    lines: [o.sub, v.speak.timing(n.id), drawn(v, n.id, open)].filter(Boolean),
    ...(c ? { by: `${tagOf(v, n.contact!)} ${c.nc ? "NC: it opens as the relay goes in" : "NO: it closes as the relay goes in"}` } : {}),
  };
}
