/**
 * Check, off the drawing's thread (v0.8 E84): takes a snapshot of the project
 * and gives back its findings, so a click or a drag never waits on it.
 */
import { checkProject } from "../core/checks";
import type { Project } from "../core/model";

self.onmessage = (e: MessageEvent<{ id: number; project: Project }>) => {
  const { id, project } = e.data;
  try {
    postMessage({ id, findings: checkProject(project) });
  } catch (err) {
    postMessage({ id, error: String(err) });
  }
};
