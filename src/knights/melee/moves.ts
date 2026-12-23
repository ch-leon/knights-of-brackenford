// src/knights/melee/moves.ts — who goes where at the start of a beat.
import { other } from '../../match/joust';
import { MELEE_TUNING as T } from './tuning';
import type { Man, Melee, Place, Side } from './types';

export const standing = (men: readonly Man[], side?: Side): Man[] => men.filter((m) => m.wind > 0 && (!side || m.side === side));
export const foesAt = (men: readonly Man[], man: Man, at: Place = man.at): Man[] => standing(men, other(man.side)).filter((m) => m.at === at);
export const clamp = (v: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, v));

/** Where this knight will be next. `roll` is only read by someone trying to get round the side. */
export function nextPlace(m: Pick<Melee, 'men' | 'heeding'>, man: Man, roll: number): Place {
  const home: Place = man.side, theirs: Place = other(man.side), order = m.heeding[man.side]?.shout;
  if (order === 'shields') return home;
  if (man.at === theirs) return theirs;
  if (order === 'grab' && man.post !== 'banner') return theirs;
  if (foesAt(m.men, man).length && man.at !== 'flank') return man.at;
  if (man.wild) return theirs;
  if (man.post === 'banner') return home;
  if (man.at === home) return man.post;
  if (man.at === 'front') return theirs;
  const inTheWay = foesAt(m.men, man), k = T.flank;
  const past = inTheWay.length ? k.past + (man.who.stats.speed - Math.max(...inTheWay.map((f) => f.who.stats.speed))) * k.speed : k.open + (man.who.stats.speed - 50) * k.speed;
  return roll < clamp(past, k.min, k.max) ? theirs : 'flank';
}
