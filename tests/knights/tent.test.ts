// The tent between rounds (src/knights/tourney/tent.ts): wear that carries over, one job before the next
// joust, rivals who live by the same rules, and a reload that changes nothing.
import { describe, expect, it } from 'vitest';
import { CALLS, counterTo, simulateJoust, tellOf, type Jouster, type JoustMatch } from '../../src/match/joust';
import {
  chooseJob, currentJoust, enter, isOver, makeCall, nextJoust, outlook, pointless, rideNext, rideOut, rivalHouses, settle, skipToMine, squiresJob, tentNow, TENT_JOBS, wearOf,
  type Competition, type CompetitionId, type TentJob, type Wear,
} from '../../src/knights/tourney';
import { outOfTheTent } from '../../src/knights/tourney/tent';
import { doJob, enterCompetition, isOver as over, leaveThemToIt, newGame, nextWeek, onThisWeek, tentIn, toMine, whyNot, type Game } from '../../src/knights/game';
import { comfortProblems } from '../../src/knights/ui/rules';
import { horseWords, shieldWords, squireWords } from '../../src/knights/ui/tent';
import { TENT_CSS } from '../../src/knights/ui/tentStyle';
import { flat, RICH } from './tourneyBots';

const seeds = (n: number): number[] => Array.from({ length: n }, (_, i) => i + 1);
function open(competition: CompetitionId, seed: number, size = 1, level = 60): Competition {
  const entry = enter({ id: `t-${seed}`, competition, season: 1, week: 5, seed }, RICH, seeds(size).map((i) => flat(`k${i}`, level, competition)), rivalHouses(seed, 1, RICH.house));
  if (!entry.ok) throw new Error(entry.message);
  return entry.competition;
}
const inSave = <T>(v: T): T => JSON.parse(JSON.stringify(v)) as T;
/** Every tent your knights come to, over many competitions. */
function* tents(competition: CompetitionId, n: number, size = 1): Generator<Competition> {
  for (const seed of seeds(n)) for (let c = skipToMine(open(competition, seed, size)); !isOver(c); c = skipToMine(rideNext(c))) if (tentNow(c)) yield c;
}
const find = (id: CompetitionId, ok: (c: Competition) => boolean): Competition => { for (const c of tents(id, 400)) if (ok(c)) return c; throw new Error('Never happened'); };

describe('wear', () => {
  it('is written down as the joust left it, for both riders', () => {
    for (const seed of seeds(40)) {
      const c = skipToMine(open('cheese', seed));
      let at = c, joust: JoustMatch;
      do ({ competition: at, joust } = makeCall(at, 'spur')); while (!joust.verdict);
      const bout = at.bouts[at.bouts.length - 1]!;
      for (const side of ['left', 'right'] as const) { const { cracks, spurs } = joust.condition[side]; expect(wearOf(at, bout[side])).toEqual({ cracks, spurs }); }
    }
  });

  it('rides into the next joust, less whatever the squire put right, for rivals as for you', () => {
    let worn = 0, rivals = 0;
    for (const c of tents('cheese', 60)) {
      const { left, right } = nextJoust(c)!, m = currentJoust(c)!;
      for (const [side, id] of [['left', left], ['right', right]] as const) {
        const was = wearOf(c, id), job = squiresJob(was), now = m.condition[side];
        expect(now.cracks).toBe(job === 'mend' ? 0 : was.cracks); expect(now.spurs).toBe(job === 'rest' ? 0 : was.spurs);
        if (now.cracks + now.spurs > 0) { worn++; if (side === 'right') rivals++; }
      }
    }
    expect(worn).toBeGreaterThan(0); expect(rivals).toBeGreaterThan(0);
  });

  it('is gone by the next competition', () => {
    const c = open('cheese', 3);
    expect(rideOut(c).bouts.some((b) => b.worn)).toBe(true);
    expect(currentJoust(skipToMine(open('cheese', 4)))!.condition.left).toEqual({ cracks: 0, spurs: 0 });
  });
});

describe('the tent', () => {
  it('comes before each of your jousts but the first, and closes at the first call', () => {
    for (const seed of seeds(20)) {
      let c = skipToMine(open('cheese', seed));
      expect(tentNow(c)).toBeNull(); expect(() => chooseJob(c, 'calm')).toThrow();
      c = skipToMine(rideNext(c));
      expect(tentNow(c)!.knight.id).toBe('k1'); expect(tentNow(c)!.rival.id).toBe(nextJoust(c)!.right);
      const called = makeCall(c, 'brace');
      if (!called.joust.verdict) { expect(tentNow(called.competition)).toBeNull(); expect(() => chooseJob(called.competition, 'calm')).toThrow(); }
    }
    expect(tentNow(rideOut(open('cheese', 1)))).toBeNull(); expect(tentNow(open('grudge', 1))).toBeNull();
  });

  it('is not yours to run when your own two knights meet', () => {
    let met = 0;
    for (const seed of seeds(20)) for (let c = open('cheese', seed, 2); !isOver(c); c = rideNext(c)) if (!nextJoust(c)!.yours) { expect(tentNow(c)).toBeNull(); met++; }
    expect(met).toBeGreaterThan(0);
  });

  it('has time for one job, which can be changed until the first call', () => {
    const c = find('bridge', (x) => tentNow(x)!.wear.cracks > 0 && tentNow(x)!.wear.spurs > 0), { cracks, spurs } = tentNow(c)!.wear;
    const after = (job: TentJob): Wear => { const { condition } = currentJoust(chooseJob(c, job))!; return { cracks: condition.left.cracks, spurs: condition.left.spurs }; };
    expect(after('mend')).toEqual({ cracks: 0, spurs }); expect(after('rest')).toEqual({ cracks, spurs: 0 });
    expect(after('calm')).toEqual({ cracks, spurs }); expect(after('spy')).toEqual({ cracks, spurs });
    const changed = chooseJob(chooseJob(c, 'calm'), 'spy');
    expect(changed).toEqual(chooseJob(c, 'spy')); expect(tentNow(changed)!.chosen).toBe('spy');
  });

  it('turns down a job there is no call for', () => {
    const c = find('bridge', (x) => tentNow(x)!.wear.cracks === 0 && tentNow(x)!.wear.spurs === 0);
    expect(() => chooseJob(c, 'mend')).toThrow(/scratch/); expect(() => chooseJob(c, 'rest')).toThrow(/fresh/);
    expect(pointless('calm', tentNow(c)!.wear)).toBeNull(); expect(tentNow(c)!.squire).toBeNull();
  });

  it('forgets the job once that joust is over, and does nothing for the one after', () => {
    for (const c of tents('cheese', 20)) {
      const done = rideNext(chooseJob(c, 'calm'));
      expect(done.tent).toBeUndefined();
      expect(Object.values(done.bouts[done.bouts.length - 1]!.used ?? {}).flat().some((id) => id.startsWith('tent-'))).toBe(false);
      const next = skipToMine(done);
      if (!isOver(next)) expect((currentJoust(next)!.riders.left.effects ?? []).some((e) => e.id.startsWith('tent-calm'))).toBe(false);
    }
  });

  it('gives Pip the truth about the first pass, every time', () => {
    let seen = 0, wrongWithout = 0;
    for (const c of tents('cheese', 60)) {
      const truth = (at: Competition): boolean => tellOf(currentJoust(at)!, 'right')!.suggests === makeCall(at, 'high').joust.passes[0]!.calls.right;
      expect(truth(chooseJob(c, 'spy'))).toBe(true);
      seen++; if (!truth(c)) wrongWithout++;
    }
    expect(seen).toBeGreaterThan(50); expect(wrongWithout).toBeGreaterThan(0);
  });
});

describe('reloading', () => {
  it('gives the same tent, the same joust and the same prizes, whatever you choose', () => {
    for (const id of ['quarterday', 'cheese', 'bridge'] as const) for (const seed of seeds(8)) {
      let straight = skipToMine(open(id, seed)), saved = inSave(straight);
      for (let i = 0; !isOver(straight); i++) {
        const tent = tentNow(straight);
        expect(tentNow(saved)).toEqual(tent);
        const job = tent && TENT_JOBS.filter((j) => !pointless(j, tent.wear))[i % 2];
        if (job) { straight = chooseJob(straight, job); saved = inSave(chooseJob(saved, job)); }
        const a = makeCall(straight, CALLS[i % 3]!), b = makeCall(saved, CALLS[i % 3]!);
        expect(b.joust).toEqual(a.joust);
        straight = skipToMine(a.competition); saved = inSave(skipToMine(b.competition));
      }
      expect(settle(saved)).toEqual(settle(straight));
    }
  });

  it('never lets a job reach back and change a joust already ridden, or the odds shown before it all began', () => {
    const c = find('cheese', () => true), chosen = chooseJob(c, 'calm');
    expect(rideNext(chosen).bouts.slice(0, -1)).toEqual(c.bouts); expect(outlook(chosen, 20)).toEqual(outlook(c, 20));
  });
});

describe('the choice', () => {
  const rider = (id: string, nerve = 50): Jouster => ({ id, name: id, house: 'dragon', stats: { strength: 50, speed: 50, defense: 50, melee: 50, nerve } });
  /** Wins in a hundred for a knight who answers the tell. */
  function wins(wear: Wear, job: TentJob, nerve = 50, n = 2500): number {
    const c = { ...open('cheese', 1), bouts: [{ label: '', left: 'a', right: 'z', winner: 'a', by: 'points' as const, score: { left: 1, right: 0 }, fallen: null, worn: { a: wear } }], tent: { knight: 'a', job } };
    const p = { label: '', left: 'a', right: 'b' }, left = outOfTheTent(c, p, rider('a')), right = outOfTheTent(c, p, rider('b', nerve));
    return (100 * seeds(n).filter((i) => simulateJoust({ seed: i * 7919, left, right }, { left: (m) => counterTo(tellOf(m, 'right')!.suggests) }).verdict!.winner === 'left').length) / n;
  }
  it('has no job that is always right', () => {
    const cracked = { cracks: 1, spurs: 2 }, tired = { cracks: 0, spurs: 3 };
    expect(wins(cracked, 'mend')).toBeGreaterThan(wins(cracked, 'calm')); expect(wins(cracked, 'mend')).toBeGreaterThan(wins(cracked, 'spy'));
    expect(wins(tired, 'rest')).toBeGreaterThan(wins(tired, 'calm')); expect(wins(tired, 'rest')).toBeGreaterThan(wins(tired, 'spy'));
  });
});

describe('the house game', () => {
  it('knows when there is a job to choose, and keeps the one you chose', () => {
    let seen = 0;
    for (let seed = 1; seed <= 12 && !seen; seed++) {
      const fresh = nextWeek(newGame({ seed, name: 'Brackenford', colours: 'lastlight-teal' }));
      for (const offer of onThisWeek(fresh)) {
        const knight = fresh.house.knights.find((k) => whyNot(fresh, offer, k.id) === null);
        const entered = knight && enterCompetition(fresh, offer.id, [knight.id]);
        if (!entered?.ok) continue;
        expect(tentIn(fresh)).toBeNull();
        for (let g: Game = toMine(entered.game); !over(g.competitions.running!); g = toMine(leaveThemToIt(g))) {
          if (!tentIn(g)) continue;
          seen++;
          const done = inSave(doJob(g, 'calm'));
          expect(tentIn(done)!.chosen).toBe('calm'); expect(done.house).toEqual(g.house);
        }
      }
    }
    expect(seen).toBeGreaterThan(0);
  });
});

describe('a knight in the house game', () => {
  it('takes their traits to the lists', () => {
    const fresh = newGame({ seed: 7, name: 'Brackenford', colours: 'lastlight-teal' }), offer = onThisWeek(fresh).find((o) => o.competition === 'goose')!;
    const game: Game = { ...fresh, house: { ...fresh.house, knights: fresh.house.knights.map((k) => (k.id === 'torra' ? { ...k, traits: ['iron-seat'] } : k)) } };
    const entered = enterCompetition(game, offer.id, ['torra']);
    if (!entered.ok) throw new Error(entered.message);
    expect(currentJoust(toMine(entered.game).competitions.running!)!.riders.left.effects!.map((e) => e.id)).toEqual(['iron-seat']);
  });
});

describe('the tent screen', () => {
  it('is comfortable on a phone', () => { expect(comfortProblems(TENT_CSS)).toEqual([]); });
  it('says what state things are in', () => {
    const words = [0, 1, 2, 3].map((n) => [shieldWords({ cracks: n, spurs: 0 }), horseWords({ cracks: 0, spurs: n })]);
    expect(new Set(words.map((w) => w[0])).size).toBe(4); expect(new Set(words.map((w) => w[1])).size).toBe(4);
    expect(new Set([squireWords('mend'), squireWords('rest'), squireWords(null)]).size).toBe(3);
  });
});
