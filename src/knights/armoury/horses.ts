// STAND-IN for branch 172's horses.ts. Taken over by theirs on merging.
import type { Coat } from '../../art/knights/roster';
import type { Rng } from '../../utils/rng';
import { COAT_KIND } from './tuning';
import type { HorseSelf } from './types';
const NAMES = ['Thistle', 'Button', 'Gravy', 'Major', 'Nettle', 'Biscuit', 'Duchess', 'Turnip'];
export function rollHorse(dice: Rng, turn: number, taken: readonly string[], coats: readonly Coat[] = Object.keys(COAT_KIND) as Coat[]): HorseSelf {
  const free = NAMES.filter((n) => !taken.includes(n));
  return { name: dice.pick(free.length ? free : NAMES), coat: dice.pick(coats), since: turn };
}
