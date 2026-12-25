// Apply only to a disposable copy. Keep the actual game, its save and the competition tables intact.
import { existsSync, lstatSync, readFileSync, realpathSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

if (!process.argv[2]) throw Error('Pass the path of a disposable copy of the game');
const root = realpathSync(process.argv[2]);
if (existsSync(join(root, '.git'))) throw Error('Refusing a Git checkout. Use a disposable copy without .git');
const memory = join(root, 'src/knights/game/memory.ts');
if (realpathSync(memory) !== memory || lstatSync(memory).nlink !== 1) throw Error('Expected a private copy of memory.ts');
const original = readFileSync(memory, 'utf8');
const before = 'company: ({ competitions: c, quests: q, house }, k) => [...c.ridden.map((r) => r.mine),';
const after = `company: ({ competitions: c, quests: q, house }, k) => [
    // Disposable #231 overlay. A local exhibition is a one-week duty with no result.
    Object.keys(house.busy).filter((id) => house.busy[id]!.kind === 'duty' && house.busy[id]!.id === 'local-exhibition'),
    ...c.ridden.map((r) => r.mine),`;
if (original.split(before).length !== 2 || original.includes('local-exhibition')) throw Error('Expected the unmodified Good Company check');
writeFileSync(memory, original.replace(before, after));
console.log('Installed the exhibition pilot in', root);
