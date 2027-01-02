/**
 * IO points (controller.md §3, §4): a device's pins grouped into signals,
 * each with a form. Shared by the plant editor, the plant view, the
 * simulator, checks and the MCP tools.
 */
import { OTHER_WAY, isCommand, lowVoltageOf } from "./iotype";
import { isBlankKey, isPortKey, isWholeNumber, terminalLabel } from "./terminals";
import { ANALOGUE_FORMS, INPUT_FORMS, OUTPUT_FORMS, POINT_FORMS, POINT_ROLES, DRAWN_ONLY, VOLTAGE_FORMS, type Condition, type Element, type IoPoint, type PinInfo, type PinRole, type PlantItem, type PointForm, type Project, plantLabel, type PortKind } from "./model";
import { displayTag } from "./tags";
import { resolveFields } from "./fields";
import { masterOf } from "./xref";
import { contactKind } from "./symbols";
import { columnOf } from "./geometry";
import { pointLabel, viewsOf } from "./modules";
import { isMains, pointVoltage } from "./voltage";

/** The simulator's (and expectations') id for a point: shared by every view of its device. */
export function pointRef(plantId: string, point: string): string {
  return `plant:${plantId}:${point}`;
}

/** The device and point a point ref names, if it is one. */
export function parsePointRef(ref: string): { plant: string; point: string } | null {
  const m = /^plant:([^:]+):(.+)$/.exec(ref);
  return m ? { plant: m[1]!, point: m[2]! } : null;
}

export const isInputForm = (f: PointForm) => INPUT_FORMS.includes(f);
export const isOutputForm = (f: PointForm) => OUTPUT_FORMS.includes(f);
/** A power input, output or in/out (v0.8 E174): Line against Neutral, or +V against 0V. */
export const isPowerForm = (f: PointForm) => f === "supply-in" || f === "supply-out" || f === "supply-io";
export const isAnalogueForm = (f: PointForm) => ANALOGUE_FORMS.includes(f);
export const formLabel = (f: PointForm) => POINT_FORMS.find((x) => x.value === f)?.label ?? f;
/** A point's type with its article (v0.9 E471): *a DI*, *a DO*, *a UIO*, *a PWR*, *a COMMS*, but *an AI* and *an AO*, as said. */
export const aType = (type: string) => `${/^[AEIO]/.test(type) ? "an" : "a"} ${type}`;

/** *a* or *an* before a word (v0.9 E340: *an analogue output*, not *a analogue*). */
export const aOrAn = (word: string): string => `${/^[aeiou]/i.test(word) ? "an" : "a"} ${word}`;

/**
 * A role as it's written in the one line and the import's *Terminals* column (v0.9 E340): one word, any case, after
 * its terminal and `=` (`Sig=Signal`), so nothing's guessed (v0.6 E27 stands).
 */
export const ROLE_WORDS: Record<PinRole, string> = { signal: "Signal", return: "Return", common: "Common", no: "NO", nc: "NC", input: "Input", line: "Line", neutral: "Neutral", earth: "Earth", fe: "FE", "+v": "+V", "0v": "0V", in: "In", out: "Out" };
export const ROLE_WORD_LIST = "Signal, Return, Common, NO, NC, Input, Line, Neutral, Earth, FE, +V, 0V, In or Out";
/** A role word read (any case), or none where it isn't one. */
export function roleOfWord(word: string): PinRole | undefined {
  const t = word.trim().toLowerCase();
  return (Object.keys(ROLE_WORDS) as PinRole[]).find((r) => r === t);
}
/** The words a form's roles are written with, *Signal or Return*. */
function roleWordsFor(form: PointForm): string {
  // *FE* is offered on almost every point (v0.9 E611) but is never the fix for a role that doesn't suit: named only where
  // it's all the form has (a comms port's screen).
  const own = POINT_ROLES[form].filter((r) => r.role !== "fe");
  const w = (own.length ? own : POINT_ROLES[form]).map((r) => ROLE_WORDS[r.role]);
  return w.length < 2 ? (w[0] ?? "") : `${w.slice(0, -1).join(", ")} or ${w[w.length - 1]}`;
}
/**
 * A point with these roles (E797, ruled 30 Dec 2026, 19:49). A digital output's *Signal* is *Relay* alone, so its terminals
 * say which way it is: *Input* and *Common*, volt-free; *Signal* and *Return*, a voltage. Its form follows them, and its
 * other terminals' roles go with it. `by`: the role just set, where one is; else the first of them that says.
 */
export function withRoles(p: IoPoint, roles: Record<string, PinRole>, by?: PinRole): IoPoint {
  const { roles: _was, ...rest } = p;
  let form = p.form;
  let own = roles;
  if (isCommand(form)) {
    const says = [by, ...Object.values(roles)].find((r) => r && OTHER_WAY[r]);
    if (says) form = says === "input" || says === "common" ? "dry-in" : "powered-in";
    own = Object.fromEntries(Object.entries(roles).map(([t, r]) => [t, POINT_ROLES[form].some((x) => x.role === r) ? r : (OTHER_WAY[r] ?? r)]));
  }
  return { ...rest, form, ...(Object.keys(own).length ? { roles: own } : {}) };
}
/**
 * Why a role doesn't suit a form (v0.9 E340), with the fix: *NO doesn't suit an analogue output: use Signal or Return*;
 * nothing where it does.
 */
export function roleMisfit(role: PinRole, form: PointForm): string | undefined {
  if (POINT_ROLES[form].some((r) => r.role === role) || (isCommand(form) && OTHER_WAY[role])) return undefined;
  const words = isCommand(form) ? "Input and Common, or Signal and Return" : roleWordsFor(form);
  return `${ROLE_WORDS[role]} doesn't suit ${aOrAn(formLabel(form).toLowerCase())}: ${words ? `use ${words}` : "it has no roles"}`;
}
/**
 * A point's terminals as written (v0.9 E340): `Sig=Signal Ret=Return`, each terminal's id (else its number) and its
 * role, where it has one. The import's *Terminals* column, and its run in the one line.
 */
export function termsText(item: Pick<PlantItem, "pins">, p: IoPoint): string {
  return p.pins.map((t) => `${shownPin(item, t, p.form === "comms")}${p.roles?.[t] ? `=${ROLE_WORDS[p.roles[t]!]}` : ""}`).join(" ");
}
/** A terminal as the one line shows it: its id, else its number (a port's `~` kept, but on a comms point whose name says what port it is). */
function shownPin(item: Pick<PlantItem, "pins">, t: string, comms = false): string {
  if (!isPortKey(t) || isBlankKey(t)) return item.pins?.[t]?.id?.trim() || t;
  const name = t.slice(1);
  return comms && item.pins?.[t]?.shownAs && portNamed(name) === item.pins[t]!.shownAs ? name : t;
}
/** The port a name says it is (ruled 30 Dec 2026, 12:44): *ETH2* an Ethernet one, *USB-C* that; none for any other name. */
export function portNamed(name: string): PortKind | undefined {
  const n = name.trim().toLowerCase();
  if (/^(eth|ethernet|rj45|lan)[ -]?\d*$/.test(n)) return "ethernet";
  const usb = /^usb[ -]?(a|b|c|micro[ -]?b)(?:[ -]?\d+)?$/.exec(n)?.[1];
  return usb ? (`usb-${usb.startsWith("micro") ? "micro-b" : usb}` as PortKind) : undefined;
}

/** A terminal key as printed: a port kept under its name without its `~`. */
export function printedPin(pin: string, point?: string): string {
  // A port with no number (v0.6 E48) is kept under its name: `~ETHERNET1` prints ETHERNET1.
  // No terminal is kept apart by its point any more (v0.7 E4): every one has a number of its own.
  void point;
  // A terminal with no number (`~#1`, v0.8 E31) prints none.
  return pin.startsWith("~#") ? "" : pin.startsWith("~") ? pin.slice(1) : pin;
}

const bare = (pin: string) => pin.split(".").pop()!.toUpperCase();

/**
 * A form guessed from a point's name and pins, for quick entry: C/NO/NC is a
 * contact; L/N/E or +V/-V a supply in; a pair named like a command (ENABLE,
 * START, RUN…) a powered input; any other pair a contact (volt-free, as
 * RUNNING, FAULT, PROVEN usually are). Changed in the pins table as needed.
 */
function guessForm(name: string, pins: string[], roles: PinRole[] = []): PointForm {
  const byName = guessByName(name, pins);
  // Roles written in the line (v0.9 E340) weigh in: the guess where it has them all, else the first form that has.
  if (!roles.length || roles.every((r) => POINT_ROLES[byName].some((x) => x.role === r))) return byName;
  const order: PointForm[] = ["contact", "dry-in", "analogue-out", "powered-out", "powered-in", "analogue-in", "supply-in", "supply-out", "through"];
  return order.find((f) => roles.every((r) => POINT_ROLES[f].some((x) => x.role === r))) ?? byName;
}
function guessByName(name: string, pins: string[]): PointForm {
  const names = pins.map(bare);
  if (names.some((t) => t === "C" || t === "COM") && names.some((t) => t === "NO" || t === "NC")) return "contact";
  if (names.some((t) => t === "L" || t === "+V" || t === "L1") && names.some((t) => t === "N" || t === "-V" || t === "0V")) return "supply-in";
  if (/^RUN$|ENABLE|START|RUN\s*(CMD|COMMAND)|COMMAND|CMD|INPUT|ON\/OFF|DEMAND|CALL|STOP/i.test(name)) return "powered-in";
  if (/0-10\s*V|4-20\s*MA|ANALOGUE|SPEED|SIGNAL/i.test(name)) return "analogue-in";
  if (/RS485|MODBUS|BACNET|COMMS|BUS\b/i.test(name)) return "comms";
  return "contact";
}

/** The pin of a point with a role, if any (v0.6 E27): roles are set by hand, never guessed. */
export function pinWithRole(p: IoPoint, ...roles: PinRole[]): string | undefined {
  return p.pins.find((t) => roles.includes(p.roles?.[t] as PinRole));
}

/** A *Through* point's two terminals (v0.7 E26), In and Out, when both are set. */
export function throughPins(p: IoPoint): [string, string] | undefined {
  if (p.form !== "through") return undefined;
  const a = pinWithRole(p, "in");
  const b = pinWithRole(p, "out");
  return a && b && a !== b ? [a, b] : undefined;
}

/** A volt-free contact's Common, Normally open and Normally closed pins, by their roles (v0.6 E27). */
export function contactPins(p: IoPoint): { c?: string; no?: string; nc?: string } {
  return { c: pinWithRole(p, "common"), no: pinWithRole(p, "no"), nc: pinWithRole(p, "nc") };
}

/**
 * A point's signal and its return, by their roles (v0.6 E27): Signal (a dry
 * input's Input) against Return (its Common); power, Line against Neutral or
 * +V against 0V. No return pin: `ret` is unset, and the device's plant common
 * stands in (E14) where the form allows.
 */
export function signalPins(p: IoPoint): { sig?: string; ret?: string } {
  if (p.form === "dry-in") return { sig: pinWithRole(p, "input"), ret: pinWithRole(p, "common") };
  if (isPowerForm(p.form)) {
    const line = pinWithRole(p, "line");
    return line ? { sig: line, ret: pinWithRole(p, "neutral") } : { sig: pinWithRole(p, "+v"), ret: pinWithRole(p, "0v") };
  }
  return { sig: pinWithRole(p, "signal"), ret: pinWithRole(p, "return") };
}

/**
 * A point's two sides (v0.9 E927): the terminals its signal's on, and those it comes back on, its plant's common where it has
 * none of its own and its form takes one (E14), as Simulate has them. One left empty isn't said.
 */
export function sidesOf(item: PlantItem, q: IoPoint): { sig: string[]; ret: string[] } {
  if (q.form === "contact") {
    const { c, no, nc } = contactPins(q);
    return { sig: [no, nc].filter((t) => t !== undefined), ret: c === undefined ? [] : [c] };
  }
  const { sig, ret } = signalPins(q);
  const lines = q.form === "supply-out" ? linePins(q) : [];
  const back = ret !== undefined ? [ret] : ["powered-in", "powered-out", "analogue-in", "analogue-out"].includes(q.form) ? plantCommons(item).slice(0, 1) : lines.slice(1);
  return { sig: sig === undefined ? [] : [sig], ret: back };
}
/** Whether a point's terminals say enough to follow what's wired to it: an analogue signal by its signal alone. */
export function saysSides(item: PlantItem, q: IoPoint): boolean {
  const { sig, ret } = sidesOf(item, q);
  return sig.length > 0 && (ret.length > 0 || isAnalogueForm(q.form));
}

/** A supply point's Lines (v0.8 E116): two or more need no return, being their own circuit. */
export function linePins(p: IoPoint): string[] {
  return p.pins.filter((t) => p.roles?.[t] === "line");
}

/** A device's plant commons (v0.6 E14): the terminals ticked as one return for its points with none of their own. */
export function plantCommons(item: PlantItem): string[] {
  return (item.terminals ?? []).filter((t) => item.pins?.[t]?.common);
}

/** The pins of a point that carry it, filled in Simulate while it's on (v0.6 E27): those with a role, Earth and FE aside (drawn only, v0.9 E611). */
export function carryingPins(p: IoPoint): string[] {
  return p.pins.filter((t) => p.roles?.[t] && !DRAWN_ONLY.has(p.roles[t]!));
}

/**
 * What a point is missing to simulate, said under its terminals in its
 * Properties (v0.6 E27): a terminal with no role, or no Signal, Line or +V,
 * or a contact without Common and one of NO or NC. Not in Check.
 */
export function roleProblems(item: PlantItem, p: IoPoint): string[] {
  if (p.form === "comms" || p.form === "none") return [];
  const out: string[] = [];
  const offered = new Set(POINT_ROLES[p.form].map((r) => r.role));
  for (const t of p.pins) {
    const r = p.roles?.[t];
    const name = terminalLabel(item, t);
    if (!r) out.push(`${name} has no role: it does nothing in Simulate`);
    else if (!offered.has(r)) out.push(`${name} has a role a ${formLabel(p.form).toLowerCase()} doesn't have: it does nothing in Simulate`);
  }
  if (p.form === "through") {
    if (!pinWithRole(p, "in") || !pinWithRole(p, "out")) out.push("It needs an In and an Out to carry power through");
  } else if (p.form === "contact") {
    const c = contactPins(p);
    if (!c.c || !(c.no || c.nc)) out.push("It needs a Common, and a Normally open or a Normally closed, to simulate");
  } else {
    const { sig, ret } = signalPins(p);
    const what = p.form === "dry-in" ? "an Input" : isPowerForm(p.form) ? "a Line or a +V" : "a Signal";
    if (!sig) out.push(`It needs ${what} to simulate`);
    // Two or more Lines are their own circuit (v0.8 E116): no return is asked of them.
    else if (!ret && (p.form === "dry-in" || (isPowerForm(p.form) && (p.form === "supply-io" || linePins(p).length < 2)))) out.push(`It needs ${p.form === "dry-in" ? "a Common" : "its return (Neutral or 0V)"} to simulate`);
    // A module's channels return on its linked commons, as they always have: no plant common is asked of it.
    else if (!ret && !item.module && !plantCommons(item).length && (p.form === "powered-in" || p.form === "powered-out" || p.form === "analogue-in" || p.form === "analogue-out")) out.push("It has no Return and its device no plant common: it does nothing in Simulate");
  }
  return out;
}

/** The roles that are a common return (v0.9 E611, ruled 15:11): *Common*, *Return*, *0V* and *Neutral*, shareable. */
export const COMMON_ROLES: ReadonlySet<PinRole> = new Set<PinRole>(["common", "return", "0v", "neutral"]);

/**
 * What a point is, as a common's sharing reads it (v0.9 E611, ruled 15:16, from what it already says, nothing new to set):
 * *mains*, a power point's voltage over 50 V AC or 120 V DC; *elv*, one under them, and an active or driven analogue
 * signal; *measurement*, a reading that goes back to the controller as its own pair (a resistance's, a loop-powered
 * transmitter's); none where it hasn't said yet, or a digital point (E797: its voltage isn't asked), but one whose own is a
 * low one, which it says (v0.9 E952): that's *mains*.
 */
export function shareClass(project: Project, item: PlantItem, q: IoPoint): "mains" | "elv" | "measurement" | undefined {
  if (VOLTAGE_FORMS.has(q.form)) {
    const m = isMains(pointVoltage(project, item, q)?.text);
    return m === undefined ? undefined : m ? "mains" : "elv";
  }
  if (q.form === "analogue-out" && !item.module) {
    if (q.sensor === "passive" || q.sensor === "loop" || q.signal === "Resistance") return "measurement";
    return q.signal ? "elv" : undefined;
  }
  if (q.form === "analogue-in") return q.signal ? "elv" : undefined;
  return lowVoltageOf(q) ? "mains" : undefined;
}

/**
 * The commons a point is offered from its plant's other points (v0.9 E611, ruled 15:11 and 15:16): every terminal another
 * point uses as a common return, with that point and its role there, the designer deciding; but where both points have
 * said what they are, never mains with ELV (a safety line, not a design choice), and never a measurement return with
 * anything but another (it goes back to the controller as its own pair). Signals, inputs, contacts, *Line* and *+V* from
 * another point aren't offered. A module's commons follow its device (`syncModuleCommons`), so it has none here.
 */
export function commonsOffered(project: Project, item: PlantItem, p: IoPoint): Map<string, { point: string; role: PinRole }> {
  const out = new Map<string, { point: string; role: PinRole }>();
  if (item.module) return out;
  const mine = shareClass(project, item, p);
  for (const q of item.points ?? []) {
    if (q.name === p.name) continue;
    const theirs = shareClass(project, item, q);
    if (mine && theirs) {
      if ((mine === "mains") !== (theirs === "mains") && mine !== "measurement" && theirs !== "measurement") continue;
      if ((mine === "measurement") !== (theirs === "measurement")) continue;
    }
    for (const t of q.pins) {
      const r = q.roles?.[t];
      if (r && COMMON_ROLES.has(r) && !out.has(t)) out.set(t, { point: q.name, role: r });
    }
  }
  return out;
}

/**
 * The terminal a name typed on a point means, where another of its plant's points has it already as its common (30 Dec
 * 2026, 12:18): *Y=Signal G0=Return* on *Position* is the G0 *Power* has, shared. Only what may be (`commonsOffered`), and
 * never a volt-free contact's: two relays often each have a *C* of their own, so theirs is offered, never taken.
 */
export function commonNamed(project: Project, item: PlantItem, p: IoPoint, name: string, role?: PinRole): string | undefined {
  if (item.module || p.form === "contact" || (role && !COMMON_ROLES.has(role))) return undefined;
  for (const [t, at] of commonsOffered(project, item, p))
    if ((item.pins?.[t]?.id?.trim() || t).toLowerCase() === name.trim().toLowerCase() && item.points?.find((q) => q.name === at.point)?.form !== "contact") return t;
  return undefined;
}
/** What a common is on a point it's shared with, where it isn't said: its form's own word for one (a *Return*, a *Common*). */
export function commonRole(form: PointForm, there?: PinRole): PinRole | undefined {
  const own = POINT_ROLES[form].map((r) => r.role).filter((r) => COMMON_ROLES.has(r));
  return there && own.includes(there) ? there : own[0];
}
/**
 * Where a terminal new to a point goes in its plant's list, so each point's stay together (30 Dec 2026, 12:18): after the
 * last of the point's own; with none, after the last of the points' before it; else at the end.
 */
export function placeInList(item: Pick<PlantItem, "terminals" | "points">, point: string, terminals: string[] = item.terminals): number {
  const list = item.points ?? [];
  const at = list.findIndex((q) => q.name === point);
  for (let i = at; i >= 0; i--) {
    // One shared is with the first point that has it.
    const own = list[i]!.pins.filter((t) => terminals.includes(t) && !list.slice(0, i).some((q) => q.pins.includes(t)));
    if (own.length) return Math.max(...own.map((t) => terminals.indexOf(t))) + 1;
  }
  return at < 0 ? terminals.length : list.slice(at + 1).some((q) => q.pins.length) ? 0 : terminals.length;
}

/**
 * What a point's *Terminals* step says under its terminals (v0.9 E611, ruled 28 Dec 2026, 13:28): `roleProblems`, a
 * terminal with no role told what to do rather than that it's needed, as the point may not use it: *3 has no role: give
 * it one, or untick it if the point doesn't use it*. A module's terminals aren't ticked in the step, so theirs read as
 * before; so does Properties' list of terminals that do nothing (`deadPins`).
 */
export function roleNotices(item: PlantItem, p: IoPoint): string[] {
  const out = roleProblems(item, p);
  if (item.module) return out;
  return out.map((m) => m.replace(/ has no role: it does nothing in Simulate$/, " has no role: give it one, or untick it if the point doesn't use it"));
}

/**
 * The terminals of a plant or module that do nothing in Simulate (v0.8 E98),
 * each with why, as Properties words it (roleProblems): one with no role, or
 * a role its point's form doesn't have, and every terminal of a point that
 * can't simulate. Not an Earth terminal, nor a Comms point's (not simulated,
 * by design), nor a terminal that's set up. One piece of code for plant and
 * modules alike.
 */
export function deadPins(item: PlantItem): Map<string, string> {
  const out = new Map<string, string>();
  for (const p of item.points ?? []) {
    if (p.form === "comms" || p.form === "none") continue;
    const problems = roleProblems(item, p);
    if (!problems.length) continue;
    const offered = new Set(POINT_ROLES[p.form].map((r) => r.role));
    // What stops the whole point, said after any terminal's own.
    const whole = problems.filter((m) => !p.pins.some((t) => m.startsWith(`${terminalLabel(item, t)} has `)));
    for (const t of p.pins) {
      const r = p.roles?.[t];
      // Drawn only (v0.9 E611): an Earth or an FE terminal does nothing in Simulate by design, and isn't said to.
      if ((r && DRAWN_ONLY.has(r)) || out.has(t)) continue;
      const own = problems.find((m) => m.startsWith(`${terminalLabel(item, t)} has `));
      if (own) out.set(t, own);
      else if (whole.length && (!r || offered.has(r))) out.set(t, whole[0]!);
    }
  }
  return out;
}

/**
 * Quick entry (controller.md §4, v0.7 E4): "Mains: L N E | Enable: 1 2 | R1: COM NO NC".
 * Runs are separated by "|"; a run may start with a point name and a colon.
 * What's typed is a terminal's id, on a number counted on from the highest; a
 * whole number typed is the terminal's number, with no id. A number in two
 * points is one terminal they share; an id in two is a terminal each. Given
 * the device as it is, a terminal typed again by its id keeps its number.
 */
/**
 * The one line's settings (v0.9 E308): square brackets at its end, `[hide numbers]`, kept for settings so they're never
 * read as a terminal. What's left is the line's terminals and points. A setting it doesn't know is left out.
 */
export function quickEntrySettings(spec: string): { body: string; hideNumbers: boolean } {
  let body = spec;
  const words: string[] = [];
  for (let m = /\s*\[([^\]]*)\]\s*$/.exec(body); m; m = /\s*\[([^\]]*)\]\s*$/.exec(body)) {
    words.push(...m[1]!.split(/[,;]/).map((w) => w.trim().toLowerCase().replace(/\s+/g, " ")));
    body = body.slice(0, m.index);
  }
  return { body, hideNumbers: words.includes("hide numbers") };
}

export function parseQuickEntry(spec: string, item?: Pick<PlantItem, "terminals" | "points" | "pins">): { terminals: string[]; points: IoPoint[]; pins: Record<string, PinInfo> } {
  const runs = quickEntrySettings(spec).body.split("|").map((run) => {
    const i = run.indexOf(":");
    const name = i >= 0 ? run.slice(0, i).trim() : "";
    // A terminal and its role (v0.9 E340): `Sig=Signal`; a role word that isn't one is refused, saying why.
    const raw = (i >= 0 ? run.slice(i + 1) : run).split(/[,\s]+/).map((t) => t.trim()).filter(Boolean);
    const roles: (PinRole | undefined)[] = [];
    const toks = raw.map((t) => {
      const eq = t.indexOf("=");
      if (eq < 0) return void roles.push(undefined), t;
      const id = t.slice(0, eq).trim();
      const word = t.slice(eq + 1).trim();
      if (!id) throw new QuickEntryError(`"${t}" has no terminal before its =`);
      const role = roleOfWord(word);
      if (!role) throw new QuickEntryError(`"${word}" isn't a role: ${ROLE_WORD_LIST}`);
      roles.push(role);
      return id;
    });
    return { name, toks, roles, hasRoles: roles.some(Boolean) };
  });
  // Which of the device's terminals a run typed again by id takes: the point's own, then any with that id.
  const pointOf = item ? pointOfPin(item) : new Map<string, string>();
  const claimed = new Set<string>();
  const reuse = (point: string, id: string): string | undefined => {
    const has = (t: string) => !claimed.has(t) && item?.pins?.[t]?.id === id;
    const own = item?.terminals.find((t) => has(t) && pointOf.get(t) === point);
    const any = own ?? item?.terminals.find((t) => has(t) && !pointOf.has(t));
    if (any) claimed.add(any);
    return any;
  };
  const keyed = runs.map((r) => ({ ...r, keys: r.toks.map((t): { key?: string; id?: string } => (isWholeNumber(t) || isPortKey(t) ? { key: t } : { id: t, key: reuse(r.name, t) })) }));
  let next = Math.max(0, ...keyed.flatMap((r) => r.keys.map((k) => (k.key && isWholeNumber(k.key) ? Number(k.key) : 0)))) + 1;
  const terminals: string[] = [];
  const points: IoPoint[] = [];
  const pins: Record<string, PinInfo> = {};
  for (const r of keyed) {
    const mine: string[] = [];
    const idsOf: string[] = [];
    const roles: Record<string, PinRole> = {};
    r.keys.forEach((k, j) => {
      const key = k.key ?? String(next++);
      if (k.id) pins[key] = { ...item?.pins?.[key], id: k.id };
      else if (item?.pins?.[key]) pins[key] = item.pins[key]!;
      if (!terminals.includes(key)) terminals.push(key);
      if (!mine.includes(key)) mine.push(key);
      idsOf.push(k.id ?? key);
      if (r.roles[j]) roles[key] = r.roles[j]!;
    });
    if (!r.name || !mine.length) {
      if (r.hasRoles) throw new QuickEntryError("A role needs a point: put its name and a colon before its terminals");
      continue;
    }
    const p = points.find((x) => x.name === r.name);
    if (p) {
      p.pins.push(...mine.filter((t) => !p.pins.includes(t)));
      if (r.hasRoles) p.roles = { ...p.roles, ...roles };
    } else {
      // Its form: the point's own where it's there; else guessed from the ids (C, NO, NC is a contact; L, N, E a
      // supply) and any roles written (v0.9 E340).
      const form = item?.points?.find((x) => x.name === r.name)?.form ?? guessForm(r.name, idsOf, Object.values(roles));
      points.push({ name: r.name, form, pins: mine, ...(r.hasRoles ? { roles } : {}) });
    }
  }
  // A role that doesn't suit its point's form is refused, saying why (v0.9 E340).
  for (const p of points) {
    for (const role of Object.values(p.roles ?? {})) {
      const why = roleMisfit(role, p.form);
      if (why) throw new QuickEntryError(`${p.name}: ${why}`);
    }
  }
  return { terminals, points, pins };
}

/** The one line refused (v0.9 E340): a role word that isn't one, or one that doesn't suit its point's form. */
export class QuickEntryError extends Error {}

/**
 * The other way: a device's terminals and points as one line, each by its id, else its number (v0.7 E4); ending
 * `[hide numbers]` whenever its box is ticked (v0.9 E308), so a line copied from one fan carries it to the next.
 */
export function formatQuickEntry(item: Pick<PlantItem, "terminals" | "points" | "pins" | "hideNumbers">): string {
  const pointOf = pointOfPin(item);
  const runs: { name: string; terms: string[] }[] = [];
  for (const t of item.terminals) {
    const name = pointOf.get(t) ?? "";
    const last = runs[runs.length - 1];
    // A port with no number (v0.6 E48) keeps its `~`, so the line gives it back; a terminal with no
    // number yet (v0.8 E31) is its id, or its `~#` key where it has none.
    const role = name ? item.points?.find((x) => x.name === name)?.roles?.[t] : undefined;
    // Its role after it (v0.9 E340): `Sig=Signal`, so a line copied from one fan to the next carries them.
    const shown = `${shownPin(item, t)}${role ? `=${ROLE_WORDS[role]}` : ""}`;
    if (last && last.name === name) last.terms.push(shown);
    else runs.push({ name, terms: [shown] });
  }
  const line = runs.map((r) => (r.name ? `${r.name}: ${r.terms.join(" ")}` : r.terms.join(" "))).join(" | ");
  return item.hideNumbers ? `${line} [hide numbers]` : line;
}

/** Pin number → the point it's in. */
export function pointOfPin(item: Pick<PlantItem, "points">): Map<string, string> {
  const out = new Map<string, string>();
  for (const p of item.points ?? []) for (const t of p.pins) if (!out.has(t)) out.set(t, p.name);
  return out;
}

/**
 * The points after a one-line edit: a point the line leaves out keeps everything set on it (v0.9 E292), its terminals
 * gone, as one whose terminals are deleted does.
 */
export function mergePoints(before: IoPoint[], after: IoPoint[]): IoPoint[] {
  const merged = after.map((p) => {
    const old = before.find((x) => x.name === p.name);
    if (!old) return p;
    // Roles written in the line are its (v0.9 E340), a terminal there with no `=` none; a run with none written keeps
    // the roles it had, so a line typed without them takes nothing away.
    const kept = { ...old, pins: p.pins };
    return tidyRoles(p.roles ? withRoles(kept, { ...p.roles }) : kept);
  });
  const left = before.filter((x) => !after.some((p) => p.name === x.name));
  return [...merged, ...left.map((x) => (x.pins.length ? tidyRoles({ ...x, pins: [] }) : x))];
}

/**
 * A point's roles kept to its own pins and to the roles its form offers
 * (v0.6 E27): changing its form keeps the roles the new form also has and
 * clears the rest, to be set again.
 */
export function tidyRoles(p: IoPoint): IoPoint {
  if (!p.roles) return p;
  const offered = new Set(POINT_ROLES[p.form].map((r) => r.role));
  const roles = Object.fromEntries(Object.entries(p.roles).filter(([t, r]) => p.pins.includes(t) && offered.has(r)));
  const out = { ...p };
  if (Object.keys(roles).length) out.roles = roles;
  else delete out.roles;
  return out;
}

/**
 * Points that only mention pins the device has, named once each. A point
 * made with no pins (in Design, design-v0.4 §2) is kept; one whose pins
 * have all gone from the device goes with them.
 */
export function cleanPoints(points: IoPoint[], terminals: string[]): IoPoint[] {
  const have = new Set(terminals);
  const seen = new Set<string>();
  const out: IoPoint[] = [];
  for (const p of points) {
    const name = p.name.trim();
    // A pin may be in several points: a shared common (⊥, C1) is one pin, drawn once.
    const pins = [...new Set(p.pins)].filter((t) => have.has(t));
    // A point whose terminals have all gone stays, with what's set on it (v0.9 E292): only *Delete* in its set-up
    // deletes one. Its roles go with its terminals, as each is a terminal's.
    if (!name || seen.has(name)) continue;
    seen.add(name);
    const q: IoPoint = tidyRoles({ ...p, name, pins });
    if (q.label !== undefined) {
      const l = q.label.trim();
      if (l) q.label = l;
      else delete q.label;
    }
    if (!isOutputForm(q.form)) {
      delete q.follows;
      delete q.join;
      delete q.delay;
    }
    if (q.follows && !q.follows.length) delete q.follows;
    if (!q.follows) {
      delete q.join;
      delete q.delay;
    }
    out.push(q);
  }
  return out;
}

// ---------------------------------------------------------------------------
// Things a condition can name

export interface Thing {
  ref: string;
  /** As people say it: R3-12, SF-01 Running, A3-23:DI2. */
  name: string;
  /** What "on" means for it: energised, closed, lit, on. */
  onWord: string;
  offWord: string;
  /** Sheet it's on (its first view, for a point). */
  page?: number;
  /** Points: its form. */
  form?: PointForm;
  /** How it's picked from a list (v0.8 E172): plant (a point) or a part on the drawing. */
  kind?: "plant" | "part";
  /** Its tag (PSU-01, R3-12), its description or label, and a point's name (24V out). */
  tag?: string;
  desc?: string;
  point?: string;
}

const ELEMENT_WORDS: Record<string, [string, string]> = {
  coil: ["energised", "de-energised"],
  lamp: ["lit", "out"],
  "contact-no": ["closed", "open"],
  "contact-nc": ["closed", "open"],
  "contact-co": ["operated", "released"],
  pushbutton: ["pressed", "released"],
  selector: ["out of 0", "in 0"],
  isolator: ["closed", "open"],
  fuse: ["intact", "blown"],
};

/**
 * A point as it's named wherever it's picked or named (v0.6 E15): its
 * plant's description, the point, then the tag in brackets, *Fan Speed
 * (U1-29)*; with no description, tag first, *U1-30 Speed*. A controller's
 * channel stays `A3-23:DI2`, or before its module has a tag, its place on the rail: *slot 5 IO12* (30 Dec 2026, 13:48).
 */
export function pointName(project: Project, item: PlantItem, point: IoPoint, views?: ReturnType<typeof viewsOf>): string {
  if (item.module) {
    const slot = item.tag ? 0 : (project.controllers ?? []).flatMap((c) => c.slots.map((s, i) => (s.module === item.id ? i + 1 : 0))).find(Boolean);
    return slot ? `slot ${slot} ${point.name}` : pointLabel(project, item, point, views);
  }
  const tag = plantLabel(item);
  const what = item.description.trim();
  return what ? `${what} ${point.name} (${tag})` : `${tag} ${point.name}`;
}

/**
 * What a controller's channel is for (v0.9 E139): the plant's point on it as it's named anywhere, *Supply fan Run
 * (P18-33)*, else the channel's own label; empty where it has neither, and for a plant's point, which says itself.
 */
export function channelSaid(project: Project, item: PlantItem, point: IoPoint): string {
  if (!item.module) return "";
  for (const p of project.plant) {
    if (p.module) continue;
    const on = p.points?.find((q) => q.channel?.module === item.id && q.channel.point === point.name);
    if (on) return pointName(project, p, on);
  }
  return point.label ?? "";
}

/**
 * A part as it's named wherever it's picked or named (v0.6 E15): its label,
 * then its tag in brackets, *Fan Run (R2-25)*; with no label, its tag. A
 * contact shares its coil's tag, and its label.
 */
const blockName = (project: Project, el: Element): string | undefined => {
  if (el.symbol !== "run" && el.symbol !== "sitelan") return undefined;
  const net = project.networks?.find((n) => n.id === (el.symbol === "run" ? String(el.params.run ?? "").split("#")[0] : el.params.net));
  return el.symbol === "run" ? `${net ? `${net.name}'s` : "the"} Networked Devices` : (net?.name ?? "the site's LAN");
};
export function elementName(project: Project, el: Element): string {
  const master = masterOf(project, el)?.el;
  const raw = el.label || master?.label || "";
  const label = raw ? resolveFields(raw, project).replace(/\s+/g, " ").trim() : "";
  const tag = displayTag(el, project) || (blockName(project, el) ?? el.symbol);
  return label ? `${label} (${tag})` : tag;
}

/**
 * Everything a condition or expectation can name, in sheet order: parts first, then points by device. **No two by one name:**
 * a relay's contacts are told from its coil, and from each other, by where they are, *K1 (R10-10) contact 11-5* (E810:
 * the same line three times over in a list said nothing).
 */
export function things(project: Project): Thing[] {
  const out: Thing[] = [];
  const at = new Map<Thing, { said: string; y: number }>();
  for (const pg of project.pages) {
    for (const el of pg.elements) {
      const w = ELEMENT_WORDS[el.symbol === "contact" ? `contact-${contactKind(el)}` : el.symbol];
      if (!w) continue;
      const master = masterOf(project, el)?.el;
      const raw = el.label || master?.label || "";
      const desc = raw ? resolveFields(raw, project).replace(/\s+/g, " ").trim() : "";
      const t: Thing = { ref: el.id, name: elementName(project, el), onWord: w[0], offWord: w[1], page: pg.number, kind: "part", tag: displayTag(el, project) || el.symbol, desc };
      out.push(t);
      if (el.symbol !== "coil") at.set(t, { said: `${el.symbol === "contact" ? "contact " : el.symbol === "isolator" && master ? "poles " : ""}${pg.number}-${columnOf(el.pos[0])}`, y: el.pos[1] });
    }
  }
  const alike = (): Thing[][] => {
    const named = new Map<string, Thing[]>();
    for (const t of out) named.set(t.name, [...(named.get(t.name) ?? []), t]);
    return [...named.values()].filter((same) => same.length > 1);
  };
  const say = (t: Thing, more: string, sep: string) => ((t.name += `${sep}${more}`), (t.point = t.point ? `${t.point}${sep}${more}` : more));
  for (const same of alike()) for (const t of same) if (at.has(t)) say(t, at.get(t)!.said, " ");
  // Two in the one column: which, from the top.
  for (const same of alike()) same.sort((a, b) => (at.get(a)?.y ?? 0) - (at.get(b)?.y ?? 0)).forEach((t, i) => say(t, `${["1st", "2nd", "3rd"][i] ?? `${i + 1}th`} down`, ", "));
  for (const item of project.plant) {
    const views = viewsOf(project, item.id);
    for (const p of item.points ?? []) {
      // An analogue point is on or off as any is (v0.6 E11): its signal there or not. A Through
      // point is never on or off (v0.7 E26): it's a conductor, so nothing follows or expects it.
      if (p.form === "comms" || p.form === "through" || p.form === "none") continue;
      const shown = views.find((v) => String(v.el.params.show ?? "").split(",").includes(p.pins[0] ?? "")) ?? views[0];
      out.push({
        ref: pointRef(item.id, p.name),
        // Fan Running (SF-01); a module's A3-23:DI2, or A3-23:DO5 (4-10) when drawn on a continuation.
        name: pointName(project, item, p, views),
        onWord: "on",
        offWord: "off",
        page: shown?.page.number,
        form: p.form,
        kind: "plant",
        tag: plantLabel(item),
        desc: item.description.trim(),
        point: p.name,
      });
    }
  }
  return out;
}

/** A condition in words: "R3-12 energised". */
function describeCondition(project: Project, c: Condition, list = things(project)): string {
  const t = list.find((x) => x.ref === c.ref);
  if (!t) return `(missing) ${c.on ? "on" : "off"}`;
  return `${t.name} ${c.on ? t.onWord : t.offWord}`;
}

export function describeConditions(project: Project, cs: Condition[], join: "and" | "or" = "and", list = things(project)): string {
  return cs.map((c) => describeCondition(project, c, list)).join(` ${join} `);
}

/**
 * A thing named by tag as people write it ("R3-12", "SF-01 Running",
 * "SF-01:Running", "A3-23:DI2", "A3-23 DI2"), or by its ref or its whole name.
 * Where a point is drawn, "(4-10)", needn't be given. A relay's tag is the
 * relay, not one of its contacts.
 */
export function findThing(project: Project, name: string, list = things(project)): Thing | undefined {
  const key = (s: string) => s.trim().toLowerCase().replace(/\s*\(\d+-\d+\)$/, "").replace(/:/, " ");
  const n = key(name);
  const whole = list.find((t) => t.ref === name) ?? list.find((t) => key(t.name) === n);
  if (whole) return whole;
  // By its tag alone, where it's a label or a description that's said first (v0.9 E870).
  const tagged = list.filter((t) => key(t.kind === "plant" ? `${t.tag} ${t.point ?? ""}` : (t.tag ?? "")) === n && !/ contact \d/.test(t.name));
  return tagged.length === 1 ? tagged[0] : undefined;
}
