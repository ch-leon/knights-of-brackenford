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
const files = ['competitionDifficulty.ts', 'difficultyRun.ts', 'difficultyPilot.ts'].map(name =>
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

for (const [path, body] of [...files, [field, draw], [bot, ride]]) writeFileSync(path, body);
console.log('Installed difficulty pilot in', root);
