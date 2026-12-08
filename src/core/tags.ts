import { STANDARDS } from "./designations";
import { networkData } from "./network";
import { EARTH_DIST, plantLabel, voltageBand, type Element, type Project } from "./model";
import { coilType, contactPole, isBar, parsePlantPins, ratedByDevice, ratingDevice, requireSymbol, type GeometryText } from "./symbols";
import { deviceRatingText, transformerRatingText } from "./devices";
import { colourText } from "./wirecolours";
import { isTimed, linkPlace, locate, masterOf, xrefText } from "./xref";
import { resolveFields } from "./fields";
import { billOfMaterials } from "./schedules";
import { labelOnLinkEnd, routeOf, wireLabelOf } from "./wires";
import { controllerMapEntries, makerModel, moduleTitle, otherSection, otherViewPlaces } from "./modules";
import { legendEntries, revisionRows, wireSizeRows } from "./annotations";

/** Tag prefix for an element under the project's designation standard. */
export function tagPrefix(el: Element, project: Pick<Project, "designation">): string {
  const kind = requireSymbol(el.symbol).kind(el);
  if (!kind) return "";
  // Terminals are numbered by position alone; the strip groups them.
  if (kind === "terminal" && el.symbol === "terminal") return "";
  const override = project.designation.overrides[kind];
  if (override) return override;
  const std = STANDARDS.find((s) => s.id === project.designation.standard) ?? STANDARDS[0]!;
  return std.prefixes[kind];
}

/**
 * The tag as drawn: a contact driven by a coil shows the coil's tag;
 * otherwise the element's own tag, or `prefix?` until it's numbered.
 */
export function displayTag(el: Element, project: Project): string {
  const m = masterOf(project, el);
  if (m) return displayTag(m.el, project);
  // A plant's tag, or its prefix and ? until numbered; ? alone with no class (v0.7 E28).
  if (el.symbol === "plant-view") {
    const item = project.plant.find((p) => p.id === el.params.plant);
    return item ? plantLabel(item) : "?";
  }
  if (el.tag) return el.tag;
  const prefix = tagPrefix(el, project);
  if (el.symbol === "terminal") return "?";
  return prefix ? `${prefix}?` : "";
}

/**
 * A part's tag as it's drawn and named in the wire list (v0.8 E151): a contact worked by a coil says its pole after
 * the coil's tag, `K2-12/2`; everything else its tag as `displayTag` gives it.
 */
export function partTag(el: Element, project: Project): string {
  const tag = displayTag(el, project);
  if (el.symbol !== "contact") return tag;
  const m = masterOf(project, el);
  return m && m.el.symbol === "coil" && tag ? `${tag}/${contactPole(el, isTimed(project, el))}` : tag;
}

/** Everything an element needs to draw its texts. */
export function elementTexts(el: Element, project: Project): GeometryText {
  const m = masterOf(project, el);
  const masterTag = m ? displayTag(m.el, project) : "";
  const t: GeometryText = { tag: partTag(el, project), xref: xrefText(project, el, masterTag), label: resolveFields(el.label, project) };
  if (isTimed(project, el)) {
    const coil = masterOf(project, el)!.el;
    t.timed = typeof coil.params.mode === "string" ? coil.params.mode : "on";
  }
  // A protective or switching part prints its device's rating where it has a rated current (v0.8 E107).
  if (ratedByDevice(project, el)) t.rating = el.symbol === "transformer" ? transformerRatingText(ratingDevice(project, el)) : deviceRatingText(ratingDevice(project, el));
  // A contact's marks go by its coil's type (v0.8 E75).
  if (el.symbol === "contact" && m?.el.symbol === "coil") t.coil = coilType(m.el);
  // A module view's title row: A3-23 · DI-8 · part of A2-5, AHU-1 outstation (controller.md §5).
  if (el.symbol === "plant-view" && el.params.pmod) t.xref = moduleTitle(project, el);
  // A module drawn more than once: where else it's drawn, after its tag (v0.6 E28). Plant is drawn once (v0.8 E88).
  if (el.symbol === "plant-view" && el.params.pmod) {
    const views = otherViewPlaces(project, el);
    if (views.length) t.views = views;
    // *SPARE* under a channel with nothing allocated to it and no wire on it here (v0.8 E144).
    const page = locate(project, el.id)?.page;
    const wired = new Set((page?.segments ?? []).flatMap((sg) => [sg.from, sg.to].filter((r) => r[0] === el.id).map((r) => r[1])));
    const shown = new Set(String(el.params.show ?? "").split(",").filter(Boolean));
    const byGroup = new Map<string, boolean>();
    for (const q of parsePlantPins(String(el.params.ppins ?? ""))) {
      if (!q.label || !shown.has(q.pin)) continue;
      byGroup.set(q.label, (byGroup.get(q.label) ?? false) || !!q.job || wired.has(q.pin));
    }
    const spare = [...byGroup].filter(([, used]) => !used).map(([g]) => g);
    if (spare.length) t.spare = spare;
  }
  // A lamp's test terminal fed from a rail by name (v0.8 E142): the rail's name over its stub.
  if (el.symbol === "lamp" && el.params.testPin === true && typeof el.params.testRail === "string" && el.params.testRail) {
    const d = project.distributions.find((x) => x.id === el.params.testRail);
    if (d) t.testRail = d.name;
  }
  // A plant view showing one of its sections (v0.8 E120): where the other is, said beside its break.
  if (el.symbol === "plant-view" && !el.params.pmod) {
    // Its maker and model, or *Generic* (v0.8 E139).
    const item = project.plant.find((x) => x.id === el.params.plant);
    const who = item ? makerModel(project, item) : "";
    if (who) t.maker = who;
    const o = otherSection(project, el);
    if (o) t.section = { other: o.other, ...(o.at ? { at: o.at.address } : {}) };
  }
  if (el.symbol === "callout" && el.params.auto !== false) t.name = String(calloutNumber(project, el));
  // An Incoming supply prints its supply's conductors' names (v0.6 E29).
  if (el.symbol === "supply" && typeof el.params.supply === "string")
    t.names = Object.fromEntries(project.distributions.filter((d) => d.supply === el.params.supply && !d.from).map((d) => [d.role, d.name]));
  if (el.symbol === "ctrlmap") t.modules = controllerMapEntries(project, String(el.params.ctrl ?? ""));
  if (el.symbol === "netmap") t.network = networkData(project);
  if (el.symbol === "revtable") t.rows = revisionRows(project);
  else if (el.symbol === "wiresizes") t.rows = wireSizeRows(project, el);
  else if (el.symbol === "bomtable") t.bom = billOfMaterials(project).map((r) => [r.sheet, r.item, r.maker, r.part, String(Math.round(r.quantity * 100) / 100), r.unit, r.tags]);
  else if (el.symbol === "legend") t.legend = legendEntries(project);
  else if (isBar(el)) {
    // On a supply: a block or rail is named after it, with its tag (CCT 4, design-wire-numbering §2).
    const d = typeof el.params.dist === "string" && el.params.dist ? project.distributions.find((x) => x.id === el.params.dist) : undefined;
    t.name = d ? [d.name, d.tag].filter((x) => x !== undefined && x !== "").join(" ") : String(el.params.name ?? "");
    // On the panel's Earth (v0.8 E149): its name as it is, the earth sign beside it; it has no number.
    if (d?.id === EARTH_DIST) t.earth = true;
    // Printed number first, the conductor's name small in brackets after it (v0.8 E36): `1 (L)`, `4 (CCT)`.
    // Ticked *Mark with name* (v0.8 E232): its name in the number's place, at its size, no brackets and no number.
    else if (d) t.barName = d.markWithName && d.name.trim() ? { number: d.name.trim(), conductor: "", marked: true } : { number: d.tag === undefined ? "" : String(d.tag), conductor: d.name };
    // Its colour, as Colour check reads it: its own, else its distribution's (v0.8 E132).
    const code = colourText(String(el.params.colour ?? "") || d?.colour);
    if (code) t.barColour = code;
    // A power rail is drawn by its supply's voltage (design-wire-numbering §4b).
    // Worked out from its supply's voltage and system (v0.6 E29): a return at its supply's weight.
    const sup = d ? project.supplies.find((x) => x.id === d.supply) : undefined;
    if (el.symbol === "rail" && sup) {
      const band = voltageBand(sup);
      if (band) t.band = band;
    }
    // Feeds of one supply side by side group by themselves (v0.8 E143): the first carries the bracket and the supply's
    // name. Side by side: on one line, each within 4 units of the next.
    if (el.params.drawsAs === "feed" && sup) {
      const page = locate(project, el.id)?.page;
      const same = (page?.elements ?? []).filter((e) => {
        if (e.symbol !== "rail" || e.params.drawsAs !== "feed" || e.pos[1] !== el.pos[1]) return false;
        const de = project.distributions.find((x) => x.id === e.params.dist);
        return de?.supply === sup.id;
      });
      const xs = same.map((e) => e.pos[0]).sort((a, b) => a - b);
      // The run of feeds el is in, each within 4 of the next.
      let from = xs.indexOf(el.pos[0]);
      let to = from;
      while (from > 0 && xs[from]! - xs[from - 1]! <= 4) from--;
      while (to < xs.length - 1 && xs[to + 1]! - xs[to]! <= 4) to++;
      if (to > from && xs[from] === el.pos[0]) t.feedGroup = { to: xs[to]! - el.pos[0], name: sup.name.toUpperCase() };
    }
  } else if (el.symbol === "link") {
    // A linked destination says what its source says, unless told not to (70).
    if (el.params.source === false && el.params.sameLabel !== false && el.links[0]) {
      const src = project.pages.flatMap((pg) => pg.elements).find((e) => e.id === el.links[0]);
      if (src?.label) t.label = resolveFields(src.label, project);
    }
    // Its wire's label, when the wire is too short to carry it (A27).
    const page = project.pages.find((pg) => pg.elements.includes(el)) ?? project.pages.find((pg) => pg.elements.some((e) => e.id === el.id));
    // Its own place (v0.8 E35), printed when it has no label: worked out as its partner's bracket is.
    if (page) t.own = linkPlace(page, el);
    const seg = page?.segments.find((s) => s.from[0] === el.id || s.to[0] === el.id);
    if (page && seg) {
      const label = wireLabelOf(project, page, seg);
      if (labelOnLinkEnd(page, seg, routeOf(page, seg), label)) t.wireLabel = label;
    }
  }
  return t;
}

/**
 * An Auto call-out's number (v0.2.1 note 6): its place among the Auto
 * call-outs on its sheet, in the order they were placed, skipping numbers
 * that call-outs numbered by hand have taken.
 */
export function calloutNumber(project: Project, el: Element): number {
  const page = project.pages.find((p) => p.elements.includes(el)) ?? project.pages.find((p) => p.elements.some((e) => e.id === el.id));
  const all = (page?.elements ?? []).filter((e) => e.symbol === "callout");
  const taken = new Set(all.filter((e) => e.params.auto === false).map((e) => Math.round(Number(e.params.n) || 1)));
  let n = 0;
  for (const e of all.filter((x) => x.params.auto !== false)) {
    do n++;
    while (taken.has(n));
    if (e.id === el.id) return n;
  }
  return 1;
}
