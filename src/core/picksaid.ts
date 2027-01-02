/**
 * What to pick up, and what it's for (v0.9 E914 and E907, ruled 1 Jan 2027, 07:58: "you don't want to be picking up a
 * two-pole relay when you need a four-pole relay"). A part's line says its device's name, or what it is as it's drawn, then
 * whatever tells it from the next one like it that the name leaves out and its device or the drawing knows: its poles, its
 * voltage, its rating, its colour, its contacts. A voltage nobody has set is the one it's wired to, and poles nobody has set
 * are the ones drawn, as what it needs. What nobody has said and the builder would have to guess is said as not set.
 *
 * The same words on the pack's lists, the inventory and the bill, each counted by them.
 */
import type { Element, GaItem, Page, Project } from "./model";
import { BUTTON_COLOURS, deviceRatingText, formatTakes, type ProjectDevice } from "./devices";
import { elementById, projectMemo } from "./elementindex";
import { resolveFields } from "./fields";
import { bareCutout } from "./forshow";
import { deviceById, gaItemDevice, gaWords, lampColourOf, ovalRound, partSays } from "./ga";
import { speakerOf } from "./logicsaid";
import { moduleType, moduleTypeName } from "./modules";
import { isSocket, socketWords } from "./sockets";
import { isShelf } from "./stands";
import { fedWith, formatSupply } from "./supplies";
import { isProtective, isTimerCoil, isolatorAux, LAMP_COLOURS, selectorPositions, timerFunction } from "./symbols";
import { givesText } from "./voltage";
import { waysNeeded } from "./wires";
import { polesTaken, slavesOf } from "./xref";

export interface Pick {
  /** *Relay 4CO, 24 V AC*; *Relay, 24 V DC, needs at least 4 poles*. */
  what: string;
  /** A lamp's colour, by its code. */
  colour?: string;
  /** What it doesn't say and the builder needs, said in `what` too, as not set: *coil voltage*, *rating*. */
  unsaid: string[];
}

const COUNTED = "(?:\\d+|no|one|two|three|four|five|six|seven|eight|single|double|triple)";
/** Whether a name says how many poles or contacts already: *4CO*, *2P*, *four changeover*, *TP&N*. */
const saysPoles = (s: string) => new RegExp(`\\b${COUNTED}[\\s-]*(?:p|ph|co|c/o|no|nc|n/o|n/c|pole|poles|changeover|contacts?)\\b|\\b[SDTF]P(?:&?N|D[TS])?\\b`, "i").test(s);
const saysVolts = (s: string) => /\d\s*V(?:\s?[AD]C)?\b/i.test(s);
/** A rating in words: *16A*, *C32A*, *1.5 A type C*, *0.5-0.8A*; or a breaker's by its curve alone, *B6*. */
const saysAmps = (s: string) => /(?:^|[^\w.])[BCDKZ]?\d+(?:[.,]\d+)?(?:\s*[-–]\s*\d+(?:[.,]\d+)?)?\s*m?A\b/i.test(s) || /(?:^|\s)[BCDKZ]\d+(?:\.\d+)?(?=$|[\s,])/.test(s);
/** The rating in a label that says more: *32A* of *32A MAIN ISOLATOR*; *6A TYPE C* as it is. */
const AMPS = /(?:^|\s)([BCDKZ]?\d+(?:[.,]\d+)?\s*A(?:\s+(?:TYPE|CURVE)\s+\w+)?(?:\s+\d+\s*mA)?)\b/i;
const colourName = (code: string) => LAMP_COLOURS.find((c) => c.code === code)?.name ?? "";
const has = (s: string, word: string) => new RegExp(`\\b${word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "i").test(s);

/** What's drawn for it, as what it needs: *needs at least 4 poles*. */
const atLeast = (n: number, what: "pole" | "way"): string | undefined => (n ? `needs at least ${n} ${what}${n === 1 ? "" : "s"}` : undefined);

const fed = (project: Project) => projectMemo(project, project, "fedWith", () => fedWith(project));

/** A drawn part's words: its device's name, or what it is as drawn, then what that leaves out. */
function drawnSaid(project: Project, el: Element, dev: ProjectDevice | undefined): Pick {
  const base = dev?.name ?? partSays(project, el);
  const more: string[] = [];
  const unsaid: string[] = [];
  const say = (w: string | undefined) => { if (w?.trim()) more.push(w.trim()); };
  const all = () => [base, ...more].join(", ");
  const volts = (what: string) => {
    if (saysVolts(base)) return;
    const own = dev?.takes ? formatTakes(dev.takes) : undefined;
    const at = own ? undefined : fed(project).get(el.id);
    if (own || at) say(own ?? formatSupply(at!));
    else unsaid.push(what);
  };
  const rating = () => {
    if (saysAmps(base)) return;
    const own = deviceRatingText(dev) ?? String(el.params.rating ?? "").trim();
    const label = resolveFields(el.label ?? "", project).replace(/\s+/g, " ").trim();
    if (own) say(own);
    else if (AMPS.test(label)) say(AMPS.exec(label)![1]);
    else unsaid.push("rating");
  };
  const aux = () => {
    const a = isolatorAux(el);
    if (!a.length || /\baux/i.test(base)) return;
    const [no, nc] = [a.filter((x) => !x.nc).length, a.filter((x) => x.nc).length];
    say(`${[no ? `${no} NO` : "", nc ? `${nc} NC` : ""].filter(Boolean).join(" + ")} auxiliary`);
  };
  /** The contacts drawn for it, where neither its name nor its device says how many it has. */
  const poles = () => {
    if (saysPoles(base)) return;
    say(dev?.poles ? `${dev.poles} pole` : atLeast(polesTaken(project, el).size, "pole"));
  };
  switch (el.symbol) {
    case "coil": {
      if (isTimerCoil(el) && !/delay|interval|flash|pulse|star/i.test(base)) say(timerFunction(el).label.replace(/^[A-Z+]+: /, "").replace(/ \([^)]*\)$/, "").toLowerCase());
      const mains = slavesOf(project, el).map((x) => x.el).filter((x) => x.symbol === "isolator");
      volts("coil voltage");
      if (!mains.length && dev?.kind !== "contactor") {
        poles();
        break;
      }
      // A contactor: its poles and its rating, its device's or its main contacts'.
      if (!saysPoles(base)) say(dev?.poles ? `${dev.poles} pole` : atLeast(Math.max(0, ...mains.map((m) => Number(m.params.poles) || 1)), "pole"));
      if (!saysAmps(base)) {
        if (dev?.ratedA) say(deviceRatingText(dev));
        else if (!mains.some((m) => saysAmps(String(m.params.rating ?? "")))) unsaid.push("rating");
      }
      break;
    }
    case "lamp": {
      const c = colourName(lampColourOf(project, el));
      volts("voltage");
      if (c && !has(all(), c)) say(c);
      break;
    }
    case "pushbutton": {
      const c = BUTTON_COLOURS.find((x) => x.code === (dev?.colour ?? "Bk"))?.label.toLowerCase();
      const lit = /illuminated/i.test(base);
      // A lit one's colour is its lamp's (v0.9 E156).
      if (dev?.illuminated && !lit) say(`illuminated${c && !has(base, c) ? ` ${c}` : ""}`);
      else if (el.params.head !== "estop" && el.params.head !== "key" && c && !lit && !has(base, c)) say(c);
      if (lit || dev?.illuminated) volts("lamp voltage");
      break;
    }
    case "selector": {
      const n = polesTaken(project, el).size;
      if (!/position/i.test(base)) say(`${selectorPositions(el)} position`);
      if (n && !/contact/i.test(base)) say(`${n} contact${n === 1 ? "" : "s"}`);
      break;
    }
    case "transformer":
      if (!/\d\s*VA\b/i.test(base)) {
        if (dev?.ratingVa) say(`${dev.ratingVa} VA`);
        else unsaid.push("rating");
      }
      if (!saysVolts(base) && !/\d\/\d+\s*V/i.test(base)) unsaid.push("voltages");
      break;
    case "busbar":
      if (!/\bways?\b/i.test(base)) say(dev?.ways ? `${dev.ways} ways` : atLeast(waysNeeded(project, el), "way"));
      break;
    default:
      if (!isProtective(el) && el.symbol !== "fuse" && el.symbol !== "isolator") break;
      if (!saysPoles(base) && (el.symbol !== "fuse" || Number(el.params.poles) > 1)) say(`${Number(el.params.poles) || dev?.poles || 1} pole`);
      rating();
      aux();
  }
  for (const u of unsaid) more.push(`${u} not set`);
  return { what: all(), ...(el.symbol === "lamp" ? { colour: lampColourOf(project, el) } : {}), unsaid };
}

const HANDLES = { "black-grey": "black and grey" } as const;
/** What a thing on the panel is, for whoever picks it up (v0.9 E914). */
export function pickSaid(project: Project, it: GaItem): Pick {
  const el = (it.refs ?? []).map((r) => elementById(project, r)).find((e): e is Element => !!e);
  if (it.part === "handle") {
    const body = el ? deviceById(project, el.device) : undefined;
    return { what: `Isolator handle, ${body?.handleColours ? HANDLES[body.handleColours] : "red on yellow"}${body?.handle === "lever" ? ", lever" : ""}`, unsaid: [] };
  }
  const dev = gaItemDevice(project, it);
  // A pan assembly is one part, its rails, its busbar and its bars in it (v0.9 E153).
  if (it.kind === "assembly") return { what: dev?.name ?? "Pan assembly", unsaid: dev ? [] : ["device"] };
  if (it.module) {
    const m = project.plant.find((x) => x.id === it.module);
    if (m?.module) return dev ? { what: dev.name, unsaid: [] } : { what: `Controller module ${moduleTypeName(m.module)}`, unsaid: ["device"] };
    // A panel device: what it gives, a power supply's or a UPS's, else what it takes.
    const name = dev?.name ?? (resolveFields(m?.description ?? "", project).trim() || "Panel device");
    const more: string[] = [];
    if (dev && !saysVolts(name)) more.push(givesText(dev.gives) ?? (dev.takes ? formatTakes(dev.takes) : ""));
    if (dev?.gives && dev.ratingVa && !/\d\s*(?:VA|W|A|kVA)\b/i.test(name)) more.push(`${dev.ratingVa} VA`);
    return { what: [name, ...more.filter(Boolean)].join(", "), unsaid: dev ? [] : ["device"] };
  }
  if (el && isSocket(el)) return { what: socketWords(el), unsaid: [] };
  if (el) return drawnSaid(project, el, dev ?? deviceById(project, el.device));
  // A louvre (v0.9 E358): by its size, for the builder to source, as a grommet is.
  if (it.shape === "louvre") return { what: `Louvre, ${it.w} × ${it.h}${it.depth && it.depth > 0 ? ` × ${it.depth}` : ""}`, unsaid: [] };
  const name = gaWords(project, it.text) || dev?.name || "Device";
  // A shelf (v0.9 E931): its name, then the size it's bought by.
  return { what: isShelf(it) ? `${name}, ${it.w} × ${it.h}${it.depth && it.depth > 0 ? ` × ${it.depth}` : ""}` : name, unsaid: [] };
}

/**
 * What goes in a cut-out with nothing in it (v0.9 E279, ruled 22 Dec 2026): a grommet, generic, by its size: a round one's
 * diameter; an oval's or a rectangle's size, then the length round it, as strip is bought by the metre. A round one in a
 * side, the top or the bottom is a cable gland's, so it has no grommet: its own name, or the hole it's for.
 */
export function bareSaid(project: Project, page: Page, it: GaItem): { what: string; grommet: boolean } | undefined {
  const c = bareCutout(project, it);
  if (!c) return undefined;
  const view = page.ga?.view;
  if ("d" in c && (view === "top" || view === "bottom" || view === "side-left" || view === "side-right")) return { what: gaWords(project, it.text) || `Cable gland for a Ø${c.d} hole`, grommet: false };
  const metres = (mm: number) => `${(Math.ceil(mm) / 1000).toFixed(2)} m`;
  return { what: "d" in c ? `Grommet, Ø${c.d}` : c.oval ? `Grommet, ${c.w} × ${c.h} oval, ${metres(ovalRound(c.w, c.h))}` : `Grommet, ${c.w} × ${c.h}, ${metres(2 * (c.w + c.h))}`, grommet: true };
}

/**
 * What it's for, as the builder reads it under what it is (v0.9 E907): `words`, what's written by it on the drawing; a relay
 * with nothing written, what *Logic* says it's for (`logicsaid.ts`); a controller's module, what it does, as its code says
 * little by itself (*Digital inputs, 16 channels*).
 */
export function whySaid(project: Project, it: GaItem, words: string): string {
  if (words || it.part) return words;
  const m = it.module ? project.plant.find((x) => x.id === it.module)?.module : undefined;
  if (m) {
    const t = moduleType(m.type);
    return `${t.label}${t.channels && m.channels ? `, ${m.channels} channels` : ""}`;
  }
  const el = elementById(project, it.refs?.[0] ?? "");
  if (el?.symbol !== "coil") return "";
  const said = speakerOf(project).out({ kind: isTimerCoil(el) ? "timer" : "relay", ref: el.id }).sub.replace(/^(?:for|lights) /, "");
  return said && said[0]!.toUpperCase() + said.slice(1);
}
