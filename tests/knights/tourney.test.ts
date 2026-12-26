// The competition rules (src/knights/tourney): the calendar, who may enter, how each shape runs, the
// prizes, picking it up again after a reload, and whether each one is worth entering.
import { describe, expect, it } from 'vitest';
import { CONTEST_IDS, CONTEST_NUMBERS, contestOver, MOVES } from '../../src/knights/contest';
import { branch } from '../../src/knights/people/roll';
import { CALLS, simulateJoust } from '../../src/match/joust';
import {
  barred, COMPETITION_IDS, COMPETITION_NUMBERS, COMPETITIONS, currentContest, currentJoust, enter, fieldFor, isOver, makeCall, makeMove, nextJoust, numbersOf, prizeFor, rating, refusal, rideNext, rideOut,
  rivalHouses, seasonCalendar, settle, SHAPES, skipToMine, sportOf, suitability, TOURNEY_TUNING, type CompetitionId, type Offer,
} from '../../src/knights/tourney';
import { flat, offerOf, open, RICH, seeds, team } from './tourneyBots';

/** The ones with lances, and the ones that share the odd contests' rules. Archery and the melee have their own tests. */
const JOUSTS = COMPETITION_IDS.filter((id) => !COMPETITION_NUMBERS[id].sport), ODD = COMPETITION_IDS.filter((id) => (CONTEST_IDS as readonly string[]).includes(COMPETITION_NUMBERS[id].sport ?? 'joust'));
const inSave = <T>(v: T): T => JSON.parse(JSON.stringify(v)) as T;

describe('the season calendar', () => {
  it('has the backbone, and several things to enter in every week', () => {
    for (const seed of seeds(40)) {
      const year = seasonCalendar(seed, 1);
      for (let week = 1; week <= TOURNEY_TUNING.season.weeks; week++) {
        const ids = year.filter((o) => o.week === week).map((o) => o.competition), main = TOURNEY_TUNING.season.backbone[week];
        expect(ids.length).toBeGreaterThanOrEqual(week <= TOURNEY_TUNING.gentle.alone ? 1 : 2); expect(new Set(ids).size).toBe(ids.length);
        if (main) expect(ids).toContain(main);
        else expect(ids.some((id) => refusal(offerOf(id), { ...RICH, crowns: 20, renown: 0 }, [flat('new', 40)]) === null)).toBe(true);
      }
      expect(year.filter((o) => o.competition === 'grand').map((o) => o.week)).toEqual([12]);
      expect(new Set(year.map((o) => o.id)).size).toBe(year.length);
    }
  });

  it('is full of variety, and never brings the same sideshow straight back', () => {
    for (const seed of seeds(40)) {
      const year = seasonCalendar(seed, 2);
      expect(new Set(year.map((o) => o.competition)).size).toBeGreaterThanOrEqual(12);
      expect(new Set(year.map((o) => COMPETITION_NUMBERS[o.competition].shape)).size).toBe(SHAPES.length);
      for (const a of year) for (const b of year) if (a !== b && a.competition === b.competition) expect(Math.abs(a.week - b.week)).toBeGreaterThan(TOURNEY_TUNING.rest);
    }
  });

  it('is the same for the same seed, and different every season', () => {
    expect(seasonCalendar(5, 1)).toEqual(seasonCalendar(5, 1));
    expect(seasonCalendar(5, 1)).not.toEqual(seasonCalendar(5, 2));
    expect(seasonCalendar(5, 1)).not.toEqual(seasonCalendar(6, 1));
  });
});

describe('how hard they are', () => {
  const level = (competition: CompetitionId, season: number, hosted?: Offer['hosted']): number => numbersOf({ competition, season, ...(hosted ? { hosted } : {}) }).level;

  it('goes up half a point a season, and stops nine points up', () => {
    for (const id of COMPETITION_IDS.filter((c) => c !== 'novices')) {
      const { level: base } = COMPETITION_NUMBERS[id];
      expect([1, 2, 3, 10, 19, 20, 60].map((season) => level(id, season) - base), id).toEqual([0, 0.5, 1, 4.5, 9, 9, 9]);
    }
  });

  it('never changes for beginners, or at a tourney of your own', () => {
    expect(level('novices', 30)).toBe(COMPETITION_NUMBERS.novices.level);
    expect(level('pigfair', 30, { title: 'Ours', pitch: '', level: 44, prizes: [] })).toBe(44);
  });

  it('changes who turns up, and nothing else about the day', () => {
    const offer = offerOf('quarterday'), { level: _, ...now } = numbersOf(offer), { level: __, ...later } = numbersOf({ ...offer, season: 10 });
    expect(later).toEqual(now);
    // The same houses both times, so only the level moves.
    const mean = (season: number): number => {
      const all = seeds(60).flatMap((seed) => fieldFor({ ...offerOf('quarterday', seed), season }, rivalHouses(seed, 1, RICH.house), 7, RICH.house));
      return all.reduce((sum, e) => sum + rating(e), 0) / all.length;
    };
    expect(mean(19)).toBeGreaterThan(mean(1) + 3);
  });

  it('still fills every competition with riders who are allowed in, twenty seasons on', () => {
    for (const id of COMPETITION_IDS) for (const seed of seeds(6)) {
      const n = COMPETITION_NUMBERS[id], entry = enter({ ...offerOf(id, seed), season: 20 }, RICH, team(id), rivalHouses(seed, 20, RICH.house));
      if (!entry.ok) throw new Error(entry.message);
      expect(entry.competition.entrants).toHaveLength(n.riders);
      for (const e of entry.competition.entrants) expect(barred(n, e)).toBeNull();
    }
  });
});

describe('the rival houses', () => {
  it('are seven houses of three people you could not mix up, never in your colours', () => {
    for (const seed of seeds(12)) {
      const houses = rivalHouses(seed, 1, 'dragon'), riders = houses.flatMap((h) => h.riders);
      expect(houses).toHaveLength(7); expect(riders).toHaveLength(21);
      expect(new Set(houses.map((h) => h.house)).size).toBe(7); expect(houses.map((h) => h.house)).not.toContain('dragon');
      expect(new Set(riders.map((r) => r.id)).size).toBe(21); expect(new Set(riders.map((r) => r.title)).size).toBe(21);
    }
  });

  it('are the same people every season, slowly improving and never past their ceiling', () => {
    const first = rivalHouses(3, 1, 'dragon').flatMap((h) => h.riders), later = rivalHouses(3, 6, 'dragon').flatMap((h) => h.riders);
    expect(later.map((r) => r.title)).toEqual(first.map((r) => r.title));
    later.forEach((r, i) => {
      expect(rating(r)).toBeGreaterThanOrEqual(rating(first[i]!));
      for (const [stat, v] of Object.entries(r.stats)) expect(v).toBeLessThanOrEqual(r.ceilings[stat as keyof typeof r.ceilings]);
    });
  });
});

describe('the entry desk', () => {
  const who = { house: RICH.house, crowns: 100, renown: 10 };
  it('says why not, in words', () => {
    expect(refusal(offerOf('ogre'), who, [flat('a', 50)])).toMatch(/30 renown/);
    expect(refusal(offerOf('heavies'), who, [flat('Pip', 50)])).toMatch(/Pip is the wrong class/);
    expect(refusal(offerOf('novices'), who, [flat('Iri', 60)])).toMatch(/Iri is too good/);
    expect(refusal(offerOf('pigfair'), who, [])).toBe('Choose a knight');
    expect(refusal(offerOf('neighbours'), who, team('neighbours', 2))).toBe('Choose 3 knights');
    expect(refusal(offerOf('bridge'), who, team('bridge', 2))).toBe('Only one knight can enter');
    expect(refusal(offerOf('quarterday'), who, [flat('a', 40), flat('a', 40)])).toMatch(/once/);
    expect(refusal(offerOf('quarterday'), { ...who, crowns: 29 }, team('quarterday', 2))).toBe('It costs 30 crowns to enter');
    expect(refusal(offerOf('quarterday'), { ...who, crowns: 30 }, team('quarterday', 2))).toBeNull();
  });

  it('fills every competition, for every allowed number of knights, with riders who are allowed in', () => {
    for (const id of COMPETITION_IDS) for (const seed of seeds(12)) {
      const n = COMPETITION_NUMBERS[id];
      for (let size = n.enter[0]; size <= n.enter[1]; size++) {
        const c = open(id, seed, team(id, size));
        expect(c.entrants).toHaveLength(n.riders); expect(new Set(c.entrants.map((e) => e.id)).size).toBe(n.riders);
        expect(c.mine).toHaveLength(size);
        for (const e of c.entrants) { expect(barred(n, e)).toBeNull(); expect(e.house === RICH.house).toBe(c.mine.includes(e.id)); }
      }
    }
  });

  it('keeps your own knights apart until the last rounds of a knockout', () => {
    for (const seed of seeds(20)) {
      const c = open('quarterday', seed, team('quarterday', 3));
      let at = c;
      while (nextJoust(at)!.label === 'Quarter-final') { const j = nextJoust(at)!; expect(c.mine.includes(j.left) && c.mine.includes(j.right)).toBe(false); at = rideNext(at); }
    }
  });
});

describe('riding a competition', () => {
  it('runs the right number of jousts and finds a winner, whatever the shape', () => {
    for (const id of COMPETITION_IDS) for (const seed of seeds(15)) {
      const n = COMPETITION_NUMBERS[id], c = rideOut(open(id, seed)), r = settle(c);
      const all = { knockout: n.riders - 1, duel: 1, house: n.riders / 2, table: (n.riders * (n.riders - 1)) / 2, bridge: n.riders - 1, contest: 0 }[n.shape];
      if (n.shape === 'bridge') { expect(c.bouts.length).toBeLessThanOrEqual(all); expect(c.bouts.slice(0, -1).every((b) => b.winner === 'k0')).toBe(true); }
      else expect(c.bouts).toHaveLength(all);
      expect(r.finishes).toHaveLength(c.mine.length);
      for (const f of r.finishes) { expect(f.place).toBeGreaterThanOrEqual(1); expect(f.place).toBeLessThanOrEqual(n.riders); }
    }
  });

  it('runs an eight-rider knockout as quarters, semis and a final', () => {
    expect(rideOut(open('quarterday')).bouts.map((b) => b.label)).toEqual([...Array(4).fill('Quarter-final'), 'Semi-final', 'Semi-final', 'Final']);
  });

  it('has everyone ride everyone once in a table', () => {
    const c = rideOut(open('cheese')), pairs = c.bouts.map((b) => [b.left, b.right].sort().join());
    expect(new Set(pairs).size).toBe(6);
  });

  it('sends better and better challengers to the bridge', () => {
    const [, ...comers] = open('bridge').entrants.map(rating);
    expect(comers).toEqual([...comers].sort((a, b) => a - b));
  });

  it('puts your knight on the left and stops for your calls', () => {
    let c = skipToMine(open('quarterday', 4)), called = 0;
    while (!isOver(c)) {
      const next = nextJoust(c)!;
      expect(next.yours).toBe(true); expect(c.mine).toContain(next.left); expect(currentJoust(c)!.riders.left.id).toBe(next.left);
      c = skipToMine(makeCall(c, 'high').competition); called++;
    }
    expect(called).toBeGreaterThan(0); expect(currentJoust(c)).toBeNull(); expect(() => makeCall(c, 'high')).toThrow();
  });

  it('plays the same pass after a reload, at every point, and a call never changes what came before', () => {
    for (const id of JOUSTS) for (const seed of seeds(4)) {
      let straight = skipToMine(open(id, seed)), saved = inSave(straight);
      for (let i = 0; !isOver(straight); i++) {
        const call = CALLS[i % 3]!, a = makeCall(straight, call), b = makeCall(inSave(saved), call);
        expect(b.joust).toEqual(a.joust);
        if (!a.joust.verdict) expect(currentJoust(a.competition)).toEqual(a.joust);
        straight = skipToMine(a.competition); saved = inSave(skipToMine(b.competition));
      }
      expect(settle(saved)).toEqual(settle(straight));
    }
  });

  it('can be left half way through a joust, keeping the calls already made', () => {
    for (const seed of seeds(30)) {
      const c = skipToMine(open('bridge', seed)), one = makeCall(c, 'spur');
      if (one.joust.verdict) continue;
      const done = rideNext(one.competition);
      expect(done.bouts).toHaveLength(1); expect(done.calls).toEqual([]); expect(done.bouts[0]!.score.left).toBeGreaterThanOrEqual(one.joust.score.left);
      return;
    }
    throw new Error('No joust went past one pass');
  });
});

describe('the sports', () => {
  it('fit their shapes: bouts of two everywhere, and everybody at once in a contest', () => {
    for (const id of COMPETITION_IDS) {
      const n = COMPETITION_NUMBERS[id];
      expect(sportOf(n).kind, id).toBe(n.shape === 'contest' ? 'field' : 'pair');
    }
  });

  it('leave a joust exactly as the joust itself would ride it, for plain riders on their first of the day', () => {
    const jouster = (c: ReturnType<typeof open>, id: string) => { const e = c.entrants.find((x) => x.id === id)!, s = e.stats; return { id, name: e.name, house: e.house, stats: { strength: s.strength, speed: s.speed, defense: s.defense, melee: s.melee, nerve: s.piety } }; };
    for (const id of JOUSTS) for (const seed of seeds(5)) {
      // Traits, twists, signature moves and a house's riding habit have tests of their own, and so does what a rider carries from one joust to the next.
      const plain = open(id, seed), { twist: _none, ...offer } = plain.offer, c = rideOut({ ...plain, offer, entrants: plain.entrants.map(({ style: _habit, move: _move, ...e }) => ({ ...e, traits: [] })) });
      c.bouts.forEach((b, i) => {
        if (c.bouts.slice(0, i).some((x) => [x.left, x.right].some((r) => r === b.left || r === b.right))) return;
        const m = simulateJoust({ seed: branch(c.offer.seed, `joust ${i}`).int(0, 0x7fffffff), left: jouster(c, b.left), right: jouster(c, b.right) }), fell = m.passes[m.passes.length - 1]!.fallen;
        expect({ winner: b.winner, by: b.by, score: b.score, fallen: b.fallen }).toEqual({ winner: b[m.verdict!.winner], by: m.verdict!.by, score: m.score, fallen: fell && b[fell] });
      });
    }
  });
});

describe('the odd contests on the calendar', () => {
  it('has four, open to anybody, and every season has them all', () => {
    expect(ODD).toHaveLength(4);
    for (const id of ODD) expect(refusal(offerOf(id), { ...RICH, crowns: 20, renown: 0 }, [flat('new', 30)])).toBeNull();
    for (const seed of seeds(20)) expect(seasonCalendar(seed, 1).filter((o) => ODD.includes(o.competition)).length).toBeGreaterThanOrEqual(4);
  });

  it('finds rivals who are good at that, not at jousting', () => {
    for (const id of ODD) for (const seed of seeds(10)) {
      const n = COMPETITION_NUMBERS[id], others = open(id, seed).entrants.slice(1);
      for (const e of others) expect(Math.abs(suitability(n, e) - n.level), id).toBeLessThanOrEqual(15);
    }
  });

  it('plays round by round, the same after a reload, and pays for the place', () => {
    for (const id of ODD) for (const seed of seeds(12)) {
      let c = open(id, seed);
      expect(nextJoust(c)).toBeNull(); expect(currentJoust(c)).toBeNull(); expect(skipToMine(c)).toEqual(c); expect(() => makeCall(c, 'high')).toThrow();
      for (let i = 0; !isOver(c); i++) {
        const before = currentContest(c)!, a = makeMove(c, MOVES[i % 3]!), b = makeMove(inSave(c), MOVES[i % 3]!);
        expect(b).toEqual(a); expect(a.contest.rounds.slice(0, before.rounds.length)).toEqual(before.rounds);
        c = inSave(a.competition);
      }
      const done = currentContest(c)!, r = settle(c);
      expect(contestOver(done)).toBe(true); expect(() => makeMove(c, 'safe')).toThrow();
      expect(r.record['k0']!.ridden).toBe(0); expect(r.xp['k0']).toBeGreaterThan(0);
      expect(r.crowns).toBe(prizeFor(c.offer, r.finishes[0]!.place)?.crowns ?? 0);
      if (CONTEST_NUMBERS[done.id].hurt === 0) expect(r.hurts).toEqual([]);
    }
  });

  it('can be left part way through and finished without you', () => {
    const one = makeMove(open('dragons', 3), 'safe').competition, done = rideOut(one);
    expect(done.calls[0]).toBe('safe'); expect(done.calls).toHaveLength(CONTEST_NUMBERS.dragons.rounds); expect(isOver(done)).toBe(true);
  });
});

describe('the prize-giving', () => {
  it('pays each knight for where they finished, but a house only once', () => {
    for (const id of COMPETITION_IDS) for (const seed of seeds(20)) {
      const n = COMPETITION_NUMBERS[id], r = settle(rideOut(open(id, seed, team(id, n.enter[1], 40)))), paid = r.finishes.map((f) => prizeFor(offerOf(id), f.place)?.crowns ?? 0);
      expect(r.crowns).toBe(n.asHouse ? paid[0] : paid.reduce((a, b) => a + b, 0));
      expect(r.id).toBe(offerOf(id, seed).id);
    }
  });

  it('never pays a worse place more', () => {
    for (const id of COMPETITION_IDS) {
      const { prizes } = COMPETITION_NUMBERS[id];
      prizes.forEach((p, i) => { const up = prizes[i - 1]; if (up) { expect(p.place).toBeGreaterThan(up.place); expect(p.crowns).toBeLessThanOrEqual(up.crowns); expect(p.renown).toBeLessThan(up.renown); } });
    }
  });

  it('counts the riding, and only a fall can hurt, for a week or two', () => {
    let hurt = 0, falls = 0;
    for (const seed of seeds(300)) {
      const c = rideOut(open('cheese', seed)), r = settle(c), rec = r.record['k0']!, fell = c.bouts.filter((b) => b.fallen === 'k0').length;
      expect(rec.ridden).toBe(3); expect(rec.won).toBe(c.bouts.filter((b) => b.winner === 'k0').length);
      expect(r.xp['k0']).toBe(rec.ridden * 10 + rec.won * 10 + rec.unhorsings * 5);
      if (!fell) expect(r.hurts).toEqual([]);
      for (const h of r.hurts) { expect(h.knightId).toBe('k0'); expect([1, 2]).toContain(h.weeks); }
      falls += fell ? 1 : 0; hurt += r.hurts.length;
    }
    expect(hurt / falls).toBeGreaterThan(0.2); expect(hurt / falls).toBeLessThan(0.5);
  });

  it('will not settle early', () => { expect(() => settle(open('cheese'))).toThrow(); });
});

describe('the words', () => {
  it('has a title and a pitch for every competition', () => {
    expect(new Set(Object.values(COMPETITIONS).map((c) => c.title)).size).toBe(COMPETITION_IDS.length);
    for (const { title, pitch } of Object.values(COMPETITIONS)) { expect(title.length).toBeLessThanOrEqual(28); expect(pitch.length).toBeGreaterThan(30); expect(pitch.length).toBeLessThanOrEqual(110); }
  });
});
