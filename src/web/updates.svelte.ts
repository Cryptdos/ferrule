import type { Updates } from "../server/updates";
import { settings } from "./settings.svelte";

/**
 * The update notice (v0.9 E80): what Ferrule's server last heard from GitHub, read from it as the page opens and every
 * ten minutes after, so a page left open for days says so without a restart. The same few words on Settings, the
 * bottom bar and the project list, each a link to the release's page.
 */
const heard: { updates: Updates | null } = $state({ updates: null });
let watching = false;

async function read(): Promise<void> {
  try {
    const res = await fetch("/api/updates");
    if (res.ok) heard.updates = (await res.json()) as Updates;
  } catch {
    /* Ferrule stopped, or the page is offline: nothing said */
  }
}

export function watchUpdates(): void {
  if (watching) return;
  watching = true;
  void read();
  // The server asks as it starts, so its first answer may come just after the page opens.
  setTimeout(read, 8_000);
  setInterval(read, 600_000);
}

/** The release to tell of, as *Tell me about beta releases too* has it; null where there's none. */
export const update = {
  get release() {
    return (settings.betas ? heard.updates?.any : heard.updates?.full) ?? null;
  },
};
