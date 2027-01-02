import { roleLetter, type Element, type Project } from "./model";

/** Core colours (IEC 60757 letters, written Bu, GnYe… for readability), offered for a wire, a block or rail and a distribution. */
export const WIRE_COLOURS = [
  { code: "Bk", name: "black" },
  { code: "Bn", name: "brown" },
  { code: "Rd", name: "red" },
  { code: "Og", name: "orange" },
  { code: "Ye", name: "yellow" },
  { code: "Gn", name: "green" },
  { code: "Bu", name: "blue" },
  { code: "Vt", name: "violet" },
  { code: "Gy", name: "grey" },
  { code: "Wh", name: "white" },
  { code: "Pk", name: "pink" },
  { code: "Tq", name: "turquoise" },
  { code: "GnYe", name: "green-yellow (earth)" },
];

/** How each core colour is drawn in Colour check (v0.2.1 note 31). */
const CORE_CSS: Record<string, string> = {
  Bk: "#1a1a1a",
  Bn: "#8b4a1c",
  Rd: "#e02020",
  Og: "#f08a00",
  Ye: "#f2c400",
  Gn: "#1f9d3a",
  Bu: "#1e5fd6",
  Vt: "#8a3fc8",
  Gy: "#8c8c8c",
  Wh: "#ffffff",
  Pk: "#f07ab8",
  Tq: "#1fb5b0",
};

/** A core colour as drawn: one CSS colour, or two (green-yellow and the like). Unknown or unset: none. */
export function coreCss(code: string | undefined): string[] {
  if (!code) return [];
  const pairs = code.match(/[A-Z][a-z]/g) ?? [];
  const css = pairs.map((p) => CORE_CSS[p]).filter((c): c is string => !!c);
  return css.length === pairs.length ? css : [];
}

/**
 * A core colour as a swatch's CSS background (v0.9 E435): its colour, or its two halves side by side (green-yellow);
 * undefined where it has none.
 */
export function swatchCss(code: string | undefined): string | undefined {
  const css = coreCss(code);
  return css.length === 2 ? `linear-gradient(90deg, ${css[0]} 50%, ${css[1]} 50%)` : css[0];
}

/**
 * A colour code as we write it: each two-letter colour with a capital
 * first letter ("BU" → "Bu", "gnye" → "GnYe"). Anything that isn't made of
 * two-letter colour codes is kept as typed.
 */
export function colourCode(s: string): string {
  // A core with a stripe may come written with a slash, as it prints (Bu/Wh, v0.6 E47).
  const t = s.trim().replace(/^([a-z]{2})\s*\/\s*([a-z]{2})$/i, "$1$2");
  const known = new Set([...WIRE_COLOURS.map((c) => c.code.toLowerCase()), "am", "cl"]);
  const pairs = /^([a-z]{2})+$/i.test(t) ? t.toLowerCase().match(/../g)! : [];
  if (!pairs.length || !pairs.every((p) => known.has(p))) return t;
  return pairs.map((p) => p[0]!.toUpperCase() + p[1]).join("");
}

/**
 * A colour typed in words or letters, as one of the listed codes if it is
 * one ("blue", "BU", "green-yellow" → Bu, Bu, GnYe); otherwise as typed.
 */
export function knownColour(s: string): string {
  const t = s.trim().toLowerCase();
  if (!t) return "";
  const byName = WIRE_COLOURS.find((c) => c.name.split(" ")[0] === t || c.name === t);
  if (byName) return byName.code;
  if (t === "green/yellow" || t === "green and yellow") return "GnYe";
  return colourCode(s);
}

/** A local block's or rail's own core colour choices (T4): none, or one of the listed colours. On a supply it has the conductor's (v0.6 E29). */
export const BUSBAR_COLOUR_OPTIONS = [{ value: "", label: "None" }, ...WIRE_COLOURS.map((c) => ({ value: c.code, label: `${c.code}, ${c.name}` }))];

/** A lamp colour as we write it. Amber isn't an IEC colour: yellow is used for it; clear (or none) is white. */
export function lampColour(s: string): string {
  const c = colourCode(s);
  if (c === "Am") return "Ye";
  if (!c || c === "Cl") return "Wh";
  return c;
}

/** The colour a block or rail gives its wires (v0.6 E4): its conductor's on a supply (E29), else its own. None: "". */
export function barColour(project: Project, el: Element): string {
  const d = typeof el.params.dist === "string" && el.params.dist ? project.distributions.find((x) => x.id === el.params.dist) : undefined;
  const c = d ? (d.colour ?? "") : typeof el.params.colour === "string" ? el.params.colour : "";
  return c ? colourCode(c) : "";
}

/**
 * The colour an Incoming supply's arrow passes on (v0.8 E29): its
 * conductor's, set under Supplies, as a rail on that conductor passes it on.
 * The arrow is a terminal named by its conductor's role (L, N, L1…). None: "".
 */
export function supplyArrowColour(project: Project, el: Element, terminal: string): string {
  if (el.symbol !== "supply" || typeof el.params.supply !== "string" || !el.params.supply) return "";
  const d = arrowConductor(project, el, terminal);
  return d?.colour ? colourCode(d.colour) : "";
}

/** The supply's conductor an Incoming supply's arrow is: its own (not a switched line), by role. */
export function arrowConductor(project: Project, el: Element, terminal: string): Project["distributions"][number] | undefined {
  // Its terminal's name by role, as the Incoming supply names them (roleTerminal in symbols.ts, which imports this file).
  return project.distributions.find((d) => d.supply === el.params.supply && !d.from && roleLetter(d.role) === terminal);
}

/**
 * A core colour as printed (v0.6 E47): each colour after the first after a
 * slash, the main colour first, so blue with a white stripe is `Bu/Wh` and
 * green-yellow `Gn/Ye`. A colour not made of colour codes prints as it is.
 */
export function colourText(code: string | undefined): string {
  if (!code) return "";
  const pairs = /^([A-Z][a-z])+$/.test(code) ? code.match(/[A-Z][a-z]/g)! : [];
  return pairs.length > 1 ? pairs.join("/") : code;
}

/**
 * A core colour as picked (v0.6 E47): its main colour, from the list, and its
 * stripe, none or a listed colour. Green-yellow is one pick, as the one
 * two-colour core the standard names.
 */
export function coreParts(code: string | undefined): { main: string; stripe: string } {
  if (!code) return { main: "", stripe: "" };
  if (WIRE_COLOURS.some((c) => c.code === code)) return { main: code, stripe: "" };
  const m = /^([A-Z][a-z])([A-Z][a-z])$/.exec(code);
  if (m && WIRE_COLOURS.some((c) => c.code === m[1]) && WIRE_COLOURS.some((c) => c.code === m[2])) return { main: m[1]!, stripe: m[2]! };
  return { main: code, stripe: "" };
}

/** A core colour in words, in a line of text (v0.9 E953): *orange*; *green and yellow*; nothing where there's none. */
export function colourWords(code: string | undefined): string {
  const { main, stripe } = coreParts(code);
  const word = (c: string) => WIRE_COLOURS.find((x) => x.code === c)?.name ?? c;
  return main === "GnYe" ? "green and yellow" : [main, stripe].filter(Boolean).map(word).join(" and ");
}

/** A main colour and its stripe as one code: Bu and Wh, BuWh. No main colour, no stripe. */
export function coreCode(main: string, stripe: string): string {
  if (!main) return "";
  return stripe && main !== "GnYe" && stripe !== main ? main + stripe : main;
}

/** A colour code said in words (v0.8 E348): *Red*, *Blue / White* with its stripe, *Green-yellow*; as typed where it's not one of the list. */
export function colourName(code: string | undefined): string {
  if (!code) return "None";
  const { main, stripe } = coreParts(code);
  const word = (c: string) => {
    const n = WIRE_COLOURS.find((x) => x.code === c)?.name.replace(" (earth)", "");
    return n ? n.charAt(0).toUpperCase() + n.slice(1) : c;
  };
  return stripe ? `${word(main)} / ${word(stripe)}` : word(main);
}
