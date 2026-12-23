// src/knights/rivals/temper.ts — how a rival feels about you today, worn on their face. The drawing is
// in src/art/knights/people/temper.ts: `inTemper(rival, temper)` gives you somebody to draw.
import type { Temper } from '../../art/knights/people/face';
import type { Entrant, Offer } from '../tourney';
import { isRival } from '../tourney/field';
import { TOURNEY_TUNING } from '../tourney/tuning';
import { asOf, feudOf, recordOf } from './ledger';
import { RIVALS_TUNING as T } from './tuning';
import type { RivalLedger } from './types';

/**
 * The rival's temper when they turn up to this competition, or null for their usual face: you have never
 * met, it is all settled, or they are nobody you could know. It never argues with the taunt, which goes by
 * the same record.
 */
export function temperOf(ledger: RivalLedger, offer: Pick<Offer, 'competition' | 'season' | 'week'>, rival: Pick<Entrant, 'id'>): Temper | null {
  if (!isRival(rival) || offer.competition === 'stranger') return null;
  const now = asOf(ledger, offer.season), r = recordOf(now, rival.id), { met, won, last } = r;
  if (!met) return null;
  const weeks = (offer.season - last.season) * TOURNEY_TUNING.season.weeks + offer.week - last.week;
  // Whoever is ahead, you can't look smug in a bandage.
  if (last.fell && weeks <= T.bruisedFor) return 'bruised';
  if (r.settled && !r.heat) return null;
  if (won * 2 < met) return 'smug';
  if (feudOf(now, rival.id) >= T.furiousFrom) return 'furious';
  return won * 2 > met || last.won ? 'nervous' : 'smug';
}
