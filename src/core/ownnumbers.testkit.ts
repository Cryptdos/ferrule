/**
 * A project whose terminals keep their own numbers (v0.9 E483), shared by the tests that read a strip's terminals by
 * their sheet-columns: since v0.9 E483 a plain terminal a supply passes through takes the supply's number, so KS-01's
 * X0, X6, X7, X19, X21 and the rest read 3, 4, 7 where they read their sheet-columns. Every supply ticked *Number by
 * terminal* (NU-15, the opt-out) and renumbered, they keep their own again, as these tests were written for.
 */
import type { Project } from "./model";
import { renumber } from "./renumber";

export function ownNumbers<P extends Project>(project: P): P {
  for (const d of project.distributions) if (d.tag !== undefined) d.numberByTerminal = true;
  renumber(project);
  return project;
}
