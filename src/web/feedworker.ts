/**
 * What each switch, breaker and isolator feeds in Simulate (v0.9 E396), off the drawing's thread: worked out once for
 * each circuit, every part as it starts, a part at a time. Nothing here changes the project.
 */
import type { Project } from "../core/model";
import { feedLines } from "../core/feeds";

self.onmessage = (e: MessageEvent<{ id: number; project: Project }>) => {
  const { id, project } = e.data;
  try {
    postMessage({ id, feeds: [...feedLines(project)] });
  } catch (err) {
    postMessage({ id, error: String(err) });
  }
};
