/**
 * Check's count (v0.6 E31): what the Check button carries on its corner and
 * says on hover, from the findings the editor works out after a pause.
 */
import type { Finding } from "../core/checks";

export function findingCounts(findings: readonly Finding[]): { error: number; warning: number; info: number } {
  const c = { error: 0, warning: 0, info: 0 };
  for (const f of findings) c[f.level]++;
  return c;
}

const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

/** *2 errors, 1 warning, 3 info*, or *No problems found*. */
export function countFindings(findings: readonly Finding[]): string {
  if (!findings.length) return "No problems found";
  const c = findingCounts(findings);
  return `${plural(c.error, "error")}, ${plural(c.warning, "warning")}, ${c.info} info`;
}

/**
 * The count on the button: errors and warnings together, not info; red with
 * an error, amber with only warnings, none with only info or nothing; over
 * 99 it's 99+.
 */
export function checkBadge(findings: readonly Finding[]): { text: string; level: "error" | "warning" } | null {
  const c = findingCounts(findings);
  const n = c.error + c.warning;
  if (!n) return null;
  return { text: n > 99 ? "99+" : String(n), level: c.error ? "error" : "warning" };
}
