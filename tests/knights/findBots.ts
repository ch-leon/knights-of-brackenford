// What each find from a quest is worth: how much more often a set wins with it than without, in wins out of a hundred. None may come to
// much more than three (docs/knights/armoury.md). Run it by hand, about half a minute; FINDS=helm,horn picks some:
//   npx vite-node tests/knights/findBots.ts
import { startJoust, ridePass, type Jouster, type Kit, type Step } from '../../src/match/joust';
import { FIND_IDS, findEffects, FINDS, type FindId } from '../../src/knights/armoury/finds';
import { makeRng } from '../../src/utils/rng';
import { ALL_KITS, wonBy } from './gearBots';

const EVEN = { strength: 55, speed: 55, defense: 55, melee: 55, nerve: 55 };
/** The second-best sword does nothing between equals, so it is tried against somebody this much better. */
const BETTER = 8;
const plus = (by: number): Jouster['stats'] => Object.fromEntries(Object.entries(EVEN).map(([s, n]) => [s, n + by])) as unknown as Jouster['stats'];
const rider = (id: string, kit: Kit, by = 0): Jouster => ({ id, name: id, house: id === 'left' ? 'emerald' : 'dragon', stats: plus(by), effects: findEffects(kit), kit });
const wins = (seed: number, mine: Kit, theirs: Kit, by: number): boolean => { let m = startJoust({ seed, left: rider('left', mine), right: rider('right', theirs, by) }); while (!m.verdict) m = ridePass(m, {}); return wonBy(m, 'left'); };

/** The same rides with the find and with the ordinary thing in its place, as well made. Both are out of 100. */
export function worthOf(id: FindId, step: Step, rides: number): { without: number; with: number } {
  const { next } = makeRng(31), any = (): Kit => ALL_KITS[Math.floor(next() * ALL_KITS.length)]!, find = FINDS[id], by = id === 'sword' ? BETTER : 0;
  let without = 0, having = 0;
  for (let i = 0; i < rides; i++) {
    const plain: Kit = find.slot === 'shield' ? { ...any(), shield: { kind: find.kind, step } } : any(), theirs = any(), seed = i * 7919 + 1;
    if (wins(seed, plain, theirs, by)) without++;
    if (wins(seed, find.slot === 'shield' ? { ...plain, shield: { ...plain.shield!, find: id } } : { ...plain, treasure: { find: id, step } }, theirs, by)) having++;
  }
  return { without: (100 * without) / rides, with: (100 * having) / rides };
}

if (process.argv[1]?.includes('vite-node') || process.env.FINDS) {
  const only = process.env.FINDS?.split(','), rides = Number(process.env.RIDES ?? 12_000);
  for (const id of FIND_IDS) if (!only || only.includes(id)) console.log(id.padEnd(9), ([0, 1, 2] as const).map((s) => { const w = worthOf(id, s, rides); return `${(w.with - w.without >= 0 ? '+' : '')}${(w.with - w.without).toFixed(1)}`; }).join('  '));
}
