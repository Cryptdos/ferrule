/**
 * What's picked on the sheet or on the panel, as the things short codes are of (v0.9 E954): a part, a contact's coil, a plant
 * by its view or its place on the panel, a rail's or a block's supply. First in *Characters and fields*, as the one in hand is
 * mostly the one that's wanted.
 */
import { locatedById } from "../core/elementindex";
import type { CodeGroup, CodeThing } from "../core/fields";
import type { Project } from "../core/model";
import { masterOf } from "../core/xref";

/** More picked than these and they're a list, not what's in hand. */
const MOST = 5;

export function codesPicked(project: Project, ids: readonly string[], groups: readonly CodeGroup[]): CodeThing[] {
  if (!ids.length || ids.length > MOST) return [];
  const items = new Map(project.pages.flatMap((pg) => (pg.gaItems ?? []).map((it) => [it.id, it] as const)));
  const refs = ids.flatMap((id): { kind: string; ref: string }[] => {
    const it = items.get(id);
    if (it) return [...(it.module ? [{ kind: "plant", ref: it.module }] : []), ...(it.refs ?? []).slice(0, 1).map((ref) => ({ kind: "part", ref }))];
    const el = locatedById(project, id)?.el;
    if (!el) return [];
    if (el.symbol === "plant-view") return [{ kind: "plant", ref: String(el.params.plant ?? "") }];
    if (typeof el.params.dist === "string") return [{ kind: "supply", ref: el.params.dist }];
    return [{ kind: "part", ref: masterOf(project, el)?.el.id ?? el.id }];
  });
  const seen = new Set<string>();
  return refs.flatMap(({ kind, ref }) => {
    const t = seen.has(kind + ref) ? undefined : groups.find((g) => g.kind === kind)?.things.find((x) => x.ref === ref);
    seen.add(kind + ref);
    return t ? [t] : [];
  });
}
