// Every set of gear ridden against every other by equal knights: what the joust's gear is tuned with.
// Run it by hand with: npx vite-node tests/knights/gearBots.ts
import { GEAR, isCall, ridePass, SLOTS, startJoust, type Call, type JoustMatch, type Jouster, type Kit, type Side, type Slot, type Step } from '../../src/match/joust';
import { makeRng } from '../../src/utils/rng';

/** Who picks the calls: the riders themselves, or a rider told to lean on one call, who does it about half the time. */
export type Way = Call | 'own';
export interface Entry { /** Left out, they ride without any gear at all. */ kit?: Kit | undefined; way: Way }
export type Steps = Step | Partial<Record<Slot, Step>>;
const LEAN = 0.5;

export const ALL_KITS: readonly Kit[] = SLOTS.reduce<Kit[]>((all, slot) => all.flatMap((k) => GEAR[slot].map((kind) => ({ ...k, [slot]: { kind } }))), [{}]);
export const atStep = (kit: Kit, steps: Steps): Kit => Object.fromEntries(SLOTS.filter((s) => kit[s]).map((s) => [s, { ...kit[s]!, step: typeof steps === 'number' ? steps : steps[s] ?? 0 }]));
const flat = { strength: 55, speed: 55, defense: 55, melee: 55, nerve: 55 };
const rider = (id: string, kit: Kit | undefined): Jouster => ({ id, name: id, house: id === 'left' ? 'emerald' : 'dragon', stats: flat, ...(kit ? { kit } : {}) });

/** One joust between two equal knights: who won it. */
export function tilt(seed: number, left: Entry, right: Entry): JoustMatch {
  const { next } = makeRng(seed ^ 0x51ed), say = ({ way }: Entry): Call | undefined => { const x = next(); return isCall(way) && x < LEAN ? way : undefined; };
  let m = startJoust({ left: rider('left', left.kit), right: rider('right', right.kit), seed });
  while (!m.verdict) { const l = say(left), r = say(right); m = ridePass(m, { ...(l ? { left: l } : {}), ...(r ? { right: r } : {}) }); }
  return m;
}
export const wonBy = (m: JoustMatch, side: Side): boolean => m.verdict?.winner === side;

/** How often random sets at one step beat random sets at another, in percent. */
export function stepAgainst(mine: Steps, theirs: Steps, rides: number, fix: Kit = {}, way: Way = 'own'): number {
  const { next } = makeRng(77), any = (): Kit => ALL_KITS[Math.floor(next() * ALL_KITS.length)]!;
  let won = 0;
  for (let i = 0; i < rides; i++) if (wonBy(tilt(i * 7919 + 1, { kit: atStep({ ...any(), ...fix }, mine), way }, { kit: atStep(any(), theirs), way }), 'left')) won++;
  return (100 * won) / rides;
}

/** Every set at one step against a spread of the others. The best and worst are ridden again, so luck isn't counted as skill. */
export function rankSets(step: Step, ways: readonly Way[], first = 240, again = 5000): { best: [number, string]; worst: [number, string] } {
  const all = ALL_KITS.flatMap((kit) => ways.map((way): Entry => ({ kit: atStep(kit, step), way }))), { next } = makeRng(5);
  const foes = Array.from({ length: 240 }, () => all[Math.floor(next() * all.length)]!);
  const rate = (e: Entry, rides: number, from: number): number => { let won = 0; for (let i = 0; i < rides; i++) if (wonBy(tilt(i * 104729 + from, e, foes[i % foes.length]!), 'left')) won++; return (100 * won) / rides; };
  const say = (e: Entry): string => `${SLOTS.map((s) => e.kit![s]!.kind).join(' ')} (${e.way})`;
  const rows = all.map((e) => [rate(e, first, 3), e] as const).sort((a, b) => b[0] - a[0]);
  const twice = (part: typeof rows): [number, string][] => part.map(([, e]): [number, string] => [rate(e, again, 9e6), say(e)]).sort((a, b) => b[0] - a[0]);
  return { best: twice(rows.slice(0, 12))[0]!, worst: twice(rows.slice(-12)).pop()! };
}
