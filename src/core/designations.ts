/**
 * Ferrule's letters (v0.9 E288, R53; docs/designations.md): one set, Ferrule's, and the only one. Single letters
 * wherever there's one, IEC 81346-2's kept where it still reads well, and two or three where they read better (TX,
 * SKT, ES, a switch worked by a quantity). There's no standard to choose and nothing to override: drawings are read by
 * a huge range of people, few of whom have read the IEC, and the letters are to explain themselves.
 */
import type { Element } from "./model";

export type SymbolKind =
  | "relay"
  | "timer"
  | "contactor"
  | "isolator"
  | "fuse"
  | "breaker"
  | "pushButton"
  | "selector"
  | "lamp"
  | "transformer"
  | "terminal"
  | "socket"
  | "earth"
  | "busbar"
  | "cable"
  /** A switch in the panel worked by a quantity (v0.7 E25). */
  | "sensing";

/**
 * Each kind's letters (v0.9 E288). R and C are Ferrule's, not IEC's (which has R for restricting and C for storing):
 * a resistor or battery symbol, if ever added, takes another. A controller and its modules are A (R16), set apart. A
 * timer is T (v0.9 E442, ruled 25 Dec 2026, 15:37, turning round E288's R): read at a glance, R1-12 a relay, T1-12 a timer.
 */
export const FERRULE_LETTERS: Record<SymbolKind, string> = {
  relay: "R",
  timer: "T",
  contactor: "C",
  isolator: "Q",
  fuse: "F",
  breaker: "F",
  pushButton: "B",
  selector: "S",
  lamp: "P",
  transformer: "TX",
  terminal: "X",
  socket: "SKT",
  earth: "E",
  busbar: "W",
  cable: "W",
  sensing: "S",
};

/** A switch worked by a quantity is lettered by what works it (v0.9 E288): TS, PS, FS, LS, and AS for a position. */
export const OPERATOR_LETTERS: Record<string, string> = { temperature: "TS", pressure: "PS", flow: "FS", level: "LS", position: "AS" };

/**
 * A part's letters, from what it is (v0.9 E288): its kind's, but a push button's by its head (an emergency stop ES, a
 * key that stays where it's turned S) and a switch worked by a quantity by what works it.
 */
export function partLetters(kind: SymbolKind, el: Pick<Element, "symbol" | "params">): string {
  if (kind === "pushButton") {
    const head = el.params.head;
    return head === "estop" ? "ES" : head === "key" ? "S" : FERRULE_LETTERS.pushButton;
  }
  if (kind === "sensing") return OPERATOR_LETTERS[String(el.params.operatedBy ?? "")] ?? FERRULE_LETTERS.sensing;
  return FERRULE_LETTERS[kind];
}

/**
 * A tag from its letters and its place (v0.9 E288): a single letter runs straight on (R1-12), more than one takes a
 * hyphen (TX-12-2, SKT-3-5), as plant's always have, so PS-1-5 never reads as PS1.
 */
export const lettered = (letters: string, address: string): string => (letters.length > 1 ? `${letters}-${address}` : `${letters}${address}`);

/** Whether a tag is its letters and a sheet-column, as Renumber gives it (v0.9 E288): R1-12, TX-12-2, R1-12A. */
export function isLetteredTag(tag: string, letters: string): boolean {
  const sep = letters.length > 1 ? "-" : "";
  return new RegExp(`^${letters}${sep}\\d+-\\d+[A-Z]*$`).test(tag);
}
