// src/knights/melee/melee.ts — a melee from the first horn to the verdict.
//
// It is plain data and every beat returns a new one, so a screen can play it a beat at a time and let
// you shout, a test can run it to the end, and a reload is the same shouts played again.
//
// Each beat has its own dice, made from the seed and the beat number, and always throws the same number
// of them. A shout or a placing changes what the dice mean, never which dice come next.
import { other } from '../../match/joust';
import { branch } from '../people/roll';
import { ownShout } from './captain';
import { clamp, foesAt, nextPlace, standing } from './moves';
import { MELEE_TUNING as T } from './tuning';
import { POSTS, SHOUTS, TEAM, type Beat, type Blow, type Fighter, type Man, type Melee, type MeleeVerdict, type Place, type Placing, type Rise, type Shout, type Side } from './types';
import { headline } from './words';

export interface MeleeSide { team: readonly Fighter[]; placing: Placing }
export interface MeleeSetup { seed: number; left: MeleeSide; right: MeleeSide }
/** One beat's shouts. Leave a side out and its captain decides; null is a deliberate silence. */
export type Shouts = Partial<Record<Side, Shout | null>>;

const windOf = ({ stats: s }: Fighter): number => T.wind.base + (s.defense - 50) * T.wind.defense + (s.piety - 50) * T.wind.piety;

/** What sort of day this knight is having, -1 to 1. Ask before placing them: it is only fair to show it. */
export const formOn = (seed: number, id: string): number => branch(seed >>> 0, `form ${id}`).next() * 2 - 1;

export function startMelee({ seed, left, right }: MeleeSetup): Melee {
  if (!Number.isInteger(seed)) throw new Error('A melee needs a whole-number seed');
  const line = ({ team, placing }: MeleeSide, side: Side): Man[] => {
    if (team.length !== TEAM || placing.length !== TEAM) throw new Error(`A melee needs ${TEAM} knights a side, each with a place to stand`);
    return team.map((who, i) => {
      const post = placing[i]!;
      if (!POSTS.includes(post)) throw new Error(`Not a place to stand: ${String(post)}`);
      return { who, side, post, at: post === 'banner' ? side : post, wind: windOf(who), full: windOf(who), form: formOn(seed, who.id), secondWind: false, wild: false, tended: 0, floored: 0 };
    });
  };
  const men = [...line(left, 'left'), ...line(right, 'right')];
  if (new Set(men.map((m) => m.who.id)).size < men.length) throw new Error('Nobody can fight twice in one melee');
  return { seed: seed >>> 0, men, beats: [], pull: { left: 0, right: 0 }, heeding: { left: null, right: null }, verdict: null };
}

export function shoutsLeft(m: Melee, side: Side): number {
  const used = m.beats.filter((b) => b.shouts[side]).length, led = standing(m.men, side).some((k) => k.who.order === 'Commander');
  return Math.max(0, T.shouts + (led ? T.commander : 0) - used);
}

/** Whether a shout would do anything now. Nobody can get up if nobody is down. */
export function canShout(m: Melee, side: Side, shout: Shout): boolean {
  if (m.verdict || !shoutsLeft(m, side)) return false;
  if (shout === 'up') return m.men.some((k) => k.side === side && k.wind <= 0);
  return shout !== 'grab' || standing(m.men, side).some((k) => k.post !== 'banner' && k.at !== other(side));
}

export interface MeleeInfo { number: number; last: number; standing: Readonly<Record<Side, number>>; shouts: Readonly<Record<Side, number>> }
export const meleeInfo = (m: Melee): MeleeInfo => ({
  number: m.beats.length, last: T.beats,
  standing: { left: standing(m.men, 'left').length, right: standing(m.men, 'right').length },
  shouts: { left: shoutsLeft(m, 'left'), right: shoutsLeft(m, 'right') },
});

interface Dice { target: number; hit: number; hurt: number; slip: number; rise: number; tend: number }

/** Fight one beat. Throws if it is already decided, or a shout can't be made. */
export function fightBeat(m: Melee, shouts: Shouts = {}): Melee {
  if (m.verdict) throw new Error('This melee is over');
  const number = m.beats.length + 1, rng = branch(m.seed, `beat ${number}`);
  const dice = m.men.map((): Dice => ({ target: rng.next(), hit: rng.next(), hurt: rng.next(), slip: rng.next(), rise: rng.next(), tend: rng.next() }));
  const captains = { left: rng.next(), right: rng.next() }, coin = rng.next();

  const heard = (side: Side): Shout | null => {
    const shout = shouts[side];
    if (shout === undefined) return ownShout(m, side, captains[side]);
    if (shout === null) return null;
    if (!SHOUTS.includes(shout) || !canShout(m, side, shout)) throw new Error(`Can't shout that now: ${String(shout)}`);
    return shout;
  };
  const called = { left: heard('left'), right: heard('right') };
  const heed = (side: Side): Melee['heeding'][Side] => {
    const shout = called[side];
    if (shout && shout !== 'up') return { shout, beats: T.shout[shout].beats };
    return m.heeding[side];
  };
  const heeding = { left: heed('left'), right: heed('right') };

  let men: Man[] = m.men.map((k) => ({ ...k }));
  const ask = (side: Side): Shout | undefined => heeding[side]?.shout;

  // Up on a shout, then up on a Cleric's hand.
  const rises: Rise[] = [], busy = new Set<string>();
  const raise = (k: Man, share: number, why: Rise['why'], by: string | null): void => {
    k.wind = k.full * share; k.at = k.side; k.wild = false;
    rises.push({ id: k.who.id, why, by });
  };
  for (const side of ['left', 'right'] as const) {
    if (called[side] === 'up') {
      const down = men.filter((k) => k.side === side && k.wind <= 0), first = down.reduce((a, b) => (b.who.stats.piety > a.who.stats.piety ? b : a));
      for (const k of down) if (k === first || dice[men.indexOf(k)]!.rise < T.shout.up.chance + (k.who.stats.piety - 50) * T.shout.up.piety) { raise(k, T.shout.up.wind, 'shout', null); busy.add(k.who.id); }
    }
    for (const cleric of standing(men, side)) {
      const down = men.find((k) => k.side === side && k.wind <= 0);
      if (!down || cleric.who.order !== 'Cleric' || cleric.tended >= T.cleric.times || busy.has(cleric.who.id)) continue;
      if (dice[men.indexOf(cleric)]!.tend >= T.cleric.chance + (cleric.who.stats.piety - 50) * T.cleric.piety) continue;
      cleric.tended++; busy.add(cleric.who.id);
      raise(down, T.cleric.wind, 'cleric', cleric.who.id);
    }
  }

  // Everyone moves at once.
  const field = { men, heeding }, going = men.map((k, i): Place => (k.wind > 0 && number > 1 && !busy.has(k.who.id) ? nextPlace(field, k, dice[i]!.slip) : k.at));
  // A shout to move is obeyed from the first beat.
  if (number === 1) men.forEach((k, i) => { if (ask(k.side) === 'shields' || ask(k.side) === 'grab') going[i] = nextPlace(field, k, dice[i]!.slip); });
  const moves = men.flatMap((k, i) => (going[i] !== k.at ? [{ id: k.who.id, from: k.at, to: going[i]! }] : []));
  men = men.map((k, i) => ({ ...k, at: going[i]! }));

  // Everyone swings at once, so nobody is luckier for being on the left.
  const blows: Blow[] = [], before = men.map((k) => ({ ...k }));
  men.forEach((k, i) => {
    if (k.wind <= 0 || busy.has(k.who.id)) return;
    const d = dice[i]!, close = foesAt(before, k), shooting = !close.length && k.post === 'banner' && k.at === k.side;
    const marks = close.length ? close : shooting ? standing(before, other(k.side)).filter((f) => f.at === 'front' || f.at === 'flank') : [];
    if (!marks.length) return;
    const mark = marks[Math.floor(d.target * marks.length)]!, me = k.who.stats, them = mark.who.stats, mine = ask(k.side), theirs = ask(mark.side);
    const guard = theirs === 'shields' ? T.shout.shields.guard : theirs === 'charge' ? -T.shout.charge.open : 0;
    let odds: number, force: number;
    if (shooting) {
      const a = T.arrow;
      odds = clamp(a.hit + (me.archery - 50) * a.archery + k.form * T.form.hit, a.min, a.max);
      force = a.base * Math.exp((me.archery - 50) * a.bite - (them.defense - 50) * a.defense - guard + k.form * T.form.force);
    } else {
      const c = T.shout.charge, s = T.shout.shields;
      const feet = k.at === 'flank' ? (me.speed - them.speed) * T.hit.sideSpeed : (me.melee - 50) * T.hit.melee - (them.speed - 50) * T.hit.rivalSpeed;
      const elbows = k.at === k.side ? T.crowd.banner : k.at === 'front' ? T.crowd.front : 0;
      const crowd = Math.max(0, standing(before, k.side).filter((x) => x.at === k.at).length - T.crowd.room) * elbows;
      odds = clamp(T.hit.base + feet - crowd + k.form * T.form.hit + (mine === 'charge' ? c.hit : mine === 'shields' ? s.hit : 0), T.hit.min, T.hit.max);
      force = T.hurt.base * Math.exp((me.strength - 50) * T.hurt.strength - (them.defense - 50) * T.hurt.defense - guard + k.form * T.form.force
        + (mine === 'charge' ? c.force : 0) + (k.who.order === 'Berserker' ? T.berserker.force : 0));
    }
    const landed = d.hit < odds, hurt = landed ? force * (1 + (d.hurt * 2 - 1) * T.hurt.spread) : 0;
    blows.push({ by: k.who.id, on: mark.who.id, kind: shooting ? 'arrow' : 'blow', landed, hurt, floored: false });
  });
  const find = (id: string): Man => men.find((k) => k.who.id === id)!;
  const wild: string[] = [], winds: Rise[] = [];
  blows.forEach((b, i) => {
    const mark = find(b.on), by = find(b.by);
    if (!b.landed || mark.wind <= 0) return;
    mark.wind = Math.max(0, mark.wind - b.hurt);
    if (mark.wind > 0) return;
    blows[i] = { ...b, floored: true }; by.floored++;
    if (by.who.order === 'Berserker' && b.kind === 'blow' && !by.wild) { by.wild = true; wild.push(b.by); }
  });
  men.forEach((k, i) => {
    if (k.wind > 0 || before[i]!.wind <= 0) return;
    if (!k.secondWind && dice[i]!.rise < Math.max(T.secondWind.min, T.secondWind.chance + (k.who.stats.piety - 50) * T.secondWind.piety)) {
      k.wind = k.full * T.secondWind.wind; k.secondWind = true; winds.push({ id: k.who.id, why: 'second wind', by: null });
    } else k.wild = false;
  });

  // A banner comes up only while nobody is standing beside it.
  const tug = (side: Side): number => {
    const pulling = standing(men, side).filter((k) => k.at === other(side) && !busy.has(k.who.id) && !before.some((f) => f.side !== side && f.wind > 0 && f.at === k.at));
    return Math.min(1, m.pull[side] + pulling.reduce((n, k) => n + T.pull.base + (k.who.stats.strength - 50) * T.pull.strength, 0));
  };
  const pull = { left: tug('left'), right: tug('right') };
  const fades = (side: Side): Melee['heeding'][Side] => { const h = heeding[side]; return h && h.beats > 1 ? { ...h, beats: h.beats - 1 } : null; };
  const done = { ...m, men, pull, heeding: { left: fades('left'), right: fades('right') } };
  const beat: Beat = { number, shouts: called, rises, moves, blows, winds, wild, pull, headline: '' };
  const verdict = judge(done, number, coin);
  return { ...done, beats: [...m.beats, { ...beat, headline: headline(m, done, beat, verdict, coin) }], verdict };
}

function judge(m: Melee, number: number, coin: number): MeleeVerdict | null {
  const left = standing(m.men, 'left'), right = standing(m.men, 'right'), sum = (men: Man[], of: (k: Man) => number): number => men.reduce((n, k) => n + of(k), 0);
  // Whatever is still level after everything else goes to the coin.
  const better = (...gaps: number[]): Side => { const gap = gaps.find((g) => g !== 0) ?? coin - 0.5; return gap > 0 ? 'left' : 'right'; };
  // A side goes by its Commander's name, or whoever was put down first.
  const windGap = sum(left, (k) => k.wind) - sum(right, (k) => k.wind), lot = (side: Side): string => { const team = m.men.filter((k) => k.side === side); return `${(team.find((k) => k.who.order === 'Commander') ?? team[0]!).who.name}'s lot`; };
  if (m.pull.left >= 1 || m.pull.right >= 1) {
    const winner = better(m.pull.left - m.pull.right, left.length - right.length, windGap);
    return { winner, by: 'banner', text: `The banner is up, and running away with ${lot(winner)}.` };
  }
  if (!left.length || !right.length) {
    const winner = better(left.length - right.length, m.pull.left - m.pull.right), last = winner === 'left' ? left : right;
    return { winner, by: 'last standing', text: !last.length ? 'Everyone is on the floor. The judges pick the tidier pile.' : last.length === 1 ? `${last[0]!.who.name} is the last one standing.` : `${last.length} still standing, and nobody left to hit.` };
  }
  if (number < T.beats) return null;
  const winner = better(m.pull.left - m.pull.right, windGap);
  return { winner, by: 'judges', text: `The judges want their supper. They give it to ${lot(winner)}.` };
}

/** Shouts for a whole melee: one entry a beat, or a function asked before each one. Undefined leaves it to the captain. */
export type MeleePlan = readonly (Shout | null)[] | ((m: Melee) => Shout | null | undefined);

/** Fight a melee to its verdict. A side with no plan, or whose list runs out, is left to its captain. */
export function simulateMelee(setup: MeleeSetup, plans: Partial<Record<Side, MeleePlan>> = {}): Melee {
  let m = startMelee(setup);
  const ask = (plan: MeleePlan | undefined): Shout | null | undefined => (typeof plan === 'function' ? plan(m) : plan?.[m.beats.length]);
  while (!m.verdict) {
    const left = ask(plans.left), right = ask(plans.right);
    m = fightBeat(m, { ...(left !== undefined ? { left } : {}), ...(right !== undefined ? { right } : {}) });
  }
  return m;
}
