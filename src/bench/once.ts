/**
 * An example built once a test run, and each test given a copy of its own (v0.9 E851): the kitchen sink was built 359 times
 * over in a run, most of its hour. A copy is whole and is the test's to spoil; what it holds of the project (its sheets,
 * its parts by name) is the copy's own. Outside a test run each is built as it's asked for.
 */
const TESTING = typeof process !== "undefined" && process.env.NODE_ENV === "test";

/** `name`: the example's, kept apart from the others'. The first argument is the router, or none: its other ones are plain. */
export function once<A extends [unknown, ...unknown[]], T>(name: string, build: (...a: A) => T): (...a: A) => T {
  if (!TESTING) return build;
  // On the global, so there's one of each to a worker whatever loads this file again.
  const kept = ((globalThis as { __built?: Map<string, unknown> }).__built ??= new Map());
  return (...a) => {
    const key = `${name}|${a[0] ? "routed" : "straight"}|${JSON.stringify(a.slice(1))}`;
    if (!kept.has(key)) kept.set(key, build(...a));
    return structuredClone(kept.get(key)) as T;
  };
}
