<script lang="ts">
  import { api } from "./api";
  import { loadAvoid } from "./avoid";
  import { Editor } from "./editor.svelte";
  import EditorView from "./components/EditorView.svelte";
  import Picker from "./components/Picker.svelte";
  import PrintView from "./components/PrintView.svelte";
  import { settleProject } from "../core/elementindex";
  import type { Project } from "../core/model";

  const printData = (window as { __FERRULE_PRINT__?: Project }).__FERRULE_PRINT__;
  // A printed project is never changed: what's worked out from it is kept for every sheet (v0.8 E234).
  if (printData) settleProject(printData);
  const autoprint = (window as { __FERRULE_AUTOPRINT__?: boolean }).__FERRULE_AUTOPRINT__ === true;
  const solo = (window as { __FERRULE_SOLO__?: number }).__FERRULE_SOLO__ ?? 0;
  /** One sheet printed by itself (v0.8 E294: the network diagram's own PDF). */
  /** The network diagram's own sheets (v0.8 E294, a page a part since E325). */
  const only = (window as { __FERRULE_ONLY__?: string[] }).__FERRULE_ONLY__ ?? [];
  /** The label plates for the engraver (v0.8 E4: *Export label plates…*). */
  const plates = (window as { __FERRULE_PLATES__?: boolean }).__FERRULE_PLATES__ === true;
  /** The build pack (v0.8 E383: *Export build pack…*). */
  const pack = (window as { __FERRULE_PACK__?: boolean }).__FERRULE_PACK__ === true;
  /** The finished panel's pictures for its front page (v0.9 E160), sent with the export. */
  const shots = (window as { __FERRULE_SHOTS__?: string[] }).__FERRULE_SHOTS__ ?? [];
  /** The panel's layouts apart from the set (v0.9 E1: *Export layouts…*), and whether with their dimensions and notes. */
  const layouts = (window as { __FERRULE_LAYOUTS__?: "notes" | "plain" }).__FERRULE_LAYOUTS__;

  let editor: Editor | null = $state(null);
  let error = $state("");

  function currentId(): string | null {
    return new URLSearchParams(location.search).get("project");
  }

  async function open(id: string | null) {
    error = "";
    if (editor) {
      await editor.saveNow();
      editor.close();
    }
    editor = null;
    if (!id) {
      history.replaceState(null, "", location.pathname);
      return;
    }
    try {
      const [{ project, version, file, path }] = await Promise.all([api.load(id), loadAvoid()]);
      editor = new Editor(project, version);
      editor.fileName = file;
      editor.filePath = path;
      editor.watch();
      const url = `?project=${encodeURIComponent(id)}`;
      if (location.search !== url) history.pushState(null, "", url);
    } catch (e) {
      error = (e as Error).message;
    }
  }

  if (!printData) void open(currentId());
</script>

<svelte:window
  onpopstate={() => void open(currentId())}
  onpointerdowncapture={(e) => {
    // Clicking away from a text box commits what was typed (its change event)
    // before the click can change the selection and take the box away.
    const a = document.activeElement;
    if ((a instanceof HTMLInputElement || a instanceof HTMLTextAreaElement) && e.target !== a) a.blur();
  }}
/>

{#if printData}
  <PrintView project={printData} {autoprint} {solo} {only} {plates} {pack} {shots} {layouts} />
{:else if editor}
  <EditorView {editor} onclose={() => void open(null)} onopen={(id) => void open(id)} />
{:else}
  {#if error}<p class="error">{error}</p>{/if}
  <Picker onopen={(id) => void open(id)} />
{/if}

<style>
  .error {
    color: var(--error);
    text-align: center;
  }
</style>
