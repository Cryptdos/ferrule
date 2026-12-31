/**
 * An earth wire's own dash (E681): 0.25 mm wide, 0.9 mm black and 0.9 mm gap, its dashes' ends slanted 0.145 mm, each
 * end capped solid 1.5 mm, its corners black, the gaps stretched to fit whole dashes; too short for that, solid.
 */
import type { Vec } from "./geometry";
const U = 277 / 150;
const [W, S, D, CAP, C] = [0.25 / U, 0.145 / U, 0.9 / U, 1.5 / U, 0.45 / U];
export function earthPath(points: Vec[]): string {
  let d = "";
  const runs = points.slice(1).map((q, i) => ({ a: points[i]!, b: q, len: Math.hypot(q[0] - points[i]![0], q[1] - points[i]![1]) })).filter((r) => r.len > 0);
  runs.forEach(({ a, b, len }, r) => {
    const u = [(b[0] - a[0]) / len, (b[1] - a[1]) / len] as const;
    const at = (t: number, o: number) => {
      const k = Math.max(-W / 2, Math.min(len + W / 2, t));
      return `${(a[0] + u[0] * k - u[1] * o).toFixed(4)} ${(a[1] + u[1] * k + u[0] * o).toFixed(4)}`;
    };
    const bar = (t1: number, t2: number, s1: number, s2: number) => (d += `M${at(t1, W / 2)}L${at(t2, W / 2)}L${at(t2 + s2, -W / 2)}L${at(t1 + s1, -W / 2)}Z`);
    const [first, last] = [r === 0, r === runs.length - 1];
    const [A, B] = [first ? CAP : C, last ? CAP : C];
    const mid = len - A - B;
    if (mid < 0.6 / U || ((first || last) && runs.length > 1 && len < 3 / U)) return void bar(-W / 2, len + W / 2, 0, 0);
    const k = Math.max(0, Math.round((mid - D) / (2 * D)));
    const gap = (mid - k * D) / (k + 1);
    bar(-W / 2, A, 0, S);
    for (let z = 0, t = A + gap; z < k; z++, t += D + gap) bar(t, t + D, S, S);
    bar(len - B, len + W / 2, S, 0);
  });
  return d;
}
