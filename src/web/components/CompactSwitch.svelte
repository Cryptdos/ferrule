<script lang="ts">
  /** *Compact* (v0.9 E318; Parts', the controller's and Network's lists since v0.9 E367, and the plant list's own copy folded in by v0.9 E382): more rows to the screen. */
  let {
    checked,
    onchange,
    title = "A row on one line, more of them to the screen",
  }: { checked: boolean; onchange: (on: boolean) => void; title?: string } = $props();
</script>

<label class="switch" {title}>
  <input type="checkbox" {checked} onchange={(e) => onchange(e.currentTarget.checked)} />
  <span class="track" aria-hidden="true"></span> Compact
</label>

<style>
  .switch {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    font-size: 12px;
    color: var(--text-2);
    cursor: pointer;
    white-space: nowrap;
  }
  .switch input {
    position: absolute;
    opacity: 0;
    pointer-events: none;
  }
  .track {
    width: 26px;
    height: 14px;
    border-radius: 7px;
    background: var(--line-strong);
    position: relative;
    transition: background 0.15s;
  }
  .track::after {
    content: "";
    position: absolute;
    top: 2px;
    left: 2px;
    width: 10px;
    height: 10px;
    border-radius: 50%;
    background: var(--panel);
    transition: left 0.15s;
  }
  .switch input:checked + .track {
    background: var(--accent);
  }
  .switch input:checked + .track::after {
    left: 14px;
  }
  .switch input:focus-visible + .track {
    outline: 2px solid var(--accent);
    outline-offset: 1px;
  }
</style>
