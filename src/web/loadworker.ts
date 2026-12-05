/**
 * Simulate's loads and ratings, off the drawing's thread (v0.8 E107): the project is
 * compiled once when Simulate starts, and each simulated state gives back every
 * supply's and every protective or switching device's figures. Nothing here
 * changes the project; Draft, Layout and Check never ask for it.
 */
import type { Project } from "../core/model";
import { compile, type Circuit, type SimState } from "../core/sim";
import { supplyLoads } from "../core/supplyload";

let project: Project | null = null;
let circuit: Circuit | null = null;

self.onmessage = (e: MessageEvent<{ id: number; project?: Project; state: SimState }>) => {
  const { id, state } = e.data;
  try {
    if (e.data.project) {
      project = e.data.project;
      circuit = compile(project);
    }
    if (!project || !circuit) throw new Error("No project");
    postMessage({ id, loads: supplyLoads(project, circuit, state) });
  } catch (err) {
    postMessage({ id, error: String(err) });
  }
};
