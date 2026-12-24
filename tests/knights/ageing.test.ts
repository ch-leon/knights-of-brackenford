// Birthdays: who learns, who holds, who fades, and that nobody, yours or a rival, ever goes without a season's notice.
import { describe, expect, it } from 'vitest';
import { asSeen, CHECKS, gameFrom, newGame, nextWeek, retiring, rivalBook, rivalsOf, saidSo, saveOf, type Game } from '../../src/knights/game';
import { atHome, giveStat, giveXp, hiredKnight, hurt, knightIn, overallOf, retire, send, turnOf, type HouseKnight } from '../../src/knights/house';
import { AGEING, birthday, hasHadEnough, hiringFee, learns, makeRecruit, reachOf, yearsOf } from '../../src/knights/people';
import { RIVALS_TUNING, type RivalRecord } from '../../src/knights/rivals';
import type { Rival } from '../../src/knights/tourney';
import { makeRng } from '../../src/utils/rng';
import { STAT_IDS } from '../../src/art/knights';
import { signedForGood } from './forGood';

const start = (seed = 11): Game => signedForGood(newGame({ seed, name: 'Brackenford', colours: 'lastlight-teal' }));
const json = <T>(v: T): T => JSON.parse(JSON.stringify(v)) as T;
const weeks = (g: Game, n: number): Game => { for (let i = 0; i < n; i++) g = nextWeek(g); return g; };
const change = (g: Game, id: string, more: Partial<HouseKnight>): Game => ({ ...g, house: { ...g.house, knights: g.house.knights.map((k) => (k.id === id ? { ...k, ...more } : k)) } });
/** The game in the last week of its season, with nothing else having happened. */
const lastWeek = (g: Game): Game => ({ ...g, house: { ...g.house, week: 12 } });
const said = (g: Game): string[] => g.house.lastWeek!.lines.map((l) => l.text);
const riders = (g: Game): Rival[] => rivalsOf(g).flatMap((h) => h.riders);
const met = (): RivalRecord => ({ met: 5, won: 2, metNow: 5, wonNow: 2, heat: RIVALS_TUNING.levels[3], owed: true, settled: 0, last: { season: 1, week: 1 } });
/** The same game with one rival at the end of their last season. */
function going(g: Game, id: string): Game { return { ...lastWeek(g), ageing: { ...g.ageing, notices: { [id]: 12 } }, rivals: { ...g.rivals, rivals: { [id]: met() } } }; }

describe('a year', () => {
  it('goes from learning to holding to fading', () => {
    expect([17, 27, 28, 34, 35, 60].map(yearsOf)).toEqual(['learning', 'learning', 'holding', 'holding', 'fading', 'fading']);
  });

  it('teaches the young, and nobody else, whatever the lesson', () => {
    const { house } = start(), pip = knightIn(house, 'pip')!, torra = knightIn(house, 'torra')!;
    expect(overallOf(knightIn(giveXp(house, 'pip', 200, 'a book', 'test'), 'pip')!)).toBeGreaterThan(overallOf(pip));
    expect(giveXp(house, 'torra', 200, 'a book', 'test')).toBe(house); expect(giveStat(house, 'torra', 'melee', 1, 'the yard')).toBe(house);
    expect(reachOf(pip)).toBe(pip.ceilings); expect(reachOf(torra)).toBe(torra.stats);
  });

  it('takes a few points off the old, speed and strength first and piety never', () => {
    const old = (age: number) => ({ ...makeRecruit(5, { tier: 'solid', order: 'Cleric' }), age });
    for (let seed = 0; seed < 40; seed++) {
      expect(birthday(old(33), makeRng(seed)).lost).toEqual({});
      const { lost, who } = birthday(old(34), makeRng(seed));
      expect(Object.keys(lost).sort()).toEqual(['speed', 'strength']); expect(who.age).toBe(35);
      for (const n of Object.values(lost)) { expect(n).toBeGreaterThanOrEqual(1); expect(n).toBeLessThanOrEqual(3); }
      expect(birthday(old(50), makeRng(seed)).lost).not.toHaveProperty('piety');
    }
    const feeble = { ...old(50), stats: Object.fromEntries(STAT_IDS.map((s) => [s, 5])) as Rival['stats'] };
    expect(birthday(feeble, makeRng(1)).who.stats).toEqual(feeble.stats);
  });

  it('has nobody retire before 46 unless they have fallen a long way', () => {
    const asks = (age: number, fallen = 0): number => Array.from({ length: 200 }, (_, i) => hasHadEnough({ age, overall: 60 - fallen, best: 60 }, makeRng(i))).filter(Boolean).length;
    expect(asks(45)).toBe(0); expect(asks(45, 14)).toBe(0); expect(asks(37, 15)).toBe(200);
    expect(asks(46)).toBeGreaterThan(20); expect(asks(46)).toBeLessThan(100); expect(asks(70)).toBe(200);
  });

  it('is worth no money to a stranger with nothing left to learn', () => {
    const who = { overall: 50, potential: 60, traits: [] };
    expect(hiringFee({ ...who, age: 27 })).toBeGreaterThan(hiringFee({ ...who, age: 28 })); expect(hiringFee({ ...who, age: 28 })).toBe(hiringFee({ ...who, potential: 50, age: 28 }));
    expect(learns(undefined)).toBe(true);
  });

  it('passes for the whole house at once, and says what it did', () => {
    const g = lastWeek(change(start(), 'cael', { age: 27 })), after = nextWeek(g);
    expect(after.house.knights.map((k) => k.age)).toEqual(g.house.knights.map((k) => k.age! + 1));
    expect(said(after).some((t) => t.startsWith('Cael is 28'))).toBe(true); expect(said(after).some((t) => /^Aldous is 46, and feels it: .*Speed −\d/.test(t))).toBe(true);
    expect(nextWeek(after).house.knights.map((k) => k.age)).toEqual(after.house.knights.map((k) => k.age));
  });
});

describe('retiring', () => {
  /** Aldous has said this is his last season, and it ends this week. */
  const atTheEnd = (): Game => ({ ...lastWeek(start()), ageing: { notices: { aldous: 12 }, best: {} } });

  it('never happens without a whole season of notice, to yours or a rival, over a hundred careers', () => {
    for (let seed = 0; seed < 100; seed++) {
      let g = start(seed * 7919 + 1); const told = new Map<string, number>();
      for (let season = 1; season <= 8; season++) {
        // Nothing here needs the weeks in between, and a hundred careers are a lot of weeks.
        const before = lastWeek(g), was = [...before.house.knights, ...riders(before)];
        g = nextWeek(before);
        const now = new Set([...g.house.knights, ...riders(g)].map((k) => k.id));
        for (const { id } of was) if (!now.has(id) && !g.houses.moves.some((m) => m.what === 'left' && m.who!.id === id)) expect(told.get(id), id).toBe(season - 1);
        for (const h of rivalsOf(g)) { expect(h.riders.length).toBeGreaterThanOrEqual(2); expect(h.riders.length).toBeLessThanOrEqual(5); }
        for (const id of now) if (retiring(g, id) && !told.has(id)) told.set(id, season);
        expect(new Set(riders(g).map((r) => r.id)).size).toBe(riders(g).length);
      }
      expect(told.size).toBeGreaterThan(0);
      expect(CHECKS['houses']!(json(g.houses))).toBeNull(); expect(CHECKS['ageing']!(json(g.ageing))).toBeNull();
    }
  }, 60_000);

  it('gives nobody in an older save less than a season', () => {
    const { ageing: _, houses: __, ...older } = json(saveOf(change(lastWeek(start()), 'aldous', { age: 70 })).sections) as Record<string, unknown>;
    const g = gameFrom(older)!, after = nextWeek(g);
    expect(g.ageing).toEqual({ notices: {}, best: {} });
    expect(knightIn(after.house, 'aldous')).toBeDefined(); expect(retiring(after, 'aldous')).toBe(true); expect(saidSo(after).map((k) => k.id)).toContain('aldous');
    expect(knightIn(weeks(after, 11).house, 'aldous')).toBeDefined(); expect(saidSo(nextWeek(after))).toEqual([]);
    const gone = weeks(after, 12);
    expect(knightIn(gone.house, 'aldous')).toBeUndefined(); expect(gone.ageing.notices).not.toHaveProperty('aldous');
  });

  it('finds an age for somebody saved without one', () => {
    const sections = json(saveOf(start()).sections) as { house: { knights: { age?: number }[] } };
    for (const k of sections.house.knights) delete k.age;
    expect(gameFrom(sections as unknown as Record<string, unknown>)!.house.knights.map((k) => k.age)).toEqual([30, 26, 17, 45]);
  });

  it('is in the diary and the paper, and leaves nobody holding a friendship', () => {
    const g = change(change(atTheEnd(), 'pip', { bond: { with: 'aldous', feeling: 'friends', over: 'quest', since: 1 } as HouseKnight['bond'] & object }), 'aldous', { bond: { with: 'pip', feeling: 'friends', over: 'quest', since: 1 } as HouseKnight['bond'] & object });
    const after = nextWeek(g);
    expect(after.house.lastWeek!.lines.filter((l) => l.what === 'retired')).toHaveLength(1); expect(knightIn(after.house, 'pip')!.bond).toBeUndefined();
    const { lead, others } = after.crier.back[after.crier.back.length - 1]!;
    expect([lead, ...others].some((s) => s.kind === 'retired')).toBe(true);
  });

  it('waits for a quest or a bed in the infirmary to be over', () => {
    const away = send(atTheEnd().house, ['aldous'], { kind: 'quest', id: 'q', title: 'A long walk' }, 3);
    if (!away.ok) throw new Error(away.message);
    for (const house of [away.house, hurt(atTheEnd().house, 'aldous', 2, 'a goose')]) {
      let g: Game = { ...atTheEnd(), house }, n = 0;
      while (knightIn(g.house, 'aldous')) { g = nextWeek(g); if (n++ > 6) throw new Error('Still here'); }
      expect(n).toBeGreaterThan(1);
    }
  });

  it('never leaves you with nobody', () => {
    const g = atTheEnd(), alone: Game = { ...g, house: { ...g.house, knights: g.house.knights.filter((k) => k.id === 'aldous') } }, after = nextWeek(alone);
    expect(after.house.knights).toHaveLength(1); expect(atHome(after.house)).toHaveLength(1);
    const company = { ...after, house: { ...after.house, knights: [...after.house.knights, hiredKnight(makeRecruit(9, { tier: 'prospect' }), turnOf(after.house))] } };
    expect(nextWeek(company).house.knights.map((k) => k.id)).not.toContain('aldous');
    expect(retire(g.house, 'nobody')).toBe(g.house);
  });
});

describe('a rival who retires', () => {
  const g = start(), them = riders(g)[0]!, hat = { headgear: 'pot' as const, house: them.house, metal: 'steel' as const };

  it('is replaced by somebody young, in the same house, whom nobody could mix up with yours', () => {
    const after = nextWeek(going(g, them.id)), came = rivalsOf(after)[0]!.riders.find((r) => !riders(g).some((o) => o.id === r.id))!;
    expect(riders(after).some((r) => r.id === them.id)).toBe(false); expect(came).toMatchObject({ house: them.house, style: them.style }); expect(learns(came.age)).toBe(true);
    expect(after.house.knights.map((k) => k.name)).not.toContain(came.name);
    expect(said(after).some((t) => t.includes(them.title) && t.includes('has retired'))).toBe(true);
  });

  it('takes the feud along, but not what you learnt about their house', () => {
    const before = going(g, them.id), after = nextWeek(before);
    expect(rivalBook(before)[0]).toMatchObject({ met: 5, won: 2, feud: 3 }); expect(rivalBook(after)[0]).toMatchObject({ met: 5, won: 2, feud: 0 });
    expect(rivalBook(after).flatMap((h) => h.riders).some((r) => r.honour)).toBe(false);
    expect(CHECKS['rivals']!(json(after.rivals))).toBeNull();
  });

  it('sends home a hat they won, and leaves you one you won', () => {
    const before = going(g, them.id), hats = (taken: Game['hats']['taken']): Game => nextWeek({ ...before, hats: { ...before.hats, taken } });
    const home = hats([{ owner: 'torra', by: them.id, hat }]);
    expect(home.hats.taken).toEqual([]); expect(said(home).some((t) => t.includes('sent back'))).toBe(true);
    const kept = hats([{ owner: them.id, by: 'torra', hat }]);
    expect(kept.hats.taken).toHaveLength(1); expect(asSeen(kept, knightIn(kept.house, 'torra')!).look.face?.headgear).toBe('pot');
  });

  it('stays while they are under the Masked Stranger’s mask', () => {
    const before = going(g, them.id), masked = { ...before, stranger: { ...before.stranger, who: them.id, met: 1 } }, after = nextWeek(masked);
    expect(riders(after).some((r) => r.id === them.id)).toBe(true);
    const caught = nextWeek({ ...lastWeek(after), stranger: { ...after.stranger, who: null } });
    expect(riders(caught).some((r) => r.id === them.id)).toBe(false);
  });
});

it('the rules never let anybody learn and fade at once', () => expect(AGEING.fades).toBeGreaterThan(AGEING.holds));
