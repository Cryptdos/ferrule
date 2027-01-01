import { blockHalf } from "./blocks";
import { blockLines, siteLines, blockListing, blockParts } from "./runs";
import { projectMemo } from "./elementindex";
import { partLetters } from "./designations";
import { draftDiagram } from "./netdraft";
import { NET_SHEET_H } from "./networkdraw";
import { cleanSize, sizeText, EARTH_DIST, plantLabel, voltageBand, type Element, type Page, type Project } from "./model";
import { textUnits } from "./geometry";
import { textWidth } from "./textwidth";
import { drawnFromDevice, withDevice } from "./drives";
import { coilType, contactPole, isBar, madeCode, selectorPositions, ratedByDevice, ratingDevice, requireSymbol, spareChannels, type GeometryText } from "./symbols";
import { deviceRatingText, transformerRatingText } from "./devices";
import { colourText } from "./wirecolours";
import { panBusbars, panName, panWays } from "./pan";
import { numberUp, ratingAside } from "./crowding";
import { contactMade, isSwitch, isTimed, linkPlace, locate, masterOf, xrefText } from "./xref";
import { resolveFields } from "./fields";
import { shownPlate } from "./shownplate";
import { billOfMaterials, cutList, pieceNumbers } from "./schedules";
import { PANEL_SET_HEADINGS, type PanelSet, cutTableRows } from "./annotations";
import { panelRows } from "./panelrows";
import { cableCores, cableCrossings, labelOnLinkEnd, routeOf, wireLabelOf } from "./wires";
import { arrowSaid } from "./linksaid";
import { mapEntriesOf } from "./ctrlmap";
import { makerModel, moduleTitle, otherPieces, otherSection, otherViewPlaces } from "./modules";
import { contentsRows, legendEntries, revisionRows, wireSizeRows } from "./annotations";

/**
 * A part's letters for its tag (v0.9 E288): Ferrule's one set, R a relay, C a contactor, TX a transformer and the rest
 * (`designations.ts`), with no standard to pick and nothing to override. `_project` is no longer read.
 */
export function tagPrefix(el: Element, _project?: unknown): string {
  const kind = requireSymbol(el.symbol).kind(el);
  if (!kind) return "";
  // Terminals are numbered by position alone; the strip groups them.
  if (kind === "terminal" && el.symbol === "terminal") return "";
  return partLetters(kind, el);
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
 * the coil's tag, `R2-12/2`; everything else its tag as `displayTag` gives it.
 */
export function partTag(el: Element, project: Project): string {
  const tag = displayTag(el, project);
  if (el.symbol !== "contact") return tag;
  const m = masterOf(project, el);
  // A contact apart from its switch is its switch's tag and its pole, as a relay's are (v0.8 E363): S1-61/2.
  return m && (m.el.symbol === "coil" || isSwitch(m.el)) && tag ? `${tag}/${contactPole(el, isTimed(project, el))}` : tag;
}

/** Everything an element needs to draw its texts. */
/** The label a contactor's main contacts print from their coil (v0.8 E362): only where their own is empty. */
export function mainContactsCoilLabel(project: Project, el: Element): string {
  if (el.symbol !== "isolator" || el.params.function !== "contactor" || el.label.trim()) return "";
  const m = masterOf(project, el);
  return m?.el.label ? resolveFields(m.el.label, project, { el: m.el.id }) : "";
}

export function elementTexts(el: Element, project: Project): GeometryText {
  // Once a redraw for each part of a settled project (v0.8 E234): the canvas, the sheet and the text room all ask.
  return projectMemo(project, el, "texts", () => {
    // Its words, then where they've room (v0.9 E244): a loose terminal's number, a rating with something in its way.
    const t = textsMade(el, project);
    const page = el.symbol === "terminal" || el.symbol === "plant-view" || t.rating || el.params.rating ? locate(project, el.id)?.page : undefined;
    if (!page) return t;
    // A plant's name beside its box stands clear of the boundary's block, where the box is over it.
    if (el.symbol === "plant-view") {
      if (page.boundaryY === null) return t;
      const at = page.boundaryY - el.pos[1];
      return { ...t, strip: [at - blockHalf(page), at + blockHalf(page)] };
    }
    const texts = (e: Element) => textsMade(e, project);
    const up = numberUp(page, el, texts);
    const aside = !up && ratingAside(page, el, texts);
    return up || aside ? { ...t, ...(up ? { up } : { aside }) } : t;
  });
}
const textsMade = (el: Element, project: Project): GeometryText => projectMemo(project, el, "words", () => elementTextsOf(el, project));
function elementTextsOf(el: Element, project: Project): GeometryText {
  const m = masterOf(project, el);
  const masterTag = m ? displayTag(m.el, project) : "";
  // Which way of a pan assembly it's on, with *Show pan ways* (v0.9 E153): *F3 · 1L1*.
  const way = project.showPanWays ? panWays(project).get(el.id)?.name : undefined;
  const t: GeometryText = { tag: partTag(el, project) + (way ? ` · ${way}` : ""), xref: xrefText(project, el, masterTag), label: resolveFields(el.label, project, { el: el.id }) };
  // A contact apart from its selector prints the positions it's made in beside it (v0.8 E363): *I*, *0 + II*.
  if (m?.el.symbol === "selector" && el.symbol === "contact") t.code = madeCode(selectorPositions(m.el), contactMade(project, el));
  // A contactor's main contacts print their coil's label where their own is empty, and follow it (v0.8 E362).
  const coilLabel = mainContactsCoilLabel(project, el);
  if (coilLabel) Object.assign(t, { label: coilLabel, fromCoil: true });
  if (isTimed(project, el)) {
    // Its coil's timing, from the coil's device where that sets one (v0.8 E291).
    const coil = withDevice(project, masterOf(project, el)!.el);
    t.timed = typeof coil.params.mode === "string" ? coil.params.mode : "on";
  }
  // What the part's device sets that changes no terminal (v0.8 E291): drawn as the device has it.
  const fromDevice = drawnFromDevice(project, el);
  if (fromDevice) t.params = fromDevice;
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
    const spare = spareChannels(el, wired);
    if (spare.length) t.spare = spare;
  }
  // One of the panel's label plates (v0.9 E926): as big as it is there.
  const plate = shownPlate(project, el);
  if (plate) t.plate = { w: plate.it.w, h: plate.it.h };
  // A lamp's test terminal fed from a rail by name (v0.8 E142): the rail's name over its stub.
  if (el.symbol === "lamp" && el.params.testPin === true && typeof el.params.testRail === "string" && el.params.testRail) {
    const d = project.distributions.find((x) => x.id === el.params.testRail);
    if (d) t.testRail = d.name;
  }
  // A lamp's colour from its device, where the device sets one (v0.8 E264, R46): its own is kept under it.
  if (el.symbol === "lamp" && el.device) {
    const c = project.devices?.find((d) => d.id === el.device)?.colour;
    if (c) t.lampColour = c;
  }
  // A plant view showing one of its sections (v0.8 E120): where the other is, said beside its break.
  if (el.symbol === "plant-view" && !el.params.pmod) {
    // Its maker and model, or *Generic* (v0.8 E139).
    const item = project.plant.find((x) => x.id === el.params.plant);
    const who = item ? makerModel(project, item) : "";
    if (who) t.maker = who;
    const o = otherSection(project, el);
    if (o) t.section = { other: o.other, ...(o.at ? { at: o.at.address } : {}) };
    // Drawn in pieces (E743): each says where the others are, so finding one says there's more.
    // More than one in a place are *OTHERS* (E795, ruled 30 Dec 2026, 19:20).
    const rest = otherPieces(project, el).map((x): [string, string] => [x.points.length > 1 ? "OTHERS" : x.points[0]!.toUpperCase(), x.at ? `ON ${x.at.address}` : "NOT DRAWN"]);
    if (rest.length) t.pieces = rest;
  }
  if (el.symbol === "callout" && el.params.auto !== false) t.name = String(calloutNumber(project, el));
  // An Incoming supply prints its supply's conductors' names (v0.6 E29).
  if (el.symbol === "supply" && typeof el.params.supply === "string")
    t.names = Object.fromEntries(project.distributions.filter((d) => d.supply === el.params.supply && !d.from).map((d) => [d.role, d.name]));
  if (el.symbol === "ctrlmap") t.modules = mapEntriesOf(project, el);
  // The network sheet prints the Draft (v0.9 E666), drawn from the concept: its part, a sheet high, at its width.
  if (el.symbol === "netmap") {
    const n = (v: unknown, d: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, typeof v === "number" && Number.isFinite(v) ? Math.round(v) : d));
    t.draft = draftDiagram(project, n(el.params.width, 146, 40, 150), { height: NET_SHEET_H, part: n(el.params.part, 1, 1, 20) });
  }
  if (el.symbol === "sitelan") t.run = siteLines(project, String(el.params.net ?? ""));
  if (el.symbol === "run") {
    t.run = blockLines(project, String(el.params.run ?? ""));
    // A set its block lists (v0.8 E329, E337: *List each* and *Columns* in the block's Properties): its rows.
    const parts = blockParts(project, String(el.params.run ?? ""), blockListing(el));
    if (parts.some((x) => "rows" in x)) t.runParts = parts;
  }
  // The panel's data or build notes (v0.9 E14), held once on the project: the rows ticked for this table (v0.9 E537: one
  // value a row, two ticks), and its heading; a row that's one of the panel's settings prints the panel's (v0.9 E457).
  if (el.symbol === "paneldata") {
    const which: PanelSet = el.params.which === "build" ? "build" : "panel";
    t.rows = panelRows(project)
      .filter((r) => r[which])
      .map((r) => [r.name, r.value]);
    t.name = PANEL_SET_HEADINGS[which];
  }
  if (el.symbol === "revtable") t.rows = revisionRows(project);
  else if (el.symbol === "wiresizes") t.rows = wireSizeRows(project, el);
  else if (el.symbol === "contents") t.rows = contentsRows(project);
  else if (el.symbol === "bomtable") t.bom = billOfMaterials(project).map((r) => [r.sheet, r.item, r.maker, r.part, String(Math.round(r.quantity * 100) / 100), r.unit, r.tags]);
  // The cut list (v0.8 E382), kept up as the bill of materials is.
  else if (el.symbol === "cutlist") t.cut = cutTableRows(cutList(project), pieceNumbers);
  else if (el.symbol === "legend") t.legend = legendEntries(project);
  else if (isBar(el)) {
    // On a supply: a block or rail is named after it, with its tag (CCT 4, design-wire-numbering §2).
    const d = typeof el.params.dist === "string" && el.params.dist ? project.distributions.find((x) => x.id === el.params.dist) : undefined;
    t.name = d ? [d.name, d.tag].filter((x) => x !== undefined && x !== "").join(" ") : String(el.params.name ?? "");
    // On the panel's Earth (v0.8 E149): its name as it is, the earth sign beside it; it has no number.
    if (d?.id === EARTH_DIST) t.earth = true;
    // Printed number first, the conductor's name small in brackets after it (v0.8 E36): `1 (L)`, `4 (CCT)`.
    // Ticked *Mark with name* (v0.8 E232): its name in the number's place, at its size, no brackets and no number.
    else if (d) {
      t.barName = d.markWithName && d.name.trim() ? { number: d.name.trim(), conductor: "", marked: true } : { number: d.tag === undefined ? "" : String(d.tag), conductor: d.name };
      // A pan's own line (v0.9 E396), with *Show pan ways*: its end's name carries the pan's, read from its incomer.
      const pan = project.showPanWays ? projectMemo(project, project, "panBusbars", () => panBusbars(project)).get(d.id) : undefined;
      if (pan) t.barName.pan = panName(pan.asm);
    }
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
    // A feed's name sits on the side of its point away from its wire (v0.8 E233): wire down, name above; up, below;
    // to the right, at the left; to the left, at the right. With no wire yet, above.
    // Feeds of one supply group by themselves (v0.8 E143, E233): in a row or in a column, each within 4 units of the
    // next, their wires leaving the same way. The first (leftmost, or highest) carries the bracket and the supply's name.
    if (el.params.drawsAs === "feed" && sup) {
      const page = locate(project, el.id)?.page;
      const side = page ? feedSide(page, el) : "above";
      t.feedSide = side;
      const row = side === "above" || side === "below";
      const same = (page?.elements ?? []).filter((e) => {
        if (e.symbol !== "rail" || e.params.drawsAs !== "feed") return false;
        if (row ? e.pos[1] !== el.pos[1] : e.pos[0] !== el.pos[0]) return false;
        const de = project.distributions.find((x) => x.id === e.params.dist);
        return de?.supply === sup.id && feedSide(page!, e) === side;
      });
      const at = (e: Element) => (row ? e.pos[0] : e.pos[1]);
      const sorted = [...same].sort((a, b) => at(a) - at(b));
      const vs = sorted.map(at);
      // The run of feeds el is in, each within 4 of the next.
      let from = vs.indexOf(at(el));
      let to = from;
      while (from > 0 && vs[from]! - vs[from - 1]! <= 4) from--;
      while (to < vs.length - 1 && vs[to + 1]! - vs[to]! <= 4) to++;
      if (to > from && vs[from] === at(el)) {
        const width = row ? 0 : Math.max(...sorted.slice(from, to + 1).map((e) => feedNameWidth(project, e)));
        t.feedGroup = { to: vs[to]! - at(el), name: sup.name.toUpperCase(), ...(row ? {} : { column: true, width }) };
      }
    }
  } else if (el.symbol === "screen") {
    // E687: where its cores cross it, and its words: type, cores as counted, size.
    const page = project.pages.find((pg) => pg.elements.includes(el)) ?? project.pages.find((pg) => pg.elements.some((e) => e.id === el.id));
    if (page) {
      const type = String(el.params.cable ?? "").trim();
      const size = cleanSize(String(el.params.size ?? ""));
      const n = cableCores(project, page, el);
      const counted = size || el.params.screened !== true;
      t.cable = { xs: cableCrossings(page, el).map((c) => c.x), text: [type, counted && n && (type || size) ? `${n}C` : "", size ? sizeText(size) : ""].filter(Boolean).join(" ") };
    }
  } else if (el.symbol === "link") {
    // A linked destination says what its source says, unless told not to (70); with nothing typed, each says what its
    // wire lands on at the other end (v0.9 E860).
    const says = arrowSaid(project, el);
    if (says) t.label = says.text;
    // Its wire's label, when the wire is too short to carry it (A27).
    const page = project.pages.find((pg) => pg.elements.includes(el)) ?? project.pages.find((pg) => pg.elements.some((e) => e.id === el.id));
    // Its own place (v0.8 E35), printed when it has nothing to say: worked out as its partner's bracket is.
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
function calloutNumber(project: Project, el: Element): number {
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

/** Which side of its point a feed's name goes (v0.8 E233): away from the way its wire leaves. With no wire, above. */
export function feedSide(page: Page, el: Element): "above" | "below" | "left" | "right" {
  const seg = page.segments.find((s) => s.from[0] === el.id || s.to[0] === el.id);
  if (!seg) return "above";
  const pts = routeOf(page, seg);
  const run = seg.from[0] === el.id ? pts : [...pts].reverse();
  const a = run[0];
  const b = run.find((q) => a && (q[0] !== a[0] || q[1] !== a[1]));
  if (!a || !b) return "above";
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  if (Math.abs(dy) >= Math.abs(dx)) return dy > 0 ? "above" : "below";
  return dx > 0 ? "left" : "right";
}

/** How wide a feed's name is, its number and earth sign included (v0.8 E233): for a column's bracket, beyond the widest. */
function feedNameWidth(project: Project, el: Element): number {
  const d = project.distributions.find((x) => x.id === el.params.dist);
  if (!d) return 0;
  const marked = d.markWithName && d.name.trim();
  const num = marked || d.tag === undefined ? "" : String(d.tag);
  return textWidth(d.name, textUnits("tag")) + (num ? textWidth(num, textUnits("detail")) + 0.3 : 0) + (d.id === EARTH_DIST ? 2 : 0);
}
