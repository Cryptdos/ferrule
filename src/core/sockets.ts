/**
 * A socket outlet (v0.9 E219): what it is is set on the part, and it never has a device. A 13 A one in a panel is one of
 * two standard sizes, by its gangs, with its RCD built in or without; a commando one (E217) is field equipment, single
 * phase or three, with an isolator, an RCD or both built in. What either allows for is on the part too.
 */
import { toNeutral, type Element, type ParamValue, type SupplyType } from "./model";

type SocketEl = Pick<Element, "params">;

export const isSocket = (el: Pick<Element, "symbol"> | undefined): boolean => el?.symbol === "socket";

/** *Type*: *13 A*, to start, or *Commando* (v0.9 E217). */
export const isCommando = (el: SocketEl): boolean => el.params.type === "commando";

/** A commando socket's *Phases*: single, three and neutral, or three alone. A 13 A one is single. */
export type SocketPhases = "1" | "3n" | "3";
export const SOCKET_PHASES: { value: SocketPhases; label: string }[] = [
  { value: "1", label: "Single (L N E)" },
  { value: "3n", label: "Three and neutral (L1 L2 L3 N E)" },
  { value: "3", label: "Three (L1 L2 L3 E)" },
];
export const socketPhases = (el: SocketEl): SocketPhases => (isCommando(el) && (el.params.phases === "3n" || el.params.phases === "3") ? el.params.phases : "1");

/** What's built into it, ahead of its contacts: drawn in its box, and worked in Simulate by a click. */
export type SocketBuilt = "none" | "isolator" | "rcd" | "both";
export const SOCKET_BUILT: { value: SocketBuilt; label: string }[] = [
  { value: "none", label: "None" },
  { value: "isolator", label: "Isolator" },
  { value: "rcd", label: "RCD" },
  { value: "both", label: "Isolator and RCD" },
];
/** A 13 A one has an RCD or nothing; a commando one any of them. */
export const socketBuiltFor = (el: SocketEl) => SOCKET_BUILT.filter((o) => isCommando(el) || o.value === "none" || o.value === "rcd");
/** What a new one starts with: a 13 A one its RCD, as most in a panel have (v0.9 E219, R9's exception); a commando one nothing. */
export const socketBuiltStart = (el: SocketEl): SocketBuilt => (isCommando(el) ? "none" : "rcd");
export const socketBuilt = (el: SocketEl): SocketBuilt => {
  const v = socketBuiltFor(el).find((o) => o.value === el.params.built)?.value;
  return v ?? socketBuiltStart(el);
};
export const hasRcd = (b: SocketBuilt): boolean => b === "rcd" || b === "both";
export const hasIsolator = (b: SocketBuilt): boolean => b === "isolator" || b === "both";

/** One gang or two: two to start. */
export const socketGangs = (el: SocketEl): 1 | 2 => (String(el.params.gangs ?? "2") === "1" ? 1 : 2);

/** Its terminals, left to right, 3 apart, so a three-phase one lines up under a breaker. */
export const socketTerminals = (el: SocketEl): string[] => ({ "1": ["L", "N", "E"], "3n": ["L1", "L2", "L3", "N", "E"], "3": ["L1", "L2", "L3", "E"] })[socketPhases(el)];
/** Its Lines, and its Neutral: what it's a load across. */
export const socketLines = (el: SocketEl): string[] => socketTerminals(el).filter((t) => t.startsWith("L"));
export const socketNeutral = (el: SocketEl): string | undefined => socketTerminals(el).find((t) => t === "N");
/**
 * Which of its terminals a wire is on once its *Phases* change (v0.9 E217): the one of the same name, its one Line and
 * L1 the same; none where that's gone.
 */
export const socketSame = (el: SocketEl, was: string): string | undefined => {
  const now = socketTerminals(el);
  return now.includes(was) ? was : was === "L" && now.includes("L1") ? "L1" : was === "L1" && now.includes("L") ? "L" : undefined;
};

/** A commando one's *Rating*, A. */
export const SOCKET_AMPS = [16, 32, 63] as const;
export const socketAmps = (el: SocketEl): number => (isCommando(el) ? (SOCKET_AMPS.find((a) => a === Number(el.params.amps)) ?? 16) : 13);
/** What it allows for to start, A: its rating. */
export const socketAllowStart = socketAmps;
/** What it allows for, A, on each Line: as typed. */
export const socketAllow = (el: SocketEl): number => (typeof el.params.allow === "number" && el.params.allow > 0 ? el.params.allow : socketAllowStart(el));

/** What it takes: 230 V AC, or 400 V between its lines. */
export const socketTakes = (el: SocketEl): SupplyType => ({ v: socketPhases(el) === "1" ? 230 : 400, ac: true });
/** What it allows for in VA, so each of its Lines carries its amps: to neutral where it has one, else between lines. */
export const socketVa = (el: SocketEl): number => {
  const a = socketAllow(el);
  const ph = socketPhases(el);
  return ph === "1" ? a * 230 : ph === "3n" ? 3 * toNeutral(400) * a : Math.sqrt(3) * 400 * a;
};

/**
 * A 13 A one's plate, mm (v0.9 E219): metal-clad, 86 square for one gang and 146 by 86 for two, with an RCD or without,
 * as makers' sheets have them; only the box's depth varies, 43 to 51, so it's taken as 50.
 */
export const socketSize = (el: SocketEl): { w: number; h: number; d: number } => ({ w: socketGangs(el) === 1 ? 86 : 146, h: 86, d: 50 });

const BUILT_WORDS: Record<SocketBuilt, string[]> = { none: [], isolator: ["with isolator"], rcd: ["with RCD"], both: ["with isolator and RCD"] };
/**
 * It in words: a 13 A one as a bill and the pack's pick list say it, *Socket outlet, 13 A, 2 gang, with RCD*; a commando
 * one by its pins, *Commando socket outlet, 32 A, 3P+N+E, with isolator*.
 */
export const socketWords = (el: SocketEl): string =>
  [
    ...(isCommando(el) ? ["Commando socket outlet", `${socketAmps(el)} A`, { "1": "2P+E", "3n": "3P+N+E", "3": "3P+E" }[socketPhases(el)]] : ["Socket outlet", "13 A", `${socketGangs(el)} gang`]),
    ...BUILT_WORDS[socketBuilt(el)],
  ].join(", ");

/**
 * A socket's settings after a change (v0.9 E219, E217): what it allows for goes with its rating until it's typed, and
 * one given another *Type* starts with that type's *Built in*.
 */
export function socketFollows(before: SocketEl, after: SocketEl, patch: Record<string, ParamValue>): Record<string, ParamValue> {
  const out: Record<string, ParamValue> = {};
  if (isCommando(before) !== isCommando(after) && patch.built === undefined) out.built = socketBuiltStart(after);
  if (patch.allow === undefined && socketAllow(before) === socketAllowStart(before)) out.allow = socketAllowStart(after);
  return out;
}
