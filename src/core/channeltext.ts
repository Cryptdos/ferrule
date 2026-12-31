/** A point's channel as it's written, *A16-7 DO1*: said and read. */
import { mightTake, moduleLabel, pointOnChannel } from "./design";
import { plantLabel, type IoPoint, type Project } from "./model";

/** A point's channel as written: its module's tag and the channel's name, *A16-7 DO1* (v0.9 E423). */
export function channelText(project: Project, q: IoPoint | undefined): string {
  if (!q?.channel) return "";
  const m = project.plant.find((p) => p.id === q.channel!.module);
  return m ? `${moduleLabel(project, m)} ${q.channel.point}` : "";
}
/**
 * A channel as written (*A16-7 DO1*), for a point of `type`: the module and channel it names, or why it isn't taken
 * (none of that name, one that can't take it, one taken by another); the point's own channel is its own.
 */
export function channelFor(project: Project, text: string, type: string | undefined, self?: { tag: string; point: string }): { ref?: { module: string; point: string }; why?: string } {
  const m = /^(.*\S)\s+(\S+)$/.exec(text.trim());
  if (!m) return { why: `${text}: a channel is its module's tag and the channel, A16-7 DO1` };
  const mod = project.plant.find((p) => p.module && (plantLabel(p) === m[1] || moduleLabel(project, p) === m[1]));
  const ch = mod?.points?.find((q) => q.name.toLowerCase() === m[2]!.toLowerCase());
  if (!mod || !ch) return { why: `${text}: no such channel here, taken with no channel` };
  if (type && !mightTake(project, mod, ch).includes(type as "DI")) return { why: `${text} can't take a ${type}, taken with no channel` };
  const on = pointOnChannel(project, { module: mod.id, point: ch.name });
  if (on && !(self && on.plant.tag === self.tag && on.point.name === self.point)) return { why: `${text} has ${on.plant.tag} ${on.point.name} on it, taken with no channel` };
  return { ref: { module: mod.id, point: ch.name } };
}
