<script lang="ts">
  /**
   * A plant's points as tabs, over what's the picked one's: its name each, *+ Point* after them, and dashed, those its
   * device has that it doesn't use. *Delete* takes the picked one off, where it isn't the only one.
   */
  import type { IoPoint, PlantItem } from "../../core/model";
  import { addDesignPoint } from "../../core/design";
  import { pointsStand } from "../../core/devicepoints";
  import { plantLabel, useDevicePoint } from "../../core/ops";
  import type { Editor } from "../editor.svelte";
  import { noMore } from "../heldsays";
  import HeadTabs from "./HeadTabs.svelte";

  let { editor, plant, point, ondelete }: { editor: Editor; plant: PlantItem; point?: IoPoint; ondelete: () => void } = $props();
  const dev = $derived(plant.device ? editor.project.devices?.find((d) => d.id === plant.device) : undefined);
  const unused = $derived(dev ? pointsStand(plant, dev).unused.map((q) => q.name) : []);
  const pick = (name: string) => (editor.designPick = { plant: [plant.id], point: name });
  function add() {
    // Its device's points are those it can have (ruled 30 Dec 2026, 12:37).
    if (dev?.points?.length) return noMore(editor, dev);
    let name = "";
    if (editor.apply((p) => (name = addDesignPoint(p, plant.id).name))) pick(name);
  }
  function use(name: string) {
    if (editor.apply((p) => useDevicePoint(p, plant.id, name))) pick(name);
  }
</script>

<HeadTabs
  label="{plantLabel(plant)}'s points"
  tabs={(plant.points ?? []).map((q) => ({ key: q.name, name: q.name }))}
  on={point?.name}
  onpick={pick}
  could={unused.map((q) => ({ name: q, title: `${dev?.name ?? ""} has this too: use it here`, run: () => use(q) }))}
  add={{ name: "+ Point", title: `Another point on ${plantLabel(plant)}`, run: add }}
  del={point && (plant.points?.length ?? 0) > 1 ? { title: `Delete ${point.name}: taken off ${plantLabel(plant)}`, run: ondelete } : undefined}
/>
