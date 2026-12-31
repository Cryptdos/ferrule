/**
 * *Suggest* on Controller itself (E731, ruled 30 Dec 2026, 13:30: *more interactive instead of a window*): what it would
 * put on each channel shown there faintly, worked out again with everything that's changed, by its settings at the right
 * or by a point put somewhere by hand; taken all at once, a module at a time or a point at a time. Nothing's on a channel
 * till it's taken, and leaving it leaves nothing behind.
 */
import { untrack } from "svelte";
import { acceptSuggestion, needsChannel, pointKey, spareWanted, suggestAllocation, suggestAnswersOf, suggestBack, suggestSplits, systemGroups, PANEL_GROUP, type Proposed } from "../core/design";
import type { IoPoint, PlantItem, SuggestAnswers } from "../core/model";
import { ownPins, viewsOf } from "../core/modules";
import type { Editor } from "./editor.svelte";

export const systemKey = (p: PlantItem) => (p.inPanel ? PANEL_GROUP : (p.system ?? ""));
export const systemSaid = (k: string) => (k === PANEL_GROUP ? "Panel" : k || "No system");

export class Suggesting {
  constructor(private editor: Editor) {}
  readonly on = $derived.by(() => !!this.editor.open.designSuggest && !!this.editor.project.controllers?.length);
  answers: SuggestAnswers = $state.raw({ systems: [], within: "listed", fill: "together", spare: "over" });
  /** Every point again, not only those with no channel. */
  again = $state(false);
  /** Left out: points by hand, systems by their tick. */
  out: ReadonlySet<string> = $state.raw(new Set());
  off: ReadonlySet<string> = $state.raw(new Set());
  /** Put somewhere by hand since it was opened: they stay there, with *Everything again* too. */
  held: ReadonlySet<string> = $state.raw(new Set());

  /** Opened: its answers as they were last taken, nothing left out. */
  start(): void {
    this.answers = suggestAnswersOf(this.editor.project);
    [this.again, this.out, this.off, this.held] = [false, new Set(), new Set(), new Set()];
  }
  set(patch: Partial<SuggestAnswers>): void {
    this.answers = { ...this.answers, ...patch };
  }

  /** With *Everything again*, those that keep the channel they have, with why: wired on a sheet, or put there by hand since. */
  readonly stays = $derived.by(() => {
    const out = new Map<string, string>();
    if (!this.on || !this.again) return out;
    const p = this.editor.project;
    /** Where a point's own terminals, or its channel's, have a wire on. */
    const wired = (it: PlantItem, q: IoPoint) => {
      const pins = ownPins(it, q);
      return viewsOf(p, it.id).find((v) => v.page.segments.some((s) => [s.from, s.to].some(([id, t]) => id === v.el.id && pins.includes(t))))?.address;
    };
    for (const it of p.plant) for (const q of it.module ? [] : (it.points ?? [])) {
      if (!q.channel) continue;
      const k = pointKey(it.id, q.name);
      const m = p.plant.find((x) => x.id === q.channel!.module);
      const ch = m?.points?.find((x) => x.name === q.channel!.point);
      const at = wired(it, q) ?? (m && ch ? wired(m, ch) : undefined);
      if (at) out.set(k, `wired on ${at}`);
      else if (this.held.has(k)) out.set(k, "where you put it");
      else if (this.off.has(systemKey(it)) || this.out.has(k)) out.set(k, "left out");
    }
    return out;
  });
  /** Those not to be placed: by hand, or with their system. */
  private readonly left = $derived.by(() => {
    const out = new Set(this.out);
    for (const it of this.editor.project.plant) if (!it.module && this.off.has(systemKey(it))) for (const q of it.points ?? []) out.add(pointKey(it.id, q.name));
    return out;
  });
  private plan(a: SuggestAnswers): Proposed[] {
    return suggestAllocation(this.editor.project, a, { out: this.left, ...(this.again ? { again: new Set(this.stays.keys()) } : {}) });
  }
  readonly lines: Proposed[] = $derived.by(() => (this.on ? this.plan(this.answers) : []));
  readonly byPoint = $derived(new Map(this.lines.map((l) => [pointKey(l.plant, l.point), l] as const)));
  /** What each channel would have that it hasn't now: one that stays as it is isn't a change. */
  readonly byChannel = $derived.by(() => {
    const out = new Map<string, Proposed>();
    for (const l of this.lines) {
      if (!l.channel) continue;
      const now = this.editor.project.plant.find((p) => p.id === l.plant)?.points?.find((q) => q.name === l.point)?.channel;
      if (now?.module === l.channel.module && now.point === l.channel.point) continue;
      out.set(`channel|${l.channel.module}|${l.channel.point}`, l);
    }
    return out;
  });
  /** Channels whose point goes elsewhere (*Everything again*), and nothing comes in its place. */
  readonly leaving = $derived.by(() => {
    const out = new Set<string>();
    for (const l of this.again ? this.lines : []) {
      const now = this.editor.project.plant.find((p) => p.id === l.plant)?.points?.find((q) => q.name === l.point)?.channel;
      if (now && !(l.channel?.module === now.module && l.channel.point === now.point) && !this.byChannel.has(`channel|${now.module}|${now.point}`)) out.add(`channel|${now.module}|${now.point}`);
    }
    return out;
  });
  readonly moves = $derived(this.byChannel.size);
  readonly none = $derived(this.lines.filter((l) => !l.channel));
  readonly splits = $derived.by(() => (this.on ? suggestSplits(this.editor.project, this.lines, this.again ? new Set(this.stays.keys()) : undefined) : []));

  /** Systems it went back to a gap for, there being no room after those before them. */
  readonly back = $derived.by(() => (this.on ? suggestBack(this.editor.project, this.answers, this.lines) : []));

  /** What another answer would do, said beside it in its list: nothing's a choice that can't be seen to matter. */
  outcome(patch: Partial<SuggestAnswers>): string {
    const lines = this.plan({ ...this.answers, ...patch });
    const say = (l: Proposed) => `${l.plant}:${l.point}>${l.channel?.module}:${l.channel?.point}`;
    if (lines.map(say).sort().join() === this.lines.map(say).sort().join()) return "the same here";
    const none = lines.filter((l) => !l.channel).length;
    const n = suggestSplits(this.editor.project, lines, this.again ? new Set(this.stays.keys()) : undefined).length;
    return [none ? `${none} with no room` : "", n ? `splits ${n} system${n === 1 ? "" : "s"}` : "splits none"].filter(Boolean).join(", ");
  }

  /** Taken: every line, or those given; one undo. The last of them taken, there's nothing left to suggest. */
  take(lines: readonly Proposed[] = this.lines): void {
    const some = lines.filter((l) => l.channel || this.again);
    const n = some.filter((l) => l.channel).length;
    if (!n) return this.editor.flash("Nothing to take: no channel here takes them");
    const all = lines === this.lines;
    if (!this.editor.apply((p) => void acceptSuggestion(p, some, this.answers))) return;
    if (all) {
      this.editor.open.designSuggest = false;
      this.editor.flash(`${n} point${n === 1 ? "" : "s"} on ${n === 1 ? "its channel" : "their channels"}${this.none.length ? `, ${this.none.length} with no room` : ""}`, { label: "Undo", run: () => this.editor.undo() }, { timed: true });
    }
  }
  leaveOut(keys: readonly string[]): void {
    this.out = new Set([...this.out, ...keys]);
  }
  putBack(keys: readonly string[]): void {
    this.out = new Set([...this.out].filter((k) => !keys.includes(k)));
  }
  flipSystem(k: string): void {
    this.off = this.off.has(k) ? new Set([...this.off].filter((x) => x !== k)) : new Set([...this.off, k]);
  }
  /** Points put somewhere by hand while it's on: they stay there. */
  hold(keys: readonly string[]): void {
    if (this.on) this.held = new Set([...this.held, ...keys]);
  }
  /** Its systems in the order they're placed, each with how many of its points it places and the modules they go on. */
  readonly systems = $derived.by(() => {
    if (!this.on) return [];
    const p = this.editor.project;
    const rail = (p.controllers ?? []).flatMap((c) => c.slots.map((x) => x.module ?? ""));
    const groups = new Map(systemGroups(p).map((g) => [g.panel ? PANEL_GROUP : g.name, g.plant] as const));
    return this.answers.systems.filter((k) => groups.has(k)).map((key) => {
      const its = groups.get(key)!.flatMap((it) => (it.points ?? []).filter(needsChannel).map((q) => ({ k: pointKey(it.id, q.name), q })));
      const placing = its.filter((x) => (this.again ? !this.stays.has(x.k) || this.off.has(key) : !x.q.channel));
      return { key, name: systemSaid(key), n: placing.length, on: !this.off.has(key), modules: [...new Set(its.flatMap((x) => this.byPoint.get(x.k)?.channel?.module ?? []))].sort((a, b) => rail.indexOf(a) - rail.indexOf(b)) };
    });
  });
  readonly wanted = $derived.by(() => spareWanted(this.editor.project));
  /** Opened and shut with its button, or from Check: started afresh each time it's opened. */
  watch(): void {
    let was = false;
    $effect(() => {
      const now = this.on;
      untrack(() => now && !was && this.start());
      was = now;
    });
  }
}
