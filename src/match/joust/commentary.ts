// src/match/joust/commentary.ts — the caller's line, and the reasons behind it.
//
// Every reason is read off the numbers that decided the pass, so the game never blames a thing that
// didn't matter.
import { callEdge } from './calls';
import { chanceOf, outcomeAt, type Rider } from './odds';
import { spursIn } from './kit';
import { JOUST_TUNING as T } from './tuning';
import { other, type Call, type Outcome, type Reason, type Side, type Strike } from './types';

type Pair<V> = Readonly<Record<Side, V>>;

const BEAT: Readonly<Record<Call, (won: string, lost: string) => string>> = {
  high: (won, lost) => `${won} aimed over ${lost}'s set shield.`,
  brace: (won, lost) => `${won}'s set shield soaked up ${lost}'s charge.`,
  spur: (won, lost) => `${won} got there before ${lost}'s high lance settled.`,
};
const SAME: Readonly<Record<Call, string>> = {
  high: 'Both aimed high, so both left themselves open.',
  brace: 'Both hid behind their shields.',
  spur: 'Both spurred on. Nobody blinked.',
};

export function headline(strikes: Pair<Strike>, names: Pair<string>, edge: Side | null, fallen: Side | null): string {
  if (fallen) return `${names[other(fallen)]} knocks ${names[fallen]} clean out of the saddle!`;
  const best = strikes[edge ?? 'left'].outcome;
  // Only an effect on what an outcome is worth can level two different hits.
  if (!edge && strikes.right.outcome !== best) return 'Two very different hits, and the same score. The judges look pleased with themselves.';
  if (!edge) {
    return ({
      miss: 'Two clean misses. The crowd wants its money back.', glance: 'A scrape each. Nothing in it.',
      shatter: 'Both lances shatter! Splinters everywhere.', crack: 'Two cracked shields! What a hit.', unhorse: '',
    } satisfies Record<Outcome, string>)[best];
  }
  const won = names[edge], lost = names[other(edge)];
  return ({
    miss: `${won} misses, and somehow comes out of it ahead.`, glance: `${won} gets a scrape on ${lost}. It counts.`, shatter: `${won} shatters a lance on ${lost}!`,
    crack: `${won} cracks ${lost}'s shield!`, unhorse: '',
  } satisfies Record<Outcome, string>)[best];
}

export function reasonsFor(riders: Pair<Rider>, strikes: Pair<Strike>, edge: Side | null, pressure: boolean): Reason[] {
  const { left, right } = riders, beat = callEdge(left.call, right.call);
  const better: Side | null = beat > 0 ? 'left' : beat < 0 ? 'right' : null;
  const out: Reason[] = [{
    kind: 'call', favours: better,
    text: better ? BEAT[riders[better].call](riders[better].who.name, riders[other(better)].who.name) : SAME[left.call],
  }];

  // The rest are ranked by how much they moved the pass, in heft, towards whoever had the better of it.
  const to = edge ?? better ?? 'left', me = riders[to], them = riders[other(to)], a = me.who.stats, d = them.who.stats;
  const name = me.who.name, rival = them.who.name, half = T.aim.edge / T.heft.edge;
  const found: (Reason & { size: number })[] = [];
  const add = (kind: Reason['kind'], favours: Side, size: number, text: string): void => { if (size > 0.05) found.push({ kind, favours, size, text }); };
  if (strikes[to].outcome !== 'miss') {
    add('strength', to, (a.strength - d.defense) * T.heft.strength, `${name}'s strength was more than ${rival}'s guard could take.`);
    add('shield', to, them.condition.cracks * T.heft.cracked, `${rival}'s shield was already cracked.`);
  }
  add('guard', to, (a.defense - d.strength) * T.heft.defense, `${name}'s defense took the sting out of it.`);
  add('aim', to, ((a.melee - d.melee) * T.aim.melee) / half, `${name} has the better lance arm.`);
  add('pace', to, (a.speed - d.speed) * (T.heft.speed + T.aim.rivalSpeed / half), `${name} had more pace.`);
  if (them.call === 'spur') add('horse', to, spursIn(them.who.kit, them.condition) * T.tired, them.condition.spurs ? `${rival}'s horse has been spurred before and had less to give.` : `${rival}'s horse came out tired and had less to give.`);
  if (pressure) add('nerve', to, ((a.nerve - d.nerve) * T.aim.nerve) / half, `${name} held their nerve with the match on the line.`);
  found.sort((x, y) => y.size - x.size);
  // Own up when it was the dice, and not when an effect made the hit.
  const best = edge && strikes[edge], chance = best && outcomeAt(best.odds, best.roll) === best.outcome ? chanceOf(best.odds, best.outcome) : 1, lucky = chance < 0.2;
  out.push(...found.slice(0, lucky ? 1 : 2).map(({ size: _size, ...r }) => r));
  if (edge && lucky) out.push({ kind: 'luck', favours: edge, text: `It was about a 1 in ${Math.round(1 / chance)} shot for ${riders[edge].who.name}.` });
  return out;
}
