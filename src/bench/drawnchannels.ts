/**
 * Each point of an example's that its drawing takes to a channel and that isn't on it, put there (v0.9 E890), as *Put them
 * there* in Controller puts them: by a relay, *Via relay*. They were all *Panel only*, as they were typed before the wiring
 * was read for them.
 */
import type { Project } from "../core/model";
import { drawnTo, putOnChannel } from "../core/wiredchannels";

export function onDrawnChannels(p: Project): void {
  for (const { plant, point, w } of drawnTo(p)) putOnChannel(p, plant.id, point.name, { module: w.module, channel: w.channel }, w);
}
