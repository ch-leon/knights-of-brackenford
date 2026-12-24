// Signature moves: asking for something in a joust, what each move is worth, how winning earns one, and a
// competition remembering that it has been spent.
import { describe, expect, it } from 'vitest';
import { signedForGood } from './forGood';
import {
  askable, CALLS, counterTo, fullCallOf, ridePass, SIDES, simulateJoust, startJoust, tellOf, withAsk,
  type CallPlan, type Effect, type FullCall, type Jouster, type JoustMatch,
} from '../../src/match/joust';
import { addWays, moveEarned, moveEffects, moveOf, SIGNATURE_MOVES, WAYS, wayWon, type SignatureMoveId, type Ways } from '../../src/knights/people';
import { CHECKS, enterCompetition, finish, gameFrom, isOver, newGame, nextWeek, onThisWeek, rideCall, saveOf, toMine, whyNot, whyNotEnter, type Game } from '../../src/knights/game';
import { asJouster } from '../../src/knights/tourney/sports';
import { COMPETITION_NUMBERS, currentJoust, enter, makeCall, nextJoust, rideNext, rideOut, rivalHouses, settle, skipToMine, withMoves, type Competition, type Entrant } from '../../src/knights/tourney';
import { flat, RICH } from './tourneyBots';

const seeds = (n: number): number[] => Array.from({ length: n }, (_, i) => i + 1);
const rider = (id: string, effects: readonly Effect[] = [], level = 50): Jouster =>
  ({ id, name: id, house: 'dragon', stats: { strength: level, speed: level, defense: level, melee: level, nerve: level }, effects });
const start = (seed: number, left: SignatureMoveId | null, right: SignatureMoveId | null = null): JoustMatch =>
  startJoust({ seed, left: rider('Ann', moveEffects(left ?? undefined)), right: rider('Bo', moveEffects(right ?? undefined)) });
const ride = (seed: number, left: SignatureMoveId | null, plan?: CallPlan): JoustMatch =>
  simulateJoust({ seed, left: rider('Ann', moveEffects(left ?? undefined)), right: rider('Bo') }, plan ? { left: plan } : {});

describe('asking for a move', () => {
  it('does nothing until it is asked for, down to the last pass', () => {
    for (const seed of seeds(60)) for (const { id } of SIGNATURE_MOVES) {
      const without = ride(seed, null, () => 'high'), kept = ride(seed, id, () => 'high');
      expect(kept.passes).toEqual(without.passes);
      expect(kept.passes.every((p) => !('asked' in p))).toBe(true);
      expect(kept.condition.left.used).toBeUndefined();
    }
  });

  it('is offered with the calls it goes with, once, and not when its moment is wrong', () => {
    const offered = (m: JoustMatch): string[][] => askable(m, 'left').map((a) => [a.effect.id, ...a.calls]);
    expect(offered(start(1, 'long-goodbye'))).toEqual([['long-goodbye', 'high']]);
    expect(offered(start(1, 'tin-opener'))).toEqual([['tin-opener', ...CALLS]]);
    expect(offered(start(1, 'second-breakfast'))).toEqual([]);
    expect(offered(start(1, 'encore'))).toEqual([]);
    expect(offered(start(1, null))).toEqual([]);
    const after = ridePass(start(seeds(50).find((s) => !ridePass(start(s, 'tin-opener'), { left: 'brace+tin-opener' }).verdict)!, 'tin-opener'), { left: 'brace+tin-opener' });
    expect(after.condition.left.used).toEqual(['tin-opener']);
    expect(offered(after)).toEqual([]);
    expect(() => ridePass(after, { left: 'brace+tin-opener' })).toThrow();
  });

  it('refuses a move they haven\'t got, or one that doesn\'t go with the call', () => {
    expect(() => ridePass(start(1, null), { left: 'high+long-goodbye' })).toThrow(/Ann can't ask/);
    expect(() => ridePass(start(1, 'long-goodbye'), { left: 'brace+long-goodbye' })).toThrow(/Ann can't ask/);
    expect(() => ridePass(start(1, 'encore'), { left: 'high+encore' })).toThrow(/Ann can't ask/);
    expect(() => ridePass(start(1, 'encore'), { left: 'duck+encore' as FullCall })).toThrow(/Not a call/);
  });

  it('spends it and says so, whether or not it changed anything', () => {
    let worked = 0, flopped = 0;
    for (const seed of seeds(200)) {
      const pass = ridePass(start(seed, 'sensible-option'), { left: 'high+sensible-option', right: 'spur' }).passes[0]!, plain = ridePass(start(seed, null), { left: 'high', right: 'spur' }).passes[0]!;
      const [said] = pass.fired, missed = plain.strikes.left.outcome === 'miss';
      expect(pass.fired).toHaveLength(1); expect(pass.asked).toEqual({ left: 'sensible-option' }); expect(pass.calls.left).toBe('high');
      expect(said!.flop).toBe(missed ? undefined : true);
      expect(said!.text).toBe((missed ? moveOf('sensible-option')!.line : moveOf('sensible-option')!.flop).split('{name}').join('Ann'));
      expect(pass.strikes.left.outcome).toBe(missed ? 'shatter' : plain.strikes.left.outcome);
      if (missed) worked++; else flopped++;
    }
    expect(worked).toBeGreaterThan(10); expect(flopped).toBeGreaterThan(10);
  });

  it('is kept when the rider won\'t make the call it was asked for with', () => {
    const cross: Effect = { id: 'cross', name: 'Cross', line: 'No.', rules: [{ kind: 'bar', call: 'brace' }] };
    const m = ridePass(startJoust({ seed: 3, left: rider('Ann', [...moveEffects('closed-for-lunch'), cross]), right: rider('Bo') }), { left: 'brace+closed-for-lunch' });
    expect(m.passes[0]!.asked).toBeUndefined(); expect(m.condition.left.used).toBeUndefined();
    expect(m.passes[0]!.fired.map((f) => f.id)).toEqual(['cross']);
  });

  it('is used by riders left to themselves, on either side, and rides the same again from what was said', () => {
    let rivals = 0;
    for (const seed of seeds(80)) for (const { id } of SIGNATURE_MOVES) {
      const m = simulateJoust({ seed, ...start(seed, id, id).riders }), again = simulateJoust({ seed, ...m.riders }, { left: m.passes.map((p) => fullCallOf(p, 'left')), right: m.passes.map((p) => fullCallOf(p, 'right')) });
      expect(again).toEqual(m);
      for (const side of SIDES) expect(m.passes.filter((p) => p.asked?.[side]).length).toBeLessThanOrEqual(1);
      if (m.passes.some((p) => p.asked?.right)) rivals++;
    }
    expect(rivals).toBeGreaterThan(200);
  });
});

describe('the eight moves', () => {
  it('has one for every way of winning, each saying what it does', () => {
    expect(SIGNATURE_MOVES.map((m) => m.way).sort()).toEqual([...WAYS].sort());
    expect(new Set(SIGNATURE_MOVES.map((m) => m.name)).size).toBe(SIGNATURE_MOVES.length);
    const words = ['', 'once', 'two|twice', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
    for (const m of SIGNATURE_MOVES) {
      expect(m.promise.length, m.id).toBeLessThanOrEqual(80);
      expect(m.because, m.id).toMatch(new RegExp(`\\{name\\}.*(${words[m.times]})`));
      expect(`${m.line}${m.flop}`, m.id).not.toMatch(/[–—]| (he|she|his|her) /);
    }
    expect(moveOf('taken-out-of-the-game')).toBeUndefined(); expect(moveEffects('taken-out-of-the-game')).toEqual([]);
  });

  it('are each worth having, and none wins a joust alone', () => {
    const N = 3000, reads: CallPlan = (m) => { const call = counterTo(tellOf(m, 'right')!.suggests); return withAsk(call, askable(m, 'left').find((a) => a.calls.includes(call))?.effect.id); };
    const wins = (id: SignatureMoveId | null): number => (100 * seeds(N).filter((s) => ride(s * 7919, id, reads).verdict!.winner === 'left').length) / N, plain = wins(null);
    for (const { id } of SIGNATURE_MOVES) { const more = wins(id) - plain; expect(more, id).toBeGreaterThan(1.5); expect(more, id).toBeLessThan(13); }
  });
});

describe('earning one', () => {
  it('counts every win in exactly one way, and a joust still going in none', () => {
    const seen: Partial<Record<string, number>> = {};
    for (const seed of seeds(1200)) {
      const m = ride(seed, null), way = wayWon(m)!, { winner, by } = m.verdict!, last = m.passes[m.passes.length - 1]!;
      seen[way] = (seen[way] ?? 0) + 1;
      expect(way.startsWith('fall-')).toBe(by === 'unhorsing');
      if (by === 'unhorsing') expect(way).toBe(`fall-${last.calls[winner]}`);
      expect(way === 'extra').toBe(by === 'sudden death' || by === 'judges');
    }
    for (const w of WAYS) expect(seen[w], w).toBeGreaterThan(15);
    expect(wayWon(start(1, null))).toBeNull();
  });

  it('takes enough of the same, and goes to what they do most', () => {
    expect(moveEarned({})).toBeNull();
    for (const m of SIGNATURE_MOVES) { expect(moveEarned({ [m.way]: m.times - 1 })).toBeNull(); expect(moveEarned({ [m.way]: m.times })).toBe(m.id); }
    expect(moveEarned({ 'fall-high': 5, cracks: 4 })).toBe('tin-opener');
    expect(addWays({ cracks: 1, extra: 2 }, { cracks: 2, steady: 1 })).toEqual({ cracks: 3, extra: 2, steady: 1 });
  });

  it('gives the best rivals one from the start, all different, and lets the rest earn theirs', () => {
    for (const seed of seeds(10)) {
      const houses = rivalHouses(seed, 1, RICH.house), riders = houses.flatMap((h) => h.riders), had = riders.filter((r) => r.move);
      expect(had.map((r) => r.id)).toEqual(riders.filter((r) => r.tier === 'star').map((r) => r.id));
      expect(new Set(had.map((r) => r.move)).size).toBe(had.length);
      expect(rivalHouses(seed, 4, RICH.house).flatMap((h) => h.riders.map((r) => r.move))).toEqual(riders.map((r) => r.move));
      const plain = riders.find((r) => !r.move)!, ways: Record<string, Ways> = { [plain.id]: { cracks: 9 }, [had[0]!.id]: { extra: 99 } }, after = withMoves(houses, ways).flatMap((h) => h.riders);
      expect(after.find((r) => r.id === plain.id)!.move).toBe('tin-opener');
      expect(after.find((r) => r.id === had[0]!.id)).toEqual(had[0]);
    }
  });
});

describe('a day with a move', () => {
  const knight: Entrant = { ...flat('k0', 45), move: 'tin-opener' };
  const open = (seed: number): Competition => {
    const entry = enter({ id: `m${seed}`, competition: 'cheese', season: 1, week: 1, seed }, RICH, [knight], rivalHouses(seed, 1, RICH.house));
    if (!entry.ok) throw new Error(entry.message);
    return entry.competition;
  };

  it('puts the move on the horse, before their traits', () => {
    expect(open(1).entrants.find((e) => e.id === 'k0')!.move).toBe('tin-opener');
    expect(asJouster({ ...knight, traits: ['iron-seat'] }).effects!.map((e) => e.id)).toEqual(['tin-opener', 'iron-seat']);
    expect(asJouster({ ...knight, move: 'long-gone' })).not.toHaveProperty('effects');
  });

  it('is spent once a competition, by your word only while you make the calls, and survives a reload', () => {
    let later = 0;
    for (const seed of seeds(25)) {
      const ridden = (reload: boolean): Competition => {
        let c = open(seed), n = 0;
        for (let next = nextJoust(c); next; next = nextJoust(c)) {
          if (next.yours) {
            const now = currentJoust(c)!, can = askable(now, 'left').length > 0, spent = c.bouts.some((b) => b.used?.['k0']?.includes('tin-opener'));
            if (spent) { expect(can).toBe(false); later++; }
            const { competition, joust } = makeCall(c, 'high', can && n++ === 1 ? 'tin-opener' : undefined);
            expect(joust.passes[joust.passes.length - 1]!.asked?.left).toBe(can && n === 2 ? 'tin-opener' : undefined);
            c = competition;
          } else c = rideNext(c);
          if (reload) c = JSON.parse(JSON.stringify(c)) as Competition;
        }
        return c;
      };
      expect(ridden(true)).toEqual(ridden(false));
    }
    expect(later).toBeGreaterThan(10);
  });

  it('keeps the move beside the call, and refuses one that isn\'t theirs', () => {
    const c = skipToMine(open(seeds(50).find((s) => !makeCall(skipToMine(open(s)), 'brace', 'tin-opener').joust.verdict)!));
    expect(makeCall(c, 'brace', 'tin-opener').competition.calls).toEqual(['brace+tin-opener']);
    expect(() => makeCall(c, 'brace', 'encore')).toThrow();
  });

  it('hands back how everybody you will meet again won', () => {
    for (const seed of seeds(20)) {
      const c = rideOut(open(seed)), { ways, record } = settle(c), won = (id: string): number => Object.values(ways[id] ?? {}).reduce((n, w) => n + w, 0);
      expect(won('k0')).toBe(record['k0']!.won);
      for (const { id } of c.entrants) expect(won(id), id).toBe(id.startsWith('wanderer') ? 0 : c.bouts.filter((b) => b.winner === id).length);
    }
  });
});

describe('a career', () => {
  const saved = (game: Game): Game => {
    const { sections } = JSON.parse(JSON.stringify(saveOf(game))) as ReturnType<typeof saveOf>;
    for (const [name, value] of Object.entries(sections)) expect(CHECKS[name]!(value), name).toBeNull();
    return gameFrom(sections)!;
  };
  /** Send whoever is free to every joust, for this many weeks. The first knight a competition will have rides, and uses a move as soon as they can. */
  function play(weeks: number): { game: Game; news: string[]; used: number } {
    let g = signedForGood(newGame({ seed: 7, name: 'Brackenford', colours: 'lastlight-teal' })), used = 0;
    const news: string[] = [];
    for (let w = 0; w < weeks; w++) {
      for (const offer of onThisWeek(g).filter((o) => (COMPETITION_NUMBERS[o.competition].sport ?? 'joust') === 'joust')) {
        const id = g.house.knights.find((k) => whyNot(g, offer, k.id) === null && whyNotEnter(g, offer, [k.id]) === null)?.id, went = id && enterCompetition(g, offer.id, [id]);
        if (!went || !went.ok) continue;
        g = toMine(went.game);
        while (!isOver(g.competitions.running!)) {
          const now = currentJoust(g.competitions.running!)!, call = counterTo(tellOf(now, 'right')!.suggests), move = askable(now, 'left').find((a) => a.calls.includes(call))?.effect.id;
          if (move) { expect(move).toBe(g.house.knights.find((k) => k.id === id)!.move); used++; }
          g = toMine(saved(rideCall(g, call, move).game));
        }
        g = finish(g).game;
      }
      news.push(...g.house.diary.lines.filter((l) => l.text.includes('It has a name now')).map((l) => l.text));
      g = saved(nextWeek(g));
    }
    return { game: g, news, used };
  }

  it('teaches your knights a move, tells you once, and lets you spend it; the rivals keep theirs over the winter', () => {
    const { game, news, used } = play(26), have = game.house.knights.filter((k) => k.move);
    expect(have.length).toBeGreaterThan(0); expect(news).toHaveLength(have.length); expect(used).toBeGreaterThan(0);
    for (const k of have) {
      const m = moveOf(k.move)!;
      expect(k.ways![m.way]).toBeGreaterThanOrEqual(m.times);
      expect(news.filter((n) => n.includes(k.name) && n.includes(m.name) && n.includes(m.promise))).toHaveLength(1);
    }
    expect(game.house.season).toBe(3);
    const wins = Object.entries(game.competitions.rivalWays!);
    expect(wins.length).toBeGreaterThan(10); expect(wins.some(([id]) => game.house.knights.some((k) => k.id === id))).toBe(false);
  });

  it('opens a house saved before there were any moves', () => {
    const { rivalWays: _new, ...old } = newGame({ seed: 3, name: 'Old', colours: 'dragon' }).competitions;
    expect(CHECKS['competitions']!(old)).toBeNull();
    expect(CHECKS['competitions']!({ ...old, rivalWays: 'lots' })).not.toBeNull();
  });
});
