/**
 * A socket outlet (v0.9 E219): what it is is set on the part, and it never has a device. A 13 A one in a panel is one of
 * two standard sizes, by its gangs, with its RCD built in or without; what it allows for is on the part too.
 */
import type { Element, ParamValue, SupplyType } from "./model";

type SocketEl = Pick<Element, "params">;

export const isSocket = (el: Pick<Element, "symbol"> | undefined): boolean => el?.symbol === "socket";

/** What's built into it, ahead of its contacts: drawn in its box, and worked in Simulate by a click. */
export type SocketBuilt = "none" | "rcd";
export const SOCKET_BUILT: { value: SocketBuilt; label: string }[] = [
  { value: "none", label: "None" },
  { value: "rcd", label: "RCD" },
];
/** What a new one starts with: most in a panel have their RCD (v0.9 E219, R9's exception). */
export const socketBuilt = (el: SocketEl): SocketBuilt => (el.params.built === "none" ? "none" : "rcd");

/** One gang or two: two to start. */
export const socketGangs = (el: SocketEl): 1 | 2 => (String(el.params.gangs ?? "2") === "1" ? 1 : 2);

/** Its terminals, left to right, 3 apart. */
export const socketTerminals = (_el: SocketEl): string[] => ["L", "N", "E"];
/** Its Lines, and its Neutral: what it's a load across. */
export const socketLines = (el: SocketEl): string[] => socketTerminals(el).filter((t) => t.startsWith("L"));
export const socketNeutral = (el: SocketEl): string | undefined => socketTerminals(el).find((t) => t === "N");

/** What it allows for to start, A: its rating. */
export const socketAllowStart = (_el: SocketEl): number => 13;
/** What it allows for, A, on each Line: as typed. */
export const socketAllow = (el: SocketEl): number => (typeof el.params.allow === "number" && el.params.allow > 0 ? el.params.allow : socketAllowStart(el));

/** What it takes: 230 V AC. */
export const socketTakes = (_el: SocketEl): SupplyType => ({ v: 230, ac: true });
/** What it allows for in VA, so each of its Lines carries its amps. */
export const socketVa = (el: SocketEl): number => socketAllow(el) * 230;

/**
 * A 13 A one's plate, mm (v0.9 E219): metal-clad, 86 square for one gang and 146 by 86 for two, with an RCD or without,
 * as makers' sheets have them; only the box's depth varies, 43 to 51, so it's taken as 50.
 */
export const socketSize = (el: SocketEl): { w: number; h: number; d: number } => ({ w: socketGangs(el) === 1 ? 86 : 146, h: 86, d: 50 });

/** It in words, as a bill and the pack's pick list say it: *Socket outlet, 13 A, 2 gang, with RCD*. */
export const socketWords = (el: SocketEl): string => ["Socket outlet", "13 A", `${socketGangs(el)} gang`, ...(socketBuilt(el) === "rcd" ? ["with RCD"] : [])].join(", ");

/**
 * A socket's settings after a change (v0.9 E219): what it allows for goes with its rating until it's typed.
 */
export function socketFollows(before: SocketEl, after: SocketEl, patch: Record<string, ParamValue>): Record<string, ParamValue> {
  const out: Record<string, ParamValue> = {};
  if (patch.allow === undefined && socketAllow(before) === socketAllowStart(before) && socketAllowStart(after) !== socketAllow(after)) out.allow = socketAllowStart(after);
  return out;
}
