/** The version in package.json: the one place to change it for a release. */
import pkg from "../../package.json" with { type: "json" };

export const VERSION: string = pkg.version;

/** Where releases are, for a file saved by a newer Ferrule (v0.4.x T19). */
export const RELEASES_URL = "https://github.com/Cryptdos/ferrule/releases";

/** Before 1.0 (v0.9 E81), when a project saved by one build may not open in a later one (R42, R43); *dev*, or no version heard yet, says nothing. */
export const inDevelopment = (version: string): boolean => /^0\./.test(version);
