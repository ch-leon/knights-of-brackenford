// src/knights/armoury/dealer.ts — the horse dealer: when he comes, and who he has with him. Who he brings is worked out from the house's
// seed and the week he came, and written down the first time anybody looks, so that they are still the same horses once you own one.
import type { Coat } from '../../art/knights/roster';
import type { Rng } from '../../utils/rng';
import { HORSES } from '../people/names';
import { branch } from '../people/roll';
import { ARMOURY_TUNING as T, COAT_KIND } from './tuning';
import type { Armoury, ForSale, HorseSelf } from './types';

const COATS = Object.keys(COAT_KIND) as Coat[], KINDS = [...new Set(Object.values(COAT_KIND))];

/** The turn he came, if he is here now. */
export function dealerAt(turn: number): number | null {
  const { from, every, stays } = T.dealer, since = turn - from;
  return since >= 0 && since % every < stays ? turn - (since % every) : null;
}
/** When he is next expected, not counting a visit he is on. */
export const dealerBack = (turn: number): number => { const { from, every } = T.dealer; return turn < from ? from : from + (Math.floor((turn - from) / every) + 1) * every; };

/** Somebody nobody has met. */
export function rollHorse(dice: Rng, turn: number, taken: readonly string[], coats: readonly Coat[] = COATS): HorseSelf {
  const names = HORSES.filter((n) => !taken.includes(n));
  return { name: dice.pick(names.length ? names : HORSES), coat: dice.pick(coats), since: turn };
}

/** Who he brings, one of each kind. */
export function bringOut(seed: number, visit: number, taken: readonly string[] = []): ForSale[] {
  const dice = branch(seed, `dealer ${visit}`), names = [...taken], { from, to } = T.horse;
  return dice.shuffle(KINDS).slice(0, T.dealer.brings).map((kind, i) => {
    const horse = rollHorse(dice, visit, names, COATS.filter((c) => COAT_KIND[c] === kind)), crowns = dice.int(from / 10, to / 10) * 10;
    names.push(horse.name);
    return { id: `${visit}-${i}`, kind, horse, crowns };
  });
}
/** Whoever he still has, or null while he isn't here. */
export function horsesOn(a: Armoury, seed: number, turn: number): readonly ForSale[] | null {
  const visit = dealerAt(turn);
  if (visit === null) return null;
  return a.dealt?.visit === visit ? a.dealt.horses : bringOut(seed, visit, a.things.flatMap((t) => (t.horse ? [t.horse.name] : [])));
}
/** You have had a look. */
export function lookedAt(a: Armoury, seed: number, turn: number): Armoury {
  const visit = dealerAt(turn);
  return visit === null || a.dealt?.visit === visit ? a : { ...a, dealt: { visit, horses: horsesOn(a, seed, turn)! } };
}
