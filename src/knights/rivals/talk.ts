// src/knights/rivals/talk.ts — what is said before a joust: the record between you, and what they think of it.
import { branch } from '../people/roll';
import type { Temper } from '../../art/knights/people/face';
import type { Entrant, Offer } from '../tourney';
import type { HouseOf } from '../houses';
import { isPassing } from '../tourney/field';
import { SETTLED, STRANGERS, TAUNTS, type Standing } from './content';
import { asOf, feudOf, metHouse, recordOf, settlingPays } from './ledger';
import { STYLES } from './styles';
import { temperOf } from './temper';
import { RIVALS_TUNING as T } from './tuning';
import type { FeudLevel, RivalLedger, RivalRecord } from './types';

/** What you know of how a house rides. It has a name once you know it properly, and is only a rumour until then. */
export interface Riding { name: string | null; text: string }

export interface FightingTalk {
  feud: FeudLevel;
  /** "Third time this season. You have won none of them." */
  record: string;
  /** What the rival has to say. */
  taunt: string;
  /** How their house rides, as far as you have found out: nothing, then a rumour, then the plain habit. */
  riding: Riding | null;
  /** The face they say it with. Draw `inTemper(rival, temper)`; null is how they usually look. */
  temper: Temper | null;
  /** Extra renown for winning this one. Only A Matter of Honour can pay it. */
  renown: number;
}

const ORDINALS = ['First', 'Second', 'Third', 'Fourth', 'Fifth', 'Sixth', 'Seventh', 'Eighth', 'Ninth', 'Tenth'];
const NUMBERS = ['none', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
const count = (n: number): string => NUMBERS[n] ?? String(n);

/** How the jousts before this one went. */
function wins(won: number, met: number): string {
  if (met === 1) return won ? 'You won the last one.' : 'You lost the last one.';
  if (met === 2 && won !== 1) return won ? 'You have won both.' : 'You have won neither.';
  return won === met ? 'You have won all of them.' : `You have won ${count(won)} of them.`;
}

function recordLine({ met, won, metNow, wonNow }: RivalRecord): string {
  if (!met) return 'You have never met.';
  if (metNow) return `${ORDINALS[metNow] ?? 'Yet another'} time this season. ${wins(wonNow, metNow)}`;
  return met === 1 ? `You met once, in another season. ${won ? 'You won.' : 'You lost.'}` : `First time this season, but you have met ${met === 2 ? 'twice' : `${count(met)} times`} before. ${wins(won, met)}`;
}

/** What you have found out about how this rival's house rides, or null if that is nothing yet. */
export function ridingOf(ledger: RivalLedger, { id, style }: Pick<Entrant, 'id' | 'style'>, houseOf: HouseOf): Riding | null {
  const met = metHouse(ledger, id, houseOf);
  if (!style || met < T.learn.rumour) return null;
  return met < T.learn.habit ? { name: null, text: STYLES[style].rumour } : { name: STYLES[style].name, text: STYLES[style].habit };
}

/** Before a joust against this rival, or null if they are nobody you could know. The same joust always gets the same words. */
export function fightingTalk(ledger: RivalLedger, offer: Offer, rival: Pick<Entrant, 'id' | 'name' | 'style'>, houseOf: HouseOf): FightingTalk | null {
  if (isPassing(rival) || offer.competition === 'stranger') return null;
  const now = asOf(ledger, offer.season), r = recordOf(now, rival.id), feud = feudOf(now, rival.id);
  const standing: Standing = r.won * 2 > r.met ? 'behind' : r.won * 2 < r.met ? 'ahead' : 'level';
  const lines = feud ? TAUNTS[feud][standing] : r.settled ? SETTLED : STRANGERS;
  const taunt = branch(offer.seed, `taunt ${rival.id}`).pick(lines).replace(/{rival}/g, rival.name);
  return { feud, record: recordLine(r), taunt, riding: ridingOf(now, rival, houseOf), temper: temperOf(now, offer, rival), renown: offer.competition === 'grudge' ? settlingPays(now, rival.id) : 0 };
}
