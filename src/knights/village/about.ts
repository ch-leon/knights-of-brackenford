// src/knights/village/about.ts — what each building is for, in the words its card and panel use.
import { building, GROUP_NAMES, type BuildingId } from '../../art/knights/village/catalogue';
import { BONUSES, TRADES } from './tuning';
import { effectWords, gainWords } from './words';

export const nameOf = (id: BuildingId): string => building(id).name;

/** What a building does, in a few words, for its card. */
export function pitch(id: BuildingId): string {
  const t = TRADES[id];
  return t.places ? gainWords(t.gives).join(', ') : `Next to others: ${BONUSES.filter((b) => b.a === id).map((b) => effectWords(b.toB ?? {})).join(', ')}`;
}

/** Every neighbour that would help a building, or be helped by it. */
export function friendsOf(id: BuildingId): { name: string; who: string; effect: string }[] {
  const out: { name: string; who: string; effect: string }[] = [], g = building(id).group;
  for (const b of BONUSES) {
    const reach = b.b === 'visited' ? b.a !== id && TRADES[id].places > 0 : typeof b.b === 'string' ? b.b === id : b.b.includes(g);
    if (b.a === id) out.push({ name: b.name, who: b.b === 'visited' ? 'anywhere knights visit' : typeof b.b === 'string' ? nameOf(b.b).toLowerCase() : `${b.b.map((k) => GROUP_NAMES[k].toLowerCase()).join(' or ')} buildings`, effect: b.toA ? effectWords(b.toA) : `they get ${effectWords(b.toB!)}` });
    else if (reach && b.toB) out.push({ name: b.name, who: nameOf(b.a).toLowerCase(), effect: effectWords(b.toB) });
  }
  return out;
}
