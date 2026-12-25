// src/knights/village/words.ts — how the village's results and refusals read.
import { STAT_IDS, STAT_NAMES } from '../../art/knights/roster';
import { building } from '../../art/knights/village/catalogue';
import { placedOf, type Check } from './build';
import { VILLAGE } from './tuning';
import type { Effect, Gains, Village } from './types';

const signed = (n: number): string => (n < 0 ? `−${-n}` : `+${n}`);

/** "Strength +1", "Strength lesson", "+8 coins", "Energy +40": one line for each thing gained. A finished point stands in for its lesson. */
export function gainWords(g: Gains): string[] {
  return [
    ...STAT_IDS.flatMap((s) => { const n = g.lessons?.[s]; return g.stats?.[s] ? [`${STAT_NAMES[s]} +${g.stats[s]}`] : n ? [n > 1 ? `${Math.round(n * 10) / 10} ${STAT_NAMES[s]} lessons` : `${STAT_NAMES[s]} lesson`] : []; }),
    ...(g.coins ? [`${signed(g.coins)} coins`] : []), ...(g.rest ? [`Energy ${signed(g.rest)}`] : []),
  ];
}

export function effectWords(e: Effect): string {
  return [
    ...gainWords(e), ...(e.places ? [`+${e.places} place${e.places > 1 ? 's' : ''}`] : []),
    ...(e.quicker ? [`${Math.round(e.quicker * 100)}% quicker`] : []), ...(e.appeal ? ['more visits'] : []),
  ].join(', ');
}

export function refusalWords(v: Village, c: Check): string {
  if (c.ok) return '';
  const p = c.uid === undefined ? undefined : placedOf(v, c.uid), name = p ? building(p.id).name.toLowerCase() : 'building';
  switch (c.why) {
    case 'offLand': return 'Buildings have to stay in the village.';
    case 'road': return 'Keep the road clear.';
    case 'taken': return `The ${name} is already there.`;
    case 'noRoad': return `Too far from a road. It needs one within ${VILLAGE.maxFootpath} tiles.`;
    case 'cutsOff': return `That would block the way to the ${name}.`;
    case 'coins': return 'You can’t afford that yet.';
    case 'keep': return 'The keep stays.';
    case 'gone': return 'That building has gone.';
  }
}
