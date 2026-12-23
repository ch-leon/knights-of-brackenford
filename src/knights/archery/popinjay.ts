// src/knights/archery/popinjay.ts — the contest from the first arrow to the verdict.
//
// It is plain data and every step returns a new one, as the joust does. Each arrow has its own dice,
// made from the seed and its number. A stand changes what the dice mean, never which dice come next.
import type { StatId } from '../../art/knights/roster';
import { branch, weighted } from '../people/roll';
import { DOWN, LINES } from './content';
import { hitChance, isPressure, leanings, marksmanship, pulls } from './odds';
import { ARCHERY_TUNING as T } from './tuning';
import { STANDS, type Archer, type Popinjay, type Reason, type Shot, type Stand, type Turn, type Verdict } from './types';

export interface PopinjaySetup { seed: number; archers: readonly Archer[] }

/** The order they take their turns in is drawn from the seed, so entering first is no help. */
export function startPopinjay({ seed, archers }: PopinjaySetup): Popinjay {
  if (!Number.isInteger(seed)) throw new Error('The Popinjay needs a whole-number seed');
  if (archers.length !== T.archers) throw new Error(`The Popinjay needs ${T.archers} archers`);
  if (new Set(archers.map((a) => a.id)).size < archers.length) throw new Error('An archer can only enter once');
  return { seed: seed >>> 0, archers: branch(seed, 'turns').shuffle(archers), shots: [], verdict: null };
}

export const isStand = (v: unknown): v is Stand => typeof v === 'string' && (STANDS as readonly string[]).includes(v);
export const feathersTaken = (p: Popinjay, id: string): number => p.shots.reduce((n, s) => n + (s.archer === id ? s.feathers : 0), 0);
export const feathersLeft = (p: Popinjay): number => T.feathers - p.shots.reduce((n, s) => n + s.feathers, 0);

/** The arrow about to be shot, or null once it is over. */
export function nextTurn(p: Popinjay): Turn | null {
  if (p.verdict) return null;
  const at = p.shots.length, archer = p.archers[at % T.archers]!, left = feathersLeft(p), pressure = isPressure(left);
  const wind = Number(weighted(branch(p.seed, `wind ${at}`), Object.fromEntries(T.wind.map((often, force) => [force, often]))));
  const chance = (stand: Stand): number => hitChance(archer.stats, stand, wind, pressure);
  const field = p.archers.reduce((n, a) => n + marksmanship(a.stats), 0) / p.archers.length;
  return { archer, number: Math.floor(at / T.archers) + 1, left, wind, field, pressure, chances: { near: chance('near'), middle: chance('middle'), far: chance('far') } };
}

/** Shoot one arrow. Without a stand, the archer whose turn it is chooses for themselves. */
export function shoot(p: Popinjay, call?: Stand): Popinjay {
  const turn = nextTurn(p);
  if (!turn) throw new Error('The parrot is already down');
  if (call !== undefined && !isStand(call)) throw new Error(`Not a stand: ${String(call)}`);
  const at = p.shots.length, dice = branch(p.seed, `arrow ${at}`), own = dice.next(), roll = dice.next(), { archer, left, wind, pressure } = turn;
  const lean = leanings(turn), stand = call ?? (own < lean.near ? 'near' : own < lean.near + lean.middle ? 'middle' : 'far');
  const chance = turn.chances[stand], hit = roll < chance, feathers = hit ? Math.min(left, T.stands[stand].feathers) : 0;
  const lines = feathers === left ? DOWN : LINES[stand][hit ? 'hit' : 'miss'];
  const shot: Shot = {
    archer: archer.id, stand, wind, pressure, chance, hit, feathers,
    headline: lines[(p.seed + at) % lines.length]!.replace('{name}', archer.name), reasons: reasonsFor(archer, stand, wind, pressure, chance, hit),
  };
  const after: Popinjay = { ...p, shots: [...p.shots, shot] };
  return { ...after, verdict: judge(after, archer) };
}

/** Only what really moved the shot, biggest first, and only what pushed it the way it went. */
function reasonsFor({ name, stats }: Archer, stand: Stand, wind: number, pressure: boolean, chance: number, hit: boolean): Reason[] {
  const pull = pulls(stats, stand, wind, pressure), out: Reason[] = [], odds = hit ? chance : 1 - chance;
  if (odds < 0.25) out.push({ kind: 'luck', helped: hit, text: `It was about a 1 in ${Math.round(1 / odds)} ${hit ? 'shot' : 'miss'}.` });
  const text = {
    aim: hit ? `${name} has a good eye.` : `${name} is no archer.`,
    wind: 'The wind took it.',
    nerve: hit ? `${name} kept a steady hand with the parrot wobbling.` : `${name}'s hands shook with the parrot wobbling.`,
  };
  const found = (['aim', 'wind', 'nerve'] as const).filter((k) => (hit ? pull[k] : -pull[k]) > 0.15).sort((a, b) => Math.abs(pull[b]) - Math.abs(pull[a]));
  return [...out, ...found.map((kind): Reason => ({ kind, helped: hit, text: text[kind] }))].slice(0, 2);
}

function judge(p: Popinjay, last: Archer): Verdict | null {
  const down = feathersLeft(p) === 0;
  if (!down && p.shots.length < T.archers * T.turns) return null;
  // Behind the winner: most feathers, then whoever took their first one sooner, then the draw.
  const first = (id: string): number => { const i = p.shots.findIndex((s) => s.archer === id && s.hit); return i < 0 ? Infinity : i; };
  const row = p.archers.map(({ id }) => ({ id, won: down && id === last.id ? 1 : 0, took: feathersTaken(p, id), first: first(id) }));
  row.sort((a, b) => b.won - a.won || b.took - a.took || (a.first === b.first ? 0 : a.first - b.first));
  const winner = p.archers.find((a) => a.id === row[0]!.id)!;
  return {
    winner: winner.id, by: down ? 'parrot' : 'dusk', places: row.map(({ id }, i) => ({ id, place: i + 1 })),
    text: down ? `${winner.name} brings down the parrot.` : `Too dark to see the parrot. ${winner.name} wins on feathers.`,
  };
}

/** Stands for one archer: a list used arrow by arrow, or a function asked before each one. */
export type StandPlan = readonly Stand[] | ((turn: Turn) => Stand | undefined);
/** Shoot the rest of it. An archer with no plan, or whose list runs out, chooses for themselves. */
export function finish(p: Popinjay, plans: Readonly<Record<string, StandPlan>> = {}): Popinjay {
  let at = p;
  for (let turn = nextTurn(at); turn; turn = nextTurn(at)) {
    const plan = plans[turn.archer.id];
    at = shoot(at, typeof plan === 'function' ? plan(turn) : plan?.[turn.number - 1]);
  }
  return at;
}
/** Shoot until it is this archer's turn, or it is over. */
export function skipTo(p: Popinjay, id: string): Popinjay {
  let at = p;
  for (let turn = nextTurn(at); turn && turn.archer.id !== id; turn = nextTurn(at)) at = shoot(at);
  return at;
}
/** Where it had got to: the same contest from its seed and one archer's stands so far. All a save needs to keep. */
export const replay = (setup: PopinjaySetup, id: string, stands: readonly Stand[]): Popinjay =>
  stands.reduce((p, stand) => skipTo(shoot(p, stand), id), skipTo(startPopinjay(setup), id));

/** A knight as an archer. Speed, Defense and Melee stay in the tent. */
export const asArcher = ({ id, name, house, stats }: Omit<Archer, 'stats'> & { stats: Readonly<Record<StatId, number>> }): Archer =>
  ({ id, name, house, stats: { archery: stats.archery, strength: stats.strength, piety: stats.piety } });
