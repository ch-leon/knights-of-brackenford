// Where the village meets the house (src/knights/house/villaging.ts): one purse, one set of stats, and a week's training at a week's pace.
import { describe, expect, it } from 'vitest';
import { Cast } from '../../src/labs/knights/villageCast';
import { workAt } from '../../src/labs/knights/villageWork';
import { inTown, PLACEMENTS, VILLAGE_H, VILLAGE_ROADS, VILLAGE_W } from '../../src/art/knights/village/layout';
import { STAT_IDS } from '../../src/art/knights/roster';
import {
  buildAt, checkTown, endWeek, giveXp, hurt, knightIn, letGo, moveBuilding, newHouse, openTown, passTime, send, sendTo, takeDown, TRAINING, villageOf, villageStep, WAGES, weekPart,
  type HasTown, type HouseState,
} from '../../src/knights/house';
import { DAY, openSpots, refundFor, TRADES, VILLAGE, type VillageEvent } from '../../src/knights/village';

function deepFreeze<T>(x: T): T {
  if (x && typeof x === 'object' && !Object.isFrozen(x)) { Object.freeze(x); Object.values(x).forEach(deepFreeze); }
  return x;
}
const LAND = { w: VILLAGE_W, h: VILLAGE_H, rows: VILLAGE_ROADS };
const SITES = ([{ id: 'keep', gx: 7, gy: 0 }, { id: 'barracks', gx: 12, gy: 2 }, { id: 'field', gx: 1, gy: 5 }, { id: 'pellYard', gx: 11, gy: 5 }, { id: 'sparringRing', gx: 13, gy: 5 }] as const).map(inTown);
/** Everything is frozen, so any rule that edits the house's knights or the kept town throws. */
const start = (over: Partial<HouseState> = {}, seed = 7): HasTown => {
  const fresh = newHouse({ seed, name: 'Brackenford', colours: 'lastlight-teal' });
  // Without their traits, so these are the rules for anybody. What traits change is in habits.test.ts.
  const house = { ...fresh, knights: fresh.knights.map((k) => ({ ...k, traits: [], age: Math.min(27, k.age!) })), ...over };
  return deepFreeze({ house, village: openTown(house, { land: LAND, buildings: SITES }) });
};
const week = (g: HasTown): HasTown => deepFreeze(endWeek(g, [villageStep<HasTown>()]));
const total = (h: HouseState, id: string): number => STAT_IDS.reduce((n, s) => n + knightIn(h, id)!.stats[s], 0);
const sum = (h: HouseState): number => h.diary.lines.reduce((n, l) => n + (l.crowns ?? 0), 0);

describe('one purse', () => {
  it('keeps visits, lessons, earnings and upkeep identical through a week with or without the village cast', () => {
    const house = start().house;
    const run = (watch: boolean) => {
      let game: HasTown = { house, village: openTown(house, { land: LAND, buildings: PLACEMENTS, seed: 6 }) };
      const cast = new Cast(), log: [number, VillageEvent][] = [];
      for (let tick = 1; tick < DAY; tick++) {
        const step = passTime(game, 1);
        game = step.game;
        for (const event of step.events) log.push([tick, event]);
        if (watch) {
          const v = villageOf(game);
          cast.follow(v, tick * 100, 100);
          workAt(cast.actors, v.buildings, tick * 100, false, new Set());
        }
      }
      return { log, final: week(game) };
    };
    const shown = run(true);
    expect(shown.log.some(([, e]) => e.kind === 'arrive')).toBe(true);
    expect(shown.log.some(([, e]) => e.kind === 'leave' && e.gains.lessons)).toBe(true);
    expect(shown).toEqual(run(false));
  });
  it('keeps no crowns and no stats in the village', () => {
    const { village } = passTime(start(), 300).game;
    expect(village).not.toHaveProperty('coins');
    for (const r of village.residents) for (const k of ['stats', 'ceilings', 'lessons', 'practice', 'pace']) expect(r).not.toHaveProperty(k);
  });
  it('puts what the village earns in the house, on one line of the diary', () => {
    const g = start(), out = passTime(g, DAY), paid = out.events.reduce((n, e) => n + (e.kind === 'leave' ? e.gains.coins ?? 0 : 0), 0);
    let cut = g;
    for (let i = 0; i < DAY; i += 7) cut = passTime(cut, 7).game;
    expect(paid).toBeGreaterThan(0);
    expect(cut.house.crowns).toBe(g.house.crowns + paid); expect(villageOf(cut).coins).toBe(cut.house.crowns);
    expect(cut.house.diary.lines.filter((l) => l.crowns)).toHaveLength(1);
    expect(sum(cut.house)).toBe(paid); expect(cut.house.tally.earned).toBe(paid);
  });
  it('pays the keep once a week, before wages', () => {
    const { house } = week(start()), rent = house.lastWeek!.lines.filter((l) => l.text.includes('keep'));
    expect(rent.map((l) => l.crowns)).toEqual([VILLAGE.dawnCoins]);
    expect(house.lastWeek!.lines.reduce((n, l) => n + (l.crowns ?? 0), 0)).toBe(house.lastWeek!.crowns.to - house.lastWeek!.crowns.from);
  });
  it('buys, moves and sells with the house’s crowns', () => {
    const g = start(), [spot, other] = openSpots(villageOf(g), 'smithy'), built = buildAt(g, 'smithy', spot!.x, spot!.y);
    if (!built.ok) throw new Error(built.message);
    expect(built.game.house.crowns).toBe(g.house.crowns - TRADES.smithy.cost);
    expect(built.game.village.buildings.find((b) => b.uid === built.uid)).toMatchObject({ id: 'smithy', gx: spot!.x });
    const moved = moveBuilding(built.game, built.uid, other!.x, other!.y);
    if (!moved.ok) throw new Error(moved.message);
    expect(moved.game.house).toEqual(built.game.house);
    const sold = takeDown(moved.game, built.uid);
    if (!sold.ok) throw new Error(sold.message);
    expect(sold.game.house.crowns).toBe(g.house.crowns - TRADES.smithy.cost + refundFor('smithy'));
    expect(sum(sold.game.house)).toBe(sold.game.house.crowns - g.house.crowns);
  });
  it('says why not, and changes nothing', () => {
    const g = start({ crowns: 100 }), spot = openSpots(villageOf(g), 'tiltyard')[0]!;
    expect(buildAt(g, 'tiltyard', spot.x, spot.y)).toMatchObject({ ok: false, message: 'You can’t afford that yet.' });
    expect(takeDown(g, 1)).toMatchObject({ ok: false, message: 'The keep stays.' });
  });
});

describe('one set of knights', () => {
  it('puts a point earned in a yard on the knight who rides, and says which yard', () => {
    let g = start();
    for (let i = 0; i < 3; i++) g = week(g);
    const lines = g.house.lastWeek!.lines.filter((l) => l.what === 'stat' && /pell yard|sparring ring/.test(l.text));
    expect(lines.length).toBeGreaterThan(0);
    for (const r of villageOf(g).residents) expect(r.stats).toEqual(knightIn(g.house, r.id)!.stats);
  });
  it('gives a week at home its 20 experience, and never more than a full day of lessons', () => {
    // Points and what is left over on both sides, as experience.
    const worth = (g: HasTown, id: string): number => total(g.house, id) * TRAINING.perPoint + knightIn(g.house, id)!.xp + Object.values(g.village.practice[id] ?? {}).reduce((n, l) => n + (l * TRAINING.perPoint) / VILLAGE.lessonsPerPoint, 0);
    const most = (VILLAGE.lessonsPerDay * TRAINING.perPoint) / VILLAGE.lessonsPerPoint;
    let g = start({ crowns: 5000 }), taught = 0;
    for (let i = 0; i < 6; i++) {
      const seen = passTime(g, DAY).game, next = week(g);
      for (const { id } of g.house.knights) {
        const by = worth(next, id) - worth(g, id);
        expect(by).toBeGreaterThanOrEqual(TRAINING.week); expect(by).toBeLessThanOrEqual(most);
        taught += seen.house.taught?.[id] ?? 0;
      }
      expect(next.house.taught).toBeUndefined();
      g = next;
    }
    expect(taught).toBeGreaterThan(0);
  });
  it('never takes a stat past the knight’s ceiling, however many years go by', () => {
    let g = start({ crowns: 99_999 });
    for (let i = 0; i < 120; i++) g = week(g);
    for (const k of g.house.knights) for (const s of STAT_IDS) expect(k.stats[s], `${k.id} ${s}`).toBeLessThanOrEqual(k.ceilings[s]);
    expect(knightIn(g.house, 'aldous')!.stats.strength).toBe(knightIn(g.house, 'aldous')!.ceilings.strength);
  });
  it('trains nobody while wages are owed, though they still work', () => {
    const { game, events } = passTime(start({ owed: 50, crowns: WAGES.leave }), DAY);
    expect(game.house.taught).toBeUndefined();
    expect(game.house.crowns).toBeGreaterThan(WAGES.leave);
    expect(events.some((e) => e.kind === 'leave' && e.gains.lessons)).toBe(false);
  });
});

describe('who is on the streets', () => {
  const ids = (g: HasTown): string[] => villageOf(g).residents.map((r) => r.id);
  it('leaves out the hurt and the busy at once, and brings them back to the keep with their practice', () => {
    let g = passTime(start(), 400).game;
    const practice = { torra: { strength: 1 } }, gone = send(g.house, ['pip'], { kind: 'quest', id: 'q', title: 'A goose' }, 1);
    if (!gone.ok) throw new Error(gone.message);
    g = { house: hurt(gone.house, 'torra', 1, 'a goose'), village: { ...g.village, practice } };
    expect(ids(g)).toEqual(['cael', 'aldous']);
    g = week(g); expect(ids(g)).toEqual(['cael', 'pip', 'aldous']);
    expect(g.village.practice['torra']).toEqual(practice.torra);
    g = week(g); expect(ids(g)).toEqual(['torra', 'cael', 'pip', 'aldous']);
    expect(villageOf(g).residents[0]).toMatchObject({ practice: practice.torra, energy: VILLAGE.homeEnergy });
  });
  it('forgets a knight who has left', () => {
    const g = passTime(start(), DAY).game, left = letGo(g.house, 'pip');
    if (!left.ok) throw new Error(left.message);
    const next = week({ ...g, house: left.house });
    expect(ids(next)).not.toContain('pip'); expect(next.village.practice).not.toHaveProperty('pip');
  });
  it('can send a knight straight to a building', () => {
    const g = sendTo(start(), 'pip', 4);
    expect(g.village.residents.find((r) => r.id === 'pip')!.doing).toMatchObject({ kind: 'walk', to: 4 });
    expect(sendTo(g, 'pip', 99)).toBe(g);
  });
});

describe('the week', () => {
  it('comes to the same watched, skipped or half watched', () => {
    const watch = (cuts: readonly number[]): HasTown => { let g = start(); for (let w = 0; w < 4; w++) { for (const n of cuts) g = passTime(g, n).game; g = week(g); } return g; };
    expect(watch([DAY])).toEqual(watch([])); expect(watch([13, 200])).toEqual(watch([])); expect(watch([1, 1, 598, 40])).toEqual(watch([]));
  });
  it('waits at the end until the week is turned', () => {
    const { game, over } = passTime(start(), 5000);
    expect(over).toBe(true); expect(weekPart(game)).toBe(1);
    expect(passTime(game, 10)).toEqual({ game, events: [] satisfies VillageEvent[], over: true });
    expect(weekPart(week(game))).toBe(0); expect(passTime(week(game), 10).over).toBe(false);
  });
  it('carries on the same from a save, half way through', () => {
    const g = passTime(week(start()), 250).game, back = JSON.parse(JSON.stringify(g)) as HasTown;
    expect(back).toEqual(g); expect(week(week(back))).toEqual(week(week(g)));
  });
  it('takes lessons out of the week, but not out of anything won on the road', () => {
    const { house } = passTime(start(), DAY).game;
    expect(giveXp(house, 'torra', 10, 'a joust', 'x').knights[0]!.xp + total(giveXp(house, 'torra', 10, 'a joust', 'x'), 'torra') * 10).toBe(house.knights[0]!.xp + total(house, 'torra') * 10 + 10);
  });
});

describe('checking a saved village', () => {
  it('passes a real one at any moment', () => {
    let g = start();
    for (let i = 0; i < 30; i++) { expect(checkTown(JSON.parse(JSON.stringify(g.village)))).toBeNull(); g = i % 10 === 9 ? week(g) : passTime(g, 61).game; }
  });
  it('turns away a broken one', () => {
    const { village: v } = start(), pip = v.residents[2]!;
    const bad: unknown[] = [null, [], {}, { ...v, tick: -1 }, { ...v, rng: 'x' }, { ...v, land: { ...LAND, w: 3 } }, { ...v, buildings: [{ uid: 1, id: 'pub', gx: 0, gy: 0 }] }, { ...v, buildings: [v.buildings[0], v.buildings[0]] },
      { ...v, residents: [{ ...pip, x: null }] }, { ...v, residents: [{ ...pip, doing: { kind: 'use', at: 77, left: 1, total: 2 } }] }, { ...v, practice: { pip: { charm: 1 } } }, { ...v, today: undefined }];
    for (const b of bad) expect(checkTown(b), JSON.stringify(b)?.slice(0, 80)).toEqual(expect.any(String));
  });
});
