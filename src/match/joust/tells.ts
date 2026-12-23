// src/match/joust/tells.ts — what a rider gives away before a pass, and what they are known for.
//
// A tell is worked out from the match so far, before anyone calls. It is usually right. It carries
// only what can be seen: nothing in it says whether it is true, so no screen can leak that.
import { counterTo, leanings, ownCall } from './calls';
import { diceFor } from './dice';
import { effectsOn, rulesOf } from './effects';
import { startJoust } from './match';
import { JOUST_TUNING as T } from './tuning';
import { CALLS, type Call, type Jouster, type JoustMatch, type Side } from './types';

/** Where to look: how they hold the lance, how they sit, or what the horse is up to. */
export type Sign = 'lance' | 'seat' | 'horse';
export interface Tell {
  sign: Sign;
  /** The call it points to. */
  suggests: Call;
  /** What the caller says about it. */
  line: string;
}

export const SIGNS: Readonly<Record<Call, Sign>> = { high: 'lance', brace: 'seat', spur: 'horse' };

const LINES: Readonly<Record<Call, readonly ((name: string) => string)[]>> = {
  high: [
    (n) => `${n} is up in the stirrups, eyeing your helmet.`,
    (n) => `${n} keeps pointing that lance at your nose. Rude.`,
    (n) => `${n} is standing tall and squinting down the lance.`,
  ],
  brace: [
    (n) => `${n} is hunched up like it's raining turnips.`,
    (n) => `${n} has curled up small in the saddle. Very small.`,
    (n) => `${n} is sitting low and tight, like a cross tortoise.`,
  ],
  spur: [
    (n) => `${n}'s horse is pawing the turf. It has somewhere to be.`,
    (n) => `${n}'s horse is digging a hole. Late for lunch, perhaps.`,
    (n) => `${n}'s horse can't stand still, and nor can ${n}.`,
  ],
};

/** How often this rider's tell is true. A cool head gives less away. */
export function honesty(rider: Jouster): number {
  const t = T.tell;
  return Math.min(t.max, Math.max(t.min, t.honest - (rider.stats.nerve - 50) * t.nerve));
}

/** What `side` gives away before the next pass, or null once the match is over. */
export function tellOf(m: JoustMatch, side: Side): Tell | null {
  if (m.verdict) return null;
  const dice = diceFor(m.seed, m.passes.length + 1), rider = m.riders[side], truth = ownCall(m, side, dice.own[side]);
  // A bluff is bait: it shows the call whose answer their real call beats. So a tell that doesn't suit
  // the rider is the one to doubt, and knowing them pays.
  const on = effectsOn(m, side), honest = rulesOf(on, 'tell')[0]?.rule.honest ?? honesty(rider);
  const suggests = rulesOf(on, 'guess').length ? CALLS[Math.floor(dice.tell[side] * CALLS.length)]! : dice.tell[side] < honest ? truth : counterTo(truth), lines = LINES[suggests];
  return { sign: SIGNS[suggests], suggests, line: lines[Math.floor(dice.words[side] * lines.length)]!(rider.name) };
}

/** What a rider is known for, the same in every match: worth learning. */
export interface Habits {
  /** The call they make most when fresh. */
  favourite: Call;
  /** How far to trust their tells. */
  face: 'open' | 'fair' | 'poker';
}

export function habitsOf(rider: Jouster): Habits {
  const { start: _worn, ...fresh } = rider;
  const w = leanings(startJoust({ seed: 0, left: fresh, right: fresh }), 'left'), h = honesty(rider);
  return { favourite: CALLS.reduce((best, c) => (w[c] > w[best] ? c : best)), face: h >= T.tell.open ? 'open' : h <= T.tell.poker ? 'poker' : 'fair' };
}
