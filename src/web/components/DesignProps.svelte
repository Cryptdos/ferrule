<script lang="ts">
  /**
   * A system picked in Equipment (v0.8 E292; once Design's Properties): its name, edited in place (v0.9 E327: its
   * *Move up* and *Move down* went, as systems are dragged, E315, and *Delete* is in its page's ···). A plant's settings are
   * `PlantSetUp`'s steps (v0.8 E348), a point's `PointSetUp`'s and its interlocks and expectations `RuleSection`'s
   * (v0.8 E346, E347). Every field saves when you leave it.
   */
  import { renameSystem } from "../../core/design";
  import type { Editor } from "../editor.svelte";
  import { SUPPLY_CHOICES } from "../../core/supplies";

  let { editor, part }: { editor: Editor; part: "system" } = $props();
  const pick = $derived(editor.designPick);
</script>

<div class="dprops">
  <div class="body">
    {#if part === "system" && pick.system}
      {@const name = pick.system}
      <label>Name
        <input
          value={name}
          onchange={(e) => {
            const to = e.currentTarget.value.trim();
            if (editor.apply((p) => renameSystem(p, name, to))) editor.designPick = { plant: [], system: to };
          }}
        />
      </label>
    {/if}
  </div>
  <datalist id="ferrule-supplies">{#each SUPPLY_CHOICES as s (s)}<option value={s}></option>{/each}</datalist>
</div>

<style>
  /* In place (v0.8 E292): the fields laid out across the page, a box a cell; anything longer, a whole row. */
  .body {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(190px, 1fr));
    gap: 8px 14px;
    align-items: end;
  }
  .body > * {
    grid-column: 1 / -1;
  }
  .body > label:not(.tick):not(.wide) {
    grid-column: auto;
  }
  label {
    display: flex;
    flex-direction: column;
    gap: 2px;
    font-size: 12px;
    color: var(--text-2);
  }

</style>
