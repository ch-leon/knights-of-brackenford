// Types for scripts/ci-scope.mjs, for tests/qa/ciScope.test.ts (#30).
export const KNIGHTS_PATHS: string[];
export const TREE_TESTS: string[];
export function sharedKnights(files: ReadonlyMap<string, string>): Set<string>;
export function fullCheckReasons(changed: readonly string[], shared: ReadonlySet<string>): string[];
export function readTree(root?: string): Map<string, string>;
