// Coming home: who gets a parade, who walks, how long it lasts, and the prizes that stay.
import { describe, expect, it } from 'vitest';
import { BADGES, dressed, FLAG_FRAMES, groundAt, keepsakeArt, muddied, paradeBannerArt, PATTERNS, prizeCartArt, type KeepsakePose } from '../../src/art/knights';
import { CHEESE_BITES, cheeseBites, comingHome, enterCompetition, finish, gameFrom, isOver, keepsakesIn, leaveThemToIt, newGame, nextWeek, onThisWeek, saveOf, SYSTEMS, type Game } from '../../src/knights/game';
import { homecomingOf, KEEPSAKES, LOSSES, MARCH, PRIZE_OF, processionAt, WINS, type Homecoming } from '../../src/knights/homecoming';
import { SEASON, turnOf } from '../../src/knights/house';
import { COMPETITION_IDS, type CompetitionId } from '../../src/knights/tourney';
import { HOMES } from '../../src/knights/ui/homecoming';
import { coinsFor, countAt, MOST_COINS } from '../../src/knights/ui/winnings';

const at = (place: number, knightId = 'torra'): { knightId: string; place: number; for: string } => ({ knightId, place, for: '' });
const party = (id: CompetitionId, places: number[], crowns = 50, renown = 5): Homecoming | null => homecomingOf(id, { week: 3, crowns, renown, finishes: places.map((p, i) => at(p, `k${i}`)) });

/** Play the first week's goose with seeds until it goes the way we want. */
function goose(won: boolean): Game {
  for (let seed = 1; seed < 80; seed++) {
    let g = newGame({ seed, name: 'House Test', colours: 'lastlight-teal' });
    const into = enterCompetition(g, onThisWeek(g)[0]!.id, ['torra']);
    if (!into.ok) throw new Error(into.message);
    g = into.game;
    while (!isOver(g.competitions.running!)) g = leaveThemToIt(g);
    g = finish(g).game;
    if ((g.competitions.finished[0]!.finishes[0]!.place === 1) === won) return g;
  }
  throw new Error('Nobody ever did');
}

describe('who comes home how', () => {
  it('gives winners a parade, with the prize that goes with it', () => {
    expect(party('cheese', [1, 3])).toMatchObject({ mood: 'won', knights: ['k0'], cargo: 'cheese' });
    expect(party('banners', [1, 1, 1])).toMatchObject({ mood: 'won', knights: ['k0', 'k1', 'k2'], cargo: 'chest' });
    expect(party('grudge', [1], 0, 14)).toMatchObject({ mood: 'won', cargo: null });
  });
  it('walks the beaten home, and lets the middling slip in', () => {
    expect(party('goose', [2], 15, 0)).toMatchObject({ mood: 'lost', cargo: null });
    expect(party('melee', [2, 2, 2, 2], 40, 3)?.mood).toBe('lost');
    expect(party('quarterday', [5], 0, 0)?.mood).toBe('lost');
    expect(party('quarterday', [2])).toBeNull();
    expect(party('quarterday', [])).toBeNull();
  });
  it('has short words for every competition, that suit one knight or three', () => {
    for (const id of COMPETITION_IDS) expect(WINS[id], id).toBeTruthy();
    for (const line of [...Object.values(WINS), ...LOSSES]) { expect(line.length, line).toBeLessThanOrEqual(70); expect(line, line).not.toMatch(/^(is|was|has) /); }
  });
});

describe('the procession', () => {
  const most: Homecoming = { mood: 'won', knights: ['a', 'b', 'c', 'd'], cargo: 'chest', words: '' };
  const lengthOf = (h: Homecoming, still = false): number => { let ms = 0; while (!processionAt(h, ms, still).done && ms < 60_000) ms += 50; return ms; };
  it('is short, even with four riders and a cart', () => {
    expect(lengthOf(most)).toBeLessThan(12_000);
    expect(lengthOf({ ...most, knights: ['a'], cargo: 'goose' })).toBeLessThan(9_500);
    for (const n of [1, 2, 4, 5]) expect(lengthOf({ ...most, mood: 'lost', cargo: null, knights: [...most.knights, 'e'].slice(0, n) })).toBeLessThan(13_000);
  });
  it('never jumps, and everybody ends up indoors', () => {
    for (const h of [most, { ...most, mood: 'lost', cargo: null } as Homecoming]) {
      const last = new Map<string, { gx: number; gy: number }>(), step = 20;
      for (let ms = 0; ms < 20_000; ms += step) for (const m of processionAt(h, ms).marchers) {
        const key = `${m.kind}${m.n}`, was = last.get(key);
        if (was) expect(Math.hypot(m.gx - was.gx, m.gy - was.gy), `${key} at ${ms}`).toBeLessThan((MARCH.won * step) / 1000 + 0.01);
        last.set(key, m);
      }
      expect(last.size).toBe(h.mood === 'won' ? 5 : 7);
      for (const m of last.values()) expect(m.gy).toBeLessThan(4.3);
    }
  });
  it('gathers and cheers before it goes in', () => {
    let cheered = 0;
    for (let ms = 0; ms < 12_000; ms += 100) { const p = processionAt(most, ms); if (p.gathered) { cheered += 100; expect(p.marchers.every((m) => m.cheering !== null)).toBe(true); } }
    expect(cheered).toBeGreaterThan(2000);
  });
  it('stands still when the phone asks for less motion', () => {
    for (const mood of ['won', 'lost'] as const) {
      const h = { ...most, mood }, first = processionAt(h, 0, true);
      expect(first.marchers.some((m) => m.moving || m.cheering !== null)).toBe(false);
      expect(processionAt(h, 2000, true).marchers).toEqual(first.marchers);
      expect(lengthOf(h, true)).toBeLessThan(5000);
    }
  });
});

describe('the banner at the head of the parade', () => {
  it('shows every pattern and every badge, and never runs off its picture', () => {
    const paint = (pattern: (typeof PATTERNS)[number], badge: (typeof BADGES)[number], f = 0): string => {
      const { buf } = paradeBannerArt(dressed('lastlight-teal', pattern), badge, f);
      for (let y = 0; y < buf.h; y++) for (const x of [0, buf.w - 1]) expect(buf.get(x, y).alpha, `${pattern} ${badge}`).toBe(0);
      for (let x = 0; x < buf.w; x++) for (const y of [0, buf.h - 1]) expect(buf.get(x, y).alpha, `${pattern} ${badge}`).toBe(0);
      return buf.data.join();
    };
    expect(new Set(PATTERNS.map((p) => paint(p, 'snail'))).size).toBe(PATTERNS.length);
    expect(new Set(BADGES.map((b) => paint('halves', b))).size).toBe(BADGES.length);
    for (let f = 0; f < FLAG_FRAMES; f++) paint('checks', 'goose', f);
  });
});

describe('the prizes that stay', () => {
  it('moves the goose in at once, keeps it through the season’s end and through a save', () => {
    let g = goose(true);
    expect(comingHome(g, g.competitions.finished[0]!)).toMatchObject({ mood: 'won', knights: ['torra'], cargo: 'goose' });
    expect(keepsakesIn(g)).toEqual({ goose: 1 });
    for (let w = 0; w < SEASON.weeks; w++) g = nextWeek(g);
    expect(g.competitions.finished).toEqual([]); expect(turnOf(g.house)).toBe(13);
    const back = gameFrom(JSON.parse(JSON.stringify(saveOf(g).sections)) as Record<string, unknown>)!;
    expect(keepsakesIn(back).goose).toBe(1);
  });
  it('moves nothing in for a loser', () => { const g = goose(false); expect(keepsakesIn(g)).toEqual({}); expect(comingHome(g, g.competitions.finished[0]!)?.mood).toBe('lost'); });
  it('opens a house saved before there were any', () => {
    const { keepsakes: _, ...old } = saveOf(goose(true)).sections as Record<string, unknown>;
    expect(keepsakesIn(gameFrom(old)!)).toEqual({ goose: 1 });
  });
  it('checks its part of the save', () => {
    const { check } = SYSTEMS.find((s) => s.id === 'keepsakes')!;
    for (const won of [{}, { goose: 4 }, { somethingNew: 4 }]) expect(check({ won })).toBeNull();
    for (const bad of [null, [], {}, { won: [] }, { won: { goose: 'yes' } }, { won: { goose: 0 } }]) expect(check(bad)).toBeTruthy();
  });
  it('loses the cheese to the hens a bite at a time', () => {
    expect([0, 1, 2, 4, 6, 8, 30].map((n) => cheeseBites(5, 5 + n))).toEqual([0, 0, 1, 2, 3, CHEESE_BITES, CHEESE_BITES]);
  });
  it('keeps every one on a road, where nobody can build on it', () => {
    expect(new Set(Object.values(PRIZE_OF))).toEqual(new Set(KEEPSAKES));
    for (const k of KEEPSAKES) { const { gx, gy, roams = 0 } = HOMES[k]; for (const dx of [-roams, roams]) for (const dy of [-roams, roams]) expect(groundAt(Math.floor(gx + dx), Math.floor(gy + dy)), k).not.toBe('grass'); }
  });
  it('draws them all small, whole and on the ground', () => {
    const poses: KeepsakePose[] = [{ id: 'goose', honk: true }, { id: 'pig', step: 1 }, { id: 'goat', chew: true }, { id: 'mask' }, { id: 'cup' }, { id: 'chest' }, ...[0, 1, 2, 3].map((bites) => ({ id: 'cheese' as const, bites }))];
    const widths = poses.map((p) => {
      const a = keepsakeArt(p); expect(a.w).toBeLessThan(40); expect(a.h).toBeLessThan(40);
      expect(Array.from({ length: a.w }, (_, x) => a.get(x, a.h - 1).alpha).some((v) => v > 0)).toBe(true);
      expect(prizeCartArt(a).h).toBeGreaterThan(a.h); return a.w;
    });
    expect(widths.slice(-4)).toEqual([...widths.slice(-4)].sort((a, b) => b - a));
    const pig = keepsakeArt({ id: 'pig', step: 0 }), dirty = muddied(pig);
    expect(dirty.data).not.toEqual(pig.data); expect(muddied(pig).data).toEqual(dirty.data);
  });
});

describe('counting out the prize', () => {
  it('uses more coins for more money, within reason', () => {
    expect(coinsFor(0)).toBe(0); expect(coinsFor(15)).toBeGreaterThan(1); expect(coinsFor(420)).toBeGreaterThan(coinsFor(70)); expect(coinsFor(1000)).toBe(MOST_COINS); expect(coinsFor(9999)).toBe(MOST_COINS);
  });
  it('only ever goes up, and ends on the prize exactly', () => {
    for (const sum of [15, 70, 333, 1000]) { const n = coinsFor(sum), said = Array.from({ length: n + 1 }, (_, i) => countAt(sum, i, n)); expect(said).toEqual([...said].sort((a, b) => a - b)); expect(said[n]).toBe(sum); }
  });
});
