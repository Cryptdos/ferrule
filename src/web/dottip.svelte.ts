/**
 * What a dot has on it, listed as it's hovered, each line with an arrow to where it is (ruled 30 Dec 2026, 13:27). A dot says
 * its lines as it says its title, one under another; which can be gone to is worked out here from Check's findings and the
 * plant they name, so every dot in Design is the same and none has to carry it.
 */
import type { Finding } from "../core/checks";
import { plantLabel } from "../core/ops";
import type { Editor } from "./editor.svelte";
import { showFinding } from "./showfinding";

export interface TipLine {
  text: string;
  level?: "error" | "warning";
  /** What the lines after it are of: *MB-01 Position: 1 still to set*. */
  head?: true;
  go?: () => void;
}
class DotTip {
  lines: TipLine[] = $state.raw([]);
  at: { x: number; y: number; h: number } | null = $state.raw(null);
  private timer = 0;
  /** The editor its arrows go in: the page's own. */
  editor: Editor | null = null;

  enter(node: HTMLElement, said: string, level?: string): void {
    clearTimeout(this.timer);
    this.timer = window.setTimeout(() => {
      const r = node.getBoundingClientRect();
      this.lines = this.read(said, level === "error" ? "error" : "warning");
      this.at = this.lines.length ? { x: r.left + r.width / 2, y: r.bottom, h: r.height } : null;
    }, 90);
  }
  /** Left: gone in a moment, so the pointer can go on to it. */
  leave(): void {
    clearTimeout(this.timer);
    this.timer = window.setTimeout(() => (this.at = null), 220);
  }
  stay(): void {
    clearTimeout(this.timer);
  }
  shut(): void {
    clearTimeout(this.timer);
    this.at = null;
  }
  private read(said: string, level: "error" | "warning"): TipLine[] {
    const ed = this.editor;
    const by = new Map<string, Finding>();
    for (const f of ed?.findings ?? []) if (!by.has(f.message)) by.set(f.message, f);
    return said.split("\n").filter((t) => t.trim()).map((raw): TipLine => {
      const text = raw.replace(/^Check: /, "");
      const f = by.get(text);
      if (f && ed) return { text, level: f.level === "error" ? "error" : "warning", go: () => (this.shut(), showFinding(ed, f)) };
      const of = /^(.+): \d+ still to set$/.exec(text)?.[1] ?? "";
      const at = of && ed ? this.named(ed, of) : undefined;
      if (of) return { text, head: true, ...(at ? { go: () => (this.shut(), (ed!.designPick = at)) } : {}) };
      return { text, level };
    });
  }
  /** A plant, or one of its points, by the name a line has for it. */
  private named(ed: Editor, name: string): { plant: string[]; point?: string } | undefined {
    for (const p of ed.project.plant) {
      const label = plantLabel(p);
      if (name === label) return { plant: [p.id] };
      const q = name.startsWith(`${label} `) ? p.points?.find((x) => `${label} ${x.name}` === name) : undefined;
      if (q) return { plant: [p.id], point: q.name };
    }
    return undefined;
  }
}
export const dotTip = new DotTip();

/** On a dot: its lines listed as it's hovered. */
export function dotSays(node: HTMLElement, o: { said?: string; level?: string }) {
  let now = o;
  const enter = () => now.said && dotTip.enter(node, now.said, now.level);
  const leave = () => dotTip.leave();
  node.addEventListener("pointerenter", enter);
  node.addEventListener("pointerleave", leave);
  return {
    update: (next: typeof o) => void (now = next),
    destroy() {
      node.removeEventListener("pointerenter", enter);
      node.removeEventListener("pointerleave", leave);
    },
  };
}
