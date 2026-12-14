/**
 * Check's dot on a list's things (v0.8 E348): each thing Check flags, by its worst finding, an error or a warning
 * (info isn't flagged). A plant or a module is flagged by a finding about it in Design (`design.plant`) or one that
 * picks one of its views on a sheet; a part by one that picks it.
 */
import type { Finding } from "../core/checks";
import { viewsOf } from "../core/modules";
import type { Project } from "../core/model";

export type Flag = "error" | "warning";

const worse = (a: Flag | undefined, b: Flag): Flag => (a === "error" || b === "error" ? "error" : "warning");

/** Each flagged plant item's (and module's) worst, and how many findings flag it, by its id. */
export function plantFlags(project: Project, findings: Finding[]): Map<string, { level: Flag; n: number }> {
  const out = new Map<string, { level: Flag; n: number }>();
  const viewOwner = new Map<string, string>();
  for (const it of project.plant) for (const v of viewsOf(project, it.id)) viewOwner.set(v.el.id, it.id);
  for (const f of findings) {
    if (f.level === "info") continue;
    const ids = new Set<string>();
    if (f.design?.plant) ids.add(f.design.plant);
    for (const id of f.ids ?? []) if (viewOwner.has(id)) ids.add(viewOwner.get(id)!);
    for (const id of ids) {
      const was = out.get(id);
      out.set(id, { level: worse(was?.level, f.level), n: (was?.n ?? 0) + 1 });
    }
  }
  return out;
}

/** Each flagged drawn part's worst, by its element id (the Parts list's rows). */
export function elementFlags(findings: Finding[]): Map<string, Flag> {
  const out = new Map<string, Flag>();
  for (const f of findings) {
    if (f.level === "info") continue;
    for (const id of f.ids ?? []) out.set(id, worse(out.get(id), f.level));
  }
  return out;
}
