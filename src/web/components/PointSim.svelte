<script lang="ts">
  /**
   * What a plant's output does in Simulate (E705's own tab), as the property grid has everything else: clicked, or following
   * one or two things, and how long after them. Nothing here prints.
   */
  import type { GridRow } from "../../core/grid";
  import type { IoPoint, PlantItem } from "../../core/model";
  import { updatePoint } from "../../core/ops";
  import { pointRef, things } from "../../core/points";
  import { setWhen, whenRows } from "../../core/whenrows";
  import type { Editor } from "../editor.svelte";
  import PropGrid from "./PropGrid.svelte";

  let { editor, plant, point }: { editor: Editor; plant: PlantItem; point: IoPoint } = $props();

  const self = $derived(pointRef(plant.id, point.name));
  const list = $derived(things(editor.project).filter((t) => t.ref !== self));
  const follows = $derived(point.follows ?? []);
  const rows = $derived.by((): GridRow[] => [
    ...whenRows(list, follows, point.join ?? "and", { label: "Follows", none: "Nothing: click it", why: "What it does what it does with. Nothing, and you click it in Simulate" }),
    ...(follows.length
      ? ([
          { id: "delay", category: "", label: "After", value: String(point.delay ?? 0), editor: { kind: "number", unit: "s", min: 0, step: 0.5 }, why: "How long after: a fan spinning up, a damper opening" },
          { id: "delayFor", category: "", label: "Holds back", value: point.delayFor ?? "on", editor: { kind: "choices", options: [{ value: "on", label: "Coming on" }, { value: "off", label: "Going off" }, { value: "both", label: "Both" }] }, why: "Which way the wait is", ...(point.delay ? {} : { off: "There's no wait to hold it back" }) },
        ] as GridRow[])
      : []),
  ]);
  function onchange(id: string, value: string) {
    const when = setWhen(follows, point.join ?? "and", id, value);
    const patch = when ? { follows: when.when.length ? when.when : null, join: when.join } : id === "delay" ? { delay: Number(value) || 0 } : { delayFor: value as "on" };
    editor.apply((p) => updatePoint(p, plant.id, point.name, patch));
  }
</script>

<PropGrid {rows} plain {onchange} label="{point.name} in Simulate" />
