// src/knights/armoury/dress.ts — somebody as they look with what they brought: their own face and hat, on that horse, behind that shield.
import type { Coat, Figure, Look, Made } from '../../art/knights/roster';
import { SLOTS, type Kit } from '../../match/joust';
import { COAT_KIND } from './tuning';

export interface Dress {
  /** The horse's coat, if somebody knows it. Without one they ride their own, as long as it is the right kind. */
  coat?: Coat;
  /** Their shield is in two pieces. */
  split?: boolean;
}
const SHOWN: Readonly<Record<NonNullable<Kit['horse']>['kind'], Coat>> = { fast: 'white', steady: 'dun', heavy: 'black' };
/** Their own, if it is a curved one: there are several, and which one is up to the house. */
const curvy = ({ shield }: Look): Look['shield'] => (shield === 'kite' || shield === 'round' || shield === 'heater' ? shield : 'kite');

export function dressed<F extends Figure>(who: F, kit: Kit, { coat, split = false }: Dress = {}): F {
  const { shield: own, ...look } = who.look, { horse, armour, shield, lance, saddle } = kit;
  const made = Object.fromEntries(SLOTS.flatMap((s) => (kit[s]?.step && !(s === 'shield' && split) ? [[s, kit[s]!.step]] : []))) as Made;
  const held = shield ? ({ tower: 'tower', curved: curvy(who.look), small: 'buckler' } as const)[shield.kind] : own;
  return {
    ...who,
    ...(horse ? { mount: { ...who.mount, coat: coat ?? (COAT_KIND[who.mount.coat] === horse.kind ? who.mount.coat : SHOWN[horse.kind]) } } : {}),
    look: {
      ...look, ...(held && !split ? { shield: held } : {}), ...(armour ? { armour: armour.kind } : {}), ...(lance ? { lance: lance.kind } : {}),
      ...(saddle && saddle.kind !== 'low' ? { saddle: saddle.kind } : {}), ...(Object.keys(made).length ? { made } : {}),
    },
  };
}
