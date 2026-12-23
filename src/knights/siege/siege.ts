// src/knights/siege/siege.ts — the wooden castle, from the first horn to the supper bell. Five storm it
// and five hold it, and the flag in the yard decides it.
//
// It is plain data and every beat returns a new one, so a screen can play it a beat at a time and let
// you shout, a test can run it to the end, and a reload is the same shouts played again.
//
// Each beat has its own dice, made from the seed and the beat number, and always throws the same number
// of them. A shout or a job changes what the dice mean, never which dice come next.
import { formOn } from '../melee';
import { branch } from '../people/roll';
import { at, canShout, going, minding, ownShout, reinforce, shoutsLeft } from './captain';
import { SIEGE_TUNING as T } from './tuning';
import { JOBS, POSTS, SHOUTS, TEAM, type Beat, type Blow, type Fighter, type Job, type Jobs, type Man, type Mend, type Place, type Posts, type Shout, type Siege, type SiegeVerdict } from './types';
import { headline } from './words';

export interface SiegeSetup { seed: number; storm: { team: readonly Fighter[]; jobs: Jobs }; hold: { team: readonly Fighter[]; posts: Posts } }

const clamp = (v: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, v));
const windOf = ({ stats: s }: Fighter): number => T.wind.base + (s.defense - 50) * T.wind.defense + (s.piety - 50) * T.wind.piety;
/** Where each job is done, until the gate falls in. */
export const STARTS: Readonly<Record<Job, Place>> = { ram: 'door', bow: 'mound', aid: 'camp', flag: 'ladder' };

export function startSiege({ seed, storm, hold }: SiegeSetup): Siege {
  if (!Number.isInteger(seed)) throw new Error('A siege needs a whole-number seed');
  if ([storm.team, storm.jobs, hold.team, hold.posts].some((x) => x.length !== TEAM)) throw new Error(`A siege needs ${TEAM} knights a side, each with something to do`);
  const body = (who: Fighter): Pick<Man, 'who' | 'wind' | 'full' | 'form' | 'floored' | 'tended'> => ({ who, wind: windOf(who), full: windOf(who), form: formOn(seed, who.id), floored: 0, tended: 0 });
  const men: Man[] = [
    ...storm.team.map((who, i): Man => { const job = storm.jobs[i]!; if (!JOBS.includes(job)) throw new Error(`Not a job: ${String(job)}`); return { ...body(who), camp: 'storm', job, at: STARTS[job] }; }),
    ...hold.team.map((who, i): Man => { const post = hold.posts[i]!; if (!POSTS.includes(post)) throw new Error(`Not a place to stand: ${String(post)}`); return { ...body(who), camp: 'hold', post, at: post }; }),
  ];
  if (new Set(men.map((m) => m.who.id)).size < men.length) throw new Error('Nobody can be on both sides of a wall');
  return { seed: seed >>> 0, men, beats: [], gate: 0, flag: 0, heeding: null, verdict: null };
}

export interface SiegeInfo { number: number; last: number; storm: number; hold: number; shouts: number }
export const siegeInfo = (s: Siege): SiegeInfo => ({ number: s.beats.length, last: T.beats, storm: going(s.men, 'storm').length, hold: going(s.men, 'hold').length, shouts: shoutsLeft(s) });

/** Fight one beat. Leave the shout out and they decide for themselves; null is a deliberate silence. */
export function stormBeat(s: Siege, said?: Shout | null): Siege {
  if (s.verdict) throw new Error('This siege is over');
  const number = s.beats.length + 1, rng = branch(s.seed, `beat ${number}`);
  const dice = s.men.map(() => ({ target: rng.next(), hit: rng.next(), hurt: rng.next(), luck: rng.next(), again: rng.next(), tend: rng.next() }));
  const roll = rng.next(), coin = rng.next();
  if (said && (!SHOUTS.includes(said) || !canShout(s, said))) throw new Error(`Can't shout that now: ${String(said)}`);
  const shout = said === undefined ? ownShout(s, roll) : said, heeding = shout ? { shout, beats: T.shout[shout].beats } : s.heeding, order = heeding?.shout;
  const men: Man[] = s.men.map((k) => ({ ...k })), index = (id: string): number => men.findIndex((k) => k.who.id === id), covered = order === 'cover', work = covered ? T.shout.cover.work : 1;

  // The sponge first, so somebody can be back up in time to be hit again.
  const mends: Mend[] = [], seen = new Set<string>();
  men.forEach((k, i) => {
    if (k.camp !== 'storm' || k.job !== 'aid' || k.wind <= 0) return;
    const cleric = k.who.order === 'Cleric' ? T.aid.cleric : { raise: 0, sponge: 0 }, piety = k.who.stats.piety - 50;
    const down = men.find((x) => x.camp === 'storm' && x.wind <= 0 && !seen.has(x.who.id));
    if (down && dice[i]!.tend < clamp(T.aid.raise + cleric.raise + piety * T.aid.piety, T.aid.min, T.aid.max)) {
      down.wind = down.full * T.aid.wind; k.tended++; seen.add(down.who.id); mends.push({ by: k.who.id, on: down.who.id, up: true, wind: down.wind });
      return;
    }
    const sore = men.filter((x) => x.camp === 'storm' && x.wind > 0 && x.wind < x.full && !seen.has(x.who.id)).sort((a, b) => a.wind / a.full - b.wind / b.full)[0];
    if (!sore) return;
    sore.wind = Math.min(sore.full, sore.wind + sore.full * Math.max(0.02, T.aid.sponge + cleric.sponge + piety * T.aid.sponging));
    seen.add(sore.who.id); mends.push({ by: k.who.id, on: sore.who.id, up: false, wind: sore.wind });
  });
  const woken = new Set(mends.filter((m) => m.up).map((m) => m.on));

  // Then everybody goes where they are going. Those inside have already seen it coming.
  let climbing = 0;
  const from = men.map((k) => k.at), shift = number > 1 ? reinforce({ men, gate: s.gate }) : null, up = at(men, 'hold', 'wall').filter((k) => k !== shift?.who), slips: string[] = [], shoves: Blow[] = [];
  men.forEach((k, i) => {
    if (k.wind <= 0 || number === 1 || woken.has(k.who.id)) return;
    if (k.camp === 'hold') { if (k === shift?.who) k.at = shift.to; else if (k.at === 'gate' && s.gate >= 1) k.at = 'yard'; return; }
    if (k.at === 'yard' || k.at === 'pole' || k.job === 'aid') return;
    // With the gate in, it is quicker to walk. Archers keep shooting while there is anybody to shoot.
    const idle = k.job === 'bow' && !up.length;
    if (s.gate >= 1 && (k.job !== 'bow' || idle)) { k.at = 'yard'; return; }
    if (idle && k.at === 'mound') { k.at = 'ladder'; return; }
    if (k.at !== 'ladder' || climbing >= T.ladder.holds) return;
    climbing++;
    const l = T.ladder, d = dice[i]!, nobody = !up.length;
    const odds = clamp((nobody ? l.open : l.past - l.each * (up.length - 1)) + (k.who.stats.speed - 50) * l.speed + (order === 'duck' ? T.shout.duck.ladder : 0), l.min, l.max);
    if (d.luck < odds) { k.at = 'yard'; return; }
    if (nobody || order === 'duck' || d.tend >= l.shove) { slips.push(k.who.id); return; }
    shoves.push({ by: up[Math.floor(d.target * up.length)]!.who.id, on: k.who.id, kind: 'shove', landed: true, hurt: l.hurt * (covered ? 1 - T.shout.cover.guard : 1), floored: false });
  });
  // Anybody in the yard that nobody has picked makes for the pole, and leaves it if somebody does.
  const { by: marked, free } = minding(men);
  men.forEach((k, i) => { if (k.camp === 'storm' && k.wind > 0 && !woken.has(k.who.id) && (from[i] === 'yard' || from[i] === 'pole')) k.at = free.includes(k) ? 'pole' : 'yard'; });
  const moves = men.flatMap((k, i) => (k.at !== from[i] ? [{ id: k.who.id, from: from[i]!, to: k.at }] : []));

  // Everyone throws, shoots and swings at once.
  const blows: Blow[] = [...shoves], before = men.map((k) => ({ ...k })), busy = new Set(shoves.map((b) => b.by));
  const force = (k: Man, base: number, bite: number, on: Man, defense: number, roll01: number): number => base * Math.exp(bite - (on.who.stats.defense - 50) * defense + k.form * T.form.force) * (0.6 + roll01 * 0.8);
  const holy = (k: Man): number => (k.who.order === 'Cleric' ? T.clergy : 1);
  const raiders = at(before, 'storm', 'yard', 'pole'), guards = at(before, 'hold', 'yard');
  men.forEach((k, i) => {
    if (k.wind <= 0 || woken.has(k.who.id) || busy.has(k.who.id)) return;
    const d = dice[i]!, me = k.who.stats, form = k.form * T.form.hit;
    if (k.at === 'yard' || k.at === 'pole') {
      const foes = k.camp === 'hold' ? raiders : guards, mark = k.camp === 'hold' ? foes.find((f) => f.who.id === marked.get(k.who.id)) : foes.find((g) => marked.get(g.who.id) === k.who.id) ?? foes[Math.floor(d.target * foes.length)];
      if (!mark) return;
      const odds = clamp(T.blow.hit + (me.melee - 50) * T.blow.melee + form, T.blow.min, T.blow.max), landed = d.hit < odds * holy(mark);
      blows.push({ by: k.who.id, on: mark.who.id, kind: 'blow', landed, hurt: landed ? force(k, T.blow.base, (me.strength - 50) * T.blow.strength + (k.who.order === 'Berserker' ? T.berserker.force : 0), mark, T.blow.defense, d.hurt) * (covered && k.camp === 'hold' ? 1 - T.shout.cover.guard : 1) : 0, floored: false });
    } else if (k.camp === 'storm' && k.at === 'mound') {
      const marks = at(before, 'hold', 'wall'), a = T.arrow;
      if (!marks.length) return;
      const odds = clamp(a.hit + (me.archery - 50) * a.archery + form - Math.max(0, at(before, 'storm', 'mound').length - a.room) * a.elbows, a.min, a.max) * work;
      const loose = (hit: number, target: number, hurt: number): void => {
        const mark = marks[Math.floor(target * marks.length)]!, landed = hit < odds * holy(mark);
        blows.push({ by: k.who.id, on: mark.who.id, kind: 'arrow', landed, hurt: landed ? force(k, a.base, (me.archery - 50) * a.bite, mark, a.defense, hurt) : 0, floored: false });
      };
      loose(d.hit, d.target, d.hurt);
      if (k.who.order === 'Archer' && d.again < a.again) loose(d.tend, d.luck, d.hurt);
    } else if (k.camp === 'hold' && k.at === 'wall' && order !== 'duck') {
      const marks = at(before, 'storm', 'door', 'ladder', 'mound', 'camp'), h = T.thrown;
      let pick = d.target * marks.reduce((n, m) => n + T.aim[m.at]!, 0);
      const mark = marks.find((m) => (pick -= T.aim[m.at]!) < 0);
      if (!mark) return;
      const landed = d.hit < clamp(h.hit + (me.archery - 50) * h.archery + form, h.min, h.max) * holy(mark), open = order === 'heave' && mark.at === 'door' ? 1 + T.shout.heave.open : covered ? 1 - T.shout.cover.guard : 1;
      blows.push({ by: k.who.id, on: mark.who.id, kind: 'thrown', landed, hurt: landed ? force(k, h.base, (me.strength - 50) * h.strength, mark, h.defense, d.hurt) * open * (mark.who.order === 'Berserker' ? T.berserker.thrown : 1) : 0, floored: false });
    }
  });
  blows.forEach((b, i) => {
    const mark = men[index(b.on)]!;
    if (!b.landed || mark.wind <= 0) return;
    mark.wind = Math.max(0, mark.wind - b.hurt);
    if (mark.wind > 0) return;
    blows[i] = { ...b, floored: true }; men[index(b.by)]!.floored++;
  });

  // The log, against whoever is leaning on the other side of it.
  const crew = at(before, 'storm', 'door').filter((k) => !woken.has(k.who.id)), leaning = at(before, 'hold', 'gate');
  const push = number === 1 ? 0 : crew.reduce((n, k) => n + Math.exp((k.who.stats.strength - 50) * T.ram.strength + k.form * T.form.force) * (k.who.order === 'Berserker' ? T.ram.berserker : 1), 0) * T.ram.push * T.ram.crew[crew.length]!;
  const held = leaning.reduce((n, k) => n * (1 - clamp(T.ram.brace + (k.who.stats.strength - 50) * T.ram.bracing, 0.02, 0.6)), 1);
  const gate = s.gate >= 1 ? 1 : Math.min(1, s.gate + push * held * work * (order === 'heave' ? T.shout.heave.push : 1)), broke = gate >= 1 && s.gate < 1;
  const thieves = at(men, 'storm', 'pole');
  const flag = Math.min(1, s.flag + thieves.reduce((n, k) => n + Math.max(0.1, T.flag.base + (k.who.stats.speed - 50) * T.flag.speed), 0));

  const done: Siege = { ...s, men, gate, flag, heeding: heeding && heeding.beats > 1 ? { ...heeding, beats: heeding.beats - 1 } : null };
  const beat: Omit<Beat, 'headline'> = { number, shout, mends, moves, blows, slips, broke, gate, flag }, verdict = judge(done, number, thieves[0]?.who.name);
  return { ...done, beats: [...s.beats, { ...beat, headline: headline(s, done, beat, verdict, coin) }], verdict };
}

function judge(s: Siege, number: number, thief: string | undefined): SiegeVerdict | null {
  if (s.flag >= 1) return { winner: 'storm', by: 'flag', text: `${thief ?? 'Somebody'} has the flag. The castle is yours, splinters and all.` };
  if (!going(s.men, 'storm').length) return { winner: 'hold', by: 'worn out', text: 'All five are sat on the grass. The castle has won.' };
  return number >= T.beats ? { winner: 'hold', by: 'bell', text: 'The supper bell goes. The flag is still up, and so is most of the castle.' } : null;
}

/** Shouts for a whole siege: one entry a beat, or a function asked before each one. Undefined leaves it to them. */
export type SiegePlan = readonly (Shout | null)[] | ((s: Siege) => Shout | null | undefined);
/** Fight a siege to its verdict. With no plan, or once the list runs out, they shout for themselves. */
export function simulateSiege(setup: SiegeSetup, plan?: SiegePlan): Siege {
  let s = startSiege(setup);
  while (!s.verdict) s = stormBeat(s, typeof plan === 'function' ? plan(s) : plan?.[s.beats.length]);
  return s;
}
