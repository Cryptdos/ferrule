import { describe, expect, test } from "bun:test";
import { readdirSync, readFileSync } from "node:fs";
import ts from "typescript";
import { sentences } from "./grid";
import { PARAM_WHY, paramWhy } from "./paramwords";
import { listSymbols } from "./symbols";

// v0.9 E821 (30 Dec 2026, 16:52): "do a sweep and ensure that system wide we have adequate hint details for all
// settings/properties". Every row of every property list says what it's for, in the pane at its foot when it's picked.

/** Each source file a row can be made in, a component's scripts alone, every line where it stands in its file. */
function sources(): { file: string; text: string }[] {
  const out: { file: string; text: string }[] = [];
  for (const dir of ["./", "../web/", "../web/components/"]) {
    const at = new URL(dir, import.meta.url);
    for (const f of readdirSync(at).sort()) {
      if (f.endsWith(".test.ts") || !(f.endsWith(".ts") || f.endsWith(".svelte"))) continue;
      const text = readFileSync(new URL(f, at), "utf8");
      if (!/\beditor\b/.test(text)) continue;
      out.push({ file: f, text: f.endsWith(".svelte") ? scripts(text) : text });
    }
  }
  return out;
}
function scripts(s: string): string {
  const out = s.replace(/[^\n]/g, " ").split("");
  for (const m of s.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g)) {
    const from = m.index! + m[0].indexOf(">") + 1;
    for (let i = 0; i < m[1]!.length; i++) out[from + i] = m[1]![i]!;
  }
  return out.join("");
}

/** Its words can't come out empty: some text whichever way it goes, or something that isn't given by a `?? ""`. */
function says(e: ts.Expression): boolean {
  if (ts.isParenthesizedExpression(e)) return says(e.expression);
  if (ts.isStringLiteral(e) || ts.isNoSubstitutionTemplateLiteral(e)) return e.text.trim() !== "";
  if (ts.isConditionalExpression(e)) return says(e.whenTrue) && says(e.whenFalse);
  if (ts.isBinaryExpression(e)) {
    if (e.operatorToken.kind === ts.SyntaxKind.PlusToken) return says(e.left) || says(e.right);
    if (e.operatorToken.kind === ts.SyntaxKind.QuestionQuestionToken || e.operatorToken.kind === ts.SyntaxKind.BarBarToken) return says(e.right);
  }
  return !(ts.isIdentifier(e) && e.text === "undefined");
}
/** Given by whoever calls what makes the row: asked for, never left out. */
function asked(n: ts.Node): boolean {
  for (let at: ts.Node | undefined = n.parent; at; at = at.parent) {
    const p = ts.isFunctionLike(at) ? at.parameters.find((x) => ts.isIdentifier(x.name) && x.name.text === "why") : undefined;
    if (p) return !p.questionToken && !p.initializer;
  }
  return true;
}

interface Row {
  at: string;
  label: string;
  /** Its words, there and never empty. */
  why: boolean;
  /** What's spread into it, which may hold them. */
  spread: string[];
}
/** Every row written: an object with a label and an editor. */
function rowsIn(file: string, text: string): Row[] {
  const sf = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS);
  const out: Row[] = [];
  const visit = (n: ts.Node): void => {
    if (ts.isObjectLiteralExpression(n)) {
      const of = (name: string) => n.properties.find((p) => p.name && ts.isIdentifier(p.name) && p.name.text === name);
      const [label, editor, why] = [of("label"), of("editor"), of("why")];
      if (label && editor) {
        out.push({
          at: `${file}:${sf.getLineAndCharacterOfPosition(n.getStart(sf)).line + 1}`,
          label: ts.isPropertyAssignment(label) ? label.initializer.getText(sf) : label.getText(sf),
          why: !!why && (ts.isPropertyAssignment(why) ? says(why.initializer) : asked(why)),
          spread: n.properties.filter(ts.isSpreadAssignment).map((p) => p.expression.getText(sf)),
        });
      }
    }
    ts.forEachChild(n, visit);
  };
  visit(sf);
  return out;
}

describe("v0.9 E821: every setting says what it's for", () => {
  test("every row with a name has its words, in every list: none left out, none that can come out empty", () => {
    const rows = sources().flatMap((s) => rowsIn(s.file, s.text));
    // Enough of them that it's reading what it should.
    expect(rows.length).toBeGreaterThan(350);
    const without = rows.filter((r) => r.label !== '""' && !r.why);
    // Two take theirs from what's spread into them: a size of a thing on a panel, whose callers give it (below), and a
    // device's own size there, read where its device keeps it.
    const spread = without.filter((r) => r.at.startsWith("GaProps.svelte:") && (r.spread.join() === "extra" || (r.spread.join() === "from" && ['"Width"', '"Height"', '"Depth"'].includes(r.label))));
    expect(without.filter((r) => !spread.includes(r)).map((r) => `${r.at} ${r.label}`)).toEqual([]);
    const ga = readFileSync(new URL("../web/components/GaProps.svelte", import.meta.url), "utf8");
    const calls = [...ga.matchAll(/\bmm\("[^\n]*/g)].map((m) => m[0]);
    expect(calls.length).toBeGreaterThan(7);
    expect(calls.filter((c) => !/\bwhy\b/.test(c))).toEqual([]);
    expect(/const from = \{[^}]*\bwhy: /.test(ga)).toBe(true);
  });

  test("every setting of every part has its words, once: its own help, or the list's", () => {
    const [none, twice, seen] = [[] as string[], [] as string[], new Set<string>()];
    for (const s of listSymbols())
      for (const p of s.params ?? []) {
        const key = `${s.id}.${p.key}`;
        seen.add(key);
        if (!p.hidden && !paramWhy(s.id, p)?.trim()) none.push(key);
        // Words for one that isn't shown, or that says its own already, would never be read.
        if (PARAM_WHY[key] && (p.hidden || p.help)) twice.push(key);
      }
    expect(none).toEqual([]);
    expect(twice).toEqual([]);
    expect(Object.keys(PARAM_WHY).filter((k) => !seen.has(k))).toEqual([]);
  });

  test("what it's for and what's said of it as it is, a sentence each", () => {
    expect(sentences("How long it's drawn", undefined, "Its supply's")).toBe("How long it's drawn. Its supply's");
    expect(sentences("Set on 2 of 3.", "Then this")).toBe("Set on 2 of 3. Then this");
    expect(sentences(undefined, "")).toBe("");
  });

  test("a list with no pane at its foot says it on its row's name: a channel's, on Design's Controller", () => {
    const grid = readFileSync(new URL("../web/components/PropGrid.svelte", import.meta.url), "utf8");
    expect(grid).toContain("bare && r.why ? `${r.label}: ${r.why}` : r.label");
    expect(readFileSync(new URL("../web/components/ControllerSheet.svelte", import.meta.url), "utf8")).toContain('why: "The point on this channel.');
  });
});
