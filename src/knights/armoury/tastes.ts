// src/knights/armoury/tastes.ts — what the other riders turn up in: a Plain set each, to the taste of whoever pays for it.
//
// This stands in until rival houses keep an armoury of their own (docs/knights/armoury.md, piece 6). A rider always brings the same
// things while they ride for the same house, so there is something to learn about them.
import type { Coat } from '../../art/knights/roster';
import { GEAR, type Kit, type Slot } from '../../match/joust';
import { chance, branch } from '../people/roll';
import type { StyleId } from '../rivals/styles';
import { COAT_KIND } from './tuning';

type Taste = { readonly [S in Exclude<Slot, 'horse'>]: NonNullable<Kit[S]>['kind'] };
/** What each lord or lady buys when left alone in a shop. Not Lord Oddwick (`moon`), who buys whatever the moon says. */
export const TASTES: Readonly<Partial<Record<StyleId, Taste>>> = {
  soup: { armour: 'plate', shield: 'tower', lance: 'hollow', saddle: 'straps' },
  hedge: { armour: 'mail', shield: 'tower', lance: 'long', saddle: 'low' },
  cows: { armour: 'light', shield: 'curved', lance: 'hollow', saddle: 'low' },
  noon: { armour: 'light', shield: 'small', lance: 'long', saddle: 'high' },
  bills: { armour: 'mail', shield: 'curved', lance: 'long', saddle: 'high' },
  blunt: { armour: 'plate', shield: 'tower', lance: 'oak', saddle: 'low' },
};
/** How often a rider brings what their house likes, thing by thing. Raise it and a house is easier to prepare for. */
const LOYAL = 0.65;

/** What you would guess they bring if you had never seen them: what their house likes, or nothing clever. */
export const usualKit = (coat: Coat, style?: StyleId): Kit => {
  const { armour, shield, lance, saddle } = (style && TASTES[style]) ?? { armour: 'mail', shield: 'tower', lance: 'long', saddle: 'low' } as const;
  return { horse: { kind: COAT_KIND[coat] }, armour: { kind: armour }, shield: { kind: shield }, lance: { kind: lance }, saddle: { kind: saddle } };
};

/** One rider's Plain set. Their horse is the one they have always had, and its coat says what kind it is. */
export function plainKit(seed: number, rider: string, coat: Coat, style?: StyleId): Kit {
  const dice = branch(seed, `kit ${rider}`), taste = style && TASTES[style];
  const pick = <S extends Exclude<Slot, 'horse'>>(slot: S): NonNullable<Kit[S]> => {
    const any = dice.pick(GEAR[slot] as readonly NonNullable<Kit[S]>['kind'][]), likes = chance(dice, LOYAL);
    return { kind: taste && likes ? taste[slot] : any } as NonNullable<Kit[S]>;
  };
  return { horse: { kind: COAT_KIND[coat] }, armour: pick('armour'), shield: pick('shield'), lance: pick('lance'), saddle: pick('saddle') };
}
