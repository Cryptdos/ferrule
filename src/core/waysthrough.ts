/**
 * Which links current can pass on its way from one node to another with every one of them closed (v0.9 E893): those on some
 * way between the two that goes through no node twice. One in series with everything between them is on every way; each of
 * two in parallel is on one; one in a loop that starts and ends at the same node is on none, as nothing goes round it on
 * its way anywhere else.
 *
 * The links fall into blocks (the graph's biconnected components): two are in the same block where a loop runs through
 * both, and one that's in no loop is a block by itself. A link's on a way from one node to another exactly where its block
 * is one of those between them, and the blocks between two nodes are the same whichever way's taken.
 */
interface Joins {
  a: string;
  b: string;
}

/** Each link's block, by its place in `links`; a link from a node to itself is in none. */
function blocksOf(links: readonly Joins[], at: Map<string, { to: string; link: number }[]>): number[] {
  const block = links.map(() => -1);
  const seen = new Map<string, number>();
  const low = new Map<string, number>();
  let clock = 0;
  let blocks = 0;
  for (const root of at.keys()) {
    if (seen.has(root)) continue;
    const open: number[] = [];
    // Down each way in turn, by a list of its own: a drawing's wires run longer than calls can nest.
    const down: { node: string; by: number; next: number }[] = [{ node: root, by: -1, next: 0 }];
    seen.set(root, clock);
    low.set(root, clock++);
    while (down.length) {
      const here = down[down.length - 1]!;
      const way = at.get(here.node)![here.next++];
      if (way) {
        if (way.link === here.by) continue;
        const before = seen.get(way.to);
        if (before === undefined) {
          open.push(way.link);
          seen.set(way.to, clock);
          low.set(way.to, clock++);
          down.push({ node: way.to, by: way.link, next: 0 });
        } else if (before < seen.get(here.node)!) {
          open.push(way.link);
          low.set(here.node, Math.min(low.get(here.node)!, before));
        }
        continue;
      }
      down.pop();
      const up = down[down.length - 1];
      if (!up) continue;
      low.set(up.node, Math.min(low.get(up.node)!, low.get(here.node)!));
      // Nothing under it gets back past the node above: what's open since is a block.
      if (low.get(here.node)! >= seen.get(up.node)!) {
        for (let link = open.pop()!; ; link = open.pop()!) {
          block[link] = blocks;
          if (link === here.by) break;
        }
        blocks++;
      }
    }
  }
  return block;
}

/** Whether a link's on a way from one node to another, every link given closed. */
export function waysThrough<L extends Joins>(links: readonly L[]): (link: L, from: string, to: string) => boolean {
  const at = new Map<string, { to: string; link: number }[]>();
  const add = (n: string, to: string, link: number) => (at.get(n) ?? at.set(n, []).get(n)!).push({ to, link });
  links.forEach((l, i) => {
    if (l.a === l.b) return;
    add(l.a, l.b, i);
    add(l.b, l.a, i);
  });
  const block = blocksOf(links, at);
  const place = new Map(links.map((l, i) => [l, i] as const));
  const nodesIn = new Map<number, Set<string>>();
  links.forEach((l, i) => {
    if (block[i]! < 0) return;
    const nodes = nodesIn.get(block[i]!) ?? nodesIn.set(block[i]!, new Set()).get(block[i]!)!;
    nodes.add(l.a).add(l.b);
  });
  // From each node asked of, how every other's come to: the node before it and the block between them.
  const from = new Map<string, Map<string, { node: string; block: number }>>();
  const reach = (start: string) => {
    const by = new Map<string, { node: string; block: number }>();
    const gone = new Set<number>();
    const todo = [start];
    for (const node of todo)
      for (const way of at.get(node) ?? []) {
        const b = block[way.link]!;
        if (gone.has(b)) continue;
        gone.add(b);
        for (const n of nodesIn.get(b)!) if (n !== start && !by.has(n)) (by.set(n, { node, block: b }), todo.push(n));
      }
    from.set(start, by);
    return by;
  };
  const between = new Map<string, Set<number>>();
  return (link, a, b) => {
    const i = place.get(link);
    if (i === undefined || block[i]! < 0 || a === b) return false;
    const key = `${a}\u0000${b}`;
    let blocks = between.get(key);
    if (!blocks) {
      blocks = new Set();
      const by = from.get(a) ?? reach(a);
      for (let n = b, step = by.get(n); step; n = step.node, step = by.get(n)) blocks.add(step.block);
      between.set(key, blocks);
    }
    return blocks.has(block[i]!);
  };
}
