/**
 * Project data model (DESIGN.md §4). Store the meaning, not the drawing:
 * graphics are rebuilt from this data by the symbol library.
 */
import type { PlateArrow, PlateColour, PlateSymbol } from "./plates";
import type { Rotation, Vec } from "./geometry";
import type { ProjectDevice } from "./devices";
import type { TermFiguresOwn } from "./termrules";

export const FORMAT = "ferrule";
/**
 * What a file must hold. Moved on by any build that changes it (v0.5 A30): a
 * file of any other number isn't opened, and says which Ferrule it needs.
 * 4: v0.5 step 0, the test-build mapping dropped.
 * 5: v0.5 step 4a, one Contact and one Coil (contact-no, -nc, -co and timer-coil gone).
 * 6: v0.5 step 4b, a selector's changeover on the whole switch, 4 positions.
 * 7: v0.5 step 4c, a motor's picture is its type.
 * 8: v0.5 step 5, no numbering settings (position only; strips follow on).
 * 9: v0.5 step 6a, a supply's tag; a link arrow has no distribution or typed reference.
 * 10: v0.5 step 6b, a device's ways (distribution blocks).
 * 11: v0.5 step 6c, no distributions on an incoming supply or a plant's supply out.
 * 12: v0.5 step 7a, a wire's label is placed as one (labelAt).
 * 13: v0.5 step 7b, link ends in place of link arrows (symbol link).
 * 14: v0.5 step 8a, a point's form can be none yet; plant has no Enabled by or Source.
 * 15: v0.5 step 8c, a module can be an adapter; a plant's mark is a picture or Other with letters.
 * 16: v0.5 step 8d, a device is picked for a part, a strip or a plant item, not for what's placed on a GA.
 * 17: v0.5 step 8d, what a thing takes, gives and draws is on its device; an incoming supply's gives is a value and AC or DC.
 * 18: v0.5 step 9, a backplate sheet's size is its enclosure's, its plate inside, positions measured from the plate.
 * 19: v0.5 step 10c, a project says how often a backup copy is taken and how many are kept.
 * 20: v0.6 step 4a, a wire's colour is held by each leg; no functions and no table of colours by function.
 * 21: v0.6 step 4c, supplies hold their conductors (role, name, tag, colour); an incoming supply picks a supply.
 * 22: v0.6 step 5a, each terminal of a point has a role, set by hand; a plant's terminal can be a plant common.
 * 23: v0.6 step 5b, a module's channel can be a universal input or a universal IO.
 * 24: v0.6 step 5d, a point's signal is one of the lists, a channel's too.
 * 25: v0.6 step 6c, a follow's delay says what it holds back.
 * 26: v0.6 step 7a, a device's Takes and Gives say AC or DC, and may say neither yet.
 * 27: v0.6 step 7c, a terminal can be shown as a port; a wire can be in a cable.
 * 28: after v0.6 step 7, E49, a supply's switched lines: a conductor switched from another.
 * 29: v0.7 step 1a, a rail's or block's name at each end can be moved (namesAt).
 * 30: v0.7 step 3a, a terminal's number is a whole number, its name its id; Hide terminal numbers.
 * 31: v0.8 step 3a (E31), a terminal can have no number (kept under `~#1`); a port never holds one.
 * 32: v0.8 step 5 (E1, E5), a label plate's number and the highest given; a door device's legend side.
 * 33: v0.8.x step 3 (E40), a part's rating has a place of its own (ratingAt).
 * 34: v0.8.x step 6 (E38), a Wire sizes table holds rows added by hand (sizeRows), in place of its Signals and Earth fields.
 * 35: v0.8.x4 step 1a (E92), a leg says whether its colour was set by hand (colourSet); one that doesn't is *Auto*.
 * 36: v0.8.x4 step 2b (E94), a module view holds its first channel and a count (first, count), its terminals worked out from them.
 * 37: v0.8.x5 step 2a (E102), a supply's system can be AC control (+V and 0V, checked as AC).
 * 38: v0.8.x5 step 4 (E107), a device's rated current and what prints with it (ratedA, prints).
 * 39: v0.8.x5 step 5b (E114), every device has a serial; a project device no longer says it came from the library.
 * 40: v0.8.x5 step 6b (E113), rows pinned in Simulate's panel (simPins).
 * 41: v0.8.x5 step 7 (E112), a plant's power (power, powerPoints) in place of powerByOthers; a plant view's Shows.
 * 42: v0.8.x5 step 8 (E115), a door handle freed from its body (free).
 * 43: v0.8.x7 step 2 (E7), the project's serial number (project.serialNo).
 * 44: v0.8.x7 step 4 (E136), a coil's tag has a place of its own (tagAt).
 * 45: v0.8.x8 step 6a (E142), a lamp's test feed from a rail by name (testRail); with what steps 4 and 5 added: a
 *     contact's pole set by hand (poleByHand), a rail's slid colour codes (codesAt), Generic (generic), a plant view's
 *     Text (ptext), a controller's module views' name (nameAt).
 * 46: v0.8.x8 step 6b (E143), a rail's Draws as (drawsAs): Rail or Feed.
 * 47: v0.8.x8 step 6c (E149), the built-in Earth conductor every file holds (EARTH_DIST) and the earth bar on the
 *     layout (GaItem kind "earthbar", with points (its ways), hole (its thread) and device).
 * 52: v0.8.x10 step 2a (E238), a wire's Number (numberWay).
 * 53: v0.8.x10 step 3 (E247), *Generic* read from the device: a plant's generic tick gone.
 * 54: v0.8.x10 step 5b (E254), an earth bar is its thread and its ways: no thickness, its size worked out.
 * 55: v0.8.x10 step 9a (E267, E264), a plant device has terminals, a row each; a lamp device can set its colour.
 * 56: v0.8.x11 step 3 (E276), a wire's colour has a place of its own along it (colourAt).
 * 57: v0.8.x11 step 4a (E286), a DIN rail keeps the way it runs (upright), as trunking does.
 * 58: v0.8.x11 step 6a (E291), a device sets what its part is: timing, code, auxiliaries, positions, a lamp's T, ….
 * 59: v0.8.x11 step 7c (E293), a plant and a plant device can be a network switch (netSwitch).
 * 60: v0.8.x12 step 1 (E295), a network's runs: sets of devices on it with no plant made for each.
 * 61: v0.8.x12 step 2 (E295), a run's block on a sheet (symbol `run`).
 * 62: v0.8.x12 step 5 (E23), a label plate's colour, symbol, fixing and second line's height.
 * 63: v0.8.x12 step 7b (E296), a door lamp's or push button's legend through its plate.
 * 64: v0.8.x13 step 4 (E297), a device's door cut-out.
 * 65: v0.8.x13 step 5 (E307), a door device's own legend plate: colour, fixing, holes.
 * 66: v0.8.x13 step 8 (E316a), a device a terminal (stripDevices goes); a strip's ends and markers; a terminal device's levels and conductor size.
 * 67: v0.8.x13 step 12 (E299, E302), a network's sets in place of its runs; what a set is, typed; the return tick on the network.
 * 68: v0.8.x13 step 14 (E323), the network the controller sits on, and what's beyond it.
 * 69: v0.8.x13 step 15 (E324), network equipment and its ports; netSwitch goes from plant and devices.
 * 70: v0.8.x14 step 2 (E330), equipment kinds, a port's connector and power.
 * 71: v0.8.x14 step 3 (E329), a set's names and *List each on its block*.
 * 72: v0.8.x15 step 5b (E337), *List each* and *Columns* move from a set to its block (`list`).
 * 73: v0.8.x16 step 10 (E345), a block's `list` holds each set's *Rows* in place of its *Columns*.
 * 74: v0.8.x16 step 12a (E363), a selector's poles as its positions table (`made`), no *Changeover*; a contact
 *     driven by a selector or a push button, its positions made (`made`); a selector's table on the sheet (`table`).
 * 75: v0.8.x16 step 13 (E376), a detail made on an item keeps it (`around`).
 * 78: v0.9 step 1a (v0.9 E1), a panel's surfaces apart from its sheets (`surface`), kept after every sheet.
 * 79: v0.9 step 1b (v0.9 E1), a view of a whole surface on a layout sheet (a frame's `surface`, `plain`).
 * 80: v0.9 step 3 (v0.9 E3), a device's mounting as ticks (`mounting` a list); a placed part's own (`mount`).
 * 88: v0.9.x step 29a (v0.9 E12), the panel on one canvas at 1 to 1: a surface's place on it (`place`).
 * 89: v0.9.x step 29b (v0.9 E12), a surface locked in place on the canvas (`locked`).
 * 90: v0.9.x step 31 (v0.9 E14), the panel data and build notes held once on the project (`panelData`, `buildNotes`),
 *     a Panel data table showing one of them (`which`) in place of rows of its own.
 * 91: v0.9.x step 33 (v0.9 E18), trunking's depth (`depth`), set beside its width.
 * 92: v0.9.x3 step 4 (v0.9 E74), a terminal device's connection (`connection`): screw, spring clamp or push-in.
 * 93: v0.9.x3 step 5 (v0.9 E75), jumpers (`jumpers`), each across neighbouring terminals of a strip.
 * 94: v0.9.x4 step 6, a digital input's voltages as any voltage typed with AC or DC (`diWets`, `diReads`, a signal:
 *     v0.9 E133); a plant's, a module's or a point's set-up steps cleared to come back to (`todo`: v0.9 E132).
 * 95: v0.9.x4 step 7 (v0.9 E109), the mark-out spacing (`layoutRules.markSpacing`).
 * 96: v0.9.x4 step 10 (v0.9 E103), the kinds of a terminal device's levels under its upper one (`below`).
 * 97: v0.9.x4 step 11 (v0.9 E85, E150), the panel's enclosure held once (`panel`), its top, its bottom and its internal
 *     walls' faces as surfaces, a backplate's compartment by where it is (`at`, in place of the door it's `behind`).
 * 98: v0.9.x4 step 12 (v0.9 E90), a modular door's doors each where it is (`doors`, in place of `columns`).
 * 99: v0.9.x4 step 13 (v0.9 E119), no spare sheets (`spare`): a sheet of annotations, views and details is a Layout sheet.
 * 100: v0.9.x4 step 16 (v0.9 E93, E96, E98, E142), an isolator's device's handle's own size and colours, *Door edge clearance*.
 * 101: v0.9.x4 step 18 (v0.9 E151, E158), a selector's and a switch disconnector's device's *Style*.
 * 102: v0.9.x4 step 19 (v0.9 E156), a push button's device's *Illuminated*, its lamp linked to it.
 * 103: v0.9.x4 step 20 (v0.9 E153), a pan assembly on a layout (GaItem kind "assembly"), its device's `pan`, *Show pan ways*.
 * 105: v0.9.x4 step 24 (v0.9 E161, E162), a switched neutral, a conductor's *Number by terminal* (`numberByTerminal`).
 * 106: v0.9.x4 step 27 (v0.9 E159), a Picture's `shot`: how it was taken of the 3D view, for *Retake*.
 * 107: v0.9.x5 step 7 (v0.9 E179, E206), an end clamp's device's *Holds the strip's marker* (`holdsMarker`); the widths
 *     of end clamps, end plates and marker carriers with no device (`layoutRules.clampW`, `plateW`, `carrierW`).
 * 108: v0.9.x5 step 9 (v0.9 E187), a switch disconnector's *Style* *Block*; a pan's incomer's place for one, its size (`incomerW`, `incomerH`).
 * 109: v0.9.x5 step 11 (v0.9 E203, E190), how far the panel's backplates stand off its back (`standoff`), and whether it has a mounting frame (`frame`).
 * 110: v0.9.x5 step 15 (v0.9 E194), a socket outlet's device's *Gangs* and *RCD* (`gangs`, `rcd`).
 * 111: v0.9.x5 step 16 (v0.9 E195), what a plant's device is drawn as in 3D (`model3d`).
 * 112: v0.9.x5 step 17 (v0.9 E196), a metal shelf on a layout (GaItem kind "shelf"), and a part set to stand on it (`stands`).
 * 113: v0.9.x6 PR 2, no Motor part: a motor is plant with that mark (v0.9 E216); a socket outlet's *Gangs*, *Built in*
 *     and *Allow for* on the part, its device gone (v0.9 E219); no metal shelf (`shelf`): a generic part with a *Depth*
 *     (`depth`), which a part can stand on (v0.9 E226).
 * 114: v0.9.x6 PR 4, no *Pilot* in the rules of thumb (v0.9 E242); *Second label* there (`layoutRules.secondLabel`, v0.9 E253); the finishing checks (`finishingChecks`, v0.9 E256).
 * 115: v0.9.x6 PR 5, a plant or module view keeps the terminals it draws that are no longer on its plant or module,
 *     crossed out, under keys of their own (`!13` in `show`, `terms` and `ppins`), with their wires (v0.9 E232); a
 *     point keeps the channel its module lost (`channelWas`), and the module how that was set up (`lost`).
 * 116: v0.9.x6 PR 6, a section template keeps its terminals' jumpers and its wires' sizes (v0.9 E230); which of its
 *     sides a panel's gland plates are on, and whether it has a rain canopy (`panel.glandPlates` and
 *     `canopy`, v0.9 E259, E263).
 * 117: v0.9.x7 PR 1, a module's point whose form was set by hand on it (`formByHand`, v0.9 E299).
 * 118: v0.9.x7 PR 2, Ferrule's own letters: no designation standard or overrides (`designation`), and no plant classes
 *     (v0.9 E288).
 * 119: v0.9.x7 PR 3, the resistance curves controllers read (`signal`: 10K3A1 and the rest, v0.9 E313).
 * 120: v0.9.x7 PR 5, a controller's *Spare IO wanted* (`spareWanted`, v0.9 E317); a module device's commons
 *     (`commons`, v0.9 E330); *Suggest*'s answers (`suggest`, v0.9 E298).
 * 121: v0.9.x7 PR 6, a part's way on a pan assembly and a pan's incomer, set in Draft (`panWay`, `panIncomer`, v0.9
 *     E277); a breaker device's *Style* *Moulded case* (`mccb`, v0.9 E268); an oval cut-out (`120 x 40 oval`, v0.9 E279);
 *     a generic part's *Shape* (`shape`, v0.9 E285); *Second label* on the trunking unless set (`secondLabel`, v0.9 E286);
 *     a label plate's text *Split* (`textAt`, v0.9 E287).
 * 122: v0.9.x7 PR 7, a terminal device's *Colour* (`colour`, v0.9 E273); a contactor's *Built-in auxiliaries*
 *     (`builtInAux`, v0.9 E276); network equipment's *Style* *Converter* (`converter`, v0.9 E282); which leaf of a
 *     two-leaf door has its lock (`lockLeaf`, v0.9 E280); *Fixing inset* and *Fixing spacing* gone, as no rail's or
 *     trunking's fixings are counted (`fixInset`, `fixSpacing`, v0.9 E342); an earth bar's thread *M4* (`hole`,
 *     `thread`, v0.9 E343); a strip's end plates taken off by hand (`platesOff`, v0.9 E344).
 * 123: v0.9.x8 PR 3, a revision's *Status* one of five, no free text (`status`, v0.9 E377).
 * 124: v0.9.x8 PR 4, *Second label* gone from the rules of thumb, a device's one label on the trunking above it
 *     (`layoutRules.secondLabel`, v0.9 E345).
 * 125: v0.9.x8 PR 5, a contactor's device's added contact block, its size proud and its part (`auxBlockD`,
 *     `auxBlockPart`, v0.9 E276); a generic part's *Louvre* shape (`shape`, v0.9 E358).
 * 126: v0.9.x10 PR 1, terminal strips as data on their rails (v0.9 E397, E398): a rail's strips, each its blocks and
 *     gaps in rail order, a block's levels, each level's function, connections and the numbers on them, its size,
 *     connection, colour, cover, note and part number, and its strip's jumpers (`GaItem.strips`); each strip's settings
 *     and default block (`strips`, `groupMarkers`, v0.9 E405); the terminal table's figures in the rules of thumb
 *     (`layoutRules.terminals`, v0.9 E399). Gone: a strip as a layout item (`strip`, `seen`), terminal and strip-part
 *     devices (`terminal`, `fuseTerminal`, `disconnectTerminal`, `earthTerminal`, `endClamp`, `markerCarrier`,
 *     `endPlate`, `jumper`), the old strip set-up, Draft's jumpers (`jumpers`) and a template's.
 * 127: v0.9.x11 PR 1, a value typed in the plant grid that isn't right, kept as typed on its point or plant (`typed`,
 *     v0.9 E419); a description that follows its tag (`descByTag`) and each tag shape's pattern (`tagPatterns`, v0.9
 *     E296).
 * 128: v0.9.x13 PR 4, Panel data drives the panel (v0.9 E457): its *Enclosure* row keeps only what follows the panel's
 *     size, and *Gland plate* and *Weather protection* keep nothing of their own, the panel's settings printed in their
 *     place; a *Mounting frame* row (`frame`). A strip taken off its rail keeps its blocks and jumpers with its
 *     settings (`strips[name].off`, v0.9 E461). A strip's field side either way round on its rail (`turned`, v0.9
 *     E479).
 * 129: v0.9.x13 PR 5, a block's number markers on or off (`marker`, v0.9 E449); a block's one cover, its flash cover,
 *     ticked or not (`flash`, v0.9 E476), where it had three forms (`cover`: a clip-on cover, a flash marker, a cover
 *     across a group).
 * 130: v0.9.x13 PR 7, a terminal's note for the builder (`params.builderNote`, v0.9 E484).
 * 131: v0.9.x14 PR 5, the panel data and build notes as one set of rows (`panelData`, v0.9 E537): one value a row, its two
 *     ticks (`panel`, `build`), and no `buildNotes`; a surface's scale its first view's on a sheet (v0.9 E534).
 * 132: v0.9.x14 PR 6, a block's *Note* gone (`note`) and a spare's note for the builder on it (`builderNote`, v0.9 E553);
 *     a strip's markers on both sides, or the field side said apart from the project's (`markers`, v0.9 E556).
 * 133: v0.9.x15 PR 1, the main poles last set or placed for each isolator function, kept with the project (`poles`,
 *     v0.9 E602).
 * 134: v0.9.x15 PR 2, a point's terminal's role *FE*, drawn only (`fe`, v0.9 E611).
 * 135: v0.9.x15 PR 3, a power point's voltage, held in its `signal` (v0.9 E611).
 * 136: v0.9.x15 PR 7, a tag's pattern as the description generator reads it (v0.9 E597 to E634): an ending's parts each a
 *     place, counted from its end (`end2`, v0.9 E618); a pattern keyed by its family's first part and layout (`FCU-·-·…`,
 *     v0.9 E612, E631); the plant whose description taught it (`from`, v0.9 E620); a pattern read to review before it's
 *     set (`tagReview`, v0.9 E623).
 * 137: v0.9.x15 PR 8, a plant's *Description* step cleared, kept as still to set till it has a description (`todo`'s
 *     `desc`, v0.9 E601); a description inferred from its pattern set as it reads, *kept* no longer made (`descByTag`
 *     *worked* alone, v0.9 E619).
 * 138: v0.9.x15 PR 9, network equipment of three kinds, an older kind kept and read as a converter, and an interface of
 *     the kind *KNX TP* (`knx`, v0.9 E662); a network equipment device's interfaces and its kind (`ports`, `equipKind`,
 *     v0.9 E669); an interface's upstream mark and the one a converter links up by (`upstream`, `upFrom`, v0.9 E663).
 * 139: v0.9.x15 PR 10, the network concept (`design-network.md` §9): what a thing's plugged into on its LAN
 *     (`pluggedInto`, v0.9 E668), unit loads (`unitLoad`, a network's `masterUL`), the site's `uplinks`, a set's tags as
 *     ranges (`pattern`, v0.9 E671), and which ports can be bridged, the mosts a ring and a chain take, a ring closed back
 *     and a set wired as a chain or a ring (`bridges`, `ringMost`, `chainMost`, `ringBack`, `wiredAs`, v0.9 E677 B).
 */
export const FORMAT_VERSION = 139;

export type ParamValue = string | number | boolean;

export interface ProjectInfo {
  title: string;
  panelName: string;
  client: string;
  jobNo: string;
  drawingNo: string;
  drawnBy: string;
  drawnDate: string;
  checkedBy: string;
  checkedDate: string;
  /**
   * The panel's serial number (v0.8 E7): ten digits made once at random when the project is made, written 3-4-3
   * (`482-1390-576`). Never typed: a copy gets a new one, a rename or a restored backup keeps it.
   */
  serialNo: string;
}

/** A row of a Wire sizes table added by hand (v0.8 E38): a name, a colour (as a wire's, `BuWh`) and a size that can be empty. */
export interface WireSizeRow {
  name: string;
  colour: string;
  size: string;
}

export interface Element {
  id: string;
  /** Symbol id from the symbol library. */
  symbol: string;
  /** Component tag. Empty until numbered or typed; shown as `prefix?`. */
  tag: string;
  /** Free text shown under the tag, e.g. "POWER ON". */
  label: string;
  /** Origin in grid units. */
  pos: Vec;
  rot: Rotation;
  /** Flipped top to bottom (before rotating): a contact drawn upside down still reads right. */
  flip?: boolean;
  zone: "internal" | "external";
  /** Its label block (tag and label; a plant view's text under its box) moved by this much from its place (v0.4.x T14). */
  labelAt?: Vec;
  /** Its rating, a block of its own, moved by this much from its place (v0.8 E40). */
  ratingAt?: Vec;
  /** A coil's tag, drawn in its box and dragged by itself (v0.8 E136), moved by this much from its place. */
  tagAt?: Vec;
  /** A power rail's or distribution block's name at each end, moved by this much from its place (v0.7 E13). */
  namesAt?: { left?: Vec; right?: Vec };
  /**
   * A power rail's colour code at each end, slid along the rail by this much from its place, apart from its name
   * (v0.8 E155).
   */
  codesAt?: { left?: number; right?: number };
  /** A Wire sizes table's rows added by hand, under its supplies' (v0.8 E38): printed text, read by nothing. */
  sizeRows?: WireSizeRow[];
  /** Symbol-specific settings (lamp colour, rail label, pole count…). */
  params: Record<string, ParamValue>;
  /** Linked elements (coil ↔ contacts). Filled in by milestone 4. */
  links: string[];
  /** The real device it is, from the project's device table (v0.5 A70): picked in Design's Devices view. A terminal's is its strip's. */
  device?: string;
}

/** A terminal on an element: [element id, terminal name]. */
export type TerminalRef = [string, string];

export interface Segment {
  id: string;
  /** Conductor (potential) this wire belongs to. Derived. */
  conductor: string;
  from: TerminalRef;
  to: TerminalRef;
  /** "auto" routes are recomputed by the router; "manual" keep their points. */
  route: "auto" | "manual";
  /** Polyline in grid units, first and last points on the terminals. */
  points: Vec[];
  /**
   * A field wire (out to plant) rather than panel wiring. Unset: decided by
   * whether it has an end outside the panel boundary.
   */
  field?: boolean;
  /**
   * Print the wire number here. Unset: the usual rule (printed, except on
   * field wires). The drafter can turn it off to cut clutter, or on for a
   * field wire.
   */
  showNumber?: boolean;
  /**
   * This leg's core colour (v0.6 E4), as an IEC 60757 code written "Bu",
   * "GnYe"…: a leg is one drawn wire, and each holds its own. Unset: none.
   * Filled in from what it's connected to (`fillColours`) unless set by hand (v0.8 E92).
   */
  colour?: string;
  /** Its colour (or none) was set by hand (v0.8 E92): nothing automatic changes it. Unset: *Auto*. */
  colourSet?: boolean;
  /** Print the core colour here. Unset: printed on a panel wire that has one, not on a field wire (v0.7 E11). */
  showColour?: boolean;
  /** Where its number (with its size and cable) sits along it, 0–1 of its drawn length (v0.5 A26). Unset: its usual place. */
  labelAt?: number;
  /**
   * Where its colour sits along it, 0–1 of its drawn length, slid on its own (v0.8 E276): on its side of the wire, across
   * from where the number reads. Unset: beside the number, as E272 places it.
   */
  colourAt?: number;
  /**
   * How its number reads beside an upright run (v0.8 E238): *Across*, upright on its left, or *Along*, up the wire.
   * Unset: *Auto*, on its left where it has room, else along. Its colour goes with it (E239).
   */
  numberWay?: "across" | "along";
}

/**
 * What a terminal block's level is (v0.9 E397): a feed-through, a fused level, a disconnect or an earth, any level any
 * function (turning v0.9 E103 round). Its terminal's *Function* in Draft says what the drawing means (V1); the level is
 * what's built, and they can differ (Check says so, v0.9 E411).
 */
export type TermFn = "feed" | "fuse" | "disconnect" | "earth";
/** A block's connection (v0.9 E397): push-in or screw. */
export type TermConnection = "push" | "screw";
/**
 * A level's connection by its side (v0.9 E397, 17:08), field side first, as the *Terminals* window's columns name them:
 * *Field 1*, *Field 2*, *Panel 1*, *Panel 2*.
 */
export type TermConn = "f1" | "f2" | "p1" | "p2";

/** One level of a terminal block (v0.9 E397), upper first. */
export interface TermLevel {
  fn: TermFn;
  /** Its connections (V30): 2 to start, *Field 1* and *Panel 1*; 3, two on `twoOn`'s side; 4, two each side. */
  conns?: 3 | 4;
  /** A 3-connection level's side with two (V30): unset, the field side. */
  twoOn?: "panel";
  /** The drawing's number on each connection (V32): its terminal, by element id. A connection with none is empty. */
  on?: Partial<Record<TermConn, string>>;
}

/**
 * A terminal block on its rail (v0.9 E397): configured block by block in the *Terminals* window, driven by no device
 * (09:57). Its size and connection are its strip's unless it says (■); its width and height come from the rules of
 * thumb's terminal table (v0.9 E399).
 */
export interface TermBlock {
  id: string;
  kind: "block";
  /** Its levels, upper first: one to three. */
  levels: TermLevel[];
  /** Its size, mm² (2.5 to 35, V22), where it isn't its strip's. */
  size?: number;
  /** Push-in or screw, where it isn't its strip's. */
  connection?: TermConnection;
  /** Its colour (C7), where it isn't beige, the standard: a colour code. Any other marks it *exotic*. */
  colour?: string;
  /**
   * Its flash cover fitted (v0.9 E476, ruled 16:36 to 18:41, turning round part of E408's ruling 27: one cover, ticked or
   * not, the designer's): its shape follows its connection, over a screw block's two screws or in its own place on a
   * push-in block, its marker kept. No cover across a group.
   */
  flash?: true;
  /**
   * Its number markers on or off, where it isn't as it starts (v0.9 E449, ruled 16:54): an earth block has none to start,
   * any other block one a level (C3).
   */
  marker?: boolean;
  /**
   * Its note for the builder where it has no terminal of Draft's (v0.9 E553): a spare's, saying what it's provision for
   * (C5). A block with Draft's terminals says theirs (`params.builderNote`, v0.9 E484), edited here or in Draft as one
   * value. Its *Note*, printed nowhere, went (`note`).
   */
  builderNote?: string;
  /** Its levels joined inside (V18), one potential across them, where its body has them. */
  linked?: true;
  /** The project's own part number (V19), beside its generic name. */
  part?: string;
}

/** A gap in a strip (v0.9 E397), set by its length: each run either side gets its own end brackets (C3). */
export interface TermGap {
  id: string;
  kind: "gap";
  /** Its length along the rail, mm. */
  len: number;
}

/** A piece of a strip as it's held: a block or a gap. Brackets, plates and partitions are put in by themselves (v0.9 E406). */
export type TermPiece = TermBlock | TermGap;

/**
 * A jumper (v0.9 E398, E402): made in the *Terminals* window, across blocks of one strip on one level, in a channel.
 * Nothing of it is drawn in Draft: the drawing says what exists (ruling 21).
 */
export interface StripJumper {
  id: string;
  /** Its first and last block, by id, in rail order: it bridges every block between, but those with its tooth out. */
  from: string;
  to: string;
  /** The level it's on, 0 the upper. */
  level: number;
  /** Its channel where a side has two (v0.9 E402): unset, the first. */
  channel?: 2;
  /** On a switchable level (V13): before the fuse, after the knife, unless set to the other side. */
  side?: "field" | "panel";
  /** Blocks it passes with its tooth out (J6 struck: fine), by id. */
  out?: string[];
}

/**
 * A strip on its rail (v0.9 E397): its blocks and gaps in rail order, left to right (an upright rail's top first), from
 * `at` along it, and its jumpers. A strip (X1) lies on its rail beside other parts and other strips, and can go on
 * along another rail.
 */
export interface RailStrip {
  /** Its name, as Draft's terminals have it (*X1*). */
  strip: string;
  /** Where its first piece starts, mm along its rail from the rail's start. */
  at: number;
  pieces: TermPiece[];
  jumpers?: StripJumper[];
  /**
   * Its field side the other way round (v0.9 E479, ruled 18:30, turning round E413's B): at its bottom on a level rail,
   * at its left on an upright one. Its blocks are turned end for end where they are, their markers with them, its first
   * block still at the rail's start (an upright rail's top).
   */
  turned?: true;
}

/**
 * A strip's settings (v0.9 E405), by its name, held once: its connection, size and colour, its markers' side, whether
 * its name shows on its end brackets as a group marker, and its default block. A block differs only by exception (■).
 */
export interface StripSettings {
  /** Push-in to start (R9: a project's first strip asks). */
  connection?: TermConnection;
  /** Its size, mm²: 2.5 to start. */
  size?: number;
  /** Its colour (C7): beige to start. */
  colour?: string;
  /**
   * Its markers' side (10:19): the field side, the panel side, or both (v0.9 E556); where it doesn't say, the project's
   * (*Terminal blocks*' *Markers*), the field side to start.
   */
  markers?: "field" | "panel" | "both";
  /** Its name on its end brackets as a group marker, where it differs from the project's (`groupMarkers`). */
  group?: boolean;
  /** Its default block (17:26, the + menu's *D*): a plain feed-through in its connection and size, beige, to start. */
  dflt?: Omit<TermBlock, "id" | "kind">;
  /**
   * Its blocks and jumpers while it's on no rail (v0.9 E461): a strip dragged off its rail keeps them here, and laid on a
   * rail again it takes them back.
   */
  off?: { pieces: TermPiece[]; jumpers?: StripJumper[] };
}

export interface Conductor {
  id: string;
  /** Wire number; empty until numbered. */
  number: string;
  /** Keep this number when renumbering. */
  locked?: boolean;
  /** Released from *Lock numbering* (v0.7 E27): Renumber can change its number. Cleared when the lock goes off. */
  released?: boolean;
  /** The cable it's in (v0.6 E48), free text: Cat6, USB, 2-pair screened. Printed beside its label; Schedules lists it. */
  cable?: string;
  /**
   * Its conductor size in mm², its own (v0.7 E33), as given ("6.0"): set
   * only where it differs from its supply's, or on a wire on no supply. It
   * prints at the end of its label. Ferrule works none out and checks none.
   */
  size?: string;
  terminals: TerminalRef[];
}

/** A named dashed box around a functional area (DESIGN.md §2, benchmark). */
export interface Section {
  id: string;
  /** May contain fields, e.g. "{plant:p1.tag} SECTION". */
  label: string;
  /** x, y, w, h in grid units. */
  rect: [number, number, number, number];
}

export interface Page {
  id: string;
  /**
   * Sheet number. Always index + 1; kept in step by the page operations. A panel's surfaces (`surface`) are kept
   * after every sheet, so a sheet's number is its place among the sheets; a surface's is never shown (v0.9 E1).
   */
  number: number;
  title: string;
  /** Panel boundary (DESIGN.md §7): internal above, field below. Null: no boundary on this sheet. */
  boundaryY: number | null;
  sections: Section[];
  elements: Element[];
  segments: Segment[];
  /** A general arrangement sheet: the panel laid out at true scale (no schematic on it). */
  ga?: GaSettings;
  gaItems?: GaItem[];
  /**
   * A panel's surface (v0.9 E1): a backplate, a door or a door's inside, laid out apart from the sheets. Listed under
   * *Panel*, named by its title, never numbered, counted or printed; shown on a sheet only as a view placed on a
   * layout sheet. Kept after every sheet in `pages`.
   */
  surface?: true;
  /**
   * Where a surface sits on the panel's canvas (v0.9 E12), in mm at 1 to 1: its drawn area's top left (its frame's
   * corner). Unset, it's where *Arrange as net* would put it.
   */
  place?: { x: number; y: number };
  /** Locked in place on the panel's canvas (v0.9 E12): it isn't moved; its parts are still edited. Kept only when true. */
  locked?: true;
  /** Printed by itself (v0.8 E294, the network diagram's own PDF): its title block says *1 of 1*. Never in a file. */
  alone?: boolean;
}

/** The shapes a generic part can be drawn as (v0.9 E285), more as they're asked for: a box where none's set. */
export const GENERIC_SHAPES = ["pocket", "sled", "louvre"] as const;
export type GenericShape = (typeof GENERIC_SHAPES)[number];
export const SHAPE_NAMES: Record<GenericShape | "box", string> = { box: "Box", pocket: "Drawing pocket", sled: "UPS sled", louvre: "Louvre" };

export interface GaSettings {
  /** Drawn at 1:scale. */
  scale: number;
  /**
   * Inside of the enclosure, or the door, mm. A door view of another sheet's door takes that door's size. A backplate's
   * enclosure has its depth too (v0.9 E4), front to back, set with it; a side takes its depth by its height.
   */
  enclosure: { w: number; h: number; d?: number };
  /**
   * A backplate sheet's plate, mm, typed over (v0.5 A58). Unset: 25 mm in
   * from each edge of the enclosure. The plate sits in the middle of the
   * enclosure, and positions on the sheet are measured from its top-left corner.
   */
  plate?: { w: number; h: number };
  /**
   * What the sheet shows: the backplate, the door from the front (what the
   * operator sees) or the door from inside (mirrored: what's mounted through
   * it, and any rail or trunking on the door).
   */
  view: GaView;
  /** Door front: its leaves, left to right as seen from the front (one or two). Unset: one leaf, hinged on the left. */
  leaves?: DoorLeaf[];
  /** Door front: a modular door's doors (v0.4.x M13), each where it is, filling the panel's front (v0.9 E90). Set, they take the place of `leaves`. */
  doors?: DoorCell[];
  /**
   * Door front: which leaf of a two-leaf door has its lock (v0.9 E280), the right to start, or the left; the other shuts
   * first, held by its rods, with no lock of its own.
   */
  lockLeaf?: "left";
  /** A door view showing one door of a modular door: its column and which of that column's (from the front, from 0). */
  pane?: [number, number];
  /**
   * A backplate's compartment (v0.9 E85, E90): its top left corner in the panel's enclosure, mm, as seen from the front,
   * its `enclosure` the compartment's size. Unset: the panel's one backplate, the whole of it.
   */
  at?: [number, number];
  /** An internal wall's face (v0.9 E150): the wall (`panel.walls`), and which side of it this is. */
  wall?: { id: string; face: "left" | "right" | "above" | "below" };
  /** Door views: the leaf this sheet shows (0: the left one from the front, 1: the right one). Unset: the whole door. */
  leaf?: 0 | 1;
  /**
   * A door view of the door drawn on another sheet: that door-front sheet's id.
   * Always set on a door back; on a door front it shows one leaf of a door
   * laid out elsewhere. The door's devices and label plates come from there.
   */
  of?: string;
}

/** "detail": a sheet of frames, each showing an area of another GA sheet at a larger scale (design-v0.3 §6). */
/** A side (v0.9 E4): the enclosure's left or right side as seen from outside, its depth by its height. */
/** The top and the bottom (v0.9 E150), its width by its depth; and one face of an internal wall. */
export type GaView = "backplate" | "door-front" | "door-back" | "side-left" | "side-right" | "top" | "bottom" | "wall" | "detail";

/**
 * The panel (v0.9 E85): one box, held once, in mm, inside: its width, height and depth. Every surface's size is worked
 * out from it. `walls`, its internal walls (v0.9 E150), where they're put in.
 */
export interface PanelBox {
  w: number;
  h: number;
  d: number;
  /** How far its backplates' faces stand off its back, mm (v0.9 E203): unset, `BACKPLATE_OFF`. */
  standoff?: number;
  /** It has a frame of posts and cross members inside it, and one inside each door (v0.9 E190). */
  frame?: true;
  /** Which its gland plates are on (v0.9 E259), for show in 3D: unset, worked out (`glandSide` in `forshow.ts`). */
  glandPlates?: GlandSide;
  /** It has a rain canopy over its top (v0.9 E263), for show in 3D; its gland plates are then on the bottom, unless set. */
  canopy?: true;
  walls?: PanelWall[];
}
export type GlandSide = "top" | "bottom";
/**
 * An internal wall (v0.9 E150), between compartments: upright at `at` mm across from the panel's left, or level at `at`
 * mm down from its top, from `from` to `to` mm along it, the panel's full depth.
 */
export interface PanelWall {
  id: string;
  upright: boolean;
  at: number;
  from: number;
  to: number;
}
/** A new panel's size, and a panel's depth where none was ever given. */
export const NEW_PANEL: PanelBox = { w: 600, h: 800, d: 250 };
/** Where a backplate's face starts, mm off the enclosure's back (v0.9 E203, R9's exception): the safer start than none. */
export const BACKPLATE_OFF = 51;

export interface DoorLeaf {
  /** Width, mm. The leaves add up to the door's width. */
  w: number;
  hinge: "left" | "right";
}

/**
 * One door of a modular door (v0.4.x M13), its own piece of steel with its own hinge: where it is on the panel's front,
 * mm from its top left. They fill the front with no gap and no overlap (v0.9 E90; columns of stacked doors before).
 */
export interface DoorCell {
  x: number;
  y: number;
  w: number;
  h: number;
  hinge: "left" | "right";
  name?: string;
}

/** Something on a GA sheet, in real mm from the enclosure's (or door's) top-left corner, as the sheet sees it. */
/** Where a door device's legend is (v0.8 E5), when it isn't above it, the start (v0.8 E180). */
export type DoorLegend = "below" | "left" | "right";
export const DOOR_LEGENDS: { value: DoorLegend | "above"; label: string }[] = [
  { value: "above", label: "Above" },
  { value: "below", label: "Below" },
  { value: "left", label: "Left" },
  { value: "right", label: "Right" },
];

export interface GaItem {
  id: string;
  /**
   * "detail": an area of this sheet shown on a detail sheet (a dashed box,
   * lettered). "frame": on a detail sheet, what's inside one detail, at the
   * frame's own scale (design-v0.3 §6).
   */
  kind: "rail" | "trunking" | "device" | "label" | "dim" | "detail" | "frame" | "earthbar" | "assembly";
  x: number;
  y: number;
  w: number;
  h: number;
  /** Schematic elements this is: a device. */
  refs?: string[];
  /** A controller's module (a plant item's id) rather than a schematic element. */
  module?: string;
  /** Which part of the device: its door handle (an isolator worked through the door) rather than its body. */
  part?: "handle";
  /**
   * How this part is mounted, set by hand (v0.9 E3): where its device ticks both a DIN rail and the backplate. Unset:
   * on a rail where it's over one, else screwed to the backplate.
   */
  mount?: "din" | "backplate";
  /** The generic part it stands on (v0.9 E196, E226), that item's id on the same layout: not fixed, its foot on that one's top edge. */
  stands?: string;
  /**
   * How a generic part's drawn (v0.9 E285): a drawing pocket or a UPS sled; a box where it's unset. Only how it's drawn:
   * it's still the generic part (R52), with its size, its depth and its cut-out, on the bill by its name.
   */
  shape?: GenericShape;
  /**
   * A door handle freed from its body (v0.8 E115, *Free its handle*): placed and moved apart from it, as on an
   * offset shaft kit. Unset, a handle and its body are kept in line through the door.
   */
  free?: true;
  /** A label for a device, instead of its tag; a label plate's engraving. */
  text?: string;
  /**
   * A door device with no schematic part (v0.4.x M5), or a pan assembly (v0.9 E153, its `device` what it's made of): its
   * tag, printed on it and on the bill of materials.
   */
  tag?: string;
  /** A rail's terminal strips (v0.9 E397): each strip's blocks and gaps in rail order, from where it starts along it. */
  strips?: RailStrip[];
  /** A door device's cut-out, as written: "22.3" (a round hole, mm) or "92 x 92". Shown on the door back. */
  cutout?: string;
  /** A detail: its letter, unique across the project (A, B, C…). Its title is `text`. */
  letter?: string;
  /** A frame: the detail it shows (that item's id, on another GA sheet). */
  detail?: string;
  /**
   * A view (v0.9 E1): a frame on a layout sheet showing the whole of this surface (its page's id), at the frame's
   * scale, in place of a detail. It's the surface as its own page draws it, its text fitted at the view's scale.
   */
  surface?: string;
  /** A view without its surface's dimensions and notes (v0.9 E1, its tick): kept only when true. Unset: they're shown. */
  plain?: boolean;
  /** A dimension added in a frame: that frame's id. It measures the source sheet (its mm) and shows only in the frame. */
  frame?: string;
  /** A frame: its scale, paper mm per real mm (2 for 2:1, 0.5 for 1:2). Its w and h follow its detail × this. */
  zoom?: number;
  /** A frame turned a quarter turn (v0.8 E187): its detail drawn on its side, reading from the right; w and h swapped. */
  turned?: true;
  /**
   * Trunking or a DIN rail run up and down (v0.8 E190, E286): its width across, `w`, and its length `h`; else across the
   * sheet, `h` and `w`. A rail's is its own, set when it's drawn and turned only by R: a rail shorter than its 35 mm still
   * runs the way it was drawn.
   */
  upright?: true;
  /** Trunking's depth, mm (v0.9 E18, as v0.8 E382 left it to rule): set beside its width. A generic part's (v0.9 E226): how far out it comes. Unset, none is known. */
  depth?: number;
  /** A label plate's engraved text height, mm. */
  textMm?: number;
  /** Where a label plate's text sits (v0.4.x T12): unset, in the middle. */
  textAt?: TextPlace;
  /** A label plate's number (v0.8 E1): tagged LP1, LP2… Given when it's placed, never typed, never reused. */
  plateNo?: number;
  /** A label plate's back colour (v0.8 E23): unset White. Its text is black or white by it, worked out, never set. */
  colour?: PlateColour;
  /** A label plate's symbol (v0.8 E23), from the library of sixteen: at its left, two thirds of its height. */
  symbol?: PlateSymbol;
  /** An *Arrow* symbol's way (v0.8 E23): unset up. */
  arrow?: PlateArrow;
  /** A label plate's fixing (v0.8 E23): unset 2 holes (R9's one exception, ruled 11 Dec 2026); a door back's adhesive only. */
  fixing?: "4" | "adhesive";
  /** Its fixing holes' diameter, mm (v0.8 E23): unset 4. */
  holeMm?: number;
  /** A label plate's second line's engraved height, mm (v0.8 E23): unset the first's. */
  text2Mm?: number;
  /** A detail made by clicking an item (v0.8 E376): that item's, keeping its margin round it until it's moved or sized by hand. */
  around?: string;
  /**
   * A lamp's or push button's legend through its plate (v0.8 E296): one plate the device goes through, its legend on
   * its side of the hole, held by the device (adhesive, no holes). Unset: the legend a plate of its own beside it.
   */
  through?: true;
  /**
   * A door device's own legend plate (v0.8 E307): its colour, fixing and holes, and a label plate's other features (v0.9
   * E27): a symbol at its left (an arrow's way), its engraved text height and its second line's; only where it differs
   * from how one starts (white, black text, adhesive, no symbol, 5 mm). Read by the door, the export and Check.
   */
  legendPlate?: { colour?: PlateColour; fixing?: "2" | "4"; holeMm?: number; symbol?: PlateSymbol; arrow?: PlateArrow; textMm?: number; text2Mm?: number };
  /** A door device's legend (v0.8 E5): unset above it (v0.8 E180), or below, left or right of it. */
  legend?: DoorLegend;
  /** A dimension: what it measures and where its line is (x, y, w and h are its extent, worked out). */
  dim?: GaDim;
  /** An earth bar: its connection points along it, at an even pitch between a fixing at each end. */
  points?: number;
  /** An earth bar: its points' size, as written ("M5"). */
  hole?: string;
  /** An earth bar: its device, for the bill of materials (picked in Design's Devices view). */
  device?: string;
}

/** An earth bar as it starts (v0.8 E149): one commonly found in a panel, 450 mm long, 15 × 5 mm, 20 points, M5. */
/** An earth bar to start (v0.8 E149): 20 points at M5, so (20 + 3) × 15 mm long (E229), 15 × 5 mm. */
/** An earth bar as it starts (v0.8 E254): M5, 10 ways, so 270 × 15 mm. Its size is worked out from these. */
export const EARTH_BAR = { w: 270, h: 15, points: 10, hole: "M5" } as const;
/** An earth bar's threads (v0.8 E254; M4 since v0.9 E343, a steel bar), and its ways, 2 to 40. */
export const EARTH_BAR_THREADS = ["M4", "M5", "M6", "M8", "M10"] as const;
export const EARTH_BAR_WAYS = [2, 40] as const;

/** One of nine places in a box, the middle being unset (v0.4.x T12). */
/** Where a label plate's text goes (v0.4.x T12): a corner, a side, the middle (unset), or split above and below its cut-out (v0.9 E287). */
export const TEXT_PLACES = ["top-left", "top", "top-right", "left", "right", "bottom-left", "bottom", "bottom-right", "split"] as const;
export type TextPlace = (typeof TEXT_PLACES)[number];

/** A horizontal or vertical dimension on a GA, in mm from the GA's own scale. */
export interface GaDim {
  axis: "h" | "v";
  /** Chain: the gaps along a run. Baseline: each point's distance from the first. */
  style: "chain" | "baseline";
  /** The points measured, in order along the axis. */
  points: GaDimPoint[];
  /** Where the (first) dimension line is, across the axis, mm. */
  at: number;
}

/**
 * A point a dimension measures to: an edge or the middle of an item (so the
 * dimension follows it when it moves), or the enclosure's edge ("@encl").
 * `v` is the position along the axis, kept for a point on nothing or an
 * item that has gone.
 */
export interface GaDimPoint {
  v: number;
  item?: string;
  edge?: "start" | "mid" | "end";
}

/** A piece of field equipment, defined once with all its terminals (DESIGN.md §6). */
export interface PlantItem {
  id: string;
  /** Its set-up's steps cleared to come back to (v0.9 E132, `steps.ts`), by key. */
  todo?: string[];
  /**
   * Prefix + sheet-column of its first view, like every other tag
   * (SEF-3-13, U3-13), set by Renumber unless locked. Empty until then.
   */
  tag: string;
  /** Letters its tag starts with, e.g. SEF for a safety extract fan. */
  prefix?: string;
  /** Keep the tag as typed when renumbering. */
  locked?: boolean;
  /** Released from *Lock numbering* (v0.7 E27): Renumber can change its tag. Cleared when the lock goes off. */
  released?: boolean;
  description: string;
  /**
   * Terminal numbers, in order: what's wired, and how Ferrule tells them
   * apart (v0.7 E4). Each a whole number, its own on the device; a port with
   * no number is kept under its name (`~ETHERNET1`, v0.6 E48). What's read
   * (L, N, COM, NO) is its id, in `pins`.
   */
  terminals: string[];
  /**
   * Its power (v0.8 E112): none said (absent); *By others*, its supply not on these drawings, a break on its view
   * marked POWER BY OTHERS; or *From the panel*, its Power section the points ticked in `powerPoints`.
   */
  power?: "others" | "panel";
  /**
   * From the panel (v0.8 E112): the names of its Power input, Power output and Through points that are its
   * **Power** section; the rest of it is its **Controls**. Nothing is made for it: points are ticked.
   */
  powerPoints?: string[];
  /** *Hide terminal numbers* (v0.7 E4): a terminal with an id shows its id alone. One with none still shows its number. */
  hideNumbers?: boolean;
  /** The real device it is, from the project's device table (v0.5 A70): a module's model, a drive, a sensor. Picked in Design's Devices view. */
  device?: string;
  /** A small picture inside its view's box (v0.4.x M1): what kind of device it is. *Other* draws `markText` instead (v0.5 A66). */
  mark?: PlantMark;
  /** With the mark *Other*: up to four letters (T, RH, ΔP, CO2), in a circle, or a lozenge for three or four. */
  markText?: string;
  /**
   * In the panel (v0.4.x T3): a power supply, UPS or battery. Still plant
   * (points, pins, a view), but listed under *Panel* in Design, drawn above
   * the boundary, sized on the GA, and not field plant.
   */
  inPanel?: boolean;
  /**
   * Network equipment (v0.8 E324), made and kept in the Network view, not plant: a switch, a gateway, a level converter
   * or a patch point. A panel item with power terminals (but a patch point) and its ports; nothing in Equipment, no
   * points. In place of E293's *Network switch* tick.
   */
  equipment?: EquipmentKind;
  /** Network equipment's ports (v0.8 E324), a row each: its kind and name. Its port terminals are worked out from them. */
  ports?: NetPort[];
  /**
   * The interface a two-way converter links up by (v0.9 E663, the board's 21:28), by its name, where none of its
   * interfaces is marked upstream: picked for this use; unset, worked out.
   */
  upFrom?: string;
  /**
   * What it's plugged into on its LAN (v0.9 E668: the board's `hangsFrom`, named for E641's first draft): a box on it, in
   * Design, till the wiring says (v0.9 E376); unset, its LAN's root, the site's cloud or the interface it leaves from.
   */
  pluggedInto?: string;
  /** Its unit load on a bus where it has no device to say (v0.9 E668), a decimal as a data sheet gives it; unset, a whole one. */
  unitLoad?: number;
  /** Which of its Ethernet ports can be bridged into one LAN, a built-in switch (v0.9 E677 B), where no device says; unset, all. */
  bridges?: string[];
  /** The most an RSTP ring closed back into it takes, itself among them (v0.9 E677 B), where no device says. */
  ringMost?: number;
  /** The most of it recommended in one daisy chain (v0.9 E677 B), where no device says. */
  chainMost?: number;
  /** The chain it starts closed back into what it's plugged into, a ring by RSTP (v0.9 E677 B). */
  ringBack?: true;
  /** A pin's other labels, by its number: its id (C, Y1, VO) and its group (IO1, AO1). */
  pins?: Record<string, PinInfo>;
  /** Its signals, each made of pins (controller.md §3): what's drawn under the boxes, and how it simulates. */
  points?: IoPoint[];
  /** A value of its own typed in the plant grid that isn't right (its device, network or system), kept as typed (v0.9 E419). */
  typed?: Record<string, string>;
  /**
   * Its description follows its tag (v0.9 E296): inferred by its tag shape's pattern, *worked*, and worked out again when
   * its tag or the pattern changes; set as it reads (v0.9 E619: it was grey until it was *kept*, no longer made). None:
   * typed, and left alone.
   */
  descByTag?: "worked";
  /** More information shown under the box (model, rating, supply…). May have several lines. */
  info?: string;
  /**
   * A controller's module (controller.md §4) rather than plant: drawn at the
   * top of the sheet with its terminals underneath. Its controller lists it
   * in rail order.
   */
  module?: ModuleInfo;
  // Design (design-v0.4 §2). All optional: plant from earlier files has none.
  /** The system it's grouped under ("Chilled water"): a name, listed in `Project.systems`. Unset: the unnamed group. */
  system?: string;
  /** How it connects to the controller. Unset: hardwired. */
  connects?: "comms" | "both";
  /** For comms: the protocol, one of PROTOCOLS or what's typed under Other (v0.6 E41). */
  protocol?: string;
  /** For comms: the network it's on (a `Network` id). */
  network?: string;
  /**
   * Its address on each network one of its ports is on (v0.7 E22), by network
   * id: the protocol's device fields (`PROTOCOL_FIELDS`), each optional.
   */
  addresses?: Record<string, Record<string, string>>;
  /** Hardwired interlocks (design-v0.4 §6): each becomes a generated expectation. */
  interlocks?: Interlock[];
}

/** How a plant item connects to the controller (design-v0.4 §2). */
export const CONNECTS: { value: "hardwired" | "comms" | "both"; label: string }[] = [
  { value: "hardwired", label: "Hardwired" },
  { value: "comms", label: "Comms" },
  { value: "both", label: "Hardwired and comms" },
];

/**
 * "This point is never on while that condition holds" (design-v0.4 §6):
 * one of the plant's own points against one or two conditions in the
 * language expectations use. It generates an expectation that names it.
 */
export interface Interlock {
  id: string;
  /** The plant's own point that must stay off. */
  point: string;
  when: Condition[];
  join?: "and" | "or";
}

/**
 * A Design template (design-v0.4 §3): plant rows someone saved, with their
 * points and interlocks. A list of its own, apart from Draft's templates
 * (drawing fragments). Nothing is built in, and nothing links back: what's
 * inserted is ordinary plant.
 */
export interface DesignTemplate {
  name: string;
  /** Copies of the rows: no module, no channels, no system (the system is picked when inserting). */
  plant: PlantItem[];
  /** The devices its plant is (v0.5 A70), so it brings them with it. */
  devices?: ProjectDevice[];
}

/** A network comms plant is on (design-v0.4 §7): a LAN or a bus off the controller (v0.8 E293: a LAN can pass through switches). */
export interface Network {
  id: string;
  name: string;
  /** One of PROTOCOLS ("BACnet/IP", "Modbus RTU"), or what is typed under Other (v0.6 E41). */
  protocol: string;
  /** The links the site gives the panel (v0.9 E668), for what's plugged straight into it: the site's LAN's; unset, 1. */
  uplinks?: number;
  /** A bus's master's unit load where its device doesn't say (v0.9 E668); unset, a whole one. */
  masterUL?: number;
  kind: "lan" | "bus";
  /** The serial port it's on (v0.4.x M7, T5): a plant item or module and its port group ("COM A"). */
  port?: { plant: string; group: string };
  /** Its settings (v0.7 E22): the protocol's network fields (`PROTOCOL_FIELDS`), each optional. */
  settings?: Record<string, string>;
  /** *Addresses by others*: its devices' addresses aren't Ferrule's to give, so none is asked for. */
  byOthers?: boolean;
  /** *Addresses used elsewhere*: a list or ranges on the job's other panels, which Check treats as taken ("192.168.10.1 to .20, 10000 to 10020"). */
  usedElsewhere?: string;
  /**
   * Its sets (v0.8 E295, E299): many field devices on it, a set a kind, with no plant made for each, in the network's
   * order among its plant. Sets next to each other in the order are one block on a sheet, *Networked Devices*.
   */
  sets?: NetSet[];
  /** *Its return leg ends in the panel* (v0.8 E299, a bus's): its sets' blocks on a sheet have RETURN terminals. */
  returnInPanel?: true;
  /**
   * *The controller sits on this* (v0.8 E323): drawn above the controller on the diagram, the controller hanging from
   * it, dashed where its addresses are by others. One network at most.
   */
  sitsOn?: true;
  /** What's beyond it, typed (v0.8 E323): *to the site WAN, by others*. Nothing past it is drawn. */
  beyond?: string;
}

/**
 * A set on a network (v0.8 E295, E299): how many of one kind of field device, tagged and addressed counting on from
 * the first. Its devices are on its network only: the address table, the diagram, the network schedule and Check's
 * address checks. Never plant, never on the bill of materials.
 */
export interface NetSet {
  id: string;
  /** The box on its LAN it's plugged into (v0.9 E668); unset, its LAN's root. */
  pluggedInto?: string;
  /** Its tags as ranges, as Duplicate ×n makes them (v0.9 E671): *VAV-[N|S]-[001..050]*. */
  pattern?: string;
  /** Each of its devices' unit load on its bus (v0.9 E668); unset, a whole one. */
  unitLoad?: number;
  /** On a LAN, its devices daisy-chained off what it's plugged into, or that chain closed back by RSTP (v0.9 E677 B); unset, each plugged in. */
  wiredAs?: "chain" | "ring";
  /** The most of its devices recommended in one daisy chain (v0.9 E677 B), where no device of its name says. */
  chainMost?: number;
  /** What it is, typed (v0.8 E302): *VAV controller*. */
  device: string;
  /** How many. */
  count: number;
  /** The first tag, counted on in its last group of digits, keeping its width: VAV-S-001 to VAV-S-017. */
  tagFrom: string;
  /** The first one's address in the protocol's own address field (an IP, a MAC, a unit id), counted on by Step. */
  firstAddress?: string;
  /** Unset: 1. */
  step?: number;
  description?: string;
  /** What's typed over a device of it, by its place in the set ("0", "1"…): its address fields and name. */
  over?: Record<string, Record<string, string>>;
  /**
   * Its devices named one by one (v0.8 E329, *Named*): a row a device in order, its tag and its address in the counted
   * field where typed over (else counted on from *First address* by *Step*). *How many* is the list's length. Unset:
   * *Counted*, its tags counted on from *Tags from*.
   */
  names?: { tag: string; address?: string }[];
  /**
   * Where it sits among the network's plant while its port isn't wired (v0.8 E299): after this many of them. Unset:
   * after all of them. Wired, the drawing places it where its block is.
   */
  at?: number;
}

/** The generic module types Ferrule ships (controller.md §4). */
export type ModuleType = "psu" | "host" | "adapter" | "di" | "do" | "uio" | "ai" | "ao";

/** What makes a plant item a controller's module. */
export interface ModuleInfo {
  /** The controller it's part of. */
  controller: string;
  type: ModuleType;
  /** Channels, like a contactor's poles: a DI module with 8 is a DI-8. Unset on a power supply or host. */
  channels?: number;
  /** Its position on the controller's bus, set by hand to match its DIP switches. Unset: from rail order. */
  address?: number;
  /**
   * Pins joined inside the module (v0.4.x M6): its commons, RET or 0 V, one
   * list per set that's linked. Set: *Commons are linked inside the module*.
   */
  commons?: string[][];
  /**
   * Its digital inputs (v0.9 E61), where its device doesn't say: the voltage it wets a volt-free contact at, and the
   * voltages it reads. A plant's digital voltage point on one is offered only those.
   */
  diWets?: string;
  diReads?: string[];
  /** The channels *Generate* took off it (v0.9 E232), as they were set up: given back to it with the same names. */
  lost?: IoPoint[];
}

/**
 * A BMS outstation or PLC (controller.md §4): its modules together, in rail
 * order, with any spare slots. Identified by its host module's tag.
 */
export interface Controller {
  id: string;
  /** e.g. "AHU-1 outstation". */
  description: string;
  /** Letters its modules' tags start with: A unless the project says otherwise. */
  prefix: string;
  slots: ControllerSlot[];
  /** Where every one of its module views says its name (v0.8 E144): unset, *Name on top*; `side`, *Name at the side*. */
  nameAt?: "side";
  /**
   * *Spare IO wanted* (v0.9 E317): the share of each kind of channel to leave free for the job's future, a percentage
   * (10 to 20 is common, but it's the job's call); unset, none is asked. The Needs line and Check read it, and *Suggest*
   * leaves it free on each module (E298).
   */
  spareWanted?: number;
}

/**
 * *Suggest*'s answers (v0.9 E298): the systems in the order they're placed (their names; `""` *No system*,
 * `"\u0000panel"` the panel's own), each system's plant in the order of `within`, and how the modules fill: each system
 * kept *together* on one module where it fits, or the modules filled in *order*.
 */
export interface SuggestAnswers {
  systems: string[];
  within: "tag" | "description" | "type";
  fill: "together" | "order";
}

/** A place on the controller's rail: a module (a plant item's id) or a spare slot. */
export interface ControllerSlot {
  module?: string;
  /** A spare slot: drawn dashed on the controller map (Spare I/O). */
  spare?: boolean;
  /** A spare slot's bus address set by hand. */
  address?: number;
}

/** A pin's labels beyond its number (controller.md §3): both optional, shown when present. */
export interface PinInfo {
  id?: string;
  group?: string;
  /** Its group is a serial comms port (v0.4.x M7): RS485 and the like. Set on every pin of the group. */
  port?: true;
  /**
   * A plant common (v0.6 E14): the return for the device's points that have
   * no Return of their own. Every plant common on a device is linked inside
   * it, as one return.
   */
  common?: true;
  /** Shown as a port's symbol in place of its box and number (v0.6 E48). Unset: a terminal. */
  shownAs?: PortKind;
  /** A fibre port's connector (v0.8 E330): how it's drawn. Unset: SFP. */
  connector?: FibreConnector;
}

/** What network equipment is (v0.8 E324). */
export type EquipmentKind = "switch" | "gateway" | "converter" | "serial" | "pulse" | "dali" | "media" | "patch";
/** A data port's kind on network equipment (v0.8 E324). */
export type NetPortKind = "ethernet" | "fibre" | "rs485" | "rs232" | "mbus" | "pulse" | "dali" | "knx";
/** A fibre port's connector (v0.8 E330): how it looks and what's written by it, nothing else. No ST. */
export type FibreConnector = "sfp" | "sc" | "lc";
export const FIBRE_CONNECTORS: { value: FibreConnector; label: string }[] = [
  { value: "sfp", label: "SFP" },
  { value: "sc", label: "SC duplex" },
  { value: "lc", label: "LC duplex" },
];
/** A port of network equipment (v0.8 E324): its terminal's key (kept as it's renamed or moved), its kind and its name. */
export interface NetPort {
  key: string;
  kind: NetPortKind;
  name: string;
  /** A fibre port's connector (v0.8 E330). Unset: SFP. */
  connector?: FibreConnector;
  /** An Ethernet port ticked *Powers it* (v0.8 E330, PoE): the item has no + and − of its own. One port of an item at most. */
  powers?: true;
  /**
   * Its upstream interface (v0.9 E663): the one a converter sits on a network by, where the product fixes it (a gateway's
   * Ethernet); networks leave from its others. One of an item's or a device's at most.
   */
  upstream?: true;
}

/** The kinds of data port (v0.8 E324), with their words and their names' starts; a device's too (v0.9 E669). */
export const NET_PORT_KINDS: { value: NetPortKind; label: string; short: string }[] = [
  { value: "ethernet", label: "Ethernet", short: "ETH" },
  { value: "fibre", label: "Fibre", short: "SFP" },
  { value: "rs485", label: "RS-485", short: "COM" },
  { value: "rs232", label: "RS-232", short: "RS232-" },
  { value: "mbus", label: "M-Bus", short: "MBUS" },
  // v0.8 E330: a pulse or digital input, wired as any terminal (not a network's port); a DALI port, a bus's.
  { value: "pulse", label: "Pulse / digital input", short: "DI" },
  { value: "dali", label: "DALI", short: "DALI" },
  // A KNX twisted-pair line's port (v0.9 E662's interfaces, the board's 23:13): its devices counted a segment (E668).
  { value: "knx", label: "KNX TP", short: "KNX" },
];

/** Read from a file (v0.8 E324): a port with a key, a kind and a name; one with none of them dropped. A device's too (v0.9 E669). */
export function netPortsOf(v: unknown[]): NetPort[] {
  const out: NetPort[] = [];
  for (const x of v) {
    if (!x || typeof x !== "object") continue;
    const o = x as Record<string, unknown>;
    if (typeof o.key !== "string" || !o.key || typeof o.name !== "string" || !o.name.trim() || !NET_PORT_KINDS.some((k) => k.value === o.kind)) continue;
    if (out.some((p) => p.key === o.key || p.name === o.name)) continue;
    const kind = o.kind as NetPortKind;
    const connector = kind === "fibre" ? FIBRE_CONNECTORS.find((c) => c.value === o.connector && c.value !== "sfp")?.value : undefined;
    // Its upstream mark (v0.9 E663): the first one marked, the rest dropped.
    const upstream = o.upstream === true && !out.some((p) => p.upstream);
    out.push({ key: o.key, kind, name: o.name.trim(), ...(connector ? { connector } : {}), ...(kind === "ethernet" && o.powers === true ? { powers: true as const } : {}), ...(upstream ? { upstream: true as const } : {}) });
  }
  return out;
}

/** A port a terminal can be shown as (v0.6 E48). */
export type PortKind = "ethernet" | "fibre" | "usb-a" | "usb-b" | "usb-micro-b" | "usb-c";
export const PORT_KINDS: { value: PortKind; label: string }[] = [
  { value: "ethernet", label: "Ethernet" },
  // A fibre port (v0.8 E324): a LAN's as Ethernet is, on network equipment; one lead fibre to fibre.
  { value: "fibre", label: "Fibre" },
  { value: "usb-a", label: "USB-A" },
  { value: "usb-b", label: "USB-B" },
  { value: "usb-micro-b", label: "USB Micro-B" },
  { value: "usb-c", label: "USB-C" },
];
export const portLabel = (k: PortKind) => PORT_KINDS.find((x) => x.value === k)?.label ?? k;
/**
 * Can two ports take one lead (v0.6 E48)? Ethernet only to Ethernet; USB-A to
 * USB-B, Micro-B or C; USB-C to anything USB.
 */
export function portsMate(a: PortKind, b: PortKind): boolean {
  if (a === "ethernet" || b === "ethernet" || a === "fibre" || b === "fibre") return a === b;
  if (a === "usb-c" || b === "usb-c") return true;
  return (a === "usb-a") !== (b === "usb-a");
}

/**
 * How a point works (controller.md §3), always from the device's side: an
 * output is something the device switches, an input something it senses.
 */
export type PointForm =
  | "contact"
  | "powered-out"
  | "dry-in"
  | "powered-in"
  | "analogue-in"
  | "analogue-out"
  | "supply-in"
  | "supply-out"
  /**
   * Power in/out (v0.8 E174): a backup source across the wires it backs up, a UPS or buffer module. A load while
   * anything else feeds its wires; when nothing does, a source from its item's live power input.
   */
  | "supply-io"
  /** Power in on one terminal and the same out on another, one conductor (v0.7 E26). */
  | "through"
  | "comms"
  /** Not chosen yet (v0.5 A69): a point just added, marked until its form is set. It needs no channel and doesn't simulate. */
  | "none";

/**
 * The nine forms (v0.6 E25), named from IEC 61131-2 and IEC 61000-6-2 and
 * read from the plant's side, the side its datasheet labels its terminals
 * from. Grouped as the list shows them, each saying what it is, what it does
 * in Simulate, and which controller channel it needs (`side`, the channel it
 * needs; `pointType` in design.ts works it out). Stored values don't change.
 */
export const POINT_FORMS: {
  value: PointForm;
  label: string;
  hint: string;
  group: "from" | "to" | "power" | "other";
  /** The controller's side: the channel a point of this form needs. */
  side?: "DI" | "DO" | "AI" | "AO";
  /** What it does in Simulate. */
  simulate: string;
}[] = [
  { value: "contact", label: "Volt-free contact", hint: "It switches; no voltage of its own", group: "from", side: "DI", simulate: "You click it on and off, or it follows a condition" },
  { value: "powered-out", label: "Digital output (voltage)", hint: "It puts out a voltage, on or off", group: "from", side: "DI", simulate: "You click it on and off, or it follows a condition" },
  { value: "analogue-out", label: "Analogue output", hint: "It puts out a varying signal, 0–10 V or 4–20 mA", group: "from", side: "AI", simulate: "You click it on and off, or it follows a condition: its signal is there or it isn't" },
  { value: "dry-in", label: "Dry input", hint: "It senses its terminals joined; the voltage is its own", group: "to", side: "DO", simulate: "It's on while the panel joins its Input and Common" },
  { value: "powered-in", label: "Digital input (voltage)", hint: "It senses a voltage put on it", group: "to", side: "DO", simulate: "It's on while there's a voltage across it" },
  { value: "analogue-in", label: "Analogue input", hint: "It takes a varying signal", group: "to", side: "AO", simulate: "It's on while a signal reaches it" },
  { value: "supply-in", label: "Power input", hint: "Power to the plant", group: "power", simulate: "It's on while it's powered" },
  { value: "supply-out", label: "Power output", hint: "Power from the plant, such as a PSU or a +10 V", group: "power", simulate: "You click it on and off, or it follows a condition" },
  { value: "supply-io", label: "Power in/out", hint: "A backup across the wires it backs up, such as a UPS or buffer module: a load while something else feeds them, their source when nothing does", group: "power", simulate: "It changes over by itself: a load while something else feeds its wires; when nothing does, it feeds them from its live power input" },
  { value: "through", label: "Through", hint: "Power in on one terminal and out on another, one conductor: an inline meter, a filter, a surge unit", group: "power", simulate: "Current carries on through it, as through a terminal" },
  { value: "comms", label: "Comms", hint: "RS485, Modbus, BACnet and the like", group: "other", simulate: "Not simulated" },
];

/** The list's groups (v0.6 E25), in order. */
export const FORM_GROUPS: { value: (typeof POINT_FORMS)[number]["group"]; label: string }[] = [
  { value: "from", label: "From the plant" },
  { value: "to", label: "To the plant" },
  { value: "power", label: "Power" },
  { value: "other", label: "Other" },
];

/**
 * What a point's terminal does (v0.6 E27), picked by hand for each of its
 * terminals from the roles its form offers. Nothing fills them in: a
 * terminal with no role does nothing in Simulate.
 */
export type PinRole = "common" | "no" | "nc" | "input" | "signal" | "return" | "line" | "neutral" | "earth" | "fe" | "+v" | "0v" | "in" | "out";

/**
 * The roles that are drawn only (v0.9 E611, ruled 28 Dec 2026, 08:47 to 15:27): a supply point's *Earth* and every
 * other point's *FE*, a screen or a clean earth. Nothing in Simulate or Check reads them, none is asked for, and a wire
 * on one is an earth wire (v0.9 E609). Offered after a form's own roles, apart, as dashed chips: not required.
 */
export const DRAWN_ONLY: ReadonlySet<PinRole> = new Set<PinRole>(["earth", "fe"]);

/** A point's *FE* (v0.9 E611): offered after every form's own roles but a supply point's, and alone on a comms port. */
const FE = { role: "fe" as PinRole, label: "FE", does: "Drawn only: a screen or a clean earth" };

/** The roles each form offers, and what each does: for the list, the quick reference and the spec alike. */
// An analogue point has no *Supply* of its own (v0.9 E61): an active sensor, or a plant an AO drives, is powered by its
// plant's power input, as its 0 V is the plant common; a 3-wire transmitter is a plant of its own with its power point.
export const POINT_ROLES: Record<PointForm, { role: PinRole; label: string; does: string }[]> = {
  contact: [
    { role: "common", label: "Common", does: "Joined to Normally open while the point is on, to Normally closed while it's off" },
    { role: "no", label: "Normally open", does: "Joined to Common while the point is on" },
    { role: "nc", label: "Normally closed", does: "Joined to Common while the point is off" },
    FE,
  ],
  "dry-in": [
    { role: "input", label: "Input", does: "On while the panel joins it to Common" },
    { role: "common", label: "Common", does: "The other side of the loop the panel closes" },
    FE,
  ],
  "powered-out": [
    { role: "signal", label: "Signal", does: "Puts out a voltage against Return while the point is on; with no Return, against the plant common" },
    { role: "return", label: "Return", does: "Where Signal's voltage returns" },
    FE,
  ],
  "powered-in": [
    { role: "signal", label: "Signal", does: "On while there's a voltage between it and Return; with no Return, the plant common" },
    { role: "return", label: "Return", does: "The other side of what Signal measures" },
    FE,
  ],
  "analogue-out": [
    { role: "signal", label: "Signal", does: "The signal, against Return; with no Return, against the plant common" },
    { role: "return", label: "Return", does: "The signal's return" },
    FE,
  ],
  "analogue-in": [
    { role: "signal", label: "Signal", does: "The signal, against Return; with no Return, against the plant common" },
    { role: "return", label: "Return", does: "The signal's return" },
    FE,
  ],
  "supply-in": [
    { role: "line", label: "Line", does: "Powered against Neutral" },
    { role: "neutral", label: "Neutral", does: "Line's return" },
    { role: "+v", label: "+V", does: "Powered against 0V" },
    { role: "0v", label: "0V", does: "+V's return" },
    { role: "earth", label: "Earth", does: "Drawn only" },
  ],
  "supply-out": [
    { role: "line", label: "Line", does: "Gives a voltage against Neutral while the point is on" },
    { role: "neutral", label: "Neutral", does: "Line's return" },
    { role: "+v", label: "+V", does: "Gives a voltage against 0V while the point is on" },
    { role: "0v", label: "0V", does: "+V's return" },
    { role: "earth", label: "Earth", does: "Drawn only" },
  ],
  "supply-io": [
    { role: "line", label: "Line", does: "Takes power against Neutral while something else feeds it; gives it when nothing does" },
    { role: "neutral", label: "Neutral", does: "Line's return" },
    { role: "+v", label: "+V", does: "Takes power against 0V while something else feeds it; gives it when nothing does" },
    { role: "0v", label: "0V", does: "+V's return" },
    { role: "earth", label: "Earth", does: "Drawn only" },
  ],
  through: [
    { role: "in", label: "In", does: "One conductor with Out: a supply's tag, a wire's colour and current carry on through" },
    { role: "out", label: "Out", does: "One conductor with In" },
    FE,
  ],
  // A comms port has no roles of its own (not simulated): its screen, of up to four terminals (+, −, 0V and screen), its FE.
  comms: [FE],
  none: [],
};

/** How to set a point up, for the quick reference (v0.6 E27). */
export const ROLE_NOTES = [
  "Set each terminal's role by hand: nothing is filled in for you.",
  "A terminal with no role does nothing in Simulate.",
  "The Id is what's printed on the drawing; the role is what the terminal does.",
  "Nothing set up, nothing simulated.",
];

/** Forms the device senses. */
export const INPUT_FORMS: PointForm[] = ["dry-in", "powered-in", "supply-in", "analogue-in"];
/** Forms the device switches: clicked in simulation, or following something. */
export const OUTPUT_FORMS: PointForm[] = ["contact", "powered-out", "supply-out", "analogue-out"];
export const ANALOGUE_FORMS: PointForm[] = ["analogue-in", "analogue-out"];

/**
 * A plant's letters are always typed (v0.9 E288, turning round v0.7 E28's classes): SEF, AHU, DPS. With none typed and
 * no tag, it shows `?`, Renumber leaves it and Check counts it.
 */

/** A plant item's tag as shown: its tag, or its prefix and "?" until Renumber gives it one; `?` alone with no prefix. */
export function plantLabel(item: { tag: string; prefix?: string }): string {
  return item.tag || `${item.prefix ?? ""}?`;
}

/** Field device marks drawn inside a plant view (v0.4.x M1): pictures, or *Other* with letters typed (v0.5 A66). */
export type PlantMark = "fan" | "pump" | "motor" | "valve" | "damper" | "meter" | "usage-meter" | "power-supply" | "battery" | "delta-p" | "other";
export const PLANT_MARKS: { value: PlantMark; label: string }[] = [
  { value: "fan", label: "Fan" },
  { value: "pump", label: "Pump" },
  // In place of the Motor part (v0.9 E216, R51): a motor is plant, so it has its earth, its drive and its points.
  { value: "motor", label: "Motor" },
  { value: "valve", label: "Valve" },
  { value: "damper", label: "Damper" },
  // An energy meter keeps the value "meter" (v0.7 E10); a usage meter is its pair, in m³.
  { value: "meter", label: "Energy meter" },
  { value: "usage-meter", label: "Usage meter" },
  { value: "power-supply", label: "Power supply" },
  { value: "battery", label: "Battery" },
  { value: "delta-p", label: "ΔP" },
  { value: "other", label: "Other" },
];
/** Marks of plant that turns (v0.9 E216): its power input reads *Running* or *Off* in Simulate. */
export const TURNS: readonly PlantMark[] = ["motor", "fan", "pump"];
/** Is a plant's power a single line's (v0.9 E216): its power input has one *Line* and no more. */
export const singleLine = (item: Pick<PlantItem, "points">): boolean => {
  const p = (item.points ?? []).find((q) => q.form === "supply-in");
  return !!p && p.pins.filter((t) => p.roles?.[t] === "line").length === 1;
};
/** The most letters a mark can have (v0.5 A66). */
export const MARK_LETTERS = 4;
/** Letters for the mark *Other*: trimmed, at most four characters. */
export const markLetters = (s: string): string => [...s.trim()].slice(0, MARK_LETTERS).join("");

/** What a supply gives or a load takes (v0.4.x M11): 24 V DC, 230 V AC… */
export interface SupplyType {
  v: number;
  ac: boolean;
}

/** One signal made of pins, e.g. `Airflow proven` (C, NO) or `Mains` (L, N, PE). */
export interface IoPoint {
  /** Unique on its device. */
  name: string;
  form: PointForm;
  /** Its steps with a default, cleared to come back to (v0.9 E132): *goes*, *sim*. */
  todo?: string[];
  /** Pin numbers, in the device's order. */
  pins: string[];
  /** What each pin does (v0.6 E27), by pin, set by hand; a pin with none does nothing in Simulate. */
  roles?: Record<string, PinRole>;
  /** Outputs: what it follows (up to two conditions). Unset: clicked by hand in simulation. */
  follows?: Condition[];
  /** How two conditions join. */
  join?: "and" | "or";
  /** Seconds it takes to follow. */
  delay?: number;
  /** What the delay holds back (v0.6 E18): coming on (unset), going off, or both. */
  delayFor?: "off" | "both";
  /** What it does on this job, printed along its wire under a module's terminals: "SF-01 RUNNING". */
  label?: string;
  /**
   * A module's channel that's universal (v0.6 E24): a universal input takes a
   * DI or an AI, a universal IO any of the four. A UIO module's channels are
   * all universal IO, set or not.
   */
  universal?: "in" | "io";
  /**
   * Its form set by hand on the point itself (v0.9 E299), in a module's *Terminals* or its set-up, not by *Generate*:
   * a point named as a supply (*24V out*) is listed among a module's other points, whatever its form, until it is.
   */
  formByHand?: true;
  /**
   * A controller module's digital output's kind (v0.8 E338): a relay's contact or a transistor (which switches DC
   * only). Set at Generate and on each output; its module's device's governs where it holds one (R46).
   */
  outType?: OutputType;
  /**
   * The most current a module's digital output can switch, or its power output give, amps (v0.8 E338, E339): what
   * Simulate reads its load against, and Check warns over. Set at Generate and on each; its device's governs (R46).
   */
  maxA?: number;
  // Design (design-v0.4 §2, §4). A point made in Design may have no pins yet.
  /** Its signal (v0.6 E41), from the list for its form (`signalsFor()`): Volt-free, 24 V DC, 0–10 V, NTC 10k. */
  signal?: string;
  /**
   * What a plant's analogue output is as a sensor (v0.8 E341): a resistance the input excites, a powered one driving a
   * voltage or a current, or a 2-wire transmitter powered by its 4–20 mA loop. Unset, nothing is judged.
   */
  sensor?: SensorKind;
  /**
   * What a reading point measures, and the exact sensor it is (v0.9 E61): *Temperature*, *PT1000, class B*. For
   * reference only, shown in the schedules; nothing reads them. A plant's analogue output only.
   */
  measures?: string;
  sensorType?: string;
  /** Where it goes (§4). Unset: straight to a controller channel. */
  goesTo?: "relay" | "panel";
  /** The module channel it's allocated to: a module (plant id) and its point. Unset until allocated. */
  channel?: ChannelRef;
  /**
   * Wired to its channel, confirmed by hand (design-v0.4 §5): the wiring at
   * both ends as it was when confirmed. Any change there, and it's to review again.
   */
  confirmed?: string;
  /** The channel it was let go from when its module lost it (v0.9 E232): given back if the module has it again. */
  channelWas?: ChannelRef;
  /**
   * A value typed in the plant grid that isn't right, kept as typed and flagged (v0.9 E419), by its column (`terminals`,
   * `signal`…): what's meant is offered, and Check counts it, till it's put right.
   */
  typed?: Record<string, string>;
}

/**
 * A piece of a tag shape's description pattern (v0.9 E296): words, or a tag part by its place (`f0`, `f1`…, `unit`,
 * `end`, an ending's parts before its last `end2`, `end3`…, v0.9 E618), linked by its value (its noughts dropped where `trim0`) or by its meaning (its words by its code, `words`).
 */
export type DescSeg = { t: string } | { place: string; by: "value" | "meaning"; trim0?: true };
/** A tag shape's description pattern (v0.9 E296): its pieces, and each place's codes' words (`words[place][code]`). */
export interface TagPattern {
  segs: DescSeg[];
  words: Record<string, Record<string, string>>;
  /** The plant whose description taught it (v0.9 E620): one description teaches a pattern, the rest are inferred from it. */
  from?: string;
}

/** A module's channel: the module (a plant item with `module` set) and the point that is the channel. */
export interface ChannelRef {
  module: string;
  point: string;
}

/** Where a point goes (design-v0.4 §4). */
export const GOES_TO: { value: "channel" | "relay" | "panel"; label: string; hint: string }[] = [
  { value: "channel", label: "Channel", hint: "Wired straight to a controller channel" },
  { value: "relay", label: "Channel, via relay", hint: "The plant switches a relay; its contact switches the channel (or the reverse for outputs)" },
  { value: "panel", label: "Panel only", hint: "Used in the panel's own circuits; never reaches the controller" },
];

/**
 * A point's signal (v0.6 E41) is picked from a list for its form, never
 * typed. The analogue lists go by the controller's side (ruled 29 Nov 2026):
 * what the controller reads, a plant's analogue output or a controller's AI,
 * and what it drives, a plant's analogue input or a controller's AO.
 */
export const VOLT_FREE = "Volt-free";

/**
 * A controller's digital output (v0.8 E338; v0.9 E61): a changeover relay (its terminals *IN*, *NO*, *NC*), a relay
 * with *NO* only, a transistor (DC only), a triac (24 V AC) or a solid-state relay. The panel's supply goes into *IN*,
 * *NO* out to the plant.
 */
export type OutputType = "relay" | "relay-no" | "transistor" | "triac" | "ssr";
export const OUTPUT_TYPES: { value: OutputType; label: string; hint: string }[] = [
  { value: "relay", label: "Relay, changeover", hint: "IN, NO and NC" },
  { value: "relay-no", label: "Relay, NO only", hint: "IN and NO" },
  { value: "transistor", label: "Transistor", hint: "Switches DC only" },
  { value: "triac", label: "Triac", hint: "Switches 24 V AC" },
  { value: "ssr", label: "Solid-state relay", hint: "IN and NO" },
];
export const isOutputType = (v: unknown): v is OutputType => OUTPUT_TYPES.some((t) => t.value === v);

/** A sensor's kind (v0.8 E341), on a plant's analogue output: what Check judges its loop and its input by. */
export type SensorKind = "passive" | "active-v" | "active-i" | "loop";
export const SENSOR_KINDS: { value: SensorKind; label: string; hint: string }[] = [
  { value: "passive", label: "Passive", hint: "A resistance the input excites: PT1000, NTC" },
  { value: "active-v", label: "Active voltage", hint: "Powered, it drives a voltage: 0–10 V" },
  { value: "active-i", label: "Active current", hint: "Powered on its own supply, it drives a current: 4–20 mA" },
  { value: "loop", label: "Loop-powered", hint: "A 2-wire 4–20 mA transmitter, powered by its loop" },
];
/**
 * A list's signals by family (v0.9 E61), picked from a list grouped so, each group ending with its *Other* so the list
 * never stops a designer: an *Other* is judged only as far as its family goes (a voltage, a current, a resistance).
 */
export interface SignalGroup {
  label: string;
  list: string[];
}
/** A digital point's voltage: a digital input or output (voltage). */
export const DIGITAL_GROUPS: SignalGroup[] = [
  { label: "DC", list: ["12 V DC", "24 V DC", "48 V DC", "Other DC"] },
  { label: "AC", list: ["24 V AC", "110 V AC", "230 V AC", "Other AC"] },
];
/** What the controller reads: a plant's analogue output, a controller's AI. */
/**
 * The curves controllers read, by name (v0.9 E313): the RTDs and the thermistors, a resistance sensor's curve, picked in a
 * point's *Sensor* step (E319), searchable. Names only: Ferrule draws and checks no curves. A maker's own code is *Other
 * resistance*, its exact type typed into *Sensor type* (R45: no maker's names, letters or codes here).
 */
export const RESISTANCE_CURVES: SignalGroup[] = [
  { label: "RTDs", list: ["PT100", "PT1000", "Ni1000", "Ni1000 TK5000"] },
  { label: "Thermistors", list: ["NTC 10k", "NTC 20k", "10K3A1", "10K4A1", "20K6A1", "2.2K3A1", "3K3A1", "30K6A1", "50K6A1", "100K6A1"] },
];
export const READ_GROUPS: SignalGroup[] = [
  { label: "Voltage", list: ["0–10 V", "2–10 V", "0–5 V", "Other voltage"] },
  { label: "Current", list: ["4–20 mA", "0–20 mA", "Other current"] },
  { label: "Resistance (passive)", list: [...RESISTANCE_CURVES.flatMap((g) => g.list), "Other resistance"] },
  { label: "Potentiometer", list: ["Potentiometer", "Other potentiometer"] },
];
/** What the controller drives: a plant's analogue input, a controller's AO. */
export const DRIVEN_GROUPS: SignalGroup[] = [
  { label: "Voltage", list: ["0–10 V", "2–10 V", "Other voltage"] },
  { label: "Current", list: ["4–20 mA", "0–20 mA", "Other current"] },
  { label: "Pulse", list: ["PWM", "Other pulse"] },
];
/** A group's *Other* (v0.9 E61): held as *Other voltage*, shown in its group as *Other*. */
export const isOtherSignal = (s: string): boolean => s.startsWith("Other ");
const flat = (g: SignalGroup[]) => g.flatMap((x) => x.list);
export const DIGITAL_SIGNALS = flat(DIGITAL_GROUPS);
export const READ_SIGNALS = flat(READ_GROUPS);
export const DRIVEN_SIGNALS = flat(DRIVEN_GROUPS);
/** The named ones, for what a channel's device ticks: an *Other* is judged by its family, never ticked. */
const DIGITAL_NAMED = DIGITAL_SIGNALS.filter((s) => !isOtherSignal(s));
export const READ_NAMED = READ_SIGNALS.filter((s) => !isOtherSignal(s));
export const DRIVEN_NAMED = DRIVEN_SIGNALS.filter((s) => !isOtherSignal(s));
/**
 * A digital input's voltage as typed (v0.9 E133): *12 V DC*, *24vac*, *5 dc*, held as *12 V DC*; nothing for what isn't a
 * voltage with AC or DC. Any voltage, as makers differ: 5 V on some controllers, 10 V on others.
 */
export function digitalVoltage(typed: string): string | undefined {
  const m = /^\s*(\d+(?:[.,]\d+)?)\s*(?:v|volts?)?\s*(ac|dc)\s*$/i.exec(typed);
  const v = m ? Number(m[1]!.replace(",", ".")) : 0;
  return m && v > 0 && v <= 1000 ? `${v} V ${m[2]!.toUpperCase()}` : undefined;
}
export const isDigitalVoltage = (s: string): boolean => digitalVoltage(s) === s;
/** Offered as it's typed, and ticked for what an input reads: the list's, and two more common on controllers. */
export const DIGITAL_COMMON = ["5 V DC", "10 V DC", ...DIGITAL_NAMED];
/** Voltages once each, DC then AC, each rising. */
export function sortDigital(list: string[]): string[] {
  const at = (s: string) => (s.endsWith("AC") ? 1e6 : 0) + parseFloat(s);
  return [...new Set(list.filter(isDigitalVoltage))].sort((a, b) => at(a) - at(b));
}
/**
 * A power point's voltage (v0.9 E611, ruled 28 Dec 2026, 14:32 to 15:20): what it needs (a *Power output*, what it gives),
 * picked from a fixed list, the same in every project and never the project's own supplies, so nothing drawn suggests
 * it (14:32: a designer picks what's needed, not what's there); or another, typed as a device's *Takes* is. Held in the
 * point's `signal`, and required: a power point isn't set up till it has one, or its device says.
 */
export const POWER_VOLTAGES = ["24 V DC", "24 V AC", "24 V AC/DC", "230 V AC", "400 V AC"];
/** A power point's voltage as typed (*24vdc*, *110 V AC*, *12 V AC/DC*), held as *24 V DC*; none for what isn't one. */
export function powerVoltage(typed: string): string | undefined {
  const m = /^\s*(\d+(?:[.,]\d+)?)\s*(?:v|volts?)?\s*(ac\s*\/\s*dc|dc\s*\/\s*ac|ac|dc)\s*$/i.exec(typed);
  const v = m ? Number(m[1]!.replace(",", ".")) : 0;
  if (!m || !(v > 0 && v <= 1000)) return undefined;
  const k = m[2]!.replace(/\s+/g, "").toUpperCase();
  return `${v} V ${k === "DC/AC" ? "AC/DC" : k}`;
}
export const isPowerVoltage = (s: string): boolean => powerVoltage(s) === s;
/** A power point's voltage's kind (v0.9 E611): AC, DC, or either (*AC/DC*); none for no voltage. */
export function voltageKind(s: string | undefined): "ac" | "dc" | "both" | undefined {
  const v = s ? powerVoltage(s) : undefined;
  return !v ? undefined : v.endsWith("AC/DC") ? "both" : v.endsWith("AC") ? "ac" : "dc";
}
/** The forms given a voltage (v0.9 E611): *Power input*, *Power output*, *Power in/out* (a *Through* point carries one). */
export const VOLTAGE_FORMS: ReadonlySet<PointForm> = new Set<PointForm>(["supply-in", "supply-out", "supply-io"]);
/** Every signal on any list: what a file may hold, with any digital voltage (`isSignal`), and a power point's (v0.9 E611). */
const ALL_SIGNALS = new Set([VOLT_FREE, ...DIGITAL_SIGNALS, ...READ_SIGNALS, ...DRIVEN_SIGNALS]);
export const isSignal = (s: string): boolean => ALL_SIGNALS.has(s) || isDigitalVoltage(s) || isPowerVoltage(s);
/** A signal's family (v0.9 E61): what its channel is judged by, an *Other* with its group. */
export function signalFamily(s: string): "voltage" | "current" | "passive" | "pulse" | "digital" | "volt-free" | undefined {
  if (s === VOLT_FREE) return "volt-free";
  if (DIGITAL_SIGNALS.includes(s) || isDigitalVoltage(s)) return "digital";
  if (s === "PWM" || s === "Other pulse") return "pulse";
  if (/mA$/.test(s) || s === "Other current") return "current";
  if (/ V$/.test(s) || s === "Other voltage") return "voltage";
  if (READ_GROUPS[2]!.list.includes(s) || READ_GROUPS[3]!.list.includes(s)) return "passive";
  return undefined;
}
/** What a reading point measures (v0.9 E61), offered as it's typed; anything else may be typed. */
export const MEASURES = ["Temperature", "Humidity", "Pressure", "Differential pressure", "CO₂", "Air quality", "Flow", "Level", "Light", "Position"];

/**
 * A plant's or a network's protocol (v0.6 E41): one of the common ones, or
 * anything else typed under *Other…*, compared by what's typed.
 */
export const PROTOCOLS = ["BACnet/IP", "BACnet MS/TP", "Modbus TCP", "Modbus RTU", "M-Bus", "KNX", "DALI", "LonWorks", "OPC UA", "MQTT"];

/**
 * A plain condition (controller.md §6): a thing and a state. `ref` is an
 * element id (a coil energised, a contact closed, a lamp lit, a switch on)
 * or a point, `plant:<plant id>:<point name>`.
 */
export interface Condition {
  ref: string;
  on: boolean;
}

/**
 * A statement about how the drawing should behave (controller.md §6),
 * judged live in Simulate as the panel is operated (v0.6 E19):
 *  - "should": an input point should be on (or off) when the conditions
 *    hold, and the other way when they don't;
 *  - "never": the conditions should never hold.
 */
export interface Expectation {
  id: string;
  kind: "should" | "never";
  /** "should": the input point, `plant:<id>:<point>`. */
  point?: string;
  /** "should": the state it should be in when the conditions hold (on unless set). */
  on?: boolean;
  /** One or two conditions. */
  when: Condition[];
  join?: "and" | "or";
  note?: string;
  /** Generated by this interlock (its id): follows it when edited or removed (design-v0.4 §6). */
  interlock?: string;
}

/** A revision cloud around what changed, on one sheet. */
export interface Cloud {
  id: string;
  pageId: string;
  /** x, y, w, h in grid units. */
  rect: [number, number, number, number];
}

/** Conductor sizes offered (v0.7 E33), in mm²; any other can be typed. */
export const WIRE_SIZES = ["0.5", "0.75", "1.0", "1.5", "2.5", "4.0", "6.0", "10", "16", "25", "35", "50"];
/** A size as printed on the drawing, always with its unit (ruled 30 Nov 2026): "1.5" → "1.5mm²". */
export const sizeText = (s: string): string => (s ? `${s}mm²` : "");
/** A size as given, tidied: "1 mm²" → "1", "1,5" → "1.5"; empty for none. */
export function cleanSize(v: string): string {
  return v.replace(/mm²|mm2|mm/gi, "").replace(",", ".").trim();
}

/** A revision's status as offered (v0.7 E31); any other text can be typed. */
/** A revision's status (v0.9 E377): a set process, its stage a dot in the title block. */
export const REVISION_STATUSES = ["Provisional", "For approval", "Issued for construction", "As built", "As fitted"] as const;
export type RevisionStatus = (typeof REVISION_STATUSES)[number];
/**
 * Text as a status (v0.9 E377): one of the five as it is; *For construction* (offered before) as *Issued for
 * construction*; anything else *Provisional*, its words kept to go at the end of its revision's description.
 */
export function asStatus(text: string): { status: RevisionStatus; kept?: string } {
  const t = text.trim();
  const one = REVISION_STATUSES.find((s) => s.toLowerCase() === t.toLowerCase());
  if (one) return { status: one };
  if (/^for construction$/i.test(t)) return { status: "Issued for construction" };
  return t ? { status: "Provisional", kept: t } : { status: "Provisional" };
}

export interface Revision {
  rev: string;
  date: string;
  drawnBy: string;
  description: string;
  /** What the issue is for: one of five since v0.9 E377 (free text before, v0.7 E31), shown as the title block's dots. */
  status: RevisionStatus;
  /** Clouds marking this revision's changes. Only the latest revision's clouds are drawn. */
  clouds: Cloud[];
}

/**
 * A template (DESIGN.md §2, §4): a sheet or a section drawn once and stamped
 * out again with new plant and new tags. It carries copies of the plant
 * items it refers to, so it can go into another project.
 */
export interface Template {
  id: string;
  name: string;
  /** "sheet": becomes a new sheet. "section": stamped onto the current sheet. */
  kind: "sheet" | "section";
  /** Plant items referred to, as they were when the template was saved. */
  plant: PlantItem[];
  title: string;
  boundaryY: number | null;
  sections: Section[];
  elements: Element[];
  segments: Segment[];
  /** Size of the stamped area, for section templates. */
  size: [number, number];
  /** Supplies referred to, whole, as they were when the template was saved (v0.6 E29). */
  supplies?: Supply[];
  /** Their conductors. */
  distributions?: Distribution[];
  /** The devices its parts and plant are (v0.5 A70), so it brings them with it. */
  devices?: ProjectDevice[];
  /** Its wires' own sizes and cables, by a leg of each (v0.9 E230). */
  sizes?: Record<string, { size?: string; cable?: string }>;
}

/**
 * A supply (v0.6 E29): one voltage system, its voltage and system set once,
 * its conductors under it (`Distribution`). Separate systems at one voltage
 * are separate supplies. Earth isn't a supply.
 */
export interface Supply {
  id: string;
  /** Typed: "Mains", "Controls". */
  name: string;
  /**
   * In volts: between lines (400 on a three-phase supply); on a DC split
   * supply, either side of M (15 for ±15 V). 0: not set.
   */
  voltage: number;
  system: SupplySystem;
}

export type SupplySystem = "1ph" | "3ph" | "3ph-n" | "dc" | "dc-split" | "ac-control";

/** What a conductor is in its supply: set by the system, shown and not picked. */
// "pe": the panel's one Earth (v0.8 E149), on no supply.
export type ConductorRole = "line" | "l1" | "l2" | "l3" | "neutral" | "dc+" | "dc0" | "m" | "dc-" | "pe";

/** Each system, the conductors it has by role, in order. */
export const SUPPLY_SYSTEMS: { value: SupplySystem; label: string; roles: ConductorRole[]; ac: boolean }[] = [
  { value: "1ph", label: "Single phase AC", roles: ["line", "neutral"], ac: true },
  { value: "3ph", label: "Three phase AC", roles: ["l1", "l2", "l3"], ac: true },
  { value: "3ph-n", label: "Three phase AC + N", roles: ["l1", "l2", "l3", "neutral"], ac: true },
  { value: "dc", label: "DC", roles: ["dc+", "dc0"], ac: false },
  { value: "dc-split", label: "DC split", roles: ["dc+", "m", "dc-"], ac: false },
  // Control power off a transformer's secondary (v0.8 E102): a feed and a return as single phase has,
  // named +V and 0V as on a control circuit, and checked as AC.
  { value: "ac-control", label: "AC control", roles: ["dc+", "dc0"], ac: true },
];

/** A role as shown, and a new conductor's name. */
export const ROLE_NAMES: Record<ConductorRole, string> = { line: "Line", l1: "L1", l2: "L2", l3: "L3", neutral: "Neutral", "dc+": "+V", dc0: "0V", m: "M", "dc-": "-V", pe: "Earth" };
/** A conductor by its letter: what a new supply's are named (v0.9 E248), and the Incoming supply's terminals. *Neutral* is said where there's a column to say it. */
export const roleLetter = (role: ConductorRole): string => (role === "line" ? "L" : role === "neutral" ? "N" : ROLE_NAMES[role]);

/**
 * The panel's one Earth (v0.8 E149), built in: every project has it, on no supply, with no voltage and no load. Every
 * earth symbol but a clean earth (FE), every terminal of the Earth type and every earth block is on it; a rail on it
 * is an earth rail. A separate clean earth is an ordinary conductor of the drafter's naming.
 */
export const EARTH_DIST = "earth";
export const earthDistribution = (): Distribution => ({ id: EARTH_DIST, supply: "", role: "pe", name: "E", colour: "GnYe" });

/**
 * Where a role's conductor goes when the system changes (v0.6 E29): Line
 * becomes L1 and keeps its name, tag and colour, as a return stays a return.
 */
export const ROLE_SLOT: Record<ConductorRole, string> = { line: "feed", l1: "feed", "dc+": "feed", l2: "feed2", l3: "feed3", neutral: "return", dc0: "return", m: "return", "dc-": "minus", pe: "earth" };

/** A role that feeds (Line, L1 to L3, +V; -V feeds against M), or returns (Neutral, 0V, M). */
export const roleFeeds = (r: ConductorRole) => ROLE_SLOT[r] !== "return" && r !== "pe";
/** Whether a conductor can be switched onto another (E49): a line, or a neutral (v0.9 E161: a four-pole isolator's); no other return. */
export const roleSwitches = (r: ConductorRole) => roleFeeds(r) || r === "neutral";

export const systemOf = (s: SupplySystem) => SUPPLY_SYSTEMS.find((x) => x.value === s) ?? SUPPLY_SYSTEMS[0]!;

/**
 * A supply's conductor (design-v0.2 §2, v0.6 E29): what distribution blocks
 * and power rails pick, by identity; those on the same one are one net on
 * every sheet. Its role is its supply's; its name, tag and colour its own.
 */
export interface Distribution {
  id: string;
  /** The supply it's a conductor of. */
  supply: string;
  role: ConductorRole;
  /** As printed beside a block or rail: "L1", "N", "CCT", "0V". */
  name: string;
  /** Core colour code (Bn, Bu, Wh…), for the blocks and rails on it and the wires they colour. */
  colour?: string;
  /** Its conductor size in mm² as given ("1.0", v0.7 E33): every wire on it has it unless given its own. */
  size?: string;
  /**
   * Its numerical tag (v0.5 A23, design-wire-numbering §2): every wire on it
   * carries this number. Given from 1 in the order conductors are made; 0 is
   * allowed (the controls' 0 V). Unique, or Check says so.
   */
  tag?: number;
  /**
   * *Mark with name* (v0.8 E232): every wire on it is marked with its name (`UL`) in place of its number, on the
   * drawing, the wire list and the schedules; its number isn't printed anywhere, and is kept for when it's unticked.
   */
  markWithName?: boolean;
  /**
   * *Number by terminal* (v0.9 E162): a wire on it that reaches a terminal takes the terminal's number, not its own
   * (a pan assembly's neutral, whose wires each have their own hole); one that reaches none keeps its own. Unset: off.
   */
  numberByTerminal?: boolean;
  /**
   * A switched line (E49): the line of the same supply it's switched from, its
   * own or another switched line, or its neutral (v0.9 E161), never another return. Its role is that line's: it
   * shares the supply's voltage, band and return. What switches it is read
   * from the drawing. Unset: one of the supply's own conductors.
   */
  from?: string;
}

/**
 * A three-phase supply's voltage to neutral (v0.8 E123), from its voltage between lines: the nominal one, not
 * the sum (400 gives 230, 415 gives 240, 380 gives 220); any other is its voltage over √3, to the nearest volt.
 * The one place it's worked out: Check's *takes* finding, Simulate's amps and the Supplies window read it.
 */
export function toNeutral(betweenLines: number): number {
  const nominal: Record<number, number> = { 400: 230, 415: 240, 380: 220 };
  return nominal[betweenLines] ?? Math.round(betweenLines / Math.sqrt(3));
}

/** The voltages *Voltage* offers for each system (v0.8 E123): a list to pick from, still typed over freely. */
export const VOLTAGES_OFFERED: Record<SupplySystem, number[]> = {
  "1ph": [230, 110],
  "3ph": [400],
  "3ph-n": [400],
  dc: [24, 12, 48, 110],
  "dc-split": [24, 12, 48, 110],
  "ac-control": [24, 12, 48, 110],
};

/**
 * A supply's voltage band, as BS 7671 has it (v0.5 A23, v0.6 E29): extra-low
 * up to 50 V AC or 120 V DC, low above, worked out from its voltage and
 * system. A DC split supply's band is by +V to -V, twice its voltage. A
 * voltage not set gives no band. A return is drawn at its supply's.
 */
export function voltageBand(s: Pick<Supply, "voltage" | "system">): "elv" | "lv" | undefined {
  if (!(s.voltage > 0)) return undefined;
  const sys = systemOf(s.system);
  const v = s.system === "dc-split" ? 2 * s.voltage : s.voltage;
  return v <= (sys.ac ? 50 : 120) ? "elv" : "lv";
}

export interface Project {
  format: typeof FORMAT;
  version: number;
  id: string;
  project: ProjectInfo;
  titleBlock: string;
  plant: PlantItem[];
  /** Controllers (controller.md §4): their modules are plant items with `module` set. */
  controllers?: Controller[];
  /** Systems in Design (design-v0.4 §2): names, in order. Plant names one in `system`. */
  systems?: string[];
  /**
   * Each tag shape's description pattern (v0.9 E296), by its key (its family's first part and layout, `FCU-·-·…`, v0.9
   * E612, E631): taught from a description when it's asked for (v0.9 E628).
   */
  tagPatterns?: Record<string, TagPattern>;
  /**
   * A pattern read from a description, to review before it's set (v0.9 E623), by its shape's key: nothing of its shape
   * follows it or is inferred from it till it's saved; `from`, the plant it was read from.
   */
  tagReview?: Record<string, TagPattern & { from: string }>;
  /**
   * The main poles last set or placed for each isolator function (v0.9 E602, ruled 29 Dec 2026, 01:03), by function
   * (`isolator`, `breaker`, `contactor` …): kept with the project as they're set, whatever the order of its sheets, and
   * taken by the next of that function held to place (2 the first time).
   */
  poles?: Record<string, number>;
  /** Networks comms plant is on (design-v0.4 §7). */
  networks?: Network[];
  /** *Suggest*'s answers (v0.9 E298), kept from its last *Apply*: the next goes in the same order. */
  suggest?: SuggestAnswers;
  /** Supplies (v0.6 E29), each a voltage system. Starts empty. */
  supplies: Supply[];
  /** The supplies' conductors, which distribution blocks and power rails pick. */
  distributions: Distribution[];
  pages: Page[];
  conductors: Conductor[];
  revisions: Revision[];
  templates: Template[];
  /** What the drawing should do, checked by simulation (controller.md §6). */
  expectations: Expectation[];
  /**
   * Rows pinned in Simulate's panel (v0.8 E113), by their key (`operate:<ref>`, `watch:<ref>`, `power:<ref>`,
   * `expect:<id>`), in the order they were pinned. Kept in the file; a pin isn't a step on the undo list.
   */
  simPins?: string[];
  /** Pictures kept in the project file: pasted or dropped images, the title block logo. */
  assets: Record<string, Asset>;
  /** The title block's logo, an asset id. */
  logo?: string;
  /** GA device sizes changed from the generic ones (ga.ts GA_SIZES), mm. */
  gaSizes?: Record<string, { w?: number; h?: number }>;
  /**
   * The panel's rules of thumb (v0.9 E9), held once for its layouts: room from trunking to a rail's parts, mm (25), and a
   * rail's spare length, % (20); and the build pack's rail and trunking fixings (v0.9 E10): their
   * inset from each end (20) and their most spacing (200). Unset, those figures.
   */
  layoutRules?: { trunkingRoom?: number; spareRail?: number; /** *Mark-out spacing* (v0.9 E109), mm: marks nearer than this go on another pass. */ markSpacing?: number; /** *Door edge clearance* (v0.9 E96), mm (25): Check warns of anything nearer a door's edge. */ doorEdge?: number; /** *Door thickness* (v0.9 E127), mm (2): the door's sheet, in the 3D view. */ doorThickness?: number; /** The terminal table's figures (v0.9 E399), each typed over where it differs from Ferrule's. */ terminals?: TermFiguresOwn; };
  /**
   * The panel data and the build notes (v0.9 E14; v0.9 E537, one grid), held once for the panel and set in its Panel
   * window: each row's one value and its two ticks (`panel`, `build`), rows of the drafter's own, and their order, as
   * JSON (`panelData()`). A Panel data table on a sheet shows the rows ticked for it, a Build notes table those ticked for
   * it (they each held their own, `buildNotes` apart). Unset, their rows as they start.
   */
  panelData?: string;
  /** Devices from the device table this project uses (copies of library entries, or its own). */
  devices?: ProjectDevice[];
  /** Each terminal strip's settings (v0.9 E405), by its name. Its blocks are on its rails (`GaItem.strips`). */
  strips?: Record<string, StripSettings>;
  /** Strips' names on their end brackets as group markers (v0.9 E405): the project's, a strip saying where it differs. */
  groupMarkers?: true;
  /** The panel (v0.9 E85): its enclosure and its internal walls. Every project opened has one, and its surfaces with it. */
  panel?: PanelBox;
  /** Offer the shared device library in this project. Off: only the project's own devices. */
  useDeviceLibrary?: boolean;
  /** Rolling backups (v0.5 A12): a dated copy at most every so many minutes, while it changes, so many kept (none: no copies). */
  backups: Backups;
  /**
   * *Lock numbering* (v0.7 E27): while set, every tag, terminal number and wire
   * number that exists is kept through Renumber, as if each were locked. `at`
   * is the latest revision's issue when it was turned on. Unset: off.
   */
  numberingLock?: { at: string };
  /** *Show pan ways* (v0.9 E153): a device on a pan assembly's way says which beside its tag on the sheets, *F3 · 1L1*. On in a new project (v0.9 E186). */
  showPanWays?: true;
  /** The highest label plate number given (v0.8 E1): the next plate is one more, so a deleted plate's tag isn't given out again. */
  plateTags?: number;
  /** The general checks heading the Inspection test sheet (v0.7 E35), one a row, edited under Project…. */
  inspectionChecks: string[];
  /** What's ticked as a panel's built (v0.9 E256), in four parts, a line each, edited under Project…: at the end of the build pack's steps, and all of it on its last page. */
  finishingChecks: FinishingChecks;
}

export interface FinishingChecks {
  drilling: string[];
  runs: string[];
  parts: string[];
  /** On the last page alone. */
  whole: string[];
}
/** Its parts, by the names they have wherever they're shown. */
export const FINISHING_PARTS: [keyof FinishingChecks, string][] = [["drilling", "Drilling and cutting"], ["runs", "Rail and trunking"], ["parts", "Parts and labels"], ["whole", "The whole panel"]];
/** What a new project's start with. */
export const DEFAULT_FINISHING_CHECKS: FinishingChecks = {
  drilling: ["Every hole and cut edge deburred", "Anti-corrosion treatment on all bare metal", "Swarf cleared"],
  runs: ["Tight, level and square", "Trunking lids cut"],
  parts: ["Every part held, the right way up", "Device labels on", "Label plates on, as the drawings"],
  whole: ["Metalwork bonded", "Doors close and open without catching", "Locks and handles work, the keys with it", "Trunking lids with it, protective film off, nothing loose left in it"],
};

/** The general checks a new project's Inspection sheet starts with (v0.7 E35); the first, the build pack signed (v0.9 E256). */
export const DEFAULT_INSPECTION_CHECKS = [
  "Built to its build pack, and the pack signed",
  "Enclosure undamaged and doors aligned",
  "Finish as specified",
  "Rating plate, labels and terminal markings fitted and legible, as the drawings",
  "Earthing and bonding of doors, gland plates and backplate",
  "Devices as the layout, the right way up and secure",
  "Doors, locks and handles work",
  "Cable entries and gland plates as specified",
  "Nothing loose, no sharp edges",
  "Ventilation and fans fitted and clear",
  "Every wire and cable rated for the highest voltage in its trunking, or kept apart",
  "Terminals tight",
];

export interface Backups {
  /** Minutes between copies, at least. */
  every: number;
  /** How many copies are kept, the oldest going first. 0: none are taken. */
  keep: number;
}

/** What a new project starts with (§5 D1): a copy every 30 minutes while it changes, the latest 3 kept (v0.6 E12). */
export const DEFAULT_BACKUPS: Backups = { every: 30, keep: 3 };
/** The limits the settings are kept within. */
export const BACKUP_LIMITS = { every: { min: 1, max: 1440 }, keep: { min: 0, max: 100 } } as const;

/** An image kept inside the project file. */
export interface Asset {
  /** A data: URL (image/png, image/jpeg or image/svg+xml). */
  data: string;
  /** Pixel size, for its shape. */
  w: number;
  h: number;
  name?: string;
}

export function emptyInfo(title = "Untitled project"): ProjectInfo {
  return {
    title,
    panelName: "",
    client: "",
    jobNo: "",
    drawingNo: "",
    drawnBy: "",
    drawnDate: "",
    checkedBy: "",
    checkedDate: "",
    serialNo: "",
  };
}

/** A new serial number for a project (v0.8 E7): ten random digits, written 3-4-3. Unlikely to repeat in one shop. */
export function newSerialNo(): string {
  const d = [...crypto.getRandomValues(new Uint8Array(10))].map((b) => String(b % 10)).join("");
  return `${d.slice(0, 3)}-${d.slice(3, 7)}-${d.slice(7)}`;
}

/**
 * A deep copy of project data. Not `structuredClone`: in the editor the
 * project is a reactive proxy, which `structuredClone` refuses to copy.
 */
export function clone<T>(v: T): T {
  return JSON.parse(JSON.stringify(v));
}

let counter = 0;
/** Short unique id with a type prefix, e.g. `e_k3j9x2a`. */
export function newId(prefix: string): string {
  counter = (counter + 1) % 1296;
  const rand = Math.floor(Math.random() * 36 ** 5)
    .toString(36)
    .padStart(5, "0");
  return `${prefix}_${rand}${counter.toString(36).padStart(2, "0")}`;
}

/** A date as the title block and revisions write it, day first: 27/11/2026. */
export function dateText(d = new Date()): string {
  return d.toLocaleDateString("en-GB");
}

export function newPage(number: number, title = ""): Page {
  return { id: newId("pg"), number, title, boundaryY: null, sections: [], elements: [], segments: [] };
}

export function newProject(id: string, title = "Untitled project"): Project {
  return {
    format: FORMAT,
    version: FORMAT_VERSION,
    id,
    project: { ...emptyInfo(title), serialNo: newSerialNo() },
    titleBlock: "default-a4",
    plant: [],
    supplies: [],
    distributions: [earthDistribution()],
    pages: [newPage(1, "Sheet 1")],
    conductors: [],
    revisions: [{ rev: "A", date: "", drawnBy: "", description: "First issue", status: "Provisional", clouds: [] }],
    templates: [],
    expectations: [],
    assets: {},
    backups: { ...DEFAULT_BACKUPS },
    inspectionChecks: [...DEFAULT_INSPECTION_CHECKS],
    finishingChecks: clone(DEFAULT_FINISHING_CHECKS),
    // On to start (v0.9 E186, R9's second exception).
    showPanWays: true,
  };
}

/**
 * The mark a supply's conductor gives every wire on it (v0.5 A23, v0.8 E232): its name where *Mark with name* is
 * ticked and it has one, else its number; none with neither.
 */
export function supplyMark(d: Distribution): string {
  if (d.markWithName && d.name.trim()) return d.name.trim();
  return d.tag === undefined ? "" : String(d.tag);
}
