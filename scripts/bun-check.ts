/**
 * Which Bun Ferrule is fixed at, and whether there's a newer one (v0.9 E211).
 * Run by hand: it changes nothing and never fails a build.
 *
 *   bun run bun:check            # fixed, the newest, when it came out, its notes
 *   bun scripts/bun-check.ts --same   # only says so if the Bun running isn't the fixed one
 *
 * The version is written in one place, `packageManager` in package.json:
 * CI and the publish job set up that one, and `build:exe` says when the Bun
 * building isn't it.
 */
import { readFileSync } from "node:fs";

/** The version `packageManager` fixes: `bun@1.5.0` is 1.5.0. */
export function fixedBun(packageJson: string): string {
  const named = (JSON.parse(packageJson) as { packageManager?: string }).packageManager ?? "";
  const m = /^bun@(\d+\.\d+\.\d+)$/.exec(named);
  if (!m) throw new Error("package.json's packageManager fixes no Bun (bun@1.2.3)");
  return m[1]!;
}

/** What to say when the Bun running isn't the fixed one; nothing when it is. */
export function otherBun(fixed: string, running: string): string | null {
  if (running === fixed) return null;
  return `This is Bun ${running}, and Ferrule is built and tested with ${fixed} (package.json's packageManager). To get that one: ${getIt(fixed)}`;
}

/** The fixed Bun, installed: npm has every version, on every system. */
const getIt = (v: string) => `npm install -g bun@${v}`;

const notes = (v: string) => `https://github.com/oven-sh/bun/releases/tag/bun-v${v}`;

/** Whether version `a` is newer than `b`. */
export function newer(a: string, b: string): boolean {
  const [x, y] = [a, b].map((v) => v.split(".").map(Number));
  for (let i = 0; i < 3; i++) if (x![i] !== y![i]) return x![i]! > y![i]!;
  return false;
}

/** What the check says: which is fixed, which is the newest, when that came out, and its notes. */
export function bunReport(fixed: string, running: string, latest?: { version: string; on?: string }): string {
  const out = [`Fixed at Bun ${fixed} (package.json's packageManager).`];
  const other = otherBun(fixed, running);
  if (other) out.push(other);
  if (!latest) out.push("The newest couldn't be looked up: no answer from the npm registry.");
  else if (newer(latest.version, fixed))
    out.push(
      `The newest is ${latest.version}${latest.on ? `, out ${latest.on}` : ""}: ${notes(latest.version)}`,
      "To take it up: a PR of its own, with the whole test run, both smoke tests and the download's size before and after.",
    );
  else out.push(`That's the newest${latest.on ? `, out ${latest.on}` : ""}: ${notes(latest.version)}`);
  return out.join("\n");
}

async function newest(): Promise<{ version: string; on?: string } | undefined> {
  try {
    const res = await fetch("https://registry.npmjs.org/bun", { signal: AbortSignal.timeout(20_000) });
    if (!res.ok) return undefined;
    const all = (await res.json()) as { "dist-tags"?: { latest?: string }; time?: Record<string, string> };
    const version = all["dist-tags"]?.latest;
    if (!version) return undefined;
    const at = all.time?.[version];
    return { version, on: at ? new Date(at).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }) : undefined };
  } catch {
    return undefined;
  }
}

if (import.meta.main) {
  const fixed = fixedBun(readFileSync(new URL("../package.json", import.meta.url), "utf8"));
  if (process.argv.includes("--same")) {
    const other = otherBun(fixed, Bun.version);
    console.log(other ? `NOTE: ${other}` : `Bun ${fixed}, as fixed.`);
  } else console.log(bunReport(fixed, Bun.version, await newest()));
}
