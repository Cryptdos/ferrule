<script lang="ts">
  /**
   * Controller (E730): what's still to allocate at the left, by system; every module a property list, a line a channel, side
   * by side in rail order; and at the right what's picked, as Equipment's page has it. **Points are dragged**: one, several
   * or a whole system, onto a channel (several fill on from it), a module's heading (its next free) or the controller's (the
   * next free anywhere, as *Suggest*); from channel to channel (two change places), and back to Unallocated. As it's carried,
   * each channel it'd land on shows it, those that won't take it fade, and by the pointer it says what it does, or why not.
   * What's dragged can be done without: a channel's ▾, Delete, and the arrows.
   */
  import { tick, untrack, type Snippet } from "svelte";
  import { addController, deleteController, moveSlot, removeSlot, saveModuleDevice } from "../../core/controllers";
  import { plantById } from "../../core/elementindex";
  import { signalSaid, allocate, channelKind, channelTypes, noChannelReason, pointKey, pointType, unallocated } from "../../core/design";
  import { wontTake, type Carried, type DropPlan } from "../../core/dropplan";
  import { WIRED, drawnTo, pointsWiredTo, putOnChannel, wiredSays } from "../../core/wiredchannels";
  import type { GridOption, GridRow } from "../../core/grid";
  import type { Controller, IoPoint, PlantItem, Project } from "../../core/model";
  import { portsOf, powerPoint, powerText } from "../../core/moduleports";
  import { channelSays, controllerTag, modulesOf, moduleType, moduleTypeName, slotAddress } from "../../core/modules";
  import { plantLabel } from "../../core/ops";
  import { PLANT_COLS, type PCol, type PRow } from "../../core/plantgrid";
  import { channelFlags } from "../checkdots";
  import type { Editor } from "../editor.svelte";
  import { findingsByPlant, rowDots, type Dots } from "../griddots";
  import { ctrlHeld, held } from "../keys";
  import { PointDrag } from "../pointdrag.svelte";
  import { Suggesting } from "../suggesting.svelte";
  import { channelMark, itemMarks } from "../pointstatus";
  import { suggestHere } from "../suggesthere";
  import { dismiss } from "../dismiss";
  import { dotSays } from "../dottip.svelte";
  import { fixedAt } from "../fixedat";
  import GridShell from "./GridShell.svelte";
  import Modal from "./Modal.svelte";
  import ModuleSetUp from "./ModuleSetUp.svelte";
  import PatternsWindow from "./PatternsWindow.svelte";
  import PropGrid from "./PropGrid.svelte";
  import RowPanel from "./RowPanel.svelte";
  import PlaceSheets from "./PlaceSheets.svelte";
  import SuggestPanel from "./SuggestPanel.svelte";
  import SystemsWindow from "./SystemsWindow.svelte";
  import FoldAllButton from "./FoldAllButton.svelte";
  import ModuleTerminals from "./ModuleTerminals.svelte";
  import TypeBadge from "./TypeBadge.svelte";

  let { editor, actions }: { editor: Editor; actions?: Snippet } = $props();

  const controllers = $derived(editor.project.controllers ?? []);
  type At = { plant: PlantItem; point: IoPoint };
  const ptKey = (x: At) => `pt|${x.plant.id}|${x.point.name}`;
  const chKey = (m: string, ch: string) => `channel|${m}|${ch}`;

  // *Suggest*, on the page itself (E731): what it'd put on each channel shown there faintly, its settings at the right.
  const s = new Suggesting(untrack(() => editor));
  s.watch();
  /** Its settings, or what's picked. */
  let atSuggest = $state(true);
  $effect(() => {
    if (s.on) untrack(() => ((atSuggest = true), (panel = true), (sel = new Set())));
  });
  const proposed = (id: string) => (s.on ? s.byChannel.get(id) : undefined);
  const saidOf = (l: { plant: string; point: string }) => {
    const p = plantById(editor.project, l.plant);
    const q = p?.points?.find((x) => x.name === l.point);
    return [`${p ? plantLabel(p) : "?"} ${l.point}`, q && signalSaid(editor.project, p!, q)].filter(Boolean).join(" · ");
  };
  /** A channel's line while points are carried, or while it's suggested: what it'd have, faint. */
  function ghostOf(id: string) {
    const g = drag.ghosts.get(id);
    if (g || !s.on) return g;
    const l = s.byChannel.get(id);
    if (l) {
      const k = pointKey(l.plant, l.point);
      const was = onAt.get(id);
      return {
        text: saidOf(l),
        tone: "maybe" as const,
        title: `Suggested${was ? `, in place of ${plantLabel(was.plant)} ${was.point.name}` : ""}: drag it where you want it`,
        acts: [...(s.again ? [] : [{ mark: "✓", title: "Take this one (Enter)", run: () => s.take([l]) }]), { mark: "✕", title: "Leave this one out (Delete)", run: () => s.leaveOut([k]) }],
      };
    }
    const was = s.leaving.has(id) ? onAt.get(id) : undefined;
    return was ? { text: `${plantLabel(was.plant)} ${was.point.name}`, tone: "out" as const, title: "It goes to another channel" } : undefined;
  }
  /** A module's as suggested: how many it'd be given, to take by themselves. */
  const givenTo = (m: PlantItem) => (s.on ? chans(m).flatMap((q) => s.byChannel.get(chKey(m.id, q.name)) ?? []) : []);

  // What's to allocate, by system, found by its words.
  let find = $state("");
  const left = $derived(unallocated(editor.project));
  /**
   * Drawn to a channel and not on it (v0.9 E890): all put there in one press, one undo. It reads what works every point (v0.9
   * E927), so on a long job it's looked for again once the edits pause, and nothing waits for it: till then, what was last found
   * and isn't on a channel since.
   */
  const look = (p: Project) => { const t = performance.now(); const list = drawnTo(p); return { project: p, list, took: performance.now() - t }; };
  let looked = $state.raw(untrack(() => look(editor.project)));
  $effect(() => {
    const p = editor.project;
    if (untrack(() => looked.project === p)) return;
    if (untrack(() => looked.took < 40)) return void (looked = look(p));
    const later = setTimeout(() => (looked = look(p)), 300);
    return () => clearTimeout(later);
  });
  const offIt = (x: At) => plantById(editor.project, x.plant.id)?.points?.some((q) => q.name === x.point.name && !q.channel);
  const drawn = $derived(looked.project === editor.project ? looked.list : looked.list.filter(offIt));
  function putDrawn() {
    const list = drawnTo(editor.project);
    if (!editor.apply((p) => list.forEach((x) => putOnChannel(p, x.plant.id, x.point.name, x.w, x.w)))) return;
    editor.flash(list.length === 1 ? `${plantLabel(list[0]!.plant)} ${list[0]!.point.name} is on the channel it's drawn to` : `${list.length} points are on the channels they're drawn to`, { label: "Undo", run: () => editor.undo() }, { timed: true });
  }
  /** What's to allocate, narrowed (ruled 30 Dec 2026, 12:59): by its IO type, its system and its signal, any of each, and by words. */
  const NONE = "No system";
  const systemOf = (u: At) => (u.plant.inPanel ? "Panel" : u.plant.system || NONE);
  const facetOf = { type: (u: (typeof left)[number]) => pointType(u.point.form)! as string, system: (u: (typeof left)[number]) => systemOf(u), signal: (u: (typeof left)[number]) => signalSaid(editor.project, u.plant, u.point) };
  type Facet = keyof typeof facetOf;
  let only: Record<Facet, string[]> = $state({ type: [], system: [], signal: [] });
  const wordsOf = $derived(find.toLowerCase().split(/\s+/).filter(Boolean));
  const fitsAll = (u: (typeof left)[number], but?: Facet) =>
    (Object.keys(facetOf) as Facet[]).every((f) => f === but || !only[f].length || only[f].includes(facetOf[f](u))) &&
    wordsOf.every((w) => `${plantLabel(u.plant)} ${u.plant.description} ${u.point.name} ${signalSaid(editor.project, u.plant, u.point)} ${u.plant.system ?? ""} ${pointType(u.point.form) ?? ""}`.toLowerCase().includes(w));
  const leftShown = $derived(left.filter((u) => fitsAll(u)));
  const narrowed = $derived(Object.values(only).some((v) => v.length) || !!wordsOf.length);
  /** A filter's values, each with how many the others leave it: in the project's order for a system, else as they come. */
  const facets = (f: Facet): { v: string; n: number }[] => {
    const all = [...new Set(left.map(facetOf[f]))].filter(Boolean);
    const order = f === "type" ? ["DI", "DO", "AI", "AO"] : f === "system" ? [...(editor.project.systems ?? []), "Panel", NONE] : [];
    if (order.length) all.sort((a, b) => order.indexOf(a) - order.indexOf(b));
    return all.map((v) => ({ v, n: left.filter((u) => facetOf[f](u) === v && fitsAll(u, f)).length }));
  };
  const flip = (f: Facet, v: string) => (only = { ...only, [f]: only[f].includes(v) ? only[f].filter((x) => x !== v) : [...only[f], v] });
  const showAll = () => ((only = { type: [], system: [], signal: [] }), (find = ""));
  let facetOpen: Facet | "" = $state("");
  let facetAt = $state({ x: 0, y: 0 });
  function openFacet(e: MouseEvent, f: Facet) {
    const b = (e.currentTarget as HTMLElement).getBoundingClientRect();
    facetAt = { x: b.left, y: b.bottom + 3 };
    facetOpen = facetOpen === f ? "" : f;
  }
  const systems = $derived.by(() => {
    const out = new Map<string, At[]>();
    for (const u of leftShown) {
      const k = systemOf(u);
      out.set(k, [...(out.get(k) ?? []), u]);
    }
    return [...out].map(([name, them]) => ({ name, them }));
  });
  let folded: Record<string, boolean> = $state({});

  // Every channel, with what's on it.
  const onAt = $derived.by(() => {
    const out = new Map<string, At>();
    for (const plant of editor.project.plant) if (!plant.module) for (const point of plant.points ?? []) if (point.channel) out.set(chKey(point.channel.module, point.channel.point), { plant, point });
    return out;
  });
  const chans = (m: PlantItem) => (m.points ?? []).filter((q) => channelTypes(m, q).length);
  const channelIds = $derived(controllers.flatMap((c) => modulesOf(editor.project, c).flatMap((m) => chans(m).map((q) => chKey(m.id, q.name)))));
  /** Check's findings, but a point's having no channel: that's what *Unallocated* is, and one just dropped has one. */
  const found = $derived(editor.findings.filter((f) => !/goes to a channel and has none$/.test(f.message)));
  const chFlags = $derived(channelFlags(editor.project, found));
  const marks = $derived(itemMarks(editor.project, found));
  const markOf = (id: string) => {
    const [, m, ...n] = id.split("|");
    return channelMark(editor.project, onAt.get(id), chFlags.get(`${m}:${n.join("|")}`));
  };

  // The filters over it.
  let quick: string[] = $state([]);
  let panel = $state(true);
  const spareIds = $derived(channelIds.filter((id) => !onAt.has(id)));
  const flagged = $derived(channelIds.filter((id) => { const [, m, ...n] = id.split("|"); return chFlags.has(`${m}:${n.join("|")}`); }));
  const tests = $derived([
    { key: "spare", label: "Spare", title: "Channels with nothing on them", n: spareIds.length },
    { key: "check", label: "Check", title: "Channels Check has a warning or an error on", n: flagged.length },
  ]);
  const passes = (id: string) => (!quick.includes("spare") || !onAt.has(id)) && (!quick.includes("check") || flagged.includes(id));

  // What's picked: points still to allocate, or channels; one of them the editor's own pick.
  let sel: ReadonlySet<string> = $state.raw(new Set());
  let anchor = "";
  const orderOf = (id: string) => (id.startsWith("pt|") ? systems.flatMap((g) => (folded[g.name] ? [] : g.them.map(ptKey))) : channelIds.filter(passes));
  function pickTo(id: string) {
    const [kind, a = "", ...n] = id.split("|");
    if (kind === "module") return void (editor.designPick = { plant: [a] });
    // One that's only suggested isn't there yet: its channel's what's picked.
    const on = kind === "channel" && !proposed(id) ? onAt.get(id) : undefined;
    editor.designPick = on ? { plant: [on.plant.id], point: on.point.name } : { plant: [a], point: n.join("|") };
  }
  let again = "";
  function down(e: PointerEvent, id: string) {
    if (e.button !== 0) return;
    again = "";
    if (ctrlHeld(e)) sel = new Set(sel.has(id) ? [...sel].filter((x) => x !== id) : [...[...sel].filter((x) => x.split("|")[0] === id.split("|")[0]), id]);
    else if (held(e, "grid-range") && anchor) {
      const all = orderOf(id);
      const [a, b] = [all.indexOf(anchor), all.indexOf(id)].sort((x, y) => x - y) as [number, number];
      if (a >= 0) sel = new Set(all.slice(a, b + 1));
    } else if (!sel.has(id)) sel = new Set([id]);
    // One of several pressed again is picked alone, once it's known it isn't being dragged.
    else if (sel.size > 1) again = id;
    if (!held(e, "grid-range")) anchor = id;
    drag.press(e, carriedNow);
  }
  function clicked(id: string) {
    if (again === id) sel = new Set([id]);
    if (sel.size === 1) pickTo([...sel][0]!);
  }
  /** What's picked as points to carry, in the order they're listed. */
  function carriedNow(): Carried[] {
    const all = [...left.map(ptKey), ...channelIds];
    return [...sel].sort((a, b) => all.indexOf(a) - all.indexOf(b)).flatMap((id) => {
      const [kind, a = "", ...n] = id.split("|");
      const l = proposed(id);
      const on = kind === "pt" ? { plant: { id: a }, point: { name: n.join("|") } } : l ? { plant: { id: l.plant }, point: { name: l.point } } : onAt.get(id);
      return on ? [{ plant: on.plant.id, point: on.point.name }] : [];
    });
  }
  /** Landed: they're picked where they are now, to move on. */
  function landed(plan: DropPlan) {
    s.hold(plan.lands.filter((l) => l.to).map((l) => pointKey(l.plant, l.point)));
    const ids = plan.lands.filter((l) => l.to && drag.lot.some((c) => c.plant === l.plant && c.point === l.point)).map((l) => chKey(l.to!.module, l.to!.point));
    sel = new Set(ids);
    anchor = ids[0] ?? "";
    if (ids.length === 1) pickTo(ids[0]!);
    else editor.designPick = { plant: [] };
  }
  const drag = new PointDrag(untrack(() => editor), landed, (c, from, to) => void editor.apply((p) => moveSlot(p, c, from, to)), (lot) => {
    // One that's only suggested, let go over Unallocated: left out.
    const some = s.on ? lot.filter((x) => s.byPoint.has(pointKey(x.plant, x.point))) : [];
    if (some.length) (s.leaveOut(some.map((x) => pointKey(x.plant, x.point))), (sel = new Set()));
    return some.length > 0;
  });
  /** The channels that take any of what's carried: the rest fade. */
  const takes = $derived.by(() => {
    const out = new Set<string>();
    if (!drag.lot.length) return out;
    // One of each kind is asked for: forty sensors alike are asked once.
    const kinds = new Map<string, IoPoint>();
    for (const c of drag.lot) {
      const q = plantById(editor.project, c.plant)?.points?.find((x) => x.name === c.point);
      if (q) kinds.set(`${q.form}|${q.signal}|${q.sensor}`, q);
    }
    for (const c of controllers) for (const m of modulesOf(editor.project, c)) for (const q of chans(m)) if ([...kinds.values()].some((k) => !wontTake(editor.project, m, q, k))) out.add(chKey(m.id, q.name));
    return out;
  });

  // Picked from elsewhere (Check's Show, the palette): it's what's picked here, and in sight.
  let view: HTMLElement | undefined = $state();
  $effect(() => {
    const pick = editor.designPick;
    untrack(() => {
      const it = pick.plant.length === 1 ? plantById(editor.project, pick.plant[0]) : undefined;
      const q = it?.points?.find((x) => x.name === pick.point);
      const id = !it ? "" : it.module ? (q && channelTypes(it, q).length ? chKey(it.id, q.name) : `module|${it.id}`) : q?.channel ? chKey(q.channel.module, q.channel.point) : q ? ptKey({ plant: it, point: q }) : "";
      if (!id || sel.has(id)) return;
      if (id.startsWith("module|")) sel = new Set();
      else ((sel = new Set([id])), (anchor = id));
      if (id.startsWith("channel|") && !passes(id)) quick = [];
      void tick().then(() => view?.querySelector(id.startsWith("module|") ? `[data-drop="${CSS.escape(id)}"]` : `[data-row="${CSS.escape(id)}"], [data-key="${CSS.escape(id)}"]`)?.scrollIntoView({ block: "nearest" }));
    });
  });

  // What the right-hand panel is of.
  const picked = $derived(sel.size === 1 ? [...sel][0]! : "");
  const chanPicked = $derived.by(() => {
    const [kind, m, ...n] = picked.split("|");
    const module = kind === "channel" ? plantById(editor.project, m) : undefined;
    const channel = module?.points?.find((q) => q.name === n.join("|"));
    return module && channel ? { module, channel, on: onAt.get(picked) } : undefined;
  });
  const ptPicked = $derived.by((): At | undefined => {
    if (chanPicked?.on) return chanPicked.on;
    const [kind, a, ...n] = picked.split("|");
    const plant = kind === "pt" ? plantById(editor.project, a) : undefined;
    const point = plant?.points?.find((q) => q.name === n.join("|"));
    return plant && point ? { plant, point } : undefined;
  });
  const modPicked = $derived(!sel.size && editor.designPick.plant.length === 1 ? editor.project.plant.find((p) => p.id === editor.designPick.plant[0] && p.module) : undefined);
  const ctrlOf = (m: PlantItem | undefined): Controller | undefined => controllers.find((c) => c.slots.some((s) => s.module === m?.id));
  const ctrlNow = $derived(ctrlOf(chanPicked?.module ?? modPicked) ?? controllers.find((c) => c.id === editor.designPick.controller) ?? controllers[0]);
  let ofIt: "point" | "channel" = $state("point");
  const sideNow = $derived(ptPicked && chanPicked ? ofIt : ptPicked ? "point" : "channel");
  const ptRow = $derived<PRow | undefined>(ptPicked ? { id: `${ptPicked.plant.id}:${ptPicked.point.name}`, plant: ptPicked.plant.id, point: ptPicked.point.name, first: ptPicked.plant.points?.[0] === ptPicked.point } : undefined);
  const dots = $derived.by(() => {
    const out = new Map<string, Dots>();
    if (!ptPicked) return out;
    const its = findingsByPlant(editor.findings).get(ptPicked.plant.id) ?? [];
    (ptPicked.plant.points ?? []).forEach((q, i) => out.set(`${ptPicked.plant.id}:${q.name}`, rowDots(editor.project, ptPicked.plant, q, i === 0, its)));
    return out;
  });
  const order = PLANT_COLS.map((c) => c.key);
  let col: PCol = $state("tag");
  let patterns: { plant: string } | null = $state(null);
  let systemsAt: { at: string } | null = $state(null);
  let termsFor = $state("");
  $effect(() => {
    const id = editor.terminalsAsk;
    if (id && plantById(editor.project, id)?.module) ((termsFor = id), (editor.terminalsAsk = ""));
  });

  /** A channel's line: the point on it, its signal after; its ▾ those still to allocate that it takes. */
  function line(m: PlantItem, ch: IoPoint): GridRow {
    const id = chKey(m.id, ch.name);
    const on = onAt.get(id);
    const mk = markOf(id);
    return {
      id,
      category: "",
      label: ch.name,
      value: on ? ptKey(on) : "",
      ...(on ? { shown: [`${plantLabel(on.plant)} ${on.point.name}`, channelSays(editor.project, m, ch, on.point)].filter(Boolean).join(" · ") } : {}),
      // The exception alone (E793): straight to the channel is the usual, and says nothing.
      ...(on?.point.goesTo === "relay" ? { icon: { name: "relay", says: "Via a relay: the channel works a relay in the panel, or a relay works it" } } : {}),
      editor: { kind: "pick", from: () => choose(m, ch), ...(ch.label ? { placeholder: `spare · ${ch.label}` } : {}), find: "Find a point…" },
      why: "The point on this channel. Its drop-down holds the points to allocate that it takes; a point drags on to it, to another and off",
      ...(mk ? { check: { level: mk.level === "error" ? ("error" as const) : ("warning" as const), why: mk.said } } : {}),
    };
  }
  /** The points a channel can be given: those to allocate that it takes, by system. */
  function choose(m: PlantItem, ch: IoPoint): GridOption[] {
    const on = onAt.get(chKey(m.id, ch.name));
    // What the drawing brings to it first (v0.9 E890), one said to stay in the panel among them.
    const its = pointsWiredTo(editor.project, m, ch);
    const first = new Set(its.map((x) => x.point));
    return [
      ...(on ? [{ value: "", label: "Take it off", says: `${plantLabel(on.plant)} ${on.point.name}, back to Unallocated` }] : []),
      ...its.map((x) => ({ value: `${x.plant.id}|${x.point.name}`, label: `${plantLabel(x.plant)} ${x.point.name}`, says: [wiredSays(x.w), x.plant.description].filter(Boolean).join(" · "), group: WIRED })),
      ...left.filter((u) => !first.has(u.point) && !wontTake(editor.project, m, ch, u.point)).map((u) => ({ value: `${u.plant.id}|${u.point.name}`, label: `${plantLabel(u.plant)} ${u.point.name}`, says: [pointType(u.point.form), u.point.signal, u.plant.description].filter(Boolean).join(" · "), group: u.plant.system || "No system" })),
    ];
  }
  /** Picked from its ▾: on it, what was there back to allocate. */
  function give(id: string, value: string) {
    const [, m = "", ...n] = id.split("|");
    const was = onAt.get(id);
    const [pl = "", ...q] = value.split("|");
    editor.apply((p) => {
      if (was) allocate(p, was.plant.id, was.point.name, null);
      if (value) putOnChannel(p, pl, q.join("|"), { module: m, channel: n.join("|") });
    });
    if (value) s.hold([pointKey(pl, q.join("|"))]);
    sel = new Set([id]);
    pickTo(id);
  }
  function takeOff() {
    const them = carriedNow().filter((c) => plantById(editor.project, c.plant)?.points?.find((q) => q.name === c.point)?.channel);
    if (!them.length) return editor.flash("Nothing's on a channel there");
    if (editor.apply((p) => them.forEach((c) => allocate(p, c.plant, c.point, null)))) editor.flash(`${them.length === 1 ? "It's" : `${them.length} points are`} off ${them.length === 1 ? "its channel" : "their channels"}`);
  }
  function rowKey(r: GridRow, e: KeyboardEvent): boolean {
    const target = e.target === e.currentTarget;
    if (!target) return false;
    const mine = [...sel].flatMap((id) => proposed(id) ?? []);
    if (e.key === "Enter" && mine.length && !s.again) return e.preventDefault(), s.take(mine), true;
    if ((e.key === "Delete" || e.key === "Backspace") && mine.length) return e.preventDefault(), s.leaveOut(mine.map((l) => pointKey(l.plant, l.point))), true;
    if (e.key === "Delete" || e.key === "Backspace") return e.preventDefault(), takeOff(), true;
    if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return false;
    e.preventDefault();
    const all = channelIds.filter(passes);
    const to = all[all.indexOf(r.id) + (e.key === "ArrowDown" ? 1 : -1)];
    if (!to) return true;
    if (held(e, "grid-range")) sel = new Set([...sel, to]);
    else ((sel = new Set([to])), (anchor = to), pickTo(to));
    void tick().then(() => view?.querySelector<HTMLElement>(`[data-row="${CSS.escape(to)}"]`)?.focus());
    return true;
  }

  /** What a host has (E751): its power, and each port with the network that leaves it. */
  function has(m: PlantItem): { name: string; on: string; why: string; faint?: boolean }[] {
    const power = (["in", "out"] as const).flatMap((d) => (powerPoint(m, d) ? [{ name: powerPoint(m, d)!.name, on: powerText(m, d), why: "Its terminals", faint: true }] : []));
    return [
      ...power,
      ...portsOf(m).map((q) => {
        const net = (editor.project.networks ?? []).find((n) => n.port?.plant === m.id && n.port.group === q.name);
        return { name: q.name, on: net ? [net.name, net.protocol].filter(Boolean).join(" · ") : "", why: net ? `${net.name} leaves it: set in Network, or by its wiring` : "No network leaves it yet: set in Network, or by its wiring" };
      }),
    ];
  }
  const full = (m: PlantItem) => { const c = chans(m); const n = c.length ? 0 : portsOf(m).length; return c.length ? `${c.filter((q) => onAt.has(chKey(m.id, q.name))).length} of ${c.length}` : n ? `${n} port${n === 1 ? "" : "s"}` : ""; };
  /** What its channels are, each kind once: *DI*, *UIO*. */
  const typesOf = (m: PlantItem) => [...new Set(chans(m).map((q) => channelKind(m, q)).filter((k): k is NonNullable<typeof k> => !!k))];
  /** A module by its tag, or before it has one, its place on the rail. */
  /** A module on this page is its slot (ruled 30 Dec 2026, 14:34); its tag, where it's drawn, is after it in its card's heading. */
  const nameOf = (m: PlantItem) => `Slot ${(ctrlOf(m)?.slots.findIndex((x) => x.module === m.id) ?? 0) + 1}`;
  const ctrlName = (c: Controller) => [modulesOf(editor.project, c).some((m) => m.tag) ? controllerTag(editor.project, c) : "", c.description || "Controller"].filter(Boolean).join(" ");
  /**
   * The modules on a grid, in the rail's order (ruled 30 Dec 2026, 12:50): left to right, a row more starting under the
   * whole of the last, so the sixth is never under the first as if it were the second.
   */
  const slotsOf = (c: Controller) =>
    c.slots.flatMap((sl, i) => {
      const m = sl.module ? plantById(editor.project, sl.module) : undefined;
      return quick.length && !(m && chans(m).some((q) => passes(chKey(m.id, q.name)))) ? [] : [i];
    });
  /** A module's head and edge in what it is (ruled 30 Dec 2026, 12:50): its IO type's colour, each in turn where it's of more than one. */
  const TONE: Record<string, [string, string]> = { DI: ["--accent", "--picked"], DO: ["--warn", "--warn-bg"], AI: ["--good", "--good-bg"], AO: ["--violet", "--violet-bg"], UI: ["--cyan", "--cyan-bg"], UIO: ["--cyan", "--cyan-bg"] };
  const toned = (m: PlantItem) => {
    const ts = typesOf(m).flatMap((t) => (TONE[t] ? [TONE[t]!] : []));
    const at = (k: 0 | 1) => (ts.length === 1 ? `var(${ts[0]![k]})` : `linear-gradient(90deg, ${ts.map((t, i) => `var(${t[k]}) ${Math.round((100 * i) / ts.length)}% ${Math.round((100 * (i + 1)) / ts.length)}%`).join(", ")})`);
    return ts.length ? `--head: ${at(1)}; --edge: ${at(0)}; --line-m: var(${ts[0]![0]})` : "";
  };
  let shut: Record<string, boolean> = $state({});
  function clearAll(ids: string[]) {
    let n = 0;
    if (editor.apply((p) => { for (const x of p.plant) for (const q of x.points ?? []) if (q.channel && ids.includes(q.channel.module)) (allocate(p, x.id, q.name, null), n++); })) editor.flash(n ? `${n} point${n === 1 ? "" : "s"} back to Unallocated` : "Nothing's on a channel there");
  }
  function removeModule(m: PlantItem) {
    const c = ctrlOf(m);
    const i = c?.slots.findIndex((s) => s.module === m.id) ?? -1;
    if (!c || i < 0) return;
    const n = chans(m).filter((q) => onAt.has(chKey(m.id, q.name))).length;
    const was = nameOf(m);
    if (editor.apply((p) => removeSlot(p, c.id, i))) ((editor.designPick = { plant: [] }), editor.flash(`${was} deleted, every view of it${n ? `, ${n} point${n === 1 ? "" : "s"} back to Unallocated` : ""}`, { label: "Undo", run: () => editor.undo() }, { timed: true }));
  }
  function removeController(c: Controller) {
    if (editor.apply((p) => deleteController(p, c.id))) ((editor.designPick = { plant: [] }), editor.flash(`${c.description || "The controller"} deleted, its modules with it`, { label: "Undo", run: () => editor.undo() }, { timed: true }));
  }
</script>

<svelte:window onkeydown={(e) => e.key === "Escape" && s.on && !drag.on && !e.defaultPrevented && !(e.target as HTMLElement).closest?.("input, select, textarea, [role=dialog]") && (editor.open.designSuggest = false)} />
<div class="ctl" class:carry={drag.lot.length > 0} bind:this={view}>
  <GridShell store="controller" {tests} bind:quick bind:panel onclear={() => (quick = [])}>
    {#snippet tools()}{@render actions?.()}{/snippet}
    {#snippet grid()}
      <div class="work">
        <!-- What's to allocate: dropped on, what's carried comes off its channel. -->
        <aside class="un" data-drop="off" class:lit={drag.over === "off" && !!drag.plan?.ok}>
          <div class="unhead"><strong>Unallocated</strong><span class="n">{narrowed ? `${leftShown.length} of ${left.length}` : left.length}</span><input type="search" placeholder="Find…" bind:value={find} aria-label="Find a point to allocate" /><FoldAllButton compact expands={!!systems.length && systems.every((g) => folded[g.name])} disabled={!systems.length} onclick={() => { const open = systems.every((g) => folded[g.name]); folded = open ? {} : Object.fromEntries(systems.map((g) => [g.name, true])); }} /></div>
          <!-- Narrowed by IO type, system and signal: any of each, all together. -->
          <div class="facets" role="group" aria-label="Which of them">
            {#each facets("type") as t (t.v)}<button class="ft {t.v.toLowerCase()}" class:on={only.type.includes(t.v)} class:none={!t.n} aria-pressed={only.type.includes(t.v)} title="Only {t.v}. Several together show them all" onclick={() => flip("type", t.v)}>{t.v} <b>{t.n}</b></button>{/each}
            {#each ["system", "signal"] as const as f (f)}
              <span use:dismiss={{ isOpen: () => facetOpen === f, close: () => (facetOpen = "") }}>
                <button class="fl" class:on={only[f].length > 0} aria-haspopup="menu" aria-expanded={facetOpen === f} title={only[f].length ? only[f].join(", ") : `Only some ${f}s`} onclick={(e) => openFacet(e, f)}>{f === "system" ? "System" : "Signal"}{only[f].length ? ` ${only[f].length}` : ""} ▾</button>
                {#if facetOpen === f}
                  <div class="flist" role="menu" use:fixedAt={facetAt}>
                    {#each facets(f) as x (x.v)}<label class:none={!x.n}><input type="checkbox" checked={only[f].includes(x.v)} onchange={() => flip(f, x.v)} /><span>{x.v}</span><b>{x.n}</b></label>{/each}
                  </div>
                {/if}
              </span>
            {/each}
            {#if narrowed}<button class="fl clear" onclick={showAll} title="Every point still to allocate">Clear</button>{/if}
          </div>
          <div class="unlist" data-dragscroll>
            {#if drawn.length && !s.on}
              {@const [n, kept] = [drawn.length, drawn.filter((x) => x.point.goesTo === "panel").length]}
              <p class="none drawn">{n === 1 ? "One point is" : `${n} points are`} drawn to a channel and not on it{kept === n ? `: ${n === 1 ? "it's" : "they're"} set Panel only` : kept ? `, ${kept} set Panel only` : ""}. <button class="link" onclick={putDrawn} title="Each on the channel its wire comes to, by its relay where it's by one. One undo">{n === 1 ? "Put it there" : "Put them there"}</button></p>
            {/if}
            {#each systems as g (g.name)}
              <div class="sys" role="button" tabindex="-1" aria-expanded={!folded[g.name]} title="Drag it to take all {g.them.length} of its points; press it to fold it"
                onpointerdown={(e) => drag.press(e, () => ((sel = new Set(g.them.map(ptKey))), g.them.map((u) => ({ plant: u.plant.id, point: u.point.name }))))}
                onclick={() => (folded = { ...folded, [g.name]: !folded[g.name] })} onkeydown={(e) => e.key === "Enter" && (folded = { ...folded, [g.name]: !folded[g.name] })}>
                <span class="tri">{folded[g.name] ? "▸" : "▾"}</span><span class="sname">{g.name}</span><span class="n">{g.them.length}</span>
              </div>
              {#if !folded[g.name]}
                {#each g.them as u (ptKey(u))}
                  {@const k = ptKey(u)}
                  {@const why = noChannelReason(editor.project, u.point)}
                  <div class="pt" class:picked={sel.has(k)} class:stuck={!!why} data-key={k} role="button" tabindex="-1" title={why ? `No channel takes it now: ${why}` : `${u.plant.description || plantLabel(u.plant)}. Drag it onto a channel; Ctrl or Shift picks several`}
                    onpointerdown={(e) => down(e, k)} onclick={() => clicked(k)} onkeydown={(e) => e.key === "Enter" && pickTo(k)}>
                    <TypeBadge type={pointType(u.point.form)!} /><span class="tag">{plantLabel(u.plant)}</span><span class="pn">{u.point.name}</span>
                    {#if s.on}{@const at = s.byPoint.get(pointKey(u.plant.id, u.point.name))}{@const mod = at?.channel && plantById(editor.project, at.channel!.module)}
                      {#if mod}<span class="sig to">{nameOf(mod)} {at!.channel!.point}</span>
                      {:else if at}<span class="sig bad" title={at.why}>no room</span>
                      {:else}<button class="sig back" title={s.off.has(u.plant.inPanel ? "\u0000panel" : (u.plant.system ?? "")) ? "Its system's left out: tick it at the right" : "Left out: press to have it placed again"} onpointerdown={(e) => e.stopPropagation()} onclick={(e) => (e.stopPropagation(), s.putBack([pointKey(u.plant.id, u.point.name)]))}>left out</button>{/if}
                    {:else}<span class="sig">{signalSaid(editor.project, u.plant, u.point)}</span>{/if}
                  </div>
                {/each}
              {/if}
            {:else}
              <p class="none">{left.length ? "None of them match. Clear shows them all." : "Every point that needs a channel has one. Drag one here to take it off."}</p>
            {/each}
          </div>
        </aside>
        <div class="mods" data-dragscroll>
          {#if !controllers.length}
            <div class="empty"><p>This panel has no controller yet. A panel has one: anything outside it is plant.</p><button onclick={() => editor.apply((p) => void addController(p, "Panel controller"))}>Add the controller</button></div>
          {/if}
          {#each controllers as c (c.id)}
            {@const mods = modulesOf(editor.project, c)}
            {@const all = mods.flatMap((m) => chans(m).map((q) => chKey(m.id, q.name)))}
            <section data-drop="controller|{c.id}">
              <div class="chead" class:lit={drag.over === `controller|${c.id}` && !!drag.plan?.ok} class:picked={!sel.size && !editor.designPick.plant.length && editor.designPick.controller === c.id} role="button" tabindex="-1" title="Its settings. Points dropped here go to the next free channels, as Suggest would have them" onclick={() => ((sel = new Set()), (editor.designPick = { plant: [], controller: c.id }))} onkeydown={() => {}}>
                <strong>{ctrlName(c)}</strong>
                <span class="dim">{mods.length} module{mods.length === 1 ? "" : "s"} · {all.filter((k) => onAt.has(k)).length} of {all.length} channels used</span>
                {#if s.on}<span class="sug">{s.moves ? `${s.moves} suggested` : "nothing to suggest"}</span>{/if}
                <span class="fold" role="presentation" onclick={(e) => e.stopPropagation()}><FoldAllButton compact expands={!!mods.length && mods.every((m) => shut[m.id])} disabled={!mods.length} onclick={() => { const open = mods.every((m) => shut[m.id]); shut = { ...shut, ...Object.fromEntries(mods.map((m) => [m.id, !open])) }; }} /></span>
              </div>
              <div class="cards">
                {#each slotsOf(c) as i (c.slots[i]!.module ?? `spare-${i}`)}
                  {@const m = mods.find((x) => x.id === c.slots[i]!.module)}
                  {#if m}
                    {@const key = `module|${m.id}`}
                    {@const rows = shut[m.id] ? [] : chans(m).filter((q) => passes(chKey(m.id, q.name))).map((q) => line(m, q))}
                    {@const mk = marks.get(m.id)}
                      <div class="mod" class:on={modPicked?.id === m.id} class:shut={shut[m.id]} style={toned(m)} class:before={drag.slot && drag.slotTo === i} class:after={drag.slot && drag.slotTo === i + 1 && i === c.slots.length - 1} class:lifted={drag.slot?.from === i && drag.slot.controller === c.id} data-slot="{c.id}|{i}" data-drop={key}>
                        <div class="mhead" class:lit={drag.over === key && !!drag.plan?.ok} role="button" tabindex="-1" title="Its settings. Drag it to move it along the rail; points dropped on it take its next free channels"
                          onpointerdown={(e) => !(e.target as HTMLElement).closest("button") && drag.pressSlot(e, c.id, i)} onclick={() => ((sel = new Set()), (editor.designPick = { plant: [m.id] }))} onkeydown={() => {}}>
                          <button class="tri" onclick={(e) => (e.stopPropagation(), (shut = { ...shut, [m.id]: !shut[m.id] }))} aria-label={shut[m.id] ? "Open its channels" : "Fold its channels"} title={shut[m.id] ? "Open its channels" : "Fold its channels"}>{shut[m.id] ? "▸" : "▾"}</button>
                          <strong>{nameOf(m)}</strong>
                          <span class="dim ty">{moduleTypeName(m.module!)}{m.tag ? ` · ${m.tag}` : ""}{slotAddress(editor.project, c, i) !== i + 1 ? ` · address ${slotAddress(editor.project, c, i)}` : ""}</span>
                          {#each typesOf(m) as t (t)}<TypeBadge type={t} />{/each}
                          {#if s.on && !s.again && givenTo(m).length}{@const them = givenTo(m)}<button class="takeit" onclick={(e) => (e.stopPropagation(), s.take(them))} title="Take these {them.length} by themselves; the rest stay suggested">Take {them.length}</button>{/if}
                          <span class="n">{full(m)}</span>
                          {#if mk}<span class="dot" class:err={mk.level === "error"} role="img" aria-label="Something on it" title="" use:dotSays={{ said: mk.said, level: mk.level }}></span>{/if}
                        </div>
                        {#if rows.length}
                          <PropGrid {rows} plain bare {sel} onchange={give} onrowdown={(r, e) => !(e.target as HTMLElement).closest("button") && (down(e, r.id), (e.currentTarget as HTMLElement).focus({ preventScroll: true }))} onrowclick={(r) => clicked(r.id)} onrowkey={rowKey} ghost={(r) => ghostOf(r.id)} droppable={(r) => takes.has(r.id)} insertAt={drag.over.startsWith("insert|") && drag.plan?.ok ? `channel|${drag.over.slice(7)}` : undefined} label="{nameOf(m)}'s channels" />
                        {/if}
                        {#if !shut[m.id] && !moduleType(m.module!.type).channels && !quick.length}
                          <!-- What a host has (E751): each port and the network that leaves it, as a channel has its point. -->
                          {#each has(m) as r (r.name)}<div class="hrow" title={r.why}><span>{r.name}</span><span class:faint={r.faint}>{r.on}</span></div>
                          {:else}{#if !rows.length}<p class="none">Nothing set up on it yet. <button class="small" onclick={() => ((editor.designPick = { plant: [m.id] }), (termsFor = m.id))}>Set it up</button></p>{/if}{/each}
                        {:else if !shut[m.id] && !rows.length}<p class="none">No channels</p>{/if}
                      </div>
                  {:else}
                    <div class="mod spare" class:before={drag.slot && drag.slotTo === i} data-slot="{c.id}|{i}" role="button" tabindex="-1" class:picked={editor.designPick.controller === c.id && editor.designPick.slot === i} onpointerdown={(e) => drag.pressSlot(e, c.id, i)} onclick={() => ((sel = new Set()), (editor.designPick = { plant: [], controller: c.id, slot: i }))} onkeydown={() => {}}>Spare slot</div>
                  {/if}
                {/each}
                {#if !c.slots.length}<p class="none">No modules yet: <strong>+ Module</strong> adds them, in rail order.</p>{/if}
              </div>
            </section>
          {/each}
        </div>
      </div>
    {/snippet}
    {#snippet side()}
      {#if s.on}
        <div class="which" role="tablist">
          <button role="tab" aria-selected={atSuggest} class:on={atSuggest} onclick={() => (atSuggest = true)}>Suggest</button>
          <button role="tab" aria-selected={!atSuggest} class:on={!atSuggest} onclick={() => (atSuggest = false)}>{sel.size > 1 ? `${sel.size} picked` : ptPicked ? plantLabel(ptPicked.plant) : chanPicked ? `${chanPicked.channel.name} on ${nameOf(chanPicked.module)}` : modPicked ? nameOf(modPicked) : "Details"}</button>
        </div>
      {/if}
      {#if s.on && atSuggest}<SuggestPanel {editor} {s} {nameOf} />
      {:else if sel.size > 1}
        {@const them = carriedNow()}
        <div class="shead"><strong>{sel.size} {picked.startsWith("pt") || [...sel][0]!.startsWith("pt") ? "points" : "channels"} picked</strong><span class="dim">{them.length} with a point: drag them together</span></div>
        <div class="acts">
          <button onclick={() => suggestHere(editor, them)}>Suggest for these</button>
          <button onclick={takeOff}>Take them off</button>
        </div>
      {:else if ptPicked || chanPicked}
        {#if chanPicked}
          <div class="which" role="tablist">
            {#if ptPicked}<button role="tab" aria-selected={sideNow === "point"} class:on={sideNow === "point"} onclick={() => (ofIt = "point")}>Its point</button>{/if}
            <button role="tab" aria-selected={sideNow === "channel"} class:on={sideNow === "channel"} onclick={() => (ofIt = "channel")}>{chanPicked.channel.name} on {nameOf(chanPicked.module)}</button>
          </div>
        {/if}
        <div class="sbody">
          {#if sideNow === "point" && ptRow}
            <RowPanel {editor} rows={[ptRow]} {col} {order} {dots} onclose={() => (panel = false)} onrows={() => {}} onat={(_id, c) => (col = c)} onpattern={(id) => (patterns = { plant: id })} onsystems={(at) => (systemsAt = { at })} />
          {:else if chanPicked && ctrlNow}
            {#key picked}<ModuleSetUp {editor} ctrl={ctrlNow} module={chanPicked.module} channel={chanPicked.channel} {choose} />{/key}
          {/if}
        </div>
      {:else if ctrlNow}
        <div class="shead">
          {#if modPicked}<strong>{nameOf(modPicked)}</strong><span class="dim">{[moduleTypeName(modPicked.module!), modPicked.tag, chans(modPicked).length ? `${full(modPicked)} used` : full(modPicked)].filter(Boolean).join(" · ")}</span>
          {:else if editor.designPick.slot !== undefined}<strong>Spare slot</strong>
          {:else}<strong>{ctrlName(ctrlNow)}</strong><span class="dim">The controller</span>{/if}
        </div>
        <div class="acts">
          {#if modPicked}
            <button onclick={() => clearAll([modPicked!.id])} title="Every point on it back to Unallocated">Take all off</button>
            <button class="danger" onclick={() => removeModule(modPicked!)}>Delete</button>
          {:else if editor.designPick.slot === undefined}
            <button onclick={() => clearAll(ctrlNow!.slots.flatMap((s) => (s.module ? [s.module] : [])))} title="Every point back to Unallocated">Take all off</button>
            <button class="danger" onclick={() => removeController(ctrlNow!)}>Delete</button>
          {/if}
        </div>
        <div class="sbody">{#key `${ctrlNow.id}|${modPicked?.id}|${editor.designPick.slot}`}<ModuleSetUp {editor} ctrl={ctrlNow} module={modPicked} slot={modPicked ? undefined : editor.designPick.slot} onsave={(id) => editor.apply((p) => void saveModuleDevice(p, id))} />{/key}</div>
      {/if}
    {/snippet}
  </GridShell>
</div>
{#if drag.on}
  <div class="tip" class:no={!!drag.plan && !drag.plan.ok} style:left="{drag.x + 14}px" style:top="{drag.y + 14}px" role="status">
    {#if drag.slot}{@const s = controllers.find((x) => x.id === drag.slot!.controller)?.slots[drag.slot.from]}{@const m = editor.project.plant.find((p) => p.id === s?.module)}<strong>{m ? nameOf(m) : "Spare slot"}</strong>{#if drag.slotTo !== null}<span>to place {(drag.slotTo > drag.slot.from ? drag.slotTo - 1 : drag.slotTo) + 1}</span>{/if}
    {:else}{@const p = editor.project.plant.find((x) => x.id === drag.lot[0]!.plant)}<strong>{drag.lot.length === 1 && p ? `${plantLabel(p)} ${drag.lot[0]!.point}` : `${drag.lot.length} points`}</strong>{#if drag.plan}<span>{drag.plan.says}</span>{/if}{/if}
  </div>
{/if}
{#if termsFor}{@const m = plantById(editor.project, termsFor)}{#if m}<Modal title="{nameOf(m)}: its terminals" store="moduleTerms" width={1020} onclose={() => (termsFor = "")}><ModuleTerminals {editor} id={termsFor} /></Modal>{/if}{/if}
{#if patterns}{#key patterns.plant}<PatternsWindow {editor} plant={patterns.plant} onclose={() => (patterns = null)} />{/key}{/if}
{#if editor.open.placeSheets}<PlaceSheets {editor} onclose={() => (editor.open.placeSheets = false)} />{/if}
{#if systemsAt}{#key systemsAt}<SystemsWindow {editor} at={systemsAt.at} onclose={() => (systemsAt = null)} />{/key}{/if}

<style>
  .ctl {
    height: 100%;
    min-height: 0;
  }
  .work {
    display: flex;
    min-height: 0;
    height: 100%;
  }
  .un {
    flex: none;
    width: 304px;
    display: flex;
    flex-direction: column;
    min-height: 0;
    border-right: 1px solid var(--line);
    font-size: 12px;
  }
  .un.lit {
    box-shadow: inset 0 0 0 2px var(--accent);
  }
  .unhead {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 8px 10px;
    border-bottom: 1px solid var(--line);
    font-size: 13px;
  }
  .unhead input {
    flex: 1;
    min-width: 0;
    height: 24px;
    font-size: 12px;
  }
  .n {
    color: var(--text-3);
    font-size: 11.5px;
    white-space: nowrap;
  }
  .facets {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 3px;
    padding: 6px 10px;
    border-bottom: 1px solid var(--line);
  }
  .facets button {
    height: 21px;
    padding: 0 5px;
    border: 1px solid color-mix(in srgb, var(--ft, var(--line-strong)) 55%, transparent);
    border-radius: 4px;
    background: none;
    color: var(--ft, var(--text-2));
    font-size: 11px;
  }
  .facets button:hover {
    background: var(--hover);
  }
  .facets button.on {
    border-color: var(--ft, var(--accent));
    background: var(--ftb, var(--picked));
  }
  .facets b {
    font-weight: 600;
  }
  .facets .none {
    opacity: 0.45;
  }
  .ft.di {
    --ft: var(--accent);
    --ftb: var(--picked);
  }
  .ft.do {
    --ft: var(--warn);
    --ftb: var(--warn-bg);
  }
  .ft.ai {
    --ft: var(--good);
    --ftb: var(--good-bg);
  }
  .ft.ao {
    --ft: var(--violet);
    --ftb: var(--violet-bg);
  }
  .facets .clear {
    border-color: transparent;
    color: var(--accent);
  }
  .flist {
    position: fixed;
    z-index: var(--z-popup);
    display: flex;
    flex-direction: column;
    min-width: 190px;
    max-width: 300px;
    max-height: 320px;
    overflow: auto;
    padding: 4px 0;
    background: var(--panel);
    border: 1px solid var(--line-strong);
    border-radius: 5px;
    box-shadow: 0 6px 16px var(--shadow);
  }
  .flist label {
    display: flex;
    align-items: center;
    gap: 7px;
    padding: 4px 10px;
    font-size: 12px;
  }
  .flist label:hover {
    background: var(--hover);
  }
  .flist span {
    flex: 1;
  }
  .flist b {
    color: var(--text-3);
    font-weight: 400;
  }
  .unlist {
    flex: 1;
    min-height: 0;
    overflow: auto;
    padding-bottom: 20px;
  }
  .sys,
  .pt {
    display: flex;
    align-items: center;
    gap: 6px;
    height: 26px;
    padding: 0 10px;
    border-bottom: 1px solid var(--line);
    cursor: grab;
    user-select: none;
    touch-action: none;
  }
  .sys {
    background: var(--raised);
    font-weight: 600;
  }
  .sname {
    flex: 1;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .pt {
    padding-left: 22px;
  }
  .pt:hover {
    background: var(--hover);
  }
  .pt.picked {
    background: var(--picked);
  }
  .pt.stuck {
    color: var(--text-3);
  }
  .tag {
    font-weight: 600;
    white-space: nowrap;
  }
  .pn {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .sig {
    margin-left: auto;
    color: var(--text-3);
    white-space: nowrap;
  }
  .sig.to {
    color: var(--accent);
    font-style: italic;
  }
  .sig.bad {
    color: var(--warn);
  }
  .sig.back {
    height: 20px;
    padding: 0 4px;
    border: 0;
    background: none;
    font-size: 12px;
    text-decoration: underline dotted;
  }
  .sug {
    color: var(--accent);
    font-size: 12px;
    font-style: italic;
  }
  .takeit {
    height: 20px;
    padding: 0 7px;
    border: 1px solid var(--accent);
    border-radius: 4px;
    background: none;
    color: var(--accent);
    font-size: 11.5px;
  }
  .takeit:hover {
    background: var(--picked);
  }
  .tri {
    width: 12px;
    padding: 0;
    border: 0;
    background: none;
    color: var(--text-3);
    font-size: 11px;
  }
  .none {
    margin: 0;
    padding: 8px 10px;
    color: var(--text-3);
    font-size: 12px;
  }
  .mods {
    flex: 1;
    min-width: 0;
    overflow: auto;
    padding: 0 10px 30px;
  }
  section {
    min-height: 100%;
  }
  .chead {
    display: flex;
    align-items: baseline;
    gap: 10px;
    padding: 9px 4px;
    cursor: default;
  }
  .chead .fold {
    align-self: center;
    margin-left: auto;
  }
  .chead.picked strong,
  .chead:hover strong {
    color: var(--accent);
  }
  .chead.lit {
    box-shadow: inset 0 0 0 2px var(--accent);
    border-radius: 4px;
  }
  .dim {
    color: var(--text-3);
    font-size: 12px;
  }
  /* A row's modules are as tall as its tallest, so what's under a short one is plainly its own place; one that's folded is
     its heading and no more, and a row of them closes up (30 Dec 2026, 18:45). */
  .cards {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(286px, 1fr));
    gap: 12px 10px;
  }
  .drawn {
    border-bottom: 1px solid var(--line);
    color: var(--text-2);
  }
  .cards > .none {
    grid-column: 1 / -1;
  }
  .mod.on {
    outline: 2px solid var(--accent);
  }
  .mod {
    position: relative;
    border: 1px solid color-mix(in srgb, var(--line-m, var(--line-strong)) 60%, var(--line-strong));
    border-radius: 5px;
    background: var(--panel);
    min-width: 0;
  }
  .mod.shut {
    align-self: start;
  }
  .mod.lifted {
    opacity: 0.4;
  }
  .mod.before::before,
  .mod.after::after {
    content: "";
    position: absolute;
    top: 0;
    bottom: 0;
    width: 3px;
    border-radius: 2px;
    background: var(--accent);
  }
  .mod.before::before {
    left: -8px;
  }
  .mod.after::after {
    right: -8px;
  }
  .mod.spare {
    padding: 8px 10px;
    border-style: dashed;
    color: var(--text-3);
    font-size: 12px;
    cursor: grab;
  }
  .mhead {
    display: flex;
    align-items: center;
    gap: 6px;
    position: relative;
    height: 30px;
    padding: 0 8px;
    background: var(--head, var(--raised));
    border-radius: 4px 4px 0 0;
    font-size: 12.5px;
    cursor: grab;
    user-select: none;
    touch-action: none;
  }
  .mhead::after {
    content: "";
    position: absolute;
    left: 0;
    right: 0;
    bottom: 0;
    height: 1px;
    background: var(--edge, var(--line));
  }
  .mhead .dim,
  .mhead .n {
    color: var(--text-2);
  }
  .mod.spare.picked {
    background: var(--picked);
  }
  .mhead.lit {
    box-shadow: inset 0 0 0 2px var(--accent);
  }
  .ty {
    flex: 1;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    font-size: 11.5px;
  }
  .dot {
    position: relative;
    width: 7px;
    height: 7px;
    border-radius: 50%;
    background: var(--warn);
  }
  .dot::after {
    content: "";
    position: absolute;
    inset: -6px;
  }
  .dot.err {
    background: var(--error);
  }
  .hrow {
    display: grid;
    grid-template-columns: minmax(64px, 28%) 1fr;
    align-items: center;
    height: 26px;
    padding: 0 10px;
    border-top: 1px solid var(--line);
    font-size: 12px;
  }
  .hrow .faint {
    color: var(--text-3);
  }
  .mod :global(.bare .row) {
    --label-w: 54px;
    cursor: grab;
    touch-action: none;
  }
  .mod :global(.bare .row:hover) {
    background: var(--hover);
  }
  .mod :global(.bare .row.picked) {
    background: var(--picked);
  }
  /* While points are carried, only what takes them stands out. */
  .carry .mod :global(.bare .row:not(.lit)) {
    opacity: 0.35;
  }
  .carry .mod :global(.bare .row.lit) {
    background: none;
    box-shadow: inset 2px 0 0 var(--accent);
  }
  .carry .mod :global(.bare .row:has(.ghosted.in)) {
    background: var(--picked);
  }
  :global(body.carrying),
  :global(body.carrying *) {
    cursor: grabbing !important;
    user-select: none !important;
  }
  .tip {
    position: fixed;
    z-index: 2000;
    pointer-events: none;
    display: flex;
    flex-direction: column;
    max-width: 320px;
    padding: 5px 9px;
    border: 1px solid var(--accent);
    border-radius: 5px;
    background: var(--panel);
    box-shadow: 0 6px 16px var(--shadow);
    font-size: 12px;
  }
  .tip span {
    color: var(--text-2);
  }
  .tip.no {
    border-color: var(--warn);
  }
  .tip.no span {
    color: var(--warn);
  }
  .shead {
    display: flex;
    flex-direction: column;
    padding: 10px 12px 6px;
  }
  .acts {
    display: flex;
    gap: 6px;
    padding: 2px 12px 8px;
    border-bottom: 1px solid var(--line);
  }
  .which {
    display: flex;
    gap: 2px;
    padding: 6px 8px 0;
    border-bottom: 1px solid var(--line-strong);
    background: var(--raised);
  }
  .which button {
    height: 28px;
    padding: 0 10px;
    border: 0;
    border-bottom: 2px solid transparent;
    border-radius: 0;
    background: none;
    color: var(--text-2);
    font-size: 12.5px;
  }
  .which .on {
    color: var(--accent);
    font-weight: 600;
    border-bottom-color: var(--accent);
  }
  .sbody {
    flex: 1;
    min-height: 0;
    overflow: auto;
    display: flex;
    flex-direction: column;
  }
  .empty {
    padding: 30px;
    text-align: center;
    color: var(--text-2);
  }
</style>
