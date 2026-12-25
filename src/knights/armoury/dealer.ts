// src/knights/armoury/dealer.ts — the horse dealer: when he comes, and who he has with him. Worked out from the house's seed and the week,
// so there is nothing to save but which of them you took home.
import type { Coat } from '../../art/knights/roster';
import type { KindOf } from '../../match/joust';
import type { Rng } from '../../utils/rng';
import { HORSES } from '../people/names';
import { branch } from '../people/roll';
import { ARMOURY_TUNING as T, COAT_KIND } from './tuning';
import type { Armoury, HorseSelf } from './types';

const COATS = Object.keys(COAT_KIND) as Coat[], KINDS = [...new Set(Object.values(COAT_KIND))];

/** The turn he came, if he is here now. */
export function dealerAt(turn: number): number | null {
  const { from, every, stays } = T.dealer, since = turn - from;
  return since >= 0 && since % every < stays ? turn - (since % every) : null;
}
/** When he is next expected, not counting a visit he is on. */
export const dealerBack = (turn: number): number => { const { from, every } = T.dealer; return turn < from ? from : from + (Math.floor((turn - from) / every) + 1) * every; };

export interface ForSale { id: string; kind: KindOf<'horse'>; horse: HorseSelf; crowns: number }

/** Somebody nobody has met. */
export function rollHorse(dice: Rng, turn: number, taken: readonly string[], coats: readonly Coat[] = COATS): HorseSelf {
  const names = HORSES.filter((n) => !taken.includes(n));
  return { name: dice.pick(names.length ? names : HORSES), coat: dice.pick(coats), since: turn };
}

/** Everybody he brought this time, one of each kind, whether or not you have bought them since. */
export function horsesOn(a: Armoury, seed: number, visit: number, taken: readonly string[] = []): ForSale[] {
  const dice = branch(seed, `dealer ${visit}`), names = [...taken], { from, to } = T.horse;
  return dice.shuffle(KINDS).slice(0, T.dealer.brings).map((kind, i) => {
    const horse = rollHorse(dice, visit, names, COATS.filter((c) => COAT_KIND[c] === kind)), crowns = dice.int(from / 10, to / 10) * 10;
    names.push(horse.name);
    return { id: `${visit}-${i}`, kind, horse, crowns };
  });
}
