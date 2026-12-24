/**
 * A network sheet through the import's review (v0.9 E422: *the same review for a network sheet*, E340's): each row of
 * the sheet a row of the review, its kind from what taking it does (a device or a network added or put on, an address
 * changed, the same, or a problem), its cells edited in place and reviewed again, each Take or Skip; what's taken goes in
 * as E340's import does, worked out on a copy first, so the review and what's taken never disagree. A network's own
 * steps (the network made, its port, the controller it hangs off) go with its first row.
 */
import type { Project } from "./model";
import { importNetworks, networkPlan, readNetworkFile } from "./importnetworks";
import type { Decision, RvLike } from "./review";

/** The network sheet's columns, in the review (E340's names). */
export const NET_REVIEW_COLS = [
  ["network", "Network"],
  ["kind", "Kind"],
  ["protocol", "Protocol"],
  ["parent", "Parent"],
  ["tag", "Tag"],
  ["description", "Description"],
  ["address", "Address"],
] as const;
export type NetRCol = (typeof NET_REVIEW_COLS)[number][0];

type Read = ReturnType<typeof readNetworkFile>;

/** The sheet read with its rows' edits made, by line. */
function edited(read: Read, edits: Record<string, Partial<Record<NetRCol, string>>>): Read {
  return {
    ...read,
    rows: read.rows.map((r) => {
      const e = edits[`line:${r.line}`];
      if (!e) return r;
      const kind = e.kind !== undefined ? (e.kind.trim().toLowerCase() === "lan" ? "lan" : e.kind.trim().toLowerCase() === "bus" ? "bus" : undefined) : r.kind;
      return { ...r, ...e, ...(kind ? { kind } : {}) } as typeof r;
    }),
  };
}

/** Each row of the sheet reviewed (its edits made): what taking it does, and its kind. */
export function netReviewRows(project: Project, read: Read, edits: Record<string, Partial<Record<NetRCol, string>>> = {}): RvLike[] {
  const r2 = edited(read, edits);
  const plan = networkPlan(project, r2, "update");
  const out: RvLike[] = [];
  const rank = { problem: 3, change: 2, add: 1, same: 0 } as const;
  for (const r of r2.rows) {
    const steps = plan.filter((s) => s.line === r.line);
    // A network's own steps, with no line of their own, go with its first row.
    const first = r2.rows.find((x) => x.network === r.network) === r;
    const own = first ? plan.filter((s) => s.line === undefined && s.network === r.network) : [];
    const all = [...own, ...steps];
    let kind: keyof typeof rank = "same";
    for (const s of all) {
      const k = s.what === "can't" ? "problem" : s.what === "change" ? "change" : s.what === "skip" || s.what === "port" ? "same" : "add";
      if (rank[k] > rank[kind]) kind = k;
    }
    const what = all.map((s) => `${s.what === "skip" ? "" : `${s.what}: `}${s.text}${s.warn ? ` · ${s.warn}` : ""}`).join(" · ") || "the same";
    out.push({ id: `line:${r.line}`, line: r.line, kind, what, cells: { network: r.network, kind: r.kind === "lan" ? "LAN" : r.kind === "bus" ? "Bus" : "", protocol: r.protocol, parent: r.parent, tag: r.tag, description: r.description, address: r.address } });
  }
  for (const p of read.problems) out.push({ id: `line:${p.line}`, line: p.line, kind: "problem", what: p.text, cells: {} });
  return out.sort((a, b) => (a.line ?? 0) - (b.line ?? 0));
}

/** Take the rows decided *Take* (their edits made), as E340's import takes a sheet. Returns its steps' count. */
export function applyNetReview(project: Project, read: Read, edits: Record<string, Partial<Record<NetRCol, string>>>, decide: (id: string) => Decision): number {
  const r2 = edited(read, edits);
  const taken = { ...r2, rows: r2.rows.filter((r) => decide(`line:${r.line}`) === "take"), problems: [] };
  return importNetworks(project, taken, "update").filter((s) => s.what !== "skip" && s.what !== "can't").length;
}
