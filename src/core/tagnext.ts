/** The next tag and the next name free, for a copy and for what's pasted over one that's taken. */

/**
 * The next tag counted on from one taken (*DSP-01* to *DSP-02*), its digits' width kept; offered, never put in (v0.9 E654).
 * One split by a letter counts on its letters first (*08A*, with an *08B*, to *08C*); a number split so is taken.
 */
export function nextTagFree(used: ReadonlySet<string>, tag: string): string | undefined {
  const split = /^(.*\d)([A-Z])(-[^\d]*|)$/.exec(tag);
  if (split) for (let c = split[2]!.charCodeAt(0) + 1; c <= 90; c++) if (!used.has(`${split[1]}${String.fromCharCode(c)}${split[3]}`)) return `${split[1]}${String.fromCharCode(c)}${split[3]}`;
  const m = /^(.*?)(\d+)(\D*)$/.exec(tag);
  if (!m) {
    for (let i = 2; i < 1000; i++) if (!used.has(`${tag}-${i}`)) return `${tag}-${i}`;
    return undefined;
  }
  const [, pre, num, post] = m;
  for (let n = Number(num) + 1; n < Number(num) + 10000; n++) {
    const to = `${pre}${String(n).padStart(num!.length, "0")}`;
    if (!used.has(`${to}${post}`) && !["A", "B", "C"].some((l) => used.has(`${to}${l}${post}`))) return `${to}${post}`;
  }
  return undefined;
}
/** The next description counted on from one taken (*Switch 1* to *Switch 2*), as names are kept in lower case in `used`. */
export function nextNameFree(used: ReadonlySet<string>, d: string): string | undefined {
  const m = /^(.*?)(\d+)(\D*)$/.exec(d);
  for (let n = m ? Number(m[2]) + 1 : 2; n < 10000; n++) {
    const t = m ? `${m[1]}${n}${m[3]}` : `${d} ${n}`;
    if (!used.has(t.toLowerCase())) return t;
  }
  return undefined;
}
