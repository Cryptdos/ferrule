/**
 * Duplicate ×n on networks (v0.9 E421, ruled 23 Dec 2026 18:49: one feature, Duplicate ×n, its tag and ranges as they
 * are). Copying a device on a network, Duplicate asks how the copies are kept (*a set*, one row on its network opening to
 * a row each, v0.8 E299, or *each on its own*) and counts their tags alone: their addresses counted on, checked and
 * widened past the network's range went with v0.9 E678 (R58), as on the network board. The window is
 * `DuplicateDialog.svelte`.
 */
import type { NetSet, Network, PlantItem, Project } from "./model";
import { netOf, wiredOn } from "./network";
import { addNetSet, setNetSetTags, tagAt, updateNetSetName } from "./runs";
import { OpError } from "./ops";

/** The network a plant is on: by the drawing's wiring, else in Design (v0.9 E376). */
export function netOfCopy(project: Project, plant: PlantItem | undefined): Network | undefined {
  if (!plant) return undefined;
  const id = netOf(plant, wiredOn(project));
  return id ? project.networks?.find((n) => n.id === id) : undefined;
}

/**
 * *Each on its own*: each copy on the network with none of its original's addresses (one undo with the copies, the
 * caller's). A copy starts with what its original holds; an address held twice on one network would be a clash nothing
 * shows (v0.9 E678), so the copy's on that network is dropped, as the board drops it.
 */
export function copiesOnNetwork(project: Project, net: Network, ids: string[]): void {
  for (const id of ids) {
    const it = project.plant.find((p) => p.id === id);
    if (!it?.addresses?.[net.id]) continue;
    const { [net.id]: _gone, ...rest } = it.addresses;
    if (Object.keys(rest).length) it.addresses = rest;
    else delete it.addresses;
  }
}

/**
 * *A set* (board 3, v0.8 E299): the copies kept as one row on its network, opening to a row each, no plant made for
 * each. Its tags counted on from the first where they count by one, else named a row each; no addresses (v0.9 E678).
 */
export function copiesAsSet(project: Project, net: Network, plant: PlantItem, tags: string[]): NetSet {
  if (!tags.length) throw new OpError("Nothing to make: every copy is skipped or dropped");
  const device = project.devices?.find((d) => d.id === plant.device)?.name ?? plant.description;
  const byOne = tags.every((t, k) => t === tagAt(tags[0]!, k));
  const set = addNetSet(project, net.id, { device, count: tags.length, tagFrom: tags[0]!, description: plant.description });
  if (!byOne) {
    setNetSetTags(project, net.id, set.id, true);
    tags.forEach((tag, i) => updateNetSetName(project, net.id, set.id, i, { tag }));
  }
  return set;
}
