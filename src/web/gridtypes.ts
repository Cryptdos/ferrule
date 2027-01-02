/** What a grid is given (`DataGrid.svelte`): its cells, rows, groups and columns, a cell's choices, and what's picked. */
import type { HeldFields } from "../core/valuefields";
/** A cell as a grid draws it (v0.9 E419's, the one grid: §2a). */
export interface GCell {
  text: string;
  /**
   * The several things it holds, one by one, in a column that holds several (v0.9 E917), a supply's line as a chip in its
   * colour; `text` is them on one line, a comma between, as it's copied, sorted, filtered and found by.
   */
  several?: (string | { text: string; fill: string; ink: string })[];
  /** Repeated from the row above's thing (a plant's tag on its later rows): grey. */
  grey?: boolean;
  /** Bold (a plant's tag on its first row). */
  strong?: boolean;
  /** How far in its words are, for what's under what (E792), while the rows are in their own order. */
  depth?: number;
  /** What stands in for a value it hasn't got, faint: where a thing with no tag is (the Table's *Tag*, v0.9 E466). */
  faint?: boolean;
  /** A value kept as typed that isn't right, with what's meant (*Use it*). */
  wrong?: { says: string; meant?: string; meantWord?: string };
  /** An IO type's badge in its colour. */
  badge?: string;
  /** A chip: E420's *~ drawing* or *Design only* (dashed). */
  chip?: { text: string; dashed?: boolean; title?: string; /** Its colour, as a description's letter has: *teaches*, *inferred*, *toset*. */ kind?: string; /** A colour of its own, a supply's (E774), and its words' on it. */ fill?: string; ink?: string };
  /** A colour's swatch before its words: a wire's IEC code (a schedule's *Colour*, v0.9 E424), or the colour as CSS (a terminal's body). */
  swatch?: string;
  title?: string;
  /** What its editor starts with where its words aren't its value (*none yet*, *as its label*: empty, v0.9 E477). */
  editValue?: string;
  /** A ↗ after its words that goes to its row's thing (the Table's, v0.9 E477), with this on hover; `ongo` goes. */
  go?: string;
  /**
   * It doesn't apply to its row (v0.9 E503): hatched, never picked by a click or a drag across it, skipped by a paste
   * and a fill; its hover says so.
   */
  dead?: boolean;
  /** A + in the cell, on hover and where it's picked, that adds another like it; its hover's words. `onplus` adds. */
  plus?: string;
  /** What stands in it while it's empty, faint and never copied: *<system>*. */
  ghost?: string;
  /** An empty cell's own act, as a link (*Place*): `onact` does it; never copied. */
  act?: { text: string; title: string };
  /** One letter before its words, what it is (a description's *I*, inferred), pressed: `onpill`. */
  pill?: { text: string; kind: string; title: string };
  /** What it still needs, a dot in its corner: amber to set, red an error, a ring for later. */
  dot?: { level: "todo" | "later" | "differs" | "warning" | "error"; title: string };
  /** Why it isn't changed here, and the ways on: shown under it when it's tried (a device's plant's, 30 Dec 2026, 12:37). */
  lock?: { says: string; acts: { label: string; title?: string; run: () => void }[] };
  /** A fixed tag or wire number (v0.9 E507): a small flag before its words, drawn as the app's marks are. */
  fixed?: boolean;
  /**
   * A tick box (v0.9 E537), ticked or not, its `text` *Yes* or *No* (copied, sorted and filtered so): a click on its box, or Space or
   * Enter with its cell picked, sets it to the other through `oncommit` (several picked in its column, `oncommitmany`).
   * Typing doesn't edit it.
   */
  tick?: boolean;
  /**
   * A value made of several (v0.9 E568): what it's made of, its fields and how they make its words (`text`, shown
   * joined), and how it's saved. The grid opens its *Values* window for it on a double-click, Enter or F2, and on a key
   * typed, that key in its first box; cells pasted into it fill its fields in order, anything else refused, saying
   * why; it's never typed in as words, nor cleared. Copied, it's its words, flat (07:25).
   */
  fields?: HeldFields;
}
/** A row: its cells by column, its number, Check's mark at its end; a set's row folds open (v0.9 E420). */
export interface GRow {
  id: string;
  n?: number;
  /** What its number column says in place of where it is in the grid: a block's number, *8.1* (E774). */
  label?: string;
  cells: Record<string, GCell>;
  /** `dot`: the little dot E468 puts by a setting Check warns of, in place of a count (Parts' grid, v0.9 E473). */
  mark?: { level: "error" | "warning"; n: number; title: string; dot?: boolean };
  fold?: { open: boolean };
  /** One of a set's rows, under its set's. */
  indent?: boolean;
  /** What the rows after it are on (a network, E792): shaded across. */
  band?: boolean;
  /** What it's one of several rows of, by id: a supply's conductors, a plant's points. With one picked, the rest are tinted (E885). */
  of?: string;
}
/** What the row picked shares with others in sight (E885): nothing where it's the only one of its. */
export const kinOf = (rows: readonly GRow[], picked: GRow | undefined): string | undefined => (picked?.of && rows.some((r) => r.of === picked.of && r.id !== picked.id) ? picked.of : undefined);
/** A group under its heading (or none, not grouped), and the empty row at its foot. */
export interface GGroup {
  key: string;
  head?: { label: string; sub: string; right?: { text: string; level: "warning" | "error" }; /** More of what it is, on hover. */ title?: string };
  folded?: boolean;
  rows: GRow[];
  /** The empty row at its foot (v0.9 E419): its words, and the columns it takes, each with what it's for. */
  empty?: { hint: string; cols: Record<string, string>; /** What stands in each cell of it, in place of `hint`: *<tag>*. */ ghost?: Record<string, string> };
}
export interface GCol {
  key: string;
  label: string;
  w: number;
  /** What it's never fitted narrower than, for what may yet be put in it (*COMMS*, *BACnet MS/TP*). */
  least?: number;
  /**
   * It has the room the others leave (E871), down to its `least`, so the grid fits its window: a revision's description; one
   * that's read and never typed in, no more of it than its `words` want (E868). One set by hand stays.
   */
  gives?: true | "words";
  /** Its heading on two lines, for a narrow column with a long name, a tick's (E868). */
  wrap?: true;
  /** A drop-down column (Parts' *Device*, v0.9 E473, mock-up 09): each cell it can be set in shows its ▾. */
  drop?: boolean;
  /** A date: its cells have the calendar at their right (E776's), and are typed in as any. */
  date?: boolean;
  /** Its device sets it (E765, ruled 30 Dec 2026, 16:04): the column's a shade lighter. */
  device?: boolean;
  /** Its cells are drawn by its owner (`custom`): a strip's jumpers, as lanes (E774). */
  custom?: boolean;
  /**
   * Its cells can hold several things (v0.9 E917, ruled 1 Jan 2027, 09:47 and 09:52): while it's too narrow for them on one
   * line they run onto the next, never broken inside one, and the row's as tall as they take; dragged wide enough, they're
   * on one line and the row's one line high again. It starts as wide as the widest one of them.
   */
  several?: true;
  /** Its cells' words take short codes: a `{` typed in one offers them (v0.9 E954). */
  codes?: true;
}
export interface GChoices {
  head?: string;
  /** Only what's listed is right: the first match is lit as it's typed, for Enter to take. */
  strict?: boolean;
  /** `group`: the heading it's under, for a list in its parts (a protocol's *LAN*, *Bus*). */
  list: { text: string; says?: string; group?: string; /** An IO type's colour (12:57). */ tone?: string; /** A colour's own (E784), as a cell's. */ swatch?: string }[];
  /** An item at the drop-down's foot (*Set up its terminals…*). */
  extra?: { text: string; says?: string; run: () => void; /** Another way on, over it in the cell's right-click menu. */ also?: { text: string; says?: string; run: () => void } };
}
/** What's picked, for a copy: its rows (never a heading or an empty row) and its columns. */
export interface GPick {
  rows: { row: GRow; group: GGroup }[];
  cols: string[];
}
