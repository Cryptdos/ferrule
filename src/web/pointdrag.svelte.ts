/**
 * Points dragged in Controller (E730): what's carried, what it's over, and where each would land, shown before it's let go.
 * By the pointer, not the browser's own drag, so what's under it can say what it'd hold, and a page longer than its window
 * scrolls as it's neared.
 */
import { applyDrop, dropPlan, type Carried, type DropPlan, type DropTo } from "../core/dropplan";
import type { Editor } from "./editor.svelte";

/** A thing dropped on, as its element says it: *channel|module|name*, *insert|module|name* (in above it), *module|id*, *controller|id*, *off*. */
export function dropTo(key: string | undefined): DropTo | null {
  if (!key) return null;
  const [kind, a = "", ...b] = key.split("|");
  if (kind === "channel" || kind === "insert") return { kind, module: a, point: b.join("|") };
  if (kind === "module") return { kind, module: a };
  if (kind === "controller") return { kind, controller: a };
  return kind === "off" ? { kind } : null;
}
const EDGE = 46;

export class PointDrag {
  lot: Carried[] = $state.raw([]);
  /** A module carried along the rail, by its slot. */
  slot: { controller: string; from: number } | null = $state.raw(null);
  /** Where it'd go: before the slot at this place. */
  slotTo: number | null = $state(null);
  x = $state(0);
  y = $state(0);
  over = $state("");
  readonly on = $derived(this.lot.length > 0 || !!this.slot);
  readonly plan: DropPlan | null = $derived.by(() => {
    const to = this.lot.length ? dropTo(this.over) : null;
    return to ? dropPlan(this.editor.project, this.lot, to) : null;
  });
  /** What each channel would hold, by its key: in, or left empty. */
  readonly ghosts = $derived.by(() => {
    const out = new Map<string, { text: string; tone: "in" | "out" }>();
    const p = this.plan;
    if (!p?.ok) return out;
    const at = (c: Carried) => this.editor.project.plant.find((x) => x.id === c.plant);
    for (const l of p.lands) {
      const was = at(l)?.points?.find((q) => q.name === l.point)?.channel;
      if (was) out.set(`channel|${was.module}|${was.point}`, { text: `${at(l)!.tag || "?"} ${l.point}`, tone: "out" });
    }
    for (const l of p.lands) if (l.to) out.set(`channel|${l.to.module}|${l.to.point}`, { text: `${at(l)?.tag || "?"} ${l.point}`, tone: "in" });
    return out;
  });
  constructor(
    private editor: Editor,
    private landed: (plan: DropPlan) => void,
    private slotLanded: (controller: string, from: number, to: number) => void,
    /** Let go over *Unallocated*: whether it's been seen to (one only suggested is left out). */
    private offHere?: (lot: Carried[]) => boolean,
  ) {}

  /** Pressed on what can be carried: it's carried once it's moved a little, so a click stays a click. */
  press(e: PointerEvent, take: () => Carried[]): void {
    this.begin(e, () => {
      this.lot = take();
      return this.lot.length > 0;
    });
  }
  pressSlot(e: PointerEvent, controller: string, from: number): void {
    this.begin(e, () => {
      this.slot = { controller, from };
      return true;
    });
  }
  private begin(e: PointerEvent, start: () => boolean): void {
    if (e.button !== 0) return;
    const [x0, y0] = [e.clientX, e.clientY];
    let going = false;
    let raf = 0;
    const scroll = () => {
      raf = requestAnimationFrame(scroll);
      for (const el of document.elementsFromPoint(this.x, this.y)) {
        const box = (el as HTMLElement).closest<HTMLElement>("[data-dragscroll]");
        if (!box) continue;
        const r = box.getBoundingClientRect();
        const by = this.y < r.top + EDGE ? this.y - r.top - EDGE : this.y > r.bottom - EDGE ? this.y - r.bottom + EDGE : 0;
        if (by) {
          box.scrollTop += Math.sign(by) * Math.min(14, 2 + Math.abs(by) / 4);
          this.look();
        }
        return;
      }
    };
    const move = (m: PointerEvent) => {
      [this.x, this.y] = [m.clientX, m.clientY];
      if (!going) {
        if (Math.hypot(m.clientX - x0, m.clientY - y0) < 5) return;
        if (!start()) return done(false);
        going = true;
        document.body.classList.add("carrying");
        getSelection()?.removeAllRanges();
        raf = requestAnimationFrame(scroll);
      }
      m.preventDefault();
      this.look();
    };
    const done = (drop: boolean) => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", cancel);
      window.removeEventListener("keydown", key, true);
      cancelAnimationFrame(raf);
      document.body.classList.remove("carrying");
      if (going) {
        // The click that ends it picks nothing.
        const eat = (c: MouseEvent) => (c.stopPropagation(), c.preventDefault());
        window.addEventListener("click", eat, { capture: true, once: true });
        setTimeout(() => window.removeEventListener("click", eat, true), 0);
        if (drop) this.drop();
      }
      this.lot = [];
      this.slot = null;
      this.slotTo = null;
      this.over = "";
    };
    const up = () => done(true);
    const cancel = () => done(false);
    const key = (k: KeyboardEvent) => {
      if (k.key !== "Escape") return;
      k.preventDefault();
      k.stopPropagation();
      done(false);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", cancel);
    window.addEventListener("keydown", key, true);
  }
  /** What's under the pointer. */
  private look(): void {
    const el = document.elementFromPoint(this.x, this.y);
    if (this.slot) {
      const s = el?.closest<HTMLElement>(`[data-slot^="${this.slot.controller}|"]`);
      if (!s) return void (this.slotTo = null);
      const r = s.getBoundingClientRect();
      const i = Number(s.dataset.slot!.split("|")[1]);
      this.slotTo = this.x > r.left + r.width / 2 ? i + 1 : i;
      return;
    }
    const row = el?.closest<HTMLElement>('[data-row^="channel|"]');
    this.over = (row && this.between(row)) ?? row?.dataset.row ?? el?.closest<HTMLElement>("[data-drop]")?.dataset.drop ?? "";
  }
  /** Near a row's edge, it goes in between: above it, or above the next (30 Dec 2026, 14:05); only where there's one there to move down. */
  private between(row: HTMLElement): string | undefined {
    const r = row.getBoundingClientRect();
    const near = Math.min(8, r.height / 3);
    const list = [...(row.closest("[data-drop]")?.querySelectorAll<HTMLElement>('[data-row^="channel|"]') ?? [])];
    const it = this.y - r.top < near ? row : r.bottom - this.y < near ? list[list.indexOf(row) + 1] : undefined;
    const key = it?.dataset.row;
    if (!key) return undefined;
    const [, m, ...n] = key.split("|");
    const held = this.editor.project.plant.some((p) => !p.module && p.points?.some((q) => q.channel?.module === m && q.channel.point === n.join("|") && !this.lot.some((c) => c.plant === p.id && c.point === q.name)));
    return held ? `insert|${m}|${n.join("|")}` : undefined;
  }
  private drop(): void {
    if (this.slot) {
      const { controller, from } = this.slot;
      if (this.slotTo === null) return;
      const to = this.slotTo > from ? this.slotTo - 1 : this.slotTo;
      if (to !== from) this.slotLanded(controller, from, to);
      return;
    }
    const plan = this.plan;
    if (!plan) return;
    if (this.over === "off" && this.offHere?.(this.lot)) return;
    if (!plan.ok) return this.editor.flash(plan.says, undefined, { tone: "warning" });
    if (this.editor.apply((p) => applyDrop(p, plan))) {
      this.editor.flash(plan.says);
      this.landed(plan);
    }
  }
}
