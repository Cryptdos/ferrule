/**
 * *Suggest* for the points picked alone (30 Dec 2026, 11:43): each the next free channel that takes it, as the whole
 * panel's *Suggest* would have it, straight on, one undo. The whole panel's stays in Controller.
 */
import { acceptSuggestion, suggestAllocation, suggestAnswersOf } from "../core/design";
import { plantLabel } from "../core/ops";
import { channelText } from "../core/channeltext";
import type { Editor } from "./editor.svelte";

export function suggestHere(editor: Editor, which: { plant: string; point?: string }[]): void {
  if (!editor.project.controllers?.length) return editor.flash("No controller yet: its channels come from its modules");
  const only = new Set(which.filter((x) => x.point).map((x) => `${x.plant}:${x.point}`));
  const lines = suggestAllocation(editor.project, suggestAnswersOf(editor.project), only);
  const got = lines.filter((l) => l.channel);
  if (!lines.length) return editor.flash(only.size > 1 ? "Every one of them that needs a channel has one" : "It has its channel, or needs none");
  if (!got.length) return editor.flash("No free channel takes it and leaves the spare wanted: pick one from its list, or add a module in Controller");
  if (!editor.apply((p) => void acceptSuggestion(p, got))) return;
  const one = got.length === 1 && lines.length === 1 ? editor.project.plant.find((p) => p.id === got[0]!.plant) : undefined;
  const q = one?.points?.find((x) => x.name === got[0]!.point);
  editor.flash(one && q ? `${plantLabel(one)}'s ${q.name} is on ${channelText(editor.project, q)}` : got.length === lines.length ? `${got.length} points on their channels` : `${got.length} of ${lines.length} on a channel: nothing free takes the rest`);
}
