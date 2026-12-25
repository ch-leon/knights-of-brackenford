// Overlay ONLY a disposable copy of the survey tree. Never target a live checkout.
import { existsSync, readFileSync, writeFileSync, realpathSync } from 'node:fs';
import { resolve, join } from 'node:path';

if (!process.argv[2]) throw Error('Pass the path of a disposable copy of the game');
const root = realpathSync(resolve(process.argv[2]));
if (existsSync(join(root, '.git'))) throw Error('Refusing a Git checkout. Use a disposable copy without .git');
const read = (path) => readFileSync(path, 'utf8');
function edit(text, before, after) {
  if (text.split(before).length !== 2) throw Error('Expected one occurrence of ' + before);
  return text.replace(before, () => after);
}
const field = join(root, 'src/knights/tourney/field.ts');
const bot = join(root, 'tests/knights/gameBots.ts');
const files = ['competitionDifficulty.ts', 'difficultyRun.ts', 'difficultyPilot.ts', 'difficultyReport.ts'].map(name =>
  [join(root, 'tests/knights', name), read(new URL(name, import.meta.url))]);
for (const [file, body] of files) if (existsSync(file) && read(file) !== body) throw Error('File conflict ' + file);

let draw = edit(read(field), '{ level, asHouse } = numbers', '{ asHouse } = numbers, level = fieldLevel(offer, numbers.level)');
draw = edit(draw, 'suitability(numbers, r) - numbers.level', 'suitability(numbers, r) - fieldLevel(offer, numbers.level)');
draw = "import { fieldLevel } from '../../../tests/knights/difficultyRun';\n" + draw;
let ride = edit(read(bot), 'if (!G.canEnter(game, offer)) continue;', `const eligibleForTrial = G.canEnter(game, offer);
    const levelForEntry = entryLevel(offer, numbersOf(offer).level, eligibleForTrial);
    if (!eligibleForTrial) continue;`);
ride = edit(ride, '>= n.level - plan.dare', '>= levelForEntry - plan.dare');
ride = "import { entryLevel } from './difficultyRun';\n" + ride;

const adapter = join(root, 'tests/knights/trialAdapter.ts');
if (existsSync(adapter)) {
  if (!read(adapter).includes('Install the difficulty overlay in a disposable copy')) throw Error('Unexpected trialAdapter.ts');
  files.push([adapter, `import { fieldLevel, runTrial } from './difficultyRun';
import { verifyFieldOverlay } from './difficultyReport';
import type { Arm, Curve } from './competitionDifficulty';
import type { Offer } from '../../src/knights/tourney';

verifyFieldOverlay();

export function withField<T>(run: (levelFor: (offer: Offer, base: number) => number) => T) {
  const arm = (process.env['DIFFICULTY_ARM'] ?? 'control') as Arm;
  const curve = (process.env['DIFFICULTY_CURVE'] ?? 'capped') as Curve;
  if (process.env['DIFFICULTY_ARMS'] || !['control', 'field', 'selection', 'both'].includes(arm) ||
      !['half', 'capped', 'protectLocal'].includes(curve)) throw Error('Expected one DIFFICULTY_ARM and a valid DIFFICULTY_CURVE');
  const { career, visits } = runTrial({ arm, curve }, () => run(fieldLevel));
  if (!visits.length) throw Error('Missing offer observations in combined survey');
  return { career, arm, curve };
}
`]);
}
for (const [path, body] of [...files, [field, draw], [bot, ride]]) writeFileSync(path, body);
console.log('Installed difficulty pilot in', root);
