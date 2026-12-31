/**
 * A review's rows (v0.9 E422, N1's board 4, ruled 23 Dec 2026, 18:26 to 18:53): what a sheet or a paste would do, shown
 * against the project before any of it goes in, each row an *Add*, a *Change*, a *Rename*, the *Same*, a *Problem*, or
 * what's in the project and *Not in the file*. Each is *Take*, *Keep* or *Skip*, set to start by its kind (adds, changes
 * and renames taken, problems skipped, what's not in the file kept). What each row holds is its sheet's own
 * (`gridsheet.ts`, `netsheet.ts`); what's taken goes in as one undo (the caller's).
 */

/** What a points list's row can say, by the grid's own columns. */
export type RCol = "system" | "tag" | "description" | "mark" | "power" | "point" | "type" | "signal" | "terminals" | "channel" | "network" | "device";

/** A row as read, before it's reviewed: its line in the file (or the paste), and each field's text. */
export interface RawRow {
  line: number;
  cells: Partial<Record<RCol, string>>;
}

export type RowKind = "add" | "change" | "rename" | "same" | "problem" | "gone";
export type Decision = "take" | "keep" | "skip";
export const KIND_WORDS: Record<RowKind, string> = { add: "Add", change: "Change", rename: "Rename", same: "Same", problem: "Problem", gone: "Not in the file" };
/** What each kind is set to to start (18:53): adds, changes and renames taken, problems skipped, what's not in the file kept. */
export const START: Record<RowKind, Decision> = { add: "take", change: "take", rename: "take", same: "skip", problem: "skip", gone: "keep" };

/** Each row's decision: its own where it's set, else its kind's to start (`start` overriding `START`). */
export function decisionOf(r: { id: string; kind: RowKind }, decided: Record<string, Decision>, start: Partial<Record<RowKind, Decision>> = {}): Decision {
  const d = decided[r.id] ?? start[r.kind] ?? START[r.kind];
  // A problem can't be taken, nor the same row changed.
  if (r.kind === "problem" && d === "take") return "skip";
  if (r.kind === "same" && d === "take") return "keep";
  return d;
}

/** The foot's words (18:53): *Takes 38 adds, 6 changes and 1 rename · keeps 3 not in the file · skips 2 problems · one undo*. */
export function reviewSummary<R extends { id: string; kind: RowKind }>(rows: R[], decide: (r: R) => Decision): { said: string; taking: number } {
  const n = (k: RowKind, d: Decision) => rows.filter((r) => r.kind === k && decide(r) === d).length;
  const plural = (x: number, one: string, many = `${one}s`) => `${x} ${x === 1 ? one : many}`;
  const took = [n("add", "take") && plural(n("add", "take"), "add"), n("change", "take") && plural(n("change", "take"), "change"), n("rename", "take") && plural(n("rename", "take"), "rename"), n("gone", "take") && `${n("gone", "take")} taken out`].filter(Boolean) as string[];
  const taking = rows.filter((r) => decide(r) === "take").length;
  const parts = [took.length ? `Takes ${took.length > 1 ? `${took.slice(0, -1).join(", ")} and ${took[took.length - 1]}` : took[0]}` : "Takes nothing"];
  const kept = n("gone", "keep") + n("gone", "skip");
  if (kept) parts.push(`keeps ${kept} not in the file`);
  const skipped = rows.filter((r) => r.kind !== "gone" && r.kind !== "same" && decide(r) !== "take").length;
  if (skipped) parts.push(`skips ${plural(skipped, rows.filter((r) => r.kind !== "gone" && r.kind !== "same" && decide(r) !== "take").every((r) => r.kind === "problem") ? "problem" : "row")}`);
  return { said: `${parts.join(" · ")} · one undo`, taking };
}
