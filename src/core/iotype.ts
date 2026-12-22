/**
 * A point's *IO type* (v0.9 E319, N3): what it is to the controller, as a points schedule's column says it, the trade's
 * code first and a plain line under it (P11): AI, DI, DO, AO, and *Power* and *Comms*. Then *What kind*, and from the two
 * Ferrule works out the point's form, so a point's *Group* went: the form is never picked. A plant wired only to the
 * panel's relays fits as well, the panel being what it's to. The forms' names stay as R40 has them; only how they're
 * reached changed.
 */
import { POINT_FORMS, READ_GROUPS, DRIVEN_GROUPS, type IoPoint, type PointForm } from "./model";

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

/** One answer to *What kind*: its name, its plain line, the form it gives, and for an analogue one its signals' group. */
export interface IoKind {
  value: string;
  label: string;
  plain: string;
  form: PointForm;
  /** An analogue point's kind is its signals' family (`READ_GROUPS`, `DRIVEN_GROUPS`): its signal is one of them. */
  group?: string;
}

const formHint = (f: PointForm) => {
  const h = POINT_FORMS.find((x) => x.value === f)?.hint ?? "";
  return h ? h[0]!.toLowerCase() + h.slice(1) : "";
};

/** *What kind* for each IO type (as drafted in E319, from the sweep); *Comms* has none. */
export const IO_KINDS: Record<IoType, IoKind[]> = {
  AI: [
    { value: "resistance", label: "Resistance", plain: "a thermistor or an RTD, read by its curve", form: "analogue-out", group: READ_GROUPS[2]!.label },
    { value: "voltage", label: "Voltage", plain: "a powered sensor's 0–10 V and the like", form: "analogue-out", group: READ_GROUPS[0]!.label },
    { value: "current", label: "Current", plain: "4–20 mA and the like", form: "analogue-out", group: READ_GROUPS[1]!.label },
    { value: "potentiometer", label: "Potentiometer", plain: "a resistance the input reads, set by a knob or a position", form: "analogue-out", group: READ_GROUPS[3]!.label },
  ],
  DI: [
    { value: "contact", label: "Volt-free contact", plain: formHint("contact"), form: "contact" },
    { value: "voltage", label: "Voltage", plain: formHint("powered-out"), form: "powered-out" },
  ],
  DO: [
    { value: "volt-free", label: "Volt-free", plain: "the controller joins its terminals; the voltage is the plant's own", form: "dry-in" },
    { value: "voltage", label: "A voltage to the plant", plain: "the panel puts a voltage on it", form: "powered-in" },
  ],
  AO: [
    { value: "voltage", label: "Voltage", plain: "0–10 V and the like", form: "analogue-in", group: DRIVEN_GROUPS[0]!.label },
    { value: "current", label: "Current", plain: "4–20 mA and the like", form: "analogue-in", group: DRIVEN_GROUPS[1]!.label },
    { value: "pwm", label: "PWM", plain: "a pulse train, its width the value", form: "analogue-in", group: DRIVEN_GROUPS[2]!.label },
  ],
  PWR: (["supply-in", "supply-out", "supply-io", "through"] as const).map((f) => ({ value: f, label: POINT_FORMS.find((x) => x.value === f)!.label, plain: formHint(f), form: f })),
  COMMS: [],
};

/** Whether an IO type's kind is its signals' family (an analogue point), so its form alone doesn't say it. */
export const kindBySignal = (t: IoType | undefined): boolean => t === "AI" || t === "AO";

/** A point's kind as what it holds says it: an analogue one's by its signal's family, the rest by its form. */
export function kindOf(point: Pick<IoPoint, "form" | "signal">): IoKind | undefined {
  const t = ioTypeOf(point.form);
  if (!t) return undefined;
  const kinds = IO_KINDS[t];
  if (!kindBySignal(t)) return kinds.find((k) => k.form === point.form);
  if (!point.signal) return undefined;
  const groups = t === "AI" ? READ_GROUPS : DRIVEN_GROUPS;
  const g = groups.find((x) => x.list.includes(point.signal!));
  return g ? kinds.find((k) => k.group === g.label) : undefined;
}

/** The signals an analogue kind offers, of those its point is offered: its group's alone. */
export function kindSignals(kind: IoKind | undefined, offered: string[]): string[] {
  if (!kind?.group) return offered;
  const g = [...READ_GROUPS, ...DRIVEN_GROUPS].find((x) => x.label === kind.group && (kind.form === "analogue-out" ? READ_GROUPS.includes(x) : DRIVEN_GROUPS.includes(x)));
  return g ? offered.filter((s) => g.list.includes(s)) : offered;
}

/** Its form, worked out, said under its name (*analogue output, the plant's side of an AI*). */
export function formWorkedOut(form: PointForm): { form: string; side?: "AI" | "DI" | "DO" | "AO" } {
  const f = POINT_FORMS.find((x) => x.value === form);
  return { form: (f?.label ?? "").toLowerCase(), ...(f?.side ? { side: f.side } : {}) };
}
