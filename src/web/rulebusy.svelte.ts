/**
 * Whether a point's rule is being built (v0.9 E304, ruled 22 Dec 2026): while one is, its *Done* is the one blue button,
 * and the fly-out's own *Done* is plain until then.
 */
export const ruleBusy = $state({ n: 0 });
