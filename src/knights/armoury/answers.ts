// src/knights/armoury/answers.ts — about how often one set of gear beats another between equal riders, read off the joust's own odds. No
// dice, so it is the same every time, and quick enough to go through every set a house could put together.
import { attack, CALLS, GEAR_TUNING, JOUST_TUNING, knobsOf, OUTCOMES, SLOTS, type Condition, type Jouster, type Kit, type Outcome, type Piece, type Slot } from '../../match/joust';

const { points: POINTS, passes: PASSES } = JOUST_TUNING;
const EVEN: Jouster['stats'] = { strength: 55, speed: 55, defense: 55, melee: 55, nerve: 55 };
const jouster = (kit: Kit): Jouster => ({ id: '', name: '', house: 'emerald', stats: EVEN, kit });

/** One rider partway through, on average: what they have taken so far, and how likely their shield is to be in pieces. */
interface State { who: Jouster; cracks: number; split: number; spurs: number; hurt: number; /** The chance that a high saddle still has a fall left in it. */ seat: number }
const fresh = (kit: Kit): State => ({ who: jouster(kit), cracks: 0, split: 0, spurs: 0, hurt: 0, seat: kit.saddle?.kind === 'high' ? 1 : 0 });
const stateOf = ({ cracks, split, spurs, hurt }: State): Condition => ({ cracks: split > 0.5 ? Math.max(cracks, GEAR_TUNING.broken) : Math.min(cracks, GEAR_TUNING.broken - 0.01), spurs, hurt });

const none = (): Record<Outcome, number> => ({ miss: 0, glance: 0, shatter: 0, crack: 0, unhorse: 0 });
/** What each lance does in a pass, over whatever the two of them might call. */
function clash(me: State, them: State, last: boolean): [mine: Record<Outcome, number>, theirs: Record<Outcome, number>] {
  const out = [none(), none()] as const, mine = { who: me.who, condition: stateOf(me) }, theirs = { who: them.who, condition: stateOf(them) }, share = 1 / (CALLS.length * CALLS.length);
  const first = ({ who: { kit } }: State): number => (kit?.lance ? knobsOf('lance', kit.lance).first ?? 0 : 0), long = [first(me), first(them)] as const;
  for (const a of CALLS) for (const b of CALLS) {
    const hits = [attack({ ...mine, call: a }, { ...theirs, call: b }, last), attack({ ...theirs, call: b }, { ...mine, call: a }, last)] as const;
    // Two good hits at once: the longer lance spoils the other one. Two falls at once: the heavier hit gets there, and the other lance breaks on the way.
    const well = hits.map(({ odds: o }) => o.shatter + o.crack + o.unhorse), both = hits[0].odds.unhorse * hits[1].odds.unhorse, late = hits[0].heft === hits[1].heft ? 0.5 : hits[0].heft > hits[1].heft ? 0 : 1;
    ([0, 1] as const).forEach((i) => {
      const { odds } = hits[i], spoilt = long[i] ? 0 : long[1 - i]! * well[1 - i]!, slower = both * (i ? 1 - late : late);
      const now = { miss: odds.miss, glance: odds.glance + well[i]! * spoilt, shatter: odds.shatter * (1 - spoilt) + slower, crack: odds.crack * (1 - spoilt), unhorse: odds.unhorse * (1 - spoilt) - slower };
      for (const o of OUTCOMES) out[i]![o] += now[o] * share;
    });
  }
  return [out[0], out[1]];
}
/** What a hit leaves them with, and the chance that it put them on the ground. */
function takes(s: State, hit: Record<Outcome, number>): { next: State; falls: number; hit: Record<Outcome, number> } {
  const kit = s.who.kit!, saved = kit.saddle?.kind === 'straps' ? 1 : s.seat, held = hit.unhorse * saved, crack = hit.crack + held, falls = hit.unhorse - held;
  const hurt = (kit.armour?.kind === 'light' ? hit.crack : 0) + (kit.armour?.kind === 'plate' ? 0 : held);
  return { falls, hit: { ...hit, crack, unhorse: falls }, next: { ...s, cracks: s.cracks + crack, split: s.split + (1 - s.split) * Math.min(1, s.cracks) * crack, spurs: s.spurs + 1 / CALLS.length, hurt: s.hurt + hurt, seat: s.seat * (1 - hit.unhorse) } };
}
/** About the chance that a normal roll comes up below this many standard deviations. */
const below = (z: number): number => 1 / (1 + Math.exp(-1.7 * z));

/** The same few pairs are asked about over and over in one evening, by seven houses. */
const worked = new Map<string, number>(), KEEP = 20_000;
/** Start an independent survey career without kit comparisons left over from another house. */
export function clearGearComparisons(): void { worked.clear(); }
const nameFor = (kit: Kit): string => { let key = ''; for (const s of SLOTS) { const p = kit[s]; key += p ? `${p.kind}${p.step ?? 0}` : '-'; } return key; };
/** About how often the first set beats the second: 0.5 is even. */
export function edgeOf(mine: Kit, theirs: Kit): number {
  const key = `${nameFor(mine)}/${nameFor(theirs)}`, was = worked.get(key);
  if (was !== undefined) return was;
  if (worked.size >= KEEP) worked.clear();
  const now = workOut(mine, theirs);
  worked.set(key, now);
  return now;
}
function workOut(mine: Kit, theirs: Kit): number {
  let me = fresh(mine), them = fresh(theirs), on = 1, won = 0, lead = 0, spread = 0;
  for (let pass = 1; pass <= PASSES; pass++) {
    const last = pass === PASSES, [ours, back] = clash(me, them, last), a = takes(them, ours), b = takes(me, back);
    won += on * a.falls; on *= 1 - a.falls - b.falls; them = a.next; me = b.next;
    for (const [side, { hit }] of [[1, a], [-1, b]] as const) {
      const stays = 1 - hit.unhorse, of = (f: (p: number) => number): number => OUTCOMES.reduce((n, o) => n + (o === 'unhorse' ? 0 : f(POINTS[o]) * hit[o] / stays), 0), m = of((p) => p);
      lead += side * m; spread += of((p) => p * p) - m * m;
    }
  }
  return won + on * below(lead / Math.sqrt(spread));
}

/** The choices for each slot, best first or in any order. Every slot has to have at least one. */
export type Choices = { readonly [S in Slot]: readonly Piece<S>[] };
/** The set, out of these choices, that does best against all of `foes` together. Starts from `from` and changes one thing at a time while that helps. */
export function bestAgainst(choices: Choices, foes: readonly Kit[], from: Kit): Kit {
  const worth = (kit: Kit): number => foes.reduce((n, foe) => n + edgeOf(kit, foe), 0) / foes.length;
  let best = from, most = worth(from);
  for (let round = 0; round < ROUNDS; round++) {
    const was = best;
    for (const slot of SLOTS) for (const piece of choices[slot]) {
      if (piece.kind === best[slot]?.kind && (piece.step ?? 0) === (best[slot]?.step ?? 0)) continue;
      const kit = { ...best, [slot]: piece }, now = worth(kit);
      // A hair better isn't worth changing for, and neither is a rounding error.
      if (now > most + WORTH_IT) { best = kit; most = now; }
    }
    if (best === was) break;
  }
  return best;
}
const ROUNDS = 3, WORTH_IT = 0.002;
