/**
 * End-to-end check of a built Ferrule (v0.5 A11): starts the binary on a
 * scratch projects folder, and works it over HTTP as the browser would.
 *
 *   bun scripts/smoke-test.ts dist/ferrule-linux
 *
 * Exits non-zero, saying what failed, if anything does.
 */
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import pkg from "../package.json" with { type: "json" };

const bin = process.argv[2];
if (!bin) {
  console.error("Usage: bun scripts/smoke-test.ts <path to the built ferrule>");
  process.exit(2);
}
const port = 4890 + Math.floor(Math.random() * 9);
const base = `http://127.0.0.1:${port}`;
const dir = await mkdtemp(join(tmpdir(), "ferrule-smoke-"));
const proc = Bun.spawn([resolve(bin), "--projects", dir, "--no-open", "--host", "127.0.0.1", "--port", String(port)], { stdout: "pipe", stderr: "inherit", env: { ...process.env, FERRULE_RELEASES: "" } });

function check(ok: unknown, what: string): void {
  if (!ok) throw new Error(what);
  console.log(`ok  ${what}`);
}
async function json(path: string, init?: RequestInit): Promise<{ status: number; body: any }> {
  const r = await fetch(base + path, init);
  return { status: r.status, body: await r.json().catch(() => null) };
}

try {
  let up = false;
  for (let i = 0; i < 100 && !up; i++) {
    up = await fetch(`${base}/api/status`).then((r) => r.ok, () => false);
    if (!up) await Bun.sleep(100);
  }
  check(up, `it answers on ${base}`);
  const status = (await json("/api/status")).body;
  check(status.version === pkg.version, `it says it's version ${pkg.version} (${status.version})`);
  check(resolve(status.projects) === resolve(dir), "it works on the projects folder it was given");
  const page = await fetch(`${base}/`).then((r) => r.text());
  check(/<script/.test(page), "the page and its scripts are served from inside the binary");
  const made = await json("/api/projects", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ name: "Smoke test" }) });
  check(made.status === 201 || made.status === 200, "a project is created");
  const loaded = await json(`/api/projects/${made.body.id}`);
  // Its panel's surfaces are pages of the file too, there from the start (v0.9 E85), but not sheets.
  const sheetsIn = (body: { pages?: { surface?: boolean }[] }) => (body.pages ?? []).filter((p) => !p.surface).length;
  check(loaded.status === 200 && sheetsIn(loaded.body) === 1, "it opens with one sheet");
  check(loaded.body.pages.length > 1, "its panel has its surfaces from the start");
  const examples = (await json("/api/examples")).body as string[];
  check(examples.length > 0, `the examples are there (${examples.join(", ")})`);
  const ex = await json(`/api/examples/${examples[0]}`, { method: "POST" });
  check(ex.status === 201, `the ${examples[0]} example is added`);
  const big = await json(`/api/projects/${ex.body.id}`);
  check(big.status === 200 && sheetsIn(big.body) > 1, `it opens, ${sheetsIn(big.body)} sheets`);
  const print = await fetch(`${base}/print/${ex.body.id}?page=1`);
  check(print.ok, "its first sheet prints");
  // The network diagram by itself (v0.8 E294): one sheet, the diagram, for its own PDF.
  const net = await fetch(`${base}/print/${ex.body.id}?network=1`).then((r) => r.text());
  check(/"symbol":"netmap"/.test(net) && /"alone":true/.test(net) && /__FERRULE_ONLY__/.test(net), "its network diagram prints by itself");
  // The label plates for the engraver (v0.8 E4): KS-01's, its print page made for them.
  const ksName = examples.find((n) => /ks-?01/i.test(n));
  check(!!ksName, "KS-01 is among the examples");
  const ks = await json(`/api/examples/${ksName}`, { method: "POST" });
  const plates = await fetch(`${base}/print/${ks.body.id}?plates=1`).then((r) => r.text());
  check(ks.status === 201 && /__FERRULE_PLATES__=true/.test(plates) && /"kind":"label"/.test(plates), "KS-01's label plates print for the engraver");
  // Each PDF made by the built Ferrule from KS-01 (v0.8 E371): the sheets, the network diagram and
  // the label plates, each a PDF with pages, its build pack (v0.8 E383) and its layouts apart from the set (v0.9 E1). On Windows the browser is Edge, as on the user's PC.
  for (const [what, q] of [["sheets", ""], ["network diagram", "?network=1"], ["label plates", "?plates=1"], ["build pack", "?pack=1"], ["layouts", "?layouts=notes"]] as const) {
    const r = await fetch(`${base}/api/projects/${encodeURIComponent(ks.body.id)}/pdf${q}`);
    const bytes = new Uint8Array(await r.arrayBuffer());
    const head = new TextDecoder().decode(bytes.slice(0, 5));
    const pages = (new TextDecoder("latin1").decode(bytes).match(/\/Type\s*\/Page[^s]/g) ?? []).length;
    const said = r.ok ? "" : `: ${new TextDecoder().decode(bytes).slice(0, 600)}`;
    check(r.ok && head === "%PDF-" && pages > 0, `KS-01's ${what} export as a PDF (${r.status}, ${pages} pages${said})`);
    console.log(`KS-01's ${what}: a PDF of ${pages} pages, ${bytes.length} bytes.`);
  }
  // CP-02's build pack (v0.8 E383): a panel drawn as built, its pages made.
  const cpName = examples.find((n) => /cp-?02/i.test(n));
  check(!!cpName, "CP-02 is among the examples");
  const cp = await json(`/api/examples/${cpName}`, { method: "POST" });
  const cpPack = await fetch(`${base}/api/projects/${encodeURIComponent(cp.body.id)}/pdf?pack=1`);
  const cpBytes = new Uint8Array(await cpPack.arrayBuffer());
  const cpPages = (new TextDecoder("latin1").decode(cpBytes).match(/\/Type\s*\/Page[^s]/g) ?? []).length;
  check(cp.status === 201 && cpPack.ok && cpPages > 1, `CP-02's build pack exports as a PDF (${cpPack.status}, ${cpPages} pages)`);
  console.log(`CP-02's build pack: a PDF of ${cpPages} pages, ${cpBytes.length} bytes.`);
  const list = (await json("/api/projects")).body as { id: string; error?: string }[];
  check(list.length === 4 && list.every((p) => !p.error), "the project list shows all four, none refused");
  // Run again while it's running: it points at this one and stops (v0.5 A5).
  const again = Bun.spawn([resolve(bin), "--projects", dir, "--no-open", "--host", "127.0.0.1", "--port", String(port)], { stdout: "pipe", stderr: "pipe" });
  const said = await Promise.race([new Response(again.stdout).text(), Bun.sleep(15_000).then(() => "")]);
  const code = await Promise.race([again.exited, Bun.sleep(2_000).then(() => null)]);
  if (code === null) again.kill();
  check(code === 0 && said.includes("is already running"), "run again, it points at the running one and stops");
  console.log("Smoke test passed.");
} catch (e) {
  console.error(`FAILED: ${(e as Error).message}`);
  process.exitCode = 1;
} finally {
  proc.kill();
  await proc.exited;
  await rm(dir, { recursive: true, force: true });
}
