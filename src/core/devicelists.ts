/**
 * What a device's settings offer, made ready (v0.9 E415, ruled 25 Dec 2026, 06:26: *streamline data entry*): each a
 * combo's list, typed over as any figure or words, or picked. A list is a standard series (ratings, voltages, cut-outs,
 * curves, BACnet's profiles), with what the project's and the library's devices hold already, or one grown from them
 * alone (makers, part numbers). **The hierarchy trickles down:** each list is narrowed by what's set above it, as the
 * terminals' page narrows *Family*, *Size*, *Levels* (E404): what it suits, its ratings and its cut-outs; its maker, its
 * part numbers; AC or DC, its voltages. Generic only (R45): no maker's name, code or range.
 */
import type { GridOption } from "./grid";
import type { DeviceEntry, ProjectDevice, Takes } from "./devices";

type Dev = Partial<ProjectDevice> | Partial<DeviceEntry>;

/** A protective or switching device's usual rated currents, by kind, in amps (the preferred series). */
export const RATED_SERIES: Record<string, number[]> = {
  mcb: [0.5, 1, 2, 3, 4, 6, 10, 13, 16, 20, 25, 32, 40, 50, 63],
  isolator: [16, 20, 25, 32, 40, 63, 80, 100, 125, 160, 250],
  fuse: [0.5, 1, 2, 4, 6, 10, 16, 20, 25, 32],
  contactor: [6, 9, 12, 18, 25, 32, 40, 50, 65, 80, 95],
};
/** Any other kind's, where it has one (its kind not said). */
export const RATED_ANY = [1, 2, 4, 6, 10, 16, 20, 25, 32, 40, 63];

/** The usual supply voltages, AC and DC: *Either* offers both. */
export const VOLTS_AC = [24, 48, 110, 115, 230, 400, 690];
export const VOLTS_DC = [5, 12, 24, 48, 110, 220];

/** What a transformer, or a supply (a module or plant that gives), is rated at, in VA. */
export const RATING_VA: Record<string, number[]> = {
  transformer: [40, 63, 100, 160, 250, 400, 630, 1000],
  module: [30, 60, 90, 120, 240, 480],
  plant: [30, 60, 90, 120, 240, 480, 960],
};

/** Poles: a small fixed set, a selection row for every kind (ruled 07:20: boxed, as AC, DC or Either), its own beside them. */
export const POLES = [1, 2, 3, 4];

/** What prints with a rated current: a breaker's curve (and an RCBO's trip current), a fuse's class. */
export const PRINTS_SERIES: Record<string, string[]> = {
  mcb: ["type B", "type C", "type D", "type B 30 mA", "type C 30 mA"],
  fuse: ["gG", "aM"],
};

/** Cut-outs: a door device's round hole, by its size; any other's, a meter's or a fan's square, as W x H. */
export const CUTOUTS_DOOR = ["16.2", "22.3", "30.5"];
export const CUTOUTS_OTHER = ["22.5", "45 x 45", "68 x 68", "92 x 45", "92 x 92", "138 x 68"];
export const DOOR_KINDS = new Set(["lamp", "pushbutton", "selector"]);

/** A network's protocols, its Ethernet port's and its RS-485 port's; BACnet's device profiles. */
export const PROTOCOLS_ETHERNET = ["BACnet/IP", "Modbus TCP", "BACnet/IP, Modbus TCP"];
export const PROTOCOLS_SERIAL = ["BACnet MS/TP", "Modbus RTU", "M-Bus", "BACnet MS/TP, Modbus RTU"];
export const BACNET_PROFILES = ["B-OWS", "B-BC", "B-AAC", "B-ASC", "B-SA", "B-SS", "B-GW"];
/** The most devices on a bus port, as it's usually given. */
export const BUS_MAX = [32, 64, 128, 247];
/** What a module's digital output can switch, a channel, in amps. */
export const DO_MAX_A = [0.5, 1, 2, 3, 5, 8];

/** The fields that have a list. */
export type ListField =
  | "maker"
  | "part"
  | "takes"
  | "takesDc"
  | "gives"
  | "ratedA"
  | "ratingVa"
  | "poles"
  | "prints"
  | "cutout"
  | "auxBlockPart"
  | "ethernet"
  | "serial"
  | "bacnetProfile"
  | "busMax"
  | "doMaxA";

/** A figure as a list shows it: *0.5*, *16*. */
const fig = (n: number) => String(Math.round(n * 1000) / 1000);
/** Figures, standard and held, once each, smallest first. */
function figures(...lists: (number | undefined)[][]): GridOption[] {
  const all = new Set<number>();
  for (const l of lists) for (const n of l) if (typeof n === "number" && Number.isFinite(n) && n > 0) all.add(n);
  return [...all].sort((a, b) => a - b).map((n) => ({ value: fig(n), label: fig(n) }));
}
/** Words, standard first, then what's held, once each (any case), alphabetical. */
function words(standard: string[], held: (string | undefined)[]): GridOption[] {
  const seen = new Set(standard.map((w) => w.toLowerCase()));
  const more = [...new Set(held.map((w) => w?.trim() ?? "").filter((w) => w && !seen.has(w.toLowerCase())))].sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
  return [...standard, ...more].map((w) => ({ value: w, label: w }));
}
/** The voltages a supply of its kind takes (or gives): AC's, DC's or both. */
/**
 * A kind that works on AC alone, its why (ruled 25 Dec 2026, 07:44: *a transformer is AC only*): its *Current flow* offers
 * AC alone, DC and *Either* greyed with this, and its lists are AC's, whatever's picked.
 */
export const AC_ONLY: Record<string, string> = { transformer: "A transformer works on AC only: a power supply gives DC" };
export function voltsFor(kind: Takes["kind"] | "ac" | "dc" | undefined): number[] {
  if (kind === "ac") return VOLTS_AC;
  if (kind === "dc") return VOLTS_DC;
  return [...new Set([...VOLTS_AC, ...VOLTS_DC])].sort((a, b) => a - b);
}
const sameKind = (d: Dev, o: Dev) => (o.kind ?? "") === (d.kind ?? "");

/**
 * A field's list for a device (v0.9 E415): its standard series as its kind and what's set above narrow it, with what the
 * project's and the library's devices hold for the same (`all`, the device itself among them or not).
 */
export function deviceList(field: ListField, d: Dev, all: Dev[]): GridOption[] {
  const kind = d.kind ?? "";
  const others = all.filter((o) => o !== d);
  const like = others.filter((o) => sameKind(d, o));
  switch (field) {
    case "maker":
      return words([], others.map((o) => o.maker));
    case "part": {
      // Its maker's (the hierarchy, 06:26): those of its kind first, each with its name beside it.
      const maker = d.maker?.trim().toLowerCase();
      const of = others.filter((o) => o.part?.trim() && (!maker || o.maker?.trim().toLowerCase() === maker));
      const ordered = [...of.filter((o) => sameKind(d, o)), ...of.filter((o) => !sameKind(d, o))];
      const seen = new Set<string>();
      const out: GridOption[] = [];
      for (const o of ordered) {
        const p = o.part!.trim();
        if (seen.has(p.toLowerCase())) continue;
        seen.add(p.toLowerCase());
        out.push({ value: p, label: o.name ? `${p} · ${o.name}` : p });
      }
      return out;
    }
    case "takes": {
      const k = AC_ONLY[kind] ? "ac" : d.takes?.kind;
      return figures(voltsFor(k), others.filter((o) => !k || !o.takes?.kind || o.takes.kind === k || o.takes.kind === "both").flatMap((o) => [o.takes?.v, o.takes?.to]));
    }
    case "takesDc":
      return figures(VOLTS_DC, others.flatMap((o) => [o.takes?.dc?.v, o.takes?.dc?.to, o.takes?.kind === "dc" ? o.takes.v : undefined]));
    case "gives": {
      const ac = AC_ONLY[kind] ? true : d.gives?.ac;
      return figures(voltsFor(ac === undefined ? undefined : ac ? "ac" : "dc"), others.filter((o) => ac === undefined || o.gives?.ac === undefined || o.gives.ac === ac).map((o) => o.gives?.v));
    }
    case "ratedA":
      return figures(RATED_SERIES[kind] ?? RATED_ANY, like.map((o) => o.ratedA));
    case "ratingVa":
      return figures(RATING_VA[kind] ?? [], like.map((o) => o.ratingVa));
    case "poles":
      return figures(POLES, like.map((o) => o.poles), [d.poles]);
    case "prints":
      return words(PRINTS_SERIES[kind] ?? [], like.map((o) => o.prints));
    case "cutout":
      return words(DOOR_KINDS.has(kind) ? CUTOUTS_DOOR : CUTOUTS_OTHER, like.map((o) => o.cutout));
    case "auxBlockPart":
      return words([], like.map((o) => o.auxBlockPart));
    case "ethernet":
      return words(PROTOCOLS_ETHERNET, others.map((o) => o.comms?.ethernet?.join(", ")));
    case "serial":
      return words(PROTOCOLS_SERIAL, others.map((o) => o.comms?.serial?.join(", ")));
    case "bacnetProfile":
      return words(BACNET_PROFILES, others.map((o) => o.comms?.bacnetProfile));
    case "busMax":
      return figures(BUS_MAX, others.map((o) => o.comms?.busMax));
    case "doMaxA":
      return figures(DO_MAX_A, others.map((o) => o.doMaxA));
  }
}

/** A figure typed into a combo: *2,5* as *2.5*, *24 V* as 24; empty, 0 (cleared); words that aren't one, undefined. */
export function figureTyped(v: string): number | undefined {
  const t = v.trim().replace(",", ".");
  if (!t) return 0;
  const n = parseFloat(t);
  return Number.isFinite(n) ? n : undefined;
}
