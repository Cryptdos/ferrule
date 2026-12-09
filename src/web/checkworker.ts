/**
 * Check, off the drawing's thread (v0.8 E84): takes a snapshot of the project
 * and gives back its findings, so a click or a drag never waits on it.
 */
import { checkProject } from "../core/checks";
import type { Project } from "../core/model";

self.onmessage = (e: MessageEvent<{ id: number; json: string }>) => {
  const { id, json } = e.data;
  try {
    // The project comes as its text (v0.8 E234): read here, off the drawing's thread.
    postMessage({ id, findings: checkProject(JSON.parse(json) as Project) });
  } catch (err) {
    postMessage({ id, error: String(err) });
  }
};
