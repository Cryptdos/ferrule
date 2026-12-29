/**
 * A power point's voltage (v0.9 E611, ruled 28 Dec 2026, 14:03 to 15:23): its device's where it says (a *Power input*'s
 * or *Power in/out*'s *Takes*, a *Power output*'s *Gives*), which governs (R46), else the point's own pick, held in its
 * `signal` from a fixed list (`POWER_VOLTAGES`) or typed as a device's *Takes* is. What reads it: the point's roles,
 * narrowed by it (AC, *Line* and *Neutral*; DC, *+V* and *0V*); Check, holding it against what feeds the point; *New from
 * plant…*, starting a device's *Takes* and *Gives* from it; the 3D view, for AC or DC. The roles themselves are never
 * read for Check (15:19).
 */
import { VOLTAGE_FORMS, voltageKind, powerVoltage, type IoPoint, type PinRole, type PlantItem, type Project, type SupplyType } from "./model";
import type { Gives, Takes } from "./devices";

const span = (v: number, to?: number) => `${v}${to ? `–${to}` : ""}`;

/** A device's *Takes* as a voltage reads (*24 V AC*, *24 V AC/DC*, *24–48 V DC*); none where its kind isn't picked. */
export function takesText(t: Takes | undefined): string | undefined {
  if (!t?.kind) return undefined;
  if (t.kind !== "both") return `${span(t.v, t.to)} V ${t.kind === "ac" ? "AC" : "DC"}`;
  // Either, the same on both; or (*Separate AC and DC*, v0.8 E370) each its own.
  return t.dc ? `${span(t.v, t.to)} V AC, ${span(t.dc.v, t.dc.to)} V DC` : `${span(t.v, t.to)} V AC/DC`;
}

/** A device's *Gives* as a voltage reads (*24 V DC*); none till AC or DC is picked (v0.6 E30). */
export const givesText = (g: Gives | undefined): string | undefined => (g && g.ac !== undefined ? `${g.v} V ${g.ac ? "AC" : "DC"}` : undefined);

const deviceOf = (project: Project, item: PlantItem) => (item.device ? project.devices?.find((d) => d.id === item.device) : undefined);

/**
 * A power point's voltage (v0.9 E611): its device's where it says, which governs and greys the point's own pick (*From
 * its device: 24 V AC/DC*), else its own pick. A controller's module has no pick of its own: its power is its device's
 * alone. None for a point that isn't a power point, or one with neither.
 */
export function pointVoltage(project: Project, item: PlantItem, p: Pick<IoPoint, "form" | "signal">): { text: string; fromDevice: boolean } | undefined {
  if (!VOLTAGE_FORMS.has(p.form)) return undefined;
  const dev = deviceOf(project, item);
  const said = p.form === "supply-out" ? givesText(dev?.gives) : (takesText(dev?.takes) ?? (p.form === "supply-io" ? givesText(dev?.gives) : undefined));
  if (said) return { text: said, fromDevice: true };
  return p.signal && !item.module ? { text: p.signal, fromDevice: false } : undefined;
}

/** AC, DC or either (*AC/DC*) by a power point's voltage, its device's first (v0.9 E611); none where nothing says. */
export function powerKind(project: Project, item: PlantItem, p: Pick<IoPoint, "form" | "signal">): "ac" | "dc" | "both" | undefined {
  if (!VOLTAGE_FORMS.has(p.form)) return undefined;
  const dev = deviceOf(project, item);
  if (p.form !== "supply-out" && dev?.takes?.kind) return dev.takes.kind;
  if ((p.form === "supply-out" || p.form === "supply-io") && dev?.gives?.ac !== undefined) return dev.gives.ac ? "ac" : "dc";
  // A module's power is its device's alone; a plant's its own pick where its device doesn't say.
  return item.module ? undefined : voltageKind(p.signal);
}

const AC_ROLES: ReadonlySet<PinRole> = new Set<PinRole>(["line", "neutral"]);
const DC_ROLES: ReadonlySet<PinRole> = new Set<PinRole>(["+v", "0v"]);

/**
 * What narrows a power point's roles (v0.9 E611, ruled 14:03 and 14:06): its device's *Takes* or *Gives*, else its voltage,
 * AC or DC; where neither settles it (no device and no voltage, or either: *AC/DC*), the first power role picked, *Line*
 * or *Neutral* for AC, *+V* or *0V* for DC. None: all four are offered.
 */
export function narrowKind(project: Project, item: PlantItem, p: Pick<IoPoint, "form" | "signal" | "roles">): "ac" | "dc" | undefined {
  const k = powerKind(project, item, p);
  if (k === "ac" || k === "dc") return k;
  if (!VOLTAGE_FORMS.has(p.form)) return undefined;
  const roles = Object.values(p.roles ?? {});
  const ac = roles.some((r) => AC_ROLES.has(r));
  const dc = roles.some((r) => DC_ROLES.has(r));
  return ac === dc ? undefined : ac ? "ac" : "dc";
}

/** The power roles a kind leaves out: DC's on AC, AC's on DC. */
export const notOffered = (k: "ac" | "dc" | undefined): ReadonlySet<PinRole> => (k === "ac" ? DC_ROLES : k === "dc" ? AC_ROLES : new Set<PinRole>());

/**
 * Clears a power point's role its voltage or device no longer offers (v0.9 E611; R10: cleared, not guessed, as
 * `tidyOutputRoles`): a *+V* once it's *230 V AC*, a *Line* once its device takes DC, a module's by its device as a
 * plant's. What the roles narrowed by themselves is left: they say it.
 */
export function tidyPowerRoles(project: Project, only?: PlantItem): void {
  for (const it of only ? [only] : project.plant) {
    for (const p of it.points ?? []) {
      if (!VOLTAGE_FORMS.has(p.form) || !p.roles) continue;
      const k = powerKind(project, it, p);
      const gone = notOffered(k === "both" ? undefined : k);
      for (const [t, r] of Object.entries(p.roles)) if (gone.has(r)) delete p.roles[t];
      if (!Object.keys(p.roles).length) delete p.roles;
    }
  }
}

/** A voltage as the supplies it is (v0.9 E611): *24 V AC/DC* both, for Check to pass either feed. */
export function voltageSupplies(text: string | undefined): SupplyType[] {
  const v = text ? powerVoltage(text) : undefined;
  if (!v) return [];
  const n = parseFloat(v);
  const k = voltageKind(v);
  return k === "both" ? [{ v: n, ac: true }, { v: n, ac: false }] : [{ v: n, ac: k === "ac" }];
}

/** A voltage as a device's *Takes* (v0.9 E611, ruled 15:23: *New from plant…* starts it from the *Power input*). */
export function voltageTakes(text: string | undefined): Takes | undefined {
  const v = text ? powerVoltage(text) : undefined;
  return v ? { v: parseFloat(v), kind: voltageKind(v)! } : undefined;
}

/** A voltage as a device's *Gives* (v0.9 E611): from a *Power output*'s, AC or DC; *AC/DC* says neither, so none. */
export function voltageGives(text: string | undefined): Gives | undefined {
  const v = text ? powerVoltage(text) : undefined;
  const k = voltageKind(v);
  return v && k !== "both" ? { v: parseFloat(v), ac: k === "ac" } : undefined;
}

/**
 * Whether a voltage is mains, as a common's sharing reads it (v0.9 E611, ruled 15:16): over 50 V AC or 120 V DC, the
 * ELV limits. *24 V AC/DC* is ELV; a voltage that can't be read (a device's range) says nothing.
 */
export function isMains(text: string | undefined): boolean | undefined {
  const s = voltageSupplies(text);
  return s.length ? s.some((x) => (x.ac ? x.v > 50 : x.v > 120)) : undefined;
}
