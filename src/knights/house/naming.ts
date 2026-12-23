// src/knights/house/naming.ts — names the knights have earned, and whether they stick. What earns each one is
// in people/earned.ts. An offer is worked out from a knight's deeds, so it waits as long as the player likes.
import { earnedBy, type Deeds, type EarnedName, type EarnedNameId } from '../people/earned';
import type { HouseKnight, HouseState } from './types';

/** `instead` is the name they go by now, which this one would replace. */
export interface NameOffer { knightId: string; id: EarnedNameId; name: string; because: string; instead?: string }

/** Everything worth counting, the jousts on their record included. */
const deedsOf = ({ deeds, record: r }: HouseKnight): Deeds => ({ ...deeds, 'joust-won': r.won, 'joust-lost': r.ridden - r.won, unhorsing: r.unhorsings });

/** Names this knight has earned and not been asked about. Two people in one house never go by the same one. */
export function namesFor(h: Pick<HouseState, 'knights'>, k: HouseKnight): readonly (EarnedName & { id: EarnedNameId })[] {
  return earnedBy(deedsOf(k)).filter((n) => !k.namesAnswered?.includes(n.id) && !h.knights.some((o) => o.byname === n.name));
}

export const becauseOf = (n: Pick<EarnedName, 'because'>, k: Pick<HouseKnight, 'name'>): string => n.because.split('{name}').join(k.name);

/** What to ask the player: one name at a time for each knight. */
export function nameOffers(h: Pick<HouseState, 'knights'>): NameOffer[] {
  return h.knights.flatMap((k) => {
    const [n] = namesFor(h, k);
    return n ? [{ knightId: k.id, id: n.id, name: n.name, because: becauseOf(n, k), ...(k.byname ? { instead: k.byname } : {}) }] : [];
  });
}
