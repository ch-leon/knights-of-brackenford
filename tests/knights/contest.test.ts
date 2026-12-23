// The odd contests (src/knights/contest): honest odds, the same game from the same seed, and choices worth making.
import { describe, expect, it, vi } from 'vitest';
import { CONTEST_IDS, CONTEST_NUMBERS, CONTESTS, contestOver, MOVES, omenAt, playRound, prospect, ranking, startContest, wisest, type Contest, type ContestId, type Move } from '../../src/knights/contest';
import { hashFor, open, stateFromHash } from '../../src/labs/knights/contests/state';
import { contestLabRequested } from '../../src/labs/knights/route';
import { person, play, STYLES } from './contestBots';

const seeds = (n: number): number[] => Array.from({ length: n }, (_, i) => i + 1);
const five = (level = 50) => ['me', 'a', 'b', 'c', 'd'].map((id) => person(id, level));
const finish = (c: Contest, move?: Move): Contest => { let at = c; while (!contestOver(at)) at = playRound(at, move && !at.standings['me']!.out ? { me: move } : {}); return at; };

describe('playing an odd contest', () => {
  it('has words and numbers for every round and move', () => {
    for (const id of CONTEST_IDS) {
      expect(CONTESTS[id].omens, id).toHaveLength(CONTEST_NUMBERS[id].omens.length);
      for (const m of MOVES) for (const line of [...CONTESTS[id].moves[m].went, ...CONTESTS[id].moves[m].wrong]) expect(line, `${id} ${m}`).toMatch(/^[^{}]*(\{name\}[^{}]*)?$/);
    }
  });

  it('is the same from the same seed, and your moves never change anyone else\'s dice', () => {
    for (const id of CONTEST_IDS) for (const seed of seeds(20)) {
      const start = startContest(id, seed, five());
      expect(finish(start)).toEqual(finish(start));
      const [safe, bold] = [finish(start, 'safe'), finish(start, 'bold')];
      for (const r of start.riders.slice(1)) {
        const turns = (c: Contest) => c.rounds.flatMap((x) => x.turns.filter((t) => t.id === r.id));
        // The pies can end sooner, once everybody is under the table.
        const n = Math.min(turns(safe).length, turns(bold).length);
        expect(turns(safe).slice(0, n)).toEqual(turns(bold).slice(0, n));
      }
    }
  });

  it('shows the odds it rolls', () => {
    for (const id of CONTEST_IDS) for (const move of MOVES) {
      let wrong = 0, expected = 0;
      for (const seed of seeds(1500)) {
        const c = startContest(id, seed, five()), p = prospect(c, 'me', move), turn = playRound(c, { me: move }).rounds[0]!.turns[0]!;
        expected += p.risk; wrong += turn.mishap ? 1 : 0;
        expect(turn.risk).toBe(p.risk);
        if (!turn.mishap) { expect(turn.gained).toBeGreaterThanOrEqual(p.gain[0]); expect(turn.gained).toBeLessThanOrEqual(p.gain[1]); }
      }
      expect(Math.abs(wrong - expected) / 1500, `${id} ${move}`).toBeLessThan(0.04);
    }
  });

  it('gets riskier as the strain climbs, and calmer after a breather', () => {
    for (const id of CONTEST_IDS) {
      const at = (strain: number): Contest => { const c = startContest(id, 1, five()); return { ...c, standings: { ...c.standings, me: { score: 0, strain, out: false, last: null } } }; };
      for (const m of MOVES) expect(prospect(at(70), 'me', m).risk, `${id} ${m}`).toBeGreaterThan(prospect(at(10), 'me', m).risk);
      expect(prospect(at(50), 'me', 'safe').strain).toBeLessThan(0);
    }
  });

  it('keeps what makes each one its own game', () => {
    const after = (id: ContestId, bad: boolean) => { for (const seed of seeds(500)) { const c = playRound(startContest(id, seed, five()), { me: 'bold' }); if (c.rounds[0]!.turns[0]!.mishap === bad) return c; } throw new Error('never happened'); };
    expect(after('pies', true).standings['me']!.out).toBe(true);
    expect(after('dragons', true).standings['me']).toMatchObject({ out: false, strain: 0 });
    expect(after('hats', true).standings['me']!.score).toBe(0);
    const told = after('poetry', false), other = { ...told, standings: { ...told.standings, me: { ...told.standings['me']!, last: 'safe' as const } } };
    expect(prospect(told, 'me', 'bold').gain[1]).toBeLessThan(prospect(other, 'me', 'bold').gain[1]);
  });

  it('puts everybody in one place each, best score first', () => {
    for (const id of CONTEST_IDS) for (const seed of seeds(20)) {
      const order = ranking(finish(startContest(id, seed, five())));
      expect(order.map((r) => r.place)).toEqual([1, 2, 3, 4, 5]);
      order.forEach((r, i) => { if (i) expect(r.score).toBeLessThanOrEqual(order[i - 1]!.score); });
    }
  });
});

describe('the choices', () => {
  it('rewards thinking: a good read beats guessing and beats any one move', () => {
    for (const id of CONTEST_IDS) {
      const wins = Object.fromEntries(STYLES.map((style) => [style, play(id, style, 700).first])) as Record<(typeof STYLES)[number], number>;
      for (const style of ['random', ...MOVES] as const) expect(wins.wisest, `${id}: ${style}`).toBeGreaterThan(wins[style]);
    }
  });

  it('has a time for every move, and a use for the right knight', () => {
    for (const id of CONTEST_IDS) {
      const { moves } = play(id, 'wisest', 500), all = moves.safe + moves.solid + moves.bold;
      for (const m of MOVES) expect(moves[m] / all, `${id} ${m}`).toBeGreaterThan(0.05);
      const [weak, fair, strong] = [30, 50, 70].map((level) => play(id, 'left alone', 400, level).first);
      expect(fair!, id).toBeGreaterThan(weak!); expect(strong!, id).toBeGreaterThan(fair!); expect(strong!, id).toBeLessThan(0.85);
    }
  });

  it('gives the wisest move and the omen without changing the game', () => {
    const c = startContest('hats', 5, five()), before = JSON.stringify(c);
    expect(MOVES).toContain(wisest(c, 'me')); expect(CONTESTS.hats.omens[omenAt(c)]).toBeDefined(); expect(JSON.stringify(c)).toBe(before);
  });
});

describe('the contest lab', () => {
  it('keeps the game in its address and puts up with nonsense', () => {
    const s = { contest: 'dragons', knight: 'iri', seed: 12 } as const;
    expect(stateFromHash(hashFor(s), 1)).toEqual(s);
    expect(stateFromHash('#contestlab?contest=chess&knight=bob&seed=-4', 9)).toEqual({ contest: 'pies', knight: 'torra', seed: 9 });
    for (const contest of CONTEST_IDS) expect(open({ ...s, contest }).entrants).toHaveLength(5);
  });

  it('is never in a release build', () => {
    expect(contestLabRequested('#contestlab')).toBe(true); expect(contestLabRequested('#contestlab?seed=3')).toBe(true); expect(contestLabRequested('#contestlabs')).toBe(false);
    vi.stubEnv('VITE_RELEASE', '1');
    try { expect(contestLabRequested('#contestlab')).toBe(false); } finally { vi.unstubAllEnvs(); }
  });
});
