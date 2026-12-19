/**
 * Conductors (potentials), DESIGN.md §4: every terminal joined by wire
 * without passing through a component is one conductor with one number.
 * Wires join terminals; terminal blocks carry the conductor straight
 * through. Coils, contacts and other components don't.
 *
 * A busbar is a joint, like a distribution block (design-v0.2 §2): each wire
 * leaving it is its own conductor with its own number. Electrically the
 * busbar still joins them, and busbars on the same distribution are joined
 * on every sheet: `netJoins` lists those joins for simulation and checks.
 *
 * Conductors are derived from the wiring. Recomputing keeps the id and
 * number of each conductor that still exists (matched by the terminals it
 * shares with its old self), so numbers don't jump about while drawing.
 *
 * A jumper across neighbouring terminals of a strip joins their conductors
 * (v0.9 E152), as a wire between them would.
 */
import { EARTH_DIST, type Conductor, type Distribution, type Element, type Page, type Project, type Segment, type TerminalRef, newId, sizeText } from "./model";
import { fieldEnd, isOnEarth } from "./wires";
import { elementById } from "./elementindex";
export { withElementIndex } from "./elementindex";
import { isBar, requireSymbol } from "./symbols";

const key = (r: TerminalRef) => `${r[0]}\u0000${r[1]}`;
const unkey = (k: string): TerminalRef => k.split("\u0000") as TerminalRef;

class UnionFind {
  private parent = new Map<string, string>();
  has(x: string) {
    return this.parent.has(x);
  }
  add(x: string) {
    if (!this.parent.has(x)) this.parent.set(x, x);
  }
  find(x: string): string {
    let r = x;
    while (this.parent.get(r) !== r) r = this.parent.get(r)!;
    let c = x;
    while (c !== r) {
      const n = this.parent.get(c)!;
      this.parent.set(c, r);
      c = n;
    }
    return r;
  }
  union(a: string, b: string) {
    this.add(a);
    this.add(b);
    const ra = this.find(a);
    const rb = this.find(b);
    if (ra !== rb) this.parent.set(ra, rb);
  }
  groups(): string[][] {
    const out = new Map<string, string[]>();
    for (const x of this.parent.keys()) {
      const r = this.find(x);
      out.set(r, [...(out.get(r) ?? []), x]);
    }
    return [...out.values()];
  }
}

/**
 * What's joined (v0.8 E80): the groups of terminals that wires, a part's
 * bridges (a terminal's two sides, a busbar's taps, a plant view's joined
 * pins) and linked link ends make one, each a list of `id\u0000terminal`
 * keys, and a key on each wire. One function for the conductors and for
 * Simulate: Simulate leaves the bridges of the parts `unbridged` says out, so
 * an openable terminal's two sides are pieces of their own.
 *
 * A jumper joins its terminals as a wire would (v0.9 E152), on one side of them: their panel side, where it's drawn
 * (E104), or their other where that's the side they already share. It matters only for a terminal that opens.
 */
export function joinGroups(project: Project, unbridged?: (el: Element) => boolean): { groups: string[][]; segKey: Map<string, string>; jumpers: Map<string, TerminalRef[]> } {
  const uf = new UnionFind();
  /** Segment id → a terminal key on it, to label the segment afterwards. */
  const segKey = new Map<string, string>();
  const parts = new Map<string, Element>();
  const wired = new Map<string, Set<string>>(); // element id → wired terminal names

  for (const page of project.pages) {
    const byId = new Map(page.elements.map((e) => [e.id, e]));
    for (const [id, e] of byId) parts.set(id, e);
    for (const seg of page.segments) {
      const a = key(seg.from);
      const b = key(seg.to);
      // A field link straight between two parts in the panel doesn't carry a number across (v0.8 E66):
      // it's its first end's, and joins the two only electrically (netJoins).
      if (isFieldLink(page, seg, byId)) {
        uf.add(a);
        uf.add(b);
      } else uf.union(a, b);
      segKey.set(seg.id, a);
      for (const r of [seg.from, seg.to]) {
        if (!wired.has(r[0])) wired.set(r[0], new Set());
        wired.get(r[0])!.add(r[1]);
      }
    }
  }

  // Jumpers (v0.9 E152): each joins the terminals it goes across that are still on the drawing.
  const jumpers = new Map<string, TerminalRef[]>();
  for (const j of project.jumpers ?? []) {
    const ts = j.terminals.filter((id) => parts.get(id)?.symbol === "terminal");
    if (ts.length < 2) continue;
    const shared = (side: string) => ts.every((id) => uf.has(key([id, side])) && uf.find(key([id, side])) === uf.find(key([ts[0]!, side])));
    const side = shared("2") && !shared("1") ? "2" : "1";
    const ends = ts.map((id): TerminalRef => [id, side]);
    for (const e of ends) {
      uf.union(key(ends[0]!), key(e));
      wired.set(e[0], (wired.get(e[0]) ?? new Set()).add(side));
    }
    jumpers.set(j.id, ends);
  }

  // Pass the potential through terminal blocks, rails and busbars.
  for (const [elId, names] of wired) {
    const el = parts.get(elId);
    if (!el || unbridged?.(el)) continue;
    const bridged = requireSymbol(el.symbol).bridged?.(el, project) ?? [];
    for (const group of bridged) {
      const present = group.filter((n) => names.has(n));
      for (let i = 1; i < present.length; i++) uf.union(key([elId, present[0]!]), key([elId, present[i]!]));
    }
  }

  // Linked link ends carry the conductor onto the other page (A27).
  for (const page of project.pages) {
    for (const el of page.elements) {
      if (el.symbol !== "link") continue;
      for (const other of el.links) {
        const a = key([el.id, "1"]);
        const b = key([other, "1"]);
        if (uf.has(a) && uf.has(b)) uf.union(a, b);
      }
    }
  }
  return { groups: uf.groups().sort((a, b) => a[0]!.localeCompare(b[0]!)), segKey, jumpers };
}

/**
 * The fused and switched terminals that part their two sides into two wires (v0.8 E219): those with a
 * supply on one side and not the other. The side the supply is on keeps its number; the other side is a
 * wire of its own and takes the terminal's (rule 2). With a supply on neither side, or both, the
 * terminal is one wire, as before: the side current comes in by isn't known, so nothing is parted.
 * Read from the wiring alone, so every edit can read it: a supply is a block or rail assigned one.
 */
export function partedTerminals(project: Project): Set<string> {
  const out = new Set<string>();
  const openable = new Map<string, Element>();
  for (const page of project.pages) for (const el of page.elements) if (isOpenable(el)) openable.set(el.id, el);
  if (!openable.size) return out;
  const tagged = new Set(project.distributions.filter((d) => d.tag !== undefined).map((d) => d.id));
  const onSupply = new Set<string>();
  for (const page of project.pages)
    for (const el of page.elements) if (isBar(el) && typeof el.params.dist === "string" && tagged.has(el.params.dist)) onSupply.add(el.id);
  if (!onSupply.size) return out;
  const { groups } = joinGroups(project, (el) => openable.has(el.id));
  const groupOf = new Map<string, number>();
  const supplied = new Set<number>();
  groups.forEach((g, i) => {
    for (const k of g) {
      groupOf.set(k, i);
      if (onSupply.has(unkey(k)[0])) supplied.add(i);
    }
  });
  for (const [id, el] of openable) {
    // A terminal's two sides are its bridged group's two names.
    const sides = (requireSymbol(el.symbol).bridged?.(el, project) ?? []).flat();
    const pieces = new Set(sides.map((t) => groupOf.get(key([id, t]))).filter((g): g is number => g !== undefined));
    if (pieces.size !== 2) continue;
    const fed = [...pieces].filter((g) => supplied.has(g)).length;
    if (fed === 1) out.add(id);
  }
  return out;
}

const isOpenable = (el: Element) =>
  el.symbol === "terminal" && ["fuse", "disconnect"].includes(String(el.params.function ?? "plain"));

/**
 * A wire whose end has just been moved (v0.9 E233), and the conductor it was. It's the same wire where it goes, so it
 * keeps its number, unless it was a leg of a larger one, which it leaves the number with. Joined to another wire, the
 * larger of the two gives the number, as when one's drawn; as large as each other, or the other with none, it's the
 * moved wire's.
 */
export interface MovedWire {
  wire: string;
  was: Conductor;
}

export function refreshConductors(project: Project, moved?: MovedWire): void {
  const parted = partedTerminals(project);
  const { groups, segKey } = joinGroups(project, parted.size ? (el) => parted.has(el.id) : undefined);
  const at = moved && segKey.get(moved.wire);
  const mine = at ? groups.find((g) => g.includes(at)) : undefined;
  if (moved && mine) {
    const before = new Set(moved.was.terminals.map(key));
    const share = (g: string[]) => g.filter((k) => before.has(k)).length;
    // The end it was moved from is as much its own as what's left's.
    const rest = groups.filter((g) => g !== mine).sort((a, b) => share(b) - share(a))[0];
    const first = rest && share(rest) > share(mine) + 1 ? rest : mine;
    groups.splice(groups.indexOf(first), 1);
    groups.unshift(first);
  }
  const old = project.conductors;
  const oldOf = new Map<string, Conductor>();
  for (const c of old) for (const t of c.terminals) oldOf.set(key(t), c);

  const used = new Set<string>();
  const next: Conductor[] = [];
  const groupOf = new Map<string, Conductor>();
  for (const group of groups) {
    // Reuse the old conductor this group shares most terminals with.
    const votes = new Map<Conductor, number>();
    for (const k of group) {
      const c = oldOf.get(k);
      if (c && !used.has(c.id)) votes.set(c, (votes.get(c) ?? 0) + 1);
    }
    let best: Conductor | null = null;
    for (const [c, n] of votes) if (!best || n > votes.get(best)!) best = c;
    const own = group === mine ? moved!.was : undefined;
    if (own && !used.has(own.id)) {
      const was = old.find((c) => c.id === own.id);
      if (was && best && best !== was && (best.terminals.length <= own.terminals.length || (!best.number && was.number))) best = was;
    }
    const conductor: Conductor = {
      id: best?.id ?? newId("c"),
      number: best?.number ?? "",
      ...(best?.locked ? { locked: true } : {}),
      ...(best?.released ? { released: true } : {}),
      // A leg parted from a larger wire has no number of its own yet, but it's the cable and the size it was.
      ...((best ?? own)?.cable ? { cable: (best ?? own)!.cable! } : {}),
      ...((best ?? own)?.size ? { size: (best ?? own)!.size! } : {}),
      terminals: group.map(unkey),
    };
    used.add(conductor.id);
    next.push(conductor);
    for (const k of group) groupOf.set(k, conductor);
  }
  project.conductors = next;

  for (const page of project.pages) {
    for (const seg of page.segments) {
      const k = segKey.get(seg.id);
      seg.conductor = (k && groupOf.get(k)?.id) || "";
    }
  }
}

/**
 * A field wire with no field part on it, straight between two parts in the panel
 * (v0.8 E66): two boundary terminals' field sides linked below the boundary.
 * Each side keeps its own number; Simulate and the supply checks still see it
 * through `netJoins`. Through plant, nothing changes: a plant's terminals are a
 * part of their own, so wires out to it and back are already two conductors.
 */
export function isFieldLink(page: Page, seg: Segment, byId?: ReadonlyMap<string, Element>): boolean {
  const el = (id: string) => (byId ? byId.get(id) : page.elements.find((e) => e.id === id));
  const a = el(seg.from[0]);
  const b = el(seg.to[0]);
  // A plant view whose plant isn't *In the panel* (v0.8 E353) is out in the field wherever it's drawn.
  const inPanel = (x: Element | undefined) => !!x && x.zone !== "external" && x.symbol !== "supply" && x.symbol !== "link" && x.params.pfield !== true;
  if (!inPanel(a) || !inPanel(b)) return false;
  // Both ends in the panel: field only if set so, or an end on a boundary terminal's field side (E65).
  return seg.field !== undefined ? seg.field : fieldEnd(a, seg.from[1]) || fieldEnd(b, seg.to[1]);
}

/**
 * The supply a wire is on (v0.5 A23): a block or rail it lands on is
 * assigned one with a tag. Every wire on it carries that number.
 */
export function supplyOf(project: Project, c: Conductor): Distribution | undefined {
  for (const [id] of c.terminals) {
    const el = elementById(project, id);
    if (!el) continue;
    if (!isBar(el) || typeof el.params.dist !== "string") continue;
    const d = project.distributions.find((x) => x.id === el.params.dist);
    if (d && d.tag !== undefined) return d;
  }
  return undefined;
}

/**
 * The terminal a conductor takes its number from (v0.3 §2): the first along
 * the strip it reaches, by sheet then left to right. None if it reaches no
 * terminal, or only unnumbered ones.
 */
export function numberingTerminal(project: Project, c: Conductor): { el: Element; page: Page } | null {
  const ids = new Set(c.terminals.map(([id]) => id));
  let best: { el: Element; page: Page } | null = null;
  for (const page of project.pages) {
    for (const el of page.elements) {
      if (el.symbol !== "terminal" || !el.tag || !ids.has(el.id)) continue;
      if (!best || page.number < best.page.number || (page.number === best.page.number && (el.pos[0] < best.el.pos[0] || (el.pos[0] === best.el.pos[0] && el.pos[1] < best.el.pos[1]))))
        best = { el, page };
    }
  }
  return best;
}

/**
 * The supply a wire carries the mark of (v0.5 A23): the one it's on, unless that's *Number by terminal* (v0.9 E162) and
 * the wire reaches a terminal, whose number it takes.
 */
export function markingSupply(project: Project, c: Conductor): Distribution | undefined {
  const d = supplyOf(project, c);
  return d?.numberByTerminal && numberingTerminal(project, c) ? undefined : d;
}

/**
 * A wire's size (v0.7 E33): its own, else its supply's conductor's; none on no
 * supply unless given one. `printed` is what its label adds: its own size, with its unit,
 * where it differs from its supply's.
 */
export function wireSize(project: Project, c: Conductor): { size: string; printed: string } {
  const supply = supplyOf(project, c)?.size ?? "";
  const own = c.size ?? "";
  // Printed with its unit (ruled 30 Nov 2026): 1.5 alone isn't clear on a wire.
  return { size: own || supply, printed: own && own !== supply ? sizeText(own) : "" };
}

/**
 * Joins beyond the conductors (design-v0.2 §2): every wire on a block or rail
 * is on the same net, and so is everything on the same distribution (the
 * blocks and rails that pick it). Each join is two terminal refs and the
 * element that makes it.
 */
/**
 * Lamps whose test terminal takes its feed *From a rail* (v0.8 E142): read everywhere as a drop onto that rail's
 * conductor, with no wire drawn. Each with its sheet and the conductor.
 */
export function railFedTests(project: Project): { page: Page; el: Element; dist: Distribution }[] {
  const out: { page: Page; el: Element; dist: Distribution }[] = [];
  for (const page of project.pages)
    for (const el of page.elements) {
      if (el.symbol !== "lamp" || el.params.testPin !== true || typeof el.params.testRail !== "string" || !el.params.testRail) continue;
      const dist = project.distributions.find((d) => d.id === el.params.testRail);
      if (dist) out.push({ page, el, dist });
    }
  return out;
}

export function netJoins(project: Project): { a: TerminalRef; b: TerminalRef; el: string }[] {
  const out: { a: TerminalRef; b: TerminalRef; el: string }[] = [];
  const firstOn = new Map<string, TerminalRef>(); // distribution id → a terminal on it
  const onDist = (dist: unknown, ref: TerminalRef, el: string) => {
    if (typeof dist !== "string" || !dist || !project.distributions.some((d) => d.id === dist)) return;
    const first = firstOn.get(dist);
    if (first) out.push({ a: first, b: ref, el });
    else firstOn.set(dist, ref);
  };
  for (const page of project.pages) {
    for (const el of page.elements) {
      if (isBar(el)) {
        // The wired taps, in order along the bar.
        const taps = [...new Set(page.segments.flatMap((s) => [s.from, s.to]).filter((r) => r[0] === el.id).map((r) => r[1]))].sort(
          (x, y) => Number(x) - Number(y),
        );
        for (let i = 1; i < taps.length; i++) out.push({ a: [el.id, taps[0]!], b: [el.id, taps[i]!], el: el.id });
        if (taps.length) onDist(el.params.dist, [el.id, taps[0]!], el.id);
      }
    }
  }
  // A lamp's test terminal fed from a rail by name is on that rail's conductor (v0.8 E142).
  for (const f of railFedTests(project)) onDist(f.dist.id, [f.el.id, "LT"], f.el.id);
  // An earth symbol, an earth terminal and an earth block are on the panel's Earth (v0.8 E149), wired to a rail or not.
  for (const page of project.pages) {
    const wiredTo = new Map<string, string>();
    for (const s of page.segments) for (const [id, t] of [s.from, s.to]) if (!wiredTo.has(id)) wiredTo.set(id, t);
    for (const el of page.elements) {
      const t = wiredTo.get(el.id);
      if (t !== undefined && isOnEarth(el)) onDist(EARTH_DIST, [el.id, t], el.id);
    }
  }
  // Only blocks and rails join a distribution: an incoming supply or a plant's supply out
  // is wired to its block like anything else (v0.5 A57).
  // A field link between panel parts joins them electrically, its numbers apart (v0.8 E66).
  for (const page of project.pages) {
    const byId = new Map(page.elements.map((e) => [e.id, e]));
    for (const seg of page.segments) if (isFieldLink(page, seg, byId)) out.push({ a: seg.from, b: seg.to, el: seg.id });
  }
  return out;
}
