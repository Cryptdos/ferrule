/**
 * The build pack by a builder's routine (v0.9 E10, turning round v0.8 E386's surface at a time): one operation across
 * the whole panel at a time. *Build inventory* (the cut list, the parts to fit, the label plates' rivets), a *Checklist* (every
 * hole by size and piece, every part to fit), then *Mark out* a page a piece of steel, *Drill* a bit size a piece,
 * *Cut out* its square holes, and the fitting: what's screwed down, rail and trunking, the door (its plates before what goes through them), and what goes
 * on the rails, a rail at a time. It ends when everything is mounted: nothing of the wiring. Read from the layouts,
 * changing none of them; measured in whole millimetres from each piece's own datum.
 */
import { panFreePoles, panName, panOf, panParts, panSeats, wayCoverBox, wayName } from "./pan";
import { standingOn } from "./stands";
import { bareCutout } from "./forshow";
import { resolveFields } from "./fields";
import { cutPieces, fusedRating, fuseSaid, ratingWords } from "./schedules";
import { doorCutout, doorDevicePart, railNumber, doorHoleCentre, doorOwner, doorPanes, frameMembers, frameSaid, onFrame, gaItemName, gaSize, handleTie, isSideView, isWallView, layoutRules, LAYOUT_RULES, overRail, paneName, screwedHere, plateRect, plateTag, railUnder, runsUp, throughPage, trunkingSaid, uprightRailUnder, gaWords, ovalEnds } from "./ga";
import { SURFACE_TITLES } from "./panel";
import { legendPlateOf } from "./platemake";
import { inventory, inventoryPages, type InvLine } from "./inventory";
import { bondPicture, finishPages, togetherList, togetherPages, type BondPicture, type FinishLine, type TogetherLine } from "./packend";
import { PUSH_RIVET, plateHoles, takesRivet } from "./plates";
import type { Element, GaItem, Page, Project, TermBlock } from "./model";
import { blockBuilderNotes, levelOrder, stripCovers, blockSetup, blockWidth, jumperName, jumperSpan, levelName, placedStrips, stackWords, stripBlocks, stripItem, endPlateWords, stripBom, stripSettingsOf, placedStripOf, blockMarked, type BuiltPiece, type PlacedStrip } from "./strips";
import { stripPieceShapes, stripUp, type TermShape } from "./termdraw";
import { FN_WORDS, blockName, markerEnds, sizeKey, termFigures, termSize } from "./termrules";
import { terminalColourName } from "./devices";
import { picLayout, type StripRail } from "./strippic";
import { blockWords } from "./termnames";
import { PLATES_PAGE, PLATES_TOP } from "./platesheet";
import { displayTag } from "./tags";
import { plateCut, type Cut } from "./plateshape";
import { buttsWords, type Run } from "./fitorder";
import { locatedById, withElementIndex } from "./elementindex";
import { deviceLabels } from "./devicelabels";
import { labelsOnDevices } from "./panelsays";
import { goes, PIECE_PAGE, PIECE_SPLIT } from "./packplace";
import { heldBy, layTable, oneLine, railTables, TABLE, type PickRow } from "./packtable";
import { markLetter, railRoom, whereOf, frontEdge, wrapWords, PACK_BOTTOM, PACK_MIN_K, type PackWhere, PACK_NO_R } from "./packpages";
import { bareSaid, pickSaid, whySaid } from "./picksaid";
import { jumperChannels, jumperSideSaid } from "./jumpers";

/** A thing drawn on a fitting page: light where it's fitted already, heavy and numbered where it's fitted now. */
export interface PackItem {
  id: string;
  kind: GaItem["kind"] | "cutout" | "waycover";
  x: number;
  y: number;
  w: number;
  h: number;
  heavy: boolean;
  no?: number;
  /** A rail or a run of trunking that's upright: its own way, not its shape's, a short rail being wider than it's long. */
  up?: true;
  /** A round cut-out's diameter, drawn as a circle; an oval's ends round. */
  d?: number;
  oval?: true;
  /**
   * Which edge its top is at, where it isn't the upper one (v0.9 E153): the left on an upright rail, the busbar's side on
   * a pan assembly's way; a terminal strip's its field side (v0.9 E413, B), the right on an upright rail, and turned (v0.9
   * E479) the left, or the foot on a level one.
   */
  top?: "left" | "right" | "down";
  /** A pan assembly's fixings (v0.9 E153), drawn to show it's screwed down: they're not measured, as its own holes are (v0.9 E242). */
  fixings?: [number, number][];
  /** Fitted in a step still to come (v0.9 E242, E251): dashed, with its name, so its room is seen to be left. */
  next?: string;
  /** A plate's fixing holes, each with its size (v0.9 E169); `stuck`, a plate with none, drawn dashed. */
  holes?: [number, number, number][];
  stuck?: true;
  /** On a piece fitted whole (v0.9 E905): what it's marked by, the letter of its hole or its plate's number, and what it looks like. */
  mark?: string;
  look?: "lamp" | "button" | "selector";
  /** A lamp's colour, by its code. */
  colour?: string;
}

/**
 * A row of a page's table (v0.9 E935), the one every page has (`packtable.ts`): what it goes by, what it is, its tag and what
 * it's for, and where it goes.
 */
export interface PackRow {
  /** Its number, in a ring: a thing that's fixed, the same from its marking out to its fixing (v0.9 E937). */
  no?: number;
  /** What it's marked by where that isn't a number: its hole's letter, or its label plate's own (*LP3*). */
  mark?: string;
  /** Its layout item. */
  id?: string;
  /** The heading it's under, with what to do with each (v0.9 E935): *Trunking: a line along its centre, ticked at both ends*. */
  group?: string;
  what: string;
  /** A lamp's colour, by its code: shown by its name as well as said in it. */
  colour?: string;
  /** Its tag, under what it is (v0.9 E907). */
  tag?: string;
  /** What it's for (v0.9 E907): under what it is. */
  note?: string;
  /** All on from what it is (v0.9 E935), where that's a word or two: *Ø22.5 · P2-21 · PANEL LIVE*. */
  flat?: true;
  /** One of several alike (v0.9 E948): what they are is said once over them, with how many to pick up, and its own row says the rest. */
  alike?: true;
  size?: string;
  /**
   * Where it is, across and down, mm from the datum (v0.9 E111, E935): **one figure is a centre, two are edge to edge, and in
   * brackets is the same from the opposite edge**, *140 to 176 (174)*; a line each for an oval's two centres.
   */
  across?: string;
  down?: string;
  /** How far along its rail it is (v0.9 E238): *216 to 252*, from the rail's left end (an upright one's top), or *touching the last*. */
  along?: string;
  /** What it butts up to, of the pieces on already (v0.9 E242): *1, at its top*; *3 and 4*. */
  butts?: string;
  /** What holds it (v0.9 E169): *2 × push rivet Ø3.2*, *adhesive*, *fixings, through its own holes*; said by it where it isn't what holds the most. */
  fixed?: string;
  /** A pan's way covers (v0.9 E912), all in one line: no number, a yellow mark as they are on the picture. */
  covers?: true;
}
/** What's drilled with the one bit (v0.9 E906): each hole by its letter, or a label plate's together by its number (v0.9 E939). */
export interface PackHoles {
  what: string;
  each: { letters: string[]; says?: string }[];
}

/**
 * A mark on a piece of steel (v0.9 E10), in its mm from its datum: a hole to drill (`hole`, its size), a `corner` of
 * something screwed down, a `shaft` centre carried across from a door handle, a rectangular `rect` cut-out by its corners
 * (its face light round it), an `oval` cut-out by its two end centres and its width (v0.9 E279; its box as a rectangle's),
 * or a cut-out `unset`. Rail and trunking have a line (`PackLine`) and what's screwed down its outline (`PackOutline`),
 * not holes (v0.9 E242).
 */
export interface PackMark {
  kind: "hole" | "corner" | "shaft" | "rect" | "oval" | "unset";
  x: number;
  y: number;
  /** A hole's size. */
  d?: number;
  /** A rectangle's size (its cut-out), and its face round it where that's bigger. */
  w?: number;
  h?: number;
  face?: { x: number; y: number; w: number; h: number };
  /** Which way a corner mark points: its thing lies to the right and down (`tl`) or left and up (`br`). */
  corner?: "tl" | "br";
  /** What it's for: a part's tag and its name, a plate's, a rail's piece number; and the tag alone, where it has one. */
  of?: string;
  tag?: string;
  /** The layout item that goes through it, so it's fitted by the letter it was marked out with (v0.9 E905). */
  id?: string;
  /** A plate's fixing hole (v0.9 E25, E165): a push rivet goes in it, or a fixing to suit. */
  plate?: true;
  /** Drawn heavy: what's drilled or cut off this page's list (v0.9 E906). */
  heavy?: boolean;
  /** Made on an earlier pass of its mark-out (v0.9 E20): greyed, without its figures. */
  done?: boolean;
  /** Its letter on this page (v0.9 E171), the same on its piece's marking out and drilling; only where it's marked or made here. */
  letter?: string;
}


/**
 * A centre line to draw for a piece of rail or trunking (v0.9 E242), past both its ends, with a tick where it starts and
 * stops: the piece is laid on it. Its figures are from the datum.
 */
export interface PackLine {
  no: number;
  id: string;
  kind: "rail" | "trunking";
  what: string;
  up: boolean;
  /** Its centre line: how far down (across, for one that runs up). */
  at: number;
  /** Where it starts and stops, the other way. */
  from: number;
  to: number;
  /** The piece, in the steel's mm from its top left. */
  box: { x: number; y: number; w: number; h: number };
}
/** The outline to mark of what's screwed down (v0.9 E242): held to its corners and marked through its own holes. */
export interface PackOutline {
  id: string;
  /** Its number, the one it's screwed down by (v0.9 E937). */
  no: number;
  what: string;
  size: string;
  down: [number, number];
  across: [number, number];
  box: { x: number; y: number; w: number; h: number };
  /** A pan assembly's fixings, drawn and not measured. */
  fixings?: [number, number][];
}

/**
 * A piece's marks in passes (v0.9 E20): a mark goes on the first pass where each of its figures, across and down, is
 * either one the pass has already or at least `gap` mm from every figure on it (*Mark-out spacing*, 15 mm to start: v0.9
 * E171; it was 5, then 10), and the pass's list has room for it (`room`: its lines, and how many a page takes); a
 * rectangle's four sides go together. So at 5 mm 4, 5, 10, 12, 15, 18 and 19 make 4, 10, 15; then 5, 12, 18; then 19.
 *
 * **Down the piece a row at a time, a row of holes kept whole** (v0.9 E948, ruled 2 Jan 2027, 06:46: "can we prioritise same
 * row/col going in at the same time"), and a label plate's holes together (v0.9 E939); a column at a time where that's
 * fewer passes, and a row split where keeping it whole takes more. What goes through is before the label plates' fixings
 * (v0.9 E912), so a row of lamps isn't split by a plate's hole between them.
 */
export function passesOf(marks: PackMark[], gap: number = LAYOUT_RULES.markSpacing, room: { lines: (m: PackMark) => number; max: number } = { lines: () => 0, max: 0 }): PackMark[][] {
  const figs = (m: PackMark) => (m.kind === "rect" ? { xs: [m.x, m.x + m.w!], ys: [m.y, m.y + m.h!] } : m.kind === "oval" ? { xs: ovalCentres(m).map((c) => c[0]), ys: ovalCentres(m).map((c) => c[1]) } : { xs: [m.x], ys: [m.y] });
  const same = (a: number, b: number) => Math.abs(a - b) < 0.5;
  const fits = (have: readonly number[], want: readonly number[]) => want.every((v) => have.some((h) => same(h, v)) || have.every((h) => Math.abs(h - v) >= gap - 1e-9));
  interface Pass {
    marks: PackMark[];
    xs: number[];
    ys: number[];
    lines: number;
  }
  /** A pass with these on it as well, where they all go on it. (A mark's own figures aren't held to each other, or a rectangle narrower than the gap would never go.) */
  const withAll = (p: Pass, ms: readonly PackMark[]): Pass | null => {
    const q: Pass = { marks: [...p.marks, ...ms], xs: [...p.xs], ys: [...p.ys], lines: p.lines };
    for (const m of ms) {
      const f = figs(m);
      q.lines += room.lines(m);
      if (q.lines > room.max || !fits(q.xs, f.xs) || !fits(q.ys, f.ys)) return null;
      q.xs.push(...f.xs);
      q.ys.push(...f.ys);
    }
    return q;
  };
  const none: Pass = { marks: [], xs: [], ys: [], lines: 0 };
  const passed = (order: readonly (readonly PackMark[])[]): PackMark[][] => {
    const passes: Pass[] = [];
    for (const these of order)
      for (const ms of these.length > 1 && !withAll(none, these) ? these.map((m) => [m]) : [these]) {
        const i = passes.findIndex((p) => withAll(p, ms));
        if (i >= 0) passes[i] = withAll(passes[i]!, ms)!;
        else passes.push(withAll(none, ms) ?? { ...none, marks: [...ms], lines: Infinity });
      }
    return passes.map((q) => marks.filter((m) => q.marks.includes(m)));
  };
  const across = (a: PackMark, b: PackMark) => a.x - b.x || a.y - b.y;
  const down = (a: PackMark, b: PackMark) => a.y - b.y || a.x - b.x;
  const through = marks.filter((m) => !m.plate);
  /** The holes in line with each other, a line at a time; a cut-out by itself. */
  const inLine = (by: typeof down, at: (m: PackMark) => number) => {
    const out: PackMark[][] = [];
    for (const m of [...through].sort(by)) {
      const line = m.kind === "hole" ? out.find((q) => q[0]!.kind === "hole" && same(at(q[0]!), at(m))) : undefined;
      if (line) line.push(m);
      else out.push([m]);
    }
    return out;
  };
  const plates = [...new Set(marks.filter((m) => m.plate).map((m) => m.of))].map((of) => marks.filter((m) => m.plate && m.of === of));
  const ways = plates.length > 1 ? [down, across, (a: PackMark, b: PackMark) => down(b, a)].map((by) => [...plates].sort((a, b) => by(a[0]!, b[0]!))) : [plates];
  const lines = [inLine(down, (m) => m.y), inLine(across, (m) => m.x)];
  const tries = [...lines, ...lines.map((q) => q.flat().map((m) => [m]))].flatMap((first) => ways.map((of) => passed([...first, ...of])));
  return tries.reduce((a, b) => (b.length < a.length ? b : a));
}

/**
 * A running figure round a piece's edge (v0.9 E10): a distance from the datum, across (`h`, along the top) or down (`v`, down
 * the side), as a tape reads hooked on the edge; and how far in its line goes, to the furthest thing at it. The same from the
 * opposite edge is in the table alone (v0.9 E935).
 */
export interface PackRun {
  dir: "h" | "v";
  at: number;
  text: string;
  to: number;
}

/** A row of three or more marks evenly spaced (v0.9 E110): drawn joined, its words (*3 at 80 mm centres*) at its end. */
export interface PackCentres {
  y: number;
  x1: number;
  x2: number;
}

/** A part on its rail, as a rail's page draws it (v0.9 E238): where it starts along the rail and how far it stands above the rail's middle, mm. */
export interface PackRailPart {
  id: string;
  no: number;
  at: number;
  w: number;
  up: number;
  h: number;
  /** Its tag, as its label reads, empty for one that has no label; a terminal strip's name. */
  tag: string;
  strip?: true;
  /** Its figure from the rail's end, where it doesn't touch the one before. */
  from?: number;
  /** On this page's list: another page's is light, and one still to come (`later`) dashed. */
  here: boolean;
  later?: true;
}
/** A whole rail on a page (v0.9 E241): its length, and everything on it, in order from its left end (an upright one's top). */
export interface PackRail {
  id: string;
  long: number;
  up: boolean;
  parts: PackRailPart[];
  /** How far down the page its picture goes, mm, where its list needs the room. */
  down?: number;
  /** All its labels on its picture, not only those of what goes on here (v0.9 E951): its last page, where they go on. */
  labelled?: true;
  /** Each has a label on itself as well (v0.9 E950), drawn there. */
  onIt?: true;
}

export interface PackPage {
  /** The operation: *Build inventory*, *Mark out*, *Drill and cut*, … */
  title: string;
  /** The heading over its page where that says more: the operation and the piece, *Rail and trunking on the backplate*. */
  head?: string;
  /** The step's number, from 1 after the inventory and the checklist (which have none). */
  step?: number;
  /** The piece or surface it's of: *Backplate: C1 R1*, *Door: Leaf 1*; empty on the first pages. */
  of: string;
  /** What's drawn, in the piece's mm from its datum. */
  area: { w: number; h: number; /** What's cut off a backplate's corners (v0.9 E260). */ cut?: Cut } | null;
  items: PackItem[];
  /** Its table's rows (v0.9 E935), which `packtable.ts` lays out; what's drilled, a box a hole, over them; and what's said under them. */
  rows: PackRow[];
  holes?: PackHoles[];
  notes?: string[];
  /** What holds the most of them (v0.9 E907), said once over them. */
  held?: string;
  /** *Build inventory* (v0.9 E235): its lines, each at its place. */
  inventory?: InvLine[];
  /** *Mark out* and *Drill*: the marks on the piece, and the running figures from its datum. */
  marks?: PackMark[];
  /** *Mark out* (v0.9 E242): the centre lines and the outlines this page lists, and all the piece has, drawn. */
  lines?: PackLine[];
  outlines?: PackOutline[];
  drawn?: { lines: PackLine[]; outlines: PackOutline[] };
  /** What to do, over the rows. */
  say?: string;
  /** The figures round the piece's edge (v0.9 E935): of every row that says where it is across and down, the one way on every page. */
  runs?: PackRun[];
  /** Rows of marks at set centres (v0.9 E110): joined by a dashed line, the rule's words at its end. */
  centres?: PackCentres[];
  /** Where the datum is: the piece's top left, or (inside the door, from inside) its top right. */
  datum?: "left" | "right";
  /** A part of a piece too big to read on a page (v0.9 E10): the window on it this page draws, in its mm. */
  view?: { x: number; y: number; w: number; h: number };
  /** A terminal strip built up piece by piece and numbered as it goes (v0.9 E73). */
  strip?: StripStep;
  /** What goes on one rail (v0.9 E238, E241): the rail drawn along the page's foot, the plate small beside the list. */
  rail?: PackRail;
  /** *Put together* (v0.9 E254): its lines, and the picture of what bonds to what on its first page. */
  together?: { lines: TogetherLine[]; picture?: BondPicture };
  /** *Finish and sign off* (v0.9 E256), the last page: the project's finishing checks, to verify. Not a step. */
  finish?: FinishLine[];
  /** Where on the panel the page is (v0.9 E172), and which edge of a side, the top, the bottom or a wall is at its front. */
  where?: PackWhere;
  front?: "left" | "right" | "top" | "bottom";
  /** Whether its top edge is the panel's (v0.9 E930): all but the panel's top and bottom and a level wall's faces, which go by their front. */
  top?: true;
  /** On a piece's first page, what's written along that edge before anything's marked (v0.9 E930). */
  first?: "TOP" | "FRONT";
  /** What's done last on the page, a row of its own after the rest (v0.9 E951): *Then label the rail: 16, each above its device*. */
  then?: string;
  /** The *Legend* (v0.9 E173, E234): the pack's first page of words. */
  legend?: true;
  /** *Rail and trunking* (v0.9 E242): its pieces fitted in order, a row each, what each butts up to (v0.9 E342: no count). */
  fitRuns?: true;
}

/** A line of a strip's fitting list (v0.9 E73): its number, the marker that goes in first (a terminal's tag), what to do. */
export interface StripLine {
  no: number;
  marker: string;
  /** What to get (v0.9 E576, ruled 27 Dec 2026, 08:43): the part, in bold black. */
  part: string;
  /** What to do with it, a line each, under it in blue (v0.9 E576; a jumper's in red): no *click it on*. */
  do: string[];
  /** The part and what to do in one, *part: do; do*, as the line read before v0.9 E576. */
  what: string;
  /** As it's printed (v0.9 E478): the part's rows, then each line of what to do, wrapped to the column, none cut short. */
  rows: string[];
  /** How many of `rows` are the part's; the rest are what to do. */
  partRows: number;
  /** Which of the page's two columns it's in, and the row it starts on there (v0.9 E578): a step kept whole in one. */
  col: 0 | 1;
  at: number;
  jumper?: true;
  /** A block with its markers off (v0.9 E910): *none* in the marker's column. */
  unmarked?: true;
  /** A block of two or three levels (v0.9 E910): each level's marker in full, by the row that says which level it goes on, the lower first. */
  levels?: { marker: string; row: number }[];
  /** Its rail's labels (v0.9 E951), where the strip's the last thing on it: the rail, whose earlier steps draw them. */
  labels?: string;
}
/** A piece of the strip's picture across the page's foot (v0.9 E73, E397): a bracket, a plate, a gap or a block. */
export interface StripPic {
  kind: "clamp" | "plate" | "gap" | "terminal" | "fuseTerminal" | "disconnectTerminal" | "earthTerminal";
  w: number;
  levels: number;
  /** A block's levels' kinds, upper first (v0.9 E103): each drawn on its band. */
  kinds: string[];
  tags: string[];
  /** The strip's own name on it (v0.9 E405): an end bracket's, where the strip shows it as a group marker. */
  named?: true;
  /** A block's colour, where it isn't beige (C7). */
  colour?: string;
  /** Fitted on an earlier page (grey), on this one (solid), or still to come (outline). */
  at: "done" | "now" | "later";
  /** A partition plate (v0.9 E406): drawn standing proud of the strip. */
  partition?: true;
  /** Its height across the rail, mm, and its shapes from the one geometry (v0.9 E413), drawn as the window draws it. */
  h: number;
  shapes: TermShape[];
  /**
   * Its callout (v0.9 E486, ruled 23:02): a block's number on a leader, a level's first, the lower first (*11-01 /
   * 11-02*); an end bracket's the strip's name. None on a plate or a gap, or on a block with no number or no marker.
   */
  callout?: string;
  /** Which side of its strip its marker goes on, where it has a callout (v0.9 E909): the side its number's written on. */
  mark?: "field" | "panel";
  /**
   * Its note for the builder (v0.9 E554), in blue: on from its number, whichever side that's on (v0.9 E909), or under the
   * strip on a leader from a block with no number; its terminals' notes in Draft, or a spare's own (v0.9 E553), each once,
   * joined by *;*. The step's list says them as before (v0.9 E484).
   */
  note?: string;
}
export interface StripStep {
  name: string;
  /** Its field side turned on its rail (v0.9 E479): its picture's pieces end for end where they are, its tag pointing down. */
  turned?: true;
  /** Its picture's band, mm (v0.9 E571): as tall as its callouts, its blocks and what's under them take at its scale. */
  band: number;
  /** Its list's rows closed up where that saves a page (v0.9 E912), mm apart. */
  row?: number;
  /** Its place on its rail (v0.9 E572): the rail's drawn behind it, where it starts said over its left stretch. */
  rail: StripRail;
  /** What's done on its page, over its list (v0.9 E935): *Fit these, left to right, each marker in on the field side*. */
  say: string;
  /** What to pick up for it, on its first page only: how many of each, by setup (v0.9 E413), a colour in its words; the
   *  markers and plates that go with a block under it (v0.9 E944). */
  pick?: PickRow[];
  lines: StripLine[];
  pic: StripPic[];
  /** Jumpers by the pictured pieces they go from and to, and how far down them the level they're on ends (1 the foot). */
  jumpers: { from: number; to: number; foot: number; at: "done" | "now" | "later" }[];
}

/**
 * A strip page (v0.9 E578, ruled 27 Dec 2026, 08:43), mm: at its left the pick list, then where it goes and where you
 * are, down to the page's foot; at its right **the fitting list in two columns**, each its box, number, marker (in a
 * pill) and its part with what to do under it, from the column's left edge (`col`); a row's pitch; the strip's picture
 * under the two columns, along the page's foot (`pic`). The page draws by these and the lines wrap and page by them
 * (v0.9 E478), so they're held here once. (One fitting list of 26 rows at the right before, the picture across the
 * whole foot under it.)
 */
export const STRIP_PAGE = {
  left: { x: 10, w: 76 },
  cols: [90, 190],
  col: { w: 97, box: 1, no: 6, marker: 11, markerW: 18, text: 31 },
  /** Its columns' names, and its first row's line, from the top of its list (v0.9 E935: as far down as the one table's). */
  head: 5.4,
  first: 9.75,
  row: 3.9,
  /** Closed up where that saves a page (v0.9 E912): a strip's last bracket had one of its own. */
  close: 3.5,
  pic: { x: 90, w: 197, foot: PACK_BOTTOM },
} as const;
/** How many rows a column of the fitting list holds, over a picture `band` mm tall (v0.9 E578), `row` mm apart. */
export const stripColRows = (band: number, row: number = STRIP_PAGE.row): number => Math.max(4, Math.floor((STRIP_PAGE.pic.foot - band - 3 - (PLATES_TOP + STRIP_PAGE.first)) / row) + 1);
/** How wide what to do may run before it wraps (v0.9 E478), mm. */
const DO_W = STRIP_PAGE.col.w - STRIP_PAGE.col.text - 1;
/** How far what to do is set in under its part (v0.9 E576), mm. */
export const DO_IN = 2;

/**
 * A block kind's numbered markers in the pick list (v0.9 E579), in order: a run of three or more alike but for a last
 * number one up from the one before as *25-37 to 25-39*, the rest each by itself.
 */
export function markerRuns(tags: readonly string[]): string {
  const split = (t: string) => {
    const m = /^(.*?)(\d+)$/.exec(t);
    return m ? { head: m[1]!, n: Number(m[2]), w: m[2]!.length } : undefined;
  };
  const out: string[] = [];
  for (let i = 0; i < tags.length; ) {
    let j = i;
    const a = split(tags[i]!);
    while (a && j + 1 < tags.length) {
      const b = split(tags[j + 1]!);
      const c = split(tags[j]!)!;
      if (!b || b.head !== a.head || b.n !== c.n + 1 || (b.w !== c.w && String(b.n).length !== b.w)) break;
      j++;
    }
    out.push(j - i >= 2 ? `${tags[i]} to ${tags[j]}` : tags.slice(i, j + 1).join(", "));
    i = j + 1;
  }
  return out.join(", ");
}

/** A level's function as the strip's picture names its kind (v0.9 E397). */
const PIC_KIND = { feed: "terminal", fuse: "fuseTerminal", disconnect: "disconnectTerminal", earth: "earthTerminal" } as const;

/**
 * A terminal strip built up piece by piece, numbered as it goes (v0.9 E73), from its rail (v0.9 E397): a line a piece,
 * left to right along its rail, each block's markers (its numbers) put in before it's clicked on; a jumper a line of
 * its own straight after the last block it joins; its pick list. Pages: lines run on, a page broken early to keep a
 * jumpered run on one (where the run fits a page), the pick list on the first only.
 */
export function stripSteps(project: Project, ps: PlacedStrip, labels?: { rail: string; part: string }): StripStep[] {
  const strip = ps.rs.strip;
  const pieces = ps.pieces;
  const st = stripSettingsOf(project, strip);
  const tag = (e: Element | undefined) => (e ? displayTag(e, project) : "");
  const blocks = stripBlocks(ps.rs);
  const pieceOfBlock = (id: string) => pieces.findIndex((p) => p.piece?.id === id);
  const jumpers = ps.rs.jumpers ?? [];
  const named = (i: number) => st.group && (i === 0 || i === pieces.length - 1);
  const els = new Map(project.pages.flatMap((pg) => pg.elements.map((e) => [e.id, e] as const)));
  /** A block's fuses' ratings (v0.9 E480), a fused level each, by its number's terminal as Draft says it: *2 A*, or
   *  empty where none's set. */
  const fusesOf = (b: TermBlock): string[] => b.levels.flatMap((l) => (l.fn === "fuse" ? [ratingWords(fusedRating(project, els.get(l.on ?? "")))] : []));
  /** Each level's marker, upper first: its number (v0.9 E904: one a level). */
  const numbersOn = (p: BuiltPiece) => (p.piece?.kind === "block" ? p.piece.levels.map((l) => tag(els.get(l.on ?? ""))) : []);
  type L = Omit<StripLine, "no" | "rows" | "partRows" | "what" | "col" | "at" | "levels"> & { piece: number; /** Each level's marker, the lower first. */ each?: string[]; /** Where in what's done the first of those is. */ marks?: number };
  const lines: L[] = [];
  // The block an end plate closes, the one before it (v0.9 E575).
  let closes: { b: TermBlock; s: ReturnType<typeof blockSetup> } | undefined;
  // Where its markers go, said once over the list (v0.9 E910, ruled 1 Jan 2027, 07:44; on every block's line, v0.9 E576).
  const side = st.markers === "both" ? "on both sides" : st.markers === "panel" ? "on the panel side" : "on the field side";
  const f = termFigures(project);
  const rail = ps.upright ? "the rail's top" : "the rail's left end";
  // Each piece's line: its part, then what to do with it (v0.9 E576). No *click it on*: it's plain it goes on the rail.
  // Where it's clipped on is said only where it matters: the strip's first piece, from the rail's end (v0.9 E572), and
  // the first after a gap, from the piece before the gap.
  let gapAfter: { mm: number; line: number } | undefined;
  let placed = false;
  pieces.forEach((p, i) => {
    if (p.piece?.kind === "block") closes = { b: p.piece, s: blockSetup(project, strip, p.piece) };
    // A gap is said by the piece after it (v0.9 E576): its own line, *Leave 20 mm*, went.
    if (p.kind === "gap") {
      gapAfter = { mm: p.w, line: lines.length };
      return;
    }
    const where = !placed ? `Clip it on ${r1(p.at) ? `${r1(p.at)} mm from ${rail}` : `at ${rail}`}` : gapAfter ? `Clip it on ${r1(gapAfter.mm)} mm after #${gapAfter.line}` : "";
    placed = true;
    gapAfter = undefined;
    // A screw strip's bracket is screwed down (v0.9 E413, ruled 24 Dec 2026), so its line says so (v0.9 E487).
    if (p.kind === "bracket") lines.push({ piece: i, marker: named(i) ? strip : "", part: `End bracket, ${f.bracket} mm`, do: [...(named(i) ? [`${strip} marker in`] : []), ...(where ? [where] : []), ...(st.connection === "screw" ? ["Tighten its screw"] : [])] });
    else if (p.kind === "plate") lines.push({ piece: i, marker: "", part: p.partition ? `Partition plate, ${f.partition} mm` : endPlateWords(closes), do: [...(where ? [where] : []), ...(p.partition ? ["Between mains and extra-low voltage"] : [])] });
    else if (p.piece?.kind === "block") {
      const b = p.piece;
      const s = blockSetup(project, strip, b);
      // Named in full, as a builder picks it (v0.9 E478, ruled 17:52): its family, its levels' functions, connections where
      // a level takes three or four, size and colour, whatever its strip's are, in its words alone (v0.9 E491, ruled 26 Dec
      // 2026, 12:07: no code; E490 put it first).
      const name = blockWords(b, s);
      const tags = numbersOn(p);
      const levels = b.levels.length;
      // Its markers the lower level's first (ruled 24 Dec 2026, 09:45: the lower level takes the lower number), in their
      // column, a level's in full by which level it goes on (v0.9 E910): every block gets its markers (v0.9 E406, C3), a
      // blank one where a level has no number, which is said; one with its markers off, an earth's to start, *none* there.
      const order = levelOrder(project, levels);
      const marked = blockMarked(b);
      const blank = marked && !tags.some(Boolean);
      const each = marked && levels > 1 && !blank ? order.map((n) => tags[n] ?? "") : undefined;
      // What each level is as well as where it is (v0.9 E946, ruled 2 Jan 2027, 06:35): the block's name says its levels upper
      // first, as makers write them, and its rows go lower first, so *on the lower, feed-through*, *on the upper, fused*.
      const marks = each ? order.map((n, k) => `${each[k] ? "on" : "Blank marker on"} the ${levelName(levels, n).toLowerCase()}, ${FN_WORDS[b.levels[n]!.fn].toLowerCase()}`) : blank ? [levels > 1 ? "Blank marker on each level" : "Blank marker"] : [];
      // Its fuses, each by its terminal's rating in Draft (v0.9 E480, ruled 18:47): *NO RATING* where none's set, for the
      // builder to ask; its flash cover with it (v0.9 E476); then its terminals' notes for the builder, each once (v0.9 E484).
      const notes = blockBuilderNotes(project, b);
      lines.push({
        piece: i,
        // A marker to pick up, in its pill (v0.9 E578).
        marker: marked ? order.map((n) => tags[n]).filter(Boolean).join(" / ") : "",
        ...(marked ? {} : { unmarked: true as const }),
        ...(each ? { each, marks: where ? 1 : 0 } : {}),
        part: name,
        do: [
          ...(where ? [where] : []),
          ...marks,
          ...fusesOf(b).map((r) => (r ? `A 5×20 mm ${r} fuse in` : "A 5×20 mm fuse in, NO RATING")),
          ...(b.flash ? ["Its flash cover on"] : []),
          ...(notes.length ? [`Note: ${notes.join("; ")}`] : []),
        ],
      });
    }
    // A jumper straight after the last block it joins: its side on a switchable level, and its channel where the side
    // has two (v0.9 E402, V13).
    for (const j of jumpers.filter((x) => pieceOfBlock(jumperSpan(ps.rs, x).blocks.at(-1)?.id ?? "") === i)) {
      const span = jumperSpan(ps.rs, j);
      const on = span.bridged.map((b) => numbersOn(pieces[pieceOfBlock(b.id)]!)[j.level] || "").filter(Boolean);
      const into = [jumperSideSaid(ps.rs, j), jumperChannels(project, ps.rs, j) > 1 ? `channel ${j.channel ?? 1}` : ""].filter(Boolean);
      lines.push({ piece: i, marker: "", part: jumperName(ps.rs, j), do: [`Into ${on.length ? on.join(", ") : "its blocks"}${into.map((w) => `, ${w}`).join("")}`], jumper: true });
    }
  });
  // Its rail's labels last of all (v0.9 E951), where there's nothing on the rail after it.
  if (labels) lines.push({ piece: pieces.length - 1, marker: "", part: labels.part, do: ["As drawn"], labels: labels.rail });
  // Each line's rows, wrapped to its column (v0.9 E478): its part's, then what to do's, set in.
  const partRows = lines.map((l) => wrapWords(l.part, DO_W));
  const rows = lines.map((l, n) => [...partRows[n]!, ...l.do.flatMap((d) => wrapWords(d, DO_W - DO_IN))]);
  // Which of its rows a block's levels are on (v0.9 E910): after its part, and where it's clipped on if that's said first.
  const levelsOf = (n: number): StripLine["levels"] => {
    const l = lines[n]!;
    if (!l.each) return undefined;
    const first = l.marks ?? 0;
    return l.each.map((marker, k) => ({ marker, row: partRows[n]!.length + l.do.slice(0, first + k).reduce((t, d) => t + wrapWords(d, DO_W - DO_IN).length, 0) }));
  };
  const rowsIn = (a: number, b: number) => rows.slice(a, b).reduce((t, r) => t + r.length, 0);
  // The pick list by setup (v0.9 E413): its blocks as a fitter picks them, each setup a line in rail order (*12 ×
  // Fused / Feed-through, 2.5 mm², push-in, beige*), each with its markers and its end plates under it (v0.9 E579,
  // E575); then their fuses (no fuse holder since v0.9 E574: a block's holder is part of it); its brackets, their group
  // markers under them (v0.9 E579), plates, jumpers and covers as the bill has them.
  const pick: PickRow[] = [];
  const setups = new Map<string, { n: number; what: string; part?: string; plates: number; numbered: string[]; blank: number; ends: number }>();
  // Two a level where its strip's markers are on both sides (v0.9 E556).
  const ends = markerEnds(stripSettingsOf(project, strip).markers);
  for (const b of blocks) {
    const s = blockSetup(project, strip, b);
    // In full, as its line names it (v0.9 E478, E491): a block of three or four connections isn't counted with two-wire
    // ones.
    const what = blockWords(b, s);
    const key = `${what}:${b.part ?? ""}`;
    const line = setups.get(key) ?? { n: 0, what, ...(b.part ? { part: b.part } : {}), plates: 0, numbered: [], blank: 0, ends };
    line.n++;
    setups.set(key, line);
    // None for a block with its markers off (v0.9 E449).
    if (!blockMarked(b)) continue;
    // Its markers the lower level's first, as its line says them (R56).
    for (const n of levelOrder(project, b.levels.length)) {
      const t = tag(els.get(b.levels[n]!.on ?? ""));
      if (t) line.numbered.push(t);
      else line.blank += ends;
    }
  }
  // Each end plate a sub-item of the block it closes (v0.9 E575, ruled 27 Dec 2026, 08:43): picked up with what it's
  // for, *1 × End plate, for it*; a line of its own by its width before.
  pieces.forEach((p, i) => {
    if (p.kind !== "plate" || p.partition) return;
    const b = [...pieces.slice(0, i)].reverse().find((q) => q.piece?.kind === "block")?.piece;
    if (b?.kind !== "block") return;
    const line = setups.get(`${blockWords(b, blockSetup(project, strip, b))}:${b.part ?? ""}`);
    if (line) line.plates++;
  });
  for (const l of setups.values()) {
    pick.push({ n: l.n, what: `${l.what}${l.part ? ` (${l.part})` : ""}` });
    // Its markers a sub-item of it (v0.9 E579, ruled 27 Dec 2026, 08:43): the block's own kind, whoever makes it, so
    // their width isn't said (*Marker, 5.1 mm, 10 to 4* and *Blank marker, 5.1 mm*, by the bill's pitch, before);
    // numbered ones with their numbers, two of each where its strip's markers are on both sides (v0.9 E556).
    if (l.numbered.length) pick.push({ n: l.numbered.length * l.ends, what: "Marker", details: `${l.ends > 1 ? "two of each: " : ""}${markerRuns(l.numbered)}`, sub: true });
    if (l.blank) pick.push({ n: l.blank, what: "Marker", details: "blank", sub: true });
    if (l.plates) pick.push({ n: l.plates, what: "End plate", sub: true });
  }
  // Its fuses by their ratings (v0.9 E480), in the order the strip first takes each; none set, *NO RATING*.
  const fuses = new Map<string, number>();
  for (const b of blocks) for (const r of fusesOf(b)) fuses.set(r, (fuses.get(r) ?? 0) + 1);
  for (const [r, n] of fuses) pick.push({ n, what: fuseSaid(r) });
  // An end plate's colour in its words, as a block's is (a column of its own before, v0.9 E273).
  // The end brackets' group markers under them (v0.9 E579): *2 × Group marker, for it: X30*.
  const bom = stripBom(project, ps.rs, pieces);
  const groups = bom.find((x) => /^Group marker,/.test(x.what))?.n ?? 0;
  for (const l of bom.filter((x) => !/^(Terminal block,|Terminal marker,|End plate\b|Group marker,)/.test(x.what))) {
    pick.push({ n: l.n, what: `${l.what}${l.colour ? `, ${terminalColourName(l.colour).toLowerCase()}` : ""}${l.part ? ` (${l.part})` : ""}` });
    if (groups && /^End bracket,/.test(l.what)) pick.push({ n: groups, what: "Group marker", details: strip, sub: true });
  }
  // Its picture from the one geometry (v0.9 E413), as a layout draws it: its middle and its markers' words left out,
  // the numbers' line (E361) drawn over it.
  const shapes = pieces.map((p) => stripPieceShapes(project, ps, p, { middle: false, text: false }));
  // A bracket's height as the geometry draws it: its strip's tallest block's, short of its ends.
  const bracketH = (Math.max(0, ...pieces.map((q) => q.h + 2 * Math.abs(q.off ?? 0))) || 45) * 0.86;
  // Its numbers on its markers' side (v0.9 E909): the field side where they're on both.
  const mark = st.markers === "panel" ? ("panel" as const) : ("field" as const);
  const pic = (p: BuiltPiece, i: number, at: StripPic["at"]): StripPic => {
    if (p.kind !== "block") return { kind: p.kind === "bracket" ? "clamp" : p.kind === "plate" ? "plate" : "gap", w: p.w, levels: 1, kinds: [], tags: [], ...(p.kind === "bracket" && named(i) ? { named: true as const } : {}), ...(p.partition ? { partition: true as const } : {}), at, h: p.kind === "bracket" ? bracketH : p.h, shapes: shapes[i]!, ...(p.kind === "bracket" && named(i) ? { callout: strip, mark } : {}) };
    // A bracket's callout only where it carries the strip's group marker (v0.9 E580, as drafted: on every bracket
    // before, as if it had one, from v0.9 E486).
    const tags = numbersOn(p);
    // Its callout (v0.9 E486): each level's marker, the lower first (R56), as its marker says them.
    // **One terminal is one block, with one marker, however many wires it takes** (ruled 1 Jan 2027, 07:33): one number a
    // block, or a level of one; a block with no marker, an earth's to start, has none here (v0.9 E909).
    const b = p.piece?.kind === "block" ? p.piece : undefined;
    const call = b && blockMarked(b) ? levelOrder(project, tags.length).map((n) => tags[n] ?? "").filter(Boolean).join(" / ") : "";
    // Its note for the builder (v0.9 E554).
    const note = b ? blockBuilderNotes(project, b).join("; ") : "";
    return { kind: PIC_KIND[p.fns[0] ?? "feed"], w: p.w, levels: p.fns.length, kinds: p.fns.map((f) => PIC_KIND[f]), tags, ...(p.colour !== "Be" ? { colour: p.colour } : {}), at, h: p.h + 2 * Math.abs(p.off ?? 0), shapes: shapes[i]!, ...(call ? { callout: call, mark } : {}), ...(note ? { note } : {}) };
  };
  // Pages (v0.9 E578): two columns of rows each, as many as the room over the picture takes; a step kept whole in one
  // column, the column ended short where it won't fit at its foot (ruled 08:25); a page broken early before a jumpered
  // run that would cross it and fits on one.
  // Its picture laid out once (v0.9 E571): its band as tall as it takes, the columns over it as deep as that leaves.
  const railOf: StripRail = {
    start: pieces[0]?.at ?? ps.rs.at,
    from: pieces.find((p) => p.kind !== "gap")?.at ?? ps.rs.at,
    len: ps.upright ? ps.rail.h : ps.rail.w,
    upright: ps.upright,
  };
  const lay = picLayout({ pic: pieces.map((p, i) => pic(p, i, "now")), turned: !!ps.rs.turned, rail: railOf }, STRIP_PAGE.pic);
  const runOf = (n: number) => {
    const l = lines[n]!;
    const j = jumpers.find((x) => pieceOfBlock(jumperSpan(ps.rs, x).blocks[0]?.id ?? "") === l.piece && !l.jumper);
    if (!j) return 0;
    const lastPiece = pieceOfBlock(jumperSpan(ps.rs, j).blocks.at(-1)?.id ?? "");
    const last = lines.findIndex((q, k) => k >= n && q.jumper && q.piece === lastPiece);
    return last < 0 ? 0 : rowsIn(n, last + 1);
  };
  const paged = (row: number) => {
    const colRows = stripColRows(lay.h, row);
    const cuts: number[] = [0];
    const place: { col: 0 | 1; at: number }[] = [];
    let col: 0 | 1 = 0;
    let used = 0;
    const newPage = (n: number) => {
      cuts.push(n);
      col = 0;
      used = 0;
    };
    for (let n = 0; n < lines.length; n++) {
      const run = runOf(n);
      const here = rows[n]!.length;
      // What's left of the page, its first column's foot and the whole of its second where it's on the first.
      const left = colRows - used + (col === 0 ? colRows : 0);
      if ((used > 0 || col > 0) && run > 0 && run <= 2 * colRows && run > left) newPage(n);
      else if (used > 0 && used + here > colRows) {
        if (col === 0) {
          col = 1;
          used = 0;
        } else newPage(n);
      }
      place.push({ col, at: used });
      used += here;
    }
    cuts.push(lines.length);
    return { cuts, place, row };
  };
  // Its rows closed up a little where that saves a page (v0.9 E912).
  const open = paged(STRIP_PAGE.row);
  const closed = open.cuts.length > 2 ? paged(STRIP_PAGE.close) : open;
  const { cuts, place, row } = closed.cuts.length < open.cuts.length ? closed : open;
  const out: StripStep[] = [];
  for (let c = 0; c + 1 < cuts.length; c++) {
    const from = cuts[c]!;
    const to = cuts[c + 1]!;
    if (from === to && c > 0) continue;
    const page = lines.slice(from, to);
    const first = page.length ? page[0]!.piece : 0;
    const last = page.length ? page[page.length - 1]!.piece : -1;
    const at = (i: number): StripPic["at"] => (i < first ? "done" : i <= last ? "now" : "later");
    out.push({
      name: strip,
      say: `Fit these, ${ps.upright ? "top to bottom" : "left to right"}, each marker in ${side}`,
      ...(ps.rs.turned ? { turned: true as const } : {}),
      band: lay.h,
      ...(row < STRIP_PAGE.row ? { row } : {}),
      rail: railOf,
      ...(c === 0 ? { pick } : {}),
      lines: page.map((l, k) => ({ no: from + k + 1, marker: l.marker, part: l.part, do: l.do, what: `${l.part}${l.do.length ? `: ${l.do.join("; ")}` : ""}`, rows: rows[from + k]!, partRows: partRows[from + k]!.length, ...place[from + k]!, ...(l.jumper ? { jumper: true as const } : {}), ...(l.unmarked ? { unmarked: true as const } : {}), ...(l.labels ? { labels: l.labels } : {}), ...(l.each ? { levels: levelsOf(from + k)! } : {}) })),
      pic: pieces.map((p, i) => pic(p, i, at(i))),
      jumpers: jumpers.map((j) => {
        const span = jumperSpan(ps.rs, j).blocks;
        const a = pieceOfBlock(span[0]?.id ?? "");
        const b = pieceOfBlock(span.at(-1)?.id ?? "");
        const done = lines.findIndex((l) => l.jumper && l.piece === b) < from;
        const now = lines.slice(from, to).some((l) => l.jumper && l.piece === b);
        const foot = (j.level + 1) / Math.max(1, pieces[a]?.fns.length ?? 1);
        return { from: a, to: b, foot, at: done ? ("done" as const) : now ? ("now" as const) : ("later" as const) };
      }),
    });
  }
  return out;
}

const r1 = (v: number) => String(Math.round(v * 10) / 10);
const whole = (v: number) => Math.round(v);
const sizeOf = (it: GaItem) => `${r1(it.w)} × ${r1(it.h)}`;
/** A rail or a run of trunking that's upright, for a page's drawing of it. */
const upOf = (it: GaItem): Pick<PackItem, "up"> => ((it.kind === "rail" || it.kind === "trunking") && runsUp(it) ? { up: true } : {});
const holeText = (d: number) => `Ø${r1(d)}`;

/** A layout item's name for the box: its tag and its name, both, fields filled in. */
function nameOf(project: Project, it: GaItem): string {
  if (it.kind === "label") return `${plateTag(it)} ${resolveFields(it.text ?? "", project).replace(/\n/g, " / ")}`.trim();
  const at = (it.refs ?? []).map((r) => locatedById(project, r)).find((q) => !!q);
  const label = at?.el.label ? resolveFields(at.el.label, project, { page: at.page }).replace(/\s*\n\s*/g, " ").trim() : "";
  const name = gaItemName(project, it) || gaWords(project, it.text);
  return [name, label && !name.includes(label) ? label : ""].filter(Boolean).join(" · ") || it.kind;
}

/**
 * A terminal strip built up a piece at a time (v0.9 E24), left to right along its rail (v0.9 E397): a run of blocks set
 * up alike is one line with its count; its brackets, plates and gaps in their places. Each line: its number, the piece,
 * its width, and the numbers it takes.
 */
export function stripBuildRows(project: Project, ps: PlacedStrip): PackRow[] {
  const els = new Map(project.pages.flatMap((pg) => pg.elements.map((e) => [e.id, e] as const)));
  const tag = (id: string) => {
    const e = els.get(id);
    return e ? displayTag(e, project) : "";
  };
  type Row = { what: string; w: number; count: number; tags: string[]; block: boolean };
  const rows: Row[] = [];
  for (const p of ps.pieces) {
    let what = p.kind === "bracket" ? "End bracket" : p.kind === "plate" ? "End plate" : p.kind === "gap" ? "Gap" : "";
    const tags: string[] = [];
    if (p.piece?.kind === "block") {
      const s = blockSetup(project, ps.rs.strip, p.piece);
      what = `${blockName(p.piece, s.connection, s.size, true)}${s.colour !== "Be" ? `, ${terminalColourName(s.colour).toLowerCase()}` : ""}`;
      // Each level's marker, its number (v0.9 E904).
      for (const n of levelOrder(project, p.piece.levels.length)) tags.push(...[tag(p.piece.levels[n]!.on ?? "")].filter(Boolean));
    }
    const last = rows.at(-1);
    if (last && last.block && p.kind === "block" && p.fns.length === 1 && last.what === what && Math.abs(last.w - p.w) < 0.05) {
      last.count++;
      last.tags.push(...tags);
      continue;
    }
    rows.push({ what, w: p.w, count: 1, tags, block: p.kind === "block" && p.fns.length === 1 });
  }
  return rows.map((r, i) => {
    const t = r.tags;
    const terms = !t.length ? "" : t.length > 3 ? `${t.length} numbers, ${t[0]} to ${t.at(-1)}` : t.length > 1 ? `numbers ${t.join(", ")}` : `number ${t[0]}`;
    return { no: i + 1, what: `${r.count > 1 ? `${r.count} × ` : ""}${r.what}`, size: `${r1(r.w)}${r.count > 1 ? " each" : ""}`, ...(terms ? { note: terms } : {}) };
  });
}

/**
 * A cell's lines (v0.9 E19: nothing cut short with *…*): its words onto more lines at its column's width, a
 * list of tags broken after a comma, at the cell's 2.4 mm.
 */
export function cellLines(text: string, widthMm: number, t = 2.4): string[] {
  const max = Math.max(4, Math.floor((widthMm - 1) / (t * 0.55)));
  const out: string[] = [];
  let line = "";
  for (const w of text.split(/(?<=,) |\s+/).filter(Boolean)) {
    const next = line ? `${line} ${w}` : w;
    if (next.length > max && line) {
      out.push(line);
      line = w;
    } else line = next;
  }
  if (line || !out.length) out.push(line);
  return out;
}

/** A number's circle on a fitting step, its radius in page mm. */
export { PACK_NO_R };
/** Where a thing's number goes on a fitting step, in the piece's mm: over it, or clear beside it with an arrow to it. */
interface NumberPlace {
  at: [number, number];
  arrow?: { from: [number, number]; to: [number, number] };
}
type Box = { x: number; y: number; w: number; h: number };
/** How far a point is from a box, and from a line between two points. */
const toBox = (p: [number, number], b: Box) => Math.hypot(Math.max(b.x - p[0], 0, p[0] - b.x - b.w), Math.max(b.y - p[1], 0, p[1] - b.y - b.h));
function toLine(p: [number, number], a: [number, number], b: [number, number]): number {
  const l = (b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2;
  const s = l ? Math.max(0, Math.min(1, ((p[0] - a[0]) * (b[0] - a[0]) + (p[1] - a[1]) * (b[1] - a[1])) / l)) : 0;
  return Math.hypot(p[0] - a[0] - s * (b[0] - a[0]), p[1] - a[1] - s * (b[1] - a[1]));
}
/** Whether a line meets a box (by points along it, closer together than any part is wide on a page). */
const meetsBox = (a: [number, number], b: [number, number], box: Box) => {
  const n = Math.max(2, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.4));
  return Array.from({ length: n + 1 }, (_, i) => i / n).some((s) => toBox([a[0] + s * (b[0] - a[0]), a[1] + s * (b[1] - a[1])], box) < 0.05);
};

/**
 * Each numbered thing's number (v0.9 E170): over its middle where it's big enough to be seen round it, between its first
 * two fixings where it has them (E168); where the circle would cover the thing, or a hole or fixing in it, clear beside
 * it with an arrow to it. Beside a flat thing first, above or below a tall one, then further out, past anything else of
 * the step, its numbers and their arrows; clear of what's fitted already too, where there's room near. `k`: page mm a mm.
 */
export function placeNumbers(items: PackItem[], k: number, area: { w: number; h: number }, room: { left: number; top: number; right: number; bottom: number } = { left: 6, top: 6, right: 6, bottom: 3 }, taken: readonly [number, number][] = []): Map<string, NumberPlace> {
  const R = PACK_NO_R;
  const page = (it: PackItem): Box => ({ x: it.x * k, y: it.y * k, w: it.w * k, h: it.h * k });
  const back = (p: [number, number]): [number, number] => [p[0] / k, p[1] / k];
  const out = new Map<string, NumberPlace>();
  const circles: [number, number][] = [...taken];
  const arrows: [[number, number], [number, number]][] = [];
  const numbered = items.filter((it) => it.no !== undefined);
  const beside: PackItem[] = [];
  for (const it of numbered) {
    const b = page(it);
    const [f1, f2] = it.fixings ?? [];
    const at: [number, number] = f1 && f2 && it.kind !== "assembly" ? [((f1[0] + f2[0]) / 2) * k, ((f1[1] + f2[1]) / 2) * k] : [b.x + b.w / 2, b.y + b.h / 2];
    const marks = [...(it.fixings ?? []), ...(it.holes ?? [])];
    if (Math.min(b.w, b.h) < 2 * R + 0.4 || marks.some((m) => Math.hypot(m[0] * k - at[0], m[1] * k - at[1]) < R + 0.9)) beside.push(it);
    else {
      circles.push(at);
      out.set(it.id, { at: back(at) });
    }
  }
  const others = items.filter((it) => it.heavy).map((it) => ({ id: it.id, b: page(it) }));
  // What's fitted already, but for what the part sits on (its label plate, its pan assembly).
  const holds = (o: Box, b: Box) => o.x <= b.x + 0.1 && o.y <= b.y + 0.1 && o.x + o.w >= b.x + b.w - 0.1 && o.y + o.h >= b.y + b.h - 0.1;
  const light = items.filter((it) => !it.heavy).map(page);
  // Off the piece's own outline: wholly on it, or wholly beside it.
  const offEdge = (p: [number, number]) => {
    const [w, h] = [area.w * k, area.h * k];
    return [p[0], w - p[0], p[1], h - p[1]].every((d) => d >= R + 0.2) || [p[0], w - p[0], p[1], h - p[1]].some((d) => d <= -R - 0.2);
  };
  for (const it of beside) {
    const b = page(it);
    const flat = b.w >= b.h;
    const places: { at: [number, number]; to: [number, number] }[] = [];
    for (const far of [3.2, 8, 12.8, 17.6])
      for (const shift of [0, 3, -3, 6, -6])
        for (const way of flat ? ["right", "left", "above", "below"] : ["above", "below", "right", "left"]) {
          const d = far + R;
          const across = way === "above" || way === "below";
          const at: [number, number] = across ? [b.x + b.w / 2 + shift, way === "above" ? b.y - d : b.y + b.h + d] : [way === "left" ? b.x - d : b.x + b.w + d, b.y + b.h / 2 + shift];
          const to: [number, number] = across
            ? [Math.max(b.x + b.w * 0.2, Math.min(b.x + b.w * 0.8, at[0])), way === "above" ? b.y - 0.2 : b.y + b.h + 0.2]
            : [way === "left" ? b.x - 0.2 : b.x + b.w + 0.2, Math.max(b.y + b.h * 0.2, Math.min(b.y + b.h * 0.8, at[1]))];
          places.push({ at, to });
        }
    const inRoom = (p: [number, number]) => p[0] - R >= -room.left && p[1] - R >= -room.top && p[0] + R <= area.w * k + room.right && p[1] + R <= area.h * k + room.bottom;
    const clear = (p: { at: [number, number]; to: [number, number] }) =>
      inRoom(p.at) &&
      others.every((o) => toBox(p.at, o.b) >= R + 0.3 && (o.id === it.id || !meetsBox(p.at, p.to, o.b))) &&
      circles.every((c) => Math.hypot(c[0] - p.at[0], c[1] - p.at[1]) >= 2 * R + 0.4 && toLine(c, p.at, p.to) >= R + 0.3) &&
      arrows.every(([a, z]) => toLine(p.at, a, z) >= R + 0.3 && toLine(a, p.at, p.to) >= 0.8 && toLine(z, p.at, p.to) >= 0.8 && toLine(p.to, a, z) >= 0.8);
    const near = places.slice(0, 40);
    const got = near.find((p) => clear(p) && offEdge(p.at) && light.every((q) => holds(q, b) || toBox(p.at, q) >= R + 0.2)) ?? places.find(clear) ?? places[0]!;
    const l = Math.hypot(got.to[0] - got.at[0], got.to[1] - got.at[1]) || 1;
    const from: [number, number] = [got.at[0] + ((got.to[0] - got.at[0]) / l) * R, got.at[1] + ((got.to[1] - got.at[1]) / l) * R];
    circles.push(got.at);
    arrows.push([from, got.to]);
    out.set(it.id, { at: back(got.at), arrow: { from: back(from), to: back(got.to) } });
  }
  return out;
}

// ---------------------------------------------------------------------------
// The pieces of steel (v0.9 E10)

/**
 * A piece of steel marked out by itself (v0.9 E10): a backplate; each leaf of a door, or each door of a modular one;
 * inside the door; a side with anything on it, and the top, the bottom or an internal wall's face (v0.9 E150, `wall`).
 * Its marks are in its mm from its own top left corner (inside the door,
 * as seen from inside, from its top right: step 9b), whatever surface they're laid out on.
 */
interface Piece {
  name: string;
  kind: "plate" | "door" | "inside" | "side" | "wall";
  page: Page;
  w: number;
  h: number;
  /** A point laid out on its page, in the piece's mm from its top left. */
  at: (x: number, y: number) => [number, number];
  /** A door's leaf: its opening in the panel's front, mm. */
  cell?: { x: number; y: number; w: number; h: number };
  /** Whether a thing laid out on its page is on this piece (by its middle). */
  holds: (it: Pick<GaItem, "x" | "y" | "w" | "h">) => boolean;
}

/** The panel's pieces of steel (v0.9 E10), in the routine's order: backplates, the door's leaves, inside the door, the sides. */
export function piecesOf(project: Project): Piece[] {
  const plates: Piece[] = [];
  const doors: Piece[] = [];
  const insides: Piece[] = [];
  const sides: Piece[] = [];
  const all = () => true;
  const has = (page: Page) => (page.gaItems ?? []).some((it) => it.kind !== "dim" && it.kind !== "detail");
  for (const page of project.pages) {
    const ga = page.ga;
    if (!ga || ga.view === "detail") continue;
    const name = page.title || SURFACE_TITLES[ga.view];
    const of = page.surface ? name : `${name} (sheet ${page.number})`;
    if (ga.view === "backplate") {
      const p = plateRect(ga, project.panel);
      plates.push({ name: of, kind: "plate", page, w: p.w, h: p.h, at: (x, y) => [x, y], holds: all });
    } else if (ga.view === "door-front" && doorOwner(project, page) === page) {
      const panes = doorPanes(page);
      const modular = !!ga.doors?.length;
      for (const [i, pn] of panes.entries()) {
        const leaf = panes.length === 1 ? of : `${of}: ${modular ? paneName(pn) : `Leaf ${i + 1}`}`;
        doors.push({ name: leaf, kind: "door", page, cell: { x: pn.x, y: pn.y, w: pn.w, h: pn.h }, w: pn.w, h: pn.h, at: (x, y) => [x - pn.x, y - pn.y], holds: (it) => it.x + it.w / 2 >= pn.x && it.x + it.w / 2 < pn.x + pn.w && it.y + it.h / 2 >= pn.y && it.y + it.h / 2 < pn.y + pn.h });
      }
    } else if (ga.view === "door-back" && has(page)) {
      // Inside the door: the door's own size, as seen from inside.
      const s = gaSize(project, page);
      insides.push({ name: of, kind: "inside", page, w: s.w, h: s.h, at: (x, y) => [x, y], holds: all });
    } else if (isSideView(ga.view) && has(page)) {
      const s = gaSize(project, page);
      sides.push({ name: of, kind: "side", page, w: s.w, h: s.h, at: (x, y) => [x, y], holds: all });
    } else if (isWallView(ga.view) && !isSideView(ga.view) && has(page)) {
      const s = gaSize(project, page);
      sides.push({ name: of, kind: "wall", page, w: s.w, h: s.h, at: (x, y) => [x, y], holds: all });
    }
  }
  return [...plates, ...doors, ...insides, ...sides];
}

/**
 * Whether a thing's screwed down where it's laid out: an earth bar, a pan assembly, and a part by where it is on any
 * surface (v0.9 E222, `screwedHere`), but a cut-out with nothing in it, which goes through (v0.9 E912: a backplate's was
 * marked out by its corners and screwed down as well as cut and edged).
 */
function screwedOn(project: Project, page: Page, it: GaItem): boolean {
  if (it.kind === "earthbar" || it.kind === "assembly") return true;
  if (bareCutout(project, it)) return false;
  return screwedHere(project, page, it);
}

/** Where a pan assembly's fixings are drawn (v0.9 E153), on its surface, to show it's screwed down: nothing's measured to them (v0.9 E242). */
function panFixings(project: Project, it: GaItem): [number, number][] {
  return it.kind === "assembly" ? panParts(panOf(project, it), it.w, it.h).fixings.map(([x, y]) => [it.x + x, it.y + y]) : [];
}
/**
 * What holds a rail, trunking or a part screwed down where it's fitted (v0.9 E166, E167): ***fixings***, whatever the
 * surface, never named by their type nor counted (v0.9 E342: a builder may need to use other than what's suggested, and
 * naming one wrong is worse than naming none; a run of trunking may be fixed at its four corners, whatever its length).
 * A backplate's were self-drilling screws, a side's, the top's, the bottom's and the door's inside's welded studs, and an
 * internal wall's bolts or welded studs, and a rail's and trunking's were counted by a spacing.
 */
export const FIXING = { one: "fixing", many: "fixings" } as const;

const cutNumbers = (project: Project): Map<string, number> => new Map(cutPieces(project).map((p) => [p.id, p.no]));
/**
 * Everything that's marked out to be fixed, by one number from its marking out to its fixing (v0.9 E937): each length that's
 * cut by its own, as the cut list has it, an earth bar's among them; then what else is screwed down, on from them, a surface
 * at a time as they're fitted, top to bottom and left to right.
 */
function fixNumbers(project: Project): Map<string, number> {
  const out = cutNumbers(project);
  let last = Math.max(0, ...out.values());
  for (const page of fixedOn(project)) for (const it of [...(page.gaItems ?? [])].filter((x) => screwedOn(project, page, x) && !out.has(x.id)).sort(byPlace)) out.set(it.id, ++last);
  return out;
}
const byPlace = (a: GaItem, b: GaItem) => a.y - b.y || a.x - b.x;
/** The surfaces things are fixed to, in the order they're fitted: the backplates, inside the doors, then the sides, the top, the bottom and the walls. */
const fixedOn = (project: Project): Page[] => {
  const layouts = project.pages.filter((p) => p.ga && p.ga.view !== "detail" && !(p.ga.view === "door-front" && doorOwner(project, p) !== p));
  return [...layouts.filter((p) => p.ga!.view === "backplate"), ...layouts.filter((p) => p.ga!.view === "door-back"), ...layouts.filter((p) => isWallView(p.ga!.view)).sort((a, b) => Number(isSideView(b.ga!.view)) - Number(isSideView(a.ga!.view)))];
};
const runOf = (it: GaItem): Run => ({ id: it.id, x: it.x, y: it.y, w: it.w, h: it.h, up: runsUp(it) });
const isRun = (it: GaItem): boolean => it.kind === "rail" || it.kind === "trunking";
/** A piece of rail or trunking as the pack calls it: *Trunking 40 wide × 60 deep, upright*, *DIN rail*. */
const runWhat = (it: GaItem): string => `${it.kind === "rail" ? "DIN rail" : trunkingSaid(it)}${runsUp(it) ? ", upright" : ""}`;

/** The same in its table, under its kind's heading (v0.9 E935): *40 wide × 60 deep, upright, 260 mm long*; a rail by its length. */
const runRow = (it: GaItem): string => [it.kind === "rail" ? "" : trunkingSaid(it).replace(/^Trunking /, ""), runsUp(it) ? "upright" : "", `${whole(runsUp(it) ? it.h : it.w)} mm long`].filter(Boolean).join(", ");

/** The centre lines to draw on a piece (v0.9 E242), in the order its rail and trunking go on. */
export function linesOf(project: Project, piece: Piece): PackLine[] {
  const no = cutNumbers(project);
  const W = whole(piece.w);
  const right = piece.kind === "inside";
  return (piece.page.gaItems ?? [])
    .filter((it) => isRun(it) && piece.holds(it))
    .map((it): PackLine => {
      const [x, y] = piece.at(it.x, it.y);
      const up = runsUp(it);
      const box = { x, y, w: it.w, h: it.h };
      const over = (v: number) => (right ? W - whole(v) : whole(v));
      const at = up ? over(x + it.w / 2) : whole(y + it.h / 2);
      const [from, to] = (up ? [whole(y), whole(y + it.h)] : [over(x), over(x + it.w)]).sort((p, q) => p - q) as [number, number];
      return { no: no.get(it.id) ?? 0, id: it.id, kind: it.kind as "rail" | "trunking", what: runWhat(it), up, at, from, to, box };
    })
    .sort((p, q) => p.no - q.no);
}
/** The outlines to mark on a piece (v0.9 E242): what's screwed down to it, a pan assembly among them, in the order of their numbers. */
export function outlinesOf(project: Project, piece: Piece): PackOutline[] {
  const W = whole(piece.w);
  const right = piece.kind === "inside";
  if (piece.kind === "door") return [];
  const no = fixNumbers(project);
  return (piece.page.gaItems ?? [])
    .filter((it) => piece.holds(it) && screwedOn(project, piece.page, it))
    .sort((a, b) => no.get(a.id)! - no.get(b.id)!)
    .map((it): PackOutline => {
      const [x, y] = piece.at(it.x, it.y);
      const over = (v: number) => (right ? W - whole(v) : whole(v));
      const across = [over(x), over(x + it.w)].sort((p, q) => p - q) as [number, number];
      const down: [number, number] = [whole(y), whole(y + it.h)];
      const fixings = panFixings(project, it).map(([fx, fy]) => piece.at(fx, fy));
      return { id: it.id, no: no.get(it.id)!, what: screwedName(project, it), size: sizeOf(it), down, across, box: { x, y, w: it.w, h: it.h }, ...(fixings.length ? { fixings } : {}) };
    });
}
/** Whether a line has these words in it already, whole: *LAMP 2* isn't in *Lamp 24 V AC*. */
const saidIn = (line: string, words: string): boolean => {
  const plain = (t: string) => ` ${t.toLowerCase().replace(/[^\p{L}\p{N}.]+/gu, " ").trim()} `;
  return plain(line).includes(plain(words));
};
/**
 * A part's line (v0.9 E907): what to pick up, what it's for, and its tag; one with no tag of its own isn't named twice.
 * What's written by it isn't said again where its line says it already, but on a door (`plate`), where it's its plate's words.
 */
function saidOf(project: Project, it: GaItem, plate = false): { what: string; colour?: string; tag: string; words: string } {
  const k = pickSaid(project, it);
  // A generic part's name is no tag: it's what it is, or what it's for.
  const tagged = !!(it.refs?.length || it.module || it.tag);
  const [first = "", ...rest] = nameOf(project, it).split(" · ");
  const words = whySaid(project, it, [...(tagged ? [] : [first]), ...rest].filter((w) => (plate && tagged) || !saidIn(k.what, w)).join(" · "));
  return { what: k.what, ...(k.colour ? { colour: k.colour } : {}), tag: tagged ? first : "", words };
}
const earthBarSaid = (it: GaItem) => `Earth bar ${it.hole ?? "M5"}, ${it.points ?? 10} ways`;
/** The same, and its length, which tells one from another on a list (v0.9 E907). */
const earthBarLong = (it: GaItem) => `${earthBarSaid(it)}, ${whole(Math.max(it.w, it.h))} mm`;
/** What's screwed down, in a word or two for its outline: an earth bar by what it is, a part by its tag and what it is. */
const screwedName = (project: Project, it: GaItem): string => {
  if (it.kind === "earthbar") return earthBarSaid(it);
  const q = saidOf(project, it);
  return [q.tag, q.what].filter(Boolean).join(" · ");
};
/** A part on a table's line: what it is, its tag, and under it where it goes (`where`) and what it's for. */
function partOn(project: Project, it: GaItem, where = ""): Pick<PackRow, "what" | "note" | "tag"> {
  const q = it.kind === "earthbar" ? { what: earthBarLong(it), tag: "", words: "" } : saidOf(project, it);
  const note = [where, q.words].filter(Boolean).join(" · ");
  return { what: q.what, ...(note ? { note } : {}), ...(q.tag ? { tag: q.tag } : {}) };
}

/** A mark's tag, where what goes through it has one: a generic part's name is no tag. */
const tagOf = (project: Project, it: GaItem): { tag?: string } => (it.refs?.length || it.module || it.tag ? { tag: gaItemName(project, it) } : {});
/** A piece's marks (v0.9 E10): every hole, shaft and cut-out on it, in its mm. */
export function marksOf(project: Project, piece: Piece): PackMark[] {
  const out: PackMark[] = [];
  const items = (piece.page.gaItems ?? []).filter((it) => piece.holds(it));
  const pt = (x: number, y: number): [number, number] => piece.at(x, y);
  // A door isolator's body: its shaft's centre, carried across from its handle's cut-out.
  if (piece.kind !== "door")
    for (const it of items) {
      const el = it.kind === "device" && it.refs?.length === 1 && !it.part ? it.refs[0]! : null;
      const tie = el ? handleTie(project, el) : null;
      if (tie && tie.body.it.id === it.id) out.push({ kind: "shaft", ...xy(pt(it.x + it.w / 2, it.y + it.h / 2)), of: gaItemName(project, it), ...tagOf(project, it) });
    }
  if (piece.kind === "door" || piece.kind === "side" || piece.kind === "wall") {
    // What goes through it: a round cut-out to its centre with its size; a rectangle by its four corners, its face
    // light round it; one not set, marked. Through a wall, only what isn't on its rail or standing on it.
    for (const it of items.filter((x) => x.kind === "device" && (piece.kind === "door" || throughPage(project, piece.page, x)))) {
      const c = doorCutout(project, it);
      const [cx, cy] = pt(...doorHoleCentre(it));
      const of = { of: gaItemName(project, it) || gaWords(project, it.text), ...tagOf(project, it), id: it.id };
      if (!c) out.push({ kind: "unset", x: cx, y: cy, ...of });
      else if ("d" in c) out.push({ kind: "hole", x: cx, y: cy, d: c.d, ...of });
      else if (c.oval) out.push({ kind: "oval", x: cx - c.w / 2, y: cy - c.h / 2, w: c.w, h: c.h, ...of });
      else {
        const [fx, fy] = pt(it.x, it.y);
        out.push({ kind: "rect", x: cx - c.w / 2, y: cy - c.h / 2, w: c.w, h: c.h, ...of, ...(it.w > c.w + 0.5 || it.h > c.h + 0.5 ? { face: { x: fx, y: fy, w: it.w, h: it.h } } : {}) });
      }
    }
  }
  // Every cut-out with nothing in it on a backplate (v0.9 E279, ruled 22 Dec 2026: every cut-out is marked), as one in a
  // wall is: a round one to its centre with its size, a square one by its corners, an oval by its end centres and width.
  if (piece.kind === "plate")
    for (const it of items) {
      const c = bareCutout(project, it);
      if (!c) continue;
      const [cx, cy] = pt(it.x + it.w / 2, it.y + it.h / 2);
      const of = { of: gaItemName(project, it) || gaWords(project, it.text), ...tagOf(project, it), id: it.id };
      if ("d" in c) out.push({ kind: "hole", x: cx, y: cy, d: c.d, ...of });
      else out.push({ kind: c.oval ? "oval" : "rect", x: cx - c.w / 2, y: cy - c.h / 2, w: c.w, h: c.h, ...of });
    }
  // A label plate's fixing holes, each with its size (none inside the door: stuck down).
  if (piece.kind !== "inside")
    for (const pl of items.filter((x) => x.kind === "label")) {
      const hs = plateHoles(pl, false);
      for (const q of hs.at) out.push({ kind: "hole", ...xy(pt(pl.x + q[0], pl.y + q[1])), d: hs.d, of: plateTag(pl), tag: plateTag(pl), plate: true });
    }
  // A door part's own legend plate fixed by holes (v0.9 E165): marked as any plate's, where the plate as it's made has them.
  for (const it of items.filter((x) => x.legendPlate?.fixing)) {
    const made = legendPlateOf(project, piece.page, it);
    for (const q of made?.holes.at ?? []) out.push({ kind: "hole", ...xy(pt(made!.x + q[0], made!.y + q[1])), d: made!.holes.d, of: made!.tag, tag: made!.tag, plate: true });
  }
  return out.map((m) => ({ ...m, x: whole(m.x), y: whole(m.y), ...(m.w !== undefined ? { w: whole(m.w), h: whole(m.h!) } : {}) }));
}
const xy = (p: [number, number]) => ({ x: p[0], y: p[1] });
/** An oval cut-out's two end centres (v0.9 E279), whole mm from the datum: what it's marked by. */
export function ovalCentres(m: Pick<PackMark, "x" | "y" | "w" | "h">): [[number, number], [number, number]] {
  const e = ovalEnds(m.w!, m.h!);
  return [[whole(m.x + e.a[0]), whole(m.y + e.a[1])], [whole(m.x + e.b[0]), whole(m.y + e.b[1])]];
}
/** An oval's width (v0.9 E279): its ends' diameter, the narrower of its two sizes. */
const ovalWidth = (m: Pick<PackMark, "w" | "h">): number => Math.min(m.w!, m.h!);

/** Holes to drill on a piece by size (v0.9 E10): not a rectangular cut-out (cut after them, v0.9 E163) or a shaft. */
export function drillsOf(marks: PackMark[]): Map<number, PackMark[]> {
  const out = new Map<number, PackMark[]>();
  for (const m of marks) if (m.kind === "hole" && m.d) out.set(m.d, [...(out.get(m.d) ?? []), m]);
  return new Map([...out].sort((a, b) => a[0] - b[0]));
}

/** A row of three or more evenly spaced, to a millimetre: how many and the gap; undefined for any other. */
function evenRow(xs: number[]): { n: number; gap: number; x1: number; x2: number } | undefined {
  const row = xs.sort((a, b) => a - b);
  if (row.length < 3) return undefined;
  const gaps = row.slice(1).map((x, i) => x - row[i]!);
  return gaps.every((g) => Math.abs(g - gaps[0]!) <= 1) ? { n: row.length, gap: gaps[0]!, x1: row[0]!, x2: row.at(-1)! } : undefined;
}

/** The rows at set centres among marks (v0.9 E110): those `runsOf` says *n at m mm centres* of. */
export function centresOf(marks: PackMark[]): PackCentres[] {
  const rows = new Map<number, Set<number>>();
  for (const m of marks) if (m.kind !== "rect" && m.kind !== "oval") rows.set(m.y, (rows.get(m.y) ?? new Set()).add(m.x));
  return [...rows].flatMap(([y, xs]) => {
    const e = evenRow([...xs]);
    return e ? [{ y, x1: e.x1, x2: e.x2 }] : [];
  });
}

/** Where a thing is on a piece, mm from its top left: a centre (one of each), or its two edges. */
interface Spot {
  xs: number[];
  ys: number[];
}
/** A mark's: a cut-out's corners, an oval's two end centres (v0.9 E279), the rest's centre. */
const spotOf = (m: PackMark): Spot => {
  if (m.kind === "rect") return { xs: [m.x, m.x + m.w!], ys: [m.y, m.y + m.h!] };
  if (m.kind !== "oval") return { xs: [m.x], ys: [m.y] };
  const c = ovalCentres(m);
  return { xs: [...new Set(c.map(([x]) => x))], ys: [...new Set(c.map(([, y]) => y))] };
};
const boxSpot = (b: Box): Spot => ({ xs: [b.x, b.x + b.w], ys: [b.y, b.y + b.h] });
/** A centre line's: its middle the one way, its two ends the other. */
const lineSpot = (l: PackLine): Spot => (l.up ? { xs: [l.box.x + l.box.w / 2], ys: [l.box.y, l.box.y + l.box.h] } : { xs: [l.box.x, l.box.x + l.box.w], ys: [l.box.y + l.box.h / 2] });

/**
 * How a place on a piece reads in its table (v0.9 E935), whole mm from its datum, its top left (inside the door its top right,
 * as seen from inside), and in brackets from the opposite edge, so a misread shows before a hole's made: one figure for a
 * centre, *CL* after one halfway; two for its edges.
 */
export function placeSaid(piece: Pick<Piece, "w" | "h"> & { kind?: Piece["kind"] }, at: Spot): { across: string; down: string } {
  const say = (vs: number[], all: number) => {
    const [a, b = a] = vs.map(whole).sort((p, q) => p - q);
    return `${a === b ? a : `${a} to ${b}`} (${all - b!})${a === b && Math.abs(2 * a! - all) <= 1 ? " CL" : ""}`;
  };
  const W = whole(piece.w);
  return { across: say(piece.kind === "inside" ? at.xs.map((x) => W - whole(x)) : at.xs, W), down: say(at.ys, whole(piece.h)) };
}
/** A mark's, an oval's a line for each of its two centres. */
const markSaid = (pc: Piece, m: PackMark): { across: string; down: string } => {
  if (m.kind !== "oval") return placeSaid(pc, spotOf(m));
  const both = ovalCentres(m).map(([x, y]) => placeSaid(pc, { xs: [x], ys: [y] }));
  return { across: both.map((q) => q.across).join("\n"), down: both.map((q) => q.down).join("\n") };
};

/**
 * The figures round a piece's edge (v0.9 E10, E935), the one way on every page: each column once along its top, each row once
 * down its side, a distance from the datum and nothing by it; with how far in its line goes, to the furthest thing at it.
 */
export function figuresOf(piece: Pick<Piece, "w" | "h"> & { kind?: Piece["kind"] }, at: readonly Spot[]): Pick<PackPage, "runs" | "datum"> {
  const right = piece.kind === "inside";
  const W = whole(piece.w);
  const along = (dir: "h" | "v"): PackRun[] => {
    const to = new Map<number, number>();
    for (const q of at) {
      const [mine, over] = dir === "h" ? [q.xs, q.ys] : [q.ys, q.xs];
      for (const v of mine.map(whole)) to.set(v, Math.max(to.get(v) ?? 0, Math.min(...over)));
    }
    return [...to].sort((a, b) => a[0] - b[0]).map(([v, far]) => ({ dir, at: v, text: String(dir === "h" && right ? W - v : v), to: far }));
  };
  return { runs: [...along("h"), ...along("v")], datum: right ? "right" : "left" };
}

/**
 * What's said under a piece's marks (v0.9 E21, E171), by their letters: the rows evenly spaced, as a builder would (*K to T;
 * U to AD: each 10 at 100 mm centres*), and those level with one on another leaf of the same door, a line for each.
 */
export function rowsSaid(marks: readonly PackMark[], level: readonly { name: string; ys: Set<number> }[] = []): string[] {
  const rows = new Map<number, PackMark[]>();
  for (const m of marks) if (m.kind !== "rect" && m.kind !== "oval") rows.set(m.y, [...(rows.get(m.y) ?? []), m]);
  const [evens, levels] = [new Map<string, string[]>(), new Map<string, string[]>()];
  for (const [y, of] of [...rows].sort((a, b) => a[0] - b[0])) {
    const even = evenRow([...new Set(of.map((m) => m.x))]);
    if (even) evens.set(`${even.n} at ${even.gap} mm centres`, [...(evens.get(`${even.n} at ${even.gap} mm centres`) ?? []), lettersSaid(of.map((m) => m.letter!))]);
    for (const o of level) if (o.ys.has(y)) levels.set(o.name, [...(levels.get(o.name) ?? []), ...of.map((m) => m.letter!)]);
  }
  return [...[...evens].map(([words, of]) => `${of.join("; ")}: ${of.length > 1 ? "each " : ""}${words}`), ...[...levels].map(([name, of]) => `${lettersSaid(of)}: level with ${name}`)];
}
/** A piece's rows (v0.9 E10): the y of each mark that isn't a cut-out's, for *level with* on another leaf. */
const levelsOf = (marks: PackMark[]) => new Set(marks.filter((m) => m.kind !== "rect" && m.kind !== "oval").map((m) => m.y));

/**
 * A piece too big to read on a page, split (v0.9 E10): into parts across and down, each at no less than `minK` page mm
 * a mm in a room of `room` page mm, each part a window on the piece, its figures still from the piece's datum.
 */
export function splitOf(piece: Pick<Piece, "w" | "h">, room = markRoom(), minK = PACK_MIN_K): { x: number; y: number; w: number; h: number }[] {
  const nx = Math.max(1, Math.ceil((piece.w * minK) / room.w - 1e-9));
  const ny = Math.max(1, Math.ceil((piece.h * minK) / room.h - 1e-9));
  const out: { x: number; y: number; w: number; h: number }[] = [];
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) out.push({ x: (piece.w * i) / nx, y: (piece.h * j) / ny, w: piece.w / nx, h: piece.h / ny });
  return out;
}
/** A page's room for a piece, page mm, beside its table and the page's whole height (v0.9 E171, E932, E935): one to 1800 by 2230 is whole. */
const markRoom = () => ({ w: PIECE_PAGE.right - PIECE_SPLIT - PIECE_PAGE.gap - 16, h: 186 });

/**
 * The label plates' fixings (v0.9 E25), counted off the holes marked for them (E165), what each is by its hole: `one`,
 * one of them by name; `why`, what they hold. A rail's and trunking's aren't counted (v0.9 E342; they were, v0.9 E10).
 */
export function fixingsCount(project: Project): { piece: string; one: string; why: string; count: number }[] {
  const out: { piece: string; one: string; why: string; count: number }[] = [];
  // The plates' fixings (v0.9 E25), counted off the holes marked for them (E165): a push rivet a Ø3.1–3.2 hole, the
  // usual; any other hole a fixing to suit it.
  const rivets = new Map<string, number>();
  for (const pc of piecesOf(project)) {
    const all = marksOf(project, pc);
    for (const m of all.filter((x) => x.plate)) {
      const one = takesRivet(m.d!) ? PUSH_RIVET : `fixing to suit a Ø${r1(m.d!)} hole`;
      rivets.set(one, (rivets.get(one) ?? 0) + 1);
    }
  }
  for (const [one, count] of rivets) out.push({ piece: "Label plates", one, why: "", count });
  return out;
}

/**
 * What a plate's fixed by (v0.9 E23, E169), short: its push rivets where its holes are the usual Ø3.2 (which rivet is in
 * the inventory), else fixings for its holes; none, it's stuck on.
 */
function plateFixingWords(h: { d: number; at: unknown[] }): string {
  if (!h.at.length) return "Adhesive: no holes";
  return takesRivet(h.d) ? `${h.at.length} × push rivet Ø${r1(h.d)}` : `${h.at.length} fixings to suit Ø${r1(h.d)}`;
}

const capitalise = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

// ---------------------------------------------------------------------------
// The pages

/** A surface or a piece of it in a heading (v0.9 E242): *the backplate*, *backplate C1*, *the door, leaf 1*, *the left side*; with what's done there. */
function pieceSaid(page: Page, name: string, op: string, by: "" | " on" | " in" = ""): string {
  const view = page.ga?.view;
  if (view === "door-back") return `${op} inside the door`;
  const [, rest = ""] = /^[^:]*: (.*)$/.exec(name) ?? [];
  const low = name.charAt(0).toLowerCase() + name.slice(1);
  const it = view === "backplate" ? (/^Backplate .+/.test(name) ? low : "the backplate") : view === "door-front" ? `the door${rest ? `, ${/^Leaf/.test(rest) ? rest.toLowerCase() : rest}` : ""}` : view === "wall" ? low.replace(": ", ", ") : `the ${low}`;
  return `${op}${by} ${it}`;
}

/** Two lists' figures round the one piece, each once. */
function figuresTogether(a: PackPage, b: PackPage): PackRun[] {
  const round = new Map<string, PackRun>();
  for (const r of [...(a.runs ?? []), ...(b.runs ?? [])]) {
    const key = `${r.dir} ${r.at}`;
    round.set(key, { ...r, to: Math.max(r.to, round.get(key)?.to ?? 0) });
  }
  return [...round.values()].sort((a, b) => a.dir.localeCompare(b.dir) || a.at - b.at);
}
/** A list that had its page to itself as one of several on it: each kind under what's done with it, which was said over it all. */
function asOneOf(q: PackPage): PackPage {
  const held = (q.say ?? "").replace(/^Fit these(?:, |; )?/, "");
  const rows = q.rows.map((r) => ({ ...r, group: q.fitRuns ? `${r.group}: on its centre line, its ends at the ticks` : `Screwed down${held ? `: ${held}` : ""}` }));
  // Its slots are the rail's and the trunking's, over what's under all the lists now.
  return { ...q, say: "Fit these in order", rows, ...(q.notes ? { notes: q.notes.map((n) => `Rail and trunking: ${n.charAt(0).toLowerCase()}${n.slice(1)}`) } : {}) };
}
/**
 * Rail and trunking and what's screwed down among it on one page (v0.9 E949): the two lists as one; one figure round the piece
 * for both; and nothing dashed for a page that isn't there now.
 */
function runsAndDown(runs: PackPage, down: PackPage): PackPage {
  return {
    ...asOneOf(runs),
    title: RUNS_AND_DOWN,
    head: runs.head!.replace(runs.title, RUNS_AND_DOWN),
    items: [...runs.items.filter((it) => it.next === undefined), ...down.items.filter((it) => it.heavy)],
    rows: [...asOneOf(runs).rows, ...asOneOf(down).rows],
    ...(down.held ? { held: down.held } : {}),
    runs: figuresTogether(runs, down),
  };
}
const RUNS_AND_DOWN = "Rail, trunking and what's screwed down";
/**
 * A surface's label plates on the page its rail, its trunking and what's screwed down go on at (v0.9 E964, ruled 2 Jan 2027,
 * 11:42: "that label plate would go on as part of the backplate equipment"): its last list, under what holds them, said of
 * each only where it's held otherwise.
 */
function withPlates(frame: PackPage, plates: PackPage): PackPage {
  const on = frame.title === RUNS_AND_DOWN ? frame : asOneOf(frame);
  return {
    ...on,
    items: [...on.items, ...plates.items.filter((it) => it.heavy)],
    rows: [...on.rows, ...plates.rows.map(({ fixed, ...r }) => (fixed && fixed !== plates.held ? { ...r, fixed } : r))],
    runs: figuresTogether(frame, plates),
  };
}
/** What a page is drawn on: its size, and what's cut off a backplate's corners (v0.9 E260). */
const areaOf = (page: Page, w: number, h: number): NonNullable<PackPage["area"]> => ({ w, h, ...(page.ga?.view === "backplate" ? { cut: plateCut(w, h) } : {}) });

/** The pack's pages (v0.9 E10): the inventory and the checklist (carried on where they're long), then each step, numbered. */
export const buildPack = (project: Project): PackPage[] => withElementIndex(project, () => numbered(project));
function numbered(project: Project): PackPage[] {
  const out: PackPage[] = [];
  let step = 0;
  // No *Tick when done* at a step's foot since v0.9 E578 (ruled 27 Dec 2026, 08:43): each page initialled in its head
  // when all its steps are done as stated, the foot given to the page; the finishing checks are signed off on the last
  // page (v0.9 E256).
  for (const pg of pagesOf(project)) {
    if (pg.legend || pg.inventory || pg.finish) {
      out.push(pg);
      continue;
    }
    // A strip's lines carried on keep its step's number (v0.9 E24).
    out.push({ ...pg, step: pg.title.endsWith(" (continued)") ? step : ++step });
  }
  // A rail's labels, put on after a strip (v0.9 E951), are drawn on the steps its devices went on at.
  for (const pg of out)
    for (const l of pg.strip?.lines ?? []) {
      if (!l.labels) continue;
      const at = [...new Set(out.filter((q) => q.rail?.id === l.labels && q.rail?.parts.some((r) => r.here && !r.strip)).map((q) => q.step!))];
      l.do = [`As drawn at step${at.length > 1 ? "s" : ""} ${at.length > 1 ? `${at.slice(0, -1).join(", ")} and ${at.at(-1)}` : at[0]}`];
      l.rows = [...l.rows.slice(0, l.partRows), ...l.do];
      l.what = `${l.part}: ${l.do[0]}`;
    }
  return out;
}

/** A mark's row (v0.9 E171, E935): its size, what it's for by its tag, and where it is. */
const markRow = (pc: Piece, m: PackMark, group: string): PackRow => {
  const size = m.kind === "hole" ? holeText(m.d!) : m.kind === "rect" ? `${m.w} × ${m.h}` : m.kind === "oval" ? `Oval ${m.w} × ${m.h}, ${holeText(ovalWidth(m))} at each end` : m.kind === "unset" ? "No size set" : "Shaft";
  return { mark: m.letter!, ...(m.id ? { id: m.id } : {}), group, what: size, ...(m.tag ? { tag: m.tag } : m.of ? { note: m.of } : {}), flat: true, ...markSaid(pc, m) };
};

/** What each of these is marked by, over their rows. */
function marksSaid(ms: readonly PackMark[]): string {
  const has = (k: PackMark["kind"]) => ms.some((m) => m.kind === k);
  const cuts = has("rect") || has("oval") || has("unset");
  if (!cuts && !has("shaft")) return "Holes: each by its centre";
  const by = [has("hole") ? "a hole by its centre" : "", has("shaft") ? "an isolator's shaft by its centre" : "", has("rect") ? "a cut-out by its corners" : "", has("oval") ? "an oval by a centre at each end" : ""].filter(Boolean);
  return `${cuts ? (has("hole") ? "Holes and cut-outs" : "Cut-outs") : has("hole") ? "Holes" : "Centres"}${by.length ? `: ${by.join(", ")}` : ""}`;
}
/** Letters by name: *K to T* for three or more one after another, else each. */
function lettersSaid(of: readonly string[]): string {
  const at = (l: string) => MARK_ORDER.get(l) ?? -9;
  const runs: string[][] = [];
  for (const l of [...new Set(of)].sort((a, b) => at(a) - at(b))) if (runs.length && at(l) === at(runs.at(-1)!.at(-1)!) + 1) runs.at(-1)!.push(l);
  else runs.push([l]);
  return runs.map((r) => (r.length > 2 ? `${r[0]} to ${r.at(-1)}` : r.join(", "))).join(", ");
}
const MARK_ORDER = new Map(Array.from({ length: 2000 }, (_, i) => [markLetter(i), i] as const));
/**
 * A step's things over as many pages as they take (v0.9 E935): on each as many as its table has room for, and as their
 * figures have room for round the piece.
 */
function paged<T>(things: readonly T[], page: (these: T[], from: number) => PackPage, most = 40): PackPage[] {
  const out: PackPage[] = [];
  for (let from = 0, n = 0; from < things.length; from += n) {
    let pg: PackPage;
    // No page has as many as forty rows; of holes, ten to a row, it has more.
    for (n = Math.min(most, things.length - from), pg = page(things.slice(from, from + n), from); n > 1 && !goes(pg); ) pg = page(things.slice(from, from + --n), from);
    out.push(pg);
  }
  return out;
}

function pagesOf(project: Project): PackPage[] {
  const out: PackPage[] = [];
  // 0. What the marks and short forms mean (v0.9 E173), at the pack's front.
  out.push({ title: "Legend", of: "", area: null, items: [], rows: [], legend: true });
  const fixNo = fixNumbers(project);
  const steel = piecesOf(project);
  const marks = new Map(steel.map((pc) => [pc, marksOf(project, pc)]));
  // 1. The inventory (v0.9 E235): what's cut, the fixings and the parts, each once, with a box to tick.
  for (const [i, lines] of inventoryPages(inventory(project)).entries()) out.push({ title: i ? "Build inventory (continued)" : "Build inventory", of: "", area: null, items: [], rows: [], inventory: lines });
  // Where each page is on the panel, and a wall's front edge (v0.9 E172).
  const placeOf = (page: Page, cell?: Box, part?: Box): Partial<PackPage> => {
    const front = frontEdge(page);
    return { where: whereOf(project, page, cell, part), ...(front ? { front } : {}), ...(front === "top" || front === "bottom" ? {} : { top: true as const }) };
  };
  const items = new Map(project.pages.flatMap((p) => (p.gaItems ?? []).map((it) => [it.id, it] as const)));
  const byRow = (a: PackMark, b: PackMark) => a.y - b.y || a.x - b.x;
  // 2. Each piece marked out from its datum (v0.9 E10, E935), in its one table: a centre line for its trunking and its rail,
  // the corners of what's screwed down, each by its number (v0.9 E937), then its holes and cut-outs, each by a letter that's
  // the same when it's drilled and when what goes through it is fitted (v0.9 E171). They're on the page with the rest where
  // they'll all go; else on pages of their own, in passes (v0.9 E20, E109), each page's figures the mark-out spacing apart,
  // what's marked already greyed.
  const spacing = layoutRules(project).markSpacing;
  const letters = new Map<PackMark, string>();
  for (const pc of steel) {
    const drawn = { lines: linesOf(project, pc), outlines: outlinesOf(project, pc) };
    // Before anything's marked on it, which way up it is (v0.9 E930, ruled 1 Jan 2027, 20:02): its first page's first line.
    const first: Partial<PackPage> = { first: placeOf(pc.page).top ? "TOP" : "FRONT" };
    // A row level with one on another leaf of the same door.
    const level = pc.kind === "door" ? steel.filter((o) => o !== pc && o.page === pc.page).map((o) => ({ name: o.name.slice(o.name.lastIndexOf(": ") + 2), ys: levelsOf(marks.get(o)!) })) : [];
    const page = ({ lines = [], outlines = [], ms = [], done = [] }: { lines?: PackLine[]; outlines?: PackOutline[]; ms?: PackMark[]; done?: PackMark[] }, more: Partial<PackPage> = {}): PackPage => ({
      title: "Mark out",
      head: pieceSaid(pc.page, pc.name, "Mark out"),
      of: pc.name,
      area: areaOf(pc.page, pc.w, pc.h),
      items: [],
      // Written on the steel, as it's what it's drilled and fitted by (v0.9 E941).
      say: `Mark these out, and write each one's ${[...(lines.length || outlines.length ? ["number"] : []), ...(ms.length ? ["letter"] : [])].join(" or ")} by it`,
      rows: [
        ...lines.map((l): PackRow => ({ no: l.no, id: l.id, group: `${l.kind === "rail" ? "DIN rail" : "Trunking"}: a line along its centre, past both ends, with a tick at each`, what: runRow(items.get(l.id)!), ...placeSaid(pc, lineSpot(l)) })),
        ...outlines.map((o): PackRow => ({ no: o.no, id: o.id, group: "Screwed down: its corners, and its own holes through it", ...partOn(project, items.get(o.id)!), ...placeSaid(pc, boxSpot(o.box)) })),
        ...ms.map((m) => markRow(pc, m, marksSaid(ms))),
      ],
      notes: rowsSaid(ms, level),
      ...(lines.length || outlines.length ? { lines, outlines, drawn } : {}),
      marks: [...done.map((m) => ({ ...m, done: true })), ...ms],
      centres: centresOf(ms),
      ...figuresOf(pc, [...lines.map(lineSpot), ...outlines.map((o) => boxSpot(o.box)), ...ms.map(spotOf)]),
      ...placeOf(pc.page, pc.cell, more.view),
      ...more,
    });
    const runs = [...drawn.lines.map((line) => ({ line, outline: undefined })), ...drawn.outlines.map((outline) => ({ line: undefined, outline }))];
    const of = (these: typeof runs) => ({ lines: these.flatMap((q) => q.line ?? []), outlines: these.flatMap((q) => q.outline ?? []) });
    const pages = paged(runs, (these, from) => page(of(these), from ? {} : first));
    const ms = [...marks.get(pc)!].sort(byRow);
    if (ms.length && pages.length) {
      const last = pages.at(-1)!;
      const all = page({ lines: last.lines!, outlines: last.outlines!, ms: ms.map((m, i) => ({ ...m, letter: markLetter(i) })) }, last.first ? first : {});
      if (goes(all)) {
        out.push(...pages.slice(0, -1), all);
        ms.forEach((m, i) => void letters.set(m, markLetter(i)));
        continue;
      }
    }
    out.push(...pages);
    const wins = splitOf(pc);
    wins.forEach((win, i) => {
      const inWin = (x: number, y: number) => x >= win.x - 0.5 && x <= win.x + win.w + 0.5 && y >= win.y - 0.5 && y <= win.y + win.h + 0.5;
      const holds = (m: PackMark) => wins.length === 1 || (m.kind === "oval" ? ovalCentres(m).some(([x, y]) => inWin(x, y)) : inWin(m.x, m.y) || (m.kind === "rect" && inWin(m.x + m.w!, m.y + m.h!)));
      const these = ms.filter(holds);
      if (!these.length) return;
      const tall = new Map(these.map((m) => [m, layTable({ rows: [{ ...markRow(pc, { ...m, letter: "AA" }, ""), group: undefined }] }).lines[0]!.tall] as const));
      // As few passes as the figures' spacing allows, then fewer marks to each where a page won't take them.
      for (let max = 130; ; max -= TABLE.row) {
        const got = new Map(letters);
        let n = ms.filter((m) => got.has(m)).length;
        const passes = passesOf(these, spacing, { lines: (m) => tall.get(m)!, max }).map((pass) => [...pass].sort(byRow));
        const made = passes.map((pass, k) => {
          for (const m of pass) if (!got.has(m)) got.set(m, markLetter(n++));
          const part = [...(wins.length > 1 ? [`part ${i + 1} of ${wins.length}`] : []), ...(passes.length > 1 ? [`pass ${k + 1} of ${passes.length}`] : [])].join(", ");
          const named = pass.map((m) => ({ ...m, letter: got.get(m)! }));
          const pg = page({ ms: named, done: passes.slice(0, k).flat() }, { ...(i || k || pages.length ? {} : first), ...(part ? { of: `${pc.name} (${part})` } : {}), ...(wins.length > 1 ? { view: win } : {}) });
          // Its figures along this part's edges alone: a cut-out that runs on into the next has the rest of its there.
          return wins.length > 1 ? { ...pg, runs: pg.runs!.filter((r) => (r.dir === "h" ? inWin(r.at, win.y) : inWin(win.x, r.at))) } : pg;
        });
        if (max > 2 * TABLE.row && made.some((pg) => !goes(pg))) continue;
        for (const [m, l] of got) letters.set(m, l);
        out.push(...made);
        break;
      }
    });
  }
  // 3 and 4. Then each drilled and cut on one page (v0.9 E906, ruled 1 Jan 2027, 07:44; a page a bit size, then its
  // cut-outs, before: v0.9 E10, E163): a size at a time, the smallest first, a box a hole by the letter it was marked out
  // with, a label plate's holes together (v0.9 E939), then its cut-outs, a row each, with their edges again as they're the
  // worst to get wrong (ruled 20:52); how one's cut is the builder's. One with no size set isn't cut.
  for (const pc of steel) {
    const ms = marks.get(pc)!.filter((m) => m.kind !== "shaft").map((m) => ({ ...m, letter: letters.get(m)! })).sort((a, b) => MARK_ORDER.get(a.letter)! - MARK_ORDER.get(b.letter)!);
    if (!ms.length) continue;
    const many = (d: number, n: number) => `${holeText(d)}: ${n} hole${n === 1 ? "" : "s"}`;
    const cuts = ms.filter((m) => m.kind !== "hole");
    const things: { ms: typeof ms; hole?: string; says?: string }[] = [
      ...[...drillsOf(ms)].flatMap(([d, hs]) => {
        const own = hs.filter((m) => !m.plate) as typeof ms;
        const plates = new Map<string, typeof ms>();
        for (const m of hs as typeof ms) if (m.plate) plates.set(m.of ?? "", [...(plates.get(m.of ?? "") ?? []), m]);
        return [...own.map((m) => ({ ms: [m], hole: many(d, own.length) })), ...[...plates].sort(([a], [b]) => a.localeCompare(b, "en", { numeric: true })).map(([tag, of]) => ({ ms: of, hole: `${many(d, hs.length - own.length)} for label plates: offer each plate up to its marks first`, says: tag }))];
      }),
      ...[...cuts.filter((m) => m.kind !== "unset"), ...cuts.filter((m) => m.kind === "unset")].map((m) => ({ ms: [m] })),
    ];
    const does = [cuts.length < ms.length ? "drill" : "", cuts.length ? "cut" : ""].filter(Boolean).join(" and ");
    out.push(
      ...paged(things, (these, from): PackPage => {
        const mine = new Set(these.flatMap((q) => q.ms));
        const holes: PackHoles[] = [];
        for (const q of these) if (q.hole) {
          if (holes.at(-1)?.what !== q.hole) holes.push({ what: q.hole, each: [] });
          holes.at(-1)!.each.push({ letters: q.ms.map((m) => m.letter), ...(q.says ? { says: q.says } : {}) });
        }
        const cut = these.flatMap((q) => (q.hole ? [] : q.ms));
        return {
          title: from ? "Drill and cut (continued)" : "Drill and cut",
          head: pieceSaid(pc.page, pc.name, does === "cut" ? "Cut-outs" : capitalise(does), does === "cut" ? " in" : ""),
          of: pc.name,
          area: areaOf(pc.page, pc.w, pc.h),
          items: [],
          say: `${capitalise(does)} these, each by the letter it was marked with`,
          holes,
          rows: cut.map((m) => ({ ...markRow(pc, m, m.kind === "unset" ? "Size not set: ask before cutting" : "Cut-outs"), ...(m.kind === "oval" ? { what: `Oval ${m.w} × ${m.h}: ${holeText(ovalWidth(m))} at each end, then cut between` } : {}) })),
          marks: ms.map((q) => (({ letter: _, ...m }) => (mine.has(q) ? { ...q, heavy: true } : m))(q)),
          ...(cut.length ? figuresOf(pc, cut.map(spotOf)) : {}),
          ...placeOf(pc.page, pc.cell),
        };
      }, 300),
    );
  }
  // 5 to 8. Fitting, by surface: rail and trunking (backplate, then inside the door), what's screwed down, the door (plates
  // first, then what goes through them) and the sides, then what goes on the rails, a rail at a time, left to right.
  // `built`, where it gives rows, is a thing built up a piece at a time (a terminal strip, v0.9 E24): a step of its own,
  // titled by it, its rows its pieces, the thing heavy with no number of its own.
  const fit = (title: string, page: Page, things: GaItem[], fitted: Set<string>, rowOf: (it: GaItem) => PackRow, opts: { say?: string; placed?: boolean; built?: (it: GaItem) => { title: string; strip: StripStep[] }; /** What goes on after them, a line with no number. */ last?: { row: PackRow; items: PackItem[] } } = {}) => {
    const all = page.gaItems ?? [];
    // A door is fitted whole, from its own top left, whatever leaves it has; a plate or a side as its piece.
    const found = steel.find((s) => s.page === page);
    const pc = found?.kind === "door" ? undefined : found;
    const box = (it: GaItem) => {
      const [x, y] = pc ? pc.at(it.x, it.y) : [it.x, it.y];
      return { x, y, w: it.w, h: it.h };
    };
    const area = pc ? areaOf(page, pc.w, pc.h) : areaOf(page, gaSize(project, page).w, gaSize(project, page).h);
    // A door is fitted as a whole, by its surface's name, not a leaf's.
    const name = (found?.kind === "door" ? found.name.replace(/: (Leaf \d+|C\d+(:R\d+)?)$/, "") : found?.name) ?? (page.title || "Door");
    // Its heading says the piece too (v0.9 E239): *Screwed down on the backplate*, *On PAN1, on backplate C1: its ways*.
    const headed = (t: string): { head?: string } => {
      if (t.startsWith("The backplate: ") && /^Backplate ./.test(name)) return { head: t.replace("The backplate", name) };
      if (/^(The|Inside the|Wall|Backplate|Internal wall)\b/.test(t)) return {};
      const [first, ...rest] = t.split(": ");
      return { head: [pieceSaid(page, name, t.startsWith("On ") ? `${first},` : first!, " on"), ...rest].join(": ") };
    };
    // Its top's edge, as the layout's arrow has it (v0.9 E153).
    const sides = new Map(panSeats(project).map((s) => [s.it.id, s.seat.pole?.side] as const));
    const topOf = (it: GaItem): Pick<PackItem, "top"> => {
      if (it.kind !== "device") return {};
      // A strip's up is its field side (v0.9 E413, B), either way round on its rail (v0.9 E479).
      const ps = placedStripOf(it);
      if (ps) {
        const up = stripUp(ps.upright, !!ps.rs.turned);
        return up === "up" ? {} : { top: up };
      }
      return sides.get(it.id) === "left" ? { top: "right" } : it.upright ? { top: "left" } : {};
    };
    const light = (it: GaItem): PackItem => ({ id: it.id, kind: it.kind, ...box(it), ...upOf(it), heavy: false });
    const heavy = (it: GaItem, no?: number): PackItem => {
      const fixings = panFixings(project, it).map(([x, y]) => (pc ? pc.at(x, y) : ([x, y] as [number, number])));
      return { ...light(it), heavy: true, ...topOf(it), ...(no === undefined ? {} : { no }), ...(fixings.length ? { fixings } : {}) };
    };
    const before = all.filter((it) => fitted.has(it.id)).map(light);
    for (const it of things) fitted.add(it.id);
    if (opts.built) {
      // A strip built up piece by piece (v0.9 E73): its pages as `stripSteps` breaks them.
      for (const it of things) {
        const built = opts.built(it);
        built.strip.forEach((st, k) => out.push({ title: k ? `${built.title} (continued)` : built.title, ...headed(built.title), of: name, area, items: [...before, heavy(it)], rows: [], strip: st, ...placeOf(page) }));
      }
      return;
    }
    // In the order they go on, each by the number it was marked out with (v0.9 E937), or its place in the step.
    const rows = things.map((it, i): PackRow => ({ ...rowOf(it), no: fixNo.get(it.id) ?? i + 1, id: it.id, ...(opts.placed && pc ? placeSaid(pc, boxSpot(box(it))) : {}) }));
    const held = heldBy(rows);
    const entries = [...rows.map((row, i) => ({ row, items: [heavy(things[i]!, row.no)] })), ...(things.length && opts.last ? [{ row: opts.last.row, items: opts.last.items }] : [])];
    out.push(
      ...paged(entries, (these, from): PackPage => ({
        title: from ? `${title} (continued)` : title,
        ...headed(title),
        of: name,
        area,
        say: opts.say ?? `Fit these${held ? `, each with ${held.replace(",", "")}` : ""}${withLabels(these.map((q) => ({ id: q.row.id ?? "" })))}`,
        items: [...before, ...things.slice(0, from).map(light), ...these.flatMap((q) => q.items)],
        rows: these.map((q) => q.row),
        ...(held ? { held } : {}),
        // Its corners from the datum (v0.9 E111), as they were marked out: a check that nothing's set to a wrong mark.
        ...(opts.placed && pc ? figuresOf(pc, these.map((q) => boxSpot(q.items[0]!))) : {}),
        ...placeOf(page),
      })),
    );
  };
  // A device's label goes on with it (v0.9 E951, ruled 2 Jan 2027, 06:57: "is there a step for putting these labels on at the
  // same time that the equipment is mounted?"), so its page says so over its list and its row's one box is for both; only
  // the sign-off page said they go on before, but for a door's.
  const own = deviceLabels(project);
  const labels = new Set(own.map((l) => l.id));
  // Two each where the panel has one on the equipment as well (v0.9 E950).
  const twoLabels = labelsOnDevices(project);
  const withLabels = (things: readonly { id: string }[], where = "above") => (things.some((it) => labels.has(it.id)) ? `; each device with its label${twoLabels ? "s," : ""} ${where} it${twoLabels ? " and on it" : ""}` : "");
  const fittedOn = new Map<string, Set<string>>();
  const fittedSet = (page: Page) => fittedOn.get(page.id) ?? (fittedOn.set(page.id, new Set()), fittedOn.get(page.id)!);
  const layouts = project.pages.filter((p) => p.ga && p.ga.view !== "detail" && !(p.ga.view === "door-front" && doorOwner(project, p) !== p));
  const platesP = layouts.filter((p) => p.ga!.view === "backplate");
  const insideP = layouts.filter((p) => p.ga!.view === "door-back");
  const doorsP = layouts.filter((p) => p.ga!.view === "door-front");
  // The walls: the sides (v0.9 E88), the top, the bottom and the internal walls' faces (v0.9 E150): rail, trunking and
  // what's on it or screwed down, as a backplate's; then what goes through.
  const wallsP = layouts.filter((p) => isWallView(p.ga!.view)).sort((a, b) => Number(isSideView(b.ga!.view)) - Number(isSideView(a.ga!.view)));
  const goesThrough = (page: Page) => (it: GaItem) => it.kind === "device" && throughPage(project, page, it);
  // What holds each thing (v0.9 E166); a part's own holes aren't held on its device, nor a pan's (v0.9 E242).
  const fixedBy = (it: GaItem) => (it.kind === "assembly" ? "fixings to suit, through its own holes" : `${FIXING.many}, through its own holes`);
  const screwedOf = (page: Page) => (page.gaItems ?? []).filter((it) => screwedOn(project, page, it)).sort((a, b) => fixNo.get(a.id)! - fixNo.get(b.id)!);
  // Rail and trunking (v0.9 E242): one step a surface, all its pieces on one page, in the order they butt up to each other.
  // Each is laid on the line drawn for it: how it's drilled is the builder's.
  const runsOn = (page: Page) => {
    const things = (page.gaItems ?? []).filter(isRun).sort((a, b) => fixNo.get(a.id)! - fixNo.get(b.id)!);
    if (!things.length) return;
    const pc = steel.find((x) => x.page === page)!;
    const line = new Map(linesOf(project, pc).map((l) => [l.id, l] as const));
    const fitted = fittedSet(page);
    const item = (it: GaItem, more: Partial<PackItem> = {}): PackItem => ({ id: it.id, kind: it.kind, x: it.x, y: it.y, w: it.w, h: it.h, ...upOf(it), heavy: false, ...more });
    const light = (page.gaItems ?? []).filter((it) => fitted.has(it.id)).map((it) => item(it));
    const next = (page.gaItems ?? []).filter((it) => screwedOn(project, page, it) && !fitted.has(it.id)).map((it) => item(it, { next: it.kind === "earthbar" ? "" : gaItemName(project, it) }));
    out.push(
      ...paged(things, (these, from): PackPage => ({
        title: from ? "Rail and trunking (continued)" : "Rail and trunking",
        fitRuns: true,
        head: pieceSaid(page, pc.name, "Rail and trunking", " on"),
        of: pc.name,
        area: areaOf(page, pc.w, pc.h),
        say: "Fit these in order, each on its centre line with its ends at the ticks",
        // What's next dashed, the lengths on its next page with what's screwed down after them.
        items: [...light, ...things.slice(0, from).map((it) => item(it)), ...next, ...things.slice(from + these.length).map((it) => item(it, { next: "" })), ...these.map((it) => item(it, { heavy: true, no: fixNo.get(it.id)! }))],
        rows: these.map((it, k): PackRow => {
          const butts = buttsWords(runOf(it), things.slice(0, from + k).map(runOf), (id) => fixNo.get(id));
          return { no: fixNo.get(it.id)!, id: it.id, group: it.kind === "rail" ? "DIN rail" : "Trunking", what: runRow(it), size: `${whole(runsUp(it) ? it.h : it.w)} mm`, ...(butts ? { butts } : {}), ...placeSaid(pc, lineSpot(line.get(it.id)!)) };
        }),
        // How many and where, the builder's (v0.9 E342): *spread about evenly* on a backplate before, and a count a piece.
        notes: [`${capitalise(FIXING.many)}, through its own slots. Slots off centre or none: mark the middle of the piece at each end, and line those up.`],
        ...figuresOf(pc, these.map((it) => lineSpot(line.get(it.id)!))),
        ...placeOf(page),
      })),
    );
    for (const it of things) fitted.add(it.id);
  };
  // A surface at a time (v0.9 E949, ruled 2 Jan 2027, 06:52): its frame, then what's screwed down among it (v0.9 E251), on the
  // one page and initialled once, as it's the one picture and the same things in the same order; where both lists won't go
  // on a page they're a step each. (The frame on every surface, then what's screwed down on every one, before.)
  const frames = new Map<Page, PackPage>();
  for (const page of [...platesP, ...insideP, ...wallsP]) {
    const from = out.length;
    runsOn(page);
    const runs = out.slice(from);
    fit("Screwed down", page, screwedOf(page), fittedSet(page), (it) => ({ ...partOn(project, it), size: sizeOf(it), fixed: fixedBy(it) }), { placed: true });
    const down = out.slice(from + runs.length);
    const both = runs.length === 1 && down.length === 1 ? runsAndDown(runs[0]!, down[0]!) : undefined;
    if (both && goes(both)) out.splice(from, 2, both);
    if (out.length > from) frames.set(page, out.at(-1)!);
  }
  // Label plates and what goes through (v0.9 E905): a door, or any piece with either, fitted whole on one step, as it was
  // marked out and drilled: its label plates first (a backplate's and the door's inside's too, v0.9 E164), then what goes
  // through it in the order of its holes' letters, never by kind, which would jump about it (ruled 1 Jan 2027, 07:58).
  const labelled = new Set(own.filter((l) => l.back).map((l) => l.id));
  const pieceOrder = [...platesP, ...insideP, ...doorsP, ...wallsP];
  for (const pc of [...steel].sort((a, b) => pieceOrder.indexOf(a.page) - pieceOrder.indexOf(b.page))) {
    const { page } = pc;
    const own = (page.gaItems ?? []).filter((it) => pc.holds(it));
    const plates = own.filter((it) => it.kind === "label").sort((a, b) => (a.plateNo ?? 0) - (b.plateNo ?? 0));
    const through = own.filter(pc.kind === "door" ? (it) => it.kind === "device" : pc.kind === "plate" ? (it) => !!bareCutout(project, it) : goesThrough(page)).sort(byPlace);
    if (!plates.length && !through.length) continue;
    const mark = new Map(marks.get(pc)!.filter((m) => m.id && letters.has(m)).map((m) => [m.id!, { ...m, letter: letters.get(m)! }] as const));
    const box = (it: GaItem) => (([x, y]) => ({ x, y, w: it.w, h: it.h }))(pc.at(it.x, it.y));
    const inside = pc.kind === "inside";
    // Each where it is from the datum, as its hole was marked out, a check on the hole it's put in (ruled 1 Jan 2027, 20:09:
    // "might as well give it to everything -- sort of like a sanity check"); a label plate by its edges (v0.9 E935), which
    // one that's stuck on goes by. (Its nearest corner alone before: "It only gives me one thing … what does that mean?")
    const spot = (it: GaItem): Spot => (mark.has(it.id) ? spotOf(mark.get(it.id)!) : boxSpot(box(it)));
    const where = (it: GaItem) => (mark.has(it.id) ? markSaid(pc, mark.get(it.id)!) : placeSaid(pc, spot(it)));
    // What holds the most of its plates, once over them, and by the line of any other, as what's screwed down is (E907).
    const fixing = (it: GaItem) => plateFixingWords(plateHoles(it, inside)).replace(/^Adhesive:.*/, "adhesive");
    const held = heldBy(plates.map((it) => ({ fixed: fixing(it) })));
    const plateRows = plates.map((it): PackRow => ({ mark: plateTag(it), id: it.id, group: `Label plates: ${held === "adhesive" ? "each stuck on, to its edges" : `each with ${held}`}`, what: `${sizeOf(it)} mm`, note: oneLine(resolveFields(it.text ?? "", project)), flat: true, fixed: fixing(it), ...where(it) }));
    const rank = (it: GaItem) => MARK_ORDER.get(mark.get(it.id)?.letter ?? "") ?? Infinity;
    const singly = [...through].sort((a, b) => rank(a) - rank(b)).map((it): PackRow => {
      const bare = bareSaid(project, page, it);
      const { what, words, tag, colour } = bare ? { what: bare.what, tag: "", colour: undefined, words: saidIn(bare.what, nameOf(project, it)) || nameOf(project, it) === it.kind ? "" : nameOf(project, it) } : saidOf(project, it, true);
      // One with a legend plate of its own fixed by holes says that plate's fixings too (v0.9 E165).
      const legend = it.legendPlate?.fixing ? legendPlateOf(project, page, it)?.holes : undefined;
      return { mark: mark.get(it.id)?.letter ?? "", id: it.id, what: `${what}${legend?.at.length ? `, its legend plate by ${plateFixingWords(legend)}` : ""}`, ...(colour ? { colour } : {}), ...(tag ? { tag } : {}), ...(words ? { note: words } : {}), ...where(it) };
    });
    // What's alike goes in together (v0.9 E948, ruled 2 Jan 2027, 06:46: "you pick up the same type things at the same time"),
    // under what it is and how many, in the order of their holes' letters; what there's one of first, under *One of each*.
    const kinds = new Map<string, PackRow[]>();
    for (const r of singly) kinds.set(`${r.what}|${r.colour ?? ""}`, [...(kinds.get(`${r.what}|${r.colour ?? ""}`) ?? []), r]);
    const ones = [...kinds.values()].filter((q) => q.length === 1).flat();
    const partRows: PackRow[] = [
      ...ones.map((r) => ({ ...r, group: ones.length < singly.length ? "One of each" : "Parts" })),
      ...[...kinds.values()].filter((q) => q.length > 1).flatMap((q) => q.map((r) => ({ ...r, alike: true as const }))),
    ];
    const byId = new Map(own.map((it) => [it.id, it] as const));
    const rowsAll = [...plateRows, ...partRows];
    const fitted = fittedSet(page);
    const pageOf = (these: PackRow[], from: number): PackPage => {
      const at = new Map(rowsAll.map((r, i) => [r.id!, i] as const));
      const ids = new Set(these.map((r) => r.id!));
      const has = (rows: PackRow[]) => rows.some((r) => ids.has(r.id!));
      return {
        title: from ? "Fit (continued)" : "Fit",
        head: pieceSaid(page, pc.name, "Fit"),
        of: pc.name,
        area: areaOf(page, pc.w, pc.h),
        say: !has(partRows) ? "Fit these" : `${has(plateRows) ? "Fit these: the label plates first, then each part" : "Fit these, each"} in the hole with its letter${these.some((r) => labelled.has(r.id!)) ? ", its label inside the door above it" : ""}`,
        items: [
          ...own.filter((it) => fitted.has(it.id) && !at.has(it.id)).map((it): PackItem => ({ id: it.id, kind: it.kind, ...box(it), ...upOf(it), heavy: false })),
          ...rowsAll.map((r): PackItem => {
            const it = byId.get(r.id!)!;
            const b = box(it);
            const base = { id: it.id, kind: it.kind, ...b };
            // On the page before, or on the next.
            if (!ids.has(it.id)) return { ...base, heavy: false, ...(at.get(it.id)! >= from ? { next: "" } : {}) };
            // A cut-out with nothing in it, as it's cut.
            const c = it.kind === "label" ? null : bareCutout(project, it);
            if (c) return { ...base, kind: "cutout", heavy: true, mark: r.mark!, ...("d" in c ? { d: c.d } : { x: b.x + b.w / 2 - c.w / 2, y: b.y + b.h / 2 - c.h / 2, w: c.w, h: c.h, ...(c.oval ? { oval: true as const } : {}) }) };
            const hs = it.kind === "label" ? plateHoles(it, inside) : undefined;
            const symbol = it.part ? undefined : locatedById(project, it.refs?.[0] ?? "")?.el.symbol;
            const look = r.colour ? ("lamp" as const) : symbol === "pushbutton" ? ("button" as const) : symbol === "selector" ? ("selector" as const) : undefined;
            return { ...base, heavy: true, ...(r.mark ? { mark: r.mark } : {}), ...(look ? { look } : {}), ...(r.colour ? { colour: r.colour } : {}), ...(hs?.at.length ? { holes: hs.at.map(([x, y]): [number, number, number] => [b.x + x, b.y + y, hs.d]) } : hs ? { stuck: true as const } : {}) };
          }),
        ],
        rows: these,
        ...(held ? { held } : {}),
        ...figuresOf(pc, these.map((r) => spot(byId.get(r.id!)!))),
        ...placeOf(page, pc.cell),
      };
    };
    // Where that's more than a page anyway, its plates are on theirs and what goes through them starts the next, if that
    // takes no more pages.
    const whole = paged(rowsAll, pageOf);
    for (const it of [...plates, ...through]) fitted.add(it.id);
    // Label plates alone are the last of what goes on with its rail, its trunking and what's screwed down, where that page
    // has room for them (v0.9 E964: a step of their own before, the piece drawn again for them).
    const frame = partRows.length ? undefined : frames.get(page);
    const joined = frame?.of === pc.name && whole.length === 1 ? withPlates(frame, whole[0]!) : undefined;
    if (joined && goes(joined)) {
      out.splice(out.indexOf(frame!), 1, joined);
      continue;
    }
    const apart = whole.length > 1 && plateRows.length && partRows.length ? [...paged(plateRows, pageOf), ...paged(partRows, (these, from) => pageOf(these, plateRows.length + from))] : whole;
    out.push(...(apart.length > whole.length ? whole : apart));
  }
  for (const page of [...platesP, ...insideP, ...wallsP]) {
    const all = page.gaItems ?? [];
    const rails = all.filter((it) => it.kind === "rail").sort(byPlace);
    const devices = all.filter((it) => it.kind === "device" && !doorDevicePart(project, it) && !screwedOn(project, page, it) && !it.stands && !(wallsP.includes(page) && goesThrough(page)(it)));
    // A pan assembly, screwed down already: its ways' parts and its incomer, in one step each (v0.9 E153).
    for (const asm of all.filter((it) => it.kind === "assembly").sort(byPlace)) {
      const on = panSeats(project).filter((s) => s.page.id === page.id && s.seat.asm.id === asm.id);
      const at = new Map(on.map((s) => [s.it.id, s.seat] as const));
      const onWays = on.filter((s) => s.seat.pole).map((s) => s.it).sort((a, b) => at.get(a.id)!.pole!.way - at.get(b.id)!.pole!.way || at.get(a.id)!.pole!.line - at.get(b.id)!.pole!.line);
      const spec = panOf(project, asm);
      const place = (it: GaItem) => {
        const q = at.get(it.id)!;
        return spec.poles === 1 ? `way ${q.pole!.way}` : wayName(spec, q.pole!.way, q.pole!.line, q.rows!);
      };
      fit(`On ${panName(asm)}: its incomer`, page, on.filter((s) => s.seat.slot).map((s) => s.it), fittedSet(page), (it) => ({ ...partOn(project, it, spec.incomer === "block" ? "in the incomer's place, screwed to the pan" : "in the incomer's place"), size: sizeOf(it) }));
      // Its way covers last, one on each pole with nothing on it (v0.9 E284): on the inventory, and fitted in no step, till
      // v0.9 E912.
      const free = panFreePoles(project, asm);
      const parts = panParts(spec, asm.w, asm.h);
      const pc = steel.find((s) => s.page === page);
      const covers = free.map((p): PackItem => {
        const c = wayCoverBox(parts, p);
        const [x, y] = pc ? pc.at(asm.x + c.x, asm.y + c.y) : [asm.x + c.x, asm.y + c.y];
        return { id: `cover:${asm.id}:${p.way}:${p.line}`, kind: "waycover", x, y, w: c.w, h: c.h, heavy: true };
      });
      fit(`On ${panName(asm)}: its ways`, page, onWays, fittedSet(page), (it) => ({ ...partOn(project, it, place(it)), size: sizeOf(it) }), {
        ...(free.length ? { last: { row: { what: `${free.length} × Way cover`, note: "one on each pole left empty, yellow on the picture", covers: true as const }, items: covers } } : {}),
      });
    }
    const stripsHere = placedStrips(project, page);
    for (const r of rails) {
      const onIt = (d: GaItem) => {
        const under = overRail(page, d) ?? (d.upright ? uprightRailUnder(page, d) : railUnder(page, d));
        return under?.id === r.id;
      };
      // Its terminal strips (v0.9 E397), each a piece of the rail's fitting as a part on it is.
      const virtual = new Map<string, PlacedStrip>();
      const stripItems = stripsHere
        .filter((q) => q.rail.id === r.id)
        .map((q) => {
          const it = stripItem(q);
          virtual.set(it.id, q);
          return it;
        });
      const parts = [...devices.filter(onIt), ...stripItems].sort((a, b) => (r.upright ? a.y - b.y : a.x - b.x));
      if (!parts.length) continue;
      const startOf = (a: GaItem) => (r.upright ? a.y : a.x);
      const endOf = (a: GaItem) => (r.upright ? a.y + a.h : a.x + a.w);
      const touching = (it: GaItem) => {
        const i = parts.indexOf(it);
        return i > 0 && startOf(it) - endOf(parts[i - 1]!) < 0.5;
      };
      // Each says how far along it starts, from the one end (v0.9 E238), but where it touches the last.
      // The rail as the layout numbers it (v0.9 E390: its sheet's rails, top to bottom), its cut piece beside it where
      // the two differ, so it's found in the cut list too. It named the cut piece alone.
      const railNo = railNumber(page, r);
      const piece = fixNo.get(r.id);
      const railName = `On rail ${railNo}${piece !== undefined && piece !== railNo ? `, cut piece ${piece}` : ""}`;
      // A terminal strip's own pages are about the strip, so its rail is named as the layout has it, alone.
      const railOnly = `On rail ${railNo}`;
      const fitted = fittedSet(page);
      const pc = steel.find((x) => x.page === page);
      const name = pc?.name ?? page.title;
      const size = pc ? { w: pc.w, h: pc.h } : gaSize(project, page);
      const mid = r.upright ? r.x + r.w / 2 : r.y + r.h / 2;
      const stripOf = (it: GaItem) => virtual.get(it.id)?.rs.strip ?? null;
      const drawn = parts.map((it, i): PackRailPart => ({
        id: it.id,
        no: i + 1,
        at: startOf(it) - startOf(r),
        w: endOf(it) - startOf(it),
        // Above the rail as it's drawn lying across the page: an upright one is turned so its top is at the left.
        up: r.upright ? it.x + it.w - mid : mid - it.y,
        h: r.upright ? it.w : it.h,
        // Its label as it's printed; one that has none is drawn with none (v0.9 E951).
        tag: stripOf(it) ?? (labels.has(it.id) ? nameOf(project, it).split(" · ")[0]! : ""),
        ...(stripOf(it) ? { strip: true as const } : {}),
        ...(touching(it) ? {} : { from: whole(startOf(it) - startOf(r)) }),
        here: false,
      }));
      // One list in order along it, whatever each is beside (v0.9 E907): what it is, its tag and what it's for.
      const rowOf = (it: GaItem, k = 1): PackRow => {
        const q = drawn[parts.indexOf(it)]!;
        const strip = stripOf(it);
        const { what, words, tag, colour } = strip ? { what: "Terminal strip", words: "built next, on its own page", tag: strip, colour: undefined } : saidOf(project, it);
        // From edge to edge, as anything is (v0.9 E935); the first on a page says so, touching the one before it or not.
        return { no: q.no, id: it.id, what, ...(colour ? { colour } : {}), size: sizeOf(it), ...(tag ? { tag } : {}), ...(words ? { note: words } : {}), along: k && q.from === undefined ? "touching the last" : `${whole(q.at)} to ${whole(q.at + q.w)}` };
      };
      const rail: PackRail = { id: r.id, long: r.upright ? r.h : r.w, up: !!r.upright, parts: drawn };
      // Its devices' labels once everything's on it (v0.9 E951, ruled 2 Jan 2027, 06:59: "after the entire rail has been
      // mounted? just in case anything slides"): the last row of its last page, or its last strip's last line.
      const toLabel = parts.filter((it) => labels.has(it.id)).length;
      const beside = r.upright ? "beside" : "above";
      const labelRail = !toLabel ? undefined : twoLabels ? `Then label the rail: ${toLabel === 1 ? `1 device, ${beside} it` : `${toLabel} devices, ${beside} each`} and on it` : `Then label the rail: ${toLabel}, ${toLabel === 1 ? "" : "each "}${beside} its device`;
      const box = (it: GaItem) => ({ id: it.id, kind: it.kind, x: it.x, y: it.y, w: it.w, h: it.h, ...upOf(it) });
      // A run of parts along it, and the strip it stops at: a step, on a page or more.
      const runOnRail = (run: GaItem[], title: string, strip?: GaItem) => {
        const listed = strip ? [...run, strip] : run;
        const say = r.upright ? "Fit these, top to bottom" : "Fit these, left to right";
        const then = strip ? undefined : labelRail;
        // Its picture goes down the page where that gets its table on fewer, as far as its figures have room under it.
        const tries = [0, 6, 12, 18, 24].filter((down) => !down || down <= railRoom(rail)).map((down) => {
          const pages: GaItem[][] = [];
          for (let from = 0; from < listed.length; from += pages.at(-1)!.length) pages.push(listed.slice(from, from + railTables({ say, rail, rows: listed.slice(from).map(rowOf), then }, down).rows));
          return { down, pages };
        });
        const best = tries.find((q) => q.pages.length === Math.min(...tries.map((t) => t.pages.length)))!;
        best.pages.forEach((on, i) => {
          const nos = on.map((it) => parts.indexOf(it) + 1);
          const mine = drawn.map((q): PackRailPart => ({ ...q, here: nos.includes(q.no), ...(q.no === nos[0] ? { from: whole(q.at) } : {}), ...(q.no > nos.at(-1)! ? { later: true } : {}) }));
          const fresh = on.filter((it) => it !== strip);
          out.push({
            title: i ? `${title} (continued)` : title,
            head: pieceSaid(page, name, `${title},`, " on"),
            of: name,
            area: areaOf(page, size.w, size.h),
            say,
            items: [...all.filter((it) => fitted.has(it.id)).map((it): PackItem => ({ ...box(it), heavy: false })), ...fresh.map((it): PackItem => ({ ...box(it), heavy: true, no: parts.indexOf(it) + 1 }))],
            rows: on.map(rowOf),
            ...(then && i === best.pages.length - 1 ? { then } : {}),
            rail: { ...rail, parts: mine, ...(twoLabels ? { onIt: true as const } : {}), ...(best.down ? { down: best.down } : {}), ...(then && i === best.pages.length - 1 ? { labelled: true as const } : {}) },
            ...placeOf(page),
          });
          for (const it of fresh) fitted.add(it.id);
        });
      };
      // Built left to right (ruled 1 Jan 2027, 19:49: "stopping placing relays mid way to start placing a terminal strip"):
      // up to a strip, then the strip, on its own pages piece by piece (v0.9 E73), then on from it, so there's no gap to
      // measure and leave, and always open rail to its right. All its parts were one list before, the strips after it.
      let run: GaItem[] = [];
      let title = railName;
      for (const it of parts) {
        const strip = stripOf(it);
        if (!strip) {
          run.push(it);
          continue;
        }
        if (run.length) runOnRail(run, title, it);
        fit(railOnly, page, [it], fitted, (q) => ({ what: nameOf(project, q) }), { built: () => ({ title: `${railOnly}: terminal strip ${strip}`, strip: stripSteps(project, virtual.get(it.id)!, labelRail && it === parts.at(-1) ? { rail: r.id, part: labelRail } : undefined) }) });
        // Its cut piece is said on the rail's first page that isn't a strip's (v0.9 E390).
        title = `${run.length || title !== railName ? railOnly : railName}, after ${strip}`;
        run = [];
      }
      if (run.length) runOnRail(run, title);
    }
  }
  // Last to be fitted, what only stands (v0.9 E196, E226): on a generic part, which was screwed down with the rest.
  for (const page of platesP)
    for (const s of (page.gaItems ?? []).filter((it) => standingOn(page, it).length).sort(byPlace))
      fit(`On ${nameOf(project, s)}: what stands on it`, page, standingOn(page, s), fittedSet(page), (it) => ({ ...partOn(project, it, `stands on ${nameOf(project, s)}, not fixed`), size: sizeOf(it) }));
  // On a mounting frame (v0.9 E267), a side or the top at a time, before it's put together: a door switch, a light or a
  // generic part fixed to the frame's own holes, at the nearest hole to its figure. Nothing's marked or drilled for it,
  // and its fixings are the frame's, not counted with the rest.
  for (const page of wallsP) {
    const on = (page.gaItems ?? []).flatMap((it) => {
      const at = onFrame(project, page, it);
      return at ? [{ it, at }] : [];
    });
    if (!on.length) continue;
    on.sort((a, b) => byPlace(a.it, b.it));
    const size = gaSize(project, page);
    const where = `The ${{ "side-right": "right side", "side-left": "left side", top: "top" }[page.ga!.view as string] ?? "side"}`;
    out.push({
      title: "On the frame",
      head: `On the frame: ${where.toLowerCase()}`,
      of: where,
      area: areaOf(page, size.w, size.h),
      say: "Fit each to the frame's own holes, at the nearest hole to its figure",
      items: [
        ...frameMembers(project, page).map((m, i): PackItem => ({ id: `frame:${page.id}:${i}`, kind: "frame", x: m.x, y: m.y, w: m.w, h: m.h, heavy: false })),
        ...on.map(({ it }, i): PackItem => ({ id: it.id, kind: it.kind, x: it.x, y: it.y, w: it.w, h: it.h, heavy: true, no: i + 1 })),
      ],
      rows: on.map(({ it, at }, i): PackRow => ({ no: i + 1, ...partOn(project, it, `${capitalise(frameSaid(at))}, nearest hole`), size: sizeOf(it), fixed: "the frame's own fixings" })),
      held: "the frame's own fixings",
      ...placeOf(page),
    });
  }
  // Then the panel's put together and its metalwork earthed (v0.9 E254).
  if (steel.some((x) => x.kind === "plate" || x.kind === "door")) {
    togetherPages(togetherList(project, steel)).forEach((lines, i) => out.push({ title: i ? "Put together (continued)" : "Put together", of: "", area: null, items: [], rows: [], say: "Everything is on the plate and the door: put the panel together and bond its metalwork", together: { lines, ...(i ? {} : { picture: bondPicture(project) }) } }));
    // And last, what verifies it was all done, and who built and checked it (v0.9 E256).
    for (const [i, finish] of finishPages(project).entries()) out.push({ title: i ? "Finish and sign off (continued)" : "Finish and sign off", of: "", area: null, items: [], rows: [], say: "Tick to verify that each was completed during the build", finish });
  }
  return out;
}
