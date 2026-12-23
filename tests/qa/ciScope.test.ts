// tests/qa/ciScope.test.ts: which pull requests may skip the rugby checks
// (scripts/ci-scope.mjs, #30). Wrongly skipping is the failure that matters.
import { describe, expect, it } from 'vitest';
import { TREE_TESTS, fullCheckReasons, readTree, sharedKnights } from '../../scripts/ci-scope.mjs';

const NONE: ReadonlySet<string> = new Set();
const tree = readTree();
const shared = sharedKnights(tree);

describe('the Knights-only verdict', () => {
  it('lets a change inside the Knights folders skip', () => {
    expect(fullCheckReasons(['src/knights/quests/odds.ts', 'src/match/joust/match.ts', 'src/art/knights/assets/icons/gear-key.png',
      'tests/knights/quests.test.ts', 'docs/knights/bible.md'], shared)).toEqual([]);
  });

  it('gives rugby, shared, build and unknown files the full checks, even one among many', () => {
    for (const file of ['src/match/league/live.ts', 'src/utils/rng.ts', 'src/main.ts', 'package-lock.json', '.github/workflows/ci.yml',
      'scripts/ci-scope.mjs', 'src/knightsish/new.ts', 'docs/ARCHITECTURE.md', 'src/match/joust.ts']) {
      expect(fullCheckReasons(['src/knights/quests/odds.ts', file], NONE), file).toHaveLength(1);
    }
    expect(fullCheckReasons([], NONE)).toHaveLength(1);
  });
});

describe('Knights code the rest of the game loads', () => {
  it('counts the lab route, which main.ts loads for every player, but not the labs it opens', () => {
    expect(shared).toContain('src/labs/knights/route.ts');
    expect(shared).not.toContain('src/labs/knights/joust/boot.ts');
    expect(fullCheckReasons(['src/labs/knights/route.ts'], shared)).toHaveLength(1);
  });

  it('follows imports from outside through other Knights files', () => {
    const found = sharedKnights(new Map([
      ['src/ui/house.ts', "import { roll } from '../knights/people';"],
      ['src/knights/people/index.ts', "export * from './roll';"],
      ['src/knights/people/roll.ts', "const lazy = () => import('../../art/knights/assets');"],
      ['src/art/knights/assets.ts', ''],
      ['src/knights/quests/index.ts', "import '../people';"],
    ]));
    expect([...found].sort()).toEqual(['src/art/knights/assets.ts', 'src/knights/people/index.ts', 'src/knights/people/roll.ts']);
    expect(fullCheckReasons(['src/art/knights/assets/icons/key.png'], found)).toHaveLength(1);
    expect(fullCheckReasons(['src/knights/quests/index.ts'], found)).toEqual([]);
  });

  it('exempts only main.ts opening a lab boot or the house game on demand', () => {
    const boot: [string, string] = ['src/labs/knights/joust/boot.ts', ''];
    expect(sharedKnights(new Map([['src/main.ts', "(await import('./labs/knights/joust/boot')).go();"], boot])).size).toBe(0);
    expect(sharedKnights(new Map([['src/main.ts', "import { go } from './labs/knights/joust/boot';"], boot])).size).toBe(1);
    expect(sharedKnights(new Map([['src/scenes/A.ts', "import('../labs/knights/joust/boot')"], boot])).size).toBe(1);

    const house: [string, string] = ['src/knights/ui/boot.ts', ''];
    expect(sharedKnights(new Map([['src/main.ts', "(await import('./knights/ui/boot')).bootHouse();"], house])).size).toBe(0);
    expect(sharedKnights(new Map([['src/main.ts', "import { bootHouse } from './knights/ui/boot';"], house])).size).toBe(1);
    expect(sharedKnights(new Map([['src/main.ts', "import('./knights/ui/shell')"], ['src/knights/ui/shell.ts', '']])).size).toBe(1);
  });
});

// These list folders too, but never one a Knights file can be in.
const OTHER_FOLDERS = [
  'tests/match/balance/run.test.ts', // its own temp folder
  'tests/native/iosCaptainAssets.test.ts', // ios/
  'tests/native/noTimers.test.ts', // ios/ and src/native/
  'tests/qa/corpus.test.ts', // the replay corpus
  'tests/ui/motionTokens.test.ts', // src/ui/
  'tests/ui/pressHover.test.ts', // src/ui/
];

it('knows every test that reads the source tree, so a Knights-only change still runs them', () => {
  const readers = [...tree].filter(([file, source]) => file.endsWith('.test.ts') && !file.startsWith('tests/knights/')
    && file !== 'tests/qa/ciScope.test.ts'
    && /\breaddirSync\(|\bglobSync\(|import\.meta\.glob\([^)]*src\/[^)]*\*\*/.test(source)).map(([file]) => file);
  expect(readers.sort(), 'add a new test that scans src/ to TREE_TESTS in scripts/ci-scope.mjs, or to OTHER_FOLDERS here if no Knights file is in the folder it reads')
    .toEqual([...TREE_TESTS, ...OTHER_FOLDERS].sort());
});
