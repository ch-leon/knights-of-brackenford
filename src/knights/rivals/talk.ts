// src/knights/rivals/talk.ts — what is said before a joust: the record between you, and what they think of it.
import { branch } from '../people/roll';
import type { Temper } from '../../art/knights/people/face';
import type { Entrant, Offer } from '../tourney';
import { isRival } from '../tourney/field';
import { SETTLED, STRANGERS, TAUNTS, type Standing } from './content';
import { asOf, feudOf, recordOf, settlingPays } from './ledger';
import { temperOf } from './temper';
import type { FeudLevel, RivalLedger, RivalRecord } from './types';

export interface FightingTalk {
  feud: FeudLevel;
  /** "Third time this season. You have won none of them." */
  record: string;
  /** What the rival has to say. */
  taunt: string;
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

/** Before a joust against this rival, or null if they are nobody you could know. The same joust always gets the same words. */
export function fightingTalk(ledger: RivalLedger, offer: Offer, rival: Pick<Entrant, 'id' | 'name'>): FightingTalk | null {
  if (!isRival(rival) || offer.competition === 'stranger') return null;
  const now = asOf(ledger, offer.season), r = recordOf(now, rival.id), feud = feudOf(now, rival.id);
  const standing: Standing = r.won * 2 > r.met ? 'behind' : r.won * 2 < r.met ? 'ahead' : 'level';
  const lines = feud ? TAUNTS[feud][standing] : r.settled ? SETTLED : STRANGERS;
  const taunt = branch(offer.seed, `taunt ${rival.id}`).pick(lines).replace(/{rival}/g, rival.name);
  return { feud, record: recordLine(r), taunt, temper: temperOf(now, offer, rival), renown: offer.competition === 'grudge' ? settlingPays(now, rival.id) : 0 };
}
