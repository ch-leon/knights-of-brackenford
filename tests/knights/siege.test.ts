// The wooden castle's rules: the same siege from the same seed, jobs and shouts that do what they say, and
// a balance where who does what matters. The season's calendar is in siegeCalendar.test.ts.
import { describe, expect, it } from 'vitest';
import { bestJobs, canShout, fit, JOBS, likelyShout, minding, ownJobs, rivalPosts, rumour, SHOUTS, shoutsLeft, SIEGE_TUNING, siegecraft, siegeInfo, simulateSiege, SPLITS, startSiege, stormBeat, TEAM, USUAL, type Fighter, type Jobs, type Man, type Siege, type SiegeSetup } from '../../src/knights/siege';
import { ORDERS } from '../../src/knights/people';
import { as, assault, five, level, mixed, sensible, silent } from './siegeBots';
import { plain } from './meleeBots';

const seeds = Array.from({ length: 60 }, (_, i) => i + 1);
const setup = (seed: number, jobs?: Jobs, team = mixed('l', seed)): SiegeSetup => { const them = mixed('r', seed); return { seed, storm: { team, jobs: jobs ?? ownJobs(team, seed) }, hold: { team: them, posts: rivalPosts(them, seed) } }; };
const all = seeds.map((seed) => simulateSiege(setup(seed)));
const beats = all.flatMap((s) => s.beats);
const man = (s: Siege, id: string): Man => s.men.find((k) => k.who.id === id)!;
/** Five average stormers against five average holders, with one of yours changed. */
const even = (seed: number, jobs: Jobs, first: Partial<Fighter> = {}): Siege => {
  const team = level(50).map((k, i) => (i ? k : { ...k, ...first })), them = level(50).map((_, i) => plain(`r${i}`));
  return startSiege({ seed, storm: { team, jobs }, hold: { team: them, posts: ['wall', 'wall', 'gate', 'yard', 'yard'] } });
};
const RAM: Jobs = ['ram', 'ram', 'bow', 'aid', 'flag'];

describe('a siege', () => {
  it('is the same every time from the same seed, and as plain as a save', () => {
    for (const seed of seeds.slice(0, 20)) { const s = simulateSiege(setup(seed)); expect(s).toEqual(all[seed - 1]); expect(JSON.parse(JSON.stringify(s))).toEqual(s); }
    expect(new Set(all.map((s) => s.beats.map((b) => b.headline).join())).size).toBeGreaterThan(55);
  });

  it('never changes the siege it was given', () => {
    const s = startSiege(setup(3)), copy = JSON.stringify(s); stormBeat(s, 'heave'); expect(JSON.stringify(s)).toBe(copy);
  });

  it('is over by the supper bell, one way or another', () => {
    expect(new Set(all.map((s) => s.verdict!.by)).size).toBeGreaterThan(1);
    for (const s of all) {
      const v = s.verdict!;
      expect(s.beats.length).toBeLessThanOrEqual(SIEGE_TUNING.beats);
      expect(v.winner).toBe(v.by === 'flag' ? 'storm' : 'hold');
      if (v.by === 'flag') expect(s.flag).toBe(1);
      if (v.by === 'bell') expect(s.beats).toHaveLength(SIEGE_TUNING.beats);
      if (v.by === 'worn out') expect(siegeInfo(s).storm).toBe(0);
      expect(() => stormBeat(s)).toThrow(/over/);
    }
  });

  it('only counts up at the gate and the flag, and nobody goes over full', () => {
    for (const s of all) {
      let gate = 0, flag = 0;
      for (const b of s.beats) { expect(b.gate).toBeGreaterThanOrEqual(gate); expect(b.flag).toBeGreaterThanOrEqual(flag); expect(b.broke).toBe(b.gate >= 1 && gate < 1); gate = b.gate; flag = b.flag; }
      for (const k of s.men) { expect(k.wind).toBeGreaterThanOrEqual(0); expect(k.wind).toBeLessThanOrEqual(k.full); }
    }
  });

  it('wants five a side with something to do, and nobody on both', () => {
    const s = setup(1);
    expect(() => startSiege({ ...s, storm: { team: s.storm.team.slice(1), jobs: s.storm.jobs } })).toThrow(/5 knights/);
    expect(() => startSiege({ ...s, storm: { ...s.storm, jobs: ['ram', 'ram', 'ram', 'ram', 'lunch' as never] } })).toThrow(/lunch/);
    expect(() => startSiege({ ...s, hold: { ...s.hold, team: s.storm.team } })).toThrow(/both sides/);
    expect(() => startSiege({ ...s, seed: 1.5 })).toThrow(/whole-number/);
  });

  it('gives everybody a line for every beat', () => { for (const b of beats) expect(b.headline.length).toBeGreaterThan(5); });
});

describe('what everyone does', () => {
  it('goes to where the job is', () => {
    expect(even(1, RAM).men.slice(0, TEAM).map((k) => k.at)).toEqual(['door', 'door', 'mound', 'camp', 'ladder']);
  });

  it('swings nothing on the first beat, and needs somebody at the ram to get through the gate', () => {
    for (const seed of seeds.slice(0, 20)) {
      expect(stormBeat(even(seed, RAM)).gate).toBe(0);
      let s = even(seed, ['bow', 'bow', 'aid', 'flag', 'flag']); while (!s.verdict) s = stormBeat(s); expect(s.gate).toBe(0);
    }
  });

  it('shoots only at the wall, and is only thrown at from it', () => {
    for (const s of all) for (const b of s.beats.flatMap((x) => x.blows)) {
      const by = man(s, b.by), on = man(s, b.on);
      expect(by.camp).not.toBe(on.camp); expect(by.camp).toBe(b.kind === 'arrow' ? 'storm' : b.kind === 'blow' ? by.camp : 'hold');
      if (!b.landed) expect(b.hurt).toBe(0);
    }
  });

  it('lets the flag down only when somebody nobody is minding is at the pole', () => {
    for (const s of all) s.beats.forEach((b, i) => { if (b.flag > (s.beats[i - 1]?.flag ?? 0)) { const there = new Set(s.beats.slice(0, i + 1).flatMap((x) => x.moves).filter((m) => m.to === 'pole').map((m) => m.id)); expect(there.size).toBeGreaterThan(0); } });
  });

  it('notices the one who came for the flag last', () => {
    const s = even(1, ['flag', 'ram', 'ram', 'bow', 'aid']);
    const men = s.men.map((k, i) => (i < 3 ? { ...k, at: 'yard' as const } : k)), { by, free } = minding(men);
    expect([...by.values()].sort()).toEqual(['l1', 'l2']); expect(free.map((k) => k.who.id)).toEqual(['l0']);
  });

  it('gets people back up with the bucket, more often with a Cleric on it', () => {
    const ups = (order: Fighter['order']): number => seeds.reduce((n, seed) => {
      const s = even(seed, ['aid', 'ram', 'ram', 'bow', 'flag'], { order }), hurt: Siege = { ...s, men: s.men.map((k, i) => (i === 1 ? { ...k, wind: 0 } : k)) };
      return n + stormBeat(hurt, null).beats[0]!.mends.filter((m) => m.up).length;
    }, 0);
    expect(ups('Squire')).toBeGreaterThan(5); expect(ups('Cleric')).toBeGreaterThan(ups('Squire') + 5);
  });

  it('gives an Archer a second arrow now and then, and nobody else', () => {
    const most = (order: Fighter['order']): number => Math.max(...seeds.map((seed) => stormBeat(even(seed, ['bow', 'ram', 'ram', 'aid', 'flag'], { order }), null).beats[0]!.blows.filter((b) => b.by === 'l0').length));
    expect(most('Archer')).toBe(2); expect(most('Squire')).toBe(1);
  });

  it('has a Berserker through the gate sooner', () => {
    const got = (order: Fighter['order']): number => stormBeat(stormBeat(even(4, RAM, { order }), null), null).gate;
    expect(got('Berserker')).toBeGreaterThan(got('Squire') * 1.2);
  });
});

describe('shouting', () => {
  it('runs out after two, or three with a Commander on their feet', () => {
    const s = even(1, RAM), led = even(1, RAM, { order: 'Commander' });
    expect(shoutsLeft(s)).toBe(2); expect(shoutsLeft(led)).toBe(3);
    const spent = stormBeat(stormBeat(s, 'cover'), 'heave'); expect(shoutsLeft(spent)).toBe(0);
    for (const x of SHOUTS) expect(canShout(spent, x)).toBe(false);
    expect(() => stormBeat(spent, 'cover')).toThrow(/Can't shout/);
  });

  it('only falls for the duck once', () => {
    const s = stormBeat(even(1, RAM), 'duck'); expect(canShout(s, 'duck')).toBe(false); expect(canShout(s, 'cover')).toBe(true);
    expect(s.beats[0]!.blows.filter((b) => b.kind === 'thrown')).toHaveLength(0);
  });

  it('needs a ram to heave, and a gate to heave it at', () => {
    expect(canShout(even(1, ['bow', 'bow', 'aid', 'flag', 'flag']), 'heave')).toBe(false); expect(canShout({ ...even(1, RAM), gate: 1 }, 'heave')).toBe(false);
  });

  it('does what it says: a harder knock, or less of a bruise', () => {
    let knock = 0, quiet = 0, hurt = 0, covered = 0;
    const sore = (s: Siege): number => s.beats[s.beats.length - 1]!.blows.filter((b) => b.kind === 'thrown').reduce((n, b) => n + b.hurt, 0);
    for (const seed of seeds) { const s = stormBeat(even(seed, RAM), null), plainly = stormBeat(s, null), h = stormBeat(s, 'heave'), c = stormBeat(s, 'cover'); knock += h.gate; quiet += plainly.gate; hurt += sore(plainly); covered += sore(c); expect(c.gate).toBeLessThan(plainly.gate); }
    expect(knock).toBeGreaterThan(quiet * 1.5); expect(covered).toBeLessThan(hurt * 0.65);
  });

  it('is only ever suggested when it can be done', () => {
    for (const seed of seeds) { let s = startSiege(setup(seed)); while (!s.verdict) { const x = likelyShout(s); if (x) expect(canShout(s, x)).toBe(true); s = stormBeat(s, x); } }
  });
});

describe('who goes where', () => {
  it('gives each job to whoever suits it, and counts what was asked for', () => {
    const team = [plain('a', 50, { archery: 90 }), plain('b', 50, { piety: 90 }), plain('c', 50, { speed: 90 }), plain('d', 50, { strength: 90 }), plain('e', 50, { strength: 80 })];
    expect(bestJobs(team, USUAL)).toEqual(['bow', 'aid', 'flag', 'ram', 'ram']);
    expect(SPLITS).toHaveLength(56); for (const c of SPLITS) { const jobs = bestJobs(team, c); for (const j of JOBS) expect(jobs.filter((x) => x === j)).toHaveLength(c[j]); }
    for (const who of team) expect(siegecraft(who)).toBe(Math.max(...JOBS.map((j) => fit(who, j))));
  });

  it('is overheard telling the truth', () => {
    for (const seed of seeds) { const posts = rivalPosts(mixed('r', seed), seed), r = rumour(posts, seed); expect(posts.filter((p) => p === r.post)).toHaveLength(r.count); expect(posts).toHaveLength(TEAM); }
  });
});

describe('the balance', () => {
  const mix = (i: number): Fighter[] => mixed('l', i), n = 300;
  it('is close between fives as good as each other, and better knights win', () => {
    const fair = assault(n, mix); expect(fair.win).toBeGreaterThan(0.42); expect(fair.win).toBeLessThan(0.66); expect(fair.beats).toBeGreaterThan(8);
    const them = (): Fighter[] => level(50).map((_, i) => plain(`r${i}`)), at = (q: number): number => assault(150, () => level(q), undefined, undefined, them).win;
    expect(at(40)).toBeLessThan(0.15); expect(at(65)).toBeGreaterThan(0.75);
  });

  it('has no one right split, and several wrong ones', () => {
    const win = (ram: number, bow: number, aid: number, flag: number): number => assault(n, mix, as({ ram, bow, aid, flag })).win;
    const good = [win(2, 1, 1, 1), win(2, 0, 1, 2), win(0, 2, 1, 2), win(3, 1, 1, 0)];
    expect(Math.max(...good) - Math.min(...good)).toBeLessThan(0.15);
    for (const bad of [win(1, 0, 4, 0), win(0, 0, 5, 0), win(0, 1, 4, 0)]) expect(bad).toBeLessThan(Math.min(...good) - 0.15);
  });

  it('punishes giving everybody the wrong job', () => {
    const wrong = assault(n, mix, (t) => { const j = bestJobs(t, USUAL); return [...j.slice(1), j[0]!]; }).win;
    expect(wrong).toBeLessThan(assault(n, mix, as(USUAL)).win - 0.25);
  });

  it('rewards shouting at the right time, a little', () => {
    expect(assault(500, mix, as(USUAL), () => sensible).win).toBeGreaterThan(assault(500, mix, as(USUAL), () => silent).win + 0.02);
  });

  it('is a day out for Archers and Berserkers, and wants more than one class', () => {
    const own = Object.fromEntries(ORDERS.map((o) => [o, assault(200, (i) => five(o, i)).win])), usual = ORDERS.reduce((sum, o) => sum + own[o]!, 0) / ORDERS.length;
    expect(own['Archer']!).toBeGreaterThan(usual * 1.1); expect(own['Berserker']!).toBeGreaterThan(usual * 1.1);
    for (const o of ORDERS) expect(own[o]!, o).toBeLessThan(0.7);
  });
});
