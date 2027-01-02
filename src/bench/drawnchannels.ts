/**
 * Each point of an example's that its drawing takes to a channel and that isn't on it, put there (v0.9 E890), as *Put them
 * there* in Controller puts them: by a relay, or by as many as there are (v0.9 E927), *Via relay*. They were all *Panel only*,
 * as they were typed before the wiring was read for them.
 */
import { withElementIndex } from "../core/elementindex";
import type { Project } from "../core/model";
import { drawnTo, putOnChannel } from "../core/wiredchannels";

export function onDrawnChannels(p: Project): void {
  // Asked of them all at once, as what works what is read once for an operation.
  for (const { plant, point, w } of withElementIndex(p, () => drawnTo(p))) putOnChannel(p, plant.id, point.name, { module: w.module, channel: w.channel }, w);
}
