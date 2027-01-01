/**
 * A wire's Properties as the property grid's rows (v0.9 E439, ruled 25 Dec 2026, 16:53, on mock-up 04): its number, its
 * cable and size, its colour, its kind, what it shows and its route, each a row in its group, its notes in the pane under
 * the grid; several wires as several parts are (E438), what they share a row, *(mixed)* where they differ. Once a stacked
 * form of its own (`Props.svelte`'s wire branch) and, for several, `WiresProps.svelte`'s boxes.
 */
import type { GridOption, GridRow } from "./grid";
import { WIRE_ROWS, WIRE_SIZES, type Page, type Project, type Segment } from "./model";
import { autoColourOf } from "./ops";
import { WIRE_COLOURS, colourName, coreParts, swatchCss } from "./wirecolours";
import { fromIncomer, isDataCable, isEarthWire, isFieldWire, legLabels, legWire, ownKind, railSays, showsColourByDefault, showsNumberByDefault } from "./wires";
import { sizeFrom, sizeOfLeg, wireRowsOf, type WireSized } from "./wiresizes";

/** *Auto*'s value in a wire's colour list: the colour what it's connected to gives (v0.8 E92). */
export const AUTO = "~auto";
const opt = (value: string, label: string): GridOption => ({ value, label });
const name = (c: { code: string; name: string }) => c.name.charAt(0).toUpperCase() + c.name.slice(1).replace(" (earth)", "");

/**
 * A wire's core colour's list: *Auto* with what it gives (a panel wire), *None*, then every colour with its swatch. `null`:
 * several, *Auto* giving each its own, said *Auto* alone (as ColourSelect said it, v0.9 E228).
 */
export function coreChoices(auto: string | null | undefined): GridOption[] {
  return [
    ...(auto === null ? [{ value: AUTO, label: "Auto" }] : auto !== undefined ? [{ value: AUTO, label: `Auto · ${auto ? colourName(auto) : "none"}`, ...(swatchCss(auto) ? { swatch: swatchCss(auto) } : {}) }] : []),
    opt("", "None"),
    ...WIRE_COLOURS.map((c) => ({ value: c.code, label: name(c), ...(swatchCss(c.code) ? { swatch: swatchCss(c.code) } : {}) })),
  ];
}
/** A stripe's list: none, or any colour but green-yellow (v0.6 E47). */
export const stripeChoices = (): GridOption[] => [opt("", "No stripe"), ...WIRE_COLOURS.filter((c) => c.code !== "GnYe").map((c) => ({ value: c.code, label: `${name(c)} stripe`, ...(swatchCss(c.code) ? { swatch: swatchCss(c.code) } : {}) }))];
/** A wire's kind: by the panel boundary, or set (v0.8 E92). */
const KINDS = (auto: string): GridOption[] => [opt("auto", `Automatic: ${auto} (by the panel boundary)`), opt("panel", "Panel wiring"), opt("field", "Field wire (dashed, out to plant)")];
/** The cables the project's wires are given, for a combo (v0.6 E48). */
export const cableChoices = (project: Project): GridOption[] => [...new Set(project.conductors.map((c) => c.cable?.trim() ?? "").filter(Boolean))].sort((a, b) => a.localeCompare(b, undefined, { numeric: true })).map((c) => opt(c, c));
const sizeChoices = (): GridOption[] => WIRE_SIZES.map((s) => opt(s, s));

/**
 * One wire's rows (a leg picked, and its whole wire's number, cable and size), grouped as mock-up 04 has them: *Number*
 * (*Wire number*, *Lock number*, *Show number*, how its *Number* reads), *Cable* (*Cable*, *Size*, *Core colour*, *Stripe*,
 * *Show colour*), *Kind* and *Route* (*Reset route* beside it, where it's been adjusted by hand).
 */
/** What an earth wire's number rows say, greyed (v0.9 E609, E606). */
export const EARTH_NO_NUMBER = "An earth wire carries no number";

/** How a panel wire's size comes, as its row's foot says it (v0.9 E921). */
const SIZE_WHY = "What feeds it gives it: its supply's, or one set by hand before it. Set here, from this wire's one end to its other, everything past it has it too, with its breaker's other poles and the neutral back. It prints with its colour, here alone";

export function wireRows(project: Project, page: Page, seg: Segment): GridRow[] {
  const cond = project.conductors.find((c) => c.id === seg.conductor);
  const out: GridRow[] = [];
  const add = (r: GridRow) => out.push(r);
  const field = isFieldWire(page, seg);
  let c = "Number";
  // An earth wire carries no number (v0.9 E609, DR-14): its number rows greyed, as a row that doesn't apply is (E606).
  const earth = isEarthWire(project, page, seg) ? EARTH_NO_NUMBER : undefined;
  const offRead = (shown: string) => (earth ? { editor: { kind: "read" as const }, shown, off: earth } : {});
  if (cond) {
    add({ id: "number", category: c, label: "Wire number", value: cond.number, editor: { kind: "text", placeholder: cond.locked ? "no number (locked)" : "set by Renumber" }, why: "The whole wire's number. Typed here, it's locked: Renumber keeps it", ...(cond.locked ? { from: "here" } : { from: "Renumber" }), ...offRead("None") });
    add({ id: "locked", category: c, label: "Lock number", value: cond.locked ? "1" : "0", editor: { kind: "tick" }, why: "Renumber keeps its number as it is", ...(cond.locked ? { from: "here" } : {}), ...offRead(cond.locked ? "Yes" : "No") });
    if (project.numberingLock && cond.number && !cond.locked) add({ id: "released", category: c, label: "Released from Lock numbering", value: cond.released ? "1" : "0", editor: { kind: "tick" }, why: "Renumber can change it. Kept on it until Lock numbering is turned off", ...offRead(cond.released ? "Yes" : "No") });
  }
  const usual = showsNumberByDefault(project, page, seg.id);
  const rail = railSays(project, page, seg);
  if (rail.number && !earth) add({ id: "showNumber", category: c, label: "Show number", value: "0", shown: "No", editor: { kind: "read" }, off: "Onto a rail, its number is the rail's", why: "The number printed on this leg, on the side that says what the wire is on the schematic" });
  else add({ id: "showNumber", category: c, label: "Show number", value: (seg.showNumber ?? usual) ? "1" : "0", editor: { kind: "tick" }, why: `${isDataCable(project, page, seg) ? "A network or USB cable doesn't, usually: its Cable says what it is. " : field ? "Field wires don't, usually. " : !usual && seg.showNumber === undefined && !earth ? "Printed once per sheet, on its longest run. " : ""}The number prints on one side of the wire and the colour on the other: over and under a level run; left and right of an upright one`, ...(seg.showNumber !== undefined ? { from: "here" } : {}), ...offRead("No") });
  add({ id: "numberWay", category: c, label: "Number", value: seg.numberWay ?? "auto", editor: { kind: "select", options: [opt("auto", "Auto"), opt("across", "Across"), opt("along", "Along")] }, why: "How its number and colour read beside an upright run: Auto is on its left where there's room, else along the wire; Across and Along stay as set. The colour always reads across, on the right", ...(seg.numberWay ? { from: "here" } : {}) });
  c = "Cable";
  const wire = legWire(project, page, seg);
  if (cond) {
    const what = earth ? "This earth wire's own: the wire it meets keeps its own" : "This field core's own, apart from the panel wire at its terminal";
    const mark = wire.mark ? [wire.mark.params.cable, wire.mark.params.size && `${wire.mark.params.size}mm²`].filter(Boolean).join(" ") : "";
    if (wire.mark) add({ id: "cable", category: c, label: "Cable", value: "", shown: String(wire.mark.params.cable || "None"), editor: { kind: "read" }, off: "Its cable's mark says it: change it there", why: "What cable it's a core of" });
    else add({ id: "cable", category: c, label: "Cable", value: wire.cable, editor: { kind: "combo", options: cableChoices(project), placeholder: "e.g. Cat6, USB" }, why: wire.own ? what : "The whole wire's: printed beside its colour, and listed in Schedules as a cable", ...(wire.cable ? { from: "here" } : {}) });
    const typed = seg.ownSize ?? "";
    const has = wire.own ? undefined : sizeOfLeg(project, seg);
    const given = has && !typed ? sizeFrom(project, has) : "";
    const empty = wire.own ? (wire.size ? `${wire.size}, its cable's` : "None given") : has!.size ? `${has!.size}, ${given}` : "None given";
    add({ id: "size", category: c, label: "Size", value: typed, editor: { kind: "combo", unit: "mm²", options: sizeChoices(), placeholder: empty }, why: wire.own ? `${what}${mark ? `. Set only where it differs from its cable's (${mark})` : ""}` : SIZE_WHY, ...(typed ? { from: "here" } : has?.size ? { from: given } : {}) });
    if (wire.printed) add({ id: "showSize", category: c, label: "Show size", value: legLabels(project, page).get(seg.id)?.size ? "1" : "0", editor: { kind: "tick" }, why: "This leg prints its wire's size, beside its colour. To start, one leg a sheet does", ...(seg.showSize !== undefined ? { from: "here" } : {}) });
    else add({ id: "showSize", category: c, label: "Show size", value: "0", shown: "No", editor: { kind: "read" }, off: wire.own ? (wire.size ? "Its cable's mark says it" : "It has no size: given one, it prints") : typed ? "It's the size it would have by itself, so it isn't printed" : wire.size ? "It has its size by itself: given one of its own, it prints" : "It has no size: given one, it prints", why: "The size printed on this leg, beside its colour" });
  }
  // Held by this leg (v0.6 E4): *Auto*, what it's connected to gives, or set by hand (v0.8 E92). A field wire's *Auto* is
  // none; one set by hand prints (v0.8 E90).
  const parts = coreParts(field && !seg.colourSet ? undefined : seg.colour);
  const auto = autoColourOf(project, page.id, seg.id);
  // On one of *Supplies*' built-in rows that has a colour (v0.9 E921), it's that row's.
  const row = wireRowsOf(project).get(seg.id);
  const rows = row && project.wireRows?.[row]?.colour ? WIRE_ROWS[row] : "";
  add({ id: "core", category: c, label: "Core colour", value: !seg.colourSet ? AUTO : parts.main, editor: { kind: "colour", options: coreChoices(auto) }, why: rows ? `This leg's, between its two ends. Auto: ${rows}' in Supplies, as it's ${row === "signals" ? "a signal" : "someone else's voltage, which the panel only switches"}` : field ? "A field wire takes no colour by itself; one set here by hand prints on its label. The panel's colour is carried through it" : earth ? "This leg's, between its two ends. Auto: green-yellow, as an earth wire is, whatever it's connected to" : "This leg's, between its two ends. Auto: what it's connected to gives (its supply's)", ...(seg.colourSet ? { from: "here" } : rows ? { from: rows } : {}) });
  // A stripe over a colour set by hand (v0.6 E47); shown as none where there's no colour to stripe (mock-up 04).
  const noStripe = !seg.colourSet ? "Auto takes no stripe: pick a core colour by hand first" : !parts.main ? "No core colour to stripe: pick one first" : parts.main === "GnYe" ? "Green-yellow is one pick, and takes no stripe" : "";
  // Greyed where it doesn't apply as the wire's set (v0.9 E606): its why on its hover and in the pane.
  if (noStripe) add({ id: "stripe", category: c, label: "Stripe", value: "", shown: "No stripe", editor: { kind: "read" }, why: "Blue with a white stripe is Bu and Wh, printed Bu/Wh", off: noStripe });
  else add({ id: "stripe", category: c, label: "Stripe", value: parts.stripe, editor: { kind: "colour", options: stripeChoices() }, why: "Blue with a white stripe is Bu and Wh, printed Bu/Wh", ...(parts.stripe ? { from: "here" } : {}) });
  const noColour = field && !seg.colourSet && !earth ? "A field core's colour is the installer's: given one, it prints" : rail.colour ? "Onto a rail, its colour is the rail's: given one of its own, it prints" : !seg.colour ? "It has no colour: given one, it prints" : "";
  if (noColour) add({ id: "showColour", category: c, label: "Show colour", value: "0", shown: "No", editor: { kind: "read" }, off: noColour, why: "This leg's colour, printed on the other side of the wire from its number" });
  else {
    const usualColour = showsColourByDefault(project, page, seg);
    add({ id: "showColour", category: c, label: "Show colour", value: (seg.showColour ?? usualColour) ? "1" : "0", editor: { kind: "tick" }, why: "This leg's colour, printed on the other side of the wire from its number", ...(seg.showColour !== undefined ? { from: "here" } : {}) });
  }
  if (seg.labelAt !== undefined || seg.colourAt !== undefined) add({ id: "textsBack", category: c, label: "Number and colour", value: "Back to their place", editor: { kind: "link", to: "textsBack", act: true }, why: "The number where it's placed, the colour beside it (v0.8 E276)" });
  c = "Kind";
  const incomer = fromIncomer(page, seg);
  if (incomer) add({ id: "kind", category: c, label: "Kind", value: "field", shown: "Field core: off an incoming supply", editor: { kind: "read" }, why: "Off an incoming supply: the incoming cable, a field core, always. It goes into an isolator, whose outgoing wires carry the supply's number" });
  else add({ id: "kind", category: c, label: "Kind", value: seg.field === undefined ? "auto" : seg.field ? "field" : "panel", editor: { kind: "select", options: KINDS(field && seg.field === undefined ? "field" : "panel") }, why: "Automatic: by the panel boundary. Panel wiring, or a field wire drawn dashed out to plant", ...(seg.field !== undefined ? { from: "here" } : {}) });
  c = "Route";
  // *Reset route* beside it (mock-up 04), where it's been adjusted by hand: it throws that route away (v0.9 E304).
  add({ id: "route", category: c, label: "Route", value: seg.route === "manual" ? "adjusted by hand" : "automatic", editor: { kind: "read" }, ...(seg.route === "manual" ? { after: { label: "Reset route", to: "resetRoute", title: "Throw away the route drawn by hand: it's routed again by itself", danger: true } } : {}), why: `Drag a leg of the wire to move it: the ends stay on their terminals. Drag its number or its colour to slide that one along the wire.${cond ? ` The wire joins ${cond.terminals.length} terminals.` : ""}` });
  return out;
}

/** What several wires (legs) share (v0.9 E439, as several parts, E438): their core colour, size, cable and kind. */
export function wiresRows(project: Project, page: Page, segs: Segment[]): GridRow[] {
  const same = <T>(vs: T[]): { alike: boolean; v: T | undefined } => ({ alike: vs.every((v) => v === vs[0]), v: vs[0] });
  const out: GridRow[] = [];
  const mixed = (alike: boolean) => (alike ? {} : { mixed: true as const });
  const auto = same(segs.map((s) => !s.colourSet));
  const colour = same(segs.map((s) => (isFieldWire(page, s) && !s.colourSet ? "" : coreParts(s.colour).main)));
  const autos = same(segs.map((s) => autoColourOf(project, page.id, s.id)));
  const allAuto = auto.alike && auto.v === true;
  // In one wire's groups and order (mock-up 04): *Cable*, *Size* and *Core colour* under *Cable*, then *Kind*.
  const cable = same(segs.map((s) => legWire(project, page, s).cable));
  out.push({ id: "cable", category: "Cable", label: "Cable", value: cable.v ?? "", ...mixed(cable.alike), editor: { kind: "combo", options: cableChoices(project), placeholder: "e.g. Cat6, USB" }, why: "Each one's whole wire: printed beside its label, and listed in Schedules as a cable" });
  const size = same(segs.map((s) => s.ownSize ?? ""));
  const has = same(segs.filter((s) => !ownKind(project, page, s)).map((s): WireSized => sizeOfLeg(project, s)).map((w) => (w.size ? `${w.size}, ${w.own ? "set on them" : sizeFrom(project, w)}` : "")));
  out.push({ id: "size", category: "Cable", label: "Size", value: size.v ?? "", ...mixed(size.alike), editor: { kind: "combo", unit: "mm²", options: sizeChoices(), placeholder: has.alike ? has.v || "None given" : "Each what feeds it gives" }, why: SIZE_WHY.replace("this wire's", "each wire's") });
  out.push({ id: "core", category: "Cable", label: "Core colour", value: allAuto ? AUTO : colour.v ?? "", ...mixed(auto.alike && (allAuto || colour.alike)), editor: { kind: "colour", options: coreChoices(autos.alike ? autos.v : null) }, why: "Each leg's, between its two ends: set on them all, asked once where others follow" });
  // An incoming supply's field core keeps its kind (v0.8 E261).
  const free = segs.filter((s) => !fromIncomer(page, s));
  if (free.length) {
    const kind = same(free.map((s) => (s.field === undefined ? "auto" : s.field ? "field" : "panel")));
    out.push({ id: "kind", category: "Kind", label: "Kind", value: kind.v ?? "auto", ...mixed(kind.alike), editor: { kind: "select", options: KINDS("by each one's place") }, why: free.length < segs.length ? "A wire off an incoming supply is a field core, always: it's left as it is" : "Automatic: by the panel boundary. Panel wiring, or a field wire drawn dashed out to plant" });
  }
  // *Reset routes* beside their route, as one wire's is (mock-up 04), where any was adjusted by hand (v0.9 E304).
  const manual = segs.filter((s) => s.route === "manual").length;
  if (manual) out.push({ id: "route", category: "Route", label: "Route", value: `${manual} of ${segs.length} adjusted by hand`, editor: { kind: "read" }, after: { label: "Reset routes", to: "resetRoute", title: "Throw away the routes drawn by hand: they're routed again by themselves", danger: true }, why: "Drag a leg of a wire to move it: the ends stay on their terminals" });
  return out;
}
