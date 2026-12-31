/** A serial terminal's side: the line's plus or minus, or its reference; none where its name doesn't say. */
export function coreSide(name: string): "+" | "-" | "g" | undefined {
  const n = name.replace(/[−–]/g, "-").trim().toUpperCase();
  if (/^(GND|0V|COM|SC|SCN|SG|G|REF|C)$/.test(n)) return "g";
  if (/\+$/.test(n) || /^\+/.test(n)) return "+";
  if (/-$/.test(n) || /^-/.test(n)) return "-";
  return undefined;
}

/** A block's terminals along its top, by place: named for what's usually on them, whatever is (`blockSlot`). */
export const RUN_KEYS = ["+", "-", "G", "S"] as const;
/** Every core in its usual place. */
export const USUAL_CORES = "0123";
/**
 * Which of a bus's cores is on a block's terminal (E805): 0 and 1 its pair, 2 its reference, 3 its cable's screen. Kept on
 * the block for each side (`outs`, `rets`), where a wire has it other than in its usual place.
 */
export function blockSlot(params: Record<string, unknown>, terminal: string): number {
  const at = RUN_KEYS.indexOf(terminal.slice(1) as "+");
  return at < 0 ? -1 : Number(String(params[terminal[0] === "R" ? "rets" : "outs"] ?? USUAL_CORES)[at] ?? at);
}
/** A core's name on a block, by which it is: as the block has them (`cores`), its screen *SCN*. */
export function blockCore(params: Record<string, unknown>, terminal: string): string {
  const names = String(params.cores ?? "").split("|").filter(Boolean);
  const slot = blockSlot(params, terminal);
  return slot === 3 ? "SCN" : ((names.length ? names : ["+", "-", "GND"])[slot] ?? "GND");
}
