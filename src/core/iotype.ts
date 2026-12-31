/**
 * A point's *IO type* (v0.9 E319, N3): what it is to the controller, as a points schedule's column says it, the trade's
 * code first and a plain line under it (P11): AI, DI, DO, AO, and *Power* and *Comms*. Then its ***Signal*** (E797, ruled
 * 30 Dec 2026, 19:49: *What kind* under a better name, and the list of ranges and curves that was *Signal* gone): how it's
 * carried between the two. From them Ferrule works out the point's form, which is never picked. A plant wired only to the
 * panel's relays fits as well, the panel being what it's to. The forms' names stay as R40 has them; only how they're
 * reached changed.
 */
import { POINT_FORMS, POINT_ROLES, POWER_VOLTAGES, PULSE, powerVoltage, type IoPoint, type PinRole, type PointForm } from "./model";

export type IoType = "AI" | "DI" | "DO" | "AO" | "PWR" | "COMMS";

/** Each IO type: its code, its name, its plain line, and the forms it's reached by. */
export const IO_TYPES: { value: IoType; label: string; plain: string; forms: PointForm[] }[] = [
  { value: "AI", label: "Analogue input", plain: "gives the controller a measurement", forms: ["analogue-out"] },
  { value: "DI", label: "Digital input", plain: "tells the controller on or off", forms: ["contact", "powered-out"] },
  { value: "DO", label: "Digital output", plain: "the controller switches it", forms: ["dry-in", "powered-in"] },
  { value: "AO", label: "Analogue output", plain: "the controller drives it", forms: ["analogue-in"] },
  { value: "PWR", label: "Power", plain: "power into or out of the plant", forms: ["supply-in", "supply-out", "supply-io", "through"] },
  { value: "COMMS", label: "Comms", plain: "RS-485, Modbus, BACnet and the like", forms: ["comms"] },
];

/** A point's IO type, from its form; none while it has none. */
export function ioTypeOf(form: PointForm): IoType | undefined {
  return IO_TYPES.find((t) => t.forms.includes(form))?.value;
}

/**
 * What a point's *Signal* can be (E797), by its IO type: its word, a plain line, and the form it gives. **An analogue
 * point's is held** (`signal`), its form being the type's own. **A digital input's is its form,** but for a pulse, a
 * contact that's counted. **A digital output's is
 * always *Relay***, filled in by itself: whether the plant takes a contact or a voltage through it is said by its
 * terminals (*Input* and *Common*, or *Signal* and *Return*), and what switches it, a relay or a triac, by the module.
 */
export interface SignalChoice {
  value: string;
  plain: string;
  form: PointForm;
}
export const SIGNALS: Record<"AI" | "AO" | "DI" | "DO", SignalChoice[]> = {
  AI: [
    { value: "Voltage", plain: "0–10 V and the like", form: "analogue-out" },
    { value: "Current", plain: "4–20 mA and the like", form: "analogue-out" },
    { value: "Resistance", plain: "a thermistor, an RTD, a potentiometer", form: "analogue-out" },
  ],
  AO: [
    { value: "Voltage", plain: "0–10 V and the like", form: "analogue-in" },
    { value: "Current", plain: "4–20 mA and the like", form: "analogue-in" },
  ],
  DI: [
    { value: "Volt-free", plain: "a contact, at the controller's own voltage", form: "contact" },
    { value: "Voltage", plain: "a voltage the plant puts out", form: "powered-out" },
    { value: PULSE, plain: "a meter's contact, each closing counted", form: "contact" },
  ],
  DO: [{ value: "Relay", plain: "the controller's output switches it", form: "dry-in" }],
};
/** Whether an IO type's *Signal* is held on the point (an analogue one's), so its form alone doesn't say it. */
export const holdsSignal = (t: IoType | undefined): boolean => t === "AI" || t === "AO";

/** Which way a power point's power goes, as its *Signal* says it after its voltage. */
const WAYS: Partial<Record<PointForm, string>> = { "supply-in": "in", "supply-out": "out", "supply-io": "in/out" };
/** A power point's *Signal*: its voltage and which way (*24 V AC in*), *Power in* while it has none, or *Through*. */
export function powerSignal(form: PointForm, volts: string | undefined): string {
  return form === "through" ? "Through" : WAYS[form] ? `${volts || "Power"} ${WAYS[form]}` : "";
}
/** A power point's *Signal*, as offered. */
export const POWER_SIGNALS: string[] = [...(["supply-in", "supply-out"] as const).flatMap((f) => POWER_VOLTAGES.map((v) => powerSignal(f, v))), powerSignal("supply-io", POWER_VOLTAGES[0]), "Through"];
/** A power point's *Signal* as it's typed (*24vac*, *230 V AC out*, *through*): its form, `now` where it doesn't say which way, and its voltage. */
export function readPower(typed: string, now?: PointForm): { form: PointForm; signal: string } | undefined {
  const t = typed.trim();
  if (/^through$/i.test(t)) return { form: "through", signal: "" };
  const way = /(^|[^a-z])in\s*(\/|and|&)\s*out(put)?$/i.test(t) ? "supply-io" : /(^|[^a-z])out(put)?$/i.test(t) ? "supply-out" : /(^|[^a-z])in(put)?$/i.test(t) ? "supply-in" : undefined;
  const form: PointForm = way ?? (now && WAYS[now] ? now : "supply-in");
  const rest = (way ? t.replace(/(in\s*(\/|and|&)\s*)?(in|out)(put)?$/i, "") : t).trim();
  if (!rest || /^(power|supply|mains)$/i.test(rest)) return { form, signal: "" };
  const v = powerVoltage(rest);
  return v ? { form, signal: v } : undefined;
}

/**
 * An analogue signal as it's written anywhere (*0–10 V*, *4-20mA*, *NTC 10k*, *PT1000*, *10K3A1*, *PWM*): what carries it.
 * None for what says none of them. `driven`: one the controller drives.
 */
export function analogueSignal(typed: string, driven: boolean): string | undefined {
  const t = typed.trim().toLowerCase().replace(/[–—−]/g, "-");
  if (!t || /volt[ -]*free|vfc|dry/.test(t)) return undefined;
  if (/\d\s*ma\b|current|^m?a$|^[04]\s*-\s*20$/.test(t)) return "Current";
  if (/volt|\d\s*v(dc|ac)?\b|^v$|^[02]\s*-\s*(5|10)$/.test(t)) return "Voltage";
  if (!driven && /resist|ohm|ω|therm|rtd|ntc|ptc|\bpt\s*-?\d|\bni\s*-?\d|\d\s*k(\b|\d)|potent|\bpot\b|passive/.test(t)) return "Resistance";
  return undefined;
}
/**
 * A *Signal* as it's typed or read from a file, for an IO type (E797): the form it gives, and what the point holds with
 * it. Any usual way of saying it is taken (*VFC*, *24 V DC*, *0-10V*, *10K3A1*), so what's typed is an error only where it
 * says nothing Ferrule knows. `now`: the point's form, kept where the word doesn't tell between two.
 */
export function readSignal(type: IoType | undefined, typed: string, now?: PointForm): { form: PointForm; signal?: string } | undefined {
  const t = typed.trim();
  if (!t) return undefined;
  if (type === "AI" || type === "AO") {
    const own = SIGNALS[type].find((x) => x.value.toLowerCase() === t.toLowerCase())?.value ?? analogueSignal(t, type === "AO");
    return own && SIGNALS[type].some((x) => x.value === own) ? { form: SIGNALS[type][0]!.form, signal: own } : undefined;
  }
  if (type === "DI" || type === "DO") {
    const free = /volt[ -]*free|vfc|^vf$|dry|contact/i.test(t);
    const volts = !free && (/volt/i.test(t) || /\d\s*v/i.test(t) || !!powerVoltage(t));
    if (type === "DI") return /puls|count/i.test(t) ? { form: "contact", signal: PULSE } : free ? { form: "contact" } : volts ? { form: "powered-out" } : undefined;
    if (free) return { form: "dry-in" };
    if (volts) return { form: "powered-in" };
    return /relay|triac|transistor|ssr|solid|switch/i.test(t) ? { form: now === "powered-in" ? now : "dry-in" } : undefined;
  }
  if (type === "PWR") return readPower(t, now);
  return undefined;
}
/** A digital point's or an analogue one's *Signal*, from what it holds: a power point's and a comms point's need more (`signalSaid`). */
export function ownSignal(point: Pick<IoPoint, "form" | "signal">): string {
  const t = ioTypeOf(point.form);
  if (t === "DO") return "Relay";
  if (t === "DI") return point.form === "contact" && point.signal === PULSE ? PULSE : SIGNALS.DI.find((x) => x.form === point.form)!.value;
  return holdsSignal(t) ? (point.signal ?? "") : "";
}
/**
 * What a file may hold as a point's `signal`: an analogue point's how it's carried, a power point's voltage, what a comms
 * point speaks; none on a digital one, whose form says it, but for a pulse. Anything else is left out (R42).
 */
export function heldSignal(form: PointForm, text: string): string {
  const t = ioTypeOf(form);
  if (t === "COMMS") return text;
  if (t === "PWR") return powerVoltage(text) ?? "";
  if (t === "AI" || t === "AO") return SIGNALS[t].some((x) => x.value === text) ? text : "";
  return form === "contact" && text === PULSE ? PULSE : "";
}
/** A point's form by name, for a file or a schedule that says it (*volt-free contact*). */
export const formName = (f: PointForm): string => (POINT_FORMS.find((x) => x.value === f)?.label ?? "").toLowerCase();

/** A digital output, either way: a contact across the plant's own terminals, or a voltage put on them. */
export const isCommand = (f: PointForm): boolean => f === "dry-in" || f === "powered-in";
/** A digital output's roles, each the other way's. */
export const OTHER_WAY: Partial<Record<PinRole, PinRole>> = { input: "signal", common: "return", signal: "input", return: "common" };
/** The roles a plant's digital output is offered: both ways round. */
export const COMMAND_ROLES = [...POINT_ROLES["dry-in"].filter((r) => r.role !== "fe"), ...POINT_ROLES["powered-in"]];
