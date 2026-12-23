// scripts/ci-scope.mjs: does a pull request change only Knights code? (.github/workflows/ci.yml, #30)
//
//   node scripts/ci-scope.mjs <base> <head>     prints the verdict; in CI also sets `knights`
//   node scripts/ci-scope.mjs --tests           prints the unit tests a Knights-only change runs
//
// Knights-only pull requests skip the rugby unit tests and WebKit. A change counts as
// Knights-only when every changed file is in KNIGHTS_PATHS and none of them is loaded by
// code outside those folders. The second half is worked out from the imports each time, so
// the day the club shell starts using a Knights module, changes to it get the full checks
// with nothing to update here. Anything else, including a file this script has never heard
// of, gets the full checks.
import { execFileSync } from 'node:child_process';
import { appendFileSync, existsSync, readdirSync, readFileSync } from 'node:fs';
import { posix } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));

export const KNIGHTS_PATHS = [
  'docs/knights/',
  'src/art/knights/',
  'src/knights/',
  'src/labs/knights/',
  'src/match/joust/',
  'tests/knights/',
];

// Tests outside tests/knights/ that read every source file (or all of src/match/), so a
// Knights change can fail them. tests/qa/ciScope.test.ts fails if a new one is missing.
export const TREE_TESTS = [
  'tests/analytics/analytics.test.ts',
  'tests/brandGuard.test.ts',
  'tests/commercial/ratingsGuardrail.test.ts',
  'tests/layoutPrefGuard.test.ts',
  'tests/moneyGuard.test.ts',
  'tests/native/iosIsolation.test.ts',
  'tests/ordinalGuard.test.ts',
  'tests/qa/phaserSlim.test.ts',
  'tests/qa/sportBoundary.test.ts',
  'tests/systems/gearEffects.test.ts',
];

const CODE = /\.(?:[cm]?[jt]s|tsx)$/;
const inKnights = (file) => KNIGHTS_PATHS.some((dir) => file.startsWith(dir));

/** What main.ts opens on demand: the lab boots (`#joustlab` and friends) and the house game
 *  (`#house`). Each is its own chunk that a rugby player never loads, so this one kind of
 *  import does not make them shared. */
const ON_DEMAND = /\bimport\s*\(\s*(['"])\.\/(?:labs\/knights\/(?:[\w-]+\/)*|knights\/ui\/)boot\1\s*\)/g;

/** Every relative module a source file names: static, side-effect and dynamic imports,
 *  re-exports, `new URL(…)` and vi.mock. A commented-out one counts too, which is the safe way round. */
function imports(file, source) {
  const code = file === 'src/main.ts' ? source.replace(ON_DEMAND, '') : source;
  return [...code.matchAll(/(?:\bfrom\s*|\bimport\s*\(?\s*|\bURL\s*\(\s*|\bmock\s*\(\s*)(['"`])(\.[^'"`\n]+)\1/g)]
    .map((m) => posix.join(posix.dirname(file), m[2].replace(/\?.*$/, '')));
}

/** The Knights files that code outside the Knights folders loads, directly or through
 *  another Knights file. `files` maps repo paths to source text. */
export function sharedKnights(files) {
  const resolve = (path) => [path, `${path}.ts`, `${path}/index.ts`, path.replace(/\.js$/, '.ts')].find((p) => files.has(p));
  const shared = new Set();
  const queue = [...files.keys()].filter((file) => !inKnights(file));
  while (queue.length > 0) {
    const file = queue.pop();
    for (const path of imports(file, files.get(file))) {
      const target = resolve(path);
      if (target && inKnights(target) && !shared.has(target)) {
        shared.add(target);
        queue.push(target);
      }
    }
  }
  return shared;
}

/** Why each changed file needs the full checks; empty means the change is Knights-only. */
export function fullCheckReasons(changed, shared) {
  if (changed.length === 0) return ['no changed files found'];
  return changed.flatMap((file) => {
    if (!inKnights(file)) return [`${file} is outside the Knights folders`];
    if (shared.has(file)) return [`${file} is loaded by code outside the Knights folders`];
    // Pictures and fonts are loaded by glob, which the imports don't show: one is shared
    // when a shared module sits in a folder above it.
    if (file.startsWith('src/') && !CODE.test(file)
      && [...shared].some((module) => file.startsWith(`${posix.dirname(module)}/`))) {
      return [`${file} sits beside code loaded from outside the Knights folders`];
    }
    return [];
  });
}

/** Every source file in src, tests and scripts, by repo path. */
export function readTree(root = ROOT) {
  const files = new Map();
  for (const dir of ['src', 'tests', 'scripts']) {
    for (const name of readdirSync(posix.join(root, dir), { recursive: true, encoding: 'utf8' })) {
      const file = `${dir}/${name.replaceAll('\\', '/')}`;
      if (CODE.test(file)) files.set(file, readFileSync(posix.join(root, file), 'utf8'));
    }
  }
  return files;
}

function main(args) {
  if (args[0] === '--tests') {
    const missing = TREE_TESTS.filter((file) => !existsSync(posix.join(ROOT, file)));
    if (missing.length > 0) throw new Error(`TREE_TESTS names missing files: ${missing.join(', ')}`);
    console.log(['tests/knights/', ...TREE_TESTS].join(' '));
    return;
  }
  const [base, head] = args;
  if (!base || !head) throw new Error('usage: ci-scope.mjs <base> <head> | --tests');
  // --no-renames lists a moved file under both names, so moving rugby code into a Knights
  // folder still counts as a rugby change.
  const changed = execFileSync('git', ['diff', '--name-only', '--no-renames', '-z', base, head], { cwd: ROOT, encoding: 'utf8' })
    .split('\0').filter(Boolean);
  const reasons = fullCheckReasons(changed, sharedKnights(readTree()));
  const knights = reasons.length === 0;
  const lines = knights
    ? [`Knights-only change (${changed.length} files): the rugby unit tests and WebKit are skipped.`]
    : ['Full checks:', ...reasons.slice(0, 20).map((r) => `- ${r}`), ...(reasons.length > 20 ? [`- and ${reasons.length - 20} more`] : [])];
  console.log(lines.join('\n'));
  if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `knights=${knights}\n`);
  if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, `${lines.join('\n')}\n`);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) main(process.argv.slice(2));
