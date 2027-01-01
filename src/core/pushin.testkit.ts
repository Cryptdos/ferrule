/**
 * A project whose strips are push-in where they've no connection of their own, as every strip started before v0.9 E918 (screw
 * since): shared by the tests that read push-in blocks' sizes, names and slots on the examples.
 */
import type { Project } from "./model";
import { setStripSettings } from "./ops";
import { placedStrips } from "./strips";

export function pushIn(p: Project): Project {
  for (const { rs } of placedStrips(p)) if (!p.strips?.[rs.strip]?.connection) setStripSettings(p, rs.strip, { connection: "push" });
  return p;
}
